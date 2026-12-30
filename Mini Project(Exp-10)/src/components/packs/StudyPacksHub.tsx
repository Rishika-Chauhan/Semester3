import React, { useState } from 'react';
import { 
  Package, 
  Sparkles, 
  BookOpen, 
  Layers, 
  BrainCircuit, 
  GraduationCap, 
  Star, 
  Users, 
  Clock, 
  ArrowRight, 
  CheckCircle2, 
  AlertTriangle, 
  Flame, 
  FileText,
  Search,
  Zap,
  Bot
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { StudyPack } from '../../types';

export const StudyPacksHub: React.FC = () => {
  const { 
    studyPacks,
    setSelectedSubjectId, 
    setSelectedDocId,
    setActiveTab, 
    setIsExamModalOpen, 
    setIsQuizModalOpen,
    setIsFlashcardModalOpen,
    setFlashcardModalSubjectId,
    setFlashcardModalPackTitle,
    triggerConfetti 
  } = useStudyMate();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filteredPacks = studyPacks.filter(pack => {
    const matchesSearch = pack.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          pack.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          pack.keyTopics.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    
    let matchesCategory = true;
    if (selectedCategory === 'custom') {
      matchesCategory = !!pack.isCustom;
    } else if (selectedCategory === 'curated') {
      matchesCategory = !pack.isCustom;
    } else if (selectedCategory !== 'all') {
      matchesCategory = pack.subjectId === selectedCategory;
    }

    return matchesSearch && matchesCategory;
  });

  const handleActivatePack = (pack: StudyPack, targetTab: 'dashboard' | 'chat' | 'exam' | 'documents') => {
    setSelectedSubjectId(pack.subjectId);
    if (pack.docId) {
      setSelectedDocId(pack.docId);
    }
    setActiveTab(targetTab);
    triggerConfetti();
  };

  const handleOpenPackFlashcards = (pack: StudyPack) => {
    setFlashcardModalSubjectId(pack.subjectId);
    setFlashcardModalPackTitle(pack.title);
    setIsFlashcardModalOpen(true);
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900 p-6 sm:p-8 text-white shadow-xl border border-indigo-500/20">
        <div className="absolute -right-10 -bottom-10 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
        <div className="absolute top-0 right-1/4 h-48 w-48 rounded-full bg-purple-500/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/20 px-3 py-1 text-xs font-bold text-indigo-300 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            <span>Academic Bundles • {studyPacks.length} Packs ({studyPacks.filter(p => p.isCustom).length} from your uploaded notes)</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
            High-Yield <span className="bg-gradient-to-r from-indigo-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">University Study Packs</span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed">
            All-in-one verified modules containing lecture notes, gap-analyzed syllabi, SM-2 flashcard decks, formula cheat sheets, and full university mock exams. Automatically generated and updated whenever you upload notes!
          </p>

          {/* Quick Search & Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by topic (e.g., Deadlocks, BST, Normalization, SQL)..."
                className="w-full rounded-xl bg-slate-950/80 border border-slate-700 pl-9 pr-4 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-indigo-400 font-medium"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-slate-950/60 p-1 rounded-xl border border-slate-700 overflow-x-auto text-xs font-bold">
              {[
                { id: 'all', label: 'All Packs' },
                { id: 'custom', label: `✨ My Notes (${studyPacks.filter(p => p.isCustom).length})` },
                { id: 'curated', label: '🏆 Curated' },
                { id: 'os', label: 'OS' },
                { id: 'dsa', label: 'DSA' },
                { id: 'dbms', label: 'DBMS' }
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap text-[11px] transition-colors ${
                    selectedCategory === cat.id
                      ? 'bg-indigo-600 text-white shadow-sm font-black'
                      : 'text-slate-400 hover:text-white font-bold'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Study Packs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {filteredPacks.map((pack) => (
          <div
            key={pack.id}
            className={`flex flex-col justify-between rounded-3xl border bg-white dark:bg-slate-900 p-6 shadow-lg hover:shadow-xl transition-all group ${
              pack.isCustom 
                ? 'border-indigo-300 dark:border-indigo-700/80 ring-1 ring-indigo-500/20' 
                : 'border-slate-200 dark:border-slate-800 hover:border-indigo-500/50'
            }`}
          >
            <div className="space-y-5">
              
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr ${pack.color} text-white shadow-md text-2xl`}>
                    {pack.icon}
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block font-mono">
                      {pack.code}
                    </span>
                    <h3 className="text-base font-black text-slate-900 dark:text-white leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {pack.title}
                    </h3>
                  </div>
                </div>
              </div>

              {/* Rating & Social Proof Badge */}
              <div className="flex items-center gap-2.5 text-xs font-bold flex-wrap">
                {pack.isCustom ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] font-black">
                    <Sparkles className="h-3 w-3 text-indigo-500" />
                    <span>Live Note Grounded</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/80 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-[11px]">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    <span>{pack.rating}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 text-[11px] font-semibold">
                  <Clock className="h-3 w-3" />
                  <span>~{pack.estimatedHours}h est.</span>
                </span>
              </div>

              {/* Description */}
              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
                {pack.description}
              </p>

              {/* Key Topics Checklist */}
              <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Core Syllabus Invariants ({pack.keyTopics.length} Units)</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {pack.keyTopics.map((topic, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              {/* Syllabus Gap Alert Box */}
              {pack.missingTopics && pack.missingTopics.length > 0 && (
                <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 p-3 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                    <span>Missing Topics Identified by GenAmigo AI:</span>
                  </span>
                  <p className="text-[11px] text-amber-900 dark:text-amber-200 font-medium leading-snug">
                    • {pack.missingTopics.join(' • ')}
                  </p>
                </div>
              )}

              {/* Asset Counter Badges */}
              <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-center text-[11px] font-bold text-slate-700 dark:text-slate-300">
                <div>
                  <span className="block text-indigo-600 dark:text-indigo-400 font-extrabold">{pack.docCount}</span>
                  <span className="text-[10px] text-slate-400">PDFs/Notes</span>
                </div>
                <div className="border-x border-slate-200 dark:border-slate-700">
                  <span className="block text-purple-600 dark:text-purple-400 font-extrabold">{pack.flashcardCount}</span>
                  <span className="text-[10px] text-slate-400">Flashcards</span>
                </div>
                <div>
                  <span className="block text-emerald-600 dark:text-emerald-400 font-extrabold">{pack.quizCount}</span>
                  <span className="text-[10px] text-slate-400">Quiz Qs</span>
                </div>
              </div>

            </div>

            {/* CTA Buttons */}
            <div className="space-y-2 pt-5 border-t border-slate-100 dark:border-slate-800 mt-4">
              <button
                type="button"
                onClick={() => handleActivatePack(pack, pack.docId ? 'documents' : 'dashboard')}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs shadow-md shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 group/btn cursor-pointer"
              >
                <span>{pack.docId ? 'Open Note & Study Workspace' : 'Study This Pack'}</span>
                <ArrowRight className="h-4 w-4 group-hover/btn:translate-x-0.5 transition-transform" />
              </button>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleActivatePack(pack, 'chat')}
                  className="py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-300 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Bot className="h-3 w-3 text-indigo-500" />
                  <span>AI Chat</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenPackFlashcards(pack)}
                  className="py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-300 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Layers className="h-3 w-3 text-purple-500" />
                  <span>Cards</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedSubjectId(pack.subjectId);
                    if (pack.docId) setSelectedDocId(pack.docId);
                    setIsQuizModalOpen(true);
                  }}
                  className="py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-300 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                >
                  <GraduationCap className="h-3 w-3 text-emerald-500" />
                  <span>Quiz</span>
                </button>
              </div>
            </div>

          </div>
        ))}
      </div>

    </div>
  );
};
