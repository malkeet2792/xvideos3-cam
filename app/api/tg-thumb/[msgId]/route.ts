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

// Limit to 1 concurrent FFmpeg job so the 1 GB VM doesn't stall or timeout
function acquireSlot(): Promise<void> {
  if (activeDownloads < 1) {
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

async function grabFrame(streamUrl: string, timestamp: number, outFile: string): Promise<number> {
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
      { timeout: 35000 }
    );
    const stat = await fs.stat(outFile);
    return stat.size;
  } catch {
    return 0;
  }
}

async function generate3PanelCollage(numericId: number, durationSec: number): Promise<Buffer | null> {
  const port = process.env.PORT || "3000";
  const streamUrl = `http://127.0.0.1:${port}/api/tg-stream/${numericId}`;
  const outPath = path.join(CACHE_DIR, `${numericId}-3p.jpg`);

  const safeDur = durationSec > 6 ? durationSec : 60;
  // Sample 6 points across the video to avoid intros/outros and dark fades
  const fractions = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85];
  const timestamps = Array.from(
    new Set(fractions.map((f) => Math.max(1, Math.min(safeDur - 1, Math.floor(safeDur * f)))))
  );

  const candidates: Array<{ time: number; file: string; size: number }> = [];

  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });

    for (let i = 0; i < timestamps.length; i++) {
      const t = timestamps[i];
      const f = path.join(CACHE_DIR, `.tmp-${numericId}-${i}.jpg`);
      const size = await grabFrame(streamUrl, t, f);
      // Skip empty or near-black solid frames (< 2.5 KB is usually blank/dark)
      if (size > 2500) {
        candidates.push({ time: t, file: f, size });
      } else {
        await fs.unlink(f).catch(() => {});
      }
    }

    if (candidates.length === 0) {
      return null;
    }

    // Automatically pick the 3 most detailed frames (largest JPEG size), then sort by time
    const best3 = candidates
      .sort((a, b) => b.size - a.size)
      .slice(0, 3)
      .sort((a, b) => a.time - b.time);

    // If only 1 or 2 usable frames were grabbed, repeat to fill 3 panels cleanly
    while (best3.length < 3) {
      best3.push(best3[best3.length - 1]);
    }

    await execFileAsync(
      "ffmpeg",
      [
        "-y",
        "-loglevel", "error",
        "-i", best3[0].file,
        "-i", best3[1].file,
        "-i", best3[2].file,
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
    console.error(`[tg-thumb] collage failed for ${numericId}:`, err?.stderr || err?.message || err);
    return null;
  } finally {
    await Promise.all(
      candidates.map((c) => fs.unlink(c.file).catch(() => {}))
    );
  }
}

async function getCachedThumb(numericId: number): Promise<Buffer | null> {
  const collagePath = path.join(CACHE_DIR, `${numericId}-3p.jpg`);
  const legacyPath = path.join(CACHE_DIR, `${numericId}.jpg`);

  try {
    const existingCollage = await fs.readFile(collagePath);
    if (existingCollage.length > 2000) return existingCollage;
  } catch {}

  const existingPromise = inFlight.get(numericId);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    await acquireSlot();
    try {
      try {
        const recheck = await fs.readFile(collagePath);
        if (recheck.length > 2000) return recheck;
      } catch {}

      const client = await getTelegramClient();
      const channelId = getTelegramChannelPeer();
      const messages = await client.getMessages(channelId, { ids: [numericId] });
      const message = messages?.[0];
      if (!message || !message.media) return null;

      // 1. Generate and cache best 3-panel collage via sequential FFmpeg grabs
      const durationSec = getDurationFromMessage(message);
      const collageBuf = await generate3PanelCollage(numericId, durationSec);
      if (collageBuf) return collageBuf;

      // 2. Fallback to existing Telegram thumbnail if FFmpeg fails completely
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
