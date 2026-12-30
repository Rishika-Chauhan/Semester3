import React, { useState } from 'react';
import { 
  Sparkles, 
  Upload, 
  Search, 
  ArrowRight, 
  BrainCircuit, 
  Layers, 
  GraduationCap, 
  AlertTriangle, 
  TrendingUp, 
  BookOpen, 
  Flame, 
  Clock, 
  Lightbulb, 
  Zap, 
  Play, 
  Star, 
  Film, 
  Trophy, 
  Gem, 
  CheckCircle2,
  ChevronRight,
  Target,
  BarChart3,
  Bot,
  Trash2
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { getLevelInfo } from '../../services/rewards';

export const HomeDashboard: React.FC = () => {
  const { 
    currentUser,
    subjects, 
    deleteSubject,
    stats, 
    claimQuestReward,
    setIsUploadModalOpen, 
    setIsQuizModalOpen, 
    setIsExamModalOpen, 
    setIsExplainModalOpen, 
    setExplainTopicTarget, 
    setActiveTab, 
    setSelectedSubjectId, 
    setGlobalSearch, 
    openVideoLesson,
    flashcards,
    triggerConfetti 
  } = useStudyMate();

  const [askQuery, setAskQuery] = useState('');
  const [activePersonaHover, setActivePersonaHover] = useState('tech');
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const levelInfo = getLevelInfo(stats.xp || 0);
  const dueCardsCount = flashcards.filter(c => {
    if (!c.nextReviewDate) return true;
    return new Date(c.nextReviewDate) <= new Date();
  }).length;

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (askQuery.trim()) {
      setGlobalSearch(askQuery);
      setActiveTab('chat');
    }
  };

  const handleSearchVideos = () => {
    if (askQuery.trim()) {
      openVideoLesson(askQuery);
    } else {
      setActiveTab('videos');
    }
  };

  // 7-day study activity visual data (mins per day)
  const weeklyActivity = [
    { day: 'Mon', mins: 45, xp: 180 },
    { day: 'Tue', mins: 60, xp: 240 },
    { day: 'Wed', mins: 35, xp: 140 },
    { day: 'Thu', mins: 80, xp: 320, active: true }, // Today
    { day: 'Fri', mins: 0, xp: 0 },
    { day: 'Sat', mins: 0, xp: 0 },
    { day: 'Sun', mins: 0, xp: 0 }
  ];

  const maxMins = Math.max(...weeklyActivity.map(w => w.mins), 90);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 transition-colors duration-200 animate-fade-in">
      
      {/* 1. Interactive Mission & Mastery Command Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/30 p-6 sm:p-8 text-white shadow-xl">
        {/* Ambient atmospheric glows */}
        <div className="absolute top-0 right-1/4 w-72 h-72 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: User & Mission Info */}
          <div className="space-y-3 max-w-xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Level {levelInfo.level} • {levelInfo.title}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-500/20 border border-orange-400/30 text-orange-300 text-xs font-bold">
                <Flame className="w-3.5 h-3.5 fill-current animate-pulse" />
                <span>{stats.streakDays || 1} Day Streak</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 text-xs font-bold">
                <Gem className="w-3.5 h-3.5 text-cyan-400" />
                <span>{stats.gems || 0} Gems</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              Ready for your study sprint, <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-200 to-cyan-300">{currentUser?.name?.split(' ')[0] || 'Scholar'}</span>?
            </h1>
            
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Target for today: Review due flashcards and tackle your diagnostic priority in <strong className="text-amber-300">Operating Systems</strong>.
            </p>

            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={() => {
                  setSelectedSubjectId('os');
                  setIsQuizModalOpen(true);
                }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-indigo-500/30 transition-all hover:scale-102 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Recommended Sprint</span>
              </button>
              
              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>+ Upload Notes</span>
              </button>
            </div>
          </div>

          {/* Right: Visual Interactive Dials (XP Ring & Weekly Sparkline) */}
          <div className="flex items-center gap-4 sm:gap-6 bg-slate-800/50 border border-indigo-500/20 rounded-2xl p-4 backdrop-blur-sm">
            {/* Circular XP Progress Dial */}
            <div 
              onClick={() => setActiveTab('rewards')}
              className="flex flex-col items-center cursor-pointer group"
              title="Click to view Rewards & XP Level progression"
            >
              <div className="relative w-20 h-20 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                  {/* Background Track */}
                  <path
                    className="text-slate-700"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  {/* Glowing Progress Arc */}
                  <path
                    className="text-amber-400 transition-all duration-1000 ease-out"
                    strokeDasharray={`${levelInfo.progressPercentage}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="text-xs font-black text-amber-300 leading-none">
                    {levelInfo.progressPercentage}%
                  </span>
                  <span className="text-[9px] uppercase font-bold text-slate-400 mt-0.5">
                    Level {levelInfo.level}
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-bold text-slate-300 mt-1.5 group-hover:text-amber-300 transition-colors">
                {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp} XP
              </span>
            </div>

            <div className="w-[1px] h-16 bg-slate-700/80" />

            {/* Weekly Study Activity Mini Bars */}
            <div className="flex flex-col justify-between h-20">
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold mb-1">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-cyan-400" /> This Week
                </span>
                <span className="text-white font-bold font-mono">220m</span>
              </div>
              
              {/* 7 Bars */}
              <div className="flex items-end gap-1.5 h-12">
                {weeklyActivity.map((item, i) => {
                  const heightPct = Math.max(12, Math.round((item.mins / maxMins) * 100));
                  return (
                    <div 
                      key={item.day}
                      onMouseEnter={() => setHoveredDay(i)}
                      onMouseLeave={() => setHoveredDay(null)}
                      className="relative flex flex-col items-center gap-1 group cursor-pointer"
                    >
                      {/* Tooltip on hover */}
                      {hoveredDay === i && (
                        <div className="absolute -top-7 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[9px] font-bold text-white shadow whitespace-nowrap z-20">
                          {item.day}: {item.mins}m ({item.xp} XP)
                        </div>
                      )}
                      
                      <div 
                        className={`w-3.5 rounded-t-md transition-all duration-300 ${
                          item.active 
                            ? 'bg-gradient-to-t from-indigo-500 to-cyan-400 shadow-sm shadow-cyan-500/50' 
                            : item.mins > 0 
                            ? 'bg-indigo-600/70 hover:bg-indigo-500' 
                            : 'bg-slate-700/50'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                      <span className={`text-[9px] font-mono ${item.active ? 'text-cyan-300 font-bold' : 'text-slate-400'}`}>
                        {item.day[0]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Interactive AI Search & Instant Prompter */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-sm space-y-3">
        <form onSubmit={handleAskSubmit}>
          <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 p-1.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
            <div className="flex items-center flex-1">
              <Bot className="ml-3 h-4 w-4 text-indigo-500 flex-shrink-0" />
              <input
                type="text"
                value={askQuery}
                onChange={(e) => setAskQuery(e.target.value)}
                placeholder="Ask any concept or search video lectures (e.g. 'Deadlocks', 'AVL Tree Rotations')..."
                className="w-full bg-transparent px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                type="button"
                onClick={handleSearchVideos}
                className="flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-500 px-3 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <Film className="h-3.5 w-3.5 fill-current" />
                <span>Videos</span>
              </button>

              <button
                type="submit"
                className="flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <span>Ask AI</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </form>

        {/* Interactive Topic Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400 font-medium">Quick Prompts:</span>
          {[
            { label: '⚙️ Deadlock Invariants', topic: 'Deadlocks & Banker\'s Algorithm' },
            { label: '🌲 Binary Search Trees', topic: 'Binary Trees & Traversals' },
            { label: '⚡ Kirchhoff\'s Laws', topic: 'Kirchhoff\'s Current Law' },
            { label: '🧭 Dijkstra Algorithm', topic: 'Dijkstra Shortest Path' }
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => {
                setAskQuery(item.topic);
                openVideoLesson(item.topic);
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 text-[11px] font-semibold transition-all hover:scale-102 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Four Visual Interactive Launchpad Cards */}
      <div className="space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-500" />
          <span>Interactive Study Launchpad</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Smart Quiz Arena */}
          <div
            onClick={() => setIsQuizModalOpen(true)}
            className="group relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-300/80 dark:border-emerald-800/60 hover:border-emerald-400 hover:shadow-lg hover:shadow-emerald-500/10 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xl shadow-xs group-hover:scale-110 transition-transform">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  Smart Quiz Arena
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  5 diagnostic MCQs generated from your notes with instant hint reveals.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-emerald-100 dark:border-emerald-900/40 flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-3">
              <span>Launch Quiz</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 2: SM-2 Spaced Recall Flashcards */}
          <div
            onClick={() => setActiveTab('flashcards')}
            className="group relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-300/80 dark:border-amber-800/60 hover:border-amber-400 hover:shadow-lg hover:shadow-amber-500/10 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="w-11 h-11 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center text-xl shadow-xs group-hover:scale-110 transition-transform">
                  <Layers className="w-6 h-6" />
                </div>
                {dueCardsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase shadow-xs animate-pulse">
                    {dueCardsCount} Due
                  </span>
                )}
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  Flashcard Recall
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Leitner SM-2 active recall system with automated spaced intervals.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-amber-100 dark:border-amber-900/40 flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400 mt-3">
              <span>Review Deck</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 3: University Exam Simulator */}
          <div
            onClick={() => setIsExamModalOpen(true)}
            className="group relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br from-purple-500/10 via-purple-500/5 to-transparent border border-purple-300/80 dark:border-purple-800/60 hover:border-purple-400 hover:shadow-lg hover:shadow-purple-500/10 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="w-11 h-11 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center text-xl shadow-xs group-hover:scale-110 transition-transform">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 text-[10px] font-black border border-purple-300 dark:border-purple-800">
                  60 MARKS
                </span>
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                  Mock Exam Mode
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Timed Sections A, B & C with automated professor rubric AI grading.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-purple-100 dark:border-purple-900/40 flex items-center justify-between text-xs font-bold text-purple-600 dark:text-purple-400 mt-3">
              <span>Start Simulator</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 4: Multi-Persona Explainer */}
          <div
            onClick={() => {
              setExplainTopicTarget('Deadlocks & Banker\'s Algorithm');
              setIsExplainModalOpen(true);
            }}
            className="group relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br from-pink-500/10 via-pink-500/5 to-transparent border border-pink-300/80 dark:border-pink-800/60 hover:border-pink-400 hover:shadow-lg hover:shadow-pink-500/10 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-pink-100 dark:bg-pink-950 text-pink-600 dark:text-pink-400 flex items-center justify-center text-xl shadow-xs group-hover:scale-110 transition-transform">
                <Lightbulb className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base group-hover:text-pink-600 dark:group-hover:text-pink-400 transition-colors">
                  Explain It Better
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Understand any concept through 6 distinct pedagogical lenses (5yo, FAANG, etc.).
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-pink-100 dark:border-pink-900/40 flex items-center justify-between text-xs font-bold text-pink-600 dark:text-pink-400 mt-3">
              <span>Explore 6 Lenses</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

        </div>
      </div>

      {/* 4. Two-Column Visual Grid (Coursework Radial Cards & Daily Quests) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
        
        {/* Left 7 Columns: Active Coursework Cards with Circular Gauges */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Active Coursework Mastery</span>
              </h2>
            </div>
            <button
              onClick={() => setActiveTab('documents')}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              All Materials ({subjects.length})
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {subjects.map((sub) => (
              <div
                key={sub.id}
                onClick={() => {
                  setSelectedSubjectId(sub.id);
                  setActiveTab('documents');
                }}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 shadow-2xs hover:shadow-xs transition-all cursor-pointer group flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-2xl flex-shrink-0 group-hover:scale-105 transition-transform">
                    {sub.icon}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold font-mono text-slate-400 uppercase">
                      {sub.code}
                    </span>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {sub.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {sub.masteredTopics}/{sub.totalTopics} Topics Mastered
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {/* Circular Percentage Mini Radial */}
                  <div className="flex flex-col items-center">
                    <div className="relative w-11 h-11 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                        <path
                          className="text-slate-100 dark:text-slate-800"
                          strokeWidth="3.5"
                          stroke="currentColor"
                          fill="none"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        />
                        <path
                          className="text-indigo-600 dark:text-indigo-400"
                          strokeDasharray={`${sub.progress}, 100`}
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          stroke="currentColor"
                          fill="none"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        />
                      </svg>
                      <span className="absolute text-[10px] font-bold font-mono text-slate-800 dark:text-slate-200">
                        {sub.progress}%
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`Are you sure you want to delete the subject "${sub.name}"? This will also remove all its notes, flashcards, and quizzes.`)) {
                        deleteSubject(sub.id);
                      }
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer"
                    title={`Delete subject "${sub.name}"`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Curated YouTube Video Highlight Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-red-500/10 via-slate-900/10 to-transparent border border-red-200/80 dark:border-red-900/50 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm shadow-red-600/30">
                <Film className="w-5 h-5 fill-current" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  Operating Systems: Deadlocks & Banker's Algorithm
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Neso Academy • 1.4M views • 14:28 min Visual Explanation
                </p>
              </div>
            </div>

            <button
              onClick={() => openVideoLesson('Deadlocks & Banker\'s Algorithm')}
              className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-sm transition-all hover:scale-102 flex-shrink-0 cursor-pointer flex items-center gap-1"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Watch</span>
            </button>
          </div>
        </div>

        {/* Right 5 Columns: Interactive Daily Quests Widget */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-amber-500" />
                  <span>Today's Daily Quests</span>
                </h3>
                <p className="text-[11px] text-slate-400">Earn XP and Study Gems 💎</p>
              </div>
              <button
                onClick={() => setActiveTab('rewards')}
                className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Rewards Hub →
              </button>
            </div>

            <div className="space-y-2.5">
              {(stats.dailyQuests || []).map((quest) => (
                <div
                  key={quest.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                    quest.completed && !quest.claimed
                      ? 'bg-amber-50/60 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/80 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xl flex-shrink-0">{quest.icon}</span>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {quest.title}
                      </h4>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400">
                        <span>{quest.current}/{quest.target}</span>
                        <span>•</span>
                        <span className="text-indigo-600 dark:text-indigo-400 font-bold">+{quest.xpReward} XP</span>
                        <span className="text-cyan-600 dark:text-cyan-400 font-bold">+{quest.gemReward} 💎</span>
                      </div>
                    </div>
                  </div>

                  {quest.claimed ? (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 px-2 py-1 bg-emerald-50 dark:bg-emerald-950/60 rounded-md flex-shrink-0">
                      Claimed ✓
                    </span>
                  ) : quest.completed ? (
                    <button
                      onClick={() => {
                        claimQuestReward(quest.id);
                        triggerConfetti();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 text-xs font-black shadow-sm hover:scale-105 transition-all cursor-pointer flex-shrink-0"
                    >
                      Claim!
                    </button>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400 px-2 py-1 bg-slate-100 dark:bg-slate-700 rounded-md flex-shrink-0">
                      In Progress
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
