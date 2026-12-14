import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions/index.js';
import { NewMessage } from 'telegram/events/index.js';
import { DeletedMessage } from 'telegram/events/DeletedMessage.js';
import {
  sanitizeCaption,
  cleanVideoTitle,
  extractKeywords,
  saveThumbToDisk,
  upsertRowsInChunks,
  deleteMsgIdsFromSite,
  reloadWebCache,
  pingIndexNow,
} from './sync-telegram.mjs';

const apiId = Number(process.env.TELEGRAM_API_ID);
const apiHash = process.env.TELEGRAM_API_HASH;
const sessionStr = process.env.TELEGRAM_SESSION;
const rawChannelId = String(process.env.TELEGRAM_CHANNEL_ID || '').trim();
const siteOrigin = (process.env.NEXT_PUBLIC_SITE_URL || 'https://indiansexvideo.tv').replace(/\/$/, '');

const albumBuffers = new Map();
const recentSignatures = new Set();

function getMsgSignature(msg) {
  const doc = msg?.media?.document;
  const fileSize = Number(doc?.size || 0);
  let durationSec = 0;
  if (Array.isArray(doc?.attributes)) {
    for (const attr of doc.attributes) {
      if (typeof attr.duration === 'number') durationSec = Math.round(attr.duration);
    }
  }
  return fileSize > 0 && durationSec > 0 ? `${fileSize}:${durationSec}` : '';
}

async function flushAlbum(client, gid) {
  const entry = albumBuffers.get(gid);
  albumBuffers.delete(gid);
  if (!entry || entry.videos.length === 0) return;

  entry.videos.sort((a, b) => Number(a.id) - Number(b.id));
  const sharedCap = entry.caption;
  const isMulti = entry.videos.length > 1 && Boolean(sharedCap);

  const rows = [];
  const urls = [];

  for (let i = 0; i < entry.videos.length; i++) {
    const msg = entry.videos[i];
    const sig = getMsgSignature(msg);
    if (sig && recentSignatures.has(sig)) {
      console.log(`[tg-watcher] Skipped duplicate video tg-${msg.id}`);
      continue;
    }
    if (sig) recentSignatures.add(sig);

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
    const partNum = isMulti ? i + 1 : 0;
    const title = cleanVideoTitle(msg.message, fileName, msgId, sharedCap, partNum);
    const keywords = extractKeywords(title);

    await saveThumbToDisk(client, msg, msgId);
    rows.push({
      msg_id: msgId,
      title,
      keywords,
      length_sec: durationSec,
      created_at: msg.date ? new Date(msg.date * 1000).toISOString() : new Date().toISOString(),
    });
    urls.push(`${siteOrigin}/watch/tg-${msgId}`);
  }

  if (rows.length > 0) {
    await upsertRowsInChunks(rows);
    reloadWebCache();
    console.log(`[tg-watcher] Published album (${rows.length} videos): "${sharedCap || 'untitled'}"`);
    await pingIndexNow(urls);
  }
}

async function startWatcher() {
  const client = new TelegramClient(new StringSession(sessionStr), apiId, apiHash, {
    connectionRetries: 15,
  });
  await client.connect();

  const targetEntity = await client.getEntity(rawChannelId);
  const targetBareId = String(targetEntity.id).replace(/^-100/, '');
  const targetFullId = `-100${targetBareId}`;
  console.log(`[tg-watcher] Connected & watching channel ${targetFullId} (${rawChannelId})...`);

  // Instant removal when videos are deleted in Telegram
  client.addEventHandler(async (event) => {
    try {
      const deletedIds = Array.isArray(event?.deletedIds) ? event.deletedIds : [];
      if (deletedIds.length === 0) return;
      const peerBare = String(event?.peer?.channelId ?? event?.chatId ?? '').replace(/^-100/, '');
      if (peerBare && peerBare !== targetBareId) return;

      const removed = await deleteMsgIdsFromSite(deletedIds);
      if (removed > 0) {
        reloadWebCache();
        console.log(`[tg-watcher] Deleted ${removed} removed Telegram video(s) from website: ${deletedIds.join(', ')}`);
      }
    } catch (err) {
      console.error('[tg-watcher] Delete handler error:', err?.message || err);
    }
  }, new DeletedMessage({}));

  // Instant publish when new videos are uploaded in Telegram
  client.addEventHandler(async (event) => {
    try {
      const msg = event?.message;
      if (!msg || !msg.media) return;

      const chatStr = String(msg.chatId ?? '');
      const peerChannelStr = String(msg.peerId?.channelId ?? '').replace(/^-100/, '');
      if (chatStr !== targetFullId && chatStr !== targetBareId && peerChannelStr !== targetBareId) {
        return;
      }

      const gid = msg.groupedId ? String(msg.groupedId) : '';
      const cap = sanitizeCaption(msg.message);

      const doc = msg.media.document;
      const mime = doc?.mimeType || '';
      const isVideo = Boolean(msg.video) || mime.startsWith('video/');

      if (gid) {
        let entry = albumBuffers.get(gid);
        if (!entry) {
          entry = { caption: '', videos: [], timer: null };
          albumBuffers.set(gid, entry);
        }
        if (cap && !entry.caption) entry.caption = cap;
        if (isVideo) entry.videos.push(msg);

        if (entry.timer) clearTimeout(entry.timer);
        entry.timer = setTimeout(() => {
          flushAlbum(client, gid).catch((err) =>
            console.error('[tg-watcher] Album flush error:', err?.message || err)
          );
        }, 800);
        return;
      }

      if (!isVideo) return;

      const sig = getMsgSignature(msg);
      if (sig && recentSignatures.has(sig)) {
        console.log(`[tg-watcher] Skipped duplicate video tg-${msg.id}`);
        return;
      }
      if (sig) recentSignatures.add(sig);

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

      await Promise.all([
        saveThumbToDisk(client, msg, msgId),
        upsertRowsInChunks([
          {
            msg_id: msgId,
            title,
            keywords,
            length_sec: durationSec,
            created_at: msg.date ? new Date(msg.date * 1000).toISOString() : new Date().toISOString(),
          },
        ]),
      ]);

      reloadWebCache();
      console.log(`[tg-watcher] Instantly published & cached thumb for tg-${msgId}: ${title}`);
      await pingIndexNow([`${siteOrigin}/watch/tg-${msgId}`]);
    } catch (err) {
      console.error('[tg-watcher] Event error:', err?.message || err);
    }
  }, new NewMessage({}));
}

startWatcher().catch((err) => {
  console.error('[tg-watcher] Fatal error:', err);
  process.exit(1);
});
