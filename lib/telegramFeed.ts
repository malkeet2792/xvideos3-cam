import * as LRUModule from 'lru-cache';
const LRUCache = (LRUModule as unknown as { LRUCache?: typeof LRUModule.LRUCache; default?: typeof LRUModule.LRUCache }).LRUCache || (LRUModule as unknown as { default?: typeof LRUModule.LRUCache }).default!;
import type { UnifiedVideo } from './keywordFeed';

export interface TelegramVideoRow {
  msg_id: number;
  title: string;
  keywords?: string;
  length_sec?: number;
  views?: number;
  rate?: string;
  created_at?: string;
}

const feedCache = new LRUCache<string, UnifiedVideo[]>({
  max: 250,
  ttl: 1000 * 60 * 3, // 3 minutes in-memory millisecond cache
});

const singleVideoCache = new LRUCache<string, UnifiedVideo>({
  max: 2000,
  ttl: 1000 * 60 * 10, // 10 minutes
});

function formatMins(sec?: number): string {
  const s = Number(sec || 0);
  if (s <= 0) return '1:00';
  const mins = Math.floor(s / 60);
  const rem = Math.floor(s % 60);
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export function mapTelegramRowToVideo(row: TelegramVideoRow): UnifiedVideo {
  const thumb = `/api/tg-thumb/${row.msg_id}`;
  return {
    id: `tg-${row.msg_id}`,
    title: row.title,
    default_thumb: { src: thumb },
    thumbs: [{ src: thumb, width: 640, height: 360 }],
    length_sec: row.length_sec || 0,
    length_min: formatMins(row.length_sec),
    views: row.views ?? 120,
    rate: row.rate || '95%',
    keywords: row.keywords || 'indian, desi, viral mms',
    added: row.created_at || new Date().toISOString(),
    embed: `/api/tg-stream/${row.msg_id}`,
  } as UnifiedVideo;
}

export async function fetchTelegramVideos(limit: number = 30, offset: number = 0): Promise<UnifiedVideo[]> {
  const safeLimit = Math.max(1, limit);
  const safeOffset = Math.max(0, offset);
  const cacheKey = `feed:${safeLimit}:${safeOffset}`;
  const hit = feedCache.get(cacheKey);
  if (hit) return hit;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  try {
    const res = await fetch(
      `${url}/rest/v1/telegram_videos?select=*&order=msg_id.desc&limit=${safeLimit}&offset=${safeOffset}`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(2500),
      }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as TelegramVideoRow[];
    const mapped = Array.isArray(rows) ? rows.map(mapTelegramRowToVideo) : [];
    if (mapped.length > 0) {
      feedCache.set(cacheKey, mapped);
      for (const item of mapped) singleVideoCache.set(item.id, item);
    }
    return mapped;
  } catch {
    return [];
  }
}

export async function searchTelegramVideos(query: string, limit: number = 30, offset: number = 0): Promise<UnifiedVideo[]> {
  const clean = query.trim();
  if (!clean) return fetchTelegramVideos(limit, offset);

  const cacheKey = `search:${clean.toLowerCase()}:${limit}:${offset}`;
  const hit = feedCache.get(cacheKey);
  if (hit) return hit;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  const term = clean.replace(/[%(),]/g, ' ').trim();
  if (!term) return [];

  try {
    const res = await fetch(
      `${url}/rest/v1/telegram_videos?select=*&or=(title.ilike.*${encodeURIComponent(term)}*,keywords.ilike.*${encodeURIComponent(term)}*)&order=msg_id.desc&limit=${limit}&offset=${Math.max(0, offset)}`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(2500),
      }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as TelegramVideoRow[];
    const mapped = Array.isArray(rows) ? rows.map(mapTelegramRowToVideo) : [];
    if (mapped.length > 0) feedCache.set(cacheKey, mapped);
    return mapped;
  } catch {
    return [];
  }
}

export async function fetchTelegramVideoById(rawId: string): Promise<UnifiedVideo | null> {
  if (!rawId.startsWith('tg-')) return null;
  const cached = singleVideoCache.get(rawId);
  if (cached) return cached;

  const msgId = Number(rawId.slice(3));
  if (!Number.isInteger(msgId) || msgId <= 0) return null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  try {
    const res = await fetch(
      `${url}/rest/v1/telegram_videos?select=*&msg_id=eq.${msgId}&limit=1`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(2500),
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as TelegramVideoRow[];
    const video = rows?.[0] ? mapTelegramRowToVideo(rows[0]) : null;
    if (video) singleVideoCache.set(rawId, video);
    return video;
  } catch {
    return null;
  }
}


export async function fetchAllTelegramPool(maxItems: number = 1500): Promise<UnifiedVideo[]> {
  const cacheKey = `all_pool:${maxItems}`;
  const hit = feedCache.get(cacheKey);
  if (hit) return hit;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  const collected: UnifiedVideo[] = [];
  const pageSize = 1000;

  try {
    for (let offset = 0; offset < maxItems; offset += pageSize) {
      const batchLimit = Math.min(pageSize, maxItems - offset);
      const res = await fetch(
        `${url}/rest/v1/telegram_videos?select=*&order=msg_id.desc&limit=${batchLimit}&offset=${offset}`,
        {
          headers: { apikey: key, Authorization: `Bearer ${key}` },
          next: { revalidate: 120 },
          signal: AbortSignal.timeout(3000),
        }
      );
      if (!res.ok) break;
      const rows = (await res.json()) as TelegramVideoRow[];
      if (!Array.isArray(rows) || rows.length === 0) break;
      for (const r of rows) {
        const mapped = mapTelegramRowToVideo(r);
        collected.push(mapped);
        singleVideoCache.set(mapped.id, mapped);
      }
      if (rows.length < batchLimit) break;
    }
    if (collected.length > 0) {
      feedCache.set(cacheKey, collected);
    }
    return collected;
  } catch {
    return collected;
  }
}
