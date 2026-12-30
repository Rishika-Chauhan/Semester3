import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';

// Configure pdfjs worker if in browser
if (typeof window !== 'undefined' && 'Worker' in window) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version || '3.11.174'}/pdf.worker.min.js`;
}

export interface ParsedDocumentData {
  title: string;
  rawText: string;
  pageCount?: number;
  fileType: 'pdf' | 'docx' | 'txt' | 'md' | 'image' | 'notes';
  base64Data?: string;
}

/**
 * Extracts text from PDF files page by page
 */
export async function parsePdfFile(file: File): Promise<ParsedDocumentData> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;
  
  let fullText = '';
  const pageCount = pdf.numPages;

  for (let i = 1; i <= pageCount; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      // @ts-ignore
      .map(item => item.str)
      .join(' ');
    
    fullText += `\n--- Page ${i} ---\n` + pageText + '\n';
  }

  return {
    title: file.name.replace(/\.[^/.]+$/, ''),
    rawText: fullText.trim(),
    pageCount,
    fileType: 'pdf'
  };
}

/**
 * Extracts text from DOCX files using mammoth
 */
export async function parseDocxFile(file: File): Promise<ParsedDocumentData> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  
  return {
    title: file.name.replace(/\.[^/.]+$/, ''),
    rawText: result.value.trim(),
    pageCount: Math.ceil(result.value.length / 2500) || 1,
    fileType: 'docx'
  };
}

/**
 * Reads plain text or markdown files
 */
export async function parseTextFile(file: File): Promise<ParsedDocumentData> {
  const text = await file.text();
  const isMd = file.name.endsWith('.md');
  
  return {
    title: file.name.replace(/\.[^/.]+$/, ''),
    rawText: text.trim(),
    pageCount: Math.ceil(text.length / 2500) || 1,
    fileType: isMd ? 'md' : 'txt'
  };
}

/**
 * Reads image files (photos of notes / slides) as base64 for multimodal AI extraction
 */
export async function parseImageFile(file: File): Promise<ParsedDocumentData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      resolve({
        title: file.name.replace(/\.[^/.]+$/, ''),
        rawText: `[Image Note: ${file.name} uploaded for visual analysis]`,
        pageCount: 1,
        fileType: 'image',
        base64Data: base64
      });
    };
    reader.onerror = error => reject(error);
    reader.readAsDataURL(file);
  });
}

/**
 * Universal dispatcher to parse any supported file
 */
export async function parseDocument(file: File): Promise<ParsedDocumentData> {
  const extension = file.name.split('.').pop()?.toLowerCase() || '';

  if (extension === 'pdf') {
    return parsePdfFile(file);
  } else if (extension === 'docx' || extension === 'doc') {
    return parseDocxFile(file);
  } else if (['jpg', 'jpeg', 'png', 'webp', 'bmp'].includes(extension)) {
    return parseImageFile(file);
  } else {
    // txt, md, etc.
    return parseTextFile(file);
  }
}

export const parseDocumentFile = parseDocument;

