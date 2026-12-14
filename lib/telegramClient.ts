import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';

const globalForTg = globalThis as unknown as {
  __tgClientPromise?: Promise<TelegramClient>;
};

export async function getTelegramClient(): Promise<TelegramClient> {
  const apiId = Number(process.env.TELEGRAM_API_ID);
  const apiHash = process.env.TELEGRAM_API_HASH || '';
  const sessionStr = process.env.TELEGRAM_SESSION || '';

  if (!apiId || !apiHash || !sessionStr) {
    throw new Error('Missing TELEGRAM_API_ID, TELEGRAM_API_HASH, or TELEGRAM_SESSION');
  }

  if (!globalForTg.__tgClientPromise) {
    globalForTg.__tgClientPromise = (async () => {
      const client = new TelegramClient(
        new StringSession(sessionStr),
        apiId,
        apiHash,
        { connectionRetries: 5 }
      );
      await client.connect();
      return client;
    })().catch((err) => {
      globalForTg.__tgClientPromise = undefined;
      throw err;
    });
  }

  return globalForTg.__tgClientPromise;
}

export function getTelegramChannelPeer(): string {
  const raw = (process.env.TELEGRAM_CHANNEL_ID || '').trim();
  if (!raw) throw new Error('Missing TELEGRAM_CHANNEL_ID');
  return raw;
}
