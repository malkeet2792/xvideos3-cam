'use client';

import { useEffect, useRef, useState } from 'react';

const zoomCache = new Map<string, number>();
let activeScans = 0;
const scanQueue: Array<() => void> = [];

function pumpQueue() {
  while (activeScans < 3 && scanQueue.length > 0) {
    const next = scanQueue.shift();
    if (next) next();
  }
}

function readPersistedZoom(src: string): number | undefined {
  if (zoomCache.has(src)) return zoomCache.get(src);
  if (typeof window === 'undefined') return undefined;
  try {
    const saved = sessionStorage.getItem(`tz2:${src}`);
    if (saved) {
      const val = Number(saved);
      if (val >= 1) {
        zoomCache.set(src, val);
        return val;
      }
    }
  } catch {}
  return undefined;
}

function savePersistedZoom(src: string, val: number) {
  zoomCache.set(src, val);
  try {
    sessionStorage.setItem(`tz2:${src}`, String(val));
  } catch {}
}

function detectBlackBarZoom(img: HTMLImageElement): number {
  const w = 64;
  const h = 36;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 1.02;

  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const isDarkPixel = (idx: number) =>
    data[idx] < 46 && data[idx + 1] < 46 && data[idx + 2] < 46;

  const isBlackCol = (x: number): boolean => {
    let darkPixels = 0;
    for (let y = 2; y < h - 2; y++) {
      if (isDarkPixel((y * w + x) * 4)) darkPixels++;
    }
    return darkPixels / (h - 4) >= 0.82;
  };

  const isBlackRow = (y: number): boolean => {
    let darkPixels = 0;
    for (let x = 2; x < w - 2; x++) {
      if (isDarkPixel((y * w + x) * 4)) darkPixels++;
    }
    return darkPixels / (w - 4) >= 0.82;
  };

  let leftBars = 0;
  while (leftBars < Math.floor(w * 0.44) && isBlackCol(leftBars)) leftBars++;

  let rightBars = 0;
  while (rightBars < Math.floor(w * 0.44) && isBlackCol(w - 1 - rightBars)) rightBars++;

  let topBars = 0;
  while (topBars < Math.floor(h * 0.42) && isBlackRow(topBars)) topBars++;

  let bottomBars = 0;
  while (bottomBars < Math.floor(h * 0.42) && isBlackRow(h - 1 - bottomBars)) bottomBars++;

  let zoomX = 1.02;
  const totalBlackCols = leftBars + rightBars;
  if (totalBlackCols >= 2) {
    const activeW = Math.max(0.28, (w - totalBlackCols) / w);
    zoomX = 1.06 / activeW;
  }

  let zoomY = 1.02;
  const totalBlackRows = topBars + bottomBars;
  if (totalBlackRows >= 2) {
    const activeH = Math.max(0.3, (h - totalBlackRows) / h);
    zoomY = 1.06 / activeH;
  }

  return Math.min(3.8, Number(Math.max(zoomX, zoomY).toFixed(2)));
}

export default function SmartThumbnail({
  src,
  alt,
  className = '',
  priority = false,
  noZoom = false,
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  noZoom?: boolean;
}) {
  const skipZoom = noZoom || src.includes('/api/tg-thumb');
  const [zoom, setZoom] = useState<number>(() => readPersistedZoom(src) || 1.02);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!src || skipZoom) return;
    const cached = readPersistedZoom(src);
    if (cached !== undefined) {
      setZoom(cached);
      return;
    }

    let cancelled = false;
    let observer: IntersectionObserver | null = null;
    let delayTimer: ReturnType<typeof setTimeout> | null = null;

    const enqueueScan = () => {
      if (cancelled || zoomCache.has(src)) return;
      scanQueue.push(() => {
        if (cancelled || zoomCache.has(src)) {
          pumpQueue();
          return;
        }
        activeScans++;
        const probe = new Image();
        probe.crossOrigin = 'anonymous';
        probe.src = `/api/thumb-scan?url=${encodeURIComponent(src)}`;

        const finish = (val: number) => {
          activeScans = Math.max(0, activeScans - 1);
          savePersistedZoom(src, val);
          if (!cancelled) setZoom(val);
          pumpQueue();
        };

        probe.onload = () => {
          try {
            let computed = 1.02;
            if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
              const ratio = probe.naturalWidth / probe.naturalHeight;
              if (ratio < 1.65) {
                computed = Math.min(3.8, Number(((16 / 9) / ratio).toFixed(2)));
              }
            }
            const barZoom = detectBlackBarZoom(probe);
            finish(Math.max(computed, barZoom));
          } catch {
            finish(1.02);
          }
        };

        probe.onerror = () => finish(1.02);
      });
      pumpQueue();
    };

    if (priority) {
      delayTimer = setTimeout(enqueueScan, 350);
    } else {
      delayTimer = setTimeout(() => {
        if (cancelled) return;
        const el = imgRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') {
          enqueueScan();
          return;
        }
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              observer?.disconnect();
              enqueueScan();
            }
          },
          { rootMargin: '250px' }
        );
        observer.observe(el);
      }, 1800);
    }

    return () => {
      cancelled = true;
      if (delayTimer) clearTimeout(delayTimer);
      observer?.disconnect();
    };
  }, [src, priority]);

  if (skipZoom) {
    return (
      <div className="relative w-full h-full overflow-hidden bg-black flex items-center justify-center">
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          width={320}
          height={180}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding={priority ? 'sync' : 'async'}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-contain object-center ${className}`}
        />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-105">
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          width={320}
          height={180}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding={priority ? 'sync' : 'async'}
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            const el = e.currentTarget;
            if (el.naturalWidth > 0 && el.naturalHeight > 0) {
              const ratio = el.naturalWidth / el.naturalHeight;
              if (ratio < 1.65 && zoom <= 1.05) {
                const quickZoom = Math.min(3.8, Number(((16 / 9) / ratio).toFixed(2)));
                savePersistedZoom(src, quickZoom);
                setZoom(quickZoom);
              }
            }
          }}
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center center',
          }}
          className={`w-full h-full object-cover object-center ${className}`}
        />
      </div>
    </div>
  );
}
