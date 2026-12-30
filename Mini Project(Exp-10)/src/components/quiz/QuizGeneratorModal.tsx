import React, { useState, useEffect } from 'react';
import { 
  BrainCircuit, 
  Sparkles, 
  BookOpen, 
  HelpCircle, 
  X, 
  Flame, 
  CheckCircle2, 
  Layers 
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { QuizQuestion, SubjectId, Subject, StudyDocument } from '../../types';
import { generateQuizQuestions } from '../../services/gemini';

interface QuizGeneratorModalProps {
  onStartQuiz: (questions: QuizQuestion[], topic: string, diff: any, subjectId?: SubjectId) => void;
}

function getDefaultTopicForSubject(subId: SubjectId, subjects: Subject[], docs: StudyDocument[]): string {
  const matchingDocs = docs.filter(d => subId === 'all' || d.subjectId === subId);
  const docTopics = Array.from(new Set(matchingDocs.flatMap(d => d.topics || [])));
  if (docTopics.length > 0) {
    return docTopics[0];
  }

  const sub = subjects.find(s => s.id === subId);
  const name = sub?.name.toLowerCase() || '';

  if (subId === 'uhv' || name.includes('human values') || name.includes('ethics')) {
    return 'Self-Exploration & Harmony in Human Relationships';
  }
  if (subId === 'os' || name.includes('operating')) {
    return 'Deadlocks & Banker\'s Algorithm';
  }
  if (subId === 'dsa' || name.includes('data structure') || name.includes('algorithm')) {
    return 'Binary Trees & Balanced Search Trees';
  }
  if (subId === 'dbms' || name.includes('database')) {
    return 'Normalization & ACID Transactions';
  }
  if (subId === 'maths' || name.includes('math')) {
    return 'Eigenvalues & Linear Transformations';
  }
  if (subId === 'electronics' || name.includes('electronic')) {
    return 'Logic Gates & Flip-Flops';
  }
  if (subId === 'cn' || name.includes('network')) {
    return 'OSI Model & TCP/IP Protocols';
  }

  return sub ? `${sub.name} Core Principles` : 'Core Foundations';
}

export const QuizGeneratorModal: React.FC<QuizGeneratorModalProps> = ({ onStartQuiz }) => {
  const { isQuizModalOpen, setIsQuizModalOpen, subjects, selectedSubjectId, documents } = useStudyMate();

  const [subjectId, setSubjectId] = useState<SubjectId>(selectedSubjectId || 'os');
  const [selectedNoteId, setSelectedNoteId] = useState<string>('all');
  const [topic, setTopic] = useState('Deadlocks & Banker\'s Algorithm');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard' | 'University'>('Medium');
  const [questionCount, setQuestionCount] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);

  // Sync state whenever the modal opens or selected subject changes
  useEffect(() => {
    if (isQuizModalOpen) {
      const activeSubId = selectedSubjectId || (subjects.length > 0 ? subjects[0].id : 'os');
      setSubjectId(activeSubId);
      setSelectedNoteId('all');
      setTopic(getDefaultTopicForSubject(activeSubId, subjects, documents));
    }
  }, [isQuizModalOpen, selectedSubjectId, subjects, documents]);

  if (!isQuizModalOpen) return null;

  const docMatches = documents.filter(d => subjectId === 'all' || d.subjectId === subjectId);
  const availableTopics = Array.from(new Set(docMatches.flatMap(d => d.topics || []))).slice(0, 6);

  const handleSubjectChange = (newSubId: SubjectId) => {
    setSubjectId(newSubId);
    setSelectedNoteId('all');
    setTopic(getDefaultTopicForSubject(newSubId, subjects, documents));
  };

  const handleNoteChange = (newNoteId: string) => {
    setSelectedNoteId(newNoteId);
    if (newNoteId !== 'all') {
      const doc = documents.find(d => d.id === newNoteId);
      if (doc && doc.topics && doc.topics.length > 0) {
        setTopic(doc.topics[0]);
      }
    } else {
      setTopic(getDefaultTopicForSubject(subjectId, subjects, documents));
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const activeSub = subjects.find(s => s.id === subjectId) || subjects[0];
      const targetDocs = selectedNoteId === 'all'
        ? docMatches
        : docMatches.filter(d => d.id === selectedNoteId);

      const combinedNotes = targetDocs.map(d => d.rawText).join('\n\n');

      const questions = await generateQuizQuestions(
        activeSub.name,
        topic,
        difficulty,
        questionCount,
        combinedNotes
      );

      setIsQuizModalOpen(false);
      onStartQuiz(questions, topic, difficulty, subjectId);
    } catch (err) {
      console.error('Failed to generate quiz questions:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm transition-colors duration-200 font-sans">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">Generate Smart Quiz</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">AI multiple-choice test synthesized from your lecture notes</p>
            </div>
          </div>

          <button
            onClick={() => setIsQuizModalOpen(false)}
            className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-bold cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Inputs */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                Subject
              </label>
              <select
                value={subjectId}
                onChange={(e) => handleSubjectChange(e.target.value as SubjectId)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.icon} {s.name} ({s.code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                Ground on Note
              </label>
              <select
                value={selectedNoteId}
                onChange={(e) => handleNoteChange(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500 truncate"
              >
                <option value="all">🌐 All Subject Notes ({docMatches.length})</option>
                {docMatches.map((d) => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
              Topic / Concept
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Deadlocks, Binary Search Trees, KCL & KVL"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />

            {availableTopics.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                <span className="text-[10px] text-slate-400 font-bold">Topics from notes:</span>
                {availableTopics.map((t, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setTopic(t)}
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                  >
                    #{t}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="Easy">Easy (Fundamentals)</option>
                <option value="Medium">Medium (Conceptual)</option>
                <option value="Hard">Hard (Analytical)</option>
                <option value="University">University (Past Exam Level)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                Question Count
              </label>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                <option value={5}>5 Questions (Quick Drill)</option>
                <option value={10}>10 Questions (Standard)</option>
                <option value={15}>15 Questions (Deep Check)</option>
                <option value={20}>20 Questions (Full Assessment)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setIsQuizModalOpen(false)}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={!topic.trim() || isGenerating}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 transition-all"
          >
            <Sparkles className="h-4 w-4" />
            <span>{isGenerating ? 'Generating Questions...' : 'Start Smart Quiz'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
