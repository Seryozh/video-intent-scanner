'use client';

import VideoCard, { AnalysisProgress } from './VideoCard';
import type { VideoInfo, AnalysisResult } from '@/lib/types';

interface VideoListProps {
  videos: VideoInfo[];
  channelName?: string;
  analyses: Record<string, AnalysisResult>;
  progressMap: Record<string, AnalysisProgress>;
  analysisErrors: Record<string, string>;
  onAnalyze: (videoId: string) => void;
  maxDisplay?: number;
}

export default function VideoList({
  videos,
  channelName,
  analyses,
  progressMap,
  analysisErrors,
  onAnalyze,
  maxDisplay = 30,
}: VideoListProps) {
  const displayed = videos.slice(0, maxDisplay);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-400">
          Top {displayed.length} videos by views
          {videos.length > maxDisplay && (
            <span className="text-slate-500"> (of {videos.length} total)</span>
          )}
        </h3>
      </div>
      <div className="space-y-2">
        {displayed.map((video) => (
          <VideoCard
            key={video.videoId}
            video={video}
            channelName={channelName}
            analysis={analyses[video.videoId] || null}
            progress={progressMap[video.videoId] || null}
            analysisError={analysisErrors[video.videoId] || null}
            onAnalyze={onAnalyze}
          />
        ))}
      </div>
    </div>
  );
}
