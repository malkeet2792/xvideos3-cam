import fs from 'node:fs';
import path from 'node:path';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions/index.js';
import {
  cleanVideoTitle,
  extractKeywords,
  saveThumbToDisk,
  upsertRowsInChunks,
  pingIndexNow,
} from './sync-telegram.mjs';

const apiId = Number(process.env.TELEGRAM_API_ID);
const apiHash = process.env.TELEGRAM_API_HASH;
const sessionStr = process.env.TELEGRAM_SESSION;
const rawChannelId = String(process.env.TELEGRAM_CHANNEL_ID || '').trim();
const strippedChannelId = rawChannelId.replace(/^-100/, '');
const siteOrigin = (process.env.NEXT_PUBLIC_SITE_URL || 'https://indiansexvideo.tv').replace(/\/$/, '');

async function startWatcher() {
  const client = new TelegramClient(new StringSession(sessionStr), apiId, apiHash, {
    connectionRetries: 10,
  });
  await client.connect();
  console.log(`[tg-watcher] Listening for instant uploads on ${rawChannelId}...`);

  client.addEventHandler(async (event) => {
    try {
      const msg = event?.message;
      if (!msg || !msg.media) return;

      const chatStr = String(msg.chatId ?? '');
      const peerChannelStr = String(msg.peerId?.channelId ?? '');
      if (chatStr !== rawChannelId && peerChannelStr !== strippedChannelId) return;

      const doc = msg.media.document;
      const mime = doc?.mimeType || '';
      const isVideo = Boolean(msg.video) || mime.startsWith('video/');
      if (!isVideo) return;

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

      console.log(`[tg-watcher] Instantly published & cached thumb for tg-${msgId}: ${title}`);
      await pingIndexNow([`${siteOrigin}/watch/tg-${msgId}`]);
    } catch (err) {
      console.error('[tg-watcher] Event error:', err?.message || err);
    }
  });
}

startWatcher().catch((err) => {
  console.error('[tg-watcher] Fatal error:', err);
  process.exit(1);
});
