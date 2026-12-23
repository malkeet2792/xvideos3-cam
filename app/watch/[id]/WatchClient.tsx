'use client';
import { buildWatchPath } from "../../../lib/watchUrl";
import { isBlockedVideoId } from "../../../lib/blockedVideos";
import { fastApiFetch } from "../../lib/fastFetch";
import ExoNativeAd from '../../components/ExoNativeAd';
import SmartThumbnail from '../../components/SmartThumbnail';
import VastPreRollPlayer from '../../VastPreRollPlayer';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import VideoCard from '../../VideoCard';
import HubTubePlayer from './HubTubePlayer';
import {
  recordWatchedVideo,
  extractSmartTopics,
  rankAndBlendSimilarVideos,
  normalizeTitleKey,
} from '../../lib/userPrefs';
import { SEO_DESI_HUB_LINKS, toCategorySlug } from '../../lib/seoData';

export type WatchVideo = {
  id: string;
  title: string;
  default_thumb: { src: string };
  thumbs?: Array<{ src?: string; width?: number; height?: number }>;
  length_min: number | string;
  length_sec: number | string;
  embed?: string;
  views?: string | number;
  keywords?: string;
  added?: string;
};

type SearchHint = {
  label: string;
  type: 'category' | 'pornstar' | 'desi' | 'video';
};

const SIDEBAR_VIDEO_LINKS = [
  { icon: '📽️', label: '1080 HD PORN 1080P', slug: '1080p' },
  { icon: '🎬', label: '60FPS PORN', slug: '60-fps' },
  { icon: '4️⃣K', label: '4K PORN', slug: '4k' },
  { icon: '🔥', label: 'HD SEX', slug: 'hd-sex' },
  { icon: '⭐', label: 'TOP RATED', slug: 'top-rated' },
  { icon: '📹', label: 'AMATEUR', slug: 'amateur' },
  { icon: '👩', label: 'SOLO GIRLS', slug: 'solo' },
  { icon: '📡', label: 'ON-AIR', slug: 'live' },
  { icon: '🕶️', label: 'VR PORN', slug: 'vr-porn' },
  { icon: '📋', label: 'PLAYLISTS', slug: 'playlist' },
  { icon: '🎥', label: 'FREE PORN', slug: 'free-porn' },
];

const HINT_BADGE: Record<SearchHint['type'], { text: string; cls: string }> = {
  desi: { text: 'DESI', cls: 'bg-[#8B5CF6]/20 text-[#8B5CF6]' },
  category: { text: 'CAT', cls: 'bg-blue-500/20 text-blue-300' },
  pornstar: { text: 'STAR', cls: 'bg-pink-500/20 text-pink-300' },
  video: { text: 'VIDEO', cls: 'bg-neutral-700 text-neutral-300' },
};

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

function scrollTopNow() {
  if (typeof window === 'undefined') return;
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

function validThumb(v: WatchVideo): boolean {
  const src = v?.default_thumb?.src?.trim() || '';
  return Boolean(v?.id && v?.title && src.startsWith('http'));
}

export default function WatchClient({
  id,
  initialVideo,
}: {
  id: string;
  initialVideo: WatchVideo | null;
}) {
  const router = useRouter();
  const [video, setVideo] = useState<WatchVideo | null>(initialVideo);
  const [related, setRelated] = useState<WatchVideo[]>([]);
  const [detectedTopics, setDetectedTopics] = useState<string[]>([]);
  const [activeTopic, setActiveTopic] = useState<string>('ALL');
  const [loadingRelated, setLoadingRelated] = useState<boolean>(true);
  const [showMenu, setShowMenu] = useState<boolean>(false);
  const [showVideoSub, setShowVideoSub] = useState<boolean>(false);
  const [relatedPage, setRelatedPage] = useState<number>(1);

  const [searchInput, setSearchInput] = useState<string>('');
  const [hints, setHints] = useState<SearchHint[]>([]);
  const [showHints, setShowHints] = useState<boolean>(false);
  const [activeHintIdx, setActiveHintIdx] = useState<number>(-1);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const suggestAbortRef = useRef<AbortController | null>(null);

  const fetchBatch = useCallback(
    async (query: string, pageNum: number, perPage = 25, order = 'most-popular'): Promise<WatchVideo[]> => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query)}&page=${pageNum}&per_page=${perPage}&order=${encodeURIComponent(order)}`
        );
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            return (data as WatchVideo[]).filter(validThumb);
          }
        }
      } catch {}

      try {
        const direct = await fetch(
          `https://www.eporner.com/api/v2/video/search/?query=${encodeURIComponent(query)}&per_page=${perPage}&page=${pageNum}&order=${encodeURIComponent(order)}&lq=1&thumbsize=big&format=json`
        );
        if (direct.ok) {
          const data = await direct.json();
          return Array.isArray(data.videos) ? (data.videos as WatchVideo[]).filter(validThumb) : [];
        }
      } catch {}

      return [];
    },
    []
  );

 const loadSmartSimilar = useCallback(
    async (
      targetVideo: WatchVideo | null,
      pageNum: number,
      topicFilter: string = 'ALL'
    ) => {
      setLoadingRelated(true);

      const vidTitle = targetVideo?.title || id;
      const vidKeywords = targetVideo?.keywords || '';
      const vidDuration = String(targetVideo?.length_min || targetVideo?.length_sec || '');

      const ctx = extractSmartTopics(vidTitle, vidKeywords);
      setDetectedTopics(ctx.topics);

      const excludeIds = new Set<string>([id]);
      const excludeTitles = new Set<string>(
        targetVideo?.title ? [normalizeTitleKey(targetVideo.title)] : []
      );

      try {
        const params = new URLSearchParams({
          mode: 'similar',
          title: topicFilter !== 'ALL' ? topicFilter : vidTitle,
          keywords: topicFilter !== 'ALL' ? topicFilter : vidKeywords,
          exclude: id,
          duration: vidDuration,
          page: String(pageNum),
          per_page: '25',
        });

        const res = await fetch(`/api/search?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            const cleanList = (data as WatchVideo[]).filter((item) => {
              if (!validThumb(item) || excludeIds.has(item.id)) return false;
              const tKey = normalizeTitleKey(item.title);
              if (tKey && excludeTitles.has(tKey)) return false;
              excludeIds.add(item.id);
              if (tKey) excludeTitles.add(tKey);
              return true;
            });
            if (cleanList.length > 0) {
              setRelated(cleanList.slice(0, 25));
              setLoadingRelated(false);
              return;
            }
          }
        }
      } catch {}

      // Fallback if API request fails
      const fallbackQuery = topicFilter !== 'ALL' ? topicFilter : ctx.topics[0] || vidTitle;
      const fallbackBatch = await fetchBatch(fallbackQuery, pageNum, 25, 'most-popular');
      const blended = rankAndBlendSimilarVideos(
        [fallbackBatch],
        topicFilter !== 'ALL' ? [topicFilter] : ctx.topics,
        excludeIds,
        excludeTitles,
        25
      );
      setRelated(blended);
      setLoadingRelated(false);
    },
    [id, fetchBatch]
  );

  useEffect(() => {
    let active = true;
    scrollTopNow();
    setRelatedPage(1);
    setActiveTopic('ALL');

    const handleLoaded = (v: WatchVideo | null) => {
      if (!active) return;
      if (v) {
        setVideo(v);
        if (v.title) {
          document.title = `${v.title} | IndianSexVideo.tv - IndianSexVideo HD`;
        }
        recordWatchedVideo(v as any);
      }
      loadSmartSimilar(v, 1, 'ALL');
    };

    const initVideo = async () => {
      if (initialVideo && initialVideo.id === id) {
        handleLoaded(initialVideo);
        return;
      }

      try {
        const apiRes = await fetch(`/api/video/${encodeURIComponent(id)}`);
        if (apiRes.ok) {
          const data: WatchVideo | null = await apiRes.json();
          if (data && data.id) {
            handleLoaded(data);
            return;
          }
        }
      } catch {}

      try {
        const directRes = await fetch(
          `https://www.eporner.com/api/v2/video/id/?id=${encodeURIComponent(isBlockedVideoId(id) ? "" : id)}&thumbsize=big&format=json`
        );
        if (directRes.ok) {
          const directData: WatchVideo = await directRes.json();
          if (directData && directData.id) {
            handleLoaded(directData);
            return;
          }
        }
      } catch {}

      handleLoaded(null);
    };

    initVideo();
    return () => {
      active = false;
    };
  }, [id, initialVideo, loadSmartSimilar]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setShowHints(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (!showHints || trimmed.length === 0) {
      setHints([]);
      setActiveHintIdx(-1);
      return;
    }

    const timer = setTimeout(async () => {
      if (suggestAbortRef.current) suggestAbortRef.current.abort();
      const controller = new AbortController();
      suggestAbortRef.current = controller;

      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data: { hints?: SearchHint[] } = await res.json();
        if (Array.isArray(data.hints)) setHints(data.hints);
      } catch {}
    }, 120);

    return () => clearTimeout(timer);
  }, [searchInput, showHints]);

  const closeSidebar = () => {
    setShowMenu(false);
    setShowVideoSub(false);
    scrollTopNow();
  };

  const goSearch = (term: string, hintType?: SearchHint['type']) => {
    setShowHints(false);
    scrollTopNow();
    const trimmed = term.trim();
    if (!trimmed) return;
    const slug = toCategorySlug(trimmed);
    if (hintType === 'pornstar' && slug) {
      router.push(`/pornstar/${slug}`);
      return;
    }
    if (slug && trimmed.split(/\s+/).length <= 4) {
      router.push(`/category/${slug}`);
    } else {
      router.push(`/?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    goSearch(searchInput);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showHints || hints.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveHintIdx((prev) => (prev + 1) % hints.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveHintIdx((prev) => (prev <= 0 ? hints.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeHintIdx >= 0 && hints[activeHintIdx]) {
      e.preventDefault();
      goSearch(hints[activeHintIdx].label);
    } else if (e.key === 'Escape') {
      setShowHints(false);
    }
  };

  const handleTopicSelect = (topic: string) => {
    setActiveTopic(topic);
    setRelatedPage(1);
    loadSmartSimilar(video, 1, topic);
  };

  const handleRelatedPageChange = (newPage: number) => {
    const safePage = Math.max(1, newPage);
    scrollTopNow();
    setRelatedPage(safePage);
    loadSmartSimilar(video, safePage, activeTopic);
  };

  const tagList = video?.keywords
    ? video.keywords.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 15)
    : [];

  return (
    <div className="min-h-screen bg-[#050507] text-[#ddd]">
      <header className="bg-[#0e0e16]/85 backdrop-blur-md px-4 py-3 border-b border-gray-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-3">
          <button
            onClick={() => setShowMenu(!showMenu)}
            aria-label="Menu"
            className="text-4xl text-[#8B5CF6] shrink-0"
          >
            ☰
          </button>

          <div ref={searchWrapRef} className="relative flex-1 max-w-xl">
            <form onSubmit={handleSearch} className="relative flex items-center">
              <input
                type="text"
                value={searchInput}
                onFocus={() => {
                  if (searchInput.trim().length > 0) setShowHints(true);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchInput(val);
                  setShowHints(val.trim().length > 0);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search desi videos, desi mms, bhabhi, pornstars..."
                autoComplete="off"
                className="w-full bg-white/10 border-2 border-[#8B5CF6] text-white pl-4 pr-12 py-2 rounded-full outline-none placeholder-gray-400 text-sm sm:text-base"
              />
              <button
                type="submit"
                aria-label="Search"
                className="absolute right-1.5 bg-[#8B5CF6] text-white font-bold rounded-full w-8 h-8 flex items-center justify-center hover:bg-[#ffaa33]"
              >
                🔍
              </button>
            </form>

            {showHints && searchInput.trim().length > 0 && hints.length > 0 && (
              <div className="absolute left-0 right-0 mt-2 bg-[#161622] border border-gray-700 rounded-none shadow-2xl z-[10001] max-h-[60vh] overflow-y-auto">
                <div className="px-4 py-2 text-xs text-gray-400 border-b border-gray-800 flex justify-between items-center sticky top-0 bg-[#161622]">
                  <span>Suggestions ({hints.length})</span>
                  <button
                    type="button"
                    onClick={() => setShowHints(false)}
                    className="text-gray-400 hover:text-white"
                  >
                    Close
                  </button>
                </div>
                {hints.map((hint, idx) => {
                  const badge = HINT_BADGE[hint.type];
                  return (
                    <button
                      key={`${hint.type}-${hint.label}-${idx}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        goSearch(hint.label);
                      }}
                      className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 border-b border-gray-800/60 transition ${
                        idx === activeHintIdx
                          ? 'bg-[#8B5CF6]/20 text-white'
                          : 'hover:bg-white/10 text-gray-200'
                      }`}
                    >
                      <span className="truncate text-sm md:text-base">{hint.label}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${badge.cls}`}>
                        {badge.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Link prefetch={false}
            href="/reels"
            className="bg-[#8B5CF6] hover:bg-[#ffaa33] text-black font-black text-xs md:text-sm px-3 py-1.5 rounded-full flex items-center gap-1 shrink-0 transition"
          >
            <span>▶</span>
            <span>REELS</span>
          </Link>

          <Link prefetch={false} href="/" onClick={scrollTopNow} className="text-xl sm:text-2xl md:text-3xl font-black tracking-tighter shrink-0" aria-label="IndianSexVideo.tv">
            <span className="text-[#8B5CF6]">INDIANSEXVIDEO</span><span className="text-white">.TV</span></Link>
        </div>
      </header>

      {showMenu && (
        <div className="fixed top-0 left-0 h-full w-72 bg-[#1a1a1a] shadow-2xl z-[9999] pt-16 overflow-y-auto border-r border-gray-800">
          <div className="flex justify-end px-6 pt-4 pb-2 border-b border-gray-700">
            <button
              onClick={closeSidebar}
              className="text-4xl leading-none text-gray-400 hover:text-white"
            >
              ✕
            </button>
          </div>
          <button
            onClick={() => setShowVideoSub(!showVideoSub)}
            className="w-full px-6 py-4 text-yellow-400 text-lg font-medium flex items-center gap-3 border-b border-gray-700 text-left"
          >
            ▶ VIDEOS
          </button>

          {showVideoSub && (
            <div className="mt-2 px-6 space-y-3 pb-3">
              {SIDEBAR_VIDEO_LINKS.map((item) => (
                <Link prefetch={false}
                  key={item.slug}
                  href={`/category/${item.slug}`}
                  onClick={closeSidebar}
                  className="flex items-center gap-3 bg-white/10 rounded-none p-3 w-full text-left hover:bg-[#8B5CF6] hover:text-white text-white transition"
                >
                  <span className="text-xl">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          )}

          <Link prefetch={false} href="/category/desi" onClick={closeSidebar} className="px-6 py-4 text-yellow-400 text-lg font-medium flex items-center gap-3 border-b border-gray-700">🔥 DESI VIDEOS</Link>
          <Link prefetch={false} href="/reels" onClick={closeSidebar} className="px-6 py-4 text-[#8B5CF6] text-lg font-black flex items-center gap-3 border-b border-gray-700">🎬 REELS (SWIPE)</Link>
          <Link prefetch={false} href="/category/viral-desi-mms" onClick={closeSidebar} className="px-6 py-4 text-yellow-400 text-lg font-medium flex items-center gap-3 border-b border-gray-700">⚡ VIRAL DESI MMS</Link>
          <Link prefetch={false} href="/category/4k" onClick={closeSidebar} className="px-6 py-4 text-yellow-400 text-lg font-medium flex items-center gap-3 border-b border-gray-700">4K PORN</Link>
          <Link prefetch={false} href="/category/best-videos" onClick={closeSidebar} className="px-6 py-4 text-yellow-400 text-lg font-medium flex items-center gap-3 border-b border-gray-700">BEST VIDEOS</Link>
          <Link prefetch={false} href="/categories" onClick={closeSidebar} className="px-6 py-4 text-yellow-400 text-lg font-medium flex items-center gap-3 border-b border-gray-700">▶ CATEGORIES</Link>
          <Link prefetch={false} href="/pornstars" onClick={closeSidebar} className="px-6 py-4 text-yellow-400 text-lg font-medium flex items-center gap-3 border-b border-gray-700">▶ PORNSTARS</Link>
          <Link prefetch={false} href="/history" onClick={closeSidebar} className="px-6 py-4 text-yellow-400 text-lg font-medium flex items-center gap-3 border-b border-gray-700">🕒 WATCH HISTORY</Link>
          <Link prefetch={false} href="/login" onClick={closeSidebar} className="px-6 py-4 text-white text-lg font-medium flex items-center gap-3 border-b border-gray-700 hover:text-[#8B5CF6]">🔑 SIGN IN</Link>
          <Link prefetch={false} href="/signup" onClick={closeSidebar} className="px-6 py-4 text-[#8B5CF6] text-lg font-bold flex items-center gap-3 border-b border-gray-700">✨ SIGN UP</Link>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 py-6">
        <HubTubePlayer
          id={id}
          title={video?.title}
          poster={video?.default_thumb?.src}
        />
      <ExoNativeAd position="infeed" />
<div className="mt-6 bg-[#0e0e16]/85 backdrop-blur-md p-6 rounded-none border border-gray-800">
          <h1 className="text-white text-2xl md:text-3xl font-black mb-2 leading-snug">
            {video?.title || 'HD Desi & Viral Video Stream'}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400 mb-4">
            {video?.views !== undefined && <span>👁️ {video.views} views</span>}
            {video && (
              <span>⏱️ {formatDuration(video.length_sec, video.length_min)}</span>
            )}
            <span className="text-[#8B5CF6] font-bold">HD • FREE STREAM</span>
          </div>

          <h2 className="text-[#8B5CF6] text-lg font-bold mb-2">Video Description</h2>
          <p className="text-gray-300 leading-relaxed">
            Watch {video?.title || 'this full HD video'} on IndianSexVideo.tv (indiansexvideo.tv).<br />
            Free HD porn video streaming with fast IndianSexVideo.tv quality, viral Desi MMS, and top pornstars.
          </p>
{tagList.length > 0 && (
            <div className="mt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                Video Tags
              </h3>
              <div className="flex flex-wrap gap-2">
                {tagList.map((tag) => {
                  const slug = toCategorySlug(tag);
                  if (!slug) return null;
                  return (
                    <Link prefetch={false}
                      key={tag}
                      href={`/category/${slug}`}
                      onClick={scrollTopNow}
                      className="bg-white/10 hover:bg-[#8B5CF6] hover:text-white text-xs font-semibold px-3 py-1.5 rounded-full transition"
                    >
                      #{tag}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
<section id="similar-videos-section" className="mt-10">
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h2 className="text-[#8B5CF6] text-xl md:text-2xl font-black">
              Similar Videos
            </h2>
          </div>

          {detectedTopics.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-3">
              <button
                type="button"
                onClick={() => handleTopicSelect('ALL')}
                className={`px-4 py-1.5 rounded-full text-xs md:text-sm font-bold shrink-0 transition border ${
                  activeTopic === 'ALL'
                    ? 'bg-[#8B5CF6] text-white border-[#8B5CF6]'
                    : 'bg-[#161622] text-gray-300 border-gray-800 hover:border-[#8B5CF6]'
                }`}
              >
                All Matched ({detectedTopics.join(' + ')})
              </button>
              {detectedTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => handleTopicSelect(topic)}
                  className={`px-4 py-1.5 rounded-full text-xs md:text-sm font-bold shrink-0 transition border ${
                    activeTopic === topic
                      ? 'bg-[#8B5CF6] text-white border-[#8B5CF6]'
                      : 'bg-[#161622] text-gray-300 border-gray-800 hover:border-[#8B5CF6]'
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>
          )}

          {loadingRelated ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="bg-[#1a1a1a] rounded-none aspect-video animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                {related.slice(0, 15).map((v) => (
                  <Link prefetch={false} key={v.id} href={buildWatchPath(v.id, v.title)} onClick={scrollTopNow} className="block">
                    <VideoCard video={v} />
                  </Link>
                ))}
              </div>

              {related.length > 15 && (
                <>
                  <div className="my-8">
</div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                    {related.slice(15).map((v) => (
                      <Link prefetch={false} key={v.id} href={buildWatchPath(v.id, v.title)} onClick={scrollTopNow} className="block">
                        <VideoCard video={v} />
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </section>

        <div className="mt-10 flex justify-center items-center gap-3">
          <button
            onClick={() => handleRelatedPageChange(relatedPage - 1)}
            disabled={relatedPage <= 1}
            className="px-6 py-3 bg-white/10 hover:bg-[#8B5CF6] hover:text-white rounded-full font-bold disabled:opacity-40 transition"
          >
            ← Prev Page
          </button>
          <span className="px-4 py-2 bg-[#161622] rounded-full text-sm font-bold text-[#8B5CF6]">
            Page {relatedPage}
          </span>
          <button
            onClick={() => handleRelatedPageChange(relatedPage + 1)}
            className="px-6 py-3 bg-white/10 hover:bg-[#8B5CF6] hover:text-white rounded-full font-bold transition"
          >
            Next Page →
          </button>
        </div>

        <div className="mt-10">
</div>

        {/* SEO Category Hub + Compliance Footer */}
        <footer className="mt-12 pt-8 border-t border-gray-800">
          <h2 className="text-lg font-black text-[#8B5CF6] mb-3">
            Popular Desi Videos, Viral MMS &amp; HD Categories
          </h2>
          <p className="text-xs text-gray-400 mb-4 leading-relaxed">
            IndianSexVideo.tv (indiansexvideo.tv) indexes thousands of new Desi videos, viral Desi MMS, Indian bhabhi, aunty, Pakistani MMS, and 4K 60fps videos updated every hour.
          </p>
          <div className="flex flex-wrap gap-2 mb-8">
            {SEO_DESI_HUB_LINKS.map((term) => (
              <Link prefetch={false}
                key={term}
                href={`/category/${toCategorySlug(term)}`}
                onClick={scrollTopNow}
                className="text-xs bg-[#161622] hover:bg-[#8B5CF6] hover:text-white text-gray-300 px-3 py-1.5 rounded-full border border-gray-800 transition"
              >
                {term}
              </Link>
            ))}
          </div>

          <div className="pt-6 border-t border-gray-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-gray-400">
            <div className="flex flex-wrap items-center gap-4">
              <Link prefetch={false} href="/terms" className="hover:text-[#8B5CF6] transition">
                Terms of Service
              </Link>
              <Link prefetch={false} href="/privacy" className="hover:text-[#8B5CF6] transition">
                Privacy Policy
              </Link>
              <Link prefetch={false} href="/dmca" className="hover:text-[#8B5CF6] transition">
                DMCA / Takedown
              </Link>
              <Link prefetch={false} href="/2257" className="hover:text-[#8B5CF6] transition">
                18 U.S.C. § 2257
              </Link>
              <Link prefetch={false} href="/api/feed.xml" className="hover:text-[#8B5CF6] transition">
                MRSS Feed
              </Link>
            </div>
            <p className="text-gray-500">
              © {new Date().getFullYear()} indiansexvideo.tv (IndianSexVideo.tv) • 18+ Adults Only • RTA-5042-1996-1400-1577-RTA
            </p>
          </div>
        </footer>
      </div>
</div>
  );
}