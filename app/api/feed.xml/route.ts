import { BLOCKED_VIDEO_IDS } from "../../../lib/blockedVideos";
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const queries = ['desi', 'mms', 'most-popular'];
  const allVideos: any[] = [];
  const seen = new Set<string>();

  const results = await Promise.all(
    queries.map(async (q) => {
      try {
        const order = q === 'most-popular' ? 'most-popular' : 'latest';
        const queryTerm = q === 'most-popular' ? 'all' : q;
        const res = await fetch(
          `https://www.eporner.com/api/v2/video/search/?query=${encodeURIComponent(
            queryTerm
          )}&per_page=50&page=1&order=${order}&lq=0&thumbsize=big&format=json`,
          {
            next: { revalidate: 1800 },
            signal: AbortSignal.timeout(4000),
          }
        );
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data?.videos?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || "")))) ? data.videos?.filter((_v: { id?: string }) => !BLOCKED_VIDEO_IDS.has(String(_v?.id || ""))) : [];
      } catch {
        return [];
      }
    })
  );

  for (const list of results) {
    for (const v of list) {
      if (v?.id && v?.title && v?.default_thumb?.src && !seen.has(v.id)) {
        seen.add(v.id);
        allVideos.push(v);
      }
    }
  }

  const itemsXml = allVideos
    .map((v) => {
      const watchUrl = `https://indiansexvideo.tv/watch/${encodeURIComponent(v.id)}`;
      const title = escapeXml(v.title);
      const thumb = escapeXml(v.default_thumb.src);
      const duration = Number(v.length_sec) || 0;
      const tags = escapeXml(v.keywords || 'desi, mms, hd');

      return `
    <item>
      <title>${title}</title>
      <link>${watchUrl}</link>
      <guid isPermaLink="true">${watchUrl}</guid>
      <description>${title} - Free HD streaming on IndianSexVideo.tv</description>
      <category>${tags}</category>
      <media:thumbnail url="${thumb}" />
      <media:content url="${watchUrl}" duration="${duration}" />
    </item>`;
    })
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>IndianSexVideo.tv</title>
    <link>https://indiansexvideo.tv</link>
    <description>Latest Desi videos, MMS, and HD streams on IndianSexVideo.tv</description>
    ${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
    },
  });
}
