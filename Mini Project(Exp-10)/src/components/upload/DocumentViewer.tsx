import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  BookOpen, 
  Layers, 
  HelpCircle, 
  Calculator, 
  Bot, 
  Trash2, 
  ArrowLeft, 
  CheckCircle2, 
  Sparkles, 
  Download, 
  ChevronRight,
  ExternalLink,
  AlertTriangle,
  Film,
  Package,
  Edit3,
  Save,
  RefreshCw,
  Upload
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { generateStudyArtifacts } from '../../services/gemini';
import { chunkDocument } from '../../services/rag';
import { generateEmbeddings } from '../../services/embeddings';
import { StudyDocument } from '../../types';

export function formatFormulaForDisplay(formulaStr: string): string {
  if (!formulaStr) return '';
  return formulaStr
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\mathrm\{([^}]+)\}/g, '$1')
    .replace(/\\mathbf\{([^}]+)\}/g, '$1')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1) / ($2)')
    .replace(/\\Delta/g, 'Δ')
    .replace(/\\sum_\{([^}]+)\}\^\{([^}]+)\}/g, '∑($1..$2)')
    .replace(/\\sum/g, '∑')
    .replace(/\\prod/g, '∏')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\min/g, 'min')
    .replace(/\\max/g, 'max')
    .replace(/\\le/g, '≤')
    .replace(/\\ge/g, '≥')
    .replace(/\\approx/g, '≈')
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\quad/g, '  ')
    .replace(/\\qquad/g, '    ')
    .replace(/\\;/g, ' ')
    .replace(/\\,/g, ' ')
    .replace(/\\xrightarrow\{([^}]+)\}/g, ' ──[$1]──> ')
    .replace(/\\longrightarrow/g, ' ───> ')
    .replace(/\\rightarrow/g, ' → ')
    .replace(/\\leftarrow/g, ' ← ')
    .replace(/\\leftrightarrow/g, ' ⟷ ')
    .replace(/\\log_2/g, 'log₂')
    .replace(/\\log/g, 'log')
    .replace(/[{}]/g, '')
    .replace(/\\/g, '')
    .trim();
}

export const DocumentViewer: React.FC = () => {
  const { 
    documents, 
    selectedDocId, 
    setSelectedDocId, 
    deleteDocument, 
    deleteSubject,
    updateDocument,
    addFlashcards,
    setActiveTab, 
    flashcards, 
    subjects, 
    setIsQuizModalOpen, 
    setIsFlashcardModalOpen,
    setFlashcardModalSubjectId,
    setFlashcardModalPackTitle,
    setSelectedSubjectId,
    setGlobalSearch,
    openVideoLesson,
    setIsUploadModalOpen,
    triggerConfetti
  } = useStudyMate();

  const [activeSubTab, setActiveSubTab] = useState<'summary' | 'definitions' | 'formulas' | 'flashcards' | 'questions' | 'gaps' | 'raw'>('summary');
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [editedText, setEditedText] = useState('');
  const [isReindexing, setIsReindexing] = useState(false);

  const doc = documents.find(d => d.id === selectedDocId) || documents[0];

  useEffect(() => {
    if (doc) {
      setEditedText(doc.rawText || '');
      setIsEditingNote(false);
    }
  }, [doc?.id]);

  if (!doc) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center space-y-4">
        <FileText className="h-16 w-16 text-slate-300 dark:text-slate-700" />
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">No documents uploaded yet</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
          Upload your lecture notes, PDFs or slides to generate summaries, glossary definitions, flashcards, and quizzes.
        </p>
        <button
          onClick={() => setIsUploadModalOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
        >
          <Upload className="h-4 w-4" />
          <span>Upload Document</span>
        </button>
      </div>
    );
  }

  const subject = subjects.find(s => s.id === doc.subjectId);
  const docFlashcards = flashcards.filter(f => f.docId === doc.id || (doc.flashcardIds && doc.flashcardIds.includes(f.id)));

  const handleReindexNote = async () => {
    const textToProcess = editedText.trim() || doc?.rawText || '';
    if (!textToProcess || !doc) return;
    setIsReindexing(true);
    try {
      const activeSub = subjects.find(s => s.id === doc.subjectId);
      const artifacts = await generateStudyArtifacts(textToProcess, activeSub?.name || 'General Coursework', doc.title);
      const chunks = chunkDocument(textToProcess, doc.id, {
        docTitle: doc.title,
        fileName: doc.fileName,
        subjectId: doc.subjectId,
        sourceType: doc.fileType
      });

      // Generate semantic embeddings if available
      try {
        const texts = chunks.map(c => c.text);
        const embeddings = await generateEmbeddings(texts);
        chunks.forEach((c, idx) => {
          if (embeddings[idx] && embeddings[idx].length > 0) {
            c.embedding = embeddings[idx];
          }
        });
      } catch (embErr) {
        console.warn('[Viewer] Embedding generation skipped during reindex:', embErr);
      }

      const generatedCards = artifacts.flashcards.map(f => ({
        ...f,
        docId: doc.id,
        subjectId: doc.subjectId
      }));

      const updatedDoc: StudyDocument = {
        ...doc,
        rawText: textToProcess,
        summary: artifacts.summary,
        topics: artifacts.topics,
        missingTopics: artifacts.missingTopics,
        syllabusGaps: artifacts.syllabusGaps,
        definitions: artifacts.definitions,
        formulas: artifacts.formulas,
        questions: artifacts.questions,
        chunks,
        flashcardIds: generatedCards.map(f => f.id),
        indexStatus: 'ready'
      };

      if (generatedCards.length > 0) {
        addFlashcards(generatedCards);
      }

      updateDocument(updatedDoc);
      setIsEditingNote(false);
      triggerConfetti();
    } catch (e) {
      console.error('Failed to reindex note:', e);
      alert('Error reindexing note. Please check your text.');
    } finally {
      setIsReindexing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12 transition-colors duration-200 font-sans">
      
      {/* Top Header & Selector Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 text-2xl shadow-sm">
            {subject?.icon || '📄'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white truncate max-w-md">{doc.title}</h1>
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 uppercase border border-slate-200 dark:border-slate-700">
                {doc.fileType}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              <span>Subject:</span>
              <span className="text-indigo-600 dark:text-indigo-400 font-bold">{subject?.name || 'General Coursework'}</span>
              {subject && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Are you sure you want to delete the entire subject "${subject.name}" and all its uploaded notes, flashcards, and quizzes?`)) {
                      deleteSubject(subject.id);
                    }
                  }}
                  className="text-[11px] text-rose-500 hover:text-rose-700 dark:hover:text-rose-400 hover:underline cursor-pointer font-bold ml-1"
                  title={`Delete entire subject "${subject.name}"`}
                >
                  (Delete Subject)
                </button>
              )}
              <span>·</span>
              <span>Indexed {doc.chunks?.length || 0} chunks</span>
              <span>·</span>
              <span>Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 px-3.5 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors shadow-sm cursor-pointer"
          >
            <Upload className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>Upload Note</span>
          </button>

          <button
            onClick={() => {
              setSelectedSubjectId(doc.subjectId);
              setSelectedDocId(doc.id);
              setActiveTab('chat');
            }}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <Bot className="h-4 w-4" />
            <span>Chat Grounded in Note</span>
          </button>

          <button
            onClick={handleReindexNote}
            disabled={isReindexing}
            className="flex items-center gap-1.5 rounded-xl border border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 px-3.5 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors shadow-sm cursor-pointer disabled:opacity-50"
            title="Re-extract and sync terms, glossary definitions, formulas, and syllabus gaps with document text"
          >
            <RefreshCw className={`h-4 w-4 text-indigo-600 dark:text-indigo-400 ${isReindexing ? 'animate-spin' : ''}`} />
            <span>{isReindexing ? 'Syncing Terms...' : 'Re-sync Terms & AI'}</span>
          </button>

          <button
            onClick={() => {
              setSelectedSubjectId(doc.subjectId);
              setActiveTab('packs');
            }}
            className="flex items-center gap-1.5 rounded-xl border border-purple-300 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/60 px-3.5 py-2 text-xs font-bold text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/60 transition-colors shadow-sm cursor-pointer"
          >
            <Package className="h-4 w-4 text-purple-600 dark:text-purple-400" />
            <span>View Note Study Pack</span>
          </button>

          <button
            onClick={() => {
              setFlashcardModalSubjectId(doc.subjectId);
              setFlashcardModalPackTitle(doc.title);
              setIsFlashcardModalOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 px-3.5 py-2 text-xs font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors shadow-sm cursor-pointer"
          >
            <Layers className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>Flashcards ({docFlashcards.length})</span>
          </button>

          <button
            onClick={() => {
              setSelectedSubjectId(doc.subjectId);
              setIsQuizModalOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors shadow-sm cursor-pointer"
          >
            <HelpCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Note Quiz</span>
          </button>

          <button
            onClick={() => deleteDocument(doc.id)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 dark:hover:border-rose-800 shadow-sm transition-colors cursor-pointer"
            title="Delete Document"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Document Switcher Strip */}
      {documents.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <span className="text-xs text-slate-500 dark:text-slate-400 flex-shrink-0 font-bold">All Notes:</span>
          {documents.map((d) => (
            <button
              key={d.id}
              onClick={() => setSelectedDocId(d.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedDocId === d.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shadow-sm'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span className="truncate max-w-[150px]">{d.title}</span>
            </button>
          ))}
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto pb-1">
        {[
          { id: 'summary', label: 'Executive Summary', icon: FileText },
          { id: 'gaps', label: `Syllabus Gaps & Missing Topics (${doc.missingTopics?.length || 0})`, icon: AlertTriangle },
          { id: 'definitions', label: `Glossary & Definitions (${doc.definitions?.length || 0})`, icon: BookOpen },
          { id: 'formulas', label: `Formulas & Equations (${doc.formulas?.length || 0})`, icon: Calculator },
          { id: 'flashcards', label: `Generated Flashcards (${docFlashcards.length})`, icon: Layers },
          { id: 'questions', label: 'Practice Questions', icon: HelpCircle },
          { id: 'raw', label: 'Raw Extracted Text', icon: Sparkles }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 border-b-2 text-xs font-bold whitespace-nowrap transition-all ${
                isActive
                  ? 'border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/40'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content Display */}
      <div className="min-h-[400px]">
        
        {/* 1. Summary Tab */}
        {activeSubTab === 'summary' && (
          <div className="space-y-6">
            {doc.topics && doc.topics.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Core Topics:</span>
                {doc.topics.map((t, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300 shadow-sm"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}

            <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4 text-slate-800 dark:text-slate-200 leading-relaxed max-w-none shadow-sm bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
              <div className="whitespace-pre-line font-sans text-sm font-medium">
                {doc.summary}
              </div>
            </div>
          </div>
        )}

        {/* 2. Syllabus Gaps & Missing Topics Tab */}
        {activeSubTab === 'gaps' && (
          <div className="space-y-6">
            <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                    <span>Curriculum Gap & Missing Topics Analysis</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                    GenAmigo compares your uploaded PDF against standard university syllabus requirements to highlight what was omitted.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setSelectedSubjectId(doc.subjectId);
                    setSelectedDocId(doc.id);
                    setGlobalSearch(`What topics are NOT in the PDF "${doc.title}"?`);
                    setActiveTab('chat');
                  }}
                  className="flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-purple-600/20 transition-all whitespace-nowrap"
                >
                  <Bot className="h-4 w-4" />
                  <span>Audit Missing Topics in AI Chat</span>
                </button>
              </div>

              {/* Grid comparing In PDF vs Missing */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Topics Covered */}
                <div className="space-y-3 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Covered in this PDF ({doc.topics?.length || 0})</span>
                    </h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200">
                      Grounded
                    </span>
                  </div>

                  <div className="space-y-2">
                    {doc.topics && doc.topics.map((t, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900 text-xs font-semibold text-slate-800 dark:text-slate-200 shadow-xs">
                        <div className="flex items-center gap-2 truncate mr-2">
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">✓</span>
                          <span className="truncate">{t}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => openVideoLesson(t)}
                          className="text-[10px] font-bold text-red-600 dark:text-red-400 hover:text-red-500 whitespace-nowrap px-2 py-1 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/60 transition-colors flex items-center gap-1 shadow-2xs"
                        >
                          <Film className="h-3 w-3 fill-current" />
                          <span>Video</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Missing Topics */}
                <div className="space-y-3 rounded-2xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 p-5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                      <span>Topics NOT in this PDF ({doc.missingTopics?.length || 0})</span>
                    </h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900 text-rose-800 dark:text-rose-200">
                      Syllabus Gaps
                    </span>
                  </div>

                  <div className="space-y-2">
                    {doc.missingTopics && doc.missingTopics.length > 0 ? (
                      doc.missingTopics.map((mt, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-100 dark:border-rose-900 text-xs font-semibold text-slate-800 dark:text-slate-200 shadow-xs">
                          <div className="flex items-center gap-2 truncate mr-2">
                            <span className="text-rose-500 font-bold">✕</span>
                            <span className="truncate">{mt}</span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => openVideoLesson(mt)}
                              className="text-[10px] font-bold text-red-600 dark:text-red-400 hover:text-red-500 whitespace-nowrap px-2 py-1 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/60 transition-colors flex items-center gap-1 shadow-2xs"
                            >
                              <Film className="h-3 w-3 fill-current" />
                              <span>Video</span>
                            </button>
                            <button
                              onClick={() => {
                                setSelectedSubjectId(doc.subjectId);
                                setSelectedDocId(doc.id);
                                setGlobalSearch(`Explain the missing topic from ${doc.title}: "${mt}"`);
                                setActiveTab('chat');
                              }}
                              className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 whitespace-nowrap px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 transition-colors"
                            >
                              Explain →
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">No missing topics detected.</p>
                    )}
                  </div>
                </div>

              </div>

              {/* Broader Syllabus Modules */}
              {doc.syllabusGaps && doc.syllabusGaps.length > 0 && (
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                    🎓 Missing Semester Coursework Units / Modules:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {doc.syllabusGaps.map((sg, idx) => (
                      <span key={idx} className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 shadow-xs">
                        ⚠️ {sg}
                      </span>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

        {/* 3. Definitions Tab */}
        {activeSubTab === 'definitions' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {doc.definitions && doc.definitions.length > 0 ? (
              doc.definitions.map((def, idx) => (
                <div key={idx} className="glass-panel rounded-2xl p-5 space-y-2 border-l-4 border-l-indigo-600 dark:border-l-indigo-400 bg-white dark:bg-slate-900 shadow-sm border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{def.term}</h3>
                    {def.context && (
                      <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {def.context}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">{def.definition}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 col-span-2 text-center py-8">No definitions extracted.</p>
            )}
          </div>
        )}

        {/* 3. Formulas & Key Axioms Tab */}
        {activeSubTab === 'formulas' && (
          <div className="space-y-4">
            {doc.formulas && doc.formulas.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {doc.formulas.map((form, idx) => (
                  <div key={idx} className="glass-panel rounded-2xl p-5 space-y-3 border-l-4 border-l-cyan-600 dark:border-l-cyan-400 bg-white dark:bg-slate-900 shadow-sm border-slate-200 dark:border-slate-800">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{form.name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">{form.description}</p>
                    </div>
                    <div className="rounded-xl bg-slate-900 dark:bg-slate-950 p-4 font-mono text-sm text-cyan-300 border border-slate-800 text-center overflow-x-auto shadow-inner leading-relaxed select-all">
                      {formatFormulaForDisplay(form.latex)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass-panel rounded-3xl p-8 text-center space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm max-w-lg mx-auto my-4">
                <div className="h-12 w-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto text-xl border border-indigo-200 dark:border-indigo-800">
                  <BookOpen className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Conceptual / Non-Mathematical Subject
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                    This document focuses on qualitative principles, frameworks, and ethics rather than mathematical equations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('definitions')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
                >
                  <span>Explore Glossary & Definitions ({doc.definitions?.length || 0})</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* 4. Flashcards Tab */}
        {activeSubTab === 'flashcards' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {docFlashcards.length} flashcards generated for spaced repetition review
              </p>
              <button
                onClick={() => setActiveTab('flashcards')}
                className="flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500"
              >
                <span>Launch Flashcard Practice Mode</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {docFlashcards.map((card) => (
                <div key={card.id} className="glass-panel rounded-2xl p-5 space-y-3 bg-white dark:bg-slate-900 shadow-sm border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                      {card.topic}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                      card.state === 'mastered' ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                    }`}>
                      {card.state}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{card.front}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 whitespace-pre-line font-medium">
                      {card.back}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. Questions Tab */}
        {activeSubTab === 'questions' && (
          <div className="space-y-4">
            <div className="glass-panel rounded-2xl p-6 space-y-4 bg-white dark:bg-slate-900 shadow-sm border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Document Practice Questions ({doc.questions?.length || 0})</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Auto-generated directly from concepts and equations in "{doc.title}".
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedSubjectId(doc.subjectId);
                    setIsQuizModalOpen(true);
                  }}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer"
                >
                  Start Interactive Quiz
                </button>
              </div>

              {doc.questions && doc.questions.length > 0 ? (
                <div className="space-y-4 pt-2">
                  {doc.questions.map((q, idx) => (
                    <div key={q.id || idx} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <span className="flex-1 text-xs font-bold text-slate-900 dark:text-white">
                          <span className="text-emerald-600 dark:text-emerald-400 mr-1.5">Q{idx + 1}.</span>
                          {q.question}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          {q.marks || 1} mark
                        </span>
                      </div>

                      {q.options && q.options.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {q.options.map((opt, oIdx) => (
                            <div
                              key={oIdx}
                              className={`p-2.5 rounded-xl text-xs font-medium border ${
                                opt === q.correctAnswer
                                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <span className="font-bold mr-1.5">{String.fromCharCode(65 + oIdx)}.</span> {opt}
                            </div>
                          ))}
                        </div>
                      )}

                      {q.explanation && (
                        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 text-xs text-slate-600 dark:text-slate-300">
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 mr-1">💡 Solution & Explanation:</span>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No practice questions extracted yet. Click below to generate interactive quiz questions.
                </div>
              )}
            </div>
          </div>
        )}

        {/* 6. Raw Extracted Text & Live Note Editor Tab */}
        {activeSubTab === 'raw' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingNote(false)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    !isEditingNote
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  View Indexed Text ({doc.chunks?.length || 0} chunks)
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingNote(true)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    isEditingNote
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit Note & Lecture Insights</span>
                </button>
              </div>

              {isEditingNote && (
                <button
                  type="button"
                  onClick={handleReindexNote}
                  disabled={isReindexing || !editedText.trim()}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                >
                  {isReindexing ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>Re-indexing Workspace...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>Save & Re-Index Workspace</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {isEditingNote ? (
              <div className="space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Add new lecture points, equations, or corrections. Saving will automatically update RAG chunks, rebuild your Study Pack, extract new flashcards, and update syllabus tracking.
                </p>
                <textarea
                  rows={16}
                  value={editedText}
                  onChange={(e) => setEditedText(e.target.value)}
                  className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 font-mono text-xs text-slate-800 dark:text-slate-200 leading-relaxed focus:outline-none focus:border-indigo-500 shadow-sm"
                />
              </div>
            ) : (
              <div className="glass-panel rounded-2xl p-6 font-mono text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap max-h-[600px] overflow-y-auto bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm">
                {doc.rawText}
              </div>
            )}
          </div>
        )}

      </div>

    </div>
  );
};
