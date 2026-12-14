import { isBlockedVideoId } from "../../../../lib/blockedVideos";
import { NextRequest, NextResponse } from 'next/server';

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

const mp4Cache = new Map<string, { url: string | null; expiresAt: number }>();

async function resolveEpornerMp4(rawId: string): Promise<string | null> {
  const cleanId = rawId.replace(/^ep_/, '').trim();
  const embedUrl = `https://www.eporner.com/embed/${encodeURIComponent(cleanId)}/`;

  try {
    const res = await fetch(embedUrl, {
      headers: { ...BROWSER_HEADERS, Referer: 'https://www.eporner.com/' },
      signal: AbortSignal.timeout(4500),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const html = await res.text();

    // 1. Extract real vid + hash pair from Eporner's embed script
    const vidMatch = html.match(/vid\s*=\s*['"]([a-zA-Z0-9]+)['"]/);
    const hashMatch = html.match(/hash\s*=\s*['"]([a-zA-Z0-9]+)['"]/);
    if (vidMatch?.[1] && hashMatch?.[1]) {
      const xhrUrl = `https://www.eporner.com/xhr/video/${encodeURIComponent(
        vidMatch[1]
      )}?hash=${encodeURIComponent(
        hashMatch[1]
      )}&domain=www.eporner.com&fallback=false&embed=true&supportedFormats=mp4`;

      const xhrRes = await fetch(xhrUrl, {
        headers: {
          ...BROWSER_HEADERS,
          Accept: 'application/json, */*;q=0.8',
          Referer: embedUrl,
          'X-Requested-With': 'XMLHttpRequest',
        },
        signal: AbortSignal.timeout(4500),
        cache: 'no-store',
      });

      if (xhrRes.ok) {
        const json = await xhrRes.json();
        const mp4Map = json?.sources?.mp4;
        if (mp4Map && typeof mp4Map === 'object') {
          const keys = Object.keys(mp4Map);
          const bestKey =
            keys.find((k) => k.includes('480')) ||
            keys.find((k) => k.includes('720')) ||
            keys.find((k) => k.includes('360')) ||
            keys[0];
          const src = bestKey ? mp4Map[bestKey]?.src : null;
          if (typeof src === 'string' && src.startsWith('http')) {
            return src.replace(/\\\//g, '/');
          }
        }
      }
    }

    // 2. Fallback: direct MP4 URL in embed HTML
    const matches = html.match(/https?:\/\/[^"'\s\\]+\.mp4(?:\?[^"'\s\\]*)?/gi);
    if (matches && matches.length > 0) {
      const sorted = [...matches].sort((a, b) => {
        const score = (u: string) =>
          u.includes('480p') ? 3 : u.includes('720p') ? 2 : u.includes('360p') ? 1 : 0;
        return score(b) - score(a);
      });
      return sorted[0].replace(/\\\//g, '/').replace(/\\u0026/g, '&');
    }
  } catch {}

  return null;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (isBlockedVideoId(id)) return new Response(JSON.stringify({ error: "Removed" }), { status: 404, headers: { "Content-Type": "application/json" } });
  const cleanId = decodeURIComponent(id || '').trim();
  if (!cleanId) {
    return NextResponse.json({ url: null }, { status: 400 });
  }

  const now = Date.now();
  const cached = mp4Cache.get(cleanId);
  let streamUrl: string | null;

  if (cached && cached.expiresAt > now) {
    streamUrl = cached.url;
  } else {
    streamUrl = await resolveEpornerMp4(cleanId);
    mp4Cache.set(cleanId, {
      url: streamUrl,
      expiresAt: now + (streamUrl ? 1800_000 : 120_000),
    });
  }

  return NextResponse.json(
    { url: streamUrl },
    {
      headers: {
        'Cache-Control': 'public, max-age=300, s-maxage=900',
      },
    }
  );
}
