import { 
  StudyDocument, 
  DocumentChunk, 
  ChatMessage, 
  ExplainPersona, 
  RAGResponse, 
  RAGCitation, 
  ConfidenceLevel, 
  RAGScopeStatus 
} from '../types';
import { 
  RetrievedContext, 
  RAG_CONFIG, 
  tokenize, 
  computeLexicalScore, 
  computeMetadataScore, 
  createSnippet, 
  rerankWithDiversity,
  retrieveRelevantChunks 
} from './rag';
import { generateQueryEmbedding, cosineSimilarity } from './embeddings';
import { vectorStore } from './vectorStore';
import { buildRAGContext } from './contextBuilder';
import { chatWithNotes } from './gemini';

export interface RAGPipelineOptions {
  query: string;
  documents: StudyDocument[];
  selectedDocId?: string | null;
  selectedSubjectId?: string | null;
  chatHistory?: ChatMessage[];
  persona?: ExplainPersona;
  userId?: string;
  debug?: boolean;
}

/**
 * Domain-specific technical terms for deterministic query expansion
 */
const TECHNICAL_EXPANSIONS: Record<string, string[]> = {
  'deadlock': ['coffman conditions', 'circular wait', 'banker algorithm', 'mutual exclusion', 'hold and wait'],
  'paging': ['page table', 'virtual memory', 'page fault', 'frame', 'address translation', 'tlb'],
  'bst': ['binary search tree', 'inorder traversal', 'left subtree', 'right subtree'],
  'avl': ['balance factor', 'rotations', 'll rr lr rl', 'height balanced'],
  'bcnf': ['boyce codd', 'functional dependency', 'superkey', 'determinant'],
  'acid': ['atomicity', 'consistency', 'isolation', 'durability', 'transactions', '2pl'],
  'scheduling': ['round robin', 'sjf', 'fcfs', 'priority', 'quantum', 'turnaround time'],
  'semaphore': ['mutex', 'critical section', 'wait signal', 'p v operations'],
  'dijkstra': ['shortest path', 'graph', 'priority queue', 'greedy', 'adjacency list'],
  'tree traversal': ['inorder', 'preorder', 'postorder', 'level order'],
};

/**
 * Lightweight conversational query rewriting.
 * Resolves pronouns ("it", "its", "they", "this algorithm", "that condition") using recent chat turns.
 */
export function rewriteConversationalQuery(query: string, history?: ChatMessage[]): string {
  if (!history || history.length === 0) return query;

  const lowerQuery = query.toLowerCase().trim();
  const pronounRegex = /\b(it|its|they|them|their|this|that|these|those|the same|such)\b/i;

  if (!pronounRegex.test(lowerQuery)) {
    return query;
  }

  // Look back at the last 2-4 messages to find key academic noun phrases
  const recentTurns = history.slice(-4);
  let resolvedEntity = '';

  for (let i = recentTurns.length - 1; i >= 0; i--) {
    const text = recentTurns[i].text;
    
    // Check for bold terms like **Deadlock** or headings
    const boldMatch = text.match(/\*\*([A-Za-z0-9\s\-]{3,30})\*\*/);
    if (boldMatch) {
      resolvedEntity = boldMatch[1].trim();
      break;
    }

    // Check for known technical terms
    for (const term of Object.keys(TECHNICAL_EXPANSIONS)) {
      if (text.toLowerCase().includes(term)) {
        resolvedEntity = term;
        break;
      }
    }
    if (resolvedEntity) break;
  }

  if (resolvedEntity && !lowerQuery.includes(resolvedEntity.toLowerCase())) {
    return `${resolvedEntity} ${query}`;
  }

  return query;
}

/**
 * Lightweight deterministic query expansion
 */
export function expandQuery(query: string): string {
  const lowerQuery = query.toLowerCase();
  const expansions: string[] = [query];

  for (const [key, relatedTerms] of Object.entries(TECHNICAL_EXPANSIONS)) {
    if (lowerQuery.includes(key)) {
      // Add top 2 related terms
      expansions.push(...relatedTerms.slice(0, 2));
    }
  }

  return expansions.join(' ');
}

/**
 * Central Production RAG Orchestrator:
 * 1. Conversational Query Rewrite
 * 2. Query Preprocessing & Expansion
 * 3. Dense Vector Search + Sparse BM25 Lexical Search (Hybrid)
 * 4. Thresholding & User/Subject/Doc Scoping
 * 5. MMR Diversity Reranking
 * 6. Structured Context Construction
 * 7. Grounded Gemini Execution
 * 8. Citation & Hallucination Verification
 * 9. Fallback Handling
 */
export async function retrieveAndGenerateAnswer(options: RAGPipelineOptions): Promise<RAGResponse> {
  const startTime = Date.now();
  const {
    query,
    documents,
    selectedDocId,
    selectedSubjectId,
    chatHistory = [],
    persona = 'college',
    userId,
    debug = false
  } = options;

  const isDebug = debug || (typeof window !== 'undefined' && localStorage.getItem('genamigos_rag_debug') === 'true');

  // 1. Conversational Query Rewrite
  const standaloneQuery = rewriteConversationalQuery(query, chatHistory);
  const expandedQuery = expandQuery(standaloneQuery);

  if (isDebug) {
    console.log('[RAG Debug] Original Query:', query);
    console.log('[RAG Debug] Standalone Rewritten Query:', standaloneQuery);
    console.log('[RAG Debug] Expanded Query:', expandedQuery);
  }

  // 2. Filter Candidate Documents by Scoping
  let candidateDocs = documents;
  if (selectedDocId) {
    candidateDocs = documents.filter(d => d.id === selectedDocId);
  } else if (selectedSubjectId) {
    candidateDocs = documents.filter(d => d.subjectId === selectedSubjectId);
  }

  // Apply user isolation on documents if userId is set
  if (userId) {
    candidateDocs = candidateDocs.filter(d => !d.chunks?.[0]?.metadata?.userId || d.chunks[0].metadata.userId === userId);
  }

  // 3. Multi-Stage Hybrid Retrieval
  let retrievedChunks: RetrievedContext[] = [];
  let isFallbackMode = false;

  try {
    // Stage A: Dense Semantic Search via Embeddings
    const queryEmbedding = await generateQueryEmbedding(standaloneQuery);
    const queryTokens = tokenize(expandedQuery);

    // Search local vector index
    const vectorResults = await vectorStore.search(queryEmbedding, {
      userId,
      subjectId: selectedSubjectId || undefined,
      docId: selectedDocId || undefined,
      topK: 12,
      minSimilarity: 0.15
    });

    const vectorMap = new Map<string, number>();
    vectorResults.forEach(vr => {
      vectorMap.set(vr.chunk.id, vr.similarity);
    });

    // Stage B: Hybrid Merge with BM25 Lexical Score across candidate docs
    const candidateChunks: RetrievedContext[] = [];

    for (const doc of candidateDocs) {
      if (!doc.chunks || doc.chunks.length === 0) continue;

      for (const chunk of doc.chunks) {
        const semScore = vectorMap.get(chunk.id) || 
          (chunk.embedding && chunk.embedding.length > 0 
            ? cosineSimilarity(queryEmbedding, chunk.embedding) 
            : 0);

        const lexScore = computeLexicalScore(expandedQuery, chunk.text, queryTokens);
        const metaScore = computeMetadataScore(standaloneQuery, chunk, doc);

        // Weighted Hybrid Score
        const hybridScore = 
          RAG_CONFIG.semanticWeight * semScore +
          RAG_CONFIG.lexicalWeight * lexScore +
          RAG_CONFIG.metadataWeight * metaScore;

        if (hybridScore >= RAG_CONFIG.minRelevanceScore || (semScore > 0.45) || (lexScore > 0.35)) {
          candidateChunks.push({
            chunk,
            docTitle: doc.title || doc.fileName,
            score: hybridScore,
            semanticScore: semScore,
            lexicalScore: lexScore,
            metadataScore: metaScore,
            snippet: createSnippet(chunk.text, queryTokens)
          });
        }
      }
    }

    // Sort by hybrid score
    candidateChunks.sort((a, b) => b.score - a.score);

    // Stage C: Reranking with Maximal Marginal Relevance (MMR)
    retrievedChunks = rerankWithDiversity(candidateChunks, RAG_CONFIG.rerankTopK);

  } catch (err) {
    console.warn('[RAG Pipeline] Dense retrieval error, triggering lexical fallback:', err);
    isFallbackMode = true;
    retrievedChunks = retrieveRelevantChunks(expandedQuery, candidateDocs, RAG_CONFIG.rerankTopK);
  }

  // 4. Calculate Retrieval Confidence
  let confidence: ConfidenceLevel = 'low';
  let confidenceScore = 0;

  if (retrievedChunks.length > 0) {
    const topScore = retrievedChunks[0].score;
    confidenceScore = topScore;

    if (topScore >= 0.70 && retrievedChunks.length >= 2) {
      confidence = 'high';
    } else if (topScore >= 0.40) {
      confidence = 'medium';
    } else {
      confidence = 'low';
    }
  }

  if (isDebug) {
    console.log('[RAG Debug] Retrieved Chunks:', retrievedChunks);
    console.log('[RAG Debug] Confidence:', confidence, `(${confidenceScore.toFixed(2)})`);
  }

  // 5. Build RAG Context & Execute Grounded Gemini
  const activeSubject = documents.find(d => d.subjectId === selectedSubjectId);
  const subjectName = activeSubject ? activeSubject.subjectId.toUpperCase() : 'General Academic Notes';

  const historyTurns = chatHistory.map(m => ({
    role: m.sender === 'user' ? ('user' as const) : ('model' as const),
    text: m.text
  }));

  const aiResult = await chatWithNotes(
    standaloneQuery,
    retrievedChunks,
    historyTurns,
    subjectName,
    persona
  );

  // 6. Strict Citation & Hallucination Validation
  const validatedCitations: RAGCitation[] = [];
  const validChunkMap = new Map<string, DocumentChunk>();
  retrievedChunks.forEach(rc => validChunkMap.set(rc.chunk.id, rc.chunk));

  if (aiResult.citations && aiResult.citations.length > 0) {
    for (const cit of aiResult.citations) {
      // Find matching retrieved chunk
      const matchingContext = retrievedChunks.find(rc => 
        rc.docTitle.toLowerCase() === cit.docTitle.toLowerCase() ||
        (cit.pageNumber !== undefined && rc.chunk.pageNumber === cit.pageNumber) ||
        rc.chunk.text.toLowerCase().includes(cit.snippet.toLowerCase().slice(0, 30))
      );

      if (matchingContext) {
        validatedCitations.push({
          docId: matchingContext.chunk.docId,
          docTitle: matchingContext.docTitle,
          chunkId: matchingContext.chunk.id,
          snippet: cit.snippet || matchingContext.snippet,
          pageNumber: matchingContext.chunk.pageNumber,
          sectionTitle: matchingContext.chunk.sectionTitle
        });
      } else if (retrievedChunks.length > 0) {
        // Fallback to highest scoring retrieved chunk to prevent hallucinated page numbers
        const top = retrievedChunks[0];
        validatedCitations.push({
          docId: top.chunk.docId,
          docTitle: top.docTitle,
          chunkId: top.chunk.id,
          snippet: top.snippet,
          pageNumber: top.chunk.pageNumber,
          sectionTitle: top.chunk.sectionTitle
        });
      }
    }
  } else if (retrievedChunks.length > 0 && aiResult.isInDocument) {
    // Auto-populate verified citations from top retrieved chunks
    retrievedChunks.slice(0, 3).forEach(rc => {
      validatedCitations.push({
        docId: rc.chunk.docId,
        docTitle: rc.docTitle,
        chunkId: rc.chunk.id,
        snippet: rc.snippet,
        pageNumber: rc.chunk.pageNumber,
        sectionTitle: rc.chunk.sectionTitle
      });
    });
  }

  // If no chunks were retrieved or out-of-document detected
  let scopeStatus: RAGScopeStatus = aiResult.scopeStatus || 'in_document';
  let isInDocument = aiResult.isInDocument ?? true;

  if (retrievedChunks.length === 0) {
    const isGapQuery = query.toLowerCase().includes('not in') || 
                       query.toLowerCase().includes('missing') || 
                       query.toLowerCase().includes('gap');
    scopeStatus = isGapQuery ? 'gap_analysis' : 'not_in_document';
    isInDocument = false;
    confidence = 'low';
  }

  const duration = Date.now() - startTime;
  if (isDebug) {
    console.log(`[RAG Debug] Pipeline completed in ${duration}ms with status: ${scopeStatus}`);
  }

  return {
    answer: aiResult.text,
    scopeStatus,
    isInDocument,
    confidence,
    confidenceScore,
    citations: validatedCitations,
    missingTopicsList: aiResult.missingTopicsList,
    followUpSuggestions: aiResult.followUpSuggestions,
    analogy: aiResult.analogy,
    diagram: aiResult.diagram
  };
}
