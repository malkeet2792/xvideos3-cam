import { NextRequest } from 'next/server';
import { getTelegramClient, getTelegramChannelPeer } from '../../../../lib/telegramClient';

export const runtime = 'nodejs';
export const revalidate = 86400;

export async function GET(
  _req: NextRequest,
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
      return new Response('Not found', { status: 404 });
    }

    let thumbBuffer = await client.downloadMedia(message.media, { thumb: 1 });
    if (!thumbBuffer || (Buffer.isBuffer(thumbBuffer) && thumbBuffer.length === 0)) {
      thumbBuffer = await client.downloadMedia(message.media, { thumb: 0 });
    }

    if (Buffer.isBuffer(thumbBuffer) && thumbBuffer.length > 0) {
      return new Response(new Uint8Array(thumbBuffer), {
        status: 200,
        headers: {
          'Content-Type': 'image/jpeg',
          'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        },
      });
    }

    const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" fill="#141414"/><polygon points="290,140 290,220 365,180" fill="#FF9900"/></svg>`;
    return new Response(fallbackSvg, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (err) {
    console.error('[tg-thumb] error:', err);
    return new Response('Thumbnail error', { status: 500 });
  }
}
