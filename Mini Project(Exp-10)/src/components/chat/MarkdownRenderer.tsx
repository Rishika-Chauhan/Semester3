import React, { useState } from 'react';
import katex from 'katex';
import { Check, Copy, Terminal, AlertTriangle, Lightbulb, Info } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
}

/**
 * High-performance, rich markdown renderer with KaTeX math formula rendering,
 * syntax-styled code blocks with copy button, formatted tables, lists, blockquotes and alerts.
 */
export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  if (!content) return null;

  // Split by code blocks first
  const parts: React.ReactNode[] = [];
  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    // Text before the code block
    if (match.index > lastIndex) {
      const textBefore = content.substring(lastIndex, match.index);
      parts.push(renderTextAndMath(textBefore, `text-${lastIndex}`));
    }

    const language = match[1] || 'text';
    const code = match[2].trim();
    parts.push(
      <CodeBlock key={`code-${match.index}`} code={code} language={language} />
    );

    lastIndex = match.index + match[0].length;
  }

  // Remaining text
  if (lastIndex < content.length) {
    const remaining = content.substring(lastIndex);
    parts.push(renderTextAndMath(remaining, `text-${lastIndex}`));
  }

  return <div className="space-y-3.5 leading-relaxed text-slate-800 dark:text-slate-200">{parts}</div>;
};

// Code block with copy button
const CodeBlock: React.FC<{ code: string; language: string }> = ({ code, language }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-3 rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 text-slate-100 shadow-lg">
      <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs font-mono">
        <span className="flex items-center gap-1.5 text-slate-400 font-bold uppercase tracking-wider text-[11px]">
          <Terminal className="h-3.5 w-3.5 text-indigo-400" />
          {language}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-white px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              <span className="text-emerald-400">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-xs font-mono leading-relaxed text-emerald-300">
        <code>{code}</code>
      </pre>
    </div>
  );
};

// Helper to render text, headings, lists, blockquotes, tables and KaTeX math
function renderTextAndMath(text: string, keyPrefix: string): React.ReactNode {
  // Normalize newlines
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let inTable = false;
  let tableRows: string[] = [];
  let inList = false;
  let listItems: string[] = [];
  let isNumberedList = false;

  const flushList = (key: string) => {
    if (!inList || listItems.length === 0) return;
    if (isNumberedList) {
      elements.push(
        <ol key={key} className="list-decimal list-outside ml-6 space-y-1 my-2 text-sm">
          {listItems.map((item, i) => (
            <li key={i} className="pl-1">
              {renderInlineFormatting(item)}
            </li>
          ))}
        </ol>
      );
    } else {
      elements.push(
        <ul key={key} className="list-disc list-outside ml-6 space-y-1.5 my-2 text-sm">
          {listItems.map((item, i) => (
            <li key={i} className="pl-1">
              {renderInlineFormatting(item)}
            </li>
          ))}
        </ul>
      );
    }
    inList = false;
    listItems = [];
    isNumberedList = false;
  };

  const flushTable = (key: string) => {
    if (!inTable || tableRows.length === 0) return;
    const headerRow = tableRows[0];
    const dataRows = tableRows.slice(2); // skip separator row (|---|---|)

    const parseCells = (row: string) =>
      row
        .split('|')
        .slice(1, -1)
        .map(c => c.trim());

    const headers = parseCells(headerRow);

    elements.push(
      <div key={key} className="overflow-x-auto my-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
          <thead className="bg-slate-100 dark:bg-slate-800/80">
            <tr>
              {headers.map((h, i) => (
                <th key={i} className="px-3.5 py-2.5 text-left font-bold text-slate-800 dark:text-slate-200">
                  {renderInlineFormatting(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-slate-900">
            {dataRows.map((r, ri) => (
              <tr key={ri} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                {parseCells(r).map((cell, ci) => (
                  <td key={ci} className="px-3.5 py-2 text-slate-700 dark:text-slate-300 font-medium">
                    {renderInlineFormatting(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    inTable = false;
    tableRows = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Table row detection
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      flushList(`${keyPrefix}-list-${i}`);
      inTable = true;
      tableRows.push(trimmed);
      continue;
    } else if (inTable) {
      flushTable(`${keyPrefix}-table-${i}`);
    }

    // Numbered list item: 1. 2. 3.
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (numMatch) {
      if (inList && !isNumberedList) flushList(`${keyPrefix}-list-${i}`);
      inList = true;
      isNumberedList = true;
      listItems.push(numMatch[2]);
      continue;
    }

    // Bullet list item: - * •
    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (inList && isNumberedList) flushList(`${keyPrefix}-list-${i}`);
      inList = true;
      isNumberedList = false;
      listItems.push(bulletMatch[1]);
      continue;
    }

    // Other line -> flush list if open
    flushList(`${keyPrefix}-list-${i}`);

    if (!trimmed) {
      continue;
    }

    // Display Math ($$...$$)
    if (trimmed.startsWith('$$') && trimmed.endsWith('$$')) {
      const math = trimmed.slice(2, -2).trim();
      elements.push(
        <div
          key={`${keyPrefix}-math-${i}`}
          className="my-3 p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 overflow-x-auto text-center border border-slate-200 dark:border-slate-700 text-sm shadow-xs"
          dangerouslySetInnerHTML={{
            __html: katex.renderToString(math, { displayMode: true, throwOnError: false })
          }}
        />
      );
      continue;
    }

    // Blockquotes & Alert Callouts
    if (trimmed.startsWith('>')) {
      const quoteText = trimmed.replace(/^>\s*/, '');
      const isAlertWarning = quoteText.includes('⚠️') || quoteText.toLowerCase().includes('not in') || quoteText.toLowerCase().includes('missing');
      const isAlertSuccess = quoteText.includes('✅') || quoteText.includes('💡');

      elements.push(
        <blockquote
          key={`${keyPrefix}-quote-${i}`}
          className={`my-3 p-3.5 rounded-xl border-l-4 text-xs font-medium ${
            isAlertWarning
              ? 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-500 text-amber-950 dark:text-amber-200'
              : isAlertSuccess
              ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500 text-emerald-950 dark:text-emerald-200'
              : 'bg-slate-100/80 dark:bg-slate-800/60 border-indigo-500 text-slate-800 dark:text-slate-200'
          }`}
        >
          {renderInlineFormatting(quoteText)}
        </blockquote>
      );
      continue;
    }

    // Headings
    if (trimmed.startsWith('#### ')) {
      elements.push(
        <h4 key={`${keyPrefix}-h4-${i}`} className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mt-3 mb-1">
          {renderInlineFormatting(trimmed.substring(5))}
        </h4>
      );
      continue;
    }

    if (trimmed.startsWith('### ')) {
      elements.push(
        <h3 key={`${keyPrefix}-h3-${i}`} className="text-sm font-extrabold text-slate-900 dark:text-white mt-4 mb-1.5 flex items-center gap-1.5">
          {renderInlineFormatting(trimmed.substring(4))}
        </h3>
      );
      continue;
    }

    if (trimmed.startsWith('## ')) {
      elements.push(
        <h2 key={`${keyPrefix}-h2-${i}`} className="text-base font-black text-slate-900 dark:text-white mt-5 mb-2 border-b border-slate-100 dark:border-slate-800 pb-1">
          {renderInlineFormatting(trimmed.substring(3))}
        </h2>
      );
      continue;
    }

    if (trimmed.startsWith('# ')) {
      elements.push(
        <h1 key={`${keyPrefix}-h1-${i}`} className="text-lg font-black text-slate-900 dark:text-white mt-5 mb-2">
          {renderInlineFormatting(trimmed.substring(2))}
        </h1>
      );
      continue;
    }

    // Horizontal divider
    if (trimmed === '---' || trimmed === '***') {
      elements.push(<hr key={`${keyPrefix}-hr-${i}`} className="my-4 border-slate-200 dark:border-slate-800" />);
      continue;
    }

    // Regular paragraph
    elements.push(
      <p key={`${keyPrefix}-p-${i}`} className="text-sm leading-relaxed my-1.5 font-medium">
        {renderInlineFormatting(line)}
      </p>
    );
  }

  flushList(`${keyPrefix}-list-end`);
  flushTable(`${keyPrefix}-table-end`);

  return <React.Fragment key={keyPrefix}>{elements}</React.Fragment>;
}

// Inline formatting: Bold, Italic, Inline Code, Inline Math ($...$)
function renderInlineFormatting(text: string): React.ReactNode {
  if (!text) return null;

  // Split by inline math first ($...$)
  const mathParts = text.split(/(\$[^$]+\$)/g);

  return mathParts.map((part, idx) => {
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      const formula = part.slice(1, -1);
      try {
        const html = katex.renderToString(formula, { displayMode: false, throwOnError: false });
        return <span key={idx} dangerouslySetInnerHTML={{ __html: html }} className="inline-block px-1" />;
      } catch (e) {
        return <code key={idx} className="font-mono text-xs text-indigo-500">{formula}</code>;
      }
    }

    // Format bold, italic, code
    return renderStyledText(part, idx);
  });
}

function renderStyledText(text: string, baseKey: number): React.ReactNode {
  // Regex to match **bold**, *italic*, `code`
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);

  return tokens.map((token, i) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return (
        <strong key={`${baseKey}-${i}`} className="font-extrabold text-slate-900 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*')) {
      return (
        <em key={`${baseKey}-${i}`} className="italic text-slate-700 dark:text-slate-300">
          {token.slice(1, -1)}
        </em>
      );
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return (
        <code
          key={`${baseKey}-${i}`}
          className="font-mono text-xs px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-semibold border border-slate-200/80 dark:border-slate-700/80"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return token;
  });
}
