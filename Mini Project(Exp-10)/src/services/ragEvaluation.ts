import { RetrievedContext } from './rag';
import { RAGCitation } from '../types';

export interface RAGEvaluationMetrics {
  faithfulnessScore: number;       // 0.0 - 1.0 (Grounding fidelity in source snippets)
  answerRelevanceScore: number;    // 0.0 - 1.0 (Alignment with student query)
  contextRecallScore: number;      // 0.0 - 1.0 (Coverage of key query concepts in chunks)
  citationPrecision: number;       // 0.0 - 1.0 (Accuracy of page/doc references)
  overallQualityScore: number;     // 0.0 - 1.0 (Composite quality index)
  isProductionReady: boolean;
  unsupportedClaims: string[];
  latencyBreakdown?: {
    embeddingMs: number;
    retrievalMs: number;
    generationMs: number;
    totalMs: number;
  };
}

/**
 * Production RAG Evaluation Engine for GenAmigos
 */
export function evaluateRAGOutput(
  query: string,
  answer: string,
  contexts: RetrievedContext[],
  citations: RAGCitation[] = [],
  latency?: RAGEvaluationMetrics['latencyBreakdown']
): RAGEvaluationMetrics {
  const queryWords = query.toLowerCase().split(/\s+/).filter(w => w.length > 3);
  const answerLower = answer.toLowerCase();
  const contextCorpus = contexts.map(c => (c.chunk.text || c.snippet || '').toLowerCase()).join(' ');

  // 1. Answer Relevance (Query keyword presence in response)
  let relevantMatches = 0;
  for (const qw of queryWords) {
    if (answerLower.includes(qw)) {
      relevantMatches++;
    }
  }
  const answerRelevanceScore = queryWords.length > 0 
    ? Math.min(1.0, (relevantMatches / queryWords.length) * 1.2) 
    : 0.9;

  // 2. Context Recall (Did retrieved chunks cover the query concepts?)
  let recalledWords = 0;
  for (const qw of queryWords) {
    if (contextCorpus.includes(qw)) {
      recalledWords++;
    }
  }
  const contextRecallScore = queryWords.length > 0 
    ? Math.min(1.0, recalledWords / queryWords.length) 
    : 1.0;

  // 3. Faithfulness & Grounding Check
  // Split answer into sentences and verify support in source snippets
  const sentences = answer
    .split(/(?<=[.?!])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 25 && !s.startsWith('#') && !s.startsWith('*'));

  const unsupportedClaims: string[] = [];
  let supportedCount = 0;

  for (const sent of sentences) {
    const keyNouns = sent.toLowerCase().split(/\s+/).filter(w => w.length > 5);
    const hasEvidence = keyNouns.length === 0 || keyNouns.filter(kn => contextCorpus.includes(kn)).length >= Math.ceil(keyNouns.length * 0.4);
    
    if (hasEvidence) {
      supportedCount++;
    } else {
      unsupportedClaims.push(sent);
    }
  }

  const faithfulnessScore = sentences.length > 0 
    ? Math.round((supportedCount / sentences.length) * 100) / 100 
    : 0.95;

  // 4. Citation Precision
  let validCitations = 0;
  for (const cit of citations) {
    const matchingContext = contexts.find(c => 
      c.docTitle === cit.docTitle && 
      (!cit.pageNumber || c.chunk.pageNumber === cit.pageNumber)
    );
    if (matchingContext) {
      validCitations++;
    }
  }
  const citationPrecision = citations.length > 0 
    ? validCitations / citations.length 
    : (contexts.length > 0 ? 0.9 : 1.0);

  // 5. Composite Quality Score
  const overallQualityScore = Math.round((
    faithfulnessScore * 0.4 +
    answerRelevanceScore * 0.3 +
    contextRecallScore * 0.2 +
    citationPrecision * 0.1
  ) * 100) / 100;

  return {
    faithfulnessScore,
    answerRelevanceScore,
    contextRecallScore,
    citationPrecision,
    overallQualityScore,
    isProductionReady: faithfulnessScore >= 0.7 && overallQualityScore >= 0.75,
    unsupportedClaims: unsupportedClaims.slice(0, 3),
    latencyBreakdown: latency
  };
}
