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

export async function fetchTelegramVideos(limit: number = 24, offset: number = 0): Promise<UnifiedVideo[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  try {
    const res = await fetch(
      `${url}/rest/v1/telegram_videos?select=*&order=msg_id.desc&limit=${limit}&offset=${Math.max(0, offset)}`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        next: { revalidate: 60 },
      }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as TelegramVideoRow[];
    return Array.isArray(rows) ? rows.map(mapTelegramRowToVideo) : [];
  } catch {
    return [];
  }
}

export async function fetchTelegramVideoById(rawId: string): Promise<UnifiedVideo | null> {
  if (!rawId.startsWith('tg-')) return null;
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
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as TelegramVideoRow[];
    return rows?.[0] ? mapTelegramRowToVideo(rows[0]) : null;
  } catch {
    return null;
  }
}
