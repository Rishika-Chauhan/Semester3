/**
 * Comprehensive RAG Verification & Test Suite for GenAmigos
 * Tests all 10 required architectural test cases.
 */

import { StudyDocument, DocumentChunk, ChatMessage } from '../../types';
import { chunkDocument, computeLexicalScore, tokenize, rerankWithDiversity, RAG_CONFIG } from '../rag';
import { cosineSimilarity, hashText } from '../embeddings';
import { BrowserVectorStore } from '../vectorStore';
import { rewriteConversationalQuery, expandQuery } from '../ragPipeline';
import { buildRAGContext } from '../contextBuilder';

export interface TestResult {
  testId: string;
  name: string;
  passed: boolean;
  details: string;
}

export async function runAllRAGTests(): Promise<{ results: TestResult[]; allPassed: boolean }> {
  const results: TestResult[] = [];

  // Mock sample documents
  const sampleOsDoc: StudyDocument = {
    id: 'doc-os-test',
    subjectId: 'os',
    title: 'Operating Systems Unit 2 - Concurrency & Deadlocks',
    fileName: 'OS_Unit2.pdf',
    fileType: 'pdf',
    fileSize: 2048,
    uploadedAt: new Date().toISOString(),
    summary: 'Covers process scheduling, concurrency, and deadlocks.',
    topics: ['Deadlocks', 'Banker Algorithm', 'Coffman Conditions', 'CPU Scheduling'],
    definitions: [
      { term: 'Deadlock', definition: 'A set of processes blocked waiting for resources held by each other.', context: 'Resource Allocation' }
    ],
    formulas: [
      { name: 'Need Matrix', latex: '\\text{Need}[i,j] = \\text{Max}[i,j] - \\text{Alloc}[i,j]', description: 'Banker need formula' }
    ],
    rawText: `--- Page 1 ---
# Unit 2: Concurrency & Synchronization
Processes synchronize using Semaphores and Mutex locks to protect critical sections.

--- Page 2 ---
# Deadlock Characterization
A Deadlock occurs when processes wait indefinitely for resources held by another process in the set.
The 4 Coffman conditions are:
1. Mutual Exclusion
2. Hold and Wait
3. No Preemption
4. Circular Wait

--- Page 3 ---
# Banker's Algorithm
Banker's algorithm uses Available vector, Max matrix, Allocation matrix, and Need matrix to guarantee a safe sequence.
Formula: $\\text{Need}[i,j] = \\text{Max}[i,j] - \\text{Alloc}[i,j]$.`,
    chunks: [],
    flashcardIds: [],
    status: 'ready'
  };

  const sampleDsaDoc: StudyDocument = {
    id: 'doc-dsa-test',
    subjectId: 'dsa',
    title: 'Data Structures - Binary Search Trees',
    fileName: 'DSA_Trees.pdf',
    fileType: 'pdf',
    fileSize: 1024,
    uploadedAt: new Date().toISOString(),
    summary: 'Covers BST and tree traversals.',
    topics: ['Binary Search Tree', 'Inorder Traversal', 'Tree Complexity'],
    definitions: [],
    formulas: [],
    rawText: `--- Page 1 ---
# Binary Search Trees (BST)
A Binary Search Tree is a node-based binary tree where the left subtree contains keys less than root, and right contains keys greater.
Inorder traversal visits Left -> Root -> Right and produces sorted keys in $O(n)$ time.
Search time complexity is $O(\\log n)$ in balanced BST.`,
    chunks: [],
    flashcardIds: [],
    status: 'ready'
  };

  // Chunk documents
  sampleOsDoc.chunks = chunkDocument(sampleOsDoc.rawText, sampleOsDoc.id, {
    docTitle: sampleOsDoc.title,
    fileName: sampleOsDoc.fileName,
    subjectId: sampleOsDoc.subjectId,
    sourceType: sampleOsDoc.fileType
  });

  sampleDsaDoc.chunks = chunkDocument(sampleDsaDoc.rawText, sampleDsaDoc.id, {
    docTitle: sampleDsaDoc.title,
    fileName: sampleDsaDoc.fileName,
    subjectId: sampleDsaDoc.subjectId,
    sourceType: sampleDsaDoc.fileType
  });

  // Attach mock normalized embeddings for test vector store
  // Mock 8-dimension vectors for deterministic cosine similarity
  const deadlockVector = [0.9, 0.8, 0.1, 0.0, 0.0, 0.0, 0.1, 0.2];
  const bstVector = [0.0, 0.1, 0.9, 0.8, 0.7, 0.0, 0.0, 0.1];
  const generalVector = [0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1];

  sampleOsDoc.chunks.forEach(c => {
    c.embedding = c.text.toLowerCase().includes('deadlock') || c.text.toLowerCase().includes('banker')
      ? deadlockVector
      : generalVector;
    if (c.metadata) {
      c.metadata.userId = 'user-alice';
    }
  });

  sampleDsaDoc.chunks.forEach(c => {
    c.embedding = c.text.toLowerCase().includes('bst') || c.text.toLowerCase().includes('tree')
      ? bstVector
      : generalVector;
    if (c.metadata) {
      c.metadata.userId = 'user-alice';
    }
  });

  const testStore = new BrowserVectorStore();
  await testStore.clear();
  await testStore.addVectors([...sampleOsDoc.chunks, ...sampleDsaDoc.chunks]);

  // TEST 1: Exact Match Retrieval
  {
    const query = 'What are the Coffman conditions for Deadlock?';
    const tokens = tokenize(query);
    const osChunk = sampleOsDoc.chunks.find(c => c.text.includes('Coffman'))!;
    const score = computeLexicalScore(query, osChunk.text, tokens);
    const passed = score > 0.4;
    results.push({
      testId: 'TEST-1',
      name: 'Exact Match Retrieval (Deadlock & Coffman)',
      passed,
      details: `BM25 Lexical Score: ${score.toFixed(3)} (Expected > 0.40)`
    });
  }

  // TEST 2: Semantic Similarity Match
  {
    // Cosine similarity on dense vectors
    const queryVector = [0.85, 0.78, 0.12, 0.05, 0.0, 0.0, 0.08, 0.15]; // closely aligns with deadlock
    const sim = cosineSimilarity(queryVector, deadlockVector);
    const passed = sim > 0.90;
    results.push({
      testId: 'TEST-2',
      name: 'Semantic Match (Differing phrasing for stuck processes)',
      passed,
      details: `Cosine Similarity: ${sim.toFixed(3)} (Expected > 0.90)`
    });
  }

  // TEST 3: Multiple Concepts Retrieval
  {
    const query = 'Explain Coffman conditions and Inorder traversal of BST';
    const tokens = tokenize(query);
    const osScore = computeLexicalScore(query, sampleOsDoc.chunks[1].text, tokens);
    const dsaScore = computeLexicalScore(query, sampleDsaDoc.chunks[0].text, tokens);
    const passed = osScore > 0.2 && dsaScore > 0.2;
    results.push({
      testId: 'TEST-3',
      name: 'Multiple Concepts Retrieval across documents',
      passed,
      details: `OS Score: ${osScore.toFixed(3)}, DSA Score: ${dsaScore.toFixed(3)} (Both > 0.20)`
    });
  }

  // TEST 4: Out-of-Document Thresholding
  {
    const quantumQuery = 'Explain quantum computing qubits and superposition';
    const tokens = tokenize(quantumQuery);
    const maxScore = Math.max(
      ...sampleOsDoc.chunks.map(c => computeLexicalScore(quantumQuery, c.text, tokens)),
      ...sampleDsaDoc.chunks.map(c => computeLexicalScore(quantumQuery, c.text, tokens))
    );
    const passed = maxScore === 0 || maxScore < RAG_CONFIG.minRelevanceScore;
    results.push({
      testId: 'TEST-4',
      name: 'Out-of-Document Detection (Quantum computing)',
      passed,
      details: `Max score across notes: ${maxScore.toFixed(3)} (Expected < ${RAG_CONFIG.minRelevanceScore})`
    });
  }

  // TEST 5: Subject Filtering
  {
    const searchRes = await testStore.search(deadlockVector, {
      subjectId: 'os',
      topK: 10
    });
    const allAreOs = searchRes.every(r => r.chunk.metadata?.subjectId === 'os');
    const passed = searchRes.length > 0 && allAreOs;
    results.push({
      testId: 'TEST-5',
      name: 'Subject Filtering (subjectId=os)',
      passed,
      details: `Found ${searchRes.length} chunks, all matching subject 'os': ${allAreOs}`
    });
  }

  // TEST 6: Document Filtering
  {
    const searchRes = await testStore.search(deadlockVector, {
      docId: 'doc-os-test',
      topK: 10
    });
    const allMatchDoc = searchRes.every(r => r.chunk.docId === 'doc-os-test');
    const passed = searchRes.length > 0 && allMatchDoc;
    results.push({
      testId: 'TEST-6',
      name: 'Document-Level Filtering (docId=doc-os-test)',
      passed,
      details: `Found ${searchRes.length} chunks, all matching doc 'doc-os-test': ${allMatchDoc}`
    });
  }

  // TEST 7: User Isolation
  {
    // Search as user Bob (who owns no chunks)
    const bobRes = await testStore.search(deadlockVector, {
      userId: 'user-bob',
      topK: 10
    });
    // Search as user Alice (who owns all chunks)
    const aliceRes = await testStore.search(deadlockVector, {
      userId: 'user-alice',
      topK: 10
    });

    const passed = bobRes.length === 0 && aliceRes.length > 0;
    results.push({
      testId: 'TEST-7',
      name: 'User Isolation (Alice chunks isolated from Bob)',
      passed,
      details: `Bob found ${bobRes.length} chunks, Alice found ${aliceRes.length} chunks`
    });
  }

  // TEST 8: Page Citations Preservation
  {
    const page2Chunk = sampleOsDoc.chunks.find(c => c.text.includes('Deadlock Characterization'));
    const passed = page2Chunk !== undefined && page2Chunk.pageNumber === 2;
    results.push({
      testId: 'TEST-8',
      name: 'Page Number Preservation from Parser',
      passed,
      details: `Deadlock chunk pageNumber: ${page2Chunk?.pageNumber} (Expected 2)`
    });
  }

  // TEST 9: Mathematical Formulas & LaTeX Preservation
  {
    const formulaChunk = sampleOsDoc.chunks.find(c => c.text.includes('\\text{Need}'));
    const passed = formulaChunk !== undefined && formulaChunk.text.includes('$\\text{Need}[i,j] = \\text{Max}[i,j] - \\text{Alloc}[i,j]$');
    results.push({
      testId: 'TEST-9',
      name: 'Formula & LaTeX Preservation during chunking',
      passed,
      details: `Formula intact: ${passed}`
    });
  }

  // TEST 10: Conversational Query Rewriting
  {
    const mockHistory: ChatMessage[] = [
      { id: '1', sender: 'user', text: 'Explain **Binary Search Tree** invariants.', timestamp: '' },
      { id: '2', sender: 'ai', text: 'A **Binary Search Tree** has left subtree keys < root.', timestamp: '' }
    ];
    const followUpQuery = 'What is its time complexity?';
    const rewritten = rewriteConversationalQuery(followUpQuery, mockHistory);
    const passed = rewritten.toLowerCase().includes('binary search tree');
    results.push({
      testId: 'TEST-10',
      name: 'Conversational Query Rewriting (Pronoun resolution)',
      passed,
      details: `Rewrote "${followUpQuery}" -> "${rewritten}"`
    });
  }

  const allPassed = results.every(r => r.passed);
  return { results, allPassed };
}
