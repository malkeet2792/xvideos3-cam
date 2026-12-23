'use client';
import { buildWatchPath } from "../lib/watchUrl";
import { BLOCKED_VIDEO_IDS } from "../lib/blockedVideos";
import { fastApiFetch } from "./lib/fastFetch";
import ExoNativeAd from './components/ExoNativeAd';
import SmartThumbnail from './components/SmartThumbnail';
import CategoryDirectory from './components/CategoryDirectory';
import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import VideoCard from './VideoCard';
import {
  StoredVideo,
  trackUserInterest,
  getWatchHistory,
  normalizeTitleKey,
} from './lib/userPrefs';
import {
  SEO_DESI_HUB_LINKS,
  ALL_CATEGORIES,
  ALL_PORNSTARS,
  toCategorySlug,
} from './lib/seoData';

type Video = StoredVideo;
type TaggedReel = Video & { _topic?: string };

type SearchHint = {
  label: string;
  type: 'category' | 'pornstar' | 'desi' | 'video';
};

interface HomeClientProps {
  initialVideos?: Video[];
  initialQuery?: string;
  initialPage?: number;
}

const PER_PAGE = 30;
const MAX_PAGES = 1000;
const HOME_SEEN_REELS_KEY = 'hubtube_home_seen_reels_v2';

const INSTANT_DESI = [
  "Desi", "Desi Videos", "Desi Porn", "Desi Bhabhi", "Desi Aunty", "Desi MMS",
  "Desi Viral MMS", "Viral Desi Videos", "New Desi Videos", "Desi Sex",
  "Desi Chudai", "Desi Hardcore", "Desi Homemade", "Desi Couple", "Desi College Girl",
  "Desi Village Girl", "Desi Saree Sex", "Desi Salwar Suit", "Desi Hindi Audio",
  "Desi Punjabi", "Punjabi Kudi", "Pakistani MMS", "Pakistani Sex", "Indian Bhabhi",
  "Indian Aunty", "Indian MMS", "Indian Wife", "Indian Couple", "Indian Homemade",
  "Bhabhi Devar", "Hindi Audio Sex", "Tamil Desi", "Telugu Desi", "Bengali Bhabhi",
  "Marathi Bhabhi", "Gujarati Aunty", "Mallu Aunty", "Bhojpuri Desi", "Desi Stepmom",
  "Desi Suhag Raat", "Desi Leaked Scandal", "Desi Hidden Cam", "Desi Big Boobs", "Desi Big Ass",
];

const INSTANT_CATEGORIES = [
  "Japanese", "Anal", "HD Porn 1080p", "Teen", "VR Porn", "Asian", "Big Tits",
  "Shemale", "MILF", "Gay", "Ebony", "Homemade", "Indian", "Interracial",
  "Amateur", "Lesbian", "60 FPS", "Big Ass", "POV", "Mature", "Creampie",
  "Hentai", "BBW", "Hardcore", "Threesome", "Latina", "Big Dick", "Pornstar",
  "Double Penetration", "Vintage", "Group Sex", "Blowjob", "Cumshot",
  "Masturbation", "Students", "Blonde", "Petite", "Orgy", "Webcam", "Office",
  "BDSM", "Public", "Brunette", "Older Men", "Massage", "Lingerie", "Toys",
  "Hotel", "Fat", "Outdoor", "Squirt", "Fetish", "Redhead", "Housewives",
  "Sleep", "Small Tits", "Swinger", "Bukkake", "Uniform", "Striptease",
  "Bondage", "For Women", "Nurses", "Handjob", "Fisting", "HQ Porn",
  "Bisexual", "HD Sex", "Footjob", "ASMR", "Doctor",
];

const INSTANT_PORNSTARS = [
  "Angela White", "Riley Reid", "Violet Myers", "Dani Daniels", "Ava Addams",
  "Lana Rhoades", "Abella Danger", "Lauren Phillips", "Cory Chase", "Mia Khalifa",
  "Lena Paul", "Valentina Nappi", "Brandi Love", "Natasha Nice", "Adriana Chechik",
  "Savannah Bond", "Lisa Ann", "Manuel Ferrara", "Mia Malkova", "Alexis Fawx",
  "Sara Jay", "Yorgelis Carrillo", "Aidra Fox", "Blake Blossom", "Little Caprice",
  "Nicole Aniston", "Cherie DeVille", "Alexis Texas", "Melody Marks", "Kendra Lust",
  "Mandy Muse", "Lulu Chu", "Kenzie Reeves", "Jennifer White", "Abigaiil Morris",
  "Emily Willis", "Dee Williams", "Jane Wilde", "Alyx Star", "Maria Nagai",
  "Kelsi Monroe", "Alex Coal", "Lexi Luna", "Payton Preslee", "Syren De Mer",
  "Johnny Love", "Alexandra Cat", "Gabbie Carter", "Hazel Moore", "Skylar Vox",
  "Bridgette B", "Damion Dayski", "Jada Stevens", "Julia Ann", "Phoenix Marie",
  "Anissa Kate", "Johnny Sins", "Chanel Preston", "Alura Jenson", "Reagan Foxx",
  "Eliza Ibarra", "Ariella Ferrera", "Mick Blue",
];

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

function scrollTopNow() {
  if (typeof window === 'undefined') return;
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

function validThumb(v: Video): boolean {
  const src = v?.default_thumb?.src?.trim() || '';
  return Boolean(v?.id && v?.title && src.startsWith('http'));
}

function shufflePool<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getHomeSeenReelIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(HOME_SEEN_REELS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

function saveHomeSeenReelIds(ids: string[]) {
  if (typeof window === 'undefined' || ids.length === 0) return;
  try {
    const existing = Array.from(getHomeSeenReelIds());
    const merged = Array.from(new Set([...ids, ...existing])).slice(0, 350);
    localStorage.setItem(HOME_SEEN_REELS_KEY, JSON.stringify(merged));
  } catch {}
}

function getInstantLocalHints(query: string): SearchHint[] {
  const lowerQ = query.trim().toLowerCase();
  if (!lowerQ) return [];

  const seen = new Set<string>();
  const out: SearchHint[] = [];
  const addMatches = (list: string[], type: SearchHint['type']) => {
    list
      .filter((item) => item.toLowerCase().startsWith(lowerQ))
      .forEach((item) => {
        const k = item.toLowerCase();
        if (!seen.has(k)) {
          seen.add(k);
          out.push({ label: item, type });
        }
      });
    list
      .filter((item) => !item.toLowerCase().startsWith(lowerQ) && item.toLowerCase().includes(lowerQ))
      .forEach((item) => {
        const k = item.toLowerCase();
        if (!seen.has(k)) {
          seen.add(k);
          out.push({ label: item, type });
        }
      });
  };

  addMatches(INSTANT_DESI, 'desi');
  addMatches(INSTANT_CATEGORIES, 'category');
  addMatches(INSTANT_PORNSTARS, 'pornstar');
  return out;
}

function getPageWindow(current: number, maxPages: number = MAX_PAGES): number[] {
  const windowSize = 9;
  let start = Math.max(1, current - 4);
  const end = Math.min(maxPages, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);

  const pages: number[] = [];
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  return pages;
}

async function fetchVideos(
  query: string,
  pageNum: number = 1,
  perPage: number = PER_PAGE,
  order: string = ''
): Promise<Video[]> {
  const searchTerm = query.trim() || 'desi';
  try {
    const res = await fetch(
      `/api/search?q=${encodeURIComponent(searchTerm)}&page=${pageNum}&per_page=${perPage}&order=${encodeURIComponent(order)}`
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return (data as Video[]).filter(validThumb);
      }
    }
  } catch {}

  try {
    const direct = await fetch(
      `https://www.eporner.com/api/v2/video/search/?query=${encodeURIComponent(searchTerm)}&per_page=${perPage}&page=${pageNum}${order ? `&order=${encodeURIComponent(order)}` : ''}&lq=1&thumbsize=big&format=json`
    );
    if (direct.ok) {
      const data = await direct.json();
      return Array.isArray(data.videos?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || "")))) ? (data.videos?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || ""))) as Video[]).filter(validThumb) : [];
    }
  } catch {}

  return [];
}

async function fetchRandomTopicReels(
  topic: string,
  pageNum: number,
  order: string
): Promise<TaggedReel[]> {
  try {
    const direct = await fastApiFetch(`https://www.eporner.com/api/v2/video/search/?query=${encodeURIComponent(
        topic
      )}&per_page=8&page=${pageNum}&order=${encodeURIComponent(order)}&lq=1&thumbsize=big&format=json`, 1800);
    if (direct.ok) {
      const data = await direct.json();
      if (Array.isArray(data.videos?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || "")))) && data.videos?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || ""))).length > 0) {
        return (data.videos?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || ""))) as Video[])
          .filter(validThumb)
          .map((v) => ({ ...v, _topic: topic }));
      }
    }
  } catch {}

  const fallback = await fetchVideos(topic, pageNum, 8, order);
  return fallback.map((v) => ({ ...v, _topic: topic }));
}

const HINT_BADGE: Record<SearchHint['type'], { text: string; cls: string }> = {
  desi: { text: 'DESI', cls: 'bg-[#8B5CF6]/20 text-[#8B5CF6]' },
  category: { text: 'CAT', cls: 'bg-blue-500/20 text-blue-300' },
  pornstar: { text: 'STAR', cls: 'bg-pink-500/20 text-pink-300' },
  video: { text: 'VIDEO', cls: 'bg-neutral-700 text-neutral-300' },
};

export default function HomeClient({
  initialVideos = [],
  initialQuery = '',
  initialPage = 1,
}: HomeClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() || '/';
  const isCategoryRoute = pathname.startsWith('/category/');
  const isPornstarRoute = pathname.startsWith('/pornstar/');
  const isSubListingRoute = isCategoryRoute || isPornstarRoute;

  const urlQuery = searchParams?.get('q') ?? initialQuery;
  const urlPage = Math.min(MAX_PAGES, Math.max(1, Number(searchParams?.get('page')) || initialPage));

  // Show the full Reels preview shelf ONLY on the main homepage (Page 1, no search/category/pornstar filter)
  const isMainHomepage = !isSubListingRoute && !urlQuery.trim() && urlPage === 1;

  const validInitial = initialVideos.filter(validThumb);
  const hasSSRMatch =
    validInitial.length > 0 && urlQuery === initialQuery && urlPage === initialPage;

  const [videos, setVideos] = useState<Video[]>(hasSSRMatch ? validInitial : []);
  const [trendingReels, setTrendingReels] = useState<TaggedReel[]>([]);
  const [loadingReels, setLoadingReels] = useState<boolean>(true);
  const [reelOffset, setReelOffset] = useState<number>(0);
  const [pauseReels, setPauseReels] = useState<boolean>(false);

  const [recentHistory, setRecentHistory] = useState<Video[]>([]);
  const [loading, setLoading] = useState<boolean>(!hasSSRMatch);
  const [searchQuery, setSearchQuery] = useState<string>(urlQuery);
  const [showMenu, setShowMenu] = useState<boolean>(false);
  const [showVideoSub, setShowVideoSub] = useState<boolean>(false);
  const [page, setPage] = useState<number>(urlPage);

  const [hints, setHints] = useState<SearchHint[]>([]);
  const [showHints, setShowHints] = useState<boolean>(false);
  const [activeHintIdx, setActiveHintIdx] = useState<number>(-1);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const suggestAbortRef = useRef<AbortController | null>(null);

  // Load brand-new randomized Reels from ALL Categories & Pornstars on EVERY main page refresh
  useEffect(() => {
    if (!isMainHomepage) return;
    let active = true;

    const loadDiverseFreshReels = async () => {
      setLoadingReels(true);

      const fullUniverse = Array.from(
        new Set([...ALL_CATEGORIES, ...ALL_PORNSTARS, ...SEO_DESI_HUB_LINKS])
      );

      // Pick 8 random topics (mix of categories & pornstars) on every refresh
      const pickedTopics = shufflePool(fullUniverse).slice(0, 8);
      const orders = ['top-weekly', 'latest', 'most-popular', 'top-rated'];

      const batches = await Promise.all(
        pickedTopics.map((topic, idx) => {
          const randomPage = Math.floor(Math.random() * 12) + 1;
          return fetchRandomTopicReels(topic, randomPage, orders[idx % orders.length]);
        })
      );

      if (!active) return;

      const previouslySeen = getHomeSeenReelIds();
      const seenIds = new Set<string>();
      const seenTitles = new Set<string>();
      const freshUnseen: TaggedReel[] = [];
      const backupSeen: TaggedReel[] = [];

      const maxLen = batches.reduce((m, b) => Math.max(m, b.length), 0);
      for (let i = 0; i < maxLen; i++) {
        for (const batch of batches) {
          const v = batch[i];
          if (!v || !validThumb(v) || seenIds.has(v.id)) continue;
          const norm = normalizeTitleKey(v.title);
          if (seenTitles.has(norm)) continue;

          seenIds.add(v.id);
          seenTitles.add(norm);

          if (!previouslySeen.has(v.id)) {
            freshUnseen.push(v);
          } else {
            backupSeen.push(v);
          }
        }
      }

      // Shuffle so every single refresh starts with completely different videos
      const finalPool = shufflePool(
        freshUnseen.length >= 12 ? freshUnseen : [...freshUnseen, ...backupSeen]
      ).slice(0, 54);

      saveHomeSeenReelIds(finalPool.map((v) => v.id));
      setTrendingReels(finalPool);
      setReelOffset(0);
      setLoadingReels(false);
    };

    loadDiverseFreshReels();
    return () => {
      active = false;
    };
  }, [isMainHomepage]);

  // Rotate homepage Reels every 2 seconds across the randomized pool
  useEffect(() => {
    if (!isMainHomepage || pauseReels || trendingReels.length <= 6) return;
    const timer = setInterval(() => {
      setReelOffset((prev) => (prev + 3) % trendingReels.length);
    }, 2000);
    return () => clearInterval(timer);
  }, [isMainHomepage, pauseReels, trendingReels.length]);

  useEffect(() => {
    let active = true;

    const run = async () => {
      scrollTopNow();
      setSearchQuery(urlQuery);
      setPage(urlPage);

      if (urlQuery.trim()) {
        trackUserInterest([urlQuery.trim()]);
        if (!isSubListingRoute) {
          document.title = `${urlQuery} Videos (Page ${urlPage}) | IndianSexVideo.tv - IndianSexVideo HD`;
        }
      } else if (urlPage > 1 && !isSubListingRoute) {
        document.title = `Trending Desi Videos, Viral MMS & HD Porn - Page ${urlPage} | IndianSexVideo.tv IndianSexVideo`;
      } else if (!isSubListingRoute) {
        document.title = 'Desi Videos, Viral Desi MMS, Hindi Audio Bhabhi & Free HD Porn | IndianSexVideo.tv IndianSexVideo';
      }

      const history = getWatchHistory(5).filter(validThumb);
      setRecentHistory(history);

      const usingSSRMain =
        validInitial.length > 0 && urlQuery === initialQuery && urlPage === initialPage;

      if (!usingSSRMain) {
        setLoading(true);
      }

      const fetchedMain = usingSSRMain
        ? validInitial
        : await fetchVideos(urlQuery, urlPage, PER_PAGE, '');

      if (!active) return;

      const seenIds = new Set<string>();
      const uniqueMain: Video[] = [];
      for (const v of fetchedMain) {
        if (validThumb(v) && !seenIds.has(v.id)) {
          seenIds.add(v.id);
          uniqueMain.push(v);
        }
      }

      setVideos(uniqueMain);
      setLoading(false);
    };

    run();
    return () => {
      active = false;
    };
  }, [urlQuery, urlPage, initialQuery, initialPage, isSubListingRoute]);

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
    const trimmed = searchQuery.trim();
    if (!showHints || trimmed.length === 0) {
      setHints([]);
      setActiveHintIdx(-1);
      return;
    }

    const local = getInstantLocalHints(trimmed);
    setHints(local);
    setActiveHintIdx(-1);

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
        if (Array.isArray(data.hints)) {
          setHints(data.hints);
        }
      } catch {}
    }, 140);

    return () => clearTimeout(timer);
  }, [searchQuery, showHints]);

  const navigateToSearch = (term: string, targetPage: number = 1) => {
    setShowHints(false);
    setShowMenu(false);
    scrollTopNow();
    const safePage = Math.min(MAX_PAGES, Math.max(1, targetPage));
    const trimmed = term.trim();

    if (!trimmed) {
      router.push(safePage > 1 ? `/?page=${safePage}` : '/', { scroll: true });
      return;
    }

    const slug = toCategorySlug(trimmed);
    if (slug && trimmed.split(/\s+/).length <= 4) {
      router.push(
        safePage > 1 ? `/category/${slug}?page=${safePage}` : `/category/${slug}`,
        { scroll: true }
      );
      return;
    }

    const params = new URLSearchParams();
    params.set('q', trimmed);
    if (safePage > 1) params.set('page', String(safePage));
    router.push(`/?${params.toString()}`, { scroll: true });
  };

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    navigateToSearch(searchQuery, 1);
  };

  const handleHintSelect = (hint: SearchHint) => {
    setSearchQuery(hint.label);
    if (hint.type === 'pornstar') {
      setShowHints(false);
      setShowMenu(false);
      scrollTopNow();
      router.push(`/pornstar/${toCategorySlug(hint.label)}`, { scroll: true });
      return;
    }
    navigateToSearch(hint.label, 1);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showHints || hints.length === 0) {
      if (e.key === 'Enter') handleSearch();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveHintIdx((prev) => (prev + 1) % hints.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveHintIdx((prev) => (prev <= 0 ? hints.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeHintIdx >= 0 && hints[activeHintIdx]) {
        handleHintSelect(hints[activeHintIdx]);
      } else {
        handleSearch();
      }
    } else if (e.key === 'Escape') {
      setShowHints(false);
    }
  };

  const getPageHref = (pageNum: number): string => {
    const safePage = Math.min(MAX_PAGES, Math.max(1, pageNum));
    if (isSubListingRoute) {
      return safePage > 1 ? `${pathname}?page=${safePage}` : pathname;
    }
    const trimmed = urlQuery.trim();
    if (!trimmed) {
      return safePage > 1 ? `/?page=${safePage}` : '/';
    }
    const params = new URLSearchParams();
    params.set('q', trimmed);
    if (safePage > 1) params.set('page', String(safePage));
    return `/?${params.toString()}`;
  };

  const closeSidebar = () => {
    setShowMenu(false);
    setShowVideoSub(false);
    scrollTopNow();
  };

  const pageWindow = getPageWindow(page, MAX_PAGES);
  const reelStripVideos: TaggedReel[] =
    trendingReels.length > 0
      ? Array.from({ length: Math.min(10, trendingReels.length) }, (_, i) =>
          trendingReels[(reelOffset + i) % trendingReels.length]
        )
      : [];

  const renderPaginationBar = () => (
    <nav
      aria-label="Pagination"
      className="flex justify-center items-center gap-2 flex-wrap my-6"
    >
      {page > 1 ? (
        <Link prefetch={false}
          href={getPageHref(page - 1)}
          onClick={scrollTopNow}
          className="px-4 py-2.5 bg-white/10 hover:bg-[#8B5CF6] hover:text-white text-white rounded-full font-bold transition text-sm md:text-base"
        >
          ← Back
        </Link>
      ) : (
        <span className="px-4 py-2.5 bg-white/10 text-white rounded-full font-bold opacity-40 text-sm md:text-base">
          ← Back
        </span>
      )}

      {pageWindow[0] > 1 && (
        <>
          <Link prefetch={false}
            href={getPageHref(1)}
            onClick={scrollTopNow}
            className="px-4 py-2.5 bg-white/10 hover:bg-[#8B5CF6] hover:text-white text-white rounded-full font-bold transition text-sm md:text-base"
          >
            1
          </Link>
          {pageWindow[0] > 2 && <span className="px-1 text-gray-500 font-bold">…</span>}
        </>
      )}

      {pageWindow.map((p, idx) => (
            <Link prefetch={false}
          key={p}
          href={getPageHref(p)}
          onClick={scrollTopNow}
          aria-current={page === p ? 'page' : undefined}
          className={`px-4 py-2.5 rounded-full font-bold transition text-sm md:text-base ${
            page === p
              ? 'bg-[#8B5CF6] text-white shadow-md'
              : 'bg-white/10 hover:bg-[#8B5CF6] hover:text-white text-white'
          }`}
        >
          {p}
        </Link>
      ))}

      {pageWindow[pageWindow.length - 1] < MAX_PAGES && (
        <>
          {pageWindow[pageWindow.length - 1] < MAX_PAGES - 1 && (
            <span className="px-1 text-gray-500 font-bold">…</span>
          )}
          <Link prefetch={false}
            href={getPageHref(MAX_PAGES)}
            onClick={scrollTopNow}
            className="px-4 py-2.5 bg-white/10 hover:bg-[#8B5CF6] hover:text-white text-white rounded-full font-bold transition text-sm md:text-base"
          >
            {MAX_PAGES}
          </Link>
        </>
      )}

      {page < MAX_PAGES ? (
        <Link prefetch={false}
          href={getPageHref(page + 1)}
          onClick={scrollTopNow}
          className="px-4 py-2.5 bg-white/10 hover:bg-[#8B5CF6] hover:text-white text-white rounded-full font-bold transition text-sm md:text-base"
        >
          Next →
        </Link>
      ) : (
        <span className="px-4 py-2.5 bg-white/10 text-white rounded-full font-bold opacity-40 text-sm md:text-base">
          Next →
        </span>
      )}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#050507] text-[#ddd]">
      <header className="bg-[#0e0e16]/85 backdrop-blur-md sticky top-0 z-50 p-3 border-b border-gray-800">
        <div className="flex items-center justify-between gap-2 max-w-7xl mx-auto">
          <Link prefetch={false} href="/" onClick={scrollTopNow} className="flex items-center gap-0.5 shrink-0" aria-label="IndianSexVideo.tv">
            <span className="text-[#8B5CF6]">INDIANSEXVIDEO</span><span className="text-white">.TV</span></Link>

          <div ref={searchWrapRef} className="relative flex-1 max-w-xl mx-1 sm:mx-2">
            <form onSubmit={handleSearch} className="relative flex items-center">
              <input
                value={searchQuery}
                onFocus={() => {
                  if (searchQuery.trim().length > 0) setShowHints(true);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  setShowHints(val.trim().length > 0);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search desi videos, bhabhi, pornstars..."
                autoComplete="off"
                className="w-full bg-white/10 border-2 border-[#8B5CF6] rounded-full pl-4 pr-14 sm:pr-20 py-2 text-sm sm:text-base focus:outline-none text-white placeholder-gray-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setHints([]);
                    setShowHints(false);
                  }}
                  aria-label="Clear search"
                  className="absolute right-11 text-gray-400 hover:text-white px-1.5 text-base"
                >
                  ✕
                </button>
              )}
              <button
                type="submit"
                aria-label="Search"
                className="absolute right-1.5 bg-[#8B5CF6] text-white font-bold rounded-full w-8 h-8 flex items-center justify-center hover:bg-[#ffaa33]"
              >
                🔍
              </button>
            </form>

            {showHints && searchQuery.trim().length > 0 && hints.length > 0 && (
              <div className="absolute left-0 right-0 mt-2 bg-[#161622] border border-gray-700 rounded-none shadow-2xl z-[10001] max-h-[65vh] overflow-y-auto">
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
                        handleHintSelect(hint);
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
            className="bg-[#8B5CF6] hover:bg-[#ffaa33] text-black font-black text-xs md:text-sm px-3 py-2 rounded-full flex items-center gap-1 shrink-0 shadow-md transition"
          >
            <span>▶</span>
            <span>REELS</span>
          </Link>

          <button
            onClick={() => setShowMenu(!showMenu)}
            aria-label="Menu"
            className="text-3xl sm:text-4xl text-[#8B5CF6] px-1 shrink-0"
          >
            ☰
          </button>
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
              {SIDEBAR_VIDEO_LINKS.map((item, idx) => (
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

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <h1 className="text-2xl md:text-3xl font-black text-[#8B5CF6] capitalize">
            {urlQuery
              ? `${urlQuery} Videos${page > 1 ? ` - Page ${page}` : ''}`
              : `Trending Desi Videos, Viral MMS & HD Porn${page > 1 ? ` - Page ${page}` : ''}`}
          </h1>
          {(urlQuery || isSubListingRoute || page > 1) && (
            <Link prefetch={false}
              href="/"
              onClick={scrollTopNow}
              className="text-sm bg-white/10 hover:bg-[#8B5CF6] hover:text-white px-4 py-2 rounded-full font-semibold transition"
            >
              Reset Filter
            </Link>
          )}
        </div>

        {/* Top Banner Ad */}
{/* Homepage Reels Shelf — Brand-New Randomized Pool on Every Refresh, Rotates Every 2s */}
        {isMainHomepage && (
          <section
            onMouseEnter={() => setPauseReels(true)}
            onMouseLeave={() => setPauseReels(false)}
            onTouchStart={() => setPauseReels(true)}
            onTouchEnd={() => setPauseReels(false)}
            className="mt-6 mb-8 bg-[#121212] border border-gray-800/90 rounded-none p-4"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="bg-[#8B5CF6] text-white text-xs font-black px-2.5 py-1 rounded-full">
                  ▶ REELS
                </span>
                <h2 className="text-lg md:text-xl font-black text-white">
                  Trending Reels
                </h2>
              </div>
              <Link prefetch={false}
                href="/reels"
                className="text-xs md:text-sm font-black text-[#8B5CF6] hover:underline"
              >
                Watch All Full Screen →
              </Link>
            </div>

            {loadingReels && reelStripVideos.length === 0 ? (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {[...Array(7)].map((_, idx) => (
                  <div
                    key={idx}
                    className="w-36 sm:w-44 aspect-[9/16] shrink-0 rounded-none bg-[#1c1c1c] border border-gray-800 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
                {reelStripVideos.map((v, idx) => (
                  <Link prefetch={false}
                    key={`reel-card-${v.id}-${reelOffset}-${idx}`}
                    href="/reels"
                    className="group relative w-36 sm:w-44 aspect-[9/16] shrink-0 rounded-none overflow-hidden bg-black border border-gray-800 hover:border-[#8B5CF6] transition snap-start shadow-lg"
                  >
                    <SmartThumbnail src={v.default_thumb.src} alt={v.title} priority={idx < 4} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />
                    <span className="absolute top-2 left-2 bg-black/75 text-[#8B5CF6] text-[10px] font-black px-2 py-0.5 rounded-full border border-[#8B5CF6]/40 uppercase">
                      🔥 {v._topic || 'REEL'}
                    </span>
                    <div className="absolute bottom-2.5 left-2.5 right-2.5">
                      <p className="text-white text-xs font-bold line-clamp-2 leading-snug drop-shadow">
                        {v.title}
                      </p>
                      {v.views !== undefined && (
                        <p className="text-[10px] text-gray-300 mt-1">👁 {v.views}</p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        <div className="mt-6 min-h-[260px]">
          <ExoNativeAd position="infeed" />
          {loading ? (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
              {[...Array(15)].map((_, i) => (
                <div key={i} className="bg-[#1a1a1a] rounded-none overflow-hidden animate-pulse aspect-video" />
              ))}
            </div>
          ) : videos.length === 0 ? (
            <div className="text-center py-20 text-yellow-500 text-xl">
              No results found for &ldquo;{urlQuery}&rdquo;. Try another keyword or page.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                {videos.slice(0, 15).map((v, idx) => (
            <Link prefetch={false} key={v.id} href={buildWatchPath(v.id, v.title)} onClick={scrollTopNow} className="block">
                    <VideoCard video={v} />
                  </Link>
                ))}
              </div>

              {videos.length > 15 && (
                <>
                  {/* Mid-Grid Banner Ad */}
                  <div className="my-8">
</div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                    {videos.slice(15).map((v, idx) => (
            <Link prefetch={false} key={v.id} href={buildWatchPath(v.id, v.title)} onClick={scrollTopNow} className="block">
                        <VideoCard video={v} />
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>        {/* Crawlable Bottom Pagination */}
        <div className="mt-10">
          {renderPaginationBar()}
        </div>

        {/* Post-Pagination Ad */}
{!loading && recentHistory.length > 0 && (
          <section className="mt-12 pt-8 border-t border-gray-800">
            <h2 className="text-2xl font-black text-[#8B5CF6] mb-6">
              Recently Watched
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
              {recentHistory.map((v, idx) => (
            <Link prefetch={false} key={`hist-${v.id}`} href={buildWatchPath(v.id, v.title)} onClick={scrollTopNow} className="block">
                  <VideoCard video={v} />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Pre-Footer Banner Ad */}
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
            {SEO_DESI_HUB_LINKS.map((term, idx) => (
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