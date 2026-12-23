'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

const STORAGE_KEY = 'isv_clicked_tags_v1';

const STOP_WORDS = new Set([
  'with', 'from', 'that', 'this', 'have', 'your', 'more', 'free', 'full',
  'hd', '4k', 'video', 'videos', 'watch', 'online', 'new', 'hot', 'sexy',
  'porn', 'sex', 'xxx', 'tube', 'hub', 'the', 'and', 'for', 'are', 'but',
  'not', 'you', 'all', 'can', 'her', 'was', 'one', 'our', 'out', 'day',
  'get', 'has', 'him', 'his', 'how', 'man', 'now', 'old', 'see', 'two',
  'way', 'who', 'boy', 'did', 'its', 'let', 'put', 'say', 'she', 'too',
  'use', 'clip', 'clips', 'scene', 'scenes', 'part', 'episode',
]);

function extractKeywords(text: string): string[] {
  if (!text) return [];
  const cleaned = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));

  const unigrams = cleaned.slice(0, 8);
  const bigrams: string[] = [];
  for (let i = 0; i < cleaned.length - 1 && bigrams.length < 4; i++) {
    bigrams.push(`${cleaned[i]} ${cleaned[i + 1]}`);
  }
  return [...bigrams, ...unigrams];
}

export default function AdaptiveNarrowSearch({
  defaultTerms,
  page = 1,
  activeQuery = '',
  contextSeed = '',
}: {
  defaultTerms: readonly string[];
  page?: number;
  activeQuery?: string;
  contextSeed?: string;
}) {
  const [clickedTerms, setClickedTerms] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setClickedTerms(parsed.filter((x) => typeof x === 'string'));
        }
      }
    } catch {}

    const onClickCapture = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const watchLink = target?.closest('a[href*="/watch/"]') as HTMLAnchorElement | null;
      if (!watchLink) return;

      const titleAttr = watchLink.getAttribute('data-video-title') || '';
      const kwAttr = watchLink.getAttribute('data-video-keywords') || '';
      const textContent = watchLink.textContent || '';
      const found = extractKeywords(`${titleAttr} ${kwAttr} ${textContent}`);
      if (found.length === 0) return;

      setClickedTerms((prev) => {
        const merged = [...found, ...prev.filter((item) => !found.includes(item))].slice(0, 24);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        } catch {}
        return merged;
      });
    };

    document.addEventListener('click', onClickCapture, true);
    return () => document.removeEventListener('click', onClickCapture, true);
  }, []);

  const displayTerms = useMemo(() => {
    const basePool = Array.from(new Set([...clickedTerms, ...defaultTerms]));
    if (basePool.length === 0) return [];

    // Rotate slice differently for every page/query/route so terms stay fresh per page
    const seedNum =
      page * 7 +
      activeQuery.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) +
      contextSeed.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

    const start = seedNum % basePool.length;
    const count = Math.min(18, basePool.length);
    const rotated: string[] = [];
    for (let i = 0; i < count; i++) {
      rotated.push(basePool[(start + i) % basePool.length]);
    }
    return rotated;
  }, [clickedTerms, defaultTerms, page, activeQuery, contextSeed]);

  if (displayTerms.length === 0) return null;

  return (
    <section
      aria-label="Narrow Your Search"
      className="mt-8 bg-[#0e0e16]/85 backdrop-blur-md border border-gray-800 rounded-2xl p-5"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-base sm:text-lg font-black text-[#8B5CF6]">
          Narrow Your Search
        </h2>
        {clickedTerms.length > 0 && (
          <span className="text-[11px] text-gray-400">
            Tailored to your clicks · Page {page}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {displayTerms.map((term) => (
          <Link
            prefetch={false}
            key={`${page}-${term}`}
            href={`/?q=${encodeURIComponent(term)}`}
            className="text-xs bg-[#161622] hover:bg-[#8B5CF6] hover:text-white text-gray-300 px-3 py-1.5 rounded-full border border-gray-800 transition"
          >
            {term}
          </Link>
        ))}
      </div>
    </section>
  );
}
