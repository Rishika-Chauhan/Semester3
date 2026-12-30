import { GoogleGenAI } from '@google/genai';
import { getApiKey } from './gemini';

const EMBEDDING_MODEL = 'text-embedding-004';
const CACHE_STORAGE_KEY = 'genamigos_embedding_cache_v1';
const MAX_CACHE_ENTRIES = 500;

// In-memory cache for fast vector retrieval
const memoryCache = new Map<string, number[]>();

/**
 * Initialize cache from localStorage if available
 */
function initCache() {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (raw) {
      const parsed: Record<string, number[]> = JSON.parse(raw);
      Object.entries(parsed).forEach(([k, v]) => {
        if (Array.isArray(v) && v.length > 0) {
          memoryCache.set(k, v);
        }
      });
    }
  } catch (err) {
    console.warn('[Embeddings] Failed to load embedding cache from localStorage:', err);
  }
}

initCache();

/**
 * Persist cache to localStorage safely
 */
function persistCache() {
  if (typeof window === 'undefined') return;
  try {
    // Keep only most recent entries if cache grows too large
    const entries = Array.from(memoryCache.entries()).slice(-MAX_CACHE_ENTRIES);
    const obj: Record<string, number[]> = Object.fromEntries(entries);
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(obj));
  } catch (err) {
    console.warn('[Embeddings] Failed to persist embedding cache:', err);
  }
}

/**
 * Simple fast string hash for cache keys
 */
export function hashText(text: string): string {
  let hash = 0;
  const str = text.trim();
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0; // Convert to 32bit integer
  }
  return `emb_${str.length}_${hash}`;
}

/**
 * Calculate cosine similarity between two vectors
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length !== vecB.length || vecA.length === 0) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;

  return dotProduct / denominator;
}

/**
 * Helper to get initialized GoogleGenAI client
 */
function getEmbeddingClient(): GoogleGenAI | null {
  const key = getApiKey();
  if (!key) return null;
  return new GoogleGenAI({ apiKey: key });
}

/**
 * Generates an embedding vector for a single text chunk.
 * Uses caching to prevent redundant API calls.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const clean = text.trim();
  if (!clean) return [];

  const cacheKey = hashText(clean);
  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey)!;
  }

  const client = getEmbeddingClient();
  if (!client) {
    throw new Error('No Gemini API key configured for embedding generation.');
  }

  try {
    const response = await client.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: clean,
    });

    let vector: number[] = [];
    if (response.embeddings && response.embeddings.length > 0 && response.embeddings[0].values) {
      vector = response.embeddings[0].values;
    } else if ((response as any).embedding?.values) {
      vector = (response as any).embedding.values;
    }

    if (vector.length > 0) {
      memoryCache.set(cacheKey, vector);
      persistCache();
      return vector;
    }

    throw new Error('Empty embedding vector returned from Gemini API.');
  } catch (err) {
    console.error('[Embeddings] generateEmbedding failed:', err);
    throw err;
  }
}

/**
 * Generates embeddings for a batch of text chunks with caching & batching.
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  if (!texts || texts.length === 0) return [];

  const results: number[][] = new Array(texts.length);
  const missingIndices: number[] = [];
  const missingTexts: string[] = [];

  // Check cache first
  for (let i = 0; i < texts.length; i++) {
    const clean = texts[i].trim();
    if (!clean) {
      results[i] = [];
      continue;
    }
    const cacheKey = hashText(clean);
    if (memoryCache.has(cacheKey)) {
      results[i] = memoryCache.get(cacheKey)!;
    } else {
      missingIndices.push(i);
      missingTexts.push(clean);
    }
  }

  if (missingTexts.length === 0) {
    return results;
  }

  const client = getEmbeddingClient();
  if (!client) {
    throw new Error('No Gemini API key configured for batch embedding generation.');
  }

  // Process missing embeddings in chunks of 16 to respect rate limits
  const BATCH_SIZE = 16;
  for (let b = 0; b < missingTexts.length; b += BATCH_SIZE) {
    const batchTexts = missingTexts.slice(b, b + BATCH_SIZE);
    const batchIndices = missingIndices.slice(b, b + BATCH_SIZE);

    try {
      // Generate in parallel within the batch
      const batchPromises = batchTexts.map(async (txt, idx) => {
        const response = await client.models.embedContent({
          model: EMBEDDING_MODEL,
          contents: txt,
        });

        let vector: number[] = [];
        if (response.embeddings && response.embeddings.length > 0 && response.embeddings[0].values) {
          vector = response.embeddings[0].values;
        } else if ((response as any).embedding?.values) {
          vector = (response as any).embedding.values;
        }

        const originalIndex = batchIndices[idx];
        const cacheKey = hashText(txt);
        if (vector.length > 0) {
          memoryCache.set(cacheKey, vector);
          results[originalIndex] = vector;
        } else {
          results[originalIndex] = [];
        }
      });

      await Promise.all(batchPromises);
    } catch (batchErr) {
      console.error('[Embeddings] Batch generation failed, falling back sequentially:', batchErr);
      // Fallback single item attempts
      for (let idx = 0; idx < batchTexts.length; idx++) {
        const originalIndex = batchIndices[idx];
        try {
          const vec = await generateEmbedding(batchTexts[idx]);
          results[originalIndex] = vec;
        } catch {
          results[originalIndex] = [];
        }
      }
    }
  }

  persistCache();
  return results;
}

/**
 * Generates an embedding vector for a student query.
 */
export async function generateQueryEmbedding(query: string): Promise<number[]> {
  const clean = query.trim();
  if (!clean) return [];
  return generateEmbedding(clean);
}

/**
 * Clear the in-memory and persisted embedding cache
 */
export function clearEmbeddingCache() {
  memoryCache.clear();
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(CACHE_STORAGE_KEY);
    } catch (err) {
      console.warn('[Embeddings] Failed to clear localStorage cache:', err);
    }
  }
}
