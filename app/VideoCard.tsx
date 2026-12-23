'use client';

import SmartThumbnail from './components/SmartThumbnail';
import { useState, useEffect, useMemo, useRef } from 'react';

interface ThumbItem {
  src?: string;
  width?: number;
  height?: number;
}

export interface VideoCardData {
  id: string;
  title: string;
  default_thumb?: { src?: string };
  thumbs?: ThumbItem[];
  length_min?: number | string;
  length_sec?: number | string;
  views?: string | number;
  rate?: string | number;
  embed?: string;
  keywords?: string;
  added?: string;
}

const PREVIEW_SYNC_EVENT = 'isv:active-preview-card';

function formatDuration(lengthSec?: number | string, lengthMin?: number | string): string {
  const totalSecs = Number(lengthSec);
  if (!Number.isNaN(totalSecs) && totalSecs > 0) {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = Math.floor(totalSecs % 60);
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }
  if (typeof lengthMin === 'string' && lengthMin.includes(':')) {
    return lengthMin.trim();
  }
  const minsNum = Number(lengthMin);
  if (!Number.isNaN(minsNum) && minsNum > 0) {
    return `${Math.floor(minsNum)}:00`;
  }
  return '0:00';
}

function formatViews(views?: string | number): string {
  if (views === undefined || views === null || views === '') return '';
  if (typeof views === 'string' && /[a-zA-Z]/.test(views)) return views.trim();
  const num = Number(String(views).replace(/,/g, ''));
  if (Number.isNaN(num) || num <= 0) return '';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

function formatRating(rate?: string | number): string {
  if (rate === undefined || rate === null || rate === '') return '';
  const str = String(rate).trim();
  if (str.endsWith('%')) return str;
  const num = Number(str);
  if (Number.isNaN(num) || num <= 0) return '';
  const pct = num <= 5 ? Math.round((num / 5) * 100) : Math.min(100, Math.round(num));
  return `${pct}%`;
}

function extractPreviewFrames(video: VideoCardData): {
  primary: string;
  frames: string[];
} {
  const baseSrc = video.default_thumb?.src?.trim() || '';
  let best = baseSrc;
  const frameSet = new Set<string>();

  if (Array.isArray(video.thumbs) && video.thumbs.length > 0) {
    const validThumbs = video.thumbs.filter((t) => Boolean(t?.src && t.src.startsWith('http')));
    const sorted = [...validThumbs].sort(
      (a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0)
    );
    if (sorted[0]?.src) best = sorted[0].src.trim();

    for (const t of validThumbs) {
      if (t.src) {
        const hiRes = t.src
          .trim()
          .replace(/\/(small|medium)\//gi, '/big/')
          .replace(/[_-](small|medium)(\.[a-z]+)$/gi, '_big$2');
        frameSet.add(hiRes);
      }
    }
  }

  const primary = best || baseSrc;
  if (primary) frameSet.add(primary);

  return {
    primary,
    frames: Array.from(frameSet).slice(0, 8),
  };
}

export default function VideoCard({
  video,
  priority = false,
}: {
  video: VideoCardData;
  priority?: boolean;
}) {
  const { primary, frames } = useMemo(() => extractPreviewFrames(video), [video]);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [frameIdx, setFrameIdx] = useState(0);
  const [fallbackIdx, setFallbackIdx] = useState(0);
  const autoStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const preloadFrames = () => {
    if (typeof window === 'undefined') return;
    frames.slice(1).forEach((src) => {
      const img = new window.Image();
      img.referrerPolicy = 'no-referrer';
      img.src = src;
    });
  };

  const startSinglePreview = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(PREVIEW_SYNC_EVENT, { detail: video.id }));
    }
    preloadFrames();
    setIsPreviewing(true);
    if (frames.length > 1) {
      setFrameIdx((prev) => (prev === 0 ? 1 : prev));
    }
    if (autoStopTimer.current) clearTimeout(autoStopTimer.current);
    autoStopTimer.current = setTimeout(() => {
      setIsPreviewing(false);
      setFrameIdx(0);
    }, 5000);
  };

  const stopPreview = () => {
    if (autoStopTimer.current) clearTimeout(autoStopTimer.current);
    setIsPreviewing(false);
    setFrameIdx(0);
    setFallbackIdx(0);
  };

  useEffect(() => {
    setFrameIdx(0);
    setIsPreviewing(false);
  }, [primary, video.id]);

  // Ensure ONLY ONE card in the entire page can preview at any given moment
  useEffect(() => {
    const onAnotherCardActive = (e: Event) => {
      const activeId = (e as CustomEvent<string>).detail;
      if (activeId !== video.id) {
        if (autoStopTimer.current) clearTimeout(autoStopTimer.current);
        setIsPreviewing(false);
        setFrameIdx(0);
      }
    };

    window.addEventListener(PREVIEW_SYNC_EVENT, onAnotherCardActive);
    return () => {
      if (autoStopTimer.current) clearTimeout(autoStopTimer.current);
      window.removeEventListener(PREVIEW_SYNC_EVENT, onAnotherCardActive);
    };
  }, [video.id]);

  useEffect(() => {
    if (!isPreviewing || frames.length <= 1) return;
    const interval = setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % frames.length);
    }, 360);
    return () => clearInterval(interval);
  }, [isPreviewing, frames.length]);

  const activePrimary = frames[fallbackIdx] || primary;
  const isTelegram = Boolean(video.id?.startsWith('tg-') || activePrimary.includes('/api/tg-thumb'));
  if (!activePrimary) return null;

  const durationText = formatDuration(video.length_sec, video.length_min);
  const viewsText = formatViews(video.views);
  const ratingText = formatRating(video.rate);
  const primaryTag = video.keywords?.split(',')[0]?.trim() || 'Indian';
  const progressPct = frames.length > 1 ? Math.round(((frameIdx + 1) / frames.length) * 100) : 0;
  const activePreviewSrc = isPreviewing && frames.length > 1 ? frames[frameIdx] : '';

  return (
    <article
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') startSinglePreview();
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') stopPreview();
      }}
      onTouchStart={() => {
        startSinglePreview();
      }}
      className="group bg-transparent flex flex-col w-full min-w-0 overflow-hidden"
    >
      <div className="relative w-full aspect-video bg-[#0e0e16]/85 backdrop-blur-md overflow-hidden rounded-lg border border-gray-800/70">
        <div
          className={`w-full h-full transition-transform duration-100 ease-out will-change-transform ${
            isTelegram ? '' : isPreviewing ? 'scale-[1.06]' : 'group-hover:scale-[1.06]'
          }`}
          onErrorCapture={() => {
            if (fallbackIdx + 1 < frames.length) {
              setFallbackIdx((prev) => prev + 1);
            }
          }}
        >
          {!isTelegram && frames.length >= 3 ? (
            <div className="grid grid-cols-3 w-full h-full gap-0">
              {[
                frames[Math.floor((frames.length - 1) * 0.2)] || activePrimary,
                frames[Math.floor((frames.length - 1) * 0.5)] || activePrimary,
                frames[Math.floor((frames.length - 1) * 0.8)] || activePrimary,
              ].map((panelSrc, pIdx) => (
                <img
                  key={pIdx}
                  src={panelSrc}
                  alt={pIdx === 0 ? video.title : ""}
                  referrerPolicy="no-referrer"
                  loading={priority ? "eager" : "lazy"}
                  className="w-full h-full object-cover object-center"
                />
              ))}
            </div>
          ) : (
            <SmartThumbnail src={activePrimary} alt={video.title} priority={priority} noZoom={isTelegram} />
          )}

          {activePreviewSrc && activePreviewSrc !== primary && (
            <img
              src={activePreviewSrc}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
            />
          )}
        </div>

        <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/65 backdrop-blur-md border border-white/15 px-2 py-0.5 rounded-full text-[11px] font-semibold text-white">
          <span>{durationText}</span>
          <span className="text-[10px] font-bold bg-[#8B5CF6]/90 text-white px-1.5 py-[1px] rounded-full tracking-wide">HD</span>
        </div>
        {ratingText && (
          <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/65 backdrop-blur-md border border-emerald-400/25 px-2 py-0.5 rounded-full text-[11px] font-bold text-emerald-400">
            <span>👍</span>
            <span>{ratingText}</span>
          </div>
        )}

        {isPreviewing && frames.length > 1 && (
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-black/60 pointer-events-none">
            <div
              className="h-full bg-[#8B5CF6] transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      <div className="pt-2.5 pb-1 px-1">
        <h3 className="text-[#f5f3ff] group-hover:text-[#c084fc] text-[14px] sm:text-[13.5px] font-semibold line-clamp-2 leading-snug transition-colors duration-150">
          {video.title}
        </h3>
        <div className="mt-1 flex items-center gap-2 text-[11.5px] text-zinc-400">
          <span className="text-zinc-300 font-medium truncate capitalize">{primaryTag}</span>
          {viewsText && <span>• {viewsText} views</span>}
        </div>
      </div>
    </article>
  );
}
