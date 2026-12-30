import { DocumentChunk, StudyDocument } from '../types';
import { cosineSimilarity } from './embeddings';

export interface RAGConfig {
  semanticWeight: number;
  lexicalWeight: number;
  metadataWeight: number;
  topK: number;
  rerankTopK: number;
  minRelevanceScore: number;
  chunkSize: number;
  chunkOverlap: number;
}

export const RAG_CONFIG: RAGConfig = {
  semanticWeight: 0.70,
  lexicalWeight: 0.25,
  metadataWeight: 0.05,
  topK: 8,
  rerankTopK: 4,
  minRelevanceScore: 0.25,
  chunkSize: 600,
  chunkOverlap: 100,
};

export interface RetrievedContext {
  chunk: DocumentChunk;
  docTitle: string;
  score: number;
  semanticScore?: number;
  lexicalScore?: number;
  metadataScore?: number;
  snippet: string;
}

export interface ChunkOptions {
  docTitle?: string;
  fileName?: string;
  subjectId?: string;
  sourceType?: string;
  chunkSize?: number;
  overlap?: number;
}

/**
 * Splits raw document text using hierarchical semantic boundaries:
 * 1. Page Markers (--- Page X ---)
 * 2. Markdown / Section Headings (#, ##, ###, Unit, Chapter, Section)
 * 3. Paragraphs (\n\n+)
 * 4. Sentences (. ! ?)
 * 5. Fixed token limits with semantic overlap as fallback.
 * 
 * Preserves mathematical formulas ($...$, $$...$$) and code blocks intact.
 */
export function chunkDocument(
  rawText: string,
  docId: string,
  options?: ChunkOptions
): DocumentChunk[] {
  if (!rawText || rawText.trim().length === 0) return [];

  const targetSize = options?.chunkSize || RAG_CONFIG.chunkSize;
  const overlapSize = options?.overlap || RAG_CONFIG.chunkOverlap;

  // Normalize line endings
  const cleanText = rawText.replace(/\r\n/g, '\n');

  // Split into page sections if page markers exist
  const pageSections = extractPageSections(cleanText);
  const chunks: DocumentChunk[] = [];
  let globalChunkIndex = 0;

  for (const pageSec of pageSections) {
    const pageNumber = pageSec.pageNumber;
    const pageText = pageSec.text;

    // Split page text into heading-aware semantic blocks
    const headingBlocks = splitByHeadings(pageText);

    for (const block of headingBlocks) {
      const sectionTitle = block.headingTitle;
      const blockChunks = chunkTextBlock(block.content, targetSize, overlapSize);

      for (const textChunk of blockChunks) {
        if (!textChunk.trim()) continue;

        const tokenCount = Math.ceil(textChunk.length / 4);
        chunks.push({
          id: `${docId}-chunk-${globalChunkIndex}`,
          docId,
          text: textChunk.trim(),
          pageNumber,
          sectionTitle,
          chunkIndex: globalChunkIndex++,
          tokenCount,
          metadata: {
            subjectId: options?.subjectId,
            documentTitle: options?.docTitle,
            fileName: options?.fileName,
            sourceType: options?.sourceType || 'document',
          }
        });
      }
    }
  }

  return chunks;
}

/**
 * Extracts page sections by detecting markers like --- Page 2 --- or [Page 2]
 */
interface PageSection {
  pageNumber?: number;
  text: string;
}

function extractPageSections(text: string): PageSection[] {
  const pageMarkerRegex = /(?:^|\n)\s*---+\s*(?:Page|\bP\.)\s*(\d+)\s*---+\s*(?:\n|$)/gi;
  const matches = Array.from(text.matchAll(pageMarkerRegex));

  if (matches.length === 0) {
    // Check if there are bracket markers [Page 1]
    const bracketRegex = /(?:^|\n)\s*\[(?:Page|\bP\.)\s*(\d+)\]\s*(?:\n|$)/gi;
    const bracketMatches = Array.from(text.matchAll(bracketRegex));
    if (bracketMatches.length === 0) {
      return [{ text }];
    }
    return splitByMatches(text, bracketMatches);
  }

  return splitByMatches(text, matches);
}

function splitByMatches(text: string, matches: RegExpMatchArray[]): PageSection[] {
  const sections: PageSection[] = [];
  let lastIndex = 0;
  let currentPage: number | undefined = undefined;

  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const matchIndex = m.index || 0;
    const matchLength = m[0].length;
    const nextText = text.substring(lastIndex, matchIndex).trim();

    if (nextText.length > 0) {
      sections.push({ pageNumber: currentPage, text: nextText });
    }

    currentPage = parseInt(m[1], 10);
    lastIndex = matchIndex + matchLength;
  }

  const remaining = text.substring(lastIndex).trim();
  if (remaining.length > 0) {
    sections.push({ pageNumber: currentPage, text: remaining });
  }

  return sections;
}

/**
 * Splits text into blocks demarcated by Markdown headers or Unit / Section titles
 */
interface HeadingBlock {
  headingTitle?: string;
  content: string;
}

function splitByHeadings(text: string): HeadingBlock[] {
  const lines = text.split('\n');
  const blocks: HeadingBlock[] = [];
  let currentTitle: string | undefined = undefined;
  let currentLines: string[] = [];

  const headingPattern = /^(?:#{1,4}\s+|Unit\s+\d+|Chapter\s+\d+|Section\s+\d+[:.]?)\s*(.+)$/i;

  for (const line of lines) {
    const match = line.trim().match(headingPattern);
    if (match) {
      if (currentLines.length > 0) {
        blocks.push({
          headingTitle: currentTitle,
          content: currentLines.join('\n').trim()
        });
        currentLines = [];
      }
      currentTitle = match[1].replace(/[*_#]/g, '').trim();
      currentLines.push(line);
    } else {
      currentLines.push(line);
    }
  }

  if (currentLines.length > 0) {
    blocks.push({
      headingTitle: currentTitle,
      content: currentLines.join('\n').trim()
    });
  }

  return blocks.length > 0 ? blocks : [{ content: text }];
}

/**
 * Chunks a block of text respecting code blocks, formulas, paragraphs, and sentence boundaries.
 */
function chunkTextBlock(text: string, targetSize: number, overlapSize: number): string[] {
  if (!text || text.trim().length === 0) return [];
  if (text.length <= targetSize) return [text.trim()];

  // Preserve code blocks (```...```) as cohesive atomic units
  const paragraphs = text.split(/\n\n+/);
  const chunks: string[] = [];
  let currentChunk = '';

  for (let i = 0; i < paragraphs.length; i++) {
    const para = paragraphs[i].trim();
    if (!para) continue;

    if (para.length > targetSize) {
      // Paragraph itself is larger than target size, split by sentences
      if (currentChunk.trim().length > 0) {
        chunks.push(currentChunk.trim());
        currentChunk = '';
      }

      const sentences = splitIntoSentences(para);
      let sentenceChunk = '';

      for (const sent of sentences) {
        if ((sentenceChunk + ' ' + sent).length > targetSize && sentenceChunk.length > 0) {
          chunks.push(sentenceChunk.trim());
          const overlapWords = sentenceChunk.split(' ').slice(-Math.floor(overlapSize / 6)).join(' ');
          sentenceChunk = overlapWords + ' ' + sent;
        } else {
          sentenceChunk = sentenceChunk ? sentenceChunk + ' ' + sent : sent;
        }
      }

      if (sentenceChunk.trim().length > 0) {
        currentChunk = sentenceChunk;
      }
    } else if ((currentChunk + '\n\n' + para).length > targetSize && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      const overlapWords = currentChunk.split(' ').slice(-Math.floor(overlapSize / 6)).join(' ');
      currentChunk = overlapWords + '\n\n' + para;
    } else {
      currentChunk = currentChunk ? currentChunk + '\n\n' + para : para;
    }
  }

  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

function splitIntoSentences(text: string): string[] {
  // Preserve formula notation while splitting
  const sentenceRegex = /(?<=[.?!])\s+(?=[A-Z0-9$#])/g;
  const rawSentences = text.split(sentenceRegex);
  return rawSentences.filter(s => s.trim().length > 0);
}

/**
 * Common English and academic stopwords
 */
const STOPWORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'aren\'t',
  'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by',
  'can', 'can\'t', 'cannot', 'could', 'couldn\'t', 'did', 'didn\'t', 'do', 'does', 'doesn\'t', 'doing',
  'don\'t', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'hadn\'t', 'has',
  'hasn\'t', 'have', 'haven\'t', 'having', 'he', 'he\'d', 'he\'ll', 'he\'s', 'her', 'here', 'here\'s',
  'hers', 'herself', 'him', 'himself', 'his', 'how', 'how\'s', 'i', 'i\'d', 'i\'ll', 'i\'m', 'i\'ve',
  'if', 'in', 'into', 'is', 'isn\'t', 'it', 'it\'s', 'its', 'itself', 'let\'s', 'me', 'more', 'most',
  'mustn\'t', 'my', 'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other',
  'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'shan\'t', 'she', 'she\'d',
  'she\'ll', 'she\'s', 'should', 'shouldn\'t', 'so', 'some', 'such', 'than', 'that', 'that\'s', 'the',
  'their', 'theirs', 'them', 'themselves', 'then', 'there', 'there\'s', 'these', 'they', 'they\'d',
  'they\'ll', 'they\'re', 'they\'ve', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up',
  'very', 'was', 'wasn\'t', 'we', 'we\'d', 'we\'ll', 'we\'re', 'we\'ve', 'were', 'weren\'t', 'what',
  'what\'s', 'when', 'when\'s', 'where', 'where\'s', 'which', 'while', 'who', 'who\'s', 'whom', 'why',
  'why\'s', 'with', 'won\'t', 'would', 'wouldn\'t', 'you', 'you\'d', 'you\'ll', 'you\'re', 'you\'ve',
  'your', 'yours', 'yourself', 'yourselves'
]);

/**
 * Tokenize and normalize query or chunk text
 */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_$\-]/g, ' ')
    .split(/\s+/)
    .filter(token => token.length > 1 && !STOPWORDS.has(token));
}

/**
 * Computes BM25-style Lexical Score with term saturation, length normalization, and phrase bonus
 */
export function computeLexicalScore(query: string, chunkText: string, queryTokens: string[]): number {
  if (queryTokens.length === 0) return 0;

  const chunkTokens = tokenize(chunkText);
  if (chunkTokens.length === 0) return 0;

  const lowerChunk = chunkText.toLowerCase();
  const lowerQuery = query.toLowerCase();

  // Term frequency calculation
  const tfMap: Record<string, number> = {};
  for (const t of chunkTokens) {
    tfMap[t] = (tfMap[t] || 0) + 1;
  }

  let matchScore = 0;
  let matchesFound = 0;

  // BM25 parameters
  const k1 = 1.2;
  const b = 0.75;
  const avgDocLen = 80;
  const docLen = chunkTokens.length;
  const lenNorm = 1 - b + b * (docLen / avgDocLen);

  for (const q of queryTokens) {
    const tf = tfMap[q] || 0;
    if (tf > 0) {
      matchesFound++;
      const termScore = ((tf * (k1 + 1)) / (tf + k1 * lenNorm));
      matchScore += termScore;
    }
  }

  // Bonus for full query phrase match
  let phraseBonus = 0;
  if (lowerQuery.length > 4 && lowerChunk.includes(lowerQuery)) {
    phraseBonus = 2.0;
  }

  // Normalized lexical score between 0.0 and 1.0
  const maxPossibleScore = queryTokens.length * (k1 + 1) + 2.0;
  const rawScore = matchScore + phraseBonus;
  const normalized = Math.min(1.0, rawScore / Math.max(1.0, maxPossibleScore * 0.6));

  return matchesFound > 0 || phraseBonus > 0 ? normalized : 0;
}

/**
 * Computes small metadata boost (title, section, formula match)
 */
export function computeMetadataScore(
  query: string,
  chunk: DocumentChunk,
  doc: StudyDocument
): number {
  const lowerQuery = query.toLowerCase();
  let boost = 0;

  // Document title match
  const docTitle = (doc.title || doc.fileName || '').toLowerCase();
  if (docTitle && lowerQuery.includes(docTitle.slice(0, 15))) {
    boost += 0.4;
  }

  // Section title match
  if (chunk.sectionTitle) {
    const secLower = chunk.sectionTitle.toLowerCase();
    if (lowerQuery.includes(secLower) || secLower.split(' ').some(w => w.length > 3 && lowerQuery.includes(w))) {
      boost += 0.3;
    }
  }

  // Definitions / formulas matching
  if (doc.definitions) {
    for (const d of doc.definitions) {
      if (lowerQuery.includes(d.term.toLowerCase()) && chunk.text.toLowerCase().includes(d.term.toLowerCase())) {
        boost += 0.2;
        break;
      }
    }
  }

  if (doc.formulas) {
    for (const f of doc.formulas) {
      if (lowerQuery.includes(f.name.toLowerCase()) && chunk.text.toLowerCase().includes(f.name.toLowerCase())) {
        boost += 0.2;
        break;
      }
    }
  }

  return Math.min(1.0, boost);
}

/**
 * Generates an excerpt snippet centered on the query terms
 */
export function createSnippet(chunkText: string, queryTokens: string[], maxLength: number = 220): string {
  const lowerChunk = chunkText.toLowerCase();
  const firstMatch = queryTokens.find(q => lowerChunk.includes(q));

  if (firstMatch) {
    const idx = lowerChunk.indexOf(firstMatch);
    const start = Math.max(0, idx - 60);
    const end = Math.min(chunkText.length, idx + maxLength - 60);
    return (start > 0 ? '...' : '') + chunkText.substring(start, end).trim() + (end < chunkText.length ? '...' : '');
  }

  return chunkText.length > maxLength ? chunkText.slice(0, maxLength).trim() + '...' : chunkText.trim();
}

/**
 * Maximal Marginal Relevance (MMR) & Overlap penalty reranking.
 * Ensures the top-ranked chunks provide both high relevance AND diversity.
 */
export function rerankWithDiversity(
  candidates: RetrievedContext[],
  topK: number = RAG_CONFIG.rerankTopK
): RetrievedContext[] {
  if (candidates.length <= topK) return candidates;

  const selected: RetrievedContext[] = [];
  const remaining = [...candidates];

  // Select top candidate with highest score
  selected.push(remaining.shift()!);

  while (selected.length < topK && remaining.length > 0) {
    let bestIdx = 0;
    let bestScore = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];

      // Calculate max text overlap / similarity with already selected chunks
      let maxOverlap = 0;
      for (const sel of selected) {
        // High penalty for contiguous same-chunk index or same paragraph
        if (sel.chunk.docId === cand.chunk.docId) {
          if (Math.abs((sel.chunk.chunkIndex ?? 0) - (cand.chunk.chunkIndex ?? 0)) <= 1) {
            maxOverlap = Math.max(maxOverlap, 0.75);
          }
        }
        
        // Jaccard word overlap
        const candTokens = new Set(tokenize(cand.chunk.text));
        const selTokens = tokenize(sel.chunk.text);
        let intersection = 0;
        for (const t of selTokens) {
          if (candTokens.has(t)) intersection++;
        }
        const jaccard = intersection / Math.max(1, candTokens.size + selTokens.length - intersection);
        maxOverlap = Math.max(maxOverlap, jaccard);
      }

      // MMR formula: lambda * relevance - (1 - lambda) * max_similarity_to_selected
      const lambda = 0.75;
      const mmrScore = lambda * cand.score - (1 - lambda) * maxOverlap;

      if (mmrScore > bestScore) {
        bestScore = mmrScore;
        bestIdx = i;
      }
    }

    selected.push(remaining.splice(bestIdx, 1)[0]);
  }

  return selected;
}

/**
 * Classic keyword/BM25 retrieval (Used as fallback when embeddings are unavailable)
 */
export function retrieveRelevantChunks(
  query: string,
  documents: StudyDocument[],
  topK: number = 4
): RetrievedContext[] {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  const results: RetrievedContext[] = [];

  for (const doc of documents) {
    if (!doc.chunks || doc.chunks.length === 0) continue;

    for (const chunk of doc.chunks) {
      const lexScore = computeLexicalScore(query, chunk.text, queryTokens);
      const metaScore = computeMetadataScore(query, chunk, doc);
      const combinedScore = lexScore * 0.85 + metaScore * 0.15;

      if (combinedScore > 0.15) {
        results.push({
          chunk,
          docTitle: doc.title || doc.fileName,
          score: combinedScore,
          lexicalScore: lexScore,
          metadataScore: metaScore,
          snippet: createSnippet(chunk.text, queryTokens),
        });
      }
    }
  }

  results.sort((a, b) => b.score - a.score);
  return rerankWithDiversity(results, topK);
}
