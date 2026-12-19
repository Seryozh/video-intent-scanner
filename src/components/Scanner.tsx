'use client';

import { useState, useCallback } from 'react';
import ChannelInput from '@/components/ChannelInput';
import ChannelCard from '@/components/ChannelCard';
import VideoList from '@/components/VideoList';
import VideoCard, { AnalysisProgress } from '@/components/VideoCard';
import StatusBar from '@/components/StatusBar';
import EmptyState from '@/components/EmptyState';
import { SkeletonChannelCard, SkeletonVideoList } from '@/components/SkeletonCard';
import { parseYouTubeInput, isVideoInput } from '@/lib/url-parser';
import type { VideoInfo, AnalysisResult, ChannelInfo } from '@/lib/types';

export default function Scanner({ logout }: { logout: () => Promise<void> }) {
  const [channel, setChannel] = useState<ChannelInfo | null>(null);
  const [videos, setVideos] = useState<VideoInfo[]>([]);
  const [singleVideo, setSingleVideo] = useState<VideoInfo | null>(null);
  const [mode, setMode] = useState<'idle' | 'channel' | 'video'>('idle');

  const [isLoadingChannel, setIsLoadingChannel] = useState(false);
  const [isLoadingVideos, setIsLoadingVideos] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [analyses, setAnalyses] = useState<Record<string, AnalysisResult>>({});
  const [progressMap, setProgressMap] = useState<Record<string, AnalysisProgress>>({});
  const [analysisErrors, setAnalysisErrors] = useState<Record<string, string>>({});

  const [quotaUsed, setQuotaUsed] = useState(0);
  const [orRemaining, setOrRemaining] = useState<number | null>(null);

  const fetchBalance = useCallback(async () => {
    try {
      const res = await fetch('/api/balance');
      const data = await res.json();
      setQuotaUsed(data.youtubeQuotaUsed || 0);
      if (data.openRouter?.remaining !== undefined) {
        setOrRemaining(data.openRouter.remaining);
      }
    } catch {
      // ignore
    }
  }, []);

  const setProgress = useCallback((videoId: string, p: AnalysisProgress | null) => {
    setProgressMap((prev) => {
      if (p === null) {
        const next = { ...prev };
        delete next[videoId];
        return next;
      }
      return { ...prev, [videoId]: p };
    });
  }, []);

  const handleAnalyze = useCallback(
    async (videoId: string, knownVideo?: VideoInfo) => {
      if (analyses[videoId]) return;

      setAnalysisErrors((prev) => {
        const next = { ...prev };
        delete next[videoId];
        return next;
      });

      // Step 1: Fetching comments
      setProgress(videoId, { step: 'fetching' });

      try {
        const commentsRes = await fetch('/api/comments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ videoId }),
        });
        const commentsData = await commentsRes.json();

        if (!commentsRes.ok) {
          throw new Error(commentsData.error || 'Failed to fetch comments');
        }

        if (commentsData.quotaUsed) setQuotaUsed(commentsData.quotaUsed);

        const comments = commentsData.comments;
        if (!comments || comments.length === 0) {
          throw new Error('No comments found on this video');
        }

        const relevanceCount = commentsData.relevanceCount ?? 0;
        const timeCount = commentsData.timeCount ?? 0;

        // Step 2: Show fetched state with raw comments, then start analyzing
        setProgress(videoId, {
          step: 'analyzing',
          commentsFetched: comments.length,
          relevanceCount,
          timeCount,
          rawComments: comments,
        });

        const video = knownVideo ?? videos.find((v) => v.videoId === videoId) ?? singleVideo;
        const viewCount = video?.viewCount ?? 0;

        const analysisStart = Date.now();

        const analyzeRes = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ comments, viewCount }),
        });
        const analyzeData = await analyzeRes.json();

        const analysisTimeMs = Date.now() - analysisStart;

        if (!analyzeRes.ok) {
          throw new Error(analyzeData.error || 'Analysis failed');
        }

        const totalCharacters = comments.reduce(
          (sum: number, c: { text: string }) => sum + c.text.length,
          0,
        );

        setAnalyses((prev) => ({
          ...prev,
          [videoId]: {
            ...analyzeData,
            comments,
            debugInfo: {
              relevanceCount,
              timeCount,
              uniqueCount: comments.length,
              analysisTimeMs,
              totalCharacters,
            },
          },
        }));

        setProgress(videoId, { step: 'done' });
        fetchBalance();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Analysis failed';
        setAnalysisErrors((prev) => ({ ...prev, [videoId]: msg }));
        setProgress(videoId, { step: 'error', errorMessage: msg });
      }
    },
    [analyses, videos, singleVideo, fetchBalance, setProgress],
  );

  const handleSubmit = async (input: string) => {
    setError(null);

    const parsed = parseYouTubeInput(input);
    void fetchBalance();

    if (parsed.type === 'unknown') {
      setError("Couldn't recognize this URL. Try a YouTube channel or video link.");
      return;
    }

    if (isVideoInput(parsed)) {
      setMode('video');
      setChannel(null);
      setVideos([]);
      setSingleVideo(null);
      setIsLoadingChannel(true);

      try {
        const res = await fetch('/api/videos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ videoId: parsed.value }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        if (data.quotaUsed) setQuotaUsed(data.quotaUsed);

        const vid = data.videos[0];
        setSingleVideo(vid);
        void handleAnalyze(vid.videoId, vid);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to fetch video');
      } finally {
        setIsLoadingChannel(false);
      }
    } else {
      setMode('channel');
      setChannel(null);
      setVideos([]);
      setSingleVideo(null);
      setIsLoadingChannel(true);
      setIsLoadingVideos(false);

      try {
        const channelRes = await fetch('/api/channel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ input }),
        });
        const channelData = await channelRes.json();
        if (!channelRes.ok) throw new Error(channelData.error);

        if (channelData.quotaUsed) setQuotaUsed(channelData.quotaUsed);
        setChannel(channelData.channel);
        setIsLoadingChannel(false);
        setIsLoadingVideos(true);

        const videosRes = await fetch('/api/videos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uploadsPlaylistId: channelData.channel.uploadsPlaylistId,
            maxVideos: 200,
          }),
        });
        const videosData = await videosRes.json();
        if (!videosRes.ok) throw new Error(videosData.error);

        if (videosData.quotaUsed) setQuotaUsed(videosData.quotaUsed);
        setVideos(videosData.videos);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        setIsLoadingChannel(false);
        setIsLoadingVideos(false);
      }
    }
  };

  const isLoading = isLoadingChannel || isLoadingVideos;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-100">Video Intent Scanner</h1>
            <p className="text-xs text-slate-500">
              Find the videos where patients are already asking
            </p>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="/demo"
              className="text-xs text-slate-500 hover:text-slate-400 transition-colors"
            >
              See guided walkthrough
            </a>
            <form action={logout}>
              <button className="text-sm text-slate-300">Sign out</button>
            </form>
            <StatusBar youtubeQuotaUsed={quotaUsed} openRouterRemaining={orRemaining} />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        <ChannelInput onSubmit={handleSubmit} isLoading={isLoading} />

        {error && (
          <div className="max-w-3xl mx-auto text-sm text-rose-400 bg-rose-500/10 rounded-lg p-4 border border-rose-500/20">
            {error}
          </div>
        )}

        {isLoadingChannel && mode === 'channel' && <SkeletonChannelCard />}
        {channel && <ChannelCard channel={channel} />}
        {isLoadingVideos && <SkeletonVideoList />}

        {mode === 'channel' && videos.length > 0 && (
          <VideoList
            videos={videos}
            channelName={channel?.title}
            analyses={analyses}
            progressMap={progressMap}
            analysisErrors={analysisErrors}
            onAnalyze={handleAnalyze}
          />
        )}

        {mode === 'video' && singleVideo && (
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-slate-400">Single Video Analysis</h3>
            <VideoCard
              video={singleVideo}
              analysis={analyses[singleVideo.videoId] || null}
              progress={progressMap[singleVideo.videoId] || null}
              analysisError={analysisErrors[singleVideo.videoId] || null}
              onAnalyze={handleAnalyze}
              autoExpand
            />
          </div>
        )}

        {mode === 'video' && isLoadingChannel && (
          <div className="space-y-2">
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex items-start gap-4 animate-pulse">
              <div className="w-[120px] h-[68px] rounded bg-slate-800 flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-slate-800 rounded w-3/4" />
                <div className="h-3 bg-slate-800 rounded w-1/2" />
              </div>
            </div>
          </div>
        )}

        {mode === 'idle' && !isLoading && !error && <EmptyState />}
      </main>

      <footer className="border-t border-slate-800 mt-12">
        <div className="max-w-6xl mx-auto px-6 py-4 text-center text-xs text-slate-600">
          Video Intent Scanner &middot; Built for FutureClinic Growth
        </div>
      </footer>
    </div>
  );
}
