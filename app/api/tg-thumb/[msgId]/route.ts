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

// Background 1-at-a-time queue for 3-panel collage generation (never blocks HTTP)
const bgQueue: number[] = [];
const queuedIds = new Set<number>();
let bgRunning = false;

function enqueueCollage(numericId: number) {
  if (queuedIds.has(numericId)) return;
  queuedIds.add(numericId);
  bgQueue.push(numericId);
  void processBgQueue();
}

async function processBgQueue() {
  if (bgRunning) return;
  bgRunning = true;
  while (bgQueue.length > 0) {
    const id = bgQueue.shift()!;
    try {
      const collagePath = path.join(CACHE_DIR, `${id}-3p.jpg`);
      try {
        const existing = await fs.stat(collagePath);
        if (existing.size > 2000) continue;
      } catch {}

      const client = await getTelegramClient();
      const channelId = getTelegramChannelPeer();
      const messages = await client.getMessages(channelId, { ids: [id] });
      const message = messages?.[0];
      if (!message || !message.media) continue;

      const durationSec = getDurationFromMessage(message);
      await generate3PanelCollage(id, durationSec);
    } catch (err: any) {
      console.error(`[tg-thumb bg] failed for ${id}:`, err?.message || err);
    } finally {
      queuedIds.delete(id);
    }
  }
  bgRunning = false;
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
      { timeout: 20000 }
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
      if (size > 2500) {
        candidates.push({ time: t, file: f, size });
      } else {
        await fs.unlink(f).catch(() => {});
      }
    }

    if (candidates.length === 0) return null;

    // Pick 3 most detailed frames (largest JPEG size), sorted chronologically
    const best3 = candidates
      .sort((a, b) => b.size - a.size)
      .slice(0, 3)
      .sort((a, b) => a.time - b.time);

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
    await Promise.all(candidates.map((c) => fs.unlink(c.file).catch(() => {})));
  }
}

async function getInstantTelegramThumb(numericId: number): Promise<Buffer | null> {
  const legacyPath = path.join(CACHE_DIR, `${numericId}.jpg`);
  try {
    const existing = await fs.readFile(legacyPath);
    if (existing.length > 500) return existing;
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
    await fs.writeFile(legacyPath, thumbBuffer).catch(() => {});
    return thumbBuffer;
  }
  return null;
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

    // 1. Serve permanent 3-panel collage immediately if cached
    const collagePath = path.join(CACHE_DIR, `${numericId}-3p.jpg`);
    try {
      const collage = await fs.readFile(collagePath);
      if (collage.length > 2000) {
        return new Response(new Uint8Array(collage), {
          status: 200,
          headers: {
            "Content-Type": "image/jpeg",
            "Cache-Control": "public, max-age=604800, s-maxage=604800, stale-while-revalidate=86400",
          },
        });
      }
    } catch {}

    // 2. Otherwise queue 3-panel collage build in the background (non-blocking)
    enqueueCollage(numericId);

    // 3. Return Telegram's built-in thumbnail immediately so the page never hangs/shows black
    const instantThumb = await getInstantTelegramThumb(numericId);
    if (instantThumb && instantThumb.length > 0) {
      return new Response(new Uint8Array(instantThumb), {
        status: 200,
        headers: {
          "Content-Type": "image/jpeg",
          // Short cache so browsers pick up the 3-panel collage once background job finishes
          "Cache-Control": "public, max-age=60, s-maxage=60",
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
