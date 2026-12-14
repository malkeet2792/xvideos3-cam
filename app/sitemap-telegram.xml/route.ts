export const runtime = 'nodejs';
export const revalidate = 300;

interface TgSitemapRow {
  msg_id: number;
  title?: string;
  created_at?: string;
}

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let rows: TgSitemapRow[] = [];
  if (url && key) {
    try {
      const res = await fetch(
        `${url}/rest/v1/telegram_videos?select=msg_id,title,created_at&order=msg_id.desc&limit=5000`,
        {
          headers: { apikey: key, Authorization: `Bearer ${key}` },
          next: { revalidate: 300 },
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
      const lastmod = r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString();
      return `  <url>\n    <loc>https://indiansexvideo.tv/watch/tg-${r.msg_id}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  });
}
