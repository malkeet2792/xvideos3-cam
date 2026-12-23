import { NextRequest } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";
import { getTelegramClient, getTelegramChannelPeer } from "../../../../lib/telegramClient";

const execFileAsync = promisify(execFile);

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CACHE_DIR = path.join(process.cwd(), "data", "tg-thumbs");
const inFlight = new Map<number, Promise<Buffer | null>>();
let activeDownloads = 0;
const waitQueue: Array<() => void> = [];

function acquireSlot(): Promise<void> {
  if (activeDownloads < 2) {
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

function getDurationFromMessage(message: any): number {
  const attrs = message?.media?.document?.attributes;
  if (!Array.isArray(attrs)) return 0;
  for (const attr of attrs) {
    if (typeof attr?.duration === "number" && attr.duration > 0) {
      return attr.duration;
    }
  }
  return 0;
}

async function grabFrame(streamUrl: string, timestamp: number, outFile: string): Promise<boolean> {
  try {
    await execFileAsync(
      "ffmpeg",
      [
        "-y",
        "-loglevel", "error",
        "-ss", String(timestamp),
        "-i", streamUrl,
        "-frames:v", "1",
        "-vf", "scale=214:360:force_original_aspect_ratio=increase,crop=214:360",
        "-q:v", "4",
        outFile,
      ],
      { timeout: 30000 }
    );
    const stat = await fs.stat(outFile);
    return stat.size > 0;
  } catch (err: any) {
    console.error(`[tg-thumb] frame grab failed at ${timestamp}s:`, err?.stderr || err?.message || err);
    return false;
  }
}

async function generate3PanelCollage(numericId: number, durationSec: number): Promise<Buffer | null> {
  const port = process.env.PORT || "3000";
  const streamUrl = `http://127.0.0.1:${port}/api/tg-stream/${numericId}`;
  const outPath = path.join(CACHE_DIR, `${numericId}-3p.jpg`);
  const f1 = path.join(CACHE_DIR, `.tmp-${numericId}-1.jpg`);
  const f2 = path.join(CACHE_DIR, `.tmp-${numericId}-2.jpg`);
  const f3 = path.join(CACHE_DIR, `.tmp-${numericId}-3.jpg`);

  const safeDur = durationSec > 3 ? durationSec : 60;
  const t1 = Math.max(1, Math.floor(safeDur * 0.2));
  const t2 = Math.max(2, Math.floor(safeDur * 0.5));
  const t3 = Math.max(3, Math.floor(safeDur * 0.8));

  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });

    // Grab frames sequentially to avoid concurrent Telegram OFFSET_INVALID errors
    const ok1 = await grabFrame(streamUrl, t1, f1);
    const ok2 = await grabFrame(streamUrl, t2, f2);
    const ok3 = await grabFrame(streamUrl, t3, f3);

    if (!ok1 || !ok2 || !ok3) {
      return null;
    }

    await execFileAsync(
      "ffmpeg",
      [
        "-y",
        "-loglevel", "error",
        "-i", f1,
        "-i", f2,
        "-i", f3,
        "-filter_complex", "[0:v][1:v][2:v]hstack=inputs=3[out]",
        "-map", "[out]",
        "-frames:v", "1",
        "-q:v", "4",
        outPath,
      ],
      { timeout: 15000 }
    );

    const buf = await fs.readFile(outPath);
    return buf.length > 0 ? buf : null;
  } catch (err: any) {
    console.error(`[tg-thumb] hstack failed for ${numericId}:`, err?.stderr || err?.message || err);
    return null;
  } finally {
    await Promise.all([
      fs.unlink(f1).catch(() => {}),
      fs.unlink(f2).catch(() => {}),
      fs.unlink(f3).catch(() => {}),
    ]);
  }
}

async function getCachedThumb(numericId: number): Promise<Buffer | null> {
  const collagePath = path.join(CACHE_DIR, `${numericId}-3p.jpg`);
  const legacyPath = path.join(CACHE_DIR, `${numericId}.jpg`);

  try {
    const existingCollage = await fs.readFile(collagePath);
    if (existingCollage.length > 0) return existingCollage;
  } catch {}

  const existingPromise = inFlight.get(numericId);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    await acquireSlot();
    try {
      try {
        const recheck = await fs.readFile(collagePath);
        if (recheck.length > 0) return recheck;
      } catch {}

      const client = await getTelegramClient();
      const channelId = getTelegramChannelPeer();
      const messages = await client.getMessages(channelId, { ids: [numericId] });
      const message = messages?.[0];
      if (!message || !message.media) return null;

      // 1. Generate and cache 3-panel collage via sequential ffmpeg grabs
      const durationSec = getDurationFromMessage(message);
      const collageBuf = await generate3PanelCollage(numericId, durationSec);
      if (collageBuf) return collageBuf;

      // 2. Fallback to existing Telegram thumbnail if ffmpeg fails
      try {
        const existingLegacy = await fs.readFile(legacyPath);
        if (existingLegacy.length > 0) return existingLegacy;
      } catch {}

      let thumbBuffer = await client.downloadMedia(message.media, { thumb: 1 });
      if (!thumbBuffer || (Buffer.isBuffer(thumbBuffer) && thumbBuffer.length === 0)) {
        thumbBuffer = await client.downloadMedia(message.media, { thumb: 0 });
      }

      if (Buffer.isBuffer(thumbBuffer) && thumbBuffer.length > 0) {
        await fs.mkdir(CACHE_DIR, { recursive: true });
        await fs.writeFile(legacyPath, thumbBuffer).catch(() => {});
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

    const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" fill="#141414"/><polygon points="290,140 290,220 365,180" fill="#8B5CF6"/></svg>`;
    return new Response(fallbackSvg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml",
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err) {
    console.error("[tg-thumb] error:", err);
    return new Response("Thumbnail error", { status: 500 });
  }
}
