import { NextRequest } from 'next/server';
import bigInt from 'big-integer';
import { getTelegramClient, getTelegramChannelPeer } from '../../../../lib/telegramClient';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ msgId: string }> }
) {
  try {
    const { msgId } = await params;
    const numericId = Number(msgId);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return new Response('Invalid message ID', { status: 400 });
    }

    const client = await getTelegramClient();
    const channelId = getTelegramChannelPeer();
    const messages = await client.getMessages(channelId, { ids: [numericId] });
    const message = messages?.[0];

    if (!message || !message.media) {
      return new Response('Video not found in Telegram channel', { status: 404 });
    }

    const doc = (message.media as unknown as { document?: { size?: unknown; mimeType?: string } }).document;
    const totalSize = Number(doc?.size || 0);
    if (!totalSize || totalSize <= 0) {
      return new Response('Unsupported media size', { status: 415 });
    }

    const mimeType = doc?.mimeType || 'video/mp4';
    const rangeHeader = req.headers.get('range');
    let start = 0;
    let end = Math.min(totalSize - 1, 2 * 1024 * 1024 - 1); // Default 2MB initial chunk

    if (rangeHeader) {
      const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
      if (match) {
        start = Number(match[1]);
        end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : Math.min(start + 4 * 1024 * 1024 - 1, totalSize - 1);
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
            const buf = Buffer.from(chunk);
            const remaining = chunkLength - sent;
            if (remaining <= 0) break;
            const slice = buf.length > remaining ? buf.subarray(0, remaining) : buf;
            controller.enqueue(new Uint8Array(slice));
            sent += slice.length;
            if (sent >= chunkLength) break;
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(stream, {
      status: 206,
      headers: {
        'Content-Type': mimeType,
        'Content-Range': `bytes ${start}-${end}/${totalSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(chunkLength),
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (err) {
    console.error('[tg-stream] error:', err);
    return new Response('Stream error', { status: 500 });
  }
}
