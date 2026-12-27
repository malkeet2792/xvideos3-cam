import { filterDmcaVideos } from "./dmcaBlocked";
import { BLOCKED_VIDEO_IDS } from "../lib/blockedVideos";
import manualVideos from '../data/manual-videos.json';

export interface UnifiedVideo {
  id: string;
  title: string;
  default_thumb: { src: string };
  thumbs?: Array<{ src?: string; width?: number; height?: number }>;
  length_min?: string | number;
  length_sec?: number | string;
  views?: string | number;
  keywords?: string;
  embed?: string;
  url?: string;
  rate?: string;
}

type ManualVideoEntry = {
  id: string;
  title: string;
  thumb: string;
  embed: string;
  duration?: string;
  views?: string;
  keywords?: string;
  categories?: string[];
};

export function getHourlySeed(): number {
  return Math.floor(Date.now() / 3600000);
}

function isValidThumbUrl(src: string): boolean {
  const lower = (src || '').toLowerCase().trim();
  if (!lower.startsWith('http')) return false;
  if (lower.includes('no-thumb') || lower.includes('placeholder') || lower.includes('deleted')) {
    return false;
  }
  return true;
}

export function getPinnedVideos(categorySlug?: string): UnifiedVideo[] {
  const list = (Array.isArray(manualVideos) ? manualVideos : []) as ManualVideoEntry[];
  return list
    .filter((m) => m && m.id && m.title && m.thumb && m.embed)
    .filter((m) => {
      if (!categorySlug) return true;
      const slug = categorySlug.toLowerCase().trim();
      const cats = (m.categories || []).map((c) => c.toLowerCase().trim());
      const kws = (m.keywords || '').toLowerCase();
      return cats.includes(slug) || kws.includes(slug.replace(/-/g, ' '));
    })
    .map((m) => ({
      id: m.id,
      title: m.title,
      default_thumb: { src: m.thumb },
      length_min: m.duration || '06:30',
      views: m.views || '25.4K',
      keywords: m.keywords || 'desi mms, viral desi',
      embed: m.embed,
      url: `/watch/${m.id}`,
      rate: '4.9',
    }));
}

function sanitizeBrandTitle(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/\s*[-|–—•]\s*hubtube(?:\s*[-|–—•]\s*indian\s*sex\s*video(?:\.tv)?)?/gi, '')
    .replace(/\bhubtube(?:\s+inc)?\b/gi, '')
    .replace(/(\bindian\s*sex\s*video(?:\.tv)?)(\s*[-|–—•]\s*\1)+/gi, '$1')
    .replace(/\s*[-|–—•]\s*$/g, '')
    .replace(/^\s*[-|–—•]\s*/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function sanitizeBrandText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/\bhubtube(?:\s+inc)?\b/gi, 'IndianSexVideo.tv')
    .replace(/(IndianSexVideo\.tv)(\s*\.\s*\1)+/gi, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function normalizeEpornerVideos(list: unknown[], fallbackQuery: string): UnifiedVideo[] {
  if (!Array.isArray(list)) return [];
  const out: UnifiedVideo[] = [];
  for (const raw of list) {
    const v = raw as Record<string, unknown>;
    const id = String(v?.id || '').trim();
    const title = sanitizeBrandTitle(String(v?.title || '').trim());
    const thumbObj = v?.default_thumb as { src?: string } | undefined;
    const thumb = String(thumbObj?.src || '').trim();
    if (!id || !title || !isValidThumbUrl(thumb)) continue;

    out.push({
      id,
      title,
      default_thumb: { src: thumb },
      thumbs: Array.isArray(v?.thumbs) ? v.thumbs : undefined,
      length_min: v?.length_min as string | number | undefined,
      length_sec: v?.length_sec as string | number | undefined,
      views: (v?.views as string | number) ?? 0,
      keywords: typeof v?.keywords === 'string' ? sanitizeBrandText(v.keywords) : fallbackQuery,
      embed:
        typeof v?.embed === 'string' && v.embed.startsWith('http')
          ? v.embed
          : `https://www.eporner.com/embed/${id}/`,
      url: `/watch/${id}`,
      rate: typeof v?.rate === 'string' ? v.rate : '4.8',
    });
  }
  return out;
}

const inFlightEporner = new Map<string, Promise<{ videos: UnifiedVideo[]; totalPages: number }>>();
const warmEpornerCache = new Map<string, { data: { videos: UnifiedVideo[]; totalPages: number }; expiresAt: number }>();

async function fetchEpornerDeduped(
  cacheKey: string,
  fetcher: () => Promise<{ videos: UnifiedVideo[]; totalPages: number }>
): Promise<{ videos: UnifiedVideo[]; totalPages: number }> {
  const now = Date.now();
  const cached = warmEpornerCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const active = inFlightEporner.get(cacheKey);
  if (active) {
    return active;
  }

  const promise = fetcher()
    .then((result) => {
      if (result.videos?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || "")) && isCleanVideoTitle((_v as { title?: string })?.title)).length > 0) {
        if (warmEpornerCache.size > 600) {
          const firstKey = warmEpornerCache.keys().next().value;
          if (firstKey) warmEpornerCache.delete(firstKey);
        }
        warmEpornerCache.set(cacheKey, { data: result, expiresAt: Date.now() + 20 * 60 * 1000 });
      }
      return result;
    })
    .finally(() => {
      inFlightEporner.delete(cacheKey);
    });

  inFlightEporner.set(cacheKey, promise);
  return promise;
}

async function queryEpornerApiRawUncached(
  query: string,
  page: number,
  order = '',
  perPage = 30
): Promise<{ videos: UnifiedVideo[]; totalPages: number }> {
  const cleanQuery = query.trim() || 'indian desi';
  const safePage = Math.max(1, page);
  const safePerPage = Math.min(100, Math.max(10, perPage));
  const cleanOrder = order.trim();
  const orderParam =
    cleanOrder && cleanOrder !== 'default'
      ? `&order=${encodeURIComponent(cleanOrder === 'most_viewed' ? 'most-popular' : cleanOrder)}`
      : '';

  const url = `https://www.eporner.com/api/v2/video/search/?query=${encodeURIComponent(
    cleanQuery
  )}&per_page=${safePerPage}&page=${safePage}${orderParam}&lq=1&thumbsize=big&format=json`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        next: { revalidate: 1800 },
        signal: AbortSignal.timeout(4800),
        headers: {
          Accept: 'application/json, text/plain, */*',
          'User-Agent': 'Mozilla/5.0 (compatible; IndianSexVideoBot/1.0)',
        },
      });
      if ((res.status === 503 || res.status === 429) && attempt === 0) {
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }
      if (!res.ok) return { videos: [], totalPages: 0 };
      const data = await res.json();
      const videos = normalizeEpornerVideos(data?.videos?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || "")) && isCleanVideoTitle((_v as { title?: string })?.title)), cleanQuery);
      const totalPages = Math.max(0, Number(data?.total_pages) || 0);
      return { videos, totalPages };
    } catch {
      if (attempt === 0) await new Promise((r) => setTimeout(r, 200));
    }
  }
  return { videos: [], totalPages: 0 };
}

async function queryEpornerApiRaw(
  query: string,
  page: number,
  order = '',
  perPage = 30
): Promise<{ videos: UnifiedVideo[]; totalPages: number }> {
  const key = `${query.trim().toLowerCase()}|${page}|${order.trim()}|${perPage}`;
  return fetchEpornerDeduped(key, () => queryEpornerApiRawUncached(query, page, order, perPage));
}

function normalizeCategorySearchTerm(raw: string): string {
  const lower = raw.trim().toLowerCase();
  if (!lower || lower === '18+' || lower === 'indian teens') return 'indian teen';
  if (lower === '1080p hd' || lower === 'hd sex') return 'hd porn';
  if (lower === '4k porn') return '4k';
  if (lower === '60 fps') return '60fps';
  if (lower === 'vr porn') return 'vr';
  if (lower === 'desi ai') return 'indian model';
  return raw.replace(/\s*18\+/g, '').trim() || 'indian desi';
}

export async function searchUnifiedVideos(
  query: string,
  page = 1,
  perPage = 30,
  order = ''
): Promise<UnifiedVideo[]> {
  const cleanQuery = normalizeCategorySearchTerm(query);
  const safePage = Math.max(1, page);

  // 1. Primary exact query
  const primary = await queryEpornerApiRaw(cleanQuery, safePage, order, perPage);
  if (primary.videos?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || "")) && isCleanVideoTitle((_v as { title?: string })?.title)).length > 0) {
    return filterDmcaVideos(primary.videos)?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || "")) && isCleanVideoTitle((_v as { title?: string })?.title)).slice(0, perPage);
  }

  // 2. Wrapped page / alternate sort if user paginated beyond totalPages
  if (primary.totalPages > 0 && safePage > primary.totalPages) {
    const sortOrders = ['latest', 'most-popular', 'top-weekly', 'top-monthly', 'top-rated'];
    const altOrder = sortOrders[safePage % sortOrders.length];
    const wrappedPage = ((safePage - 1) % primary.totalPages) + 1;
    const secondary = await queryEpornerApiRaw(cleanQuery, wrappedPage, altOrder, perPage);
    if (secondary.videos?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || "")) && isCleanVideoTitle((_v as { title?: string })?.title)).length > 0) {
      return filterDmcaVideos(secondary.videos)?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || "")) && isCleanVideoTitle((_v as { title?: string })?.title)).slice(0, perPage);
    }
  }

  // 3. Broaden to longest meaningful keyword token (skip pure numbers like "60" or "1080p")
  const meaningfulToken = cleanQuery
    .split(/\s+/)
    .filter((w) => /[a-zA-Z]{3,}/.test(w))
    .sort((a, b) => b.length - a.length)[0];

  if (meaningfulToken && meaningfulToken.toLowerCase() !== cleanQuery.toLowerCase()) {
    const tokenRes = await queryEpornerApiRaw(meaningfulToken, safePage, 'most-popular', perPage);
    if (tokenRes.videos?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || "")) && isCleanVideoTitle((_v as { title?: string })?.title)).length > 0) {
      return filterDmcaVideos(tokenRes.videos)?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || "")) && isCleanVideoTitle((_v as { title?: string })?.title)).slice(0, perPage);
    }
  }

  // 4. Guaranteed warm fallback pool so no category page ever opens empty
  const guaranteed = await queryEpornerApiRaw('indian desi', ((safePage - 1) % 5) + 1, 'most-popular', perPage);
  if (guaranteed.videos?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || "")) && isCleanVideoTitle((_v as { title?: string })?.title)).length > 0) {
    return filterDmcaVideos(guaranteed.videos)?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || "")) && isCleanVideoTitle((_v as { title?: string })?.title)).slice(0, perPage);
  }

  return getPinnedVideos().slice(0, perPage);
}

export async function getHourlyKeywordFeed(
  feedType: 'main' | 'reels',
  page = 1,
  limit = 30,
  order = ''
): Promise<UnifiedVideo[]> {
  const hourSeed = getHourlySeed();

  const mainQueries = [
    'desi mms',
    'indian desi',
    'desi bhabhi',
    'pakistani',
    'desi',
    'hindi',
  ];

  const reelsQueries = [
    'indian',
    'desi',
    'desi mms',
    'bhabhi',
    'pakistani',
    'hindi',
  ];

  const pool = feedType === 'reels' ? reelsQueries : mainQueries;
  const activeQuery = pool[hourSeed % pool.length];

  const liveResults = await searchUnifiedVideos(activeQuery, page, limit, order);
  const pinned = page === 1 && feedType === 'main' ? getPinnedVideos() : [];
  const pinnedIds = new Set(pinned.map((p) => p.id));

  return [...pinned, ...liveResults.filter((v) => !pinnedIds.has(v.id))].slice(0, limit);
}

export const SPAM_TITLE_REGEX =
  /(https?:\/\/|t\.me\/|\btg[-_\s]|telegram|whatsapp|\bdm\s+\S+|@[a-z0-9_]{3,}|\bbokep\b|\bindo\b|indoav|\btante\b|\bparkir\b|\bhermosa\b|\bprincesa\b)/i;

export function isCleanVideoTitle(title: string | undefined | null): boolean {
  if (!title) return false;
  return !SPAM_TITLE_REGEX.test(title);
}
