'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function ProgressBarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() || ''}`;
  const [visible, setVisible] = useState(false);
  const [width, setWidth] = useState(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (tickRef.current) clearInterval(tickRef.current);
    if (hideRef.current) clearTimeout(hideRef.current);
    if (safetyRef.current) clearTimeout(safetyRef.current);
    tickRef.current = null;
    hideRef.current = null;
    safetyRef.current = null;
  };

  useEffect(() => {
    clearTimers();
    if (visible) {
      setWidth(100);
      hideRef.current = setTimeout(() => {
        setVisible(false);
        setWidth(0);
      }, 160);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  useEffect(() => {
    const startBar = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a') as HTMLAnchorElement | null;
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;

      const rawHref = anchor.getAttribute('href') || '';
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('javascript:')) {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        if (nextUrl.origin !== window.location.origin) return;
        if (nextUrl.pathname === window.location.pathname && nextUrl.search === window.location.search) {
          return;
        }
      } catch {
        return;
      }

      clearTimers();
      setVisible(true);
      setWidth(28);

      tickRef.current = setInterval(() => {
        setWidth((prev) => (prev >= 88 ? prev : prev + Math.max(2, (90 - prev) * 0.18)));
      }, 180);

      safetyRef.current = setTimeout(() => {
        clearTimers();
        setVisible(false);
        setWidth(0);
      }, 8000);
    };

    document.addEventListener('click', startBar);
    return () => {
      document.removeEventListener('click', startBar);
      clearTimers();
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-[9999] h-[3px] bg-black/30 pointer-events-none"
    >
      <div
        className="h-full bg-[#8B5CF6] transition-all duration-150 ease-out shadow-[0_0_8px_#8B5CF6]"
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export default function InstantProgressBar() {
  return (
    <Suspense fallback={null}>
      <ProgressBarInner />
    </Suspense>
  );
}
