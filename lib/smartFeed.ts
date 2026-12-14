import { BLOCKED_VIDEO_IDS } from "../lib/blockedVideos";
import { fetchLearnedSearchVideos, fetchLearnedCoWatchVideos } from '../app/lib/clickLearning';
import { searchUnifiedVideos } from './keywordFeed';
import { HOMEPAGE_CATEGORIES, NARROW_SEARCH_TERMS } from '../app/lib/seoData';

export interface FeedVideo {
  id: string;
  title: string;
  length_min?: string;
  views?: number;
  rate?: string;
  url?: string;
  embed?: string;
  default_thumb?: { src?: string };
  thumbs?: Array<{ src?: string }>;
  keywords?: string;
  [key: string]: unknown;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'into', 'video', 'videos', 'full',
  'hd', '4k', '1080p', 'new', 'hot', 'free', 'watch', 'online', 'having',
  'gets', 'get', 'her', 'his', 'she', 'him', 'they', 'them', 'this', 'that',
  'in', 'on', 'at', 'to', 'of', 'a', 'an', 'is', 'are', 'by', 'part',
  'clip', 'clips', 'scene', 'scenes', 'episode', 'porn', 'sex', 'xxx',
  '18+', '18', 'tube', 'hub', 'com', 'www',
]);

const REGIONAL_MODIFIERS = [
  'desi', 'indian', 'hindi', 'telugu', 'tamil', 'bengali', 'mallu', 'punjabi', 'pakistani', 'bollywood',
];

const NICHE_TOPICS = [
  'anal', 'bhabhi', 'aunty', 'blowjob', 'homemade', 'mms', 'teen', 'milf', 'wife', 'girlfriend',
  'couple', 'village', 'maid', 'threesome', 'lesbian', 'boobs', 'big ass', 'hardcore', 'outdoor',
  'public', 'teacher', 'student', 'saree', 'hotel', 'car', 'webcam', 'solo', 'masturbation', 'virgins',
  'cuckold', 'gangbang', 'deepthroat', 'doggy style', 'fingering', 'squirt', 'kiss', 'romance',
];

// Co-occurring topic clusters (Eporner-style collaborative similarity graph when primary matches run out)
const RELATED_TOPIC_CLUSTERS: Record<string, string[]> = {
  anal: ['big ass', 'hardcore', 'doggy style', 'doggystyle', 'ass fuck'],
  bhabhi: ['aunty', 'wife', 'homemade', 'saree', 'mms'],
  aunty: ['bhabhi', 'milf', 'wife', 'homemade', 'saree'],
  blowjob: ['deepthroat', 'cumshot', 'girlfriend', 'couple', 'amateur'],
  homemade: ['amateur', 'couple', 'mms', 'girlfriend', 'wife'],
  mms: ['viral', 'homemade', 'amateur', 'girlfriend', 'couple'],
  teen: ['girlfriend', 'student', 'amateur', 'couple', 'young'],
  milf: ['aunty', 'bhabhi', 'wife', 'mom', 'big boobs'],
  wife: ['bhabhi', 'aunty', 'cuckold', 'homemade', 'couple'],
  girlfriend: ['couple', 'homemade', 'amateur', 'blowjob', 'hotel'],
  village: ['outdoor', 'homemade', 'amateur', 'desi', 'couple'],
  maid: ['bhabhi', 'homemade', 'wife', 'aunty', 'indian'],
  threesome: ['gangbang', 'couple', 'hardcore', 'wife', 'lesbian'],
  boobs: ['big tits', 'milf', 'bhabhi', 'aunty', 'fingering'],
  'big ass': ['anal', 'doggy style', 'bhabhi', 'milf', 'hardcore'],
  hardcore: ['anal', 'rough', 'doggy style', 'threesome', 'couple'],
  outdoor: ['public', 'village', 'car', 'hotel', 'amateur'],
  saree: ['bhabhi', 'aunty', 'wife', 'homemade', 'indian'],
};

const INDIAN_FALLBACK_POOL: string[] = [
  ...HOMEPAGE_CATEGORIES.filter((c) => c !== '18+'),
  ...NARROW_SEARCH_TERMS,
];

function normalizeTitleKey(title: string): string {
  return (title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function extractMeaningfulWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));
}

function parseDurationMinutes(raw?: string | number): number {
  if (typeof raw === 'number') return raw > 60 ? raw / 60 : raw;
  const s = String(raw || '').trim();
  if (!s) return 0;
  const parts = s.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 60 + parts[1];
  if (parts.length === 2) return parts[0] + parts[1] / 60;
  return Number(s) || 0;
}

function scoreCandidateSimilarity(
  candidate: FeedVideo,
  primaryTopic: string,
  matchedRegion: string,
  referenceTokens: Set<string>,
  referenceMins: number
): number {
  const titleLower = (candidate.title || '').toLowerCase();
  const kwLower = (candidate.keywords || '').toLowerCase();
  const hay = `${titleLower} ${kwLower}`;

  let score = 0;

  // 1. Exact combined region + niche match (e.g., "desi anal")
  if (matchedRegion && primaryTopic && hay.includes(matchedRegion) && hay.includes(primaryTopic)) {
    score += 35;
  }

  // 2. Primary niche act match in title vs keywords
  if (primaryTopic) {
    if (titleLower.includes(primaryTopic)) score += 22;
    else if (kwLower.includes(primaryTopic)) score += 14;
  }

  // 3. Regional modifier match
  if (matchedRegion && hay.includes(matchedRegion)) {
    score += 10;
  }

  // 4. Shared token overlap (TF-IDF style entity similarity)
  const candWords = extractMeaningfulWords(hay);
  let overlapCount = 0;
  for (const w of candWords) {
    if (referenceTokens.has(w)) {
      overlapCount++;
      score += 4;
    }
  }
  if (overlapCount >= 3) score += 8;

  // 5. Duration proximity bonus (similar length videos rank slightly higher)
  if (referenceMins > 0) {
    const candMins = parseDurationMinutes(candidate.length_min);
    if (candMins > 0 && Math.abs(candMins - referenceMins) <= 4) {
      score += 3;
    }
  }

  return score;
}

function buildSearchWaterfallQueries(rawQuery: string): string[] {
  const clean = rawQuery.trim().toLowerCase();
  const words = extractMeaningfulWords(clean);
  const queries: string[] = [];

  if (clean) queries.push(clean);

  for (let i = 0; i < words.length - 1; i++) {
    queries.push(`${words[i]} ${words[i + 1]}`);
  }

  for (const w of words) {
    if (!['indian', 'desi'].includes(w)) {
      queries.push(w);
      queries.push(`desi ${w}`);
      queries.push(`indian ${w}`);
    }
  }

  for (const fallback of INDIAN_FALLBACK_POOL) {
    queries.push(fallback);
  }

  return Array.from(new Set(queries.map((q) => q.trim()).filter(Boolean)));
}

export async function searchSmartIndianVideos(
  rawQuery: string,
  page: number = 1,
  perPage: number = 30,
  excludeId: string = ''
): Promise<FeedVideo[]> {
  const clean = (rawQuery || 'indian desi').trim().toLowerCase();
  const waterfall = buildSearchWaterfallQueries(clean);
  const seenIds = new Set<string>(excludeId ? [excludeId] : []);
  const seenTitles = new Set<string>();
  const collected: FeedVideo[] = [];
  const targetTotal = page * perPage;
  const refTokens = new Set(extractMeaningfulWords(clean));

  if (page === 1) {
    const learnedHits = await fetchLearnedSearchVideos(clean, Math.min(8, perPage));
    for (const item of learnedHits) {
      if (!item?.id) continue;
      const tKey = normalizeTitleKey(item.title);
      if (seenIds.has(item.id) || (tKey && seenTitles.has(tKey))) continue;
      seenIds.add(item.id);
      if (tKey) seenTitles.add(tKey);
      collected.push(item as FeedVideo);
    }
  }

  for (let idx = 0; idx < waterfall.length && collected.length < targetTotal; idx++) {
    const term = waterfall[idx];
    const apiPage = idx === 0 ? page : Math.floor(idx / 4) + 1;
    const batch = (await searchUnifiedVideos(term, apiPage, perPage, '')) as FeedVideo[];

    // Score and sort first-tier matches so exact keyword hits always lead
    const orderedBatch =
      idx <= 1
        ? [...batch].sort(
            (a, b) =>
              scoreCandidateSimilarity(b, clean, '', refTokens, 0) -
              scoreCandidateSimilarity(a, clean, '', refTokens, 0)
          )
        : batch;

    for (const item of orderedBatch) {
      if (!item?.id) continue;
      const tKey = normalizeTitleKey(item.title);
      if (seenIds.has(item.id) || (tKey && seenTitles.has(tKey))) continue;
      seenIds.add(item.id);
      if (tKey) seenTitles.add(tKey);
      collected.push(item);
      if (collected.length >= targetTotal) break;
    }
  }

  const start = (page - 1) * perPage;
  return collected.slice(start, start + perPage);
}

/**
 * Eporner-Style 4-Layer Similar Videos Engine:
 * 1. Exact Niche + Region match (e.g., "desi anal" -> "desi anal", "anal" -> "anal")
 * 2. Weighted TF-IDF tag & duration similarity ranking
 * 3. Co-occurring cluster expansion when exact matches run out (seamless infinite loop)
 * 4. Strict cross-page ID + title deduplication
 */
export async function getSimilarIndianVideos(
  videoTitle: string,
  videoKeywords: string = '',
  excludeId: string = '',
  page: number = 1,
  perPage: number = 25,
  referenceDuration: string | number = ''
): Promise<FeedVideo[]> {
  const safePage = Math.max(1, page);
  const safePerPage = Math.max(1, perPage);
  const combinedText = `${videoTitle} ${videoKeywords}`.toLowerCase();

  // Extract regional modifier (e.g., "desi", "indian") and exact niche topic (e.g., "anal", "bhabhi")
  const matchedRegion =
    REGIONAL_MODIFIERS.find((r) => new RegExp(`\\b${r}\\b`, 'i').test(combinedText)) || '';

  const matchedTopics = NICHE_TOPICS.filter((t) =>
    new RegExp(`\\b${t.replace(/\s+/g, '\\s+')}\\b`, 'i').test(combinedText)
  );

  const meaningfulWords = extractMeaningfulWords(combinedText).filter(
    (w) => !REGIONAL_MODIFIERS.includes(w)
  );

  const primaryTopic = matchedTopics[0] || meaningfulWords[0] || 'desi mms';
  const secondaryTopic = matchedTopics[1] || meaningfulWords[1] || '';

  const referenceTokens = new Set<string>([
    ...extractMeaningfulWords(combinedText),
    ...matchedTopics,
  ]);
  const referenceMins = parseDurationMinutes(referenceDuration);

  // Build tiered query ladder tailored specifically to THIS video
  const queryLadder: string[] = [];

  // Tier 1: Exact combined region + primary niche (e.g., "desi anal")
  if (matchedRegion && primaryTopic && !primaryTopic.includes(matchedRegion)) {
    queryLadder.push(`${matchedRegion} ${primaryTopic}`);
    if (matchedRegion === 'desi') queryLadder.push(`indian ${primaryTopic}`);
    if (matchedRegion === 'indian') queryLadder.push(`desi ${primaryTopic}`);
  }

  // Tier 2: Pure primary niche (e.g., "anal")
  if (primaryTopic) {
    queryLadder.push(primaryTopic);
  }

  // Tier 3: Secondary niche & specific title entity combinations
  if (secondaryTopic) {
    if (matchedRegion && !secondaryTopic.includes(matchedRegion)) {
      queryLadder.push(`${matchedRegion} ${secondaryTopic}`);
    }
    queryLadder.push(secondaryTopic);
  }
  for (const w of meaningfulWords.slice(0, 4)) {
    queryLadder.push(matchedRegion ? `${matchedRegion} ${w}` : w);
    queryLadder.push(w);
  }

  // Tier 4: Co-occurring cluster neighbors (e.g., "anal" -> "big ass", "hardcore", "doggy style")
  const clusterNeighbors = RELATED_TOPIC_CLUSTERS[primaryTopic] || [];
  for (const neighbor of clusterNeighbors) {
    if (matchedRegion) queryLadder.push(`${matchedRegion} ${neighbor}`);
    queryLadder.push(neighbor);
  }

  // Tier 5: Broad regional / niche loop fallback so deeper pages never run empty
  if (matchedRegion) {
    queryLadder.push(`${matchedRegion} mms`, matchedRegion);
  }
  for (const fb of INDIAN_FALLBACK_POOL) {
    queryLadder.push(fb);
  }

  const uniqueQueries = Array.from(
    new Set(queryLadder.map((q) => q.trim().toLowerCase()).filter(Boolean))
  );

  const neededTotal = safePage * safePerPage;
  const seenIds = new Set<string>(excludeId ? [excludeId] : []);
  const seenTitles = new Set<string>(videoTitle ? [normalizeTitleKey(videoTitle)] : []);
  const collected: FeedVideo[] = [];

  if (safePage === 1 && excludeId) {
    const learnedCoWatch = await fetchLearnedCoWatchVideos(excludeId, Math.min(8, safePerPage));
    for (const item of learnedCoWatch) {
      if (!item?.id) continue;
      const tKey = normalizeTitleKey(item.title);
      if (seenIds.has(item.id) || (tKey && seenTitles.has(tKey))) continue;
      seenIds.add(item.id);
      if (tKey) seenTitles.add(tKey);
      collected.push(item as FeedVideo);
    }
  }

  for (let qIdx = 0; qIdx < uniqueQueries.length && collected.length < neededTotal; qIdx++) {
    const term = uniqueQueries[qIdx];
    const maxPagesForTier = qIdx <= 1 ? Math.min(3, safePage + 1) : 2;

    for (let upPage = 1; upPage <= maxPagesForTier && collected.length < neededTotal; upPage++) {
      const batch = (await searchUnifiedVideos(term, upPage, 35, '')) as FeedVideo[];
      if (!batch || batch.length === 0) break;

      // Score and sort candidates within each tier by similarity to the currently playing video
      const scoredBatch = [...batch].sort(
        (a, b) =>
          scoreCandidateSimilarity(b, primaryTopic, matchedRegion, referenceTokens, referenceMins) -
          scoreCandidateSimilarity(a, primaryTopic, matchedRegion, referenceTokens, referenceMins)
      );

      let addedCount = 0;
      for (const item of scoredBatch) {
        if (!item?.id) continue;
        const tKey = normalizeTitleKey(item.title);
        if (seenIds.has(item.id) || (tKey && seenTitles.has(tKey))) continue;
        seenIds.add(item.id);
        if (tKey) seenTitles.add(tKey);
        collected.push(item);
        addedCount++;
        if (collected.length >= neededTotal) break;
      }

      if (addedCount === 0) break;
    }
  }

  const startIdx = (safePage - 1) * safePerPage;
  return collected.slice(startIdx, startIdx + safePerPage);
}
