import { NextRequest } from 'next/server';
import bigInt from 'big-integer';
import { getTelegramClient, getTelegramChannelPeer } from '../../../../lib/telegramClient';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function getVideoMeta(msgId: string) {
  const numericId = Number(msgId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return { error: new Response('Invalid message ID', { status: 400 }) };
  }

  const client = await getTelegramClient();
  const channelId = getTelegramChannelPeer();
  const messages = await client.getMessages(channelId, { ids: [numericId] });
  const message = messages?.[0];

  if (!message || !message.media) {
    return { error: new Response('Video not found in Telegram channel', { status: 404 }) };
  }

  const doc = (message.media as unknown as { document?: { size?: unknown; mimeType?: string } }).document;
  const totalSize = Number(doc?.size || 0);
  if (!totalSize || totalSize <= 0) {
    return { error: new Response('Unsupported media size', { status: 415 }) };
  }

  return {
    client,
    message,
    totalSize,
    mimeType: doc?.mimeType || 'video/mp4',
  };
}

export async function HEAD(
  _req: NextRequest,
  { params }: { params: Promise<{ msgId: string }> }
) {
  try {
    const { msgId } = await params;
    const meta = await getVideoMeta(msgId);
    if ('error' in meta) return meta.error;

    return new Response(null, {
      status: 200,
      headers: {
        'Content-Type': meta.mimeType,
        'Content-Length': String(meta.totalSize),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (err) {
    console.error('[tg-stream] HEAD error:', err);
    return new Response('Stream error', { status: 500 });
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ msgId: string }> }
) {
  try {
    const { msgId } = await params;
    const meta = await getVideoMeta(msgId);
    if ('error' in meta) return meta.error;

    const { client, message, totalSize, mimeType } = meta;
    const rangeHeader = req.headers.get('range');
    let start = 0;
    let end = totalSize - 1;
    let status = 200;

    if (rangeHeader) {
      const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
      if (match) {
        start = Number(match[1]);
        // Do not truncate open-ended range requests; let FFmpeg seek to moov atom
        end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;
        status = 206;
      }
    }

    if (start >= totalSize || start > end) {
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${totalSize}` },
      });
    }

    const chunkLength = end - start + 1;
    const align = 4096;
    const alignedStart = Math.floor(start / align) * align;
    let skipBytes = start - alignedStart;
    let cancelled = false;

    const iterator = client.iterDownload({
      file: message.media,
      offset: bigInt(alignedStart),
      limit: chunkLength + skipBytes,
      requestSize: 512 * 1024,
    });

    const stream = new ReadableStream({
      async start(controller) {
        let sent = 0;
        try {
          for await (const chunk of iterator) {
            if (cancelled) break;
            let buf = Buffer.from(chunk);
            if (skipBytes > 0) {
              if (buf.length <= skipBytes) {
                skipBytes -= buf.length;
                continue;
              }
              buf = buf.subarray(skipBytes);
              skipBytes = 0;
            }
            const remaining = chunkLength - sent;
            if (remaining <= 0) break;
            const slice = buf.length > remaining ? buf.subarray(0, remaining) : buf;
            controller.enqueue(new Uint8Array(slice));
            sent += slice.length;
            if (sent >= chunkLength) break;
          }
          if (!cancelled) controller.close();
        } catch (err) {
          if (!cancelled) controller.error(err);
        }
      },
      cancel() {
        cancelled = true;
      },
    });

    const headers: Record<string, string> = {
      'Content-Type': mimeType,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(chunkLength),
      'Cache-Control': 'public, max-age=3600',
    };
    if (status === 206) {
      headers['Content-Range'] = `bytes ${start}-${end}/${totalSize}`;
    }

    return new Response(stream, { status, headers });
  } catch (err) {
    console.error('[tg-stream] error:', err);
    return new Response('Stream error', { status: 500 });
  }
}
