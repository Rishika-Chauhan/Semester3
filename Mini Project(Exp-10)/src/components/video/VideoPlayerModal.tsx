import React, { useState } from 'react';
import { 
  X, 
  ExternalLink, 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  Eye, 
  MessageSquare, 
  BookOpen, 
  Share2, 
  Check, 
  Lightbulb, 
  HelpCircle,
  Play
} from 'lucide-react';
import { RecommendedVideo } from '../../types';
import { useStudyMate } from '../../context/StudyMateContext';

interface VideoPlayerModalProps {
  video: RecommendedVideo | null;
  onClose: () => void;
  onAskAI?: (topic: string) => void;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({ video, onClose, onAskAI }) => {
  const { setActiveTab, setGlobalSearch, setExplainTopicTarget, setIsExplainModalOpen } = useStudyMate();
  const [copied, setCopied] = useState(false);
  const [activeTimestamp, setActiveTimestamp] = useState<number | null>(null);

  if (!video) return null;

  const handleShare = () => {
    navigator.clipboard.writeText(video.youtubeUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAskAIAboutTopic = () => {
    onClose();
    if (onAskAI) {
      onAskAI(video.topicTag);
    } else {
      setGlobalSearch(`Explain the key concepts and exam formulas from the video "${video.title}" on topic "${video.topicTag}"`);
      setActiveTab('chat');
    }
  };

  const handleExplainInModal = () => {
    onClose();
    setExplainTopicTarget(video.topicTag);
    setIsExplainModalOpen(true);
  };

  const embedSrc = activeTimestamp !== null
    ? `${video.embedUrl}?autoplay=1&start=${activeTimestamp}&rel=0`
    : `${video.embedUrl}?autoplay=1&rel=0`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-4xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/80">
          <div className="flex items-center gap-2.5 truncate mr-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-600 text-white font-bold text-xs shadow-md shadow-red-600/30">
              ▶
            </span>
            <div className="truncate">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-mono block">
                {video.topicTag} • {video.category}
              </span>
              <h2 className="text-sm font-black text-slate-900 dark:text-white truncate">
                {video.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold transition-colors"
              title="Copy YouTube link"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Share'}</span>
            </button>

            <a
              href={video.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md shadow-red-600/20 transition-all"
            >
              <span>YouTube</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              onClick={onClose}
              className="h-8 w-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Responsive Video Player Iframe */}
        <div className="relative aspect-video w-full bg-black">
          <iframe
            key={embedSrc}
            src={embedSrc}
            title={video.title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>

        {/* Video Info & Interactive Actions Scrollable Footer */}
        <div className="p-5 overflow-y-auto space-y-4 bg-white dark:bg-slate-900 flex-1">
          
          {/* Top Row: Recommendation USP & Channel Info */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              {video.channelAvatar ? (
                <img 
                  src={video.channelAvatar} 
                  alt={video.channelTitle} 
                  className="h-10 w-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shadow-sm"
                />
              ) : (
                <div className="h-10 w-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 font-bold">
                  🎓
                </div>
              )}

              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white">{video.channelTitle}</span>
                  {video.channelVerified && (
                    <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400 fill-indigo-100 dark:fill-indigo-950" />
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  <span>{video.viewCount}</span>
                  <span>•</span>
                  <span>Duration: {video.duration}</span>
                </div>
              </div>
            </div>

            {/* Recommendation badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-bold">
              <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span>{video.reason}</span>
            </div>
          </div>

          {/* Description */}
          {video.description && (
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
              {video.description}
            </p>
          )}

          {/* Chapters / Key Timestamps (Click to jump) */}
          {video.keyTimestamps && video.keyTimestamps.length > 0 && (
            <div className="space-y-2 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3.5 border border-slate-200/80 dark:border-slate-700/80">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Interactive Chapters & Lesson Timestamps</span>
                </span>
                <span className="text-[10px] font-bold text-slate-400">Click to seek video</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {video.keyTimestamps.map((t, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveTimestamp(t.seconds)}
                    className={`flex items-center gap-2.5 p-2 rounded-xl text-left text-xs font-semibold transition-all ${
                      activeTimestamp === t.seconds
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 text-slate-800 dark:text-slate-200 shadow-2xs'
                    }`}
                  >
                    <span className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[10px] font-bold">
                      {t.time}
                    </span>
                    <span className="truncate flex-1">{t.label}</span>
                    <Play className="h-3 w-3 opacity-60 flex-shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Multi-AI Action Helpers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              onClick={handleAskAIAboutTopic}
              className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 font-bold text-xs shadow-sm transition-all"
            >
              <MessageSquare className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Ask GenAmigo AI About This Topic</span>
            </button>

            <button
              onClick={handleExplainInModal}
              className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-pink-50 dark:bg-pink-950/80 border border-pink-200 dark:border-pink-800 hover:bg-pink-100 dark:hover:bg-pink-900 text-pink-700 dark:text-pink-300 font-bold text-xs shadow-sm transition-all"
            >
              <Lightbulb className="h-4 w-4 text-pink-600 dark:text-pink-400" />
              <span>Explain Topic with 6 Persona Lenses</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
