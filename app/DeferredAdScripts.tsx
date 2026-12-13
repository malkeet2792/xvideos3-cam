'use client';

import { useEffect } from 'react';

export default function DeferredAdScripts() {
  useEffect(() => {
    let loaded = false;

    const loadNativeProvider = () => {
      if (loaded) return;
      loaded = true;
      cleanup();

      const src = 'https://a.magsrv.com/ad-provider.js';
      if (document.querySelector(`script[src="${src}"]`)) return;
      const s = document.createElement('script');
      s.async = true;
      s.type = 'application/javascript';
      s.src = src;
      document.body.appendChild(s);
    };

    const events = ['scroll', 'touchstart', 'mousemove', 'click', 'keydown'];
    const cleanup = () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, loadNativeProvider));
    };

    events.forEach((ev) =>
      window.addEventListener(ev, loadNativeProvider, { passive: true, once: true })
    );
    const timer = setTimeout(loadNativeProvider, 3500);

    return cleanup;
  }, []);

  return null;
}
