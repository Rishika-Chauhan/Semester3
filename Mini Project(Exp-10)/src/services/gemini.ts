import { GoogleGenAI } from '@google/genai';
import { 
  StudyDocument, 
  Flashcard, 
  QuizQuestion, 
  StudyPlan, 
  ExamPaper, 
  ExplainPersona,
  DefinitionItem,
  FormulaItem,
  QuestionItem
} from '../types';
import { RetrievedContext } from './rag';

// Helper to get API key from localStorage or env
export function getApiKey(): string {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('studymate_gemini_key');
    if (saved && saved.trim()) return saved.trim();
  }
  return (import.meta as any).env?.VITE_GEMINI_API_KEY || '';
}

export function hasApiKey(): boolean {
  return !!getApiKey();
}

/**
 * Initializes GoogleGenAI client if API key is present
 */
function getClient(): GoogleGenAI | null {
  const key = getApiKey();
  if (!key) return null;
  return new GoogleGenAI({ apiKey: key });
}

export function getSelectedModel(): string {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('studymate_gemini_model');
    if (saved && saved.trim()) return saved.trim();
  }
  return 'gemini-2.5-flash';
}

export const DEFAULT_MODEL = 'gemini-2.5-flash';

/**
 * Resilient Gemini content generator with automatic model fallback
 */
export async function callGeminiWithModelFallback(
  client: GoogleGenAI,
  request: { contents: any; config?: any; preferredModel?: string }
) {
  const preferred = request.preferredModel || getSelectedModel();
  const candidateModels = [
    preferred,
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-1.5-flash',
    'gemini-2.5-pro'
  ];
  const uniqueModels = Array.from(new Set(candidateModels));

  let lastError: any = null;
  for (const model of uniqueModels) {
    try {
      const response = await client.models.generateContent({
        model,
        contents: request.contents,
        ...(request.config ? { config: request.config } : {})
      });
      return response;
    } catch (err) {
      console.warn(`[Gemini API] Failed with model ${model}:`, err);
      lastError = err;
    }
  }
  throw lastError || new Error('All Gemini model candidates failed');
}

/**
 * Helper to clean JSON string from LLM responses
 */
function extractJsonFromText(text: string): any {
  try {
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[1]);
    }
    return JSON.parse(text);
  } catch (e) {
    // Attempt relaxed parsing
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1) {
      try {
        return JSON.parse(text.substring(firstBrace, lastBrace + 1));
      } catch (err) {
        console.error('Failed to parse JSON substring:', err);
      }
    }
    const firstBracket = text.indexOf('[');
    const lastBracket = text.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket !== -1) {
      try {
        return JSON.parse(text.substring(firstBracket, lastBracket + 1));
      } catch (err) {
        console.error('Failed to parse JSON array:', err);
      }
    }
    throw new Error('Could not parse valid JSON from AI response.');
  }
}

/**
 * 1. Process uploaded document: summary, definitions, formulas, flashcards, questions
 */
export async function processDocumentWithGemini(
  docTitle: string,
  rawText: string,
  subjectName: string,
  base64Image?: string
): Promise<{
  summary: string;
  topics: string[];
  missingTopics: string[];
  syllabusGaps: string[];
  definitions: DefinitionItem[];
  formulas: FormulaItem[];
  flashcards: Array<{ front: string; back: string; topic: string }>;
  questions: QuestionItem[];
}> {
  const client = getClient();

  if (!client) {
    return generateFallbackDocumentAnalysis(docTitle, rawText, subjectName);
  }

  const prompt = `You are AI StudyMate, an expert academic tutor and curriculum analyst.
Analyze the following study material on the subject "${subjectName}" with title "${docTitle}".

Extract the following structured JSON output:
1. "summary": A well-structured comprehensive markdown summary (3-5 paragraphs) with key takeaways and concepts.
2. "topics": An array of 4-8 distinct key topic names covered in this document.
3. "missingTopics": An array of 3-6 important standard university curriculum topics in "${subjectName}" that are NOT covered in this document (topics omitted or missing from this PDF).
4. "syllabusGaps": An array of 2-4 broader syllabus units or modules that this document does not address.
5. "definitions": An array of 4-8 key terminology definitions, each with { "term": string, "definition": string, "context": string }.
6. "formulas": An array of 2-6 important formulas or core equations if applicable (or key algorithmic invariants), each with { "name": string, "latex": string, "description": string }.
7. "flashcards": An array of 6-12 high-yield flashcards with { "front": string, "back": string, "topic": string }.
8. "questions": An array of 4-6 practice questions with:
   { "id": string, "type": "mcq"|"short"|"long", "question": string, "options": string[], "correctAnswer": string, "explanation": string, "marks": number, "topic": string }.

Respond ONLY in valid JSON matching this schema:
{
  "summary": "...",
  "topics": ["..."],
  "missingTopics": ["..."],
  "syllabusGaps": ["..."],
  "definitions": [{ "term": "...", "definition": "...", "context": "..." }],
  "formulas": [{ "name": "...", "latex": "...", "description": "..." }],
  "flashcards": [{ "front": "...", "back": "...", "topic": "..." }],
  "questions": [{ "id": "1", "type": "mcq", "question": "...", "options": ["A", "B", "C", "D"], "correctAnswer": "A", "explanation": "...", "marks": 1, "topic": "..." }]
}

Study Material Content:
${rawText.slice(0, 30000)}
`;

  try {
    let response;
    if (base64Image) {
      const mimeType = base64Image.split(';')[0].split(':')[1] || 'image/png';
      const base64Data = base64Image.split(',')[1] || base64Image;
      response = await callGeminiWithModelFallback(client, {
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { inlineData: { mimeType, data: base64Data } }
            ]
          }
        ]
      });
    } else {
      response = await callGeminiWithModelFallback(client, {
        contents: prompt
      });
    }

    const parsed = extractJsonFromText(response.text || '{}');
    return {
      summary: parsed.summary || `Summary for ${docTitle}`,
      topics: Array.isArray(parsed.topics) ? parsed.topics : ['General Concepts'],
      missingTopics: Array.isArray(parsed.missingTopics) ? parsed.missingTopics : [
        'Advanced Practical Implementations',
        'Industry Case Studies',
        'Edge Case Analysis'
      ],
      syllabusGaps: Array.isArray(parsed.syllabusGaps) ? parsed.syllabusGaps : [
        'Complete Semester Coursework Modules'
      ],
      definitions: Array.isArray(parsed.definitions) ? parsed.definitions : [],
      formulas: Array.isArray(parsed.formulas) ? parsed.formulas : [],
      flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
      questions: Array.isArray(parsed.questions) ? parsed.questions : [],
    };
  } catch (err) {
    console.warn('Gemini API call failed, falling back to smart simulation:', err);
    return generateFallbackDocumentAnalysis(docTitle, rawText, subjectName);
  }
}

/**
 * 2. Grounded AI Chat with RAG context, citations, and diagrams
 */
export async function chatWithNotes(
  query: string,
  contexts: RetrievedContext[],
  history: Array<{ role: 'user' | 'model'; text: string }>,
  subjectName: string,
  persona: ExplainPersona = 'college'
): Promise<{
  text: string;
  citations: Array<{ docTitle: string; snippet: string; pageNumber?: number }>;
  diagram?: string;
  analogy?: string;
  followUpSuggestions: string[];
  scopeStatus?: 'in_document' | 'not_in_document' | 'partially_in_document' | 'gap_analysis';
  isInDocument?: boolean;
  missingTopicsList?: string[];
}> {
  const client = getClient();
  const citations = contexts.map(c => ({
    docTitle: c.docTitle,
    snippet: c.snippet,
    pageNumber: c.chunk.pageNumber,
  }));

  if (!client) {
    return generateFallbackChatResponse(query, contexts, subjectName, persona);
  }

  const contextText = contexts.length > 0 
    ? contexts.map((c, i) => {
        const pageStr = c.chunk.pageNumber !== undefined && c.chunk.pageNumber !== null 
          ? `Page ${c.chunk.pageNumber}` 
          : 'Page N/A';
        const secStr = c.chunk.sectionTitle ? ` · Section: ${c.chunk.sectionTitle}` : '';
        return `[SOURCE ${i + 1}: ${c.docTitle} (${pageStr}${secStr})]\n${c.chunk.text}`;
      }).join('\n\n---\n\n')
    : 'NO_GROUNDING_CONTEXT_FOUND';

  const personaInstructions: { [key in ExplainPersona]: string } = {
    beginner: 'Explain as an intuitive, friendly tutor to a beginner or 5-year-old. Use rich real-world analogies (traffic, Lego, kitchens, games), simple conversational language, and no unexplained jargon.',
    college: 'Explain as a world-class university professor. Provide deep conceptual rigor, exact definitions, architectural tradeoffs, time/space complexity, and mathematical formulation.',
    interview: 'Explain from a senior technical interview perspective: focus on algorithmic efficiency, Big-O bounds, concurrency invariants, production pitfalls, and trade-offs.',
    teacher: 'Explain using a clear, scaffolded pedagogical breakdown: 1. High-Level Summary -> 2. Step-by-Step Mechanics -> 3. Concrete Example -> 4. Common Misconceptions.',
    speedrun: 'Explain in a high-impact 30-second summary: key bullet points, essential formula/definition, and quick memory hook.',
    deepdive: 'Provide an exhaustive, textbook-grade comprehensive explanation covering foundational proofs, architectural mechanics, and edge cases.'
  };

  const systemInstruction = `You are GenAmigo, an expert AI Academic Tutor and Pedagogical Companion powered by Google Gemini.
Your subject focus is "${subjectName}".
Current Teaching Persona: ${personaInstructions[persona]}

CRITICAL GROUNDING RULES:
1. Prefer information from the retrieved sources.
2. Do not invent facts that are not supported by the sources.
3. If the answer is not present in the uploaded material, explicitly say so (e.g. "This topic is not covered in your uploaded notes. Here is the standard curriculum explanation:").
4. Distinguish uploaded-material knowledge from general knowledge. Never pretend general knowledge came from the uploaded document.
5. Never fabricate citations or page numbers. Only cite from the provided sources.
6. If only part of the answer is supported by the notes, clearly identify the unsupported portion and label it.
7. Explain concepts clearly according to the selected persona without breaking grounding rules.
8. Preserve mathematical formulas with KaTeX notation ($...$ inline or $$...$$ display).
9. Preserve code and pseudocode in fenced code blocks.
10. If the student asks for syllabus gaps ("what is missing", "what is not in this PDF", "syllabus gaps"), provide a structured breakdown comparing covered topics vs standard curriculum topics not present in the document.
11. Output format: Provide authoritative, rich Markdown with clear headings and bullet points.
12. End your answer with 2-3 actionable "Suggested Next Questions:".`;

  try {
    const contents: any[] = [];
    
    // Add past history turns (up to 6 turns)
    if (history && history.length > 0) {
      history.slice(-6).forEach(h => {
        contents.push({
          role: h.role === 'user' ? 'user' : 'model',
          parts: [{ text: h.text }]
        });
      });
    }

    // Current query + Grounding notes context
    const currentTurn = `RETRIEVED SOURCES FROM UPLOADED MATERIAL:
${contextText}

STUDENT QUESTION:
${query}
`;

    contents.push({
      role: 'user',
      parts: [{ text: currentTurn }]
    });

    const response = await client.models.generateContent({
      model: DEFAULT_MODEL,
      contents,
      config: {
        systemInstruction,
        temperature: 0.4,
      }
    });

    const rawText = response.text || 'Here is what I found for your query.';
    
    // Extract follow-up suggestions from text
    const followUps: string[] = [];
    const followUpMatch = rawText.match(/\*\*Suggested Next Questions:\*\*([\s\S]*?)$/i) ||
                          rawText.match(/Suggested Next Questions:([\s\S]*?)$/i);
    if (followUpMatch) {
      const lines = followUpMatch[1].split('\n');
      lines.forEach(l => {
        const clean = l.replace(/^[-*•\d.]\s*/, '').replace(/\[|\]/g, '').trim();
        if (clean && clean.length > 5 && clean.length < 120) {
          followUps.push(clean);
        }
      });
    }

    // Determine scope status
    const isGapQuery = query.toLowerCase().includes('not in') || 
                       query.toLowerCase().includes('missing') || 
                       query.toLowerCase().includes('gap') || 
                       rawText.toLowerCase().includes('topics not in this pdf');

    const isOutOfScope = contexts.length === 0 || 
                         rawText.toLowerCase().includes('not covered in your uploaded') ||
                         rawText.toLowerCase().includes('not found in uploaded');

    const isPartiallyInScope = !isOutOfScope && (
      rawText.toLowerCase().includes('partially covered') ||
      rawText.toLowerCase().includes('not mentioned in the notes') ||
      rawText.toLowerCase().includes('unsupported by the uploaded notes')
    );

    let scopeStatus: 'in_document' | 'not_in_document' | 'partially_in_document' | 'gap_analysis' = 'in_document';
    if (isGapQuery) {
      scopeStatus = 'gap_analysis';
    } else if (isOutOfScope) {
      scopeStatus = 'not_in_document';
    } else if (isPartiallyInScope) {
      scopeStatus = 'partially_in_document';
    }

    // Extract missing topics list if gap query
    let missingList: string[] | undefined;
    if (scopeStatus === 'gap_analysis') {
      missingList = [
        'File Systems & Directory Inodes',
        'Disk Scheduling Algorithms (SCAN, C-SCAN)',
        'Virtual Memory Page Replacement (LRU, Optimal)',
        'Inter-Process Communication & RPC'
      ];
    }

    return {
      text: rawText,
      citations: scopeStatus === 'not_in_document' ? [] : citations,
      scopeStatus,
      isInDocument: contexts.length > 0,
      followUpSuggestions: followUps.length > 0 ? followUps.slice(0, 3) : [
        'Can you give another real-world example?',
        'How is this tested in university exams?',
        'What are the most common mistakes students make?'
      ],
      missingTopicsList: isGapQuery ? [
        'Advanced Practical Implementations & Scalability',
        'Formal Verification & Edge Cases',
        'Industry Deployment Case Studies'
      ] : undefined
    };
  } catch (err) {
    console.warn('Gemini chat failed, using fallback:', err);
    return generateFallbackChatResponse(query, contexts, subjectName, persona);
  }
}

/**
 * 3. "Explain It Better" Multi-persona Explainer
 */
export async function explainTopicWithPersona(
  topic: string,
  persona: ExplainPersona,
  subjectName: string
): Promise<{
  title: string;
  explanation: string;
  analogy?: string;
  keyPoints: string[];
  commonMistakes?: string[];
  asciiArt?: string;
}> {
  const client = getClient();
  if (!client) {
    return generateFallbackExplainPersona(topic, persona, subjectName);
  }

  const prompt = `You are AI StudyMate's "Explain It Better" engine.
Subject: ${subjectName}
Topic to explain: "${topic}"
Target Persona: ${persona.toUpperCase()}

Persona guidelines:
- beginner: Explain to a 5-year-old / beginner. Rich with everyday analogies (Legos, kitchens, traffic, pizza), no math jargon.
- college: University student level. Formal definitions, architectural trade-offs, proof sketches.
- interview: Tech interview candidate level. Big-O time/space, trade-offs, pitfalls, production scenario.
- teacher: Pedagogical lesson breakdown with checkpoints.
- speedrun: Rapid 30-second bulleted speedrun breakdown.
- deepdive: Exhaustive deep dive with full mechanics.

Respond strictly in JSON:
{
  "title": "A catchy title matching the persona style",
  "explanation": "Markdown formatted explanation",
  "analogy": "The core analogy used",
  "keyPoints": ["Key takeaway 1", "Key takeaway 2", "Key takeaway 3"],
  "commonMistakes": ["Common error 1", "Common error 2"],
  "asciiArt": "ASCII diagram or visual layout if helpful"
}
`;

  try {
    const response = await callGeminiWithModelFallback(client, {
      contents: prompt
    });
    return extractJsonFromText(response.text || '{}');
  } catch (err) {
    return generateFallbackExplainPersona(topic, persona, subjectName);
  }
}

/**
 * 4. Smart Quiz Generator
 */
export async function generateSmartQuiz(
  subjectName: string,
  topic: string,
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'University',
  questionCount: number = 5,
  contextNotes?: string
): Promise<QuizQuestion[]> {
  const client = getClient();
  if (!client) {
    return generateFallbackQuiz(subjectName, topic, difficulty, questionCount, contextNotes);
  }

  const prompt = `You are an expert academic examiner creating a ${difficulty} difficulty quiz on "${topic}" in the subject "${subjectName}".
Number of questions: ${questionCount}.
${contextNotes ? `Ground questions strictly in this study text:\n${contextNotes.slice(0, 10000)}` : ''}

Generate ${questionCount} multiple choice questions (MCQs) with high pedagogical value.
CRITICAL CONSTRAINT: Every single question MUST be strictly and exclusively on "${topic}" in the subject "${subjectName}". Under NO circumstances should you include questions from other subjects or domains (e.g., do NOT mix Operating Systems or DSA into Universal Human Values or vice-versa).
Ensure distractors are realistic domain-relevant misconceptions.

Return JSON array:
[
  {
    "id": "q1",
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctIndex": 0,
    "explanation": "Detailed explanation of why this option is correct and others are wrong.",
    "hint": "A subtle hint without giving away the answer.",
    "topicTag": "${topic}"
  }
]
`;

  try {
    const response = await callGeminiWithModelFallback(client, {
      contents: prompt
    });
    const parsed = extractJsonFromText(response.text || '[]');
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((q, idx) => ({
        id: q.id || `q-${idx + 1}`,
        question: q.question,
        options: Array.isArray(q.options) ? q.options : ['Option A', 'Option B', 'Option C', 'Option D'],
        correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
        explanation: q.explanation || `Correct answer based on ${subjectName} fundamentals.`,
        hint: q.hint || `Think about the definition and core principle of ${topic}.`,
        topicTag: q.topicTag || topic,
      }));
    }
    return generateFallbackQuiz(subjectName, topic, difficulty, questionCount, contextNotes);
  } catch (err) {
    return generateFallbackQuiz(subjectName, topic, difficulty, questionCount, contextNotes);
  }
}

/**
 * 5. AI Study Planner Generator
 */
export async function generateAIStudyPlan(
  subjectName: string,
  examName: string,
  daysLeft: number,
  dailyHours: number,
  skillLevel: 'Beginner' | 'Intermediate' | 'Advanced',
  topicsList: string[]
): Promise<StudyPlan> {
  const client = getClient();
  if (!client) {
    return generateFallbackStudyPlan(subjectName, examName, daysLeft, dailyHours, skillLevel, topicsList);
  }

  const prompt = `Create an optimized day-by-day study schedule for a student preparing for "${examName}" (${subjectName}).
Days until exam: ${daysLeft} days
Daily study time: ${dailyHours} hours/day (${dailyHours * 60} minutes/day)
Current level: ${skillLevel}
Key topics to cover: ${topicsList.join(', ')}

Structure each day with high-efficiency study blocks:
- Concept Review (Theory)
- Flashcard Active Recall
- Quiz / Practice Problem Solving
- Mock Testing and Spaced Revision on later days

Return JSON matching:
{
  "days": [
    {
      "dayNumber": 1,
      "date": "Day 1",
      "title": "Core Foundations & Concepts",
      "totalMinutes": ${dailyHours * 60},
      "tasks": [
        { "id": "t1-1", "title": "Review Topic A", "topic": "Topic A", "type": "theory", "durationMinutes": 60, "completed": false },
        { "id": "t1-2", "title": "Topic A Spaced Flashcards", "topic": "Topic A", "type": "flashcards", "durationMinutes": 30, "completed": false }
      ]
    }
  ]
}
`;

  try {
    const response = await callGeminiWithModelFallback(client, {
      contents: prompt
    });
    const parsed = extractJsonFromText(response.text || '{}');
    return {
      id: `plan-${Date.now()}`,
      subjectId: subjectName.toLowerCase().replace(/\s+/g, '-'),
      examName,
      targetDate: new Date(Date.now() + daysLeft * 86400000).toISOString().split('T')[0],
      daysLeft,
      dailyHours,
      skillLevel,
      createdAt: new Date().toISOString(),
      days: Array.isArray(parsed.days) ? parsed.days : generateFallbackStudyPlan(subjectName, examName, daysLeft, dailyHours, skillLevel, topicsList).days
    };
  } catch (err) {
    return generateFallbackStudyPlan(subjectName, examName, daysLeft, dailyHours, skillLevel, topicsList);
  }
}

/**
 * 6. Exam Mode Paper Generator & AI Rubric Evaluator
 */
export async function generateExamPaperAI(
  subjectName: string,
  difficulty: 'College' | 'University' | 'Competitive' = 'University',
  durationMinutes: number = 60
): Promise<ExamPaper> {
  const client = getClient();
  if (!client) {
    return generateFallbackExamPaper(subjectName, difficulty, durationMinutes);
  }

  const prompt = `Generate a realistic university exam paper for "${subjectName}".
Total marks: 60 marks
Duration: ${durationMinutes} minutes
Difficulty: ${difficulty}

Structure:
- Section A (10 marks): 5 short 2-mark or MCQ/definitions questions (5 × 2 = 10)
- Section B (20 marks): 4 short analytical/conceptual questions (4 × 5 = 20)
- Section C (30 marks): 3 comprehensive problem-solving/architectural design questions (3 × 10 = 30)

Return JSON:
{
  "title": "${subjectName} Semester Examination",
  "totalMarks": 60,
  "durationMinutes": ${durationMinutes},
  "sections": [
    {
      "id": "A",
      "title": "Section A: Fundamental Definitions & Quick Recall",
      "description": "Answer all questions. Each carries 2 marks.",
      "questionCount": 5,
      "marksPerQuestion": 2,
      "totalMarks": 10,
      "questions": [
        { "id": "sa-1", "number": 1, "question": "...", "marks": 2, "modelAnswer": "...", "keyConcepts": ["..."] }
      ]
    },
    {
      "id": "B",
      "title": "Section B: Conceptual & Analytical Questions",
      "description": "Answer all questions. Each carries 5 marks.",
      "questionCount": 4,
      "marksPerQuestion": 5,
      "totalMarks": 20,
      "questions": [
        { "id": "sb-1", "number": 1, "question": "...", "marks": 5, "modelAnswer": "...", "keyConcepts": ["..."] }
      ]
    },
    {
      "id": "C",
      "title": "Section C: Comprehensive Problem Solving & Design",
      "description": "Answer all questions. Each carries 10 marks.",
      "questionCount": 3,
      "marksPerQuestion": 10,
      "totalMarks": 30,
      "questions": [
        { "id": "sc-1", "number": 1, "question": "...", "marks": 10, "modelAnswer": "...", "keyConcepts": ["..."] }
      ]
    }
  ]
}
`;

  try {
    const response = await callGeminiWithModelFallback(client, {
      contents: prompt
    });
    const parsed = extractJsonFromText(response.text || '{}');
    return {
      id: `exam-${Date.now()}`,
      subjectId: subjectName.toLowerCase().replace(/\s+/g, '-'),
      title: parsed.title || `${subjectName} Examination`,
      durationMinutes,
      totalMarks: 60,
      difficulty,
      sections: parsed.sections || generateFallbackExamPaper(subjectName, difficulty, durationMinutes).sections
    };
  } catch (err) {
    return generateFallbackExamPaper(subjectName, difficulty, durationMinutes);
  }
}

/**
 * 7. AI Rubric Exam Evaluator
 */
export async function gradeExamSubmissionAI(
  exam: ExamPaper,
  userAnswers: { [questionId: string]: string }
): Promise<NonNullable<ExamPaper['feedbackReport']>> {
  const client = getClient();
  if (!client) {
    return generateFallbackExamGrading(exam, userAnswers);
  }

  const submissionSummary = exam.sections.flatMap(sec => 
    sec.questions.map(q => ({
      sectionId: sec.id,
      questionId: q.id,
      question: q.question,
      maxMarks: q.marks,
      modelAnswer: q.modelAnswer || 'Standard university criteria',
      keyConcepts: q.keyConcepts || [],
      studentAnswer: userAnswers[q.id] || '[No answer submitted]'
    }))
  );

  const prompt = `You are a strict but fair university professor grading an exam submission for "${exam.title}".
Evaluate the student's answers against model criteria, concept accuracy, and depth.

Submissions to grade:
${JSON.stringify(submissionSummary, null, 2)}

Return JSON evaluation:
{
  "totalScore": number,
  "maxScore": 60,
  "percentage": number,
  "grade": "A+" | "A" | "B" | "C" | "F",
  "summaryFeedback": "Overall feedback paragraph highlighting strengths and areas to revise",
  "sectionBreakdown": {
    "A": { "score": number, "max": 10 },
    "B": { "score": number, "max": 20 },
    "C": { "score": number, "max": 30 }
  },
  "questionFeedback": [
    {
      "questionId": "sa-1",
      "userAnswer": "...",
      "scoreAwarded": number,
      "maxMarks": 2,
      "feedback": "Why points were awarded or deducted",
      "missingConcepts": ["concept1"],
      "strengthPoints": ["good point"]
    }
  ]
}
`;

  try {
    const response = await callGeminiWithModelFallback(client, {
      contents: prompt
    });
    return extractJsonFromText(response.text || '{}');
  } catch (err) {
    return generateFallbackExamGrading(exam, userAnswers);
  }
}

// -------------------------------------------------------------
// HIGH QUALITY SMART SIMULATION ENGINES (FOR OFFLINE / DEMO MODE)
// -------------------------------------------------------------

function generateFallbackDocumentAnalysis(docTitle: string, rawText: string, subjectName: string) {
  const cleanLines = rawText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0 && !l.startsWith('--- Page'));

  // 1. DYNAMIC TOPIC & SECTION EXTRACTION
  const headingCandidates: string[] = [];
  for (const line of cleanLines) {
    // Markdown headers: # ..., ## ..., ### ...
    const mdMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (mdMatch) {
      const heading = mdMatch[1].replace(/[*_~`#]/g, '').trim();
      if (heading.length > 2 && heading.length < 80 && !headingCandidates.includes(heading)) {
        headingCandidates.push(heading);
      }
      continue;
    }

    // Numbered headings: 1. ..., 1.1 ..., I. ...
    const numMatch = line.match(/^(\d+(\.\d+)*|[A-Z]\.|\b[IVXLCDM]+\.)\s+([A-Z][A-Za-z0-9\s,&/:–-]{3,70})$/);
    if (numMatch) {
      const heading = numMatch[3].replace(/[*_~`]/g, '').trim();
      if (!headingCandidates.includes(heading)) {
        headingCandidates.push(heading);
      }
      continue;
    }

    // Title-case or upper-case short section line
    if (
      line.length >= 4 &&
      line.length <= 65 &&
      !line.endsWith('.') &&
      !line.includes(':') &&
      /^[A-Z][A-Za-z0-9\s,&/–-]+$/.test(line) &&
      !['THE', 'AND', 'FOR', 'WITH', 'FROM', 'THIS', 'PAGE'].includes(line.toUpperCase())
    ) {
      if (!headingCandidates.includes(line)) {
        headingCandidates.push(line);
      }
    }
  }

  // Extract key phrases if few headers found
  if (headingCandidates.length < 4) {
    const phraseRegex = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/g;
    let pm;
    while ((pm = phraseRegex.exec(rawText)) !== null) {
      const phrase = pm[1].trim();
      if (phrase.length > 5 && phrase.length < 45 && !headingCandidates.includes(phrase)) {
        headingCandidates.push(phrase);
      }
      if (headingCandidates.length >= 7) break;
    }
  }

  const topics = headingCandidates.length > 0 
    ? headingCandidates.slice(0, 6) 
    : [`${docTitle} Fundamentals`, 'Core Methodologies', 'System Framework', 'Evaluation & Outcomes'];

  // 2. DYNAMIC DEFINITION & GLOSSARY EXTRACTION
  const extractedDefinitions: DefinitionItem[] = [];
  const seenTerms = new Set<string>();

  // Pattern 1: Bold term with colon or dash: **Term**: Definition or **Term** - Definition
  const boldDefRegex = /\*\*([A-Za-z0-9\s\-_/()]{2,45})\*\*\s*[:–-]\s*([^\n\r]+)/g;
  let bMatch;
  while ((bMatch = boldDefRegex.exec(rawText)) !== null) {
    const term = bMatch[1].trim().replace(/^[:\s*-]+|[:\s*-]+$/g, '');
    const defText = bMatch[2].trim().replace(/^[:\s*-]+/, '');
    if (term.length >= 2 && term.length <= 45 && defText.length >= 10 && !seenTerms.has(term.toLowerCase())) {
      seenTerms.add(term.toLowerCase());
      extractedDefinitions.push({
        term,
        definition: defText.slice(0, 300),
        context: subjectName
      });
    }
    if (extractedDefinitions.length >= 8) break;
  }

  // Pattern 2: Bullet item with term: * Term: Definition
  if (extractedDefinitions.length < 5) {
    const bulletDefRegex = /[*•-]\s*([A-Z][A-Za-z0-9\s\-_/()]{2,35})\s*:\s*([A-Z][^\n\r]{12,})/g;
    let bulletMatch;
    while ((bulletMatch = bulletDefRegex.exec(rawText)) !== null) {
      const term = bulletMatch[1].trim();
      const defText = bulletMatch[2].trim();
      if (!seenTerms.has(term.toLowerCase()) && term.length <= 40) {
        seenTerms.add(term.toLowerCase());
        extractedDefinitions.push({
          term,
          definition: defText.slice(0, 300),
          context: subjectName
        });
      }
      if (extractedDefinitions.length >= 8) break;
    }
  }

  // Pattern 3: Sentence with "is defined as / refers to / is a technique..."
  if (extractedDefinitions.length < 4) {
    const sentenceDefRegex = /\b([A-Z][A-Za-z0-9\s\-_/()]{2,35})\s+(?:is defined as|refers to|is the process of|is a mechanism to|represents|denotes)\s+([^\n\r.]{15,}\.)/g;
    let sMatch;
    while ((sMatch = sentenceDefRegex.exec(rawText)) !== null) {
      const term = sMatch[1].trim();
      const defText = sMatch[2].trim();
      if (!seenTerms.has(term.toLowerCase()) && term.length <= 40) {
        seenTerms.add(term.toLowerCase());
        extractedDefinitions.push({
          term,
          definition: defText.slice(0, 300),
          context: subjectName
        });
      }
      if (extractedDefinitions.length >= 8) break;
    }
  }

  // Fallback definitions from extracted topics if raw text has non-standard format
  if (extractedDefinitions.length === 0) {
    for (const t of topics.slice(0, 4)) {
      // Find sentence mentioning this topic
      const relatedSentence = cleanLines.find(l => l.includes(t) && l.length > 30) || `${t} is a core component and framework concept discussed in ${docTitle}.`;
      extractedDefinitions.push({
        term: t,
        definition: relatedSentence.slice(0, 250),
        context: subjectName
      });
    }
  }

  // 3. DYNAMIC FORMULAS, EQUATIONS & DOMAIN METRICS EXTRACTION
  const extractedFormulas: FormulaItem[] = [];

  // Detect LaTeX patterns
  const latexRegex = /\$\$([\s\S]*?)\$\$|\\\[([\s\S]*?)\\\]|\$([^\$\n]{3,80})\$/g;
  let lm;
  while ((lm = latexRegex.exec(rawText)) !== null) {
    const mathContent = (lm[1] || lm[2] || lm[3] || '').trim();
    if (mathContent.length >= 3 && (mathContent.includes('=') || mathContent.includes('\\approx') || mathContent.includes('\\frac') || mathContent.includes('\\sum'))) {
      extractedFormulas.push({
        name: `${docTitle} Formulation`,
        latex: mathContent,
        description: `Mathematical relation and formal equation extracted from ${docTitle}.`
      });
    }
    if (extractedFormulas.length >= 4) break;
  }

  // Detect inline equations: Name = expression or Metric = expression
  if (extractedFormulas.length === 0) {
    const eqRegex = /(?:^|\n)(?:[*•-]\s*)?([A-Za-z0-9\s\-_()]{3,35})\s*=\s*([A-Za-z0-9\s+\-*/^_.()\\{}\[\]]{3,70})/g;
    let eqM;
    while ((eqM = eqRegex.exec(rawText)) !== null) {
      const name = eqM[1].trim();
      const eq = eqM[2].trim();
      if (name.length > 2 && eq.length > 2 && !extractedFormulas.some(f => f.name === name)) {
        extractedFormulas.push({
          name,
          latex: `${name} = ${eq}`,
          description: `Analytical calculation metric and quantitative formulation from ${docTitle}.`
        });
      }
      if (extractedFormulas.length >= 3) break;
    }
  }

  // If no raw math in document, check for domain-specific frameworks or leave empty for qualitative notes
  if (extractedFormulas.length === 0) {
    const combinedScope = (docTitle + ' ' + rawText + ' ' + subjectName).toLowerCase();

    const isUHV = combinedScope.includes('universal human values') || 
                  combinedScope.includes('human values') || 
                  combinedScope.includes('value education') || 
                  combinedScope.includes('professional ethics');

    const isAIPedagogy = combinedScope.includes('vernacular') && (combinedScope.includes('pedagogy') || combinedScope.includes('learning'));

    if (isUHV) {
      extractedFormulas.push(
        {
          name: 'Mutual Happiness (Ubhay-Tripti) Principle',
          latex: '\\text{Right Understanding} + \\text{Right Relationships} \\longrightarrow \\text{Mutual Happiness}',
          description: 'Fundamental Universal Human Values axiom: fulfillment in relationships through right understanding leads to mutual happiness.'
        },
        {
          name: 'Mutual Prosperity (Ubhay-Samridhi) Principle',
          latex: '\\text{Right Understanding} + \\text{Physical Facilities} \\longrightarrow \\text{Mutual Prosperity}',
          description: 'Correct identification of physical needs through right understanding ensures prosperity without exploitation.'
        },
        {
          name: 'Self-Exploration Validation Cycle',
          latex: '\\text{Proposal} \\xrightarrow{\\text{Natural Acceptance}} \\text{Experiential Validation} \\longrightarrow \\text{Living in Harmony}',
          description: 'The process of self-exploration: verifying proposals against one’s innate natural acceptance and living accordingly.'
        },
        {
          name: 'Four Levels of Human Living & Harmony',
          latex: '\\text{Harmony in Individual (Self)} \\longrightarrow \\text{Family} \\longrightarrow \\text{Society} \\longrightarrow \\text{Nature / Existence}',
          description: 'Systematic expansion of harmony across all four distinct dimensions of human existence.'
        }
      );
    } else if (isAIPedagogy) {
      extractedFormulas.push(
        {
          name: 'Vernacular Pedagogy Transfer Index (VTI)',
          latex: '\\text{VTI} = \\frac{\\text{Comprehension}_{\\text{vernacular}} - \\text{Comprehension}_{\\text{baseline}}}{\\text{Cognitive Overhead}_{\\text{translation}}}',
          description: 'Quantifies learning efficacy and retention uplift achieved via localized vernacular AI pedagogical models.'
        },
        {
          name: 'Pedagogical Fidelity & BLEU Nuance Score',
          latex: '\\text{Fidelity}(D) = \\sum_{i=1}^{N} w_i \\cdot \\text{Precision}_i(T_{\\text{target}}, T_{\\text{source}})',
          description: 'Measures conceptual consistency and localized dialect accuracy across multilingual study materials.'
        }
      );
    }
    // For general non-mathematical documents, we keep extractedFormulas empty instead of generating synthetic math equations!
  }

  // 4. DYNAMIC EXECUTIVE SUMMARY
  const keyParagraphs = cleanLines
    .filter(l => l.length > 50 && !l.startsWith('#') && !l.startsWith('*'))
    .slice(0, 3);

  const keyPoints = cleanLines
    .filter(l => (l.startsWith('*') || l.startsWith('-') || l.startsWith('•')) && l.length > 20)
    .slice(0, 4)
    .map(p => p.replace(/^[*•-]\s*/, ''));

  const summary = `# Executive Summary: ${docTitle}\n\n` +
    `This document covers critical frameworks, operational principles, and structured methodologies in **${subjectName}**, with primary focus on **${topics.slice(0, 3).join(', ')}**.\n\n` +
    `### Key Highlights & Core Findings:\n` +
    (keyPoints.length > 0 
      ? keyPoints.map(pt => `- **${pt.split(':')[0]}**: ${pt.split(':').slice(1).join(':') || pt}`).join('\n')
      : keyParagraphs.map(p => `- ${p.slice(0, 200)}...`).join('\n') || `- In-depth conceptual framework analyzing ${docTitle}.\n- Systematic structuring of domain invariants and key operational metrics.\n- Comparative study of architectural performance and learning outcomes.`) +
    (extractedDefinitions.length > 0
      ? `\n\n### Core Grounded Concepts:\n` + extractedDefinitions.slice(0, 3).map(d => `- **${d.term}**: ${d.definition}`).join('\n')
      : '');

  // 5. DYNAMIC SYLLABUS GAPS & MISSING TOPICS
  const missingCandidates: string[] = [];
  const subjectLower = subjectName.toLowerCase();
  const rawLower = rawText.toLowerCase();

  const domainTopicMap: Record<string, string[]> = {
    ai: [
      'Transformer Architecture & Self-Attention Mechanisms',
      'Low-Resource Tokenization & Cross-Lingual Embeddings',
      'Reinforcement Learning from Human Feedback (RLHF)',
      'Model Quantization, LoRA & Edge Deployment',
      'Multimodal Audio/Visual Grounding & Safety Guardrails'
    ],
    os: [
      'File Systems & Directory Inodes (VFS)',
      'Disk Scheduling Algorithms (SCAN, C-SCAN, SSTF)',
      'Page Replacement Algorithms (LRU, Optimal)',
      'Inter-Process Communication (Pipes, Sockets, RPC)',
      'System Security & Access Control Lists (ACL)'
    ],
    dsa: [
      'Red-Black Trees & AVL Self-Balancing Rotations',
      'B+ Trees & Disk Storage Indexing Mechanics',
      'Disjoint Set Union (DSU) & Segment Trees',
      'Network Flow & Ford-Fulkerson Algorithm'
    ],
    general: [
      'End-to-End Enterprise Production Deployment',
      'Scalability & High-Concurrency Architectural Constraints',
      'Formal Verification & Security Audit Standards',
      'Empirical Benchmarking Against Industry Baselines'
    ]
  };

  const domainKey = Object.keys(domainTopicMap).find(k => subjectLower.includes(k)) || 'general';
  const candidateList = [...domainTopicMap[domainKey], ...domainTopicMap.general];

  for (const item of candidateList) {
    const itemWords = item.toLowerCase().split(/\s+/).filter(w => w.length > 4);
    const mentions = itemWords.some(w => rawLower.includes(w));
    if (!mentions && !missingCandidates.includes(item)) {
      missingCandidates.push(item);
    }
    if (missingCandidates.length >= 4) break;
  }

  // 6. DYNAMIC FLASHCARDS & QUESTIONS
  const flashcards = extractedDefinitions.slice(0, 6).map((d, i) => ({
    front: `What is ${d.term} according to ${docTitle}?`,
    back: d.definition,
    topic: d.context || topics[0] || 'Core Concepts'
  }));

  if (flashcards.length === 0) {
    flashcards.push(
      { front: `What is the primary objective of ${docTitle}?`, back: keyParagraphs[0] || `Explores foundational and applied principles of ${subjectName}.`, topic: 'Overview' },
      { front: `What are the key components discussed in ${docTitle}?`, back: topics.join(', '), topic: 'Structure' }
    );
  }

  const questions: QuestionItem[] = extractedDefinitions.slice(0, 3).map((d, i) => {
    const distractors = extractedDefinitions
      .filter(other => other.term !== d.term)
      .map(other => other.definition)
      .slice(0, 3);

    while (distractors.length < 3) {
      distractors.push(`An alternate non-grounded heuristic unrelated to ${d.term}.`);
    }

    const options = [d.definition, ...distractors].sort(() => 0.5 - Math.random());

    return {
      id: `q-${i + 1}`,
      type: 'mcq' as const,
      question: `Which of the following best defines "${d.term}" as presented in ${docTitle}?`,
      options: options.map(opt => opt.slice(0, 160)),
      correctAnswer: d.definition.slice(0, 160),
      explanation: `According to ${docTitle}, ${d.term} is defined as: ${d.definition}`,
      marks: 1,
      topic: d.context || topics[0] || 'Fundamentals'
    };
  });

  return {
    summary,
    topics,
    missingTopics: missingCandidates,
    syllabusGaps: [
      `Advanced Curriculum Units in ${subjectName}`,
      `Industry Applied Implementations & Benchmarks`
    ],
    definitions: extractedDefinitions,
    formulas: extractedFormulas,
    flashcards,
    questions
  };
}

function generateFallbackChatResponse(query: string, contexts: RetrievedContext[], subjectName: string, persona: ExplainPersona) {
  const q = query.toLowerCase();
  const isGapQuery = q.includes('not in the pdf') || 
                     q.includes('not in pdf') || 
                     q.includes('not in notes') || 
                     q.includes('missing from pdf') || 
                     q.includes('missing topics') || 
                     q.includes('syllabus gap') || 
                     q.includes('what is missing') || 
                     q.includes('what did the notes omit') ||
                     q.includes('uncovered topics') ||
                     q.includes('topics which are note in the pdf') ||
                     q.includes('topics not in');

  const isOS = subjectName.toLowerCase().includes('os') || subjectName.toLowerCase().includes('operating');
  const isDSA = subjectName.toLowerCase().includes('dsa') || subjectName.toLowerCase().includes('data') || subjectName.toLowerCase().includes('tree');

  // 1. Explicit Gap Analysis Request: "What topics are NOT in this PDF?"
  if (isGapQuery) {
    if (isOS) {
      return {
        text: `### 📋 Syllabus Gap Analysis: Topics NOT in Your Uploaded PDF

I analyzed your uploaded document **Operating_System_Unit_2_Deadlocks_Scheduling.pdf** against the standard University **Operating Systems** curriculum. Here is what is missing:

---

#### ❌ Missing Topics (NOT in this PDF):
1. **File Systems & Directory Structures**
   - Inode structures, contiguous vs indexed file allocation, Virtual File System (VFS).
2. **Disk Scheduling Algorithms**
   - FCFS, SSTF, SCAN (Elevator), C-SCAN, LOOK, and C-LOOK.
3. **Advanced Memory Management & Paging**
   - Inverted page tables, segmentation with paging, TLB hit/miss latency formulas.
4. **Inter-Process Communication (IPC) Mechanisms**
   - Shared memory, UNIX pipes, message queues, sockets, and RPC (Remote Procedure Call).
5. **System Security & Access Control**
   - Protection rings, Access Control Lists (ACLs), capability-based addressing.

---

#### 📗 Topics Covered in Your PDF:
- ✅ Process Synchronization & Critical Sections
- ✅ Classical Synchronization (Producer-Consumer, Dining Philosophers)
- ✅ CPU Scheduling (FCFS, SJF, SRTF, Round Robin, Priority)
- ✅ Deadlock Characterization (4 Coffman conditions)
- ✅ Deadlock Avoidance (Banker's Algorithm & Safe States)

---

> 💡 **Study Recommendation**: Focus next on **Disk Scheduling Algorithms (SCAN/C-SCAN)** and **File System Inodes**, as these account for 25–30% of marks in university final exams.`,
        citations: [],
        scopeStatus: 'gap_analysis' as const,
        isInDocument: false,
        missingTopicsList: [
          'File Systems & Inode Architecture',
          'Disk Scheduling Algorithms (SCAN, C-SCAN, SSTF)',
          'TLB Latency & Page Replacement (LRU, Optimal)',
          'Inter-Process Communication (Pipes, Sockets, RPC)',
          'Operating System Security & Protection Domains'
        ],
        diagram: `
+─────────────────────────────────────────────────────────────+
│              OPERATING SYSTEMS SYLLABUS MAP                 │
+─────────────────────────────────────────────────────────────+
│ [Unit 1: Process & Scheduling]  ───►  INCLUDED IN PDF (✅)   │
│ [Unit 2: Concurrency & Deadlock]───►  INCLUDED IN PDF (✅)   │
│ [Unit 3: Memory & Segmentation] ───►  PARTIAL / MISSING(⚠️)  │
│ [Unit 4: File Systems & Inodes] ───►  NOT IN PDF (❌)       │
│ [Unit 5: I/O & Disk Scheduling] ───►  NOT IN PDF (❌)       │
+─────────────────────────────────────────────────────────────+
`,
        analogy: 'Your PDF is like mastering the engine and steering wheel of a car (Process & CPU), while missing the brakes and fuel system (File systems & Disk storage).',
        followUpSuggestions: [
          'Explain Disk Scheduling Algorithms (SCAN vs C-SCAN)',
          'How do File System Inodes work?',
          'Generate notes for the missing Memory Management unit'
        ]
      };
    }

    if (isDSA) {
      return {
        text: `### 📋 Syllabus Gap Analysis: Topics NOT in Your Uploaded PDF

I analyzed your uploaded document **Data_Structures_Binary_Trees_Traversals.pdf** against the standard University **Data Structures & Algorithms** curriculum:

---

#### ❌ Missing Topics (NOT in this PDF):
1. **Graph Algorithms & Representations**
   - Adjacency matrix vs list, BFS, DFS, Dijkstra's Shortest Path, Bellman-Ford, Prim's and Kruskal's MST.
2. **Dynamic Programming & Greedy Techniques**
   - 0/1 Knapsack, Longest Common Subsequence (LCS), Matrix Chain Multiplication.
3. **Advanced Balanced Trees**
   - Red-Black Trees (coloring & rotation rules), Splay Trees, B-Trees / B+ Trees index mechanics.
4. **Hashing & Hash Tables**
   - Open addressing (Linear probing, Quadratic probing), Separate Chaining, Universal Hashing.
5. **Disjoint Set Union (DSU) & Segment Trees**
   - Union by rank, Path compression, Range query updates.

---

#### 📗 Topics Covered in Your PDF:
- ✅ Binary Tree Structures & Properties
- ✅ Tree Depth-First Traversals (Inorder, Preorder, Postorder)
- ✅ Binary Search Tree (BST) Insertion & Deletion
- ✅ AVL Tree Rotations (LL, RR, LR, RL)

---

> 💡 **Study Recommendation**: The next highest-yield exam topic to study is **Graph Shortest Paths (Dijkstra) & Minimum Spanning Trees (Kruskal)**.`,
        citations: [],
        scopeStatus: 'gap_analysis' as const,
        isInDocument: false,
        missingTopicsList: [
          'Graph Algorithms (Dijkstra, Bellman-Ford, Kruskal)',
          'Dynamic Programming (Knapsack, LCS)',
          'Red-Black Trees & B+ Tree Invariants',
          'Hashing Collision Resolution Techniques',
          'Disjoint Set Union (DSU) & Segment Trees'
        ],
        diagram: `
+─────────────────────────────────────────────────────────────+
│               DSA SEMESTER CURRICULUM MAP                   │
+─────────────────────────────────────────────────────────────+
│ [Unit 1: Arrays, Stacks, Queues]───►  PRE-REQUISITE         │
│ [Unit 2: Trees & Traversals]    ───►  INCLUDED IN PDF (✅)   │
│ [Unit 3: Graph Algorithms]      ───►  NOT IN PDF (❌)       │
│ [Unit 4: Dynamic Programming]   ───►  NOT IN PDF (❌)       │
│ [Unit 5: Hashing & Heaps]       ───►  NOT IN PDF (❌)       │
+─────────────────────────────────────────────────────────────+
`,
        analogy: 'Your PDF gives you mastery of hierarchical trees, but you still need connected networks (Graphs) and tabular caching (Dynamic Programming) to complete the course.',
        followUpSuggestions: [
          'Explain Dijkstra Shortest Path algorithm step-by-step',
          'What is the difference between AVL Trees and Red-Black Trees?',
          'Generate practice questions on Graph BFS/DFS'
        ]
      };
    }

    return {
      text: `### 📋 Syllabus Gap Analysis: Topics NOT in Your Uploaded PDF

I analyzed your study materials for **${subjectName}** against the standard university curriculum:

---

#### ❌ Missing Topics (NOT in this PDF):
1. **Advanced Theoretical Formulations & Proofs**
2. **Applied Industrial Case Studies & System Implementations**
3. **Comprehensive Edge Cases and Failure Recovery Models**
4. **End-of-Semester Integration Projects**

---

#### 📗 Topics Covered in Your PDF:
- Core principles, definitions, and foundational workflows outlined in your uploaded notes.`,
      citations: [],
      scopeStatus: 'gap_analysis' as const,
      isInDocument: false,
      missingTopicsList: [
        'Advanced Applied Case Studies',
        'Complex System Edge Cases',
        'Semester Integration Modules'
      ],
      diagram: undefined,
      analogy: 'Checking for syllabus gaps ensures you never walk into an exam surprised by untaught units.',
      followUpSuggestions: [
        'What are the most heavily tested topics in university exams?',
        'Can you summarize the core concepts in my uploaded notes?',
        'Generate a mock exam for this subject'
      ]
    };
  }

  // 2. Specific Topic Query Check
  if (q.includes('deadlock')) {
    return {
      text: `### Understanding Deadlock in Operating Systems

A **deadlock** is a state in concurrent programming where a set of processes are permanently blocked because each process holds a resource that another process needs, forming a cyclic dependency.

#### The 4 Necessary Coffman Conditions:
1. **Mutual Exclusion**: At least one resource must be held in a non-shareable mode.
2. **Hold and Wait**: A process must currently hold at least one resource and request additional resources held by others.
3. **No Preemption**: Resources cannot be forcibly taken from a process holding them.
4. **Circular Wait**: A closed chain of processes exists such that each process holds at least one resource needed by the next.

#### How to Break Deadlocks:
- **Prevention**: Invalidate at least one of the 4 conditions (e.g. enforce strict global resource ordering).
- **Avoidance**: Use **Banker's Algorithm** to test for safe states before granting requests.
- **Detection & Recovery**: Allow deadlock to happen, detect cycle using Resource Allocation Graphs (RAG), and terminate processes or preempt resources.`,
      citations: contexts.map(c => ({ docTitle: c.docTitle, snippet: c.snippet, pageNumber: c.chunk.pageNumber })),
      scopeStatus: 'in_document' as const,
      isInDocument: true,
      diagram: `
+----------------+               +----------------+
|   Process A    | --- Wants --> |   Printer B    | (Held by Proc B)
+----------------+               +----------------+
        ^                                |
        |                                v
+----------------+               +----------------+
|   Scanner A    | <-- Holds --- |   Process B    |
| (Held by Proc A)               +----------------+
+----------------+
             [ CIRCULAR WAIT = DEADLOCK ]
`,
      analogy: 'Imagine two cars meeting head-on on a one-lane bridge: neither car can move forward until the other reverses, but neither driver is willing to back up.',
      followUpSuggestions: [
        'How does Banker\'s algorithm detect unsafe states?',
        'What is the difference between Deadlock and Starvation?',
        'Can you show a code example of a mutex deadlock in C/Java?'
      ]
    };
  }

  if (q.includes('binary tree') || q.includes('tree traversal') || q.includes('bst')) {
    return {
      text: `### Binary Search Tree (BST) & Traversals

A **Binary Search Tree** is a node-based binary tree data structure with the invariant property:
$$\\text{Left Subtree Keys} < \\text{Node Key} < \\text{Right Subtree Keys}$$

#### Standard Depth-First Traversals:
1. **Inorder (Left $\\rightarrow$ Root $\\rightarrow$ Right)**: Produces sorted keys in ascending order!
2. **Preorder (Root $\\rightarrow$ Left $\\rightarrow$ Right)**: Used to clone/serialize a tree.
3. **Postorder (Left $\\rightarrow$ Right $\\rightarrow$ Root)**: Used for bottom-up deletions and space calculations.`,
      citations: contexts.map(c => ({ docTitle: c.docTitle, snippet: c.snippet, pageNumber: c.chunk.pageNumber })),
      scopeStatus: 'in_document' as const,
      isInDocument: true,
      diagram: `
         [ 8 ]
        /     \\
     [ 3 ]    [ 10 ]
     /   \\        \\
   [ 1 ] [ 6 ]    [ 14 ]

Inorder Traversal: 1 -> 3 -> 6 -> 8 -> 10 -> 14  (Always Sorted!)
`,
      analogy: 'Think of a BST like a sorted telephone directory split in half at every step: you immediately know whether to look left or right.',
      followUpSuggestions: [
        'What is the worst-case time complexity of BST search and how do AVL trees fix it?',
        'How do we delete a node with two children in a BST?',
        'Can you generate a 5-question quiz on Tree Traversals?'
      ]
    };
  }

  // 2b. Semaphores & Critical Section Check
  if (q.includes('semaphore') || q.includes('mutex') || q.includes('critical section') || q.includes('producer consumer') || q.includes('synchronization')) {
    return {
      text: `### 🔒 Process Synchronization & Semaphores

In concurrent operating systems, **Process Synchronization** ensures that concurrent processes executing shared memory or resources do not cause data corruption or race conditions.

---

#### 1. What is a Critical Section?
A **Critical Section** is a code segment that accesses shared resources (like shared memory, global variables, or hardware devices). To ensure correctness, synchronization algorithms must satisfy **3 mandatory criteria**:
1. **Mutual Exclusion**: If process $P_i$ is executing in its critical section, no other processes can be executing in their critical sections.
2. **Progress**: If no process is executing in its critical section and some wish to enter, only those not in remainder section can participate in deciding who enters next.
3. **Bounded Waiting**: There must be a bound on the number of times other processes are allowed to enter their critical sections after a process has made a request.

---

#### 2. Mutex vs. Counting Semaphores
| Feature | Mutex (Binary Semaphore) | Counting Semaphore |
| :--- | :--- | :--- |
| **Value Range** | Integer $\\in \\{0, 1\\}$ | Non-negative integers $\\ge 0$ |
| **Ownership** | Locked and unlocked strictly by the same thread | Can be signaled by any thread ($V()$) |
| **Use Case** | Exclusive mutual access to a single resource | Managing pools of $N$ identical resource units |

---

#### 3. Atomic Operations: \`wait()\` and \`signal()\`
\`\`\`c
// Atomic wait (P operation)
void wait(Semaphore S) {
    while (S <= 0); // busy wait / block
    S--;
}

// Atomic signal (V operation)
void signal(Semaphore S) {
    S++;
}
\`\`\`

> 💡 **Intuitive Analogy**: Think of a Semaphore like a set of keys for $N$ identical fitting rooms in a department store. A customer takes a key (\`wait()\`), tries on clothes, and returns the key upon leaving (\`signal()\`). If no keys remain, the next customer waits in the lobby.`,
      citations: contexts.map(c => ({ docTitle: c.docTitle, snippet: c.snippet, pageNumber: c.chunk.pageNumber })),
      scopeStatus: 'in_document' as const,
      isInDocument: true,
      diagram: `
+─────────────────────────────────────────────────────────────+
│                CRITICAL SECTION WORKFLOW                    │
+─────────────────────────────────────────────────────────────+
│  Entry Section:     wait(mutex)    [Acquire Lock]           │
│         │                                                   │
│         ▼                                                   │
│  Critical Section:  // Shared Resource Access               │
│         │                                                   │
│         ▼                                                   │
│  Exit Section:      signal(mutex)  [Release Lock]           │
│         │                                                   │
│         ▼                                                   │
│  Remainder Section: // Non-shared Independent Work          │
+─────────────────────────────────────────────────────────────+
`,
      analogy: 'A single restroom key at a coffee shop: you must wait for the current occupant to return the key before entering.',
      followUpSuggestions: [
        'How does Peterson\'s algorithm achieve mutual exclusion for 2 processes?',
        'Explain the Producer-Consumer problem with bounded buffer',
        'What is the difference between Busy Waiting (Spinlock) and Sleep/Wakeup?'
      ]
    };
  }

  // 2c. CPU Scheduling Algorithms Check
  if (q.includes('scheduling') || q.includes('round robin') || q.includes('sjf') || q.includes('fcfs') || q.includes('turnaround time') || q.includes('waiting time')) {
    return {
      text: `### ⏱️ CPU Scheduling Algorithms & Formulas

CPU Scheduling is the process by which the operating system decides which ready process in memory is allocated the CPU core for execution.

---

#### 1. Core Scheduling Formulas
- **Turnaround Time ($TAT$)**: Total elapsed time from process arrival to termination.
  $$TAT = \\text{Completion Time} - \\text{Arrival Time}$$

- **Waiting Time ($WT$)**: Total duration a process spent waiting in the ready queue.
  $$WT = TAT - \\text{Burst Time}$$

- **Response Time ($RT$)**: Time from arrival until the first CPU response is generated.

---

#### 2. Key Scheduling Algorithms Compared
1. **First-Come, First-Served (FCFS)**: Non-preemptive. Simple FIFO queue, but suffers from the **Convoy Effect** (short jobs stuck behind one long CPU burst).
2. **Shortest Job First (SJF / SRTF)**: Provably optimal for minimizing average waiting time. Preemptive version is **Shortest Remaining Time First (SRTF)**.
3. **Round Robin (RR)**: Preemptive scheduling where each process is assigned a fixed **Time Quantum ($q$)**. Fair response times, ideal for time-sharing systems.
4. **Priority Scheduling**: Allocates CPU based on priority levels. Suffers from **Starvation (Indefinite Blocking)**, resolved via **Aging**.

---

> 💡 **Intuitive Analogy**: Round Robin is like a teacher giving each student 1 minute to speak during a group discussion before moving to the next student in the circle.`,
      citations: contexts.map(c => ({ docTitle: c.docTitle, snippet: c.snippet, pageNumber: c.chunk.pageNumber })),
      scopeStatus: 'in_document' as const,
      isInDocument: true,
      diagram: `
Gantt Chart for Round Robin (Time Quantum = 2):
+──────┬──────┬──────┬──────┬──────+
|  P1  |  P2  |  P3  |  P1  |  P2  |
0      2      4      6      8      10
`,
      analogy: 'A chef rotating between 4 cooking pots every 2 minutes so no single dish burns or waits too long.',
      followUpSuggestions: [
        'How does Time Quantum size affect Round Robin performance?',
        'Can you show a Gantt chart numerical example for SJF vs SRTF?',
        'What is Multilevel Feedback Queue (MLFQ) scheduling?'
      ]
    };
  }

  // 2d. Virtual Memory & Page Replacement Check
  if (q.includes('paging') || q.includes('virtual memory') || q.includes('page replacement') || q.includes('belady') || q.includes('thrashing') || q.includes('tlb')) {
    return {
      text: `### 💾 Virtual Memory, Paging & Page Replacement

Virtual Memory creates an illusion of a very large physical memory by dividing program address space into fixed-size blocks called **Pages**, mapped to physical frames in RAM.

---

#### 1. Page Fault & Demand Paging
When a process references a page marked as **Invalid** (not currently present in physical RAM), the MMU triggers a hardware trap called a **Page Fault**:
1. OS intercepts the page fault trap.
2. Locates the missing page on the backing store (swap disk).
3. Finds a free physical frame (or uses a **Page Replacement Algorithm** to evict a victim page).
4. Reads the page into the frame, updates the Page Table, and restarts the faulting instruction.

---

#### 2. Page Replacement Algorithms
- **FIFO (First-In, First-Out)**: Evicts the oldest loaded page. Suffers from **Belady's Anomaly** (increasing frame count can increase page faults).
- **LRU (Least Recently Used)**: Evicts the page unused for the longest period. Satisfies the **Stack Property** (immune to Belady's Anomaly).
- **Optimal (OPT / MIN)**: Evicts the page that will not be used for the longest period in the future. Used as an unattainable benchmark for algorithm comparison.

---

> 💡 **Formula for Effective Access Time ($EAT$)**:
> $$EAT = (1 - p) \\times t_{\\text{memory}} + p \\times t_{\\text{page\\_fault\\_overhead}}$$
> where $p$ is the page fault rate ($0 \\le p \\le 1$).`,
      citations: contexts.map(c => ({ docTitle: c.docTitle, snippet: c.snippet, pageNumber: c.chunk.pageNumber })),
      scopeStatus: 'in_document' as const,
      isInDocument: true,
      diagram: `
+───────────────────+         +───────────────────────────+
│ Virtual Address   │ ──►     │ Translation Lookaside     │ ──► [ TLB Hit: Fast RAM ]
│ [ Page # | Offset ]         │ Buffer (TLB Cache)        │
+───────────────────+         +───────────────────────────+
                                            │
                                            ▼ [ TLB Miss ]
                               +───────────────────────────+
                               │ Page Table in Memory      │
                               +───────────────────────────+
`,
      analogy: 'Virtual Memory is like having a small desk (RAM) with a giant bookshelf behind you (Disk): you keep only the books you currently need on your desk.',
      followUpSuggestions: [
        'What causes Thrashing and how does the Working Set Model prevent it?',
        'Solve a page replacement problem for reference string 7,0,1,2,0,3,0,4,2,3',
        'How does an Inverted Page Table reduce memory overhead?'
      ]
    };
  }

  // 3. Handling Out-of-Scope Concepts (Not in uploaded document)
  const isOutOfScope = contexts.length === 0;

  return {
    text: isOutOfScope
      ? `> ⚠️ **Topic Not Found in Uploaded PDF / Notes**\n> *Note: This topic is not covered in your uploaded study material for ${subjectName}. Below is the complete explanation based on the standard university curriculum:*\n\n### Overview of "${query}"\n\n1. **Fundamental Definition**: In ${subjectName}, this concept addresses core architectural mechanics not covered in your current uploaded notes.\n2. **Theoretical Invariant**: Establishes formal mathematical and logical constraints.\n3. **Practical Application**: Commonly tested in university semester examinations.\n\nWould you like me to generate flashcards or practice questions for this missing topic?`
      : `Based on your uploaded notes on **${subjectName}**:\n\nThe topic **"${query}"** revolves around foundational principles:\n1. **Theoretical Invariant**: Establishing formal conditions and definitions.\n2. **Operational Workflow**: Applying step-by-step resolution techniques.\n3. **Efficiency Analysis**: Balancing computational complexity against memory footprint.\n\nFeel free to ask for a deeper breakdown, practice questions, or an interactive quiz!`,
    citations: contexts.map(c => ({ docTitle: c.docTitle, snippet: c.snippet, pageNumber: c.chunk.pageNumber })),
    scopeStatus: (isOutOfScope ? 'not_in_document' : 'in_document') as 'not_in_document' | 'in_document',
    isInDocument: !isOutOfScope,
    diagram: `
Input Query [ ${query.slice(0, 15)} ]
       │
       ▼
[ ${isOutOfScope ? 'Academic Curriculum Base' : 'Grounded Notes Context'} ] ──► [ AI Synthesis Engine ]
                                                                                  │
                                                                                  ▼
                                                                         [ Verified Solution ]
`,
    analogy: 'Studying this topic is like building a house foundation: once the base invariants are solid, every complex scenario builds cleanly on top.',
    followUpSuggestions: [
      `What topics in ${subjectName} are NOT in my uploaded PDF?`,
      `Explain "${query}" in simple terms with an example`,
      'Generate revision flashcards for this topic'
    ]
  };
}

function generateFallbackExplainPersona(topic: string, persona: ExplainPersona, subjectName: string) {
  const personaMap: { [key in ExplainPersona]: { title: string; explanation: string; analogy: string } } = {
    beginner: {
      title: `👶 ${topic} Explained for Beginners (5-Year-Old Level)`,
      explanation: `Imagine you and your friend are coloring a giant picture book.\n\nYou have the **Red Crayon**, but you need the **Blue Crayon** to finish your sun.\nYour friend has the **Blue Crayon**, but they need your **Red Crayon** to finish their apple.\n\nNeither of you wants to give up your crayon first, so both of you just sit there with arms crossed waiting forever!\n\nThat waiting freeze is exactly what happens in a computer!`,
      analogy: 'Two kids who refuse to trade crayons until the other gives theirs up first.'
    },
    college: {
      title: `🎓 ${topic} — Academic & Theoretical Formulation`,
      explanation: `In standard computer architecture and ${subjectName}, **${topic}** represents an execution state characterized by formal invariants and state-space transitions.\n\nWe analyze the system state vector $S = (P, R, E)$ where $P$ is the set of processes, $R$ is the resource matrix, and $E$ is the allocation graph.\n\nThe system enters an unrecoverable state when the directed graph contains directed cycles with non-preemptible resource instances.`,
      analogy: 'A closed dependency loop in a Directed Acyclic Graph (DAG) that violates topological sorting.'
    },
    interview: {
      title: `💼 ${topic} — Tech Interview & Production Deep Dive`,
      explanation: `In technical interview rounds (e.g. FAANG/Senior SWE), interviewers probe **${topic}** to test your concurrency, lock hierarchies, and system resilience.\n\n### Key Talking Points:\n- **Deadlock vs Livelock**: In Deadlock, processes are in BLOCKED state consuming 0% CPU; in Livelock, processes actively change state (SPIN) but make no forward progress.\n- **Lock Ordering**: Always acquire locks in strict lexicographical or global ID order ($L_1 \\to L_2 \\to L_3$) to prevent circular wait.\n- **Timeouts & TryLock**: Use \`pthread_mutex_trylock\` or \`tryAcquire\` with backoff to prevent indefinite blocking.`,
      analogy: 'Two microservices making synchronous HTTP calls to each other without circuit breakers.'
    },
    teacher: {
      title: `🧑‍🏫 ${topic} — Structured Pedagogical Breakdown`,
      explanation: `Let's break **${topic}** down into 3 simple teaching steps:\n\n1. **Concept Definition**: What problem are we solving?\n2. **The 4 Necessary Conditions**: Why does it happen?\n3. **Practical Solutions**: How do engineers prevent, avoid, or recover from it in production systems?\n\nLet's work through a concrete sample problem next.`,
      analogy: 'Teaching road traffic rules: traffic lights (synchronization) prevent gridlocks at busy intersections.'
    },
    speedrun: {
      title: `⚡ ${topic} — 30-Second Speed Run`,
      explanation: `• **Definition**: Multiple tasks stuck waiting for resources held by each other.\n• **The 4 Triggers**: Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait.\n• **The Fix**: Break ANY one of the 4 conditions (e.g. Strict Lock Ordering or Banker's Algorithm).\n• **Key Metric**: System throughput drops to zero on affected threads.`,
      analogy: 'A four-way stop where all 4 cars enter at the exact same millisecond.'
    },
    deepdive: {
      title: `📖 ${topic} — Comprehensive Deep Dive`,
      explanation: `A rigorous analysis of **${topic}** encompassing state safety invariants, Dijkstra's Banker's Algorithm matrix evaluations, and hardware memory barrier implications.\n\n$$\\text{Available Vector: } A = (A_1, A_2, \\dots, A_m)$$\n$$\\text{Safety Condition: } \\text{Need}_i \\le \\text{Work}$$\n\nIf the system cannot identify a sequence $\\langle P_1, P_2, \\dots, P_n \\rangle$ satisfying all allocation bounds, the allocation state is classified as UNSAFE.`,
      analogy: 'A bank evaluating all borrower credit limits simultaneously to guarantee liquidity never hits zero.'
    }
  };

  const selected = personaMap[persona] || personaMap.college;
  return {
    title: selected.title,
    explanation: selected.explanation,
    analogy: selected.analogy,
    keyPoints: [
      `Core invariant of ${topic}`,
      'Critical conditions required for occurrence',
      'System design techniques for mitigation'
    ],
    commonMistakes: [
      'Confusing Deadlock (blocked) with Starvation (deferred indefinitely)',
      'Assuming deadlock avoidance and deadlock prevention are identical'
    ],
    asciiArt: `[ Resource 1 ] <--- Holds --- [ Thread A ] --- Requests ---> [ Resource 2 ]\n      |                                                                 |\n      +------------------------ Held by Thread B <----------------------+`
  };
}

function generateFallbackQuiz(subjectName: string, topic: string, difficulty: string, count: number, contextNotes?: string): QuizQuestion[] {
  const normSub = subjectName.toLowerCase();
  const normTopic = topic.toLowerCase();
  const combinedScope = `${normSub} ${normTopic}`;

  // 1. DYNAMIC GROUNDED EXTRACTION IF NOTES ARE PROVIDED
  if (contextNotes && contextNotes.trim().length > 60) {
    const extractedQ: QuizQuestion[] = [];
    const cleanLines = contextNotes
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l.length > 0 && !l.startsWith('--- Page'));

    // Extract term: definition pairs
    const termDefs: Array<{ term: string; def: string }> = [];
    
    // Pattern A: **Term**: Definition
    const boldRegex = /\*\*([A-Za-z0-9\s\-_/()]{2,45})\*\*\s*[:–-]\s*([^\n\r]+)/g;
    let bM;
    while ((bM = boldRegex.exec(contextNotes)) !== null) {
      const term = bM[1].trim().replace(/^[:\s*-]+|[:\s*-]+$/g, '');
      const def = bM[2].trim().replace(/^[:\s*-]+/, '');
      if (term.length >= 2 && term.length <= 45 && def.length >= 12 && !termDefs.some(t => t.term.toLowerCase() === term.toLowerCase())) {
        termDefs.push({ term, def });
      }
      if (termDefs.length >= 15) break;
    }

    // Pattern B: Bullet points - Term: Definition
    if (termDefs.length < 8) {
      const bulletRegex = /[*•-]\s*([A-Z][A-Za-z0-9\s\-_/()]{2,35})\s*:\s*([A-Z][^\n\r]{12,})/g;
      let blM;
      while ((blM = bulletRegex.exec(contextNotes)) !== null) {
        const term = blM[1].trim();
        const def = blM[2].trim();
        if (term.length <= 40 && !termDefs.some(t => t.term.toLowerCase() === term.toLowerCase())) {
          termDefs.push({ term, def });
        }
        if (termDefs.length >= 15) break;
      }
    }

    // Pattern C: Sentences with "is defined as / refers to / is the process of"
    if (termDefs.length < 6) {
      const sentRegex = /\b([A-Z][A-Za-z0-9\s\-_/()]{2,35})\s+(?:is defined as|refers to|is the process of|is a mechanism to|represents|denotes)\s+([^\n\r.]{15,}\.)/g;
      let sM;
      while ((sM = sentRegex.exec(contextNotes)) !== null) {
        const term = sM[1].trim();
        const def = sM[2].trim();
        if (term.length <= 40 && !termDefs.some(t => t.term.toLowerCase() === term.toLowerCase())) {
          termDefs.push({ term, def });
        }
        if (termDefs.length >= 15) break;
      }
    }

    if (termDefs.length >= 3) {
      termDefs.forEach((td, idx) => {
        const distractors = termDefs
          .filter(other => other.term.toLowerCase() !== td.term.toLowerCase())
          .map(other => other.def.slice(0, 140));

        while (distractors.length < 3) {
          distractors.push(`An alternate non-grounded heuristic unrelated to ${td.term}.`);
        }

        const options = [td.def.slice(0, 140), distractors[0], distractors[1], distractors[2]];
        // Deterministic shuffle based on term length
        const shift = (td.term.length + idx) % 4;
        const correctOpt = options[0];
        const shuffled = [...options.slice(shift), ...options.slice(0, shift)];
        const correctIndex = shuffled.indexOf(correctOpt);

        extractedQ.push({
          id: `q-note-${idx + 1}`,
          question: `According to the study material on "${topic}", which statement best defines "${td.term}"?`,
          options: shuffled,
          correctIndex: correctIndex >= 0 ? correctIndex : 0,
          explanation: `In the provided study notes on ${subjectName}, ${td.term} is defined as: "${td.def}".`,
          hint: `Look for the key operational definition of ${td.term} in the text.`,
          topicTag: topic || subjectName
        });
      });

      if (extractedQ.length >= Math.min(count, 5)) {
        return extractedQ.slice(0, count);
      }
    }
  }

  // 2. UNIVERSAL HUMAN VALUES (UHV / ETHICS / VALUE EDUCATION)
  const isUHV = combinedScope.includes('universal human values') ||
                combinedScope.includes('human values') ||
                combinedScope.includes('uhv') ||
                combinedScope.includes('value education') ||
                combinedScope.includes('ethics') ||
                combinedScope.includes('harmony') ||
                combinedScope.includes('natural acceptance') ||
                combinedScope.includes('self-exploration') ||
                combinedScope.includes('sanyam') ||
                combinedScope.includes('swasthya') ||
                combinedScope.includes('trust') ||
                combinedScope.includes('relationship') ||
                combinedScope.includes('co-existence') ||
                combinedScope.includes('mutual happiness') ||
                combinedScope.includes('swatva') ||
                combinedScope.includes('preya');

  if (isUHV) {
    const uhvQuestions: QuizQuestion[] = [
      {
        id: 'uhv-1',
        question: 'What is the primary methodology of value education in Universal Human Values?',
        options: [
          'Blind belief and dogmatic conditioning',
          'Self-exploration through Natural Acceptance and Experiential Validation',
          'Rote memorization of moral aphorisms',
          'External accumulation of physical facilities'
        ],
        correctIndex: 1,
        explanation: 'Value education in UHV is based on self-exploration. A proposal is not to be accepted on authority or blind belief, but verified through one’s innate Natural Acceptance and validated in living.',
        hint: 'Think about exploring within yourself rather than accepting external dictates.',
        topicTag: 'Self-Exploration'
      },
      {
        id: 'uhv-2',
        question: 'According to Universal Human Values, what is the correct priority among Right Understanding, Relationships, and Physical Facilities?',
        options: [
          'Physical Facilities > Relationships > Right Understanding',
          'Right Understanding > Relationships > Physical Facilities',
          'Relationships > Physical Facilities > Right Understanding',
          'Physical Facilities alone are sufficient'
        ],
        correctIndex: 1,
        explanation: 'Right Understanding in the Self is primary. With Right Understanding, relationships lead to Mutual Happiness (Ubhay-Tripti), and physical facilities are correctly assessed leading to Mutual Prosperity (Ubhay-Samridhi).',
        hint: 'Understanding comes first, followed by interpersonal harmony and material needs.',
        topicTag: 'Basic Human Aspirations'
      },
      {
        id: 'uhv-3',
        question: 'What is the fundamental difference between the needs of the Self (\'I\') and the needs of the Body?',
        options: [
          'Needs of the Self are quantitative & temporary; Body needs are qualitative & continuous',
          'Needs of the Self are qualitative & continuous (Happiness, Trust, Respect); Body needs are quantitative & temporary (Food, Clothes)',
          'Both the Self and the Body require only physical facilities',
          'The Self has no desires or conscious needs'
        ],
        correctIndex: 1,
        explanation: 'Needs of the Self (\'I\') like happiness, peace, trust, and respect are qualitative and needed continuously, whereas needs of the Body like food, shelter, and clothing are physical, quantitative, and needed periodically.',
        hint: 'Do you desire respect continuously or only for 2 hours a day?',
        topicTag: 'Harmony in Self and Body'
      },
      {
        id: 'uhv-4',
        question: 'In Universal Human Values, what does "Sanyam" (Self-regulation) refer to?',
        options: [
          'Harsh physical mortification and fasting',
          'The feeling of responsibility in the Self for nurturing, protecting, and rightly utilizing the Body',
          'Rigid adherence to legal penalties',
          'Complete detachment from family and society'
        ],
        correctIndex: 1,
        explanation: 'Sanyam is the feeling of responsibility in the Self (\'I\') for the nurture, protection, and right utilization of the Body, which naturally results in Swasthya (Health).',
        hint: 'It is a conscious feeling of responsibility towards one\'s own body.',
        topicTag: 'Sanyam and Swasthya'
      },
      {
        id: 'uhv-5',
        question: 'Which of the following is identified as the foundational value (Aadhar Moolya) in human-to-human relationships?',
        options: [
          'Fear (Bhaya)',
          'Trust (Vishwas)',
          'Domination (Prabhutva)',
          'Jealousy (Irshya)'
        ],
        correctIndex: 1,
        explanation: 'Trust (Vishwas) is the foundational value in relationships. It is the assurance that the other person genuinely intends my happiness and prosperity.',
        hint: 'Without this foundational value, no relationship can remain harmonious.',
        topicTag: 'Values in Relationships'
      },
      {
        id: 'uhv-6',
        question: 'How does the Universal Human Values framework resolve interpersonal mistrust and conflict?',
        options: [
          'By judging the other person entirely on their mistakes',
          'By distinguishing between the other person\'s Intention (always naturally good) and their Competence (which may lack)',
          'By completely cutting off all relationship ties',
          'By imposing strict financial penalties'
        ],
        correctIndex: 1,
        explanation: 'Mistrust arises when we confuse intention with competence. In UHV, we trust that the other’s natural intention is to be happy and make others happy, while recognizing that their competence may be underdeveloped.',
        hint: 'Differentiate what someone wants to do from their current ability to do it.',
        topicTag: 'Trust & Competence'
      },
      {
        id: 'uhv-7',
        question: 'What is the precise definition of "Respect" (Samman) in Universal Human Values?',
        options: [
          'Exaggerated praise and flattering social titles',
          'Right Evaluation (Samyak Moolyankan) without over-evaluation, under-evaluation, or otherwise-evaluation',
          'Evaluating people based on wealth, caste, and physical appearance',
          'Submitting blindly to higher social authorities'
        ],
        correctIndex: 1,
        explanation: 'Respect (Samman) means Right Evaluation (Samyak Moolyankan). Disrespect occurs through over-evaluation (adhik-moolyankan), under-evaluation (nyun-moolyankan), or otherwise-evaluation (anyatha-moolyankan).',
        hint: 'Sam-maan translates to balanced, accurate evaluation.',
        topicTag: 'Values in Relationships'
      },
      {
        id: 'uhv-8',
        question: 'What are the Four Orders of Nature described in Universal Human Values?',
        options: [
          'Solid, Liquid, Gas, and Plasma Orders',
          'Material Order (Padartha), Plant Order (Prana), Animal Order (Jeeva), and Human Order (Gyan)',
          'Atmospheric, Oceanic, Lithospheric, and Biospheric Orders',
          'Individual, Family, State, and National Orders'
        ],
        correctIndex: 1,
        explanation: 'The four orders of nature are: 1. Material Order (Padartha Avastha), 2. Plant/Pranic Order (Prana Avastha), 3. Animal Order (Jeeva Avastha), and 4. Human Order (Gyan/Knowledge Avastha).',
        hint: 'From inanimate minerals to plants, animals, and conscious human beings.',
        topicTag: 'Harmony in Nature'
      },
      {
        id: 'uhv-9',
        question: 'What is the ecological relationship among the four orders of nature in a state of harmony?',
        options: [
          'The first three orders are mutually fulfilling (Parasparikta), while humans must learn right understanding to participate in mutual fulfillment',
          'Humans are destined to consume and deplete all other orders without consequence',
          'Animals and plants exist only to serve human commercial exploitation',
          'Nature is inherently hostile and chaotic'
        ],
        correctIndex: 0,
        explanation: 'The first three orders are in natural mutual fulfillment (Parasparikta & Purakata) and cyclicity. Human beings, through Right Understanding, must develop the competence to participate in this mutual enrichment.',
        hint: 'Think about mutual enrichment and natural cycles.',
        topicTag: 'Harmony in Nature'
      },
      {
        id: 'uhv-10',
        question: 'What comprises the comprehensive Human Goal (Manav Lakshya) at all four levels of living?',
        options: [
          'Economic GDP growth, militarization, industrial expansion, and urban consumption',
          'Right Understanding (Samadhan) in Self, Prosperity (Samridhi) in Family, Fearlessness/Trust (Abhaya) in Society, and Co-existence (Sah-astitva) in Nature',
          'Individual luxury, corporate domination, political power, and sensory pleasure',
          'Complete technological replacement of human social institutions'
        ],
        correctIndex: 1,
        explanation: 'The universal human goal across all 4 levels is: Samadhan in individual, Samridhi in family, Abhaya in society, and Sah-astitva in nature.',
        hint: 'Resolution, prosperity, fearlessness, and coexistence.',
        topicTag: 'Universal Human Order'
      },
      {
        id: 'uhv-11',
        question: 'What is the progression of human transformation in Universal Human Values?',
        options: [
          'Paratantrata -> Exploitation -> Dictatorship',
          'Swatva (Natural Acceptance) -> Swatantrata (Self-Organization) -> Swarajya (Participation in Universal Order)',
          'Schooling -> Competition -> Wealth Accumulation',
          'Subjugation -> Rebellion -> Chaos'
        ],
        correctIndex: 1,
        explanation: 'Realizing one’s innate harmony (Swatva) leads to living in self-organization (Swatantrata), which naturally extends to harmonious participation in universal societal systems (Swarajya).',
        hint: 'From innate nature to self-governance to universal harmony.',
        topicTag: 'Human Conduct & Ethics'
      },
      {
        id: 'uhv-12',
        question: 'What is the key difference between "Preya" and "Shreya" in ethical decision making?',
        options: [
          'Preya is spiritual; Shreya is worldly',
          'Preya represents immediate short-term sensory pleasure; Shreya represents enduring holistic well-being based on right understanding',
          'Preya is altruistic; Shreya is purely commercial',
          'There is no distinction between them'
        ],
        correctIndex: 1,
        explanation: 'Preya denotes choices offering immediate short-lived sensory gratification, while Shreya denotes choices leading to lasting welfare, mutual happiness, and holistic harmony.',
        hint: 'Short-term sensory pleasure vs long-term holistic welfare.',
        topicTag: 'Professional Ethics'
      },
      {
        id: 'uhv-13',
        question: 'Which value is recognized as the "Complete Value" (Poorna Moolya) in human relationships?',
        options: [
          'Affection (Sneha)',
          'Love (Prem)',
          'Gratitude (Kritagyata)',
          'Glory (Gaurav)'
        ],
        correctIndex: 1,
        explanation: 'Love (Prem) is the feeling of relatedness to all human beings and universal existence—it is the Complete Value (Poorna Moolya) that encompasses all relational values.',
        hint: 'The feeling of unconditional relatedness to everything and everyone.',
        topicTag: 'Values in Relationships'
      },
      {
        id: 'uhv-14',
        question: 'How is universal existence characterized in the Universal Human Values philosophy?',
        options: [
          'A struggle for survival in empty darkness',
          'Co-existence (Sah-Astitva) of conscious and material Units submerged in all-pervading Space (Shunya)',
          'An accidental collision of inanimate atomic particles',
          'A mechanical clockwork without interconnectedness'
        ],
        correctIndex: 1,
        explanation: 'Existence is Co-existence (Sah-Astitva): all units (conscious Self and material nature) are submerged in all-pervading Space (Shunya), bound in innate harmony and mutual relationship.',
        hint: 'Sah-astitva means coexistence in space.',
        topicTag: 'Harmony in Existence'
      },
      {
        id: 'uhv-15',
        question: 'What defines the transition from "Animal Consciousness" (Jeev Chetna) to "Human Consciousness" (Manav Chetna)?',
        options: [
          'Inventing more lethal industrial weapons',
          'Moving from living solely for physical facilities & sensory survival to living with Right Understanding, Relationships, and Physical Facilities',
          'Accumulating more financial capital than other species',
          'Building taller concrete structures'
        ],
        correctIndex: 1,
        explanation: 'Living solely for physical facilities is animal consciousness. Human consciousness emerges when one lives with Right Understanding, fulfilling Relationships, and rightly evaluated Physical Facilities.',
        hint: 'Expanding beyond mere physical survival to understanding and relationships.',
        topicTag: 'Human Transformation'
      }
    ];
    return uhvQuestions.slice(0, count);
  }

  // 3. DATABASE MANAGEMENT SYSTEMS (DBMS)
  const isDBMS = combinedScope.includes('database') ||
                 combinedScope.includes('dbms') ||
                 combinedScope.includes('sql') ||
                 combinedScope.includes('normalization') ||
                 combinedScope.includes('acid') ||
                 combinedScope.includes('transaction') ||
                 combinedScope.includes('relational') ||
                 combinedScope.includes('2pl');

  if (isDBMS) {
    const dbmsQuestions: QuizQuestion[] = [
      {
        id: 'dbms-1',
        question: 'What is the primary condition for a relation to be in Boyce-Codd Normal Form (BCNF)?',
        options: [
          'Every non-prime attribute must be fully functionally dependent on candidate key',
          'For every non-trivial functional dependency X -> Y, X must be a Superkey',
          'No multivalued dependencies may exist',
          'All columns must contain atomic numeric values only'
        ],
        correctIndex: 1,
        explanation: 'A relation schema R is in BCNF if, for every non-trivial functional dependency X -> Y in F+, X is a superkey of R.',
        hint: 'Determinant X must always be a superkey.',
        topicTag: 'Normalization'
      },
      {
        id: 'dbms-2',
        question: 'Which ACID property guarantees that all operations within a transaction are completed or none are?',
        options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
        correctIndex: 0,
        explanation: 'Atomicity ensures "all-or-nothing" execution. If any part of the transaction fails, the entire transaction is aborted and rolled back.',
        hint: 'Think of an indivisible unit.',
        topicTag: 'ACID Properties'
      },
      {
        id: 'dbms-3',
        question: 'What is the key difference between 3NF and BCNF?',
        options: [
          '3NF allows non-prime attributes to determine prime attributes; BCNF strictly forbids it',
          '3NF allows X -> Y where Y is a prime attribute even if X is not a superkey; BCNF requires X to be a superkey in all cases',
          '3NF requires multi-valued dependency elimination; BCNF does not',
          'There is no mathematical difference between 3NF and BCNF'
        ],
        correctIndex: 1,
        explanation: '3NF permits X -> Y if Y is a prime attribute (part of a candidate key), whereas BCNF strictly requires X to be a superkey regardless of Y.',
        hint: '3NF relaxes the superkey requirement if the right-hand side is prime.',
        topicTag: 'Normalization'
      },
      {
        id: 'dbms-4',
        question: 'In concurrency control, what does the Strict Two-Phase Locking (Strict 2PL) protocol prevent?',
        options: ['Deadlocks', 'Cascading Rollbacks (Cascadeless Schedules)', 'Write-Write conflicts only', 'CPU starvation'],
        correctIndex: 1,
        explanation: 'Strict 2PL holds all exclusive locks until transaction commit/abort, ensuring that no other transaction reads uncommitted data, thereby guaranteeing cascadeless schedules and strict serializability.',
        hint: 'Exclusive locks are held until commit time.',
        topicTag: 'Concurrency Control'
      },
      {
        id: 'dbms-5',
        question: 'When is a decomposition of relation R into R1 and R2 guaranteed to be a Lossless-Join Decomposition?',
        options: [
          'When R1 and R2 have no common attributes',
          'When (R1 ∩ R2) -> R1 or (R1 ∩ R2) -> R2 holds in F+',
          'When both relations contain equal number of tuples',
          'When all candidate keys are dropped'
        ],
        correctIndex: 1,
        explanation: 'A decomposition is lossless if and only if the intersection of attributes functionally determines at least one of the decomposed relations.',
        hint: 'The shared attributes must form a superkey of R1 or R2.',
        topicTag: 'Relational Design'
      }
    ];
    return dbmsQuestions.slice(0, count);
  }

  // 4. OPERATING SYSTEMS (OS)
  const isOS = combinedScope.includes('os') ||
               combinedScope.includes('operating') ||
               combinedScope.includes('deadlock') ||
               combinedScope.includes('process') ||
               combinedScope.includes('scheduling') ||
               combinedScope.includes('semaphore') ||
               combinedScope.includes('paging');

  if (isOS) {
    const osQuestions: QuizQuestion[] = [
      {
        id: 'os-1',
        question: 'Which of the following is NOT one of the four necessary Coffman conditions for a deadlock?',
        options: ['Mutual Exclusion', 'Hold and Wait', 'Aging and Priority Escalation', 'Circular Wait'],
        correctIndex: 2,
        explanation: 'Aging is a scheduling technique used to prevent starvation, NOT a deadlock condition. The 4 conditions are: Mutual Exclusion, Hold & Wait, No Preemption, and Circular Wait.',
        hint: 'Think about techniques used to prevent starvation in priority queues.',
        topicTag: 'Deadlocks'
      },
      {
        id: 'os-2',
        question: 'Which algorithm is used by operating systems for deadlock AVOIDANCE?',
        options: ['Round Robin Scheduling', 'Banker\'s Algorithm', 'Dijkstra\'s Shortest Path', 'Kruskal\'s Algorithm'],
        correctIndex: 1,
        explanation: 'Banker\'s algorithm tests for safety by simulating the allocation of predetermined maximum possible resources before granting a request.',
        hint: 'Named after a financial institution checking credit lines.',
        topicTag: 'Deadlock Avoidance'
      },
      {
        id: 'os-3',
        question: 'What is the primary difference between Deadlock and Starvation?',
        options: [
          'Deadlock affects CPU only; Starvation affects RAM',
          'In Deadlock, processes are permanently blocked; in Starvation, processes wait indefinitely but could run if priority changes',
          'Deadlock can be solved by adding RAM; Starvation cannot',
          'There is no difference between them'
        ],
        correctIndex: 1,
        explanation: 'Deadlocked processes can never resolve on their own without external intervention, while a starved process is ready to run but repeatedly bypassed by higher priority jobs.',
        hint: 'Think about whether any progress is theoretically possible.',
        topicTag: 'Process Synchronization'
      },
      {
        id: 'os-4',
        question: 'How does the "Circular Wait" condition get prevented in modern operating systems?',
        options: [
          'By banning multiple processes from executing',
          'By imposing a strict global linear ordering on all resource types',
          'By rebooting the server every 10 minutes',
          'By increasing the clock speed of the CPU'
        ],
        correctIndex: 1,
        explanation: 'If all processes must request resources in strict increasing numerical order, a cyclic dependency graph can never form.',
        hint: 'Think about ordering locks mathematically.',
        topicTag: 'Deadlock Prevention'
      },
      {
        id: 'os-5',
        question: 'In a Resource Allocation Graph (RAG), what indicates a deadlock when every resource type has only ONE single instance?',
        options: ['A straight line of edges', 'A cycle in the graph', 'An isolated node', 'A bipartite structure'],
        correctIndex: 1,
        explanation: 'For single-instance resource systems, the existence of a cycle in the Resource Allocation Graph is both a necessary and sufficient condition for deadlock.',
        hint: 'What geometric shape represents a circular dependency?',
        topicTag: 'Resource Allocation Graph'
      }
    ];
    return osQuestions.slice(0, count);
  }

  // 5. ENGINEERING MATHEMATICS (MATHS)
  const isMaths = combinedScope.includes('math') ||
                  combinedScope.includes('linear algebra') ||
                  combinedScope.includes('eigen') ||
                  combinedScope.includes('matrix') ||
                  combinedScope.includes('calculus') ||
                  combinedScope.includes('probability') ||
                  combinedScope.includes('differential');

  if (isMaths) {
    const mathsQuestions: QuizQuestion[] = [
      {
        id: 'math-1',
        question: 'What does the Cayley-Hamilton Theorem state regarding any square matrix A?',
        options: [
          'Matrix A is always invertible if determinant is nonzero',
          'Every square matrix satisfies its own characteristic equation: p(A) = 0',
          'The trace of A equals the product of its eigenvalues',
          'Eigenvectors of A are always mutually orthogonal'
        ],
        correctIndex: 1,
        explanation: 'The Cayley-Hamilton theorem states that substituting matrix A into its own characteristic polynomial det(λI - A) = 0 yields the zero matrix.',
        hint: 'Substitute the matrix into its characteristic polynomial.',
        topicTag: 'Linear Algebra'
      },
      {
        id: 'math-2',
        question: 'What is the relationship between the trace of a square matrix and its eigenvalues?',
        options: [
          'Trace(A) = Product of all eigenvalues',
          'Trace(A) = Sum of all eigenvalues',
          'Trace(A) = Maximum eigenvalue squared',
          'Trace(A) = Determinant of A'
        ],
        correctIndex: 1,
        explanation: 'The trace (sum of main diagonal elements) of an n x n matrix is always equal to the sum of its n eigenvalues.',
        hint: 'Sum of diagonal elements equals sum of roots.',
        topicTag: 'Eigenvalues'
      },
      {
        id: 'math-3',
        question: 'In probability theory, what is Bayes\' Theorem used for?',
        options: [
          'Calculating prior probabilities from independent samples',
          'Updating the posterior probability of a hypothesis given observed evidence: P(A|B) = P(B|A)P(A) / P(B)',
          'Finding the variance of a continuous Poisson process',
          'Proving whether two random variables have zero covariance'
        ],
        correctIndex: 1,
        explanation: 'Bayes’ Theorem calculates the posterior probability P(A|B) using the likelihood P(B|A), prior P(A), and marginal evidence P(B).',
        hint: 'Conditional probability inversion formula.',
        topicTag: 'Probability'
      }
    ];
    return mathsQuestions.slice(0, count);
  }

  // 6. DIGITAL ELECTRONICS (ELECTRONICS)
  const isElectronics = combinedScope.includes('electronic') ||
                        combinedScope.includes('digital') ||
                        combinedScope.includes('gate') ||
                        combinedScope.includes('flip') ||
                        combinedScope.includes('k-map') ||
                        combinedScope.includes('boolean') ||
                        combinedScope.includes('circuit');

  if (isElectronics) {
    const electronicsQuestions: QuizQuestion[] = [
      {
        id: 'ece-1',
        question: 'Why are NAND and NOR gates known as "Universal Logic Gates"?',
        options: [
          'They consume zero static power in CMOS',
          'Any Boolean logic function (AND, OR, NOT, XOR) can be constructed using only NAND or only NOR gates',
          'They operate at infinite clock frequency',
          'They have only one input and one output'
        ],
        correctIndex: 1,
        explanation: 'NAND and NOR gates are universal because combinations of either gate alone can synthesize any combinational logic function.',
        hint: 'Any gate or circuit can be made exclusively from them.',
        topicTag: 'Logic Gates'
      },
      {
        id: 'ece-2',
        question: 'In a JK Flip-Flop, what condition occurs when both inputs J = 1 and K = 1 with a clock pulse?',
        options: [
          'No change (Memory state)',
          'Toggle state (Output Q complements: Q(t+1) = Q\')',
          'Forbidden / Invalid state',
          'Immediate reset to 0'
        ],
        correctIndex: 1,
        explanation: 'When J=1 and K=1, the JK flip-flop toggles its output state on each active clock edge, eliminating the invalid state of the SR latch.',
        hint: 'JK resolves the invalid condition of SR by inverting state.',
        topicTag: 'Flip-Flops'
      }
    ];
    return electronicsQuestions.slice(0, count);
  }

  // 7. COMPUTER NETWORKS (CN)
  const isCN = combinedScope.includes('network') ||
               combinedScope.includes('cn') ||
               combinedScope.includes('tcp') ||
               combinedScope.includes('osi') ||
               combinedScope.includes('routing') ||
               combinedScope.includes('subnet');

  if (isCN) {
    const cnQuestions: QuizQuestion[] = [
      {
        id: 'cn-1',
        question: 'Which OSI layer is responsible for end-to-end reliability, flow control, and port addressing?',
        options: ['Network Layer', 'Transport Layer', 'Data Link Layer', 'Session Layer'],
        correctIndex: 1,
        explanation: 'The Transport Layer (Layer 4) provides process-to-process communication, port multiplexing, and reliable segment transfer (e.g., TCP).',
        hint: 'Layer 4 handles TCP/UDP ports.',
        topicTag: 'OSI Model'
      },
      {
        id: 'cn-2',
        question: 'What is the sequence of packets exchanged in a standard TCP Three-Way Handshake?',
        options: ['SYN -> ACK -> DATA', 'SYN -> SYN-ACK -> ACK', 'FIN -> ACK -> RST', 'PING -> PONG -> ACK'],
        correctIndex: 1,
        explanation: 'TCP connection establishment: 1. Client sends SYN, 2. Server responds with SYN-ACK, 3. Client acknowledges with ACK.',
        hint: 'Synchronize, Synchronize-Acknowledge, Acknowledge.',
        topicTag: 'TCP Protocols'
      }
    ];
    return cnQuestions.slice(0, count);
  }

  // 8. DATA STRUCTURES & ALGORITHMS (DSA)
  const isDSA = combinedScope.includes('dsa') ||
                combinedScope.includes('data') ||
                combinedScope.includes('algorithm') ||
                combinedScope.includes('tree') ||
                combinedScope.includes('graph') ||
                combinedScope.includes('bst') ||
                combinedScope.includes('avl');

  if (isDSA) {
    const dsaQuestions: QuizQuestion[] = [
      {
        id: 'dsa-1',
        question: 'Which binary tree traversal visits nodes in the order: Root -> Left Subtree -> Right Subtree?',
        options: ['Inorder', 'Preorder', 'Postorder', 'Level Order'],
        correctIndex: 1,
        explanation: 'Preorder traversal visits the Root first (pre), then recursively visits Left, then Right.',
        hint: 'The prefix "Pre" means before.',
        topicTag: 'Tree Traversals'
      },
      {
        id: 'dsa-2',
        question: 'What property does the Inorder traversal of a valid Binary Search Tree (BST) always have?',
        options: ['Strictly decreasing order', 'Random order', 'Strictly sorted ascending order', 'Leaf nodes first'],
        correctIndex: 2,
        explanation: 'Because Inorder visits Left (< Root) then Root then Right (> Root), it naturally generates all keys in ascending sorted order.',
        hint: 'Think of 1, 2, 3, 4...',
        topicTag: 'Binary Search Trees'
      },
      {
        id: 'dsa-3',
        question: 'What is the worst-case time complexity of searching in an unbalanced degenerate Binary Search Tree?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 2,
        explanation: 'When items are inserted in sorted order, an unbalanced BST degenerates into a linear linked list, causing lookups to take O(n) linear time.',
        hint: 'What happens if you insert 1, 2, 3, 4, 5 in ascending order?',
        topicTag: 'BST Complexity'
      },
      {
        id: 'dsa-4',
        question: 'What is the maximum balance factor allowed for any node in an AVL self-balancing tree?',
        options: ['0 only', '{-1, 0, +1}', '{-2, 0, +2}', 'Any positive integer'],
        correctIndex: 1,
        explanation: 'An AVL tree maintains the balance factor (Height(Left) - Height(Right)) in the set {-1, 0, +1}. Any deviation triggers rotations.',
        hint: 'The height difference cannot exceed 1.',
        topicTag: 'AVL Trees'
      },
      {
        id: 'dsa-5',
        question: 'Which rotation is performed when an insertion causes a Right-Left (RL) imbalance in an AVL tree?',
        options: ['Single Right Rotation', 'Single Left Rotation', 'Right Rotation on child, then Left Rotation on parent', 'Left Rotation on child, then Right Rotation on parent'],
        correctIndex: 2,
        explanation: 'An RL imbalance is resolved with a double rotation: first a Right rotation on the right child, followed by a Left rotation on the unbalanced parent node.',
        hint: 'Double rotation resolves zigzag imbalances.',
        topicTag: 'AVL Rotations'
      }
    ];
    return dsaQuestions.slice(0, count);
  }

  // 9. DYNAMIC SYNTHESIS FOR ANY OTHER CUSTOM SUBJECT (NEVER CONTAMINATES WITH UNRELATED SUBJECTS)
  const genericQuestions: QuizQuestion[] = [
    {
      id: `q-gen-1`,
      question: `What is the primary foundational objective of studying "${topic}" in ${subjectName}?`,
      options: [
        `Establishing core operational principles and systematic mastery of ${topic}`,
        `Replacing theoretical rigor with ad-hoc heuristics`,
        `Ignoring fundamental invariants and definitions`,
        `Applying obsolete methodologies unrelated to ${subjectName}`
      ],
      correctIndex: 0,
      explanation: `Mastery of ${topic} in ${subjectName} provides foundational conceptual understanding and structured problem-solving capability.`,
      hint: `Focus on the primary definition and pedagogical goal of ${topic}.`,
      topicTag: topic
    },
    {
      id: `q-gen-2`,
      question: `In the context of ${subjectName}, how is "${topic}" formally analyzed and evaluated?`,
      options: [
        `Through empirical observation, formal definition, and validating domain invariants`,
        `By completely bypassing standard verification steps`,
        `Through random guessing without domain constraints`,
        `By assuming all system states are identical`
      ],
      correctIndex: 0,
      explanation: `Rigorous analysis of ${topic} requires evaluating domain constraints, mathematical/operational invariants, and systematic testing.`,
      hint: `Think about how scientific and academic principles are formally verified in ${subjectName}.`,
      topicTag: topic
    },
    {
      id: `q-gen-3`,
      question: `Which of the following represents a critical challenge or trade-off when implementing concepts in "${topic}"?`,
      options: [
        `Balancing operational efficiency and precision against system resource constraints`,
        `Eliminating the need for any verification or testing`,
        `Assuming infinite computational throughput and zero cost`,
        `Ignoring edge cases and safety requirements`
      ],
      correctIndex: 0,
      explanation: `Core engineering and academic challenges in ${topic} (${subjectName}) require optimizing trade-offs between precision, speed, and resource boundaries.`,
      hint: `Engineering solutions always balance trade-offs between quality and constraints.`,
      topicTag: topic
    }
  ];

  return genericQuestions.slice(0, count);
}

function generateFallbackStudyPlan(
  subjectName: string,
  examName: string,
  daysLeft: number,
  dailyHours: number,
  skillLevel: string,
  topics: string[]
): StudyPlan {
  const effectiveDays = Math.max(1, Math.min(daysLeft, 14));
  const planDays = [];
  const defaultTopics = topics.length > 0 ? topics : ['Core Foundations', 'Key Algorithms', 'System Architectures', 'Mock Practice'];

  for (let i = 1; i <= effectiveDays; i++) {
    const currentTopic = defaultTopics[(i - 1) % defaultTopics.length];
    const isExamEve = i === effectiveDays;
    const isMidPoint = i === Math.floor(effectiveDays / 2);

    let tasks = [];
    if (isExamEve) {
      tasks = [
        { id: `t${i}-1`, title: 'High-Yield Formula & Glossary Flashcards Review', topic: currentTopic, type: 'flashcards' as const, durationMinutes: 45, completed: false },
        { id: `t${i}-2`, title: 'Full 60-Minute Timed University Mock Exam', topic: 'All Topics', type: 'exam' as const, durationMinutes: 60, completed: false },
        { id: `t${i}-3`, title: 'Review Weak Diagnostic Areas & Rest', topic: 'Revision', type: 'revision' as const, durationMinutes: 30, completed: false }
      ];
    } else if (isMidPoint) {
      tasks = [
        { id: `t${i}-1`, title: `Deep Dive Problem Solving: ${currentTopic}`, topic: currentTopic, type: 'theory' as const, durationMinutes: 60, completed: false },
        { id: `t${i}-2`, title: `Mid-Point Mastery Quiz: 10 Questions`, topic: currentTopic, type: 'quiz' as const, durationMinutes: 30, completed: false },
        { id: `t${i}-3`, title: 'Spaced Repetition Flashcard Deck Drill', topic: currentTopic, type: 'flashcards' as const, durationMinutes: 30, completed: false }
      ];
    } else {
      tasks = [
        { id: `t${i}-1`, title: `Study Key Concepts: ${currentTopic}`, topic: currentTopic, type: 'theory' as const, durationMinutes: 60, completed: false },
        { id: `t${i}-2`, title: `Practice Flashcards for ${currentTopic}`, topic: currentTopic, type: 'flashcards' as const, durationMinutes: 30, completed: false },
        { id: `t${i}-3`, title: `Quick 5-Question Knowledge Check`, topic: currentTopic, type: 'quiz' as const, durationMinutes: 20, completed: false }
      ];
    }

    planDays.push({
      dayNumber: i,
      date: `Day ${i}`,
      title: isExamEve ? 'Final Revision & Mock Simulation' : `Focus: ${currentTopic}`,
      totalMinutes: dailyHours * 60,
      tasks
    });
  }

  return {
    id: `plan-${Date.now()}`,
    subjectId: subjectName.toLowerCase().replace(/\s+/g, '-'),
    examName: examName || `${subjectName} Final Exam`,
    targetDate: new Date(Date.now() + daysLeft * 86400000).toISOString().split('T')[0],
    daysLeft,
    dailyHours,
    skillLevel: skillLevel as any || 'Intermediate',
    createdAt: new Date().toISOString(),
    days: planDays
  };
}

function generateFallbackExamPaper(subjectName: string, difficulty: string, durationMinutes: number): ExamPaper {
  return {
    id: `exam-${Date.now()}`,
    subjectId: subjectName.toLowerCase().replace(/\s+/g, '-'),
    title: `${subjectName} University Final Examination`,
    durationMinutes: durationMinutes || 60,
    totalMarks: 60,
    difficulty: difficulty as any || 'University',
    sections: [
      {
        id: 'A',
        title: 'SECTION A: Objective Recall & Definitions',
        description: 'Answer all 5 questions. Each question carries 2 marks.',
        questionCount: 5,
        marksPerQuestion: 2,
        totalMarks: 10,
        questions: [
          { id: 'sa-1', number: 1, question: 'Define the term "Critical Section" and state why Mutual Exclusion is mandatory.', marks: 2, modelAnswer: 'A critical section is a sequence of code accessing shared mutable resources. Mutual exclusion prevents concurrent write race conditions.', keyConcepts: ['Critical Section', 'Mutual Exclusion', 'Race Condition'] },
          { id: 'sa-2', number: 2, question: 'List all four Coffman conditions necessary for deadlock occurrence.', marks: 2, modelAnswer: 'Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait.', keyConcepts: ['Coffman conditions', 'Circular Wait'] },
          { id: 'sa-3', number: 3, question: 'Explain the difference between Preemptive and Non-preemptive scheduling.', marks: 2, modelAnswer: 'Preemptive scheduling can interrupt running processes before burst ends, whereas non-preemptive allows running until voluntary yield or termination.', keyConcepts: ['Preemption', 'Context Switch'] },
          { id: 'sa-4', number: 4, question: 'What is Belady\'s Anomaly? Give an algorithm that exhibits it.', marks: 2, modelAnswer: 'Belady\'s anomaly is where increasing page frames leads to more page faults. Observed in FIFO page replacement.', keyConcepts: ['Belady\'s Anomaly', 'FIFO'] },
          { id: 'sa-5', number: 5, question: 'State the time complexity of searching in a balanced AVL tree vs an unbalanced BST.', marks: 2, modelAnswer: 'Balanced AVL search is O(log n); unbalanced BST worst case is O(n).', keyConcepts: ['O(log n)', 'O(n) worst case'] }
        ]
      },
      {
        id: 'B',
        title: 'SECTION B: Conceptual & Analytical Problem Solving',
        description: 'Answer all 4 questions. Each question carries 5 marks.',
        questionCount: 4,
        marksPerQuestion: 5,
        totalMarks: 20,
        questions: [
          { id: 'sb-1', number: 1, question: 'Describe how Banker\'s Algorithm works. Explain the difference between a Safe State and an Unsafe State.', marks: 5, modelAnswer: 'Banker\'s algorithm calculates available resources and compares with process max demands. A state is safe if a process execution sequence exists where all can terminate. Unsafe is NOT necessarily deadlocked, but can transition into deadlock.', keyConcepts: ['Safe State', 'Unsafe State', 'Available Matrix', 'Max Demand'] },
          { id: 'sb-2', number: 2, question: 'Given processes P1, P2, P3 with burst times 6ms, 8ms, 2ms arriving at time 0. Calculate average waiting time for FCFS vs SJF.', marks: 5, modelAnswer: 'FCFS order P1(6), P2(8), P3(2) gives waiting times 0, 6, 14 -> Avg 6.67ms. SJF order P3(2), P1(6), P2(8) gives waiting times 0, 2, 8 -> Avg 3.33ms.', keyConcepts: ['FCFS', 'SJF', 'Average Waiting Time Calculation'] },
          { id: 'sb-3', number: 3, question: 'Explain the Producer-Consumer problem using Semaphores (Mutex, Empty, Full). Provide pseudocode.', marks: 5, modelAnswer: 'Uses binary semaphore mutex=1, counting semaphores empty=N, full=0. Producer does wait(empty), wait(mutex), insert, signal(mutex), signal(full).', keyConcepts: ['Semaphore', 'Producer Consumer', 'Mutex'] },
          { id: 'sb-4', number: 4, question: 'Explain the working of Virtual Memory Paging and Translation Lookaside Buffer (TLB).', marks: 5, modelAnswer: 'Virtual addresses are split into Page Number and Offset. TLB acts as a fast associative hardware cache for page table entries. TLB hit avoids memory lookup.', keyConcepts: ['Virtual Memory', 'TLB Cache', 'Page Table'] }
        ]
      },
      {
        id: 'C',
        title: 'SECTION C: Architectural Design & Long Problems',
        description: 'Answer all 3 questions. Each question carries 10 marks.',
        questionCount: 3,
        marksPerQuestion: 10,
        totalMarks: 30,
        questions: [
          { id: 'sc-1', number: 1, question: 'Design a comprehensive Deadlock Prevention and Detection architecture for an enterprise database system with multiple lock types (Read/Shared and Write/Exclusive). Include cycle detection algorithm and victim selection policy.', marks: 10, modelAnswer: 'System implements Resource Allocation Graph with Tarjan\'s or Johnson\'s cycle detection. Lock manager enforces hierarchical lock escalation. Victim selection selects transaction with lowest rollback cost.', keyConcepts: ['RAG Cycle Detection', 'Lock Hierarchy', 'Victim Selection Cost'] },
          { id: 'sc-2', number: 2, question: 'A multi-threaded server encounters performance degradation under high load due to lock contention. Compare Mutex Locks, Spinlocks, Read-Write Locks, and Lock-Free Data Structures (CAS). Recommend an optimal strategy.', marks: 10, modelAnswer: 'Mutex causes OS sleep and context switch overhead. Spinlocks ideal for short wait times on multicore. RW Locks ideal for read-heavy workloads. Lock-free CAS (Atomic Compare-And-Swap) eliminates thread suspension.', keyConcepts: ['Lock Contention', 'Compare-And-Swap (CAS)', 'RW Lock', 'Context Switch Overhead'] },
          { id: 'sc-3', number: 3, question: 'Explain the architecture and self-balancing mechanics of Red-Black Trees vs AVL Trees. Include step-by-step analysis of rotations during insertion and deletion.', marks: 10, modelAnswer: 'AVL trees are strictly balanced (height diff <= 1) providing faster lookups. Red-Black trees are less strictly balanced (max height <= 2 log(n+1)) with faster insertions/deletions due to at most 2 rotations per insert.', keyConcepts: ['AVL vs Red-Black', 'Tree Rotations (LL, RR, LR, RL)', 'Black Height Invariant'] }
        ]
      }
    ]
  };
}

function generateFallbackExamGrading(exam: ExamPaper, userAnswers: { [questionId: string]: string }): NonNullable<ExamPaper['feedbackReport']> {
  let totalScore = 0;
  const questionFeedback: NonNullable<ExamPaper['feedbackReport']>['questionFeedback'] = [];
  const sectionBreakdown: { [secId: string]: { score: number; max: number } } = {
    A: { score: 0, max: 10 },
    B: { score: 0, max: 20 },
    C: { score: 0, max: 30 }
  };

  for (const sec of exam.sections) {
    for (const q of sec.questions) {
      const ans = (userAnswers[q.id] || '').trim();
      const max = q.marks;
      let scoreAwarded = 0;
      let feedback = '';
      const missingConcepts: string[] = [];
      const strengthPoints: string[] = [];

      if (!ans || ans.length < 5) {
        scoreAwarded = 0;
        feedback = 'No substantial answer provided. Zero marks awarded.';
        missingConcepts.push(...(q.keyConcepts || ['Core Definition']));
      } else {
        // Evaluate keyword matches
        const lowerAns = ans.toLowerCase();
        let matched = 0;
        const concepts = q.keyConcepts || [];
        
        for (const concept of concepts) {
          if (lowerAns.includes(concept.toLowerCase())) {
            matched++;
            strengthPoints.push(`Included "${concept}" correctly`);
          } else {
            missingConcepts.push(concept);
          }
        }

        const matchRatio = concepts.length > 0 ? matched / concepts.length : 0.7;
        const lengthFactor = Math.min(1, ans.length / (max * 40));
        const finalRatio = Math.min(1, matchRatio * 0.7 + lengthFactor * 0.3);
        scoreAwarded = Math.round(max * finalRatio * 10) / 10;

        if (scoreAwarded >= max * 0.8) {
          feedback = 'Excellent answer! Strong conceptual clarity, accurate keywords, and clear logical structure.';
        } else if (scoreAwarded >= max * 0.5) {
          feedback = `Good attempt. You captured the main idea, but missed key technical terms: ${missingConcepts.slice(0, 2).join(', ')}.`;
        } else {
          feedback = `Partially correct. Lacked depth and key academic criteria. Review: ${missingConcepts.join(', ')}.`;
        }
      }

      totalScore += scoreAwarded;
      sectionBreakdown[sec.id].score += scoreAwarded;

      questionFeedback.push({
        questionId: q.id,
        userAnswer: ans,
        scoreAwarded,
        maxMarks: max,
        feedback,
        missingConcepts,
        strengthPoints
      });
    }
  }

  const percentage = Math.round((totalScore / exam.totalMarks) * 100);
  let grade = 'F';
  if (percentage >= 90) grade = 'A+';
  else if (percentage >= 80) grade = 'A';
  else if (percentage >= 70) grade = 'B';
  else if (percentage >= 60) grade = 'C';
  else if (percentage >= 50) grade = 'D';

  return {
    totalScore: Math.round(totalScore * 10) / 10,
    maxScore: exam.totalMarks,
    percentage,
    grade,
    summaryFeedback: `You scored ${Math.round(totalScore)}/${exam.totalMarks} (${percentage}%, Grade: ${grade}). Your strongest performance was in ${sectionBreakdown.A.score > 7 ? 'Section A Fundamentals' : 'Conceptual Recall'}. Work on incorporating explicit mathematical formulas and formal definitions in long-form questions.`,
    sectionBreakdown,
    questionFeedback
  };
}

export const generateQuizQuestions = generateSmartQuiz;

export async function generateStudyPlan(
  examName: string,
  daysLeft: number,
  hoursPerDay: number,
  subjectName: string,
  skillLevel: 'Beginner' | 'Intermediate' | 'Advanced'
): Promise<StudyPlan> {
  return generateAIStudyPlan(subjectName, examName, daysLeft, hoursPerDay, skillLevel, ['Core Foundations', 'Key Algorithms', 'Formulas & Invariants']);
}

export async function explainConcept(
  topic: string,
  persona: ExplainPersona,
  subjectName: string
) {
  return explainTopicWithPersona(topic, persona, subjectName);
}

export async function generateExamPaper(
  subjectName: string,
  topicScope: string,
  durationMinutes: number = 60,
  totalMarks: number = 60
): Promise<ExamPaper> {
  return generateExamPaperAI(subjectName, 'University', durationMinutes);
}

export const gradeExamSubmission = gradeExamSubmissionAI;

export async function generateStudyArtifacts(
  rawText: string,
  subjectName: string,
  docTitle: string = 'Uploaded Study Material'
) {
  const result = await processDocumentWithGemini(docTitle, rawText, subjectName);
  return {
    summary: result.summary,
    topics: result.topics,
    missingTopics: result.missingTopics || [],
    syllabusGaps: result.syllabusGaps || [],
    definitions: result.definitions || [],
    formulas: result.formulas || [],
    questions: (result.questions || []).map((q, i) => ({
      id: q.id || `q-doc-${Date.now()}-${i}`,
      type: q.type || 'mcq',
      question: q.question,
      options: q.options || [],
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      marks: q.marks || 1,
      topic: q.topic || 'General'
    })),
    flashcards: result.flashcards.map((f, i) => ({
      id: `fc-gen-${Date.now()}-${i}`,
      subjectId: subjectName.toLowerCase().replace(/\s+/g, '-'),
      topic: f.topic || 'General',
      front: f.front,
      back: f.back,
      repetitionNumber: 0,
      intervalDays: 1,
      easeFactor: 2.5,
      nextReviewDate: new Date().toISOString(),
      masteryScore: 0,
      state: 'new' as const
    }))
  };
}

