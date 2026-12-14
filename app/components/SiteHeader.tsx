'use client';

import { Suspense, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import IntelligentSearchBar from './IntelligentSearchBar';
import { ALL_SITE_CATEGORIES, toCategorySlug } from '../lib/seoData';

function getCategoryHref(name: string): string {
  const lower = name.trim().toLowerCase();
  if (lower === 'web series') return '/web-series';
  if (lower === 'viral desi mms') return '/viral-desi-mms';
  return `/category/${toCategorySlug(name)}`;
}

export default function SiteHeader({
  initialQuery = '',
}: {
  initialQuery?: string;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [catFilter, setCatFilter] = useState('');

  const filteredCategories = useMemo(() => {
    const q = catFilter.trim().toLowerCase();
    if (!q) return ALL_SITE_CATEGORIES;
    return ALL_SITE_CATEGORIES.filter((c) => c.toLowerCase().includes(q));
  }, [catFilter]);

  if (pathname?.startsWith('/reels')) return null;

  return (
    <>
      <header className="bg-[#111] px-4 py-3 border-b border-gray-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="p-2 rounded-lg bg-[#1a1a1a] hover:bg-[#262626] border border-gray-800 hover:border-[#FF9900] text-white transition cursor-pointer"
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
              <span className="text-[#FF9900]">INDIANSEXVIDEO</span>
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
              className="bg-[#FF9900] hover:bg-[#ffaa33] text-black font-black text-xs px-3.5 py-2 rounded-full transition"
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

          <aside className="relative z-10 w-80 max-w-[86vw] h-full bg-[#111] border-r border-gray-800 p-4 flex flex-col gap-2.5 shadow-2xl">
            <div className="flex items-center justify-between pb-2.5 border-b border-gray-800 shrink-0">
              <span className="text-lg font-black tracking-tighter">
                <span className="text-[#FF9900]">INDIANSEXVIDEO</span>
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

            <Link
              prefetch={false}
              href="/categories"
              onClick={() => setSidebarOpen(false)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FF9900] hover:bg-[#ffaa33] text-black font-black text-sm transition flex items-center justify-between shrink-0"
            >
              <span>All Categories ({ALL_SITE_CATEGORIES.length})</span>
              <span>→</span>
            </Link>

            <Link
              prefetch={false}
              href="/pornstars"
              onClick={() => setSidebarOpen(false)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#1a1a1a] hover:bg-[#FF9900] text-white hover:text-black border border-gray-800 hover:border-[#FF9900] font-black text-sm transition flex items-center justify-between shrink-0"
            >
              <span>Pornstars</span>
              <span>→</span>
            </Link>

            <div className="pt-2 border-t border-gray-800 flex flex-col min-h-0 flex-1">
              <div className="flex items-center justify-between mb-2 shrink-0">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Browse All Categories
                </span>
                <span className="text-[11px] text-gray-500">{filteredCategories.length}</span>
              </div>

              <input
                type="search"
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                placeholder="Filter categories..."
                className="w-full mb-2 px-3 py-1.5 rounded-lg bg-[#181818] border border-gray-800 focus:border-[#FF9900] text-xs text-white placeholder-gray-500 outline-none shrink-0"
              />

              <div className="overflow-y-auto pr-1 flex flex-col gap-1 flex-1">
                {filteredCategories.map((cat) => (
                  <Link
                    key={cat}
                    prefetch={false}
                    href={getCategoryHref(cat)}
                    onClick={() => setSidebarOpen(false)}
                    className="px-3 py-2 rounded-lg text-xs font-semibold text-gray-300 hover:text-black hover:bg-[#FF9900] transition flex items-center justify-between"
                  >
                    <span>{cat}</span>
                    <span className="text-[10px] opacity-60">›</span>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
