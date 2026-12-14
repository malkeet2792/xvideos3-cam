import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions/index.js';

const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const apiId = Number(process.env.TELEGRAM_API_ID);
const apiHash = process.env.TELEGRAM_API_HASH;
const sessionStr = process.env.TELEGRAM_SESSION;
const channelId = process.env.TELEGRAM_CHANNEL_ID;
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const siteOrigin = (process.env.NEXT_PUBLIC_SITE_URL || 'https://indiansexvideo.tv').replace(/\/$/, '');
const THUMB_CACHE_DIR = '/tmp/tg-thumbs';

if (!apiId || !apiHash || !sessionStr || !channelId || !supabaseUrl || !supabaseKey) {
  console.error('Missing required env vars for Telegram sync.');
  process.exit(1);
}

const JUNK_NAME_RE =
  /^(vid|img|mov|pxl|dsc|mvi|wa|tg|video|clip|file|media|screen[_\s-]*recording|whatsapp[_\s-]*video|telegram)[_\s-]*[\d_-]*$/i;

export function cleanVideoTitle(rawCaption, rawFileName, msgId) {
  const cleanCaption = (rawCaption || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/@\w+/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleanCaption.length >= 12 && cleanCaption.split(/\s+/).length >= 2) {
    return cleanCaption.slice(0, 140);
  }

  const baseName = (rawFileName || '')
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const isJunkFile =
    !baseName ||
    baseName.length < 10 ||
    JUNK_NAME_RE.test(baseName) ||
    /^[0-9a-f]{16,}$/i.test(baseName.replace(/\s+/g, ''));

  if (!isJunkFile) {
    const titled = baseName.replace(/\b\w/g, (c) => c.toUpperCase());
    if (titled.length >= 12 && titled.split(/\s+/).length >= 2) {
      return titled.slice(0, 140);
    }
  }

  return `Exclusive Indian Desi Viral Clip #${msgId}`;
}

export function extractKeywords(title) {
  const baseTags = ['indian', 'desi', 'viral mms', 'indian amateur', 'hindi'];
  const words = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !/^\d+$/.test(w) && !['clip', 'video', 'exclusive', 'the', 'and', 'for', 'with'].includes(w));
  return Array.from(new Set([...words.slice(0, 6), ...baseTags])).join(', ');
}

export async function saveThumbToDisk(client, msg, msgId) {
  const filePath = path.join(THUMB_CACHE_DIR, `${msgId}.jpg`);
  if (fs.existsSync(filePath)) return false;
  try {
    let thumbBuffer = await client.downloadMedia(msg.media, { thumb: 1 });
    if (!thumbBuffer || (Buffer.isBuffer(thumbBuffer) && thumbBuffer.length === 0)) {
      thumbBuffer = await client.downloadMedia(msg.media, { thumb: 0 });
    }
    if (Buffer.isBuffer(thumbBuffer) && thumbBuffer.length > 0) {
      await fsp.mkdir(THUMB_CACHE_DIR, { recursive: true });
      await fsp.writeFile(filePath, thumbBuffer);
      return true;
    }
  } catch {}
  return false;
}

export async function upsertRowsInChunks(rows) {
  const chunkSize = 200;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const res = await fetch(`${supabaseUrl}/rest/v1/telegram_videos?on_conflict=msg_id`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(chunk),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Supabase upsert failed (${res.status}): ${errText}`);
    }
  }
}

export async function pingIndexNow(newUrls) {
  if (!newUrls.length) return;
  try {
    const res = await fetch(`${siteOrigin}/api/indexnow`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: newUrls.slice(0, 500) }),
    });
    console.log(`IndexNow ping (${Math.min(newUrls.length, 500)} URLs): HTTP ${res.status}`);
  } catch (err) {
    console.warn('IndexNow ping skipped:', err?.message || err);
  }
}

async function fetchExistingMsgIds() {
  const ids = new Set();
  try {
    for (let offset = 0; offset < 25000; offset += 2000) {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/telegram_videos?select=msg_id&order=msg_id.desc&limit=2000&offset=${offset}`,
        { headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` } }
      );
      if (!res.ok) break;
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) break;
      for (const r of rows) ids.add(Number(r.msg_id));
      if (rows.length < 2000) break;
    }
  } catch {}
  return ids;
}

async function main() {
  const isFull = process.argv.includes('--full');
  const scanLimit = isFull ? 10000 : 1200;
  const existingIds = await fetchExistingMsgIds();
  const client = new TelegramClient(new StringSession(sessionStr), apiId, apiHash, {
    connectionRetries: 5,
  });
  await client.connect();

  const rows = [];
  const newlyAddedUrls = [];
  const pendingThumbJobs = [];

  for await (const msg of client.iterMessages(channelId, { limit: scanLimit })) {
    if (!msg || !msg.media) continue;
    const doc = msg.media.document;
    const mime = doc?.mimeType || '';
    const isVideo = Boolean(msg.video) || mime.startsWith('video/');
    if (!isVideo) continue;

    let durationSec = 0;
    let fileName = '';
    if (Array.isArray(doc?.attributes)) {
      for (const attr of doc.attributes) {
        if (typeof attr.duration === 'number') durationSec = Math.round(attr.duration);
        if (typeof attr.fileName === 'string') fileName = attr.fileName;
      }
    }

    const msgId = Number(msg.id);
    const title = cleanVideoTitle(msg.message, fileName, msgId);
    const keywords = extractKeywords(title);

    rows.push({
      msg_id: msgId,
      title,
      keywords,
      length_sec: durationSec,
      created_at: msg.date ? new Date(msg.date * 1000).toISOString() : new Date().toISOString(),
    });

    if (!existingIds.has(msgId)) {
      newlyAddedUrls.push(`${siteOrigin}/watch/tg-${msgId}`);
    }

    if (!fs.existsSync(path.join(THUMB_CACHE_DIR, `${msgId}.jpg`))) {
      pendingThumbJobs.push({ msg, msgId });
    }
  }

  if (rows.length > 0) {
    await upsertRowsInChunks(rows);
  }

  let cachedThumbs = 0;
  for (let i = 0; i < pendingThumbJobs.length; i += 4) {
    const batch = pendingThumbJobs.slice(i, i + 4);
    const results = await Promise.all(
      batch.map(({ msg, msgId }) => saveThumbToDisk(client, msg, msgId))
    );
    cachedThumbs += results.filter(Boolean).length;
  }

  console.log(`Synced ${rows.length} Telegram videos (${newlyAddedUrls.length} new, ${cachedThumbs} thumbs cached on Oracle).`);
  if (newlyAddedUrls.length > 0) {
    await pingIndexNow(newlyAddedUrls);
  }

  await client.disconnect();
  process.exit(0);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
