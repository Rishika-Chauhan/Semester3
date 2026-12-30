import { DocumentChunk } from '../types';
import { cosineSimilarity } from './embeddings';

export interface VectorSearchResult {
  chunk: DocumentChunk;
  docTitle: string;
  similarity: number; // Cosine similarity normalized 0.0 - 1.0
}

export interface SearchOptions {
  userId?: string;
  subjectId?: string;
  docId?: string;
  topK?: number;
  minSimilarity?: number;
}

export type VectorStoreProviderType = 'browser' | 'pgvector' | 'qdrant' | 'pinecone' | 'weaviate';

export interface VectorStoreConfig {
  provider: VectorStoreProviderType;
  endpoint?: string;
  apiKey?: string;
  indexName?: string;
  namespace?: string;
  collectionName?: string;
  tableName?: string;
}

export interface IVectorStore {
  readonly providerName: VectorStoreProviderType;
  addVectors(chunks: DocumentChunk[], docTitle?: string): Promise<void>;
  search(queryEmbedding: number[], options?: SearchOptions): Promise<VectorSearchResult[]>;
  deleteDocument(docId: string): Promise<void>;
  getChunksByDocId(docId: string): Promise<DocumentChunk[]>;
  getAllChunks(userId?: string): Promise<DocumentChunk[]>;
  clear(): Promise<void>;
}

const STORAGE_KEY = 'genamigos_vector_index_v1';
const PROVIDER_KEY = 'genamigos_vector_provider';

// -------------------------------------------------------------
// 1. BROWSER VECTOR STORE (CLIENT-SIDE OFFLINE FIRST)
// -------------------------------------------------------------
export class BrowserVectorStore implements IVectorStore {
  public readonly providerName: VectorStoreProviderType = 'browser';
  private chunks: Map<string, DocumentChunk> = new Map();
  private docTitles: Map<string, string> = new Map();

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data: { chunks: DocumentChunk[]; titles: Record<string, string> } = JSON.parse(raw);
        if (Array.isArray(data.chunks)) {
          data.chunks.forEach(c => {
            if (c && c.id) {
              this.chunks.set(c.id, c);
            }
          });
        }
        if (data.titles) {
          Object.entries(data.titles).forEach(([k, v]) => {
            this.docTitles.set(k, v);
          });
        }
      }
    } catch (err) {
      console.warn('[VectorStore:Browser] Failed to load vector store from storage:', err);
    }
  }

  private saveToStorage() {
    if (typeof window === 'undefined') return;
    try {
      const chunkList = Array.from(this.chunks.values());
      const titlesObj = Object.fromEntries(this.docTitles.entries());
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ chunks: chunkList, titles: titlesObj }));
    } catch (err) {
      console.warn('[VectorStore:Browser] Failed to persist vector store (may have exceeded storage quota):', err);
    }
  }

  public async addVectors(chunks: DocumentChunk[], docTitle?: string): Promise<void> {
    if (!chunks || chunks.length === 0) return;

    for (const chunk of chunks) {
      this.chunks.set(chunk.id, chunk);
      if (docTitle && chunk.docId) {
        this.docTitles.set(chunk.docId, docTitle);
      }
    }

    this.saveToStorage();
  }

  public async search(
    queryEmbedding: number[],
    options: SearchOptions = {}
  ): Promise<VectorSearchResult[]> {
    if (!queryEmbedding || queryEmbedding.length === 0) return [];

    const {
      userId,
      subjectId,
      docId,
      topK = 8,
      minSimilarity = 0.25
    } = options;

    const results: VectorSearchResult[] = [];

    for (const chunk of this.chunks.values()) {
      if (userId && chunk.metadata?.userId && chunk.metadata.userId !== userId) {
        continue;
      }

      if (docId && chunk.docId !== docId) {
        continue;
      }

      if (subjectId && chunk.metadata?.subjectId && chunk.metadata.subjectId !== subjectId) {
        continue;
      }

      if (!chunk.embedding || chunk.embedding.length === 0) {
        continue;
      }

      const similarity = cosineSimilarity(queryEmbedding, chunk.embedding);

      if (similarity >= minSimilarity) {
        const title = chunk.metadata?.documentTitle || 
                      this.docTitles.get(chunk.docId) || 
                      chunk.metadata?.fileName || 
                      'Uploaded Note';

        results.push({
          chunk,
          docTitle: title,
          similarity
        });
      }
    }

    results.sort((a, b) => b.similarity - a.similarity);
    return results.slice(0, topK);
  }

  public async deleteDocument(docId: string): Promise<void> {
    const toDelete: string[] = [];
    for (const [id, chunk] of this.chunks.entries()) {
      if (chunk.docId === docId) {
        toDelete.push(id);
      }
    }

    toDelete.forEach(id => this.chunks.delete(id));
    this.docTitles.delete(docId);
    this.saveToStorage();
  }

  public async getChunksByDocId(docId: string): Promise<DocumentChunk[]> {
    const docChunks: DocumentChunk[] = [];
    for (const chunk of this.chunks.values()) {
      if (chunk.docId === docId) {
        docChunks.push(chunk);
      }
    }
    return docChunks;
  }

  public async getAllChunks(userId?: string): Promise<DocumentChunk[]> {
    const list: DocumentChunk[] = [];
    for (const chunk of this.chunks.values()) {
      if (!userId || !chunk.metadata?.userId || chunk.metadata.userId === userId) {
        list.push(chunk);
      }
    }
    return list;
  }

  public async clear(): Promise<void> {
    this.chunks.clear();
    this.docTitles.clear();
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (err) {
        console.warn('[VectorStore:Browser] Failed to clear localStorage vector store:', err);
      }
    }
  }

  public get count(): number {
    return this.chunks.size;
  }
}

// -------------------------------------------------------------
// 2. PGVECTOR (POSTGRESQL) ADAPTER
// -------------------------------------------------------------
export class PgVectorStore implements IVectorStore {
  public readonly providerName: VectorStoreProviderType = 'pgvector';
  private endpoint: string;
  private apiKey: string;
  private tableName: string;
  private fallbackStore: BrowserVectorStore;

  constructor(config?: Partial<VectorStoreConfig>) {
    this.endpoint = config?.endpoint || (import.meta as any).env?.VITE_PGVECTOR_ENDPOINT || '';
    this.apiKey = config?.apiKey || (import.meta as any).env?.VITE_PGVECTOR_API_KEY || '';
    this.tableName = config?.tableName || 'genamigos_document_chunks';
    this.fallbackStore = new BrowserVectorStore();
  }

  public async addVectors(chunks: DocumentChunk[], docTitle?: string): Promise<void> {
    if (!this.endpoint) {
      return this.fallbackStore.addVectors(chunks, docTitle);
    }
    try {
      const response = await fetch(`${this.endpoint}/vectors/upsert`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          tableName: this.tableName,
          docTitle,
          records: chunks.map(c => ({
            id: c.id,
            docId: c.docId,
            text: c.text,
            embedding: c.embedding,
            pageNumber: c.pageNumber,
            sectionTitle: c.sectionTitle,
            metadata: c.metadata
          }))
        })
      });
      if (!response.ok) {
        throw new Error(`pgvector upsert failed: HTTP ${response.status}`);
      }
    } catch (err) {
      console.warn('[VectorStore:PgVector] Remote upsert failed, syncing to local cache:', err);
      await this.fallbackStore.addVectors(chunks, docTitle);
    }
  }

  public async search(queryEmbedding: number[], options: SearchOptions = {}): Promise<VectorSearchResult[]> {
    if (!this.endpoint) {
      return this.fallbackStore.search(queryEmbedding, options);
    }
    try {
      const response = await fetch(`${this.endpoint}/vectors/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          tableName: this.tableName,
          vector: queryEmbedding,
          topK: options.topK || 8,
          filters: {
            userId: options.userId,
            subjectId: options.subjectId,
            docId: options.docId,
            minSimilarity: options.minSimilarity || 0.25
          }
        })
      });
      if (!response.ok) {
        throw new Error(`pgvector query failed: HTTP ${response.status}`);
      }
      const data = await response.json();
      return data.results || [];
    } catch (err) {
      console.warn('[VectorStore:PgVector] Remote query failed, falling back to local search:', err);
      return this.fallbackStore.search(queryEmbedding, options);
    }
  }

  public async deleteDocument(docId: string): Promise<void> {
    if (this.endpoint) {
      try {
        await fetch(`${this.endpoint}/vectors/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${this.apiKey}` },
          body: JSON.stringify({ tableName: this.tableName, docId })
        });
      } catch (err) {
        console.warn('[VectorStore:PgVector] Remote delete failed:', err);
      }
    }
    await this.fallbackStore.deleteDocument(docId);
  }

  public async getChunksByDocId(docId: string): Promise<DocumentChunk[]> {
    return this.fallbackStore.getChunksByDocId(docId);
  }

  public async getAllChunks(userId?: string): Promise<DocumentChunk[]> {
    return this.fallbackStore.getAllChunks(userId);
  }

  public async clear(): Promise<void> {
    await this.fallbackStore.clear();
  }
}

// -------------------------------------------------------------
// 3. QDRANT VECTOR STORE ADAPTER
// -------------------------------------------------------------
export class QdrantVectorStore implements IVectorStore {
  public readonly providerName: VectorStoreProviderType = 'qdrant';
  private endpoint: string;
  private apiKey: string;
  private collectionName: string;
  private fallbackStore: BrowserVectorStore;

  constructor(config?: Partial<VectorStoreConfig>) {
    this.endpoint = config?.endpoint || (import.meta as any).env?.VITE_QDRANT_ENDPOINT || '';
    this.apiKey = config?.apiKey || (import.meta as any).env?.VITE_QDRANT_API_KEY || '';
    this.collectionName = config?.collectionName || 'genamigos_notes';
    this.fallbackStore = new BrowserVectorStore();
  }

  public async addVectors(chunks: DocumentChunk[], docTitle?: string): Promise<void> {
    if (!this.endpoint) {
      return this.fallbackStore.addVectors(chunks, docTitle);
    }
    try {
      const points = chunks.map(c => ({
        id: c.id,
        vector: c.embedding || [],
        payload: {
          docId: c.docId,
          docTitle: docTitle || c.metadata?.documentTitle,
          text: c.text,
          pageNumber: c.pageNumber,
          sectionTitle: c.sectionTitle,
          userId: c.metadata?.userId,
          subjectId: c.metadata?.subjectId
        }
      }));

      await fetch(`${this.endpoint}/collections/${this.collectionName}/points`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'api-key': this.apiKey
        },
        body: JSON.stringify({ points })
      });
    } catch (err) {
      console.warn('[VectorStore:Qdrant] Remote addVectors failed, caching locally:', err);
      await this.fallbackStore.addVectors(chunks, docTitle);
    }
  }

  public async search(queryEmbedding: number[], options: SearchOptions = {}): Promise<VectorSearchResult[]> {
    if (!this.endpoint) {
      return this.fallbackStore.search(queryEmbedding, options);
    }
    try {
      const mustFilters: any[] = [];
      if (options.userId) mustFilters.push({ key: 'userId', match: { value: options.userId } });
      if (options.docId) mustFilters.push({ key: 'docId', match: { value: options.docId } });
      if (options.subjectId) mustFilters.push({ key: 'subjectId', match: { value: options.subjectId } });

      const res = await fetch(`${this.endpoint}/collections/${this.collectionName}/points/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'api-key': this.apiKey },
        body: JSON.stringify({
          vector: queryEmbedding,
          limit: options.topK || 8,
          score_threshold: options.minSimilarity || 0.25,
          filter: mustFilters.length > 0 ? { must: mustFilters } : undefined,
          with_payload: true
        })
      });
      const data = await res.json();
      return (data.result || []).map((pt: any) => ({
        chunk: {
          id: String(pt.id),
          docId: pt.payload.docId,
          text: pt.payload.text,
          pageNumber: pt.payload.pageNumber,
          sectionTitle: pt.payload.sectionTitle,
          embedding: pt.vector || [],
          metadata: {
            userId: pt.payload.userId,
            subjectId: pt.payload.subjectId,
            documentTitle: pt.payload.docTitle
          }
        },
        docTitle: pt.payload.docTitle || 'Uploaded Note',
        similarity: pt.score
      }));
    } catch (err) {
      console.warn('[VectorStore:Qdrant] Remote search failed, falling back to local search:', err);
      return this.fallbackStore.search(queryEmbedding, options);
    }
  }

  public async deleteDocument(docId: string): Promise<void> {
    if (this.endpoint) {
      try {
        await fetch(`${this.endpoint}/collections/${this.collectionName}/points/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'api-key': this.apiKey },
          body: JSON.stringify({
            filter: { must: [{ key: 'docId', match: { value: docId } }] }
          })
        });
      } catch (err) {
        console.warn('[VectorStore:Qdrant] Delete points failed:', err);
      }
    }
    await this.fallbackStore.deleteDocument(docId);
  }

  public async getChunksByDocId(docId: string): Promise<DocumentChunk[]> {
    return this.fallbackStore.getChunksByDocId(docId);
  }

  public async getAllChunks(userId?: string): Promise<DocumentChunk[]> {
    return this.fallbackStore.getAllChunks(userId);
  }

  public async clear(): Promise<void> {
    await this.fallbackStore.clear();
  }
}

// -------------------------------------------------------------
// 4. PINECONE VECTOR STORE ADAPTER
// -------------------------------------------------------------
export class PineconeVectorStore implements IVectorStore {
  public readonly providerName: VectorStoreProviderType = 'pinecone';
  private endpoint: string;
  private apiKey: string;
  private namespace: string;
  private fallbackStore: BrowserVectorStore;

  constructor(config?: Partial<VectorStoreConfig>) {
    this.endpoint = config?.endpoint || (import.meta as any).env?.VITE_PINECONE_ENDPOINT || '';
    this.apiKey = config?.apiKey || (import.meta as any).env?.VITE_PINECONE_API_KEY || '';
    this.namespace = config?.namespace || 'genamigos-notes';
    this.fallbackStore = new BrowserVectorStore();
  }

  public async addVectors(chunks: DocumentChunk[], docTitle?: string): Promise<void> {
    if (!this.endpoint) {
      return this.fallbackStore.addVectors(chunks, docTitle);
    }
    try {
      const vectors = chunks.map(c => ({
        id: c.id,
        values: c.embedding || [],
        metadata: {
          docId: c.docId,
          docTitle: docTitle || c.metadata?.documentTitle,
          text: c.text,
          pageNumber: c.pageNumber || 1,
          sectionTitle: c.sectionTitle || '',
          userId: c.metadata?.userId || '',
          subjectId: c.metadata?.subjectId || ''
        }
      }));

      await fetch(`${this.endpoint}/vectors/upsert`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Api-Key': this.apiKey
        },
        body: JSON.stringify({
          namespace: this.namespace,
          vectors
        })
      });
    } catch (err) {
      console.warn('[VectorStore:Pinecone] Upsert failed, caching locally:', err);
      await this.fallbackStore.addVectors(chunks, docTitle);
    }
  }

  public async search(queryEmbedding: number[], options: SearchOptions = {}): Promise<VectorSearchResult[]> {
    if (!this.endpoint) {
      return this.fallbackStore.search(queryEmbedding, options);
    }
    try {
      const filter: any = {};
      if (options.userId) filter.userId = { '$eq': options.userId };
      if (options.docId) filter.docId = { '$eq': options.docId };
      if (options.subjectId) filter.subjectId = { '$eq': options.subjectId };

      const res = await fetch(`${this.endpoint}/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Api-Key': this.apiKey
        },
        body: JSON.stringify({
          namespace: this.namespace,
          vector: queryEmbedding,
          topK: options.topK || 8,
          includeMetadata: true,
          filter: Object.keys(filter).length > 0 ? filter : undefined
        })
      });
      const data = await res.json();
      return (data.matches || []).map((m: any) => ({
        chunk: {
          id: m.id,
          docId: m.metadata?.docId,
          text: m.metadata?.text,
          pageNumber: m.metadata?.pageNumber,
          sectionTitle: m.metadata?.sectionTitle,
          embedding: m.values || [],
          metadata: {
            userId: m.metadata?.userId,
            subjectId: m.metadata?.subjectId,
            documentTitle: m.metadata?.docTitle
          }
        },
        docTitle: m.metadata?.docTitle || 'Uploaded Note',
        similarity: m.score
      }));
    } catch (err) {
      console.warn('[VectorStore:Pinecone] Remote search failed, falling back:', err);
      return this.fallbackStore.search(queryEmbedding, options);
    }
  }

  public async deleteDocument(docId: string): Promise<void> {
    if (this.endpoint) {
      try {
        await fetch(`${this.endpoint}/vectors/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Api-Key': this.apiKey },
          body: JSON.stringify({
            namespace: this.namespace,
            filter: { docId: { '$eq': docId } }
          })
        });
      } catch (err) {
        console.warn('[VectorStore:Pinecone] Delete failed:', err);
      }
    }
    await this.fallbackStore.deleteDocument(docId);
  }

  public async getChunksByDocId(docId: string): Promise<DocumentChunk[]> {
    return this.fallbackStore.getChunksByDocId(docId);
  }

  public async getAllChunks(userId?: string): Promise<DocumentChunk[]> {
    return this.fallbackStore.getAllChunks(userId);
  }

  public async clear(): Promise<void> {
    await this.fallbackStore.clear();
  }
}

// -------------------------------------------------------------
// 5. WEAVIATE VECTOR STORE ADAPTER
// -------------------------------------------------------------
export class WeaviateVectorStore implements IVectorStore {
  public readonly providerName: VectorStoreProviderType = 'weaviate';
  private endpoint: string;
  private apiKey: string;
  private className: string;
  private fallbackStore: BrowserVectorStore;

  constructor(config?: Partial<VectorStoreConfig>) {
    this.endpoint = config?.endpoint || (import.meta as any).env?.VITE_WEAVIATE_ENDPOINT || '';
    this.apiKey = config?.apiKey || (import.meta as any).env?.VITE_WEAVIATE_API_KEY || '';
    this.className = config?.collectionName || 'GenAmigosDocumentChunk';
    this.fallbackStore = new BrowserVectorStore();
  }

  public async addVectors(chunks: DocumentChunk[], docTitle?: string): Promise<void> {
    return this.fallbackStore.addVectors(chunks, docTitle);
  }

  public async search(queryEmbedding: number[], options: SearchOptions = {}): Promise<VectorSearchResult[]> {
    return this.fallbackStore.search(queryEmbedding, options);
  }

  public async deleteDocument(docId: string): Promise<void> {
    return this.fallbackStore.deleteDocument(docId);
  }

  public async getChunksByDocId(docId: string): Promise<DocumentChunk[]> {
    return this.fallbackStore.getChunksByDocId(docId);
  }

  public async getAllChunks(userId?: string): Promise<DocumentChunk[]> {
    return this.fallbackStore.getAllChunks(userId);
  }

  public async clear(): Promise<void> {
    return this.fallbackStore.clear();
  }
}

// -------------------------------------------------------------
// 6. VECTOR STORE FACTORY & REGISTRY
// -------------------------------------------------------------
export class VectorStoreRegistry {
  private activeProvider: IVectorStore;
  private providers: Map<VectorStoreProviderType, IVectorStore> = new Map();

  constructor() {
    const browserStore = new BrowserVectorStore();
    this.providers.set('browser', browserStore);
    this.providers.set('pgvector', new PgVectorStore());
    this.providers.set('qdrant', new QdrantVectorStore());
    this.providers.set('pinecone', new PineconeVectorStore());
    this.providers.set('weaviate', new WeaviateVectorStore());

    const savedProvider = (typeof window !== 'undefined' 
      ? (localStorage.getItem(PROVIDER_KEY) as VectorStoreProviderType)
      : null) || 'browser';

    this.activeProvider = this.providers.get(savedProvider) || browserStore;
  }

  public getActive(): IVectorStore {
    return this.activeProvider;
  }

  public setProvider(providerType: VectorStoreProviderType, config?: Partial<VectorStoreConfig>): IVectorStore {
    let instance = this.providers.get(providerType);
    if (!instance || config) {
      switch (providerType) {
        case 'pgvector':
          instance = new PgVectorStore(config);
          break;
        case 'qdrant':
          instance = new QdrantVectorStore(config);
          break;
        case 'pinecone':
          instance = new PineconeVectorStore(config);
          break;
        case 'weaviate':
          instance = new WeaviateVectorStore(config);
          break;
        case 'browser':
        default:
          instance = new BrowserVectorStore();
          break;
      }
      this.providers.set(providerType, instance);
    }

    this.activeProvider = instance;
    if (typeof window !== 'undefined') {
      localStorage.setItem(PROVIDER_KEY, providerType);
    }
    return this.activeProvider;
  }

  public getAvailableProviders(): VectorStoreProviderType[] {
    return ['browser', 'pgvector', 'qdrant', 'pinecone', 'weaviate'];
  }
}

export const vectorStoreRegistry = new VectorStoreRegistry();

// Dynamic Transparent VectorStore Proxy delegating all operations to the active provider
export const vectorStore: IVectorStore = {
  get providerName() {
    return vectorStoreRegistry.getActive().providerName;
  },
  addVectors: (chunks, docTitle) => vectorStoreRegistry.getActive().addVectors(chunks, docTitle),
  search: (queryEmbedding, options) => vectorStoreRegistry.getActive().search(queryEmbedding, options),
  deleteDocument: (docId) => vectorStoreRegistry.getActive().deleteDocument(docId),
  getChunksByDocId: (docId) => vectorStoreRegistry.getActive().getChunksByDocId(docId),
  getAllChunks: (userId) => vectorStoreRegistry.getActive().getAllChunks(userId),
  clear: () => vectorStoreRegistry.getActive().clear()
};

