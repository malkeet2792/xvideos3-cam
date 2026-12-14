'use client';

import { Suspense, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import IntelligentSearchBar from './IntelligentSearchBar';

export default function SiteHeader({
  initialQuery = '',
}: {
  initialQuery?: string;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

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

          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-[#111] border-r border-gray-800 p-5 flex flex-col gap-3 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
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
              className="w-full py-3 px-4 rounded-xl bg-[#1a1a1a] hover:bg-[#FF9900] text-white hover:text-black border border-gray-800 hover:border-[#FF9900] font-black text-sm transition flex items-center justify-between"
            >
              <span>All Categories</span>
              <span>→</span>
            </Link>

            <Link
              prefetch={false}
              href="/pornstars"
              onClick={() => setSidebarOpen(false)}
              className="w-full py-3 px-4 rounded-xl bg-[#1a1a1a] hover:bg-[#FF9900] text-white hover:text-black border border-gray-800 hover:border-[#FF9900] font-black text-sm transition flex items-center justify-between"
            >
              <span>Pornstars</span>
              <span>→</span>
            </Link>
          </aside>
        </div>
      )}
    </>
  );
}
