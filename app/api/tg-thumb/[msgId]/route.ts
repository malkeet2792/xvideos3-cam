import { NextRequest } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { getTelegramClient, getTelegramChannelPeer } from "../../../../lib/telegramClient";

export const runtime = "nodejs";
export const revalidate = 86400;

const CACHE_DIR = "/tmp/tg-thumbs";
const inFlight = new Map<number, Promise<Buffer | null>>();
let activeDownloads = 0;
const waitQueue: Array<() => void> = [];

function acquireSlot(): Promise<void> {
  if (activeDownloads < 3) {
    activeDownloads++;
    return Promise.resolve();
  }
  return new Promise((resolve) => waitQueue.push(resolve));
}

function releaseSlot() {
  const next = waitQueue.shift();
  if (next) next();
  else activeDownloads = Math.max(0, activeDownloads - 1);
}

async function getCachedThumb(numericId: number): Promise<Buffer | null> {
  const filePath = path.join(CACHE_DIR, `${numericId}.jpg`);
  try {
    const existing = await fs.readFile(filePath);
    if (existing.length > 0) return existing;
  } catch {}

  const existingPromise = inFlight.get(numericId);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    await acquireSlot();
    try {
      try {
        const recheck = await fs.readFile(filePath);
        if (recheck.length > 0) return recheck;
      } catch {}

      const client = await getTelegramClient();
      const channelId = getTelegramChannelPeer();
      const messages = await client.getMessages(channelId, { ids: [numericId] });
      const message = messages?.[0];
      if (!message || !message.media) return null;

      let thumbBuffer = await client.downloadMedia(message.media, { thumb: 1 });
      if (!thumbBuffer || (Buffer.isBuffer(thumbBuffer) && thumbBuffer.length === 0)) {
        thumbBuffer = await client.downloadMedia(message.media, { thumb: 0 });
      }

      if (Buffer.isBuffer(thumbBuffer) && thumbBuffer.length > 0) {
        await fs.mkdir(CACHE_DIR, { recursive: true });
        await fs.writeFile(filePath, thumbBuffer).catch(() => {});
        return thumbBuffer;
      }
      return null;
    } finally {
      releaseSlot();
    }
  })().finally(() => {
    inFlight.delete(numericId);
  });

  inFlight.set(numericId, task);
  return task;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ msgId: string }> }
) {
  try {
    const { msgId } = await params;
    const numericId = Number(msgId);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return new Response("Invalid message ID", { status: 400 });
    }

    const thumbBuffer = await getCachedThumb(numericId);
    if (thumbBuffer && thumbBuffer.length > 0) {
      return new Response(new Uint8Array(thumbBuffer), {
        status: 200,
        headers: {
          "Content-Type": "image/jpeg",
          "Cache-Control": "public, max-age=604800, s-maxage=604800, stale-while-revalidate=86400",
        },
      });
    }

    const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" fill="#141414"/><polygon points="290,140 290,220 365,180" fill="#FF9900"/></svg>`;
    return new Response(fallbackSvg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (err) {
    console.error("[tg-thumb] error:", err);
    return new Response("Thumbnail error", { status: 500 });
  }
}
