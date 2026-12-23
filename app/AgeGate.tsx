'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const AGE_VERIFIED_KEY = 'hubtube_age_verified_18_v1';

export default function AgeGate() {
  const [showBar, setShowBar] = useState(false);

  useEffect(() => {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
    const isBot =
      /bot|crawl|spider|slurp|yandex|bingpreview|mediapartners|adsbot|google|duckduckgo|baidu/i.test(
        ua
      ) || Boolean((navigator as Navigator & { webdriver?: boolean }).webdriver);

    if (isBot) return;

    try {
      if (localStorage.getItem(AGE_VERIFIED_KEY) !== 'true') {
        setShowBar(true);
      }
    } catch {
      setShowBar(true);
    }
  }, []);

  const handleConfirm = () => {
    try {
      localStorage.setItem(AGE_VERIFIED_KEY, 'true');
      document.cookie = 'hubtube_age_ok=1; path=/; max-age=31536000; SameSite=Lax';
    } catch {}
    setShowBar(false);
  };

  if (!showBar) return null;

  return (
    <div
      role="dialog"
      aria-label="18+ Age Verification"
      className="fixed bottom-0 inset-x-0 z-[99999] bg-[#0e0e16]/85 backdrop-blur-md/95 border-t-2 border-[#8B5CF6] px-4 py-3 shadow-2xl"
    >
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-gray-300">
        <p className="text-center sm:text-left leading-snug">
          <strong className="text-[#8B5CF6]">18+ Only.</strong> By continuing you confirm you are 18+ and agree to our{' '}
          <Link prefetch={false} href="/terms" onClick={handleConfirm} className="underline hover:text-white">Terms</Link>,{' '}
          <Link prefetch={false} href="/privacy" onClick={handleConfirm} className="underline hover:text-white">Privacy</Link>, and{' '}
          <Link prefetch={false} href="/2257" onClick={handleConfirm} className="underline hover:text-white">2257 Notice</Link>.
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleConfirm}
            className="px-5 py-2 bg-[#8B5CF6] hover:bg-[#ffaa33] text-black font-black text-xs rounded-full transition cursor-pointer"
          >
            I AM 18+
          </button>
          <a
            href="https://www.google.com"
            className="px-4 py-2 bg-white/10 hover:bg-red-600 text-gray-300 hover:text-white font-bold text-xs rounded-full border border-gray-700 transition"
          >
            EXIT
          </a>
        </div>
      </div>
    </div>
  );
}
