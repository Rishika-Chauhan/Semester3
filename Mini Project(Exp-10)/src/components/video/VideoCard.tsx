import React from 'react';
import { 
  Play, 
  ExternalLink, 
  Clock, 
  Eye, 
  Sparkles, 
  CheckCircle2, 
  Flame, 
  Zap, 
  BookOpen, 
  Code2, 
  Film
} from 'lucide-react';
import { RecommendedVideo, VideoCategoryBadge } from '../../types';

interface VideoCardProps {
  video: RecommendedVideo;
  onWatch: (video: RecommendedVideo) => void;
  compact?: boolean;
}

export const VideoCard: React.FC<VideoCardProps> = ({ video, onWatch, compact = false }) => {
  const getCategoryBadge = (category: VideoCategoryBadge) => {
    switch (category) {
      case 'Exam Crash Course':
        return {
          bg: 'bg-rose-50 dark:bg-rose-950/80 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300',
          icon: <Flame className="h-3 w-3 text-rose-500 fill-rose-500" />,
          label: 'Crash Course'
        };
      case 'Deep Dive':
        return {
          bg: 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300',
          icon: <BookOpen className="h-3 w-3 text-indigo-500" />,
          label: 'Deep Dive'
        };
      case 'Visual Animation':
        return {
          bg: 'bg-amber-50 dark:bg-amber-950/80 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300',
          icon: <Zap className="h-3 w-3 text-amber-500 fill-amber-500" />,
          label: 'Visual 3D'
        };
      case 'Code Along':
        return {
          bg: 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300',
          icon: <Code2 className="h-3 w-3 text-emerald-500" />,
          label: 'Code Along'
        };
      default:
        return {
          bg: 'bg-purple-50 dark:bg-purple-950/80 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300',
          icon: <Sparkles className="h-3 w-3 text-purple-500" />,
          label: 'Beginner'
        };
    }
  };

  const badge = getCategoryBadge(video.category);

  if (compact) {
    return (
      <div 
        onClick={() => onWatch(video)}
        className="group flex items-start gap-3 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-md transition-all cursor-pointer"
      >
        {/* Thumbnail */}
        <div className="relative w-28 h-18 rounded-lg overflow-hidden flex-shrink-0 bg-slate-900">
          <img 
            src={video.thumbnailUrl} 
            alt={video.title} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors flex items-center justify-center">
            <div className="h-7 w-7 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
              <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
            </div>
          </div>
          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-[9px] font-mono font-bold text-white">
            {video.duration}
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded border text-[9px] font-bold ${badge.bg}`}>
              {badge.icon}
              <span>{badge.label}</span>
            </span>
            <span className="text-[10px] text-slate-400 font-medium">{video.viewCount}</span>
          </div>

          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2 leading-snug">
            {video.title}
          </h4>

          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium truncate flex items-center gap-1">
            <span>{video.channelTitle}</span>
            {video.channelVerified && <CheckCircle2 className="h-2.5 w-2.5 text-indigo-500 inline fill-indigo-100 dark:fill-indigo-950" />}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-xl hover:-translate-y-0.5 transition-all group">
      
      {/* Top Media Thumbnail Container */}
      <div className="relative aspect-video w-full bg-slate-950 overflow-hidden cursor-pointer" onClick={() => onWatch(video)}>
        <img 
          src={video.thumbnailUrl} 
          alt={video.title} 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-80 group-hover:opacity-90 transition-opacity" />

        {/* Centered Play Button Overlay */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-600/95 text-white shadow-xl shadow-red-600/40 group-hover:scale-115 group-hover:bg-red-500 transition-all duration-300">
            <Play className="h-5 w-5 fill-current ml-0.5" />
          </div>
        </div>

        {/* Category Pill on top-left */}
        <div className="absolute top-2.5 left-2.5 z-10">
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10px] font-bold backdrop-blur-md shadow-sm ${badge.bg}`}>
            {badge.icon}
            <span>{badge.label}</span>
          </span>
        </div>

        {/* Duration badge on bottom-right */}
        <div className="absolute bottom-2.5 right-2.5 z-10 flex items-center gap-1.5">
          <span className="px-2 py-0.5 rounded-md bg-black/85 backdrop-blur-sm border border-white/10 text-[11px] font-mono font-bold text-white shadow-sm flex items-center gap-1">
            <Clock className="h-3 w-3 text-slate-300" />
            <span>{video.duration}</span>
          </span>
        </div>

        {/* View Count on bottom-left */}
        <div className="absolute bottom-2.5 left-2.5 z-10">
          <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm text-[10px] font-semibold text-slate-200 flex items-center gap-1">
            <Eye className="h-3 w-3 text-slate-400" />
            <span>{video.viewCount}</span>
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3.5">
        
        <div className="space-y-2">
          {/* Recommendation USP Reason Banner */}
          <div className="rounded-lg bg-amber-50/90 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/80 px-2.5 py-1 text-[11px] font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5 shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
            <span className="truncate">{video.reason}</span>
          </div>

          {/* Video Title */}
          <h3 
            onClick={() => onWatch(video)}
            className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2 leading-snug cursor-pointer"
            title={video.title}
          >
            {video.title}
          </h3>

          {/* Channel Name & Verification */}
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-0.5">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 truncate">
              {video.channelAvatar ? (
                <img 
                  src={video.channelAvatar} 
                  alt={video.channelTitle} 
                  className="h-5 w-5 rounded-full object-cover border border-slate-200 dark:border-slate-700" 
                />
              ) : (
                <Film className="h-4 w-4 text-indigo-500" />
              )}
              <span className="truncate">{video.channelTitle}</span>
              {video.channelVerified && (
                <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 fill-indigo-100 dark:fill-indigo-950 flex-shrink-0" />
              )}
            </div>

            {video.publishedAt && (
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium whitespace-nowrap">
                {video.publishedAt}
              </span>
            )}
          </div>
        </div>

        {/* Timestamps Mini Teaser */}
        {video.keyTimestamps && video.keyTimestamps.length > 0 && (
          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[10px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2">
            <span className="font-bold text-slate-400 uppercase text-[9px] flex-shrink-0">Chapters:</span>
            {video.keyTimestamps.slice(0, 2).map((t, idx) => (
              <span 
                key={idx} 
                className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] text-slate-600 dark:text-slate-300 truncate max-w-[120px]"
                title={`${t.time} - ${t.label}`}
              >
                {t.time} {t.label}
              </span>
            ))}
            {video.keyTimestamps.length > 2 && (
              <span className="text-[9px] font-bold text-indigo-500 flex-shrink-0">
                +{video.keyTimestamps.length - 2} more
              </span>
            )}
          </div>
        )}

        {/* Actions Strip */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onWatch(video)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/20 hover:scale-[1.02] transition-all"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Watch Video</span>
          </button>

          <a
            href={video.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-center p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 transition-colors shadow-2xs"
            title="Open directly on YouTube in new tab"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>

      </div>

    </div>
  );
};
