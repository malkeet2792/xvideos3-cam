import { fetchTelegramVideos } from './telegramFeed';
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
  const seed = getHourlySeed();
  const safePage = Math.max(1, page);

  const primaryTarget =
    WEBSITE_TARGET_KEYWORDS[(seed + safePage - 1) % WEBSITE_TARGET_KEYWORDS.length];
  const secondaryTarget =
    WEBSITE_TARGET_KEYWORDS[(seed + safePage + 4) % WEBSITE_TARGET_KEYWORDS.length];

  const [batch1, batch2] = await Promise.all([
    searchUnifiedVideos(primaryTarget, safePage, 20, ''),
    searchUnifiedVideos(secondaryTarget, Math.max(1, Math.ceil(safePage / 2)), 16, ''),
  ]);

  const seenIds = new Set<string>();
  const pool: UnifiedVideo[] = [];

  const tgLimit = 15;
  const tgOffset = (safePage - 1) * tgLimit;
  const tgVideos = await fetchTelegramVideos(tgLimit, tgOffset);
  for (const tg of tgVideos) {
    if (!seenIds.has(tg.id)) {
      seenIds.add(tg.id);
      pool.push(tg);
    }
  }
  if (safePage === 1) {
    for (const p of getPinnedVideos()) {
      if (!seenIds.has(p.id)) {
        seenIds.add(p.id);
        pool.push(p);
      }
    }
  }

  const maxLen = Math.max(batch1.length, batch2.length);
  for (let i = 0; i < maxLen; i++) {
    for (const batch of [batch1, batch2]) {
      const item = batch[i];
      if (!item?.id || seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      pool.push(item);
    }
  }

  return pool.slice(0, perPage);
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

export async function getRelevantWatchVideos(
  clickedTitle: string,
  clickedKeywords: string = '',
  excludeId: string = '',
  page: number = 1,
  perPage: number = 25
): Promise<UnifiedVideo[]> {
  return (await getSimilarIndianVideos(
    clickedTitle,
    clickedKeywords,
    excludeId,
    page,
    perPage
  )) as UnifiedVideo[];
}
