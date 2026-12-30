import React, { useState, useRef } from 'react';
import { 
  Upload, 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  X, 
  AlertCircle, 
  Image, 
  File, 
  BookOpen, 
  ArrowRight,
  Edit3,
  Plus,
  Layers
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { parseDocumentFile } from '../../services/documentParser';
import { generateStudyArtifacts } from '../../services/gemini';
import { chunkDocument } from '../../services/rag';
import { generateEmbeddings } from '../../services/embeddings';
import { vectorStore } from '../../services/vectorStore';
import { StudyDocument, IndexStatus } from '../../types';

export const DocumentUploadModal: React.FC = () => {
  const { 
    isUploadModalOpen, 
    setIsUploadModalOpen, 
    subjects, 
    selectedSubjectId, 
    addSubject,
    addDocument, 
    addFlashcards,
    setSelectedDocId, 
    setActiveTab, 
    triggerConfetti 
  } = useStudyMate();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [subjectMode, setSubjectMode] = useState<'existing' | 'new'>('existing');
  const [selectedSubject, setSelectedSubject] = useState(selectedSubjectId || 'dsa');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectCode, setNewSubjectCode] = useState('');
  const [newSubjectIcon, setNewSubjectIcon] = useState('📚');
  const [uploadMode, setUploadMode] = useState<'file' | 'text'>('file');
  const [pastedTitle, setPastedTitle] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  if (!isUploadModalOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadedFile(e.target.files[0]);
    }
  };

  const handleProcessUpload = async () => {
    if (uploadMode === 'file' && !uploadedFile) return;
    if (uploadMode === 'text' && (!pastedText.trim() || !pastedTitle.trim())) return;

    if (subjectMode === 'new' && !newSubjectName.trim()) {
      alert('Please enter a name for the new subject.');
      return;
    }

    setIsProcessing(true);
    setProcessingStep('1/5 Reading & parsing document...');

    try {
      let targetSubjectId = selectedSubject;
      let targetSubjectName = 'General Coursework';

      if (subjectMode === 'new') {
        const cleanName = newSubjectName.trim();
        const cleanCode = newSubjectCode.trim() || 'GEN-101';
        const newSubId = `sub-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 15)}-${Date.now().toString().slice(-4)}`;
        
        addSubject({
          id: newSubId,
          name: cleanName,
          code: cleanCode,
          icon: newSubjectIcon || '📚',
          description: `Study materials and notes for ${cleanName}.`
        });

        targetSubjectId = newSubId;
        targetSubjectName = cleanName;
      } else {
        const activeSub = subjects.find(s => s.id === selectedSubject);
        if (activeSub) {
          targetSubjectId = activeSub.id;
          targetSubjectName = activeSub.name;
        }
      }

      let rawText = '';
      let fileType: StudyDocument['fileType'] = 'notes';
      let title = '';
      let fileName = '';
      let fileSize = 0;
      let pageCount: number | undefined = undefined;

      if (uploadMode === 'file' && uploadedFile) {
        const parsed = await parseDocumentFile(uploadedFile);
        rawText = parsed.rawText;
        fileType = parsed.fileType;
        title = uploadedFile.name.replace(/\.[^/.]+$/, '');
        fileName = uploadedFile.name;
        fileSize = uploadedFile.size;
        pageCount = parsed.pageCount;
      } else {
        rawText = pastedText.trim();
        title = pastedTitle.trim();
        fileName = `${title.toLowerCase().replace(/\s+/g, '_')}.md`;
        fileSize = rawText.length;
        fileType = 'notes';
      }

      setProcessingStep('2/5 Cleaning text & preserving page/section boundaries...');
      const newDocId = `doc-${Date.now()}`;

      setProcessingStep('3/5 Creating hierarchical semantic chunks...');
      const chunks = chunkDocument(rawText, newDocId, {
        docTitle: title,
        fileName,
        subjectId: targetSubjectId,
        sourceType: fileType
      });

      setProcessingStep('4/5 Generating AI embeddings (text-embedding-004) & vector index...');
      let indexStatus: IndexStatus = 'ready';
      try {
        const texts = chunks.map(c => c.text);
        const embeddings = await generateEmbeddings(texts);
        chunks.forEach((c, idx) => {
          if (embeddings[idx] && embeddings[idx].length > 0) {
            c.embedding = embeddings[idx];
          }
        });
        await vectorStore.addVectors(chunks, title);
      } catch (embErr) {
        console.warn('[Upload] Embeddings generation failed, falling back to lexical indexing:', embErr);
        indexStatus = 'fallback';
      }

      setProcessingStep('5/5 Synthesizing curriculum summary, glossary, syllabus gaps & Study Pack...');
      const artifacts = await generateStudyArtifacts(rawText, targetSubjectName, title);

      const generatedCards = artifacts.flashcards.map(f => ({
        ...f,
        docId: newDocId,
        subjectId: targetSubjectId
      }));

      const newDoc: StudyDocument = {
        id: newDocId,
        subjectId: targetSubjectId,
        title,
        fileName,
        fileType,
        fileSize,
        uploadedAt: new Date().toISOString(),
        pageCount,
        rawText,
        summary: artifacts.summary,
        topics: artifacts.topics,
        missingTopics: artifacts.missingTopics,
        syllabusGaps: artifacts.syllabusGaps,
        definitions: artifacts.definitions,
        formulas: artifacts.formulas,
        questions: artifacts.questions,
        chunks,
        flashcardIds: generatedCards.map(f => f.id),
        status: 'ready',
        indexStatus
      };

      if (generatedCards.length > 0) {
        addFlashcards(generatedCards);
      }
      
      // addDocument automatically indexes chunks and builds Custom Study Pack
      addDocument(newDoc);
      setIsUploadModalOpen(false);
      setSelectedDocId(newDoc.id);
      setActiveTab('documents');
      triggerConfetti();

    } catch (err) {
      console.error('Upload processing error:', err);
      alert('Error processing note material. Please ensure it has readable text or markdown.');
    } finally {
      setIsProcessing(false);
      setProcessingStep('');
      setUploadedFile(null);
      setPastedText('');
      setPastedTitle('');
      setNewSubjectName('');
      setNewSubjectCode('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm transition-colors duration-200">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">Upload Lecture Notes or PDF</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Instant AI summary, glossary, formulas, flashcards & quiz</p>
            </div>
          </div>

          <button
            onClick={() => setIsUploadModalOpen(false)}
            className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-bold"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <div className="space-y-4">
          {/* Subject Assignment: Existing vs New */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                Assign to Subject
              </label>
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setSubjectMode('existing')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
                    subjectMode === 'existing'
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <BookOpen className="h-3 w-3" />
                  <span>Existing Subject</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubjectMode('new')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
                    subjectMode === 'new'
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Plus className="h-3 w-3" />
                  <span>+ New Subject</span>
                </button>
              </div>
            </div>

            {subjectMode === 'existing' ? (
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 shadow-xs"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.icon} {s.name} ({s.code})</option>
                ))}
              </select>
            ) : (
              <div className="p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/80 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold uppercase text-indigo-900 dark:text-indigo-300 mb-1">
                      Subject Name *
                    </label>
                    <input
                      type="text"
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      placeholder="e.g. Computer Networks / AI"
                      className="w-full rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-indigo-900 dark:text-indigo-300 mb-1">
                      Course Code
                    </label>
                    <input
                      type="text"
                      value={newSubjectCode}
                      onChange={(e) => setNewSubjectCode(e.target.value)}
                      placeholder="e.g. CS-304"
                      className="w-full rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 shadow-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-indigo-900 dark:text-indigo-300 mb-1">
                    Subject Icon
                  </label>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {['📚', '💻', '⚙️', '🧠', '🌐', '📐', '⚡', '🔬', '🤖', '📊', '🛡️', '🧪', '📱', '🎨'].map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setNewSubjectIcon(emoji)}
                        className={`h-8 w-8 rounded-lg flex items-center justify-center text-sm transition-all ${
                          newSubjectIcon === emoji
                            ? 'bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-400 scale-110'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Mode Switcher */}
          <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => setUploadMode('file')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${
                uploadMode === 'file'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload PDF / DOCX</span>
            </button>
            <button
              type="button"
              onClick={() => setUploadMode('text')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${
                uploadMode === 'text'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Paste Notes / Markdown</span>
            </button>
          </div>

          {uploadMode === 'file' ? (
            /* File Dropzone */
            <div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf,.docx,.doc,.txt,.md,image/*"
                className="hidden"
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 rounded-2xl p-8 text-center cursor-pointer transition-all bg-slate-50/60 dark:bg-slate-800/40 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/30 space-y-3"
              >
                <div className="flex justify-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm">
                    <FileText className="h-6 w-6" />
                  </div>
                </div>

                {uploadedFile ? (
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 block truncate max-w-xs mx-auto">
                      {uploadedFile.name}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                      ({Math.round(uploadedFile.size / 1024)} KB) · Click to change
                    </span>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      Click to browse or drop PDF, DOCX, TXT, or Photos
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      Handwritten notes, textbook chapters & slides supported
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Direct Text Input */
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                  Note Title
                </label>
                <input
                  type="text"
                  value={pastedTitle}
                  onChange={(e) => setPastedTitle(e.target.value)}
                  placeholder="e.g. Memory Management & Paging Invariants"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                  Paste Lecture Text / Equations / Markdown
                </label>
                <textarea
                  rows={6}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Paste lecture notes, professor bullet points, formulas or definitions here..."
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-xs font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>
            </div>
          )}

          {/* Processing Status */}
          {isProcessing && (
            <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400 animate-spin" />
                <span>AI Transformation & RAG Indexing in Progress...</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono font-medium">{processingStep}</p>
              <div className="h-2 w-full rounded-full bg-indigo-200 dark:bg-indigo-800 overflow-hidden">
                <div className="h-full rounded-full bg-indigo-600 animate-pulse w-3/4" />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setIsUploadModalOpen(false)}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleProcessUpload}
            disabled={
              isProcessing || 
              (uploadMode === 'file' ? !uploadedFile : (!pastedText.trim() || !pastedTitle.trim()))
            }
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-bold text-white shadow-lg shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>{isProcessing ? 'Processing...' : 'Transform & Index Note'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
