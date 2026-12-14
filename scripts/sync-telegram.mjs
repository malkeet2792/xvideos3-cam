import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { exec } from 'node:child_process';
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

export function sanitizeCaption(rawCaption) {
  const clean = (rawCaption || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/@\w+/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length >= 12 && clean.split(/\s+/).length >= 2 ? clean.slice(0, 130) : '';
}

export function cleanVideoTitle(rawCaption, rawFileName, msgId, groupCaption = '', partNum = 0) {
  const cleanCaption = sanitizeCaption(rawCaption);
  if (cleanCaption) {
    return partNum > 0 ? `${cleanCaption} (Part ${partNum})`.slice(0, 140) : cleanCaption;
  }

  if (groupCaption) {
    return partNum > 0 ? `${groupCaption} (Part ${partNum})`.slice(0, 140) : groupCaption;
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
    .filter(
      (w) =>
        w.length >= 3 &&
        !/^\d+$/.test(w) &&
        !['clip', 'video', 'exclusive', 'part', 'the', 'and', 'for', 'with'].includes(w)
    );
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

export async function deleteMsgIdsFromSite(msgIds) {
  const cleanIds = Array.from(new Set(msgIds.map(Number).filter((n) => Number.isInteger(n) && n > 0)));
  if (cleanIds.length === 0) return 0;

  const chunkSize = 150;
  for (let i = 0; i < cleanIds.length; i += chunkSize) {
    const chunk = cleanIds.slice(i, i + chunkSize);
    await fetch(`${supabaseUrl}/rest/v1/telegram_videos?msg_id=in.(${chunk.join(',')})`, {
      method: 'DELETE',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Prefer: 'return=minimal',
      },
    });
    for (const id of chunk) {
      try {
        await fsp.unlink(path.join(THUMB_CACHE_DIR, `${id}.jpg`));
      } catch {}
    }
  }
  return cleanIds.length;
}

export function reloadWebCache() {
  exec('pm2 restart indiansexvideo', () => {});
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

async function fetchExistingRows() {
  const rows = [];
  try {
    for (let offset = 0; offset < 25000; offset += 2000) {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/telegram_videos?select=msg_id,title,length_sec&order=msg_id.desc&limit=2000&offset=${offset}`,
        { headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` } }
      );
      if (!res.ok) break;
      const batch = await res.json();
      if (!Array.isArray(batch) || batch.length === 0) break;
      rows.push(...batch);
      if (batch.length < 2000) break;
    }
  } catch {}
  return rows;
}

async function main() {
  const isFull = process.argv.includes('--full') || process.argv.includes('--prune');
  const scanLimit = isFull ? 15000 : 1500;
  const existingRows = await fetchExistingRows();
  const existingIds = new Set(existingRows.map((r) => Number(r.msg_id)));

  const client = new TelegramClient(new StringSession(sessionStr), apiId, apiHash, {
    connectionRetries: 5,
  });
  await client.connect();

  const videoMsgs = [];
  const groupCaptions = new Map();
  const groupCounts = new Map();
  let scannedMessages = 0;

  for await (const msg of client.iterMessages(channelId, { limit: scanLimit })) {
    scannedMessages++;
    if (!msg || !msg.media) continue;
    const gid = msg.groupedId ? String(msg.groupedId) : '';
    const cap = sanitizeCaption(msg.message);
    if (gid && cap && !groupCaptions.has(gid)) {
      groupCaptions.set(gid, cap);
    }

    const doc = msg.media.document;
    const mime = doc?.mimeType || '';
    const isVideo = Boolean(msg.video) || mime.startsWith('video/');
    if (!isVideo) continue;

    videoMsgs.push(msg);
    if (gid) groupCounts.set(gid, (groupCounts.get(gid) || 0) + 1);
  }

  // Keep newest copy when identical video file (same byte size + duration) is uploaded multiple times
  const seenFileSignatures = new Set();
  const seenTitles = new Set();
  const uniqueVideoMsgs = [];
  const duplicateMsgIds = [];

  for (const msg of videoMsgs) {
    const doc = msg.media.document;
    const fileSize = Number(doc?.size || 0);
    let durationSec = 0;
    if (Array.isArray(doc?.attributes)) {
      for (const attr of doc.attributes) {
        if (typeof attr.duration === 'number') durationSec = Math.round(attr.duration);
      }
    }
    const sig = fileSize > 0 && durationSec > 0 ? `${fileSize}:${durationSec}` : '';
    if (sig && seenFileSignatures.has(sig)) {
      duplicateMsgIds.push(Number(msg.id));
      continue;
    }
    if (sig) seenFileSignatures.add(sig);
    uniqueVideoMsgs.push(msg);
  }

  // Sort oldest-to-newest so Part 1, Part 2 match upload order
  const chronological = [...uniqueVideoMsgs].reverse();
  const groupPartSeen = new Map();
  const rows = [];
  const newlyAddedUrls = [];
  const pendingThumbJobs = [];
  const liveTelegramIds = new Set();

  for (const msg of chronological) {
    const doc = msg.media.document;
    let durationSec = 0;
    let fileName = '';
    if (Array.isArray(doc?.attributes)) {
      for (const attr of doc.attributes) {
        if (typeof attr.duration === 'number') durationSec = Math.round(attr.duration);
        if (typeof attr.fileName === 'string') fileName = attr.fileName;
      }
    }

    const msgId = Number(msg.id);
    const gid = msg.groupedId ? String(msg.groupedId) : '';
    const sharedCap = gid ? groupCaptions.get(gid) || '' : '';
    const totalInGroup = gid ? groupCounts.get(gid) || 1 : 1;

    let partNum = 0;
    if (gid && sharedCap && totalInGroup > 1) {
      partNum = (groupPartSeen.get(gid) || 0) + 1;
      groupPartSeen.set(gid, partNum);
    }

    const title = cleanVideoTitle(msg.message, fileName, msgId, sharedCap, partNum);
    const titleKey = !title.startsWith('Exclusive Indian Desi Viral Clip #')
      ? `${title.toLowerCase().trim()}:${durationSec}`
      : '';
    if (titleKey && seenTitles.has(titleKey)) {
      duplicateMsgIds.push(msgId);
      continue;
    }
    if (titleKey) seenTitles.add(titleKey);

    liveTelegramIds.add(msgId);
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

  // Identify videos in Supabase that were deleted from Telegram (or are duplicates)
  const staleIds = [...duplicateMsgIds];
  if (scannedMessages > 0) {
    const oldestScannedId = videoMsgs.length > 0 ? Math.min(...videoMsgs.map((m) => Number(m.id))) : 0;
    for (const oldId of existingIds) {
      if ((isFull || oldId >= oldestScannedId) && !liveTelegramIds.has(oldId)) {
        staleIds.push(oldId);
      }
    }
  }

  const deletedCount = await deleteMsgIdsFromSite(staleIds);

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

  console.log(
    `Refresh complete: ${rows.length} active Telegram videos kept, ${deletedCount} deleted/duplicate removed, ${newlyAddedUrls.length} new, ${cachedThumbs} thumbs cached.`
  );

  if (deletedCount > 0 || newlyAddedUrls.length > 0) {
    reloadWebCache();
  }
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
