import React, { useState } from 'react';
import { 
  GraduationCap, 
  Sparkles, 
  Clock, 
  BookOpen, 
  HelpCircle, 
  FileText, 
  X,
  Play
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { ExamPaper } from '../../types';
import { generateExamPaper } from '../../services/gemini';

interface ExamSetupModalProps {
  onStartExam: (paper: ExamPaper) => void;
}

export const ExamSetupModal: React.FC<ExamSetupModalProps> = ({ onStartExam }) => {
  const { isExamModalOpen, setIsExamModalOpen, subjects, selectedSubjectId, documents } = useStudyMate();

  const [subjectId, setSubjectId] = useState(selectedSubjectId || 'os');
  const [topicScope, setTopicScope] = useState('Full Syllabus (Comprehensive)');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [totalMarks, setTotalMarks] = useState(60);
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isExamModalOpen) return null;

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const activeSub = subjects.find(s => s.id === subjectId) || subjects[0];
      const paper = await generateExamPaper(
        activeSub?.name || 'Computer Science',
        topicScope,
        durationMinutes,
        totalMarks
      );

      setIsExamModalOpen(false);
      onStartExam(paper);
    } catch (err) {
      console.error('Failed to generate exam paper:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm transition-colors duration-200">
      <div className="relative w-full max-w-xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">Configure University Mock Exam</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">60-Mark Full Paper Simulation with AI Rubric Grading</p>
            </div>
          </div>

          <button
            onClick={() => setIsExamModalOpen(false)}
            className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-bold"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Paper Structure Breakdown */}
        <div className="rounded-2xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/80 p-4 space-y-2 text-xs text-purple-900 dark:text-purple-200">
          <span className="font-bold uppercase tracking-wider text-[10px] text-purple-800 dark:text-purple-300 block">
            Standard University Paper Structure
          </span>
          <div className="grid grid-cols-3 gap-2 text-center pt-1">
            <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800">
              <span className="font-bold block text-slate-900 dark:text-slate-100">Section A</span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">10 Marks (Short)</span>
            </div>
            <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800">
              <span className="font-bold block text-slate-900 dark:text-slate-100">Section B</span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">20 Marks (Concepts)</span>
            </div>
            <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800">
              <span className="font-bold block text-slate-900 dark:text-slate-100">Section C</span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">30 Marks (Long/Design)</span>
            </div>
          </div>
        </div>

        {/* Form Inputs */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
              Subject
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-purple-500"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.icon} {s.name} ({s.code})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
              Topic Scope / Modules
            </label>
            <input
              type="text"
              value={topicScope}
              onChange={(e) => setTopicScope(e.target.value)}
              placeholder="e.g. Unit 2: CPU Scheduling & Deadlocks or Full Syllabus"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                Time Limit
              </label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-xs font-bold text-slate-800 dark:text-slate-200"
              >
                <option value={30}>30 Minutes (Sprint)</option>
                <option value={60}>60 Minutes (Standard)</option>
                <option value={90}>90 Minutes (Full Exam)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                Total Marks
              </label>
              <input
                type="number"
                disabled
                value={totalMarks}
                className="w-full rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 text-xs font-bold text-slate-500 dark:text-slate-400 cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setIsExamModalOpen(false)}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-xs font-bold text-white shadow-lg shadow-purple-600/20 transition-all"
          >
            <Sparkles className="h-4 w-4" />
            <span>{isGenerating ? 'Synthesizing Exam Paper...' : 'Start Timed Exam'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
