export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface TgSitemapRow {
  msg_id: number;
  title?: string;
  length_sec?: number;
  created_at?: string;
}

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let rows: TgSitemapRow[] = [];
  if (url && key) {
    try {
      const res = await fetch(
        `${url}/rest/v1/telegram_videos?select=msg_id,title,length_sec,created_at&order=msg_id.desc&limit=5000`,
        {
          headers: { apikey: key, Authorization: `Bearer ${key}` },
          next: { revalidate: 300 },
          signal: AbortSignal.timeout(4000),
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) rows = data;
      }
    } catch {
      rows = [];
    }
  }

  const urlsXml = rows
    .filter((r) => Number.isInteger(Number(r.msg_id)) && Number(r.msg_id) > 0)
    .map((r) => {
      const id = Number(r.msg_id);
      const watchUrl = `https://indiansexvideo.tv/watch/tg-${id}`;
      const thumbUrl = `https://indiansexvideo.tv/api/tg-thumb/${id}`;
      const playerUrl = `https://indiansexvideo.tv/api/tg-stream/${id}`;
      const title = escapeXml((r.title || `Indian Desi Video #${id}`).slice(0, 100));
      const desc = escapeXml(`Watch ${r.title || `Indian Desi Video #${id}`} in HD on IndianSexVideo.tv.`);
      const lastmod = r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString();
      const durationTag =
        Number(r.length_sec) > 0 ? `\n      <video:duration>${Math.round(Number(r.length_sec))}</video:duration>` : '';

      return `  <url>
    <loc>${watchUrl}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
    <video:video>
      <video:thumbnail_loc>${thumbUrl}</video:thumbnail_loc>
      <video:title>${title}</video:title>
      <video:description>${desc}</video:description>
      <video:player_loc>${playerUrl}</video:player_loc>${durationTag}
      <video:family_friendly>no</video:family_friendly>
    </video:video>
  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${urlsXml}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  });
}
