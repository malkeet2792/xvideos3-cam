import { NextRequest, NextResponse } from 'next/server';
import { ALL_SITE_CATEGORIES, ALL_PORNSTARS } from '../../lib/seoData';

export interface SearchHint {
  label: string;
  type: 'category' | 'pornstar' | 'desi' | 'video';
}

const TARGET_DESI_KEYWORDS = [
  'Indian Sex Video', 'Desi MMS', 'Indian Bhabhi', 'Desi Aunty', 'Viral Desi MMS',
  'Indian Amateur', 'Desi Homemade', 'Indian Hardcore', 'Hindi Audio Sex',
  'Telugu Sex Video', 'Bengali Bhabhi MMS', 'Tamil Desi', 'Mallu Aunty',
  'Punjabi Kudi', 'Marwadi Desi', 'Rajasthani Desi', 'Bhojpuri Desi',
  'Indian Web Series 18+', 'Boomex Web Series', 'Bindastimes Uncut', 'Ullu 18+',
  'Desi Saree Sex', 'Desi Salwar Suit', 'Desi Village Girl', 'Desi College Girl',
  'Indian Couple', 'Indian Girlfriend', 'Indian Wife', 'Desi Wife',
  'Bhabhi Devar', 'Indian Blowjob', 'Desi Anal', 'Indian MILF', 'Indian Mom',
  'Indian In Public', 'Desi Outdoor', 'Desi Hotel Couple', 'Desi Car Sex',
  'Desi Shower', 'Desi Massage', 'Desi Big Boobs', 'Desi Big Ass',
  'Pakistani MMS', 'Pakistani Sex', 'Bangladeshi Desi', 'Nepali Desi',
  'Indian Maid', 'Desi Suhag Raat', 'Desi First Night', 'Desi Leaked Scandal',
];

const CATEGORIES = ALL_SITE_CATEGORIES;

const PORNSTARS = ALL_PORNSTARS;

async function fetchLiveSuggestions(q: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://www.eporner.com/api/v2/video/search/?query=${encodeURIComponent(q)}&per_page=20&lq=1&format=json`,
      {
        signal: AbortSignal.timeout(3000),
        headers: { 'User-Agent': 'Mozilla/5.0 Chrome/126.0.0.0 Safari/537.36' },
      }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const videos = Array.isArray(data?.videos) ? data.videos : [];
    const lowerQ = q.toLowerCase();
    const results: string[] = [];

    for (const v of videos) {
      if (typeof v?.keywords === 'string') {
        const tags = v.keywords.split(',').map((t: string) => t.trim()).filter(Boolean);
        for (const tag of tags) {
          if (tag.toLowerCase().includes(lowerQ) && tag.length >= 3 && tag.length <= 40) {
            results.push(tag);
          }
        }
      }
    }
    return results;
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() || '';
  const lowerQ = q.toLowerCase();

  if (!lowerQ) {
    return NextResponse.json({
      hints: TARGET_DESI_KEYWORDS.slice(0, 10).map((label) => ({
        label,
        type: 'desi' as const,
      })),
    });
  }

  const seen = new Set<string>();
  const hints: SearchHint[] = [];

  const pushUnique = (label: string, type: SearchHint['type']) => {
    const key = label.toLowerCase().trim();
    if (!key || seen.has(key)) return;
    seen.add(key);
    hints.push({ label: label.trim(), type });
  };

  const matchList = (list: string[], type: SearchHint['type']) => {
    list
      .filter((item) => item.toLowerCase().startsWith(lowerQ))
      .forEach((item) => pushUnique(item, type));
    list
      .filter((item) => !item.toLowerCase().startsWith(lowerQ) && item.toLowerCase().includes(lowerQ))
      .forEach((item) => pushUnique(item, type));
  };

  matchList(TARGET_DESI_KEYWORDS, 'desi');
  matchList(CATEGORIES, 'category');
  matchList(PORNSTARS, 'pornstar');

  const live = await fetchLiveSuggestions(q);
  live.forEach((item) => pushUnique(item, 'video'));

  return NextResponse.json(
    { hints: hints.slice(0, 12) },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600',
      },
    }
  );
}
