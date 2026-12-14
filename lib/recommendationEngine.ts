import { BLOCKED_VIDEO_IDS } from "../lib/blockedVideos";
import { fetchTelegramVideos, searchTelegramVideos, fetchAllTelegramPool } from './telegramFeed';
import { fetchLearnedSearchVideos } from '../app/lib/clickLearning';
import {
  searchUnifiedVideos,
  getPinnedVideos,
  getHourlySeed,
  type UnifiedVideo,
} from './keywordFeed';
import { getSimilarIndianVideos } from './smartFeed';

export const WEBSITE_TARGET_KEYWORDS: string[] = [
  'indian sex video',
  'desi mms',
  'indian bhabhi',
  'desi aunty',
  'hindi audio sex',
  'indian amateur',
  'desi viral mms',
  'indian homemade',
  'telugu sex',
  'bengali bhabhi',
  'indian couple',
  'desi girlfriend',
  'punjabi desi',
  'indian web series',
  'desi saree',
];

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'into', 'video', 'videos', 'full',
  'hd', '4k', '1080p', 'new', 'hot', 'free', 'watch', 'online', 'having',
  'gets', 'get', 'her', 'his', 'she', 'him', 'they', 'them', 'this', 'that',
  'in', 'on', 'at', 'to', 'of', 'a', 'an', 'is', 'are', 'by', 'part',
  'clip', 'clips', 'scene', 'scenes', 'episode', 'porn', 'sex', 'xxx',
  '18+', '18', 'tube', 'hub', 'com', 'www', 'http', 'https',
]);

export function extractIntentKeywords(text: string): string[] {
  if (!text) return [];
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));

  const phrases: string[] = [];
  for (let i = 0; i < cleaned.length - 1 && phrases.length < 3; i++) {
    phrases.push(`${cleaned[i]} ${cleaned[i + 1]}`);
  }

  return Array.from(new Set([...phrases, ...cleaned])).slice(0, 8);
}

export function parseIntentCookie(rawCookieValue?: string): string[] {
  if (!rawCookieValue) return [];
  try {
    return decodeURIComponent(rawCookieValue)
      .split('|')
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.length >= 2)
      .slice(0, 6);
  } catch {
    return [];
  }
}

function scoreVideoRelevance(video: UnifiedVideo, intentTerms: string[]): number {
  const haystack = `${video.title || ''} ${video.keywords || ''}`.toLowerCase();
  let score = 0;
  for (let i = 0; i < intentTerms.length; i++) {
    const term = intentTerms[i].toLowerCase();
    if (!term) continue;
    const weight = Math.max(1, 8 - i);
    if (haystack.includes(term)) {
      score += term.includes(' ') ? weight * 3 : weight * 2;
    }
  }
  if (/\b(indian|desi|bhabhi|aunty|hindi|telugu|tamil|bengali|mallu|punjabi|bollywood)\b/i.test(haystack)) {
    score += 4;
  }
  return score;
}

export async function getMainPageTargetFeed(
  page: number = 1,
  perPage: number = 30
): Promise<UnifiedVideo[]> {
  const safePage = Math.max(1, page);
  const safePerPage = Math.max(1, perPage);
  const tgOffset = (safePage - 1) * safePerPage;

  // 1. Load ALL Telegram uploaded videos first (all 30 slots per page until Telegram videos finish)
  const tgVideos = await fetchTelegramVideos(safePerPage, tgOffset);
  const seenIds = new Set<string>();
  const pool: UnifiedVideo[] = [];

  for (const tg of tgVideos) {
    if (!seenIds.has(tg.id)) {
      seenIds.add(tg.id);
      pool.push(tg);
    }
  }

  // Return immediately when Telegram videos fill the page (zero external API wait)
  if (pool.length >= safePerPage) {
    return pool.slice(0, safePerPage);
  }

  // 2. Only once all Telegram videos finish, fill remaining slots with external videos
  const remaining = safePerPage - pool.length;
  const seed = getHourlySeed();
  const primaryTarget =
    WEBSITE_TARGET_KEYWORDS[(seed + safePage - 1) % WEBSITE_TARGET_KEYWORDS.length];
  const secondaryTarget =
    WEBSITE_TARGET_KEYWORDS[(seed + safePage + 4) % WEBSITE_TARGET_KEYWORDS.length];

  const [batch1, batch2] = await Promise.all([
    searchUnifiedVideos(primaryTarget, safePage, remaining + 8, ""),
    searchUnifiedVideos(secondaryTarget, Math.max(1, Math.ceil(safePage / 2)), remaining + 8, ""),
  ]);

  const maxLen = Math.max(batch1.length, batch2.length);
  for (let i = 0; i < maxLen && pool.length < safePerPage; i++) {
    for (const batch of [batch1, batch2]) {
      const item = batch[i];
      if (!item?.id || seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      pool.push(item);
      if (pool.length >= safePerPage) break;
    }
  }

  return pool.slice(0, safePerPage);
}

export async function getIntelligentSearchResults(
  rawQuery: string,
  page: number = 1,
  perPage: number = 30
): Promise<UnifiedVideo[]> {
  const clean = rawQuery.trim();
  if (!clean) return getMainPageTargetFeed(page, perPage);

  const safePage = Math.max(1, page);
  const lowerClean = clean.toLowerCase();
  const queryTokens = lowerClean
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));

  const [learnedHits, primaryBatch, topBatch] = await Promise.all([
    safePage === 1 ? fetchLearnedSearchVideos(clean, 8) : Promise.resolve([]),
    searchUnifiedVideos(clean, safePage, 36, ''),
    safePage === 1 ? searchUnifiedVideos(clean, 1, 20, 'top-weekly') : Promise.resolve([]),
  ]);

  const seenIds = new Set<string>();
  const combined: Array<{ video: UnifiedVideo; relevance: number }> = [];

  const scoreExactMatch = (video: UnifiedVideo, learnedBoost: number): number => {
    const title = (video.title || '').toLowerCase();
    const keywords = (video.keywords || '').toLowerCase();
    const haystack = `${title} ${keywords}`;
    let score = learnedBoost;

    if (title.includes(lowerClean)) score += 60;
    else if (haystack.includes(lowerClean)) score += 35;

    let matchedTokens = 0;
    for (const tok of queryTokens) {
      if (title.includes(tok)) {
        score += 18;
        matchedTokens++;
      } else if (keywords.includes(tok)) {
        score += 10;
        matchedTokens++;
      }
    }

    if (queryTokens.length > 0 && matchedTokens === queryTokens.length) {
      score += 30;
    }

    return score;
  };

  for (const item of learnedHits) {
    if (!item?.id || seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    const v = item as unknown as UnifiedVideo;
    combined.push({ video: v, relevance: scoreExactMatch(v, 100) });
  }

  for (const item of [...primaryBatch, ...topBatch]) {
    if (!item?.id || seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    combined.push({ video: item, relevance: scoreExactMatch(item, 0) });
  }

  combined.sort((a, b) => b.relevance - a.relevance);

  // Prefer videos that actually contain the user's searched words; only fall back if fewer than 6 exist
  const strictlyMatched = combined.filter((entry) => entry.relevance > 0);
  const finalPool = strictlyMatched.length >= 6 ? strictlyMatched : combined;

  return finalPool.slice(0, perPage).map((entry) => entry.video);
}

function deterministicPairHash(seedA: string, seedB: string): number {
  const str = `${seedA}::${seedB}`;
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export async function getRelevantWatchVideos(
  clickedTitle: string,
  clickedKeywords: string = "",
  excludeId: string = "",
  page: number = 1,
  perPage: number = 25
): Promise<UnifiedVideo[]> {
  const safePage = Math.max(1, page);
  const safePerPage = Math.max(1, perPage);
  const startIdx = (safePage - 1) * safePerPage;
  const endIdx = startIdx + safePerPage;

  // If user clicked a Telegram video, show ONLY distinct similar Telegram videos first,
  // and only once Telegram videos run out, show the most resembling external videos.
  if (excludeId.startsWith("tg-")) {
    const allTg = await fetchAllTelegramPool(2000);
    const cleanExcludeTitle = clickedTitle.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const refWords = new Set(
      `${clickedTitle} ${clickedKeywords}`
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^d+$/.test(w))
    );

    const genericWords = new Set(["indian", "desi", "viral", "mms", "amateur", "hindi"]);
    const specificWords = Array.from(refWords).filter((w) => !genericWords.has(w));

    const scoredTg: Array<{ video: UnifiedVideo; score: number }> = [];
    const seenTgTitles = new Set<string>(cleanExcludeTitle ? [cleanExcludeTitle] : []);

    for (const cand of allTg) {
      if (!cand?.id || cand.id === excludeId) continue;
      const normTitle = (cand.title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (normTitle && seenTgTitles.has(normTitle)) continue;
      if (normTitle) seenTgTitles.add(normTitle);

      const hay = `${cand.title || ""} ${cand.keywords || ""}`.toLowerCase();
      let score = 0;

      // Strong boost for matching specific actions, names, or niches from the clicked video
      for (const sw of specificWords) {
        if (hay.includes(sw)) score += 25;
      }
      for (const rw of refWords) {
        if (!genericWords.has(rw) && hay.includes(rw)) score += 10;
      }

      // Deterministic per-clicked-video jitter so every different video clicked gets a distinct lineup
      score += deterministicPairHash(excludeId, cand.id) * 18;

      scoredTg.push({ video: cand, score });
    }

    scoredTg.sort((a, b) => b.score - a.score);

    // Case A: Enough Telegram videos exist to fill this entire page
    if (scoredTg.length >= endIdx) {
      return scoredTg.slice(startIdx, endIdx).map((s) => s.video);
    }

    // Case B: Partial Telegram videos remain on this page -> show remaining Telegram videos first,
    // then fill remaining slots with most resembling external videos
    const tgSlice =
      startIdx < scoredTg.length ? scoredTg.slice(startIdx).map((s) => s.video) : [];
    const externalOffsetCount = Math.max(0, startIdx - scoredTg.length);
    const neededExternal = safePerPage - tgSlice.length;
    const extPage = Math.floor(externalOffsetCount / safePerPage) + 1;

    const externalSimilar = (await getSimilarIndianVideos(
      clickedTitle,
      clickedKeywords,
      excludeId,
      extPage,
      neededExternal + 10
    )) as UnifiedVideo[];

    const seenIds = new Set<string>([excludeId, ...tgSlice.map((v) => v.id)]);
    const combined: UnifiedVideo[] = [...tgSlice];
    for (const ext of externalSimilar) {
      if (!ext?.id || seenIds.has(ext.id)) continue;
      seenIds.add(ext.id);
      combined.push(ext);
      if (combined.length >= safePerPage) break;
    }

    return combined.slice(0, safePerPage);
  }

  return (await getSimilarIndianVideos(
    clickedTitle,
    clickedKeywords,
    excludeId,
    safePage,
    safePerPage
  )) as UnifiedVideo[];
}
