'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export default function AutoRetryFeed({ fallbackHref = '/' }: { fallbackHref?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() || ''}`;
  const [phase, setPhase] = useState<'retrying' | 'not-found'>('retrying');

  useEffect(() => {
    setPhase('retrying');
    const storageKey = `isv_retry_${routeKey}`;
    let alreadyRetried = false;
    try {
      alreadyRetried = sessionStorage.getItem(storageKey) === '1';
    } catch {}

    if (!alreadyRetried) {
      try {
        sessionStorage.setItem(storageKey, '1');
      } catch {}
      const timer = setTimeout(() => {
        router.refresh();
      }, 600);
      const fallbackTimer = setTimeout(() => {
        setPhase('not-found');
      }, 4500);
      return () => {
        clearTimeout(timer);
        clearTimeout(fallbackTimer);
      };
    } else {
      try {
        sessionStorage.removeItem(storageKey);
      } catch {}
      setPhase('not-found');
    }
  }, [routeKey, router]);

  const handleGoBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back();
    } else {
      router.push(fallbackHref);
    }
  };

  if (phase === 'retrying') {
    return (
      <div className="my-4">
        <p className="text-xs text-[#8B5CF6] font-semibold mb-3 animate-pulse">
          Refreshing feed...
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-y-7 sm:gap-x-5 sm:gap-y-7">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-video w-full bg-[#161622] rounded animate-pulse" />
              <div className="h-4 w-5/6 bg-[#161622] rounded animate-pulse" />
              <div className="h-3 w-1/3 bg-[#121212] rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0e0e16]/85 backdrop-blur-md border border-gray-800 rounded-2xl p-8 text-center my-6">
      <p className="text-base sm:text-lg font-bold text-white mb-2">Content not found</p>
      <p className="text-xs text-gray-400 mb-5">
        No videos are available on this page right now.
      </p>
      <button
        type="button"
        onClick={handleGoBack}
        className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#8B5CF6] text-white font-bold text-sm rounded-full hover:opacity-90 active:scale-95 transition cursor-pointer"
      >
        ← Go Back
      </button>
    </div>
  );
}
