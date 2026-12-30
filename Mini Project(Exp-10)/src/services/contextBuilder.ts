import { RetrievedContext } from './rag';

/**
 * Builds a structured, well-formatted grounding context string from retrieved chunks.
 * Isolates metadata (Source ID, Document Title, Page Number, Section Title) cleanly from chunk content.
 */
export function buildRAGContext(
  query: string,
  retrievedChunks: RetrievedContext[],
  maxTokens: number = 4000
): string {
  if (!retrievedChunks || retrievedChunks.length === 0) {
    return 'No relevant uploaded study material found for this query.';
  }

  const sourceBlocks: string[] = [];
  let estimatedTokens = 0;

  for (let i = 0; i < retrievedChunks.length; i++) {
    const item = retrievedChunks[i];
    const chunk = item.chunk;
    const docTitle = item.docTitle || chunk.metadata?.documentTitle || 'Uploaded Note';
    const pageLabel = chunk.pageNumber !== undefined && chunk.pageNumber !== null 
      ? `Page ${chunk.pageNumber}` 
      : 'Page N/A';
    const sectionLabel = chunk.sectionTitle ? ` · Section: ${chunk.sectionTitle}` : '';

    const block = `[SOURCE ${i + 1}]
Document: ${docTitle}
Location: ${pageLabel}${sectionLabel}
Relevance Score: ${(item.score * 100).toFixed(0)}%
Content:
${chunk.text.trim()}
`;

    const blockTokens = Math.ceil(block.length / 4);
    if (estimatedTokens + blockTokens > maxTokens && sourceBlocks.length > 0) {
      break;
    }

    sourceBlocks.push(block);
    estimatedTokens += blockTokens;
  }

  return sourceBlocks.join('\n---\n\n');
}

/**
 * Formats a quick summary of the retrieved sources for logging or UI preview
 */
export function formatRetrievedSourcesSummary(retrievedChunks: RetrievedContext[]): string {
  if (retrievedChunks.length === 0) return 'None';
  return retrievedChunks.map((c, i) => {
    const page = c.chunk.pageNumber ? ` (p.${c.chunk.pageNumber})` : '';
    return `[${i + 1}] ${c.docTitle}${page} [Score: ${(c.score * 100).toFixed(0)}%]`;
  }).join(', ');
}
