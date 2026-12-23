'use client';

import { Suspense, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import IntelligentSearchBar from './IntelligentSearchBar';
import {
  ALL_PORNSTARS,
  ALL_SITE_CATEGORIES,
  HOMEPAGE_CATEGORIES,
  toCategorySlug,
  toPornstarSlug,
} from '../lib/seoData';

function getCategoryHref(name: string): string {
  const lower = name.trim().toLowerCase();
  if (lower === 'web series') return '/web-series';
  if (lower === 'viral desi mms') return '/viral-desi-mms';
  return `/category/${toCategorySlug(name)}`;
}

function getPornstarHref(name: string): string {
  return `/pornstar/${toPornstarSlug(name)}`;
}

function groupAlphabetically(items: string[]): [string, string[]][] {
  const map = new Map<string, string[]>();
  const sorted = [...items].sort((a, b) => a.localeCompare(b));
  for (const item of sorted) {
    const first = (item.trim().charAt(0) || '#').toUpperCase();
    const key = /^[A-Z]$/.test(first) ? first : '#';
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  }
  return Array.from(map.entries()).sort(([a], [b]) => {
    if (a === '#') return 1;
    if (b === '#') return -1;
    return a.localeCompare(b);
  });
}

export default function SiteHeader({
  initialQuery = '',
}: {
  initialQuery?: string;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'categories' | 'pornstars' | null>('categories');
  const [filterText, setFilterText] = useState('');

  const { mostSearched, groupedCategories } = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const topSet = new Set(HOMEPAGE_CATEGORIES.map((c) => c.toLowerCase()));
    const top = HOMEPAGE_CATEGORIES.filter((c) => !q || c.toLowerCase().includes(q));
    const rest = ALL_SITE_CATEGORIES.filter(
      (c) => !topSet.has(c.toLowerCase()) && (!q || c.toLowerCase().includes(q))
    );
    return {
      mostSearched: [...top],
      groupedCategories: groupAlphabetically(rest),
    };
  }, [filterText]);

  const groupedPornstars = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const list = q
      ? ALL_PORNSTARS.filter((p) => p.toLowerCase().includes(q))
      : ALL_PORNSTARS;
    return groupAlphabetically(list);
  }, [filterText]);

  const toggleTab = (tab: 'categories' | 'pornstars') => {
    setFilterText('');
    setActiveTab((prev) => (prev === tab ? null : tab));
  };

  if (pathname?.startsWith('/reels')) return null;

  return (
    <>
      <header className="bg-[#0e0e16]/85 backdrop-blur-md px-4 py-3 border-b border-gray-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="p-2 rounded-lg bg-[#1a1a1a] hover:bg-[#262626] border border-gray-800 hover:border-[#8B5CF6] text-white transition cursor-pointer"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.4}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <Link
              prefetch={false}
              href="/"
              className="text-2xl sm:text-3xl font-black tracking-tighter shrink-0"
            >
              <span className="text-[#8B5CF6]">INDIANSEXVIDEO</span>
              <span className="text-white">.TV</span>
            </Link>
          </div>

          <Suspense
            fallback={
              <div className="flex-1 min-w-[220px] max-w-xl h-9 bg-[#1a1a1a] rounded-full border border-gray-700" />
            }
          >
            <IntelligentSearchBar initialQuery={initialQuery} />
          </Suspense>

          <nav className="flex items-center gap-2 shrink-0">
            <Link
              prefetch={false}
              href="/reels"
              className="bg-[#8B5CF6] hover:bg-[#ffaa33] text-black font-black text-xs px-3.5 py-2 rounded-full transition"
            >
              ▶ REELS
            </Link>
          </nav>
        </div>
      </header>

      {sidebarOpen && (
        <div className="fixed inset-0 z-[100] flex">
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            aria-hidden="true"
          />

          <aside className="relative z-10 w-80 max-w-[86vw] h-full bg-[#0e0e16]/85 backdrop-blur-md border-r border-gray-800 p-4 flex flex-col gap-2.5 shadow-2xl">
            <div className="flex items-center justify-between pb-2.5 border-b border-gray-800 shrink-0">
              <span className="text-lg font-black tracking-tighter">
                <span className="text-[#8B5CF6]">INDIANSEXVIDEO</span>
                <span className="text-white">.TV</span>
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close menu"
                className="w-8 h-8 rounded-lg bg-[#1c1c1c] hover:bg-[#2a2a2a] text-gray-300 hover:text-white flex items-center justify-center font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <button
              type="button"
              onClick={() => toggleTab('categories')}
              className={`w-full py-2.5 px-4 rounded-xl font-black text-sm transition flex items-center justify-between shrink-0 cursor-pointer border ${
                activeTab === 'categories'
                  ? 'bg-[#8B5CF6] text-white border-[#8B5CF6]'
                  : 'bg-[#1a1a1a] hover:bg-[#252525] text-white border-gray-800'
              }`}
            >
              <span>All Categories</span>
              <span className="text-xs">{activeTab === 'categories' ? '▲' : '▼'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleTab('pornstars')}
              className={`w-full py-2.5 px-4 rounded-xl font-black text-sm transition flex items-center justify-between shrink-0 cursor-pointer border ${
                activeTab === 'pornstars'
                  ? 'bg-[#8B5CF6] text-white border-[#8B5CF6]'
                  : 'bg-[#1a1a1a] hover:bg-[#252525] text-white border-gray-800'
              }`}
            >
              <span>Pornstars</span>
              <span className="text-xs">{activeTab === 'pornstars' ? '▲' : '▼'}</span>
            </button>

            {activeTab && (
              <div className="pt-2 border-t border-gray-800 flex flex-col min-h-0 flex-1">
                <input
                  type="search"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder={
                    activeTab === 'categories' ? 'Filter categories...' : 'Filter pornstars...'
                  }
                  className="w-full mb-2 px-3 py-1.5 rounded-lg bg-[#161622] border border-gray-800 focus:border-[#8B5CF6] text-xs text-white placeholder-gray-500 outline-none shrink-0"
                />

                <div className="overflow-y-auto pr-1 flex flex-col gap-3 flex-1">
                  {activeTab === 'categories' ? (
                    <>
                      {mostSearched.length > 0 && (
                        <div className="flex flex-col gap-0.5">
                          <div className="sticky top-0 bg-[#0e0e16]/85 backdrop-blur-md px-2 py-1 text-[11px] font-black uppercase tracking-wider text-[#8B5CF6] border-b border-gray-800/80">
                            Most Searched
                          </div>
                          {mostSearched.map((item) => (
                            <Link
                              key={item}
                              prefetch={false}
                              href={getCategoryHref(item)}
                              onClick={() => setSidebarOpen(false)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-200 hover:text-black hover:bg-[#8B5CF6] transition"
                            >
                              {item}
                            </Link>
                          ))}
                        </div>
                      )}
                      {groupedCategories.map(([letter, items]) => (
                        <div key={letter} className="flex flex-col gap-0.5">
                          <div className="sticky top-0 bg-[#0e0e16]/85 backdrop-blur-md px-2 py-1 text-[11px] font-black uppercase tracking-wider text-[#8B5CF6] border-b border-gray-800/80">
                            {letter}
                          </div>
                          {items.map((item) => (
                            <Link
                              key={item}
                              prefetch={false}
                              href={getCategoryHref(item)}
                              onClick={() => setSidebarOpen(false)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-300 hover:text-black hover:bg-[#8B5CF6] transition"
                            >
                              {item}
                            </Link>
                          ))}
                        </div>
                      ))}
                    </>
                  ) : (
                    groupedPornstars.map(([letter, items]) => (
                      <div key={letter} className="flex flex-col gap-0.5">
                        <div className="sticky top-0 bg-[#0e0e16]/85 backdrop-blur-md px-2 py-1 text-[11px] font-black uppercase tracking-wider text-[#8B5CF6] border-b border-gray-800/80">
                          {letter}
                        </div>
                        {items.map((item) => (
                          <Link
                            key={item}
                            prefetch={false}
                            href={getPornstarHref(item)}
                            onClick={() => setSidebarOpen(false)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-300 hover:text-black hover:bg-[#8B5CF6] transition"
                          >
                            {item}
                          </Link>
                        ))}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
