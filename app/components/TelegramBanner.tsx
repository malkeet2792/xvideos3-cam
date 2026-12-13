'use client';

import { usePathname } from 'next/navigation';

export const TELEGRAM_INVITE_URL = '/telegram';

export function TelegramLogoSvg({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="120" cy="120" r="120" fill="#229ED9" />
      <path
        d="M54.3 118.8C89.3 103.5 112.7 93.4 124.4 88.6C157.8 74.7 164.7 72.3 169.3 72.2C170.3 72.2 172.5 72.4 173.9 73.6C175.1 74.6 175.4 75.9 175.6 76.8C175.8 77.7 176 79.8 175.8 81.4C174 100.3 166.2 146.2 162.2 167.4C160.5 176.4 157.2 179.4 154 179.7C147 180.3 141.7 175.1 134.9 170.6C124.3 163.7 118.3 159.3 108 152.5C96.1 144.7 103.8 140.4 110.6 133.3C112.4 131.5 143.2 103.4 143.8 100.9C143.9 100.6 143.9 99.4 143.2 98.8C142.5 98.2 141.5 98.4 140.7 98.6C139.6 98.8 122.8 110 90.2 132C85.4 135.3 81.1 136.9 77.2 136.8C72.9 136.7 64.7 134.4 58.6 132.4C51.1 130 45.1 128.7 45.6 124.5C45.9 122.3 48.8 120.1 54.3 118.8Z"
        fill="white"
      />
    </svg>
  );
}

export default function TelegramBanner() {
  const pathname = usePathname();
  if (pathname?.startsWith('/reels')) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 pt-3 pb-1">
      <a
        href={TELEGRAM_INVITE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="group block w-full bg-gradient-to-r from-[#0c1d29] via-[#102a3c] to-[#0c1d29] hover:from-[#10293b] hover:via-[#153952] hover:to-[#10293b] border-2 border-[#229ED9] rounded-2xl p-4 sm:p-5 shadow-[0_0_25px_rgba(34,158,217,0.28)] transition"
      >
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-3.5 sm:gap-4">
            <TelegramLogoSvg className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 drop-shadow-lg group-hover:scale-105 transition-transform" />
            <div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  JOIN TELEGRAM
                </span>
                <span className="bg-[#229ED9] text-white text-[11px] font-black px-2.5 py-0.5 rounded-full uppercase">
                  Official VIP Channel
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-200 mt-1">
                Daily Viral Desi MMS, Uncut Indian Clips &amp; Direct Links
              </p>
              <p className="text-xs sm:text-sm font-mono font-bold text-[#38bdf8] underline break-all mt-1">
                {TELEGRAM_INVITE_URL}
              </p>
            </div>
          </div>

          <span className="w-full sm:w-auto text-center bg-[#229ED9] group-hover:bg-[#38bdf8] text-white font-black text-sm sm:text-base px-6 py-3 rounded-full shadow-lg shrink-0 transition">
            JOIN TELEGRAM ↗
          </span>
        </div>
      </a>
    </div>
  );
}
