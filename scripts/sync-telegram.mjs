import fs from 'node:fs';
import path from 'node:path';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions/index.js';

// Load .env.local if present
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

if (!apiId || !apiHash || !sessionStr || !channelId || !supabaseUrl || !supabaseKey) {
  console.error('Missing required env vars for Telegram sync.');
  process.exit(1);
}

async function main() {
  const client = new TelegramClient(new StringSession(sessionStr), apiId, apiHash, {
    connectionRetries: 5,
  });
  await client.connect();

  const messages = await client.getMessages(channelId, { limit: 60 });
  const rows = [];

  for (const msg of messages) {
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

    const rawCaption = (msg.message || '').replace(/\s+/g, ' ').trim();
    const fallbackName = fileName
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[_-]+/g, ' ')
      .trim();
    const title = (rawCaption || fallbackName || `Desi Viral Video #${msg.id}`).slice(0, 140);

    rows.push({
      msg_id: Number(msg.id),
      title,
      keywords: 'indian, desi, viral mms, exclusive',
      length_sec: durationSec,
      created_at: msg.date ? new Date(msg.date * 1000).toISOString() : new Date().toISOString(),
    });
  }

  if (rows.length > 0) {
    const res = await fetch(`${supabaseUrl}/rest/v1/telegram_videos?on_conflict=msg_id`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(rows),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Supabase upsert failed (${res.status}): ${errText}`);
    }
  }

  console.log(`Synced ${rows.length} Telegram videos to Supabase.`);
  await client.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
