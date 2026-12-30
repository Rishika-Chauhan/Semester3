import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Sparkles, 
  Film, 
  ExternalLink, 
  ArrowRight, 
  Flame, 
  Zap, 
  BookOpen, 
  Code2, 
  Filter, 
  RefreshCw,
  Play,
  Layers,
  GraduationCap
} from 'lucide-react';
import { RecommendedVideo, VideoCategoryBadge } from '../../types';
import { fetchRecommendedVideos, getYouTubeSearchUrl } from '../../services/youtube';
import { VideoCard } from './VideoCard';
import { VideoPlayerModal } from './VideoPlayerModal';
import { useStudyMate } from '../../context/StudyMateContext';

interface TopicVideoRecommendationsProps {
  initialTopic?: string;
  subjectName?: string;
  compact?: boolean;
  hideSearch?: boolean;
  maxDisplay?: number;
  onSelectTopic?: (topic: string) => void;
}

export const TopicVideoRecommendations: React.FC<TopicVideoRecommendationsProps> = ({
  initialTopic = 'Deadlocks & Banker\'s Algorithm',
  subjectName,
  compact = false,
  hideSearch = false,
  maxDisplay,
  onSelectTopic
}) => {
  const { 
    subjects, 
    selectedSubjectId, 
    setActiveTab, 
    setGlobalSearch,
    setIsQuizModalOpen,
    setSelectedSubjectId
  } = useStudyMate();

  const [searchTopic, setSearchTopic] = useState(initialTopic);
  const [activeSearch, setActiveSearch] = useState(initialTopic);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [videos, setVideos] = useState<RecommendedVideo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedVideoForPlayback, setSelectedVideoForPlayback] = useState<RecommendedVideo | null>(null);

  // Sync when initialTopic changes from parent
  useEffect(() => {
    if (initialTopic && initialTopic !== searchTopic) {
      setSearchTopic(initialTopic);
      setActiveSearch(initialTopic);
    }
  }, [initialTopic]);

  // Load recommended videos whenever activeSearch or subject changes
  useEffect(() => {
    let isMounted = true;
    const loadVideos = async () => {
      setIsLoading(true);
      try {
        const activeSub = subjects.find(s => s.id === selectedSubjectId);
        const resolvedSubject = subjectName || activeSub?.name || 'Computer Science & Engineering';
        const results = await fetchRecommendedVideos(activeSearch, resolvedSubject);
        if (isMounted) {
          setVideos(results);
        }
      } catch (err) {
        console.error('Error fetching video recommendations:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadVideos();
    return () => { isMounted = false; };
  }, [activeSearch, selectedSubjectId, subjectName]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTopic.trim()) {
      setActiveSearch(searchTopic.trim());
      if (onSelectTopic) onSelectTopic(searchTopic.trim());
    }
  };

  const handleQuickTopic = (topic: string) => {
    setSearchTopic(topic);
    setActiveSearch(topic);
    if (onSelectTopic) onSelectTopic(topic);
  };

  // Quick high-yield topic chips
  const quickTopics = [
    { title: 'Deadlocks & Banker\'s', subId: 'os' },
    { title: 'Binary Trees & Traversals', subId: 'dsa' },
    { title: 'CPU Scheduling (Round Robin)', subId: 'os' },
    { title: 'Semaphores & Mutex', subId: 'os' },
    { title: 'Virtual Memory & Paging', subId: 'os' },
    { title: 'Dijkstra\'s Shortest Path', subId: 'dsa' },
    { title: 'Database Normalization', subId: 'dbms' },
    { title: 'OSI 7 Layers Model', subId: 'cn' },
    { title: 'Kirchhoff\'s Laws (KCL/KVL)', subId: 'electronics' },
    { title: 'Neural Networks & Gradient Descent', subId: 'dsa' }
  ];

  // Category filters
  const categoryFilters: Array<{ id: string; label: string; icon?: React.ReactNode }> = [
    { id: 'all', label: 'All Recommendations' },
    { id: 'Exam Crash Course', label: '🔥 Crash Courses', icon: <Flame className="h-3 w-3" /> },
    { id: 'Deep Dive', label: '🧠 Deep Dives', icon: <BookOpen className="h-3 w-3" /> },
    { id: 'Visual Animation', label: '⚡ Visual 3D', icon: <Zap className="h-3 w-3" /> },
    { id: 'Code Along', label: '💻 Code Along', icon: <Code2 className="h-3 w-3" /> },
    { id: 'Beginner', label: '👶 Beginner', icon: <Sparkles className="h-3 w-3" /> }
  ];

  const filteredVideos = videos.filter(v => {
    if (selectedCategory === 'all') return true;
    return v.category === selectedCategory;
  });

  const displayList = maxDisplay ? filteredVideos.slice(0, maxDisplay) : filteredVideos;

  return (
    <div className="space-y-6 transition-colors duration-200">
      
      {/* Search Header Bar (if not hidden) */}
      {!hideSearch && (
        <div className="glass-panel rounded-3xl p-5 sm:p-7 space-y-5 bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/50 dark:from-slate-900/90 dark:via-slate-900 dark:to-indigo-950/40 border border-slate-200 dark:border-slate-800 shadow-md">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 dark:bg-red-950/80 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-bold shadow-2xs">
                <Film className="h-3.5 w-3.5 text-red-600 dark:text-red-400 fill-current" />
                <span>Curated YouTube Video Lessons</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Search Any Topic for <span className="text-red-600 dark:text-red-400">Top Recommended YouTube Videos</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
                Watch verified university lectures, 3D animated visual breakdowns, and step-by-step problem solving.
              </p>
            </div>

            {/* Direct YouTube Search link */}
            <a
              href={getYouTubeSearchUrl(activeSearch)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold shadow-2xs hover:border-red-400 dark:hover:border-red-500 transition-all self-start sm:self-auto flex-shrink-0"
            >
              <span>Search on YouTube</span>
              <ExternalLink className="h-3.5 w-3.5 text-red-600" />
            </a>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <div className="relative flex items-center rounded-2xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-1.5 shadow-lg shadow-indigo-500/5 dark:shadow-black/40 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/15 transition-all">
              <Search className="ml-3.5 h-5 w-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0" />
              <input
                type="text"
                value={searchTopic}
                onChange={(e) => setSearchTopic(e.target.value)}
                placeholder="Search any concept (e.g., Deadlocks, Banker's Algorithm, Binary Search Trees, KCL)..."
                className="w-full bg-transparent px-3 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none font-semibold"
              />
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-500 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-red-600/20 transition-all flex-shrink-0"
              >
                <span>Find Videos</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>

          {/* Quick Topic Suggestion Chips */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Popular High-Yield Topics:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {quickTopics.map((qt) => {
                const isSelected = activeSearch.toLowerCase() === qt.title.toLowerCase();
                return (
                  <button
                    key={qt.title}
                    type="button"
                    onClick={() => {
                      if (qt.subId) setSelectedSubjectId(qt.subId);
                      handleQuickTopic(qt.title);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-white/80 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400'
                    }`}
                  >
                    {qt.title}
                  </button>
                );
              })}
            </div>
          </div>

        </div>
      )}

      {/* Category Filter Pills & Results Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-red-100 dark:bg-red-950 text-red-600 text-xs font-bold">
            ▶
          </span>
          <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
            Recommended Videos for <span className="text-indigo-600 dark:text-indigo-400">"{activeSearch}"</span>
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-mono font-bold text-slate-500">
            {filteredVideos.length} videos
          </span>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {categoryFilters.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat.icon}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Video Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden space-y-3 p-4 animate-pulse">
              <div className="aspect-video w-full bg-slate-200 dark:bg-slate-800 rounded-xl" />
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
              <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : displayList.length > 0 ? (
        <div className={`grid ${compact ? 'grid-cols-1 sm:grid-cols-2 gap-3' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'}`}>
          {displayList.map((video) => (
            <VideoCard
              key={video.id + video.title}
              video={video}
              onWatch={(v) => setSelectedVideoForPlayback(v)}
              compact={compact}
            />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="text-center py-12 glass-panel rounded-3xl p-8 space-y-4 max-w-md mx-auto">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 text-xl mx-auto">
            🎬
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">No videos in this category</h3>
          <p className="text-xs text-slate-500">
            Try switching category filters or search for another topic.
          </p>
          <button
            onClick={() => setSelectedCategory('all')}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-xs font-bold text-white shadow-sm hover:bg-indigo-500"
          >
            Show All Videos
          </button>
        </div>
      )}

      {/* Bottom Action Footer for Next Steps */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-600 font-bold">
            💡
          </span>
          <span>Ready to test your knowledge on <strong>{activeSearch}</strong>?</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setGlobalSearch(`Explain the topic: "${activeSearch}"`);
              setActiveTab('chat');
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors"
          >
            <span>Ask AI Tutor</span>
            <ArrowRight className="h-3 w-3" />
          </button>

          <button
            onClick={() => {
              setIsQuizModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm transition-all"
          >
            <span>Practice Quiz</span>
            <GraduationCap className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Video Player Modal */}
      <VideoPlayerModal
        video={selectedVideoForPlayback}
        onClose={() => setSelectedVideoForPlayback(null)}
        onAskAI={(topic) => {
          setGlobalSearch(`Explain key concepts from the video on "${topic}"`);
          setActiveTab('chat');
        }}
      />

    </div>
  );
};
