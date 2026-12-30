import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Lightbulb, 
  BookOpen, 
  Briefcase, 
  GraduationCap, 
  Zap, 
  BookMarked, 
  X, 
  ArrowRight, 
  Copy, 
  Check, 
  Code,
  Film
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { ExplainPersona } from '../../types';
import { explainConcept } from '../../services/gemini';
import { TopicVideoRecommendations } from '../video/TopicVideoRecommendations';

export const ExplainItBetterModal: React.FC = () => {
  const { 
    isExplainModalOpen, 
    setIsExplainModalOpen, 
    explainTopicTarget, 
    setExplainTopicTarget,
    subjects,
    selectedSubjectId 
  } = useStudyMate();

  const [topic, setTopic] = useState(explainTopicTarget || 'Deadlocks & Banker\'s Algorithm');
  const [selectedPersona, setSelectedPersona] = useState<ExplainPersona>('beginner');
  const [isGenerating, setIsGenerating] = useState(false);
  const [explanationResult, setExplanationResult] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (explainTopicTarget) {
      setTopic(explainTopicTarget);
    }
  }, [explainTopicTarget]);

  if (!isExplainModalOpen) return null;

  const personas: Array<{ id: ExplainPersona; label: string; icon: string; tag: string; desc: string }> = [
    { id: 'beginner', label: 'Like I\'m 5 / Beginner', icon: '👶', tag: 'Everyday Analogies', desc: 'No complex jargon. Uses toys, crayons, traffic, and pizza analogies.' },
    { id: 'college', label: 'College Student', icon: '🎓', tag: 'Academic Rigor', desc: 'Formal definitions, math formulations, proofs, and course syllabus context.' },
    { id: 'interview', label: 'Tech Interview', icon: '💼', tag: 'FAANG Ready', desc: 'Time & space complexity, trade-offs, edge cases, scalability, and code skeletons.' },
    { id: 'teacher', label: 'Professor / Teacher', icon: '🧑‍🏫', tag: 'Scaffolded Step-by-Step', desc: 'Pedagogical flow, guided questions, intuition building, and checkpoint exercises.' },
    { id: 'speedrun', label: '30-Sec Speed Run', icon: '⚡', tag: 'Rapid TL;DR', desc: 'High-impact bullet points, 핵심 definitions, and quick mental hooks.' },
    { id: 'deepdive', label: 'Deep Dive Master', icon: '📖', tag: 'Under the Hood', desc: 'Hardware architecture, assembly/registers, compiler optimizations, and kernel internals.' }
  ];

  const handleExplain = async () => {
    if (!topic.trim() || isGenerating) return;
    setIsGenerating(true);
    try {
      const activeSub = subjects.find(s => s.id === selectedSubjectId) || subjects[0];
      const result = await explainConcept(topic, selectedPersona, activeSub?.name || 'Computer Science');
      setExplanationResult(result);
    } catch (err) {
      console.error('Explanation error:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!explanationResult) return;
    navigator.clipboard.writeText(explanationResult.explanation);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto transition-colors duration-200">
      <div className="relative w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 shadow-2xl my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-100 dark:bg-pink-950/80 text-pink-800 dark:text-pink-300 text-lg border border-pink-300 dark:border-pink-800">
              💡
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">"Explain It Better" Multi-Persona Engine</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Transform complex concepts into intuitive mental models</p>
            </div>
          </div>

          <button
            onClick={() => {
              setIsExplainModalOpen(false);
              setExplanationResult(null);
            }}
            className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-bold"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Topic Input */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
            Concept or Topic to Explain:
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Deadlocks, Banker's Algorithm, AVL Tree Rotations, Big-O"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-pink-500"
            />
            <button
              onClick={handleExplain}
              disabled={!topic.trim() || isGenerating}
              className="flex items-center gap-1.5 px-5 py-3 rounded-xl bg-pink-600 hover:bg-pink-500 disabled:opacity-50 text-xs font-bold text-white shadow-md shadow-pink-600/20 transition-all flex-shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              <span>{isGenerating ? 'Explaining...' : 'Explain'}</span>
            </button>
          </div>
        </div>

        {/* Persona Selector Grid */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
            Choose Pedagogical Lens:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {personas.map((p) => {
              const isSelected = selectedPersona === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedPersona(p.id)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? 'border-pink-500 bg-pink-50 dark:bg-pink-950/80 text-pink-950 dark:text-pink-200 shadow-sm ring-2 ring-pink-500/20'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-base">{p.icon}</span>
                    <span className="text-xs font-black truncate">{p.label}</span>
                  </div>
                  <span className="text-[10px] text-pink-700 dark:text-pink-400 font-bold block">{p.tag}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Generated Output Display */}
        {explanationResult && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-900 dark:text-white">
                  {explanationResult.title}
                </span>
                <span className="rounded-full bg-pink-100 dark:bg-pink-950 text-pink-800 dark:text-pink-300 text-[10px] font-bold px-2 py-0.5 border border-pink-300 dark:border-pink-800">
                  {selectedPersona} mode
                </span>
              </div>

              <button
                onClick={handleCopy}
                className="flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* Main explanation */}
            <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap font-sans font-medium">
              {explanationResult.explanation}
            </div>

            {/* Analogy card */}
            {explanationResult.analogy && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold uppercase tracking-wider text-[10px] text-amber-800 dark:text-amber-300 block mb-0.5">
                    Real-World Mental Model
                  </span>
                  <span className="font-medium">{explanationResult.analogy}</span>
                </div>
              </div>
            )}

            {/* Key takeaway */}
            {explanationResult.keyTakeaway && (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-amber-800/80 p-3 text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                <span className="font-black text-emerald-700 dark:text-emerald-400">💡 Takeaway:</span>
                <span className="font-medium">{explanationResult.keyTakeaway}</span>
              </div>
            )}

            {/* Recommended YouTube Videos for this Explained Concept */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 dark:text-white">
                  <Film className="h-4 w-4 text-red-600 fill-current" />
                  <span>Recommended YouTube Videos on "{topic}"</span>
                </div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  Verified Academic Creators
                </span>
              </div>

              <TopicVideoRecommendations 
                initialTopic={topic} 
                subjectName={subjects.find(s => s.id === selectedSubjectId)?.name}
                hideSearch={true} 
                compact={true} 
                maxDisplay={2} 
              />
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
