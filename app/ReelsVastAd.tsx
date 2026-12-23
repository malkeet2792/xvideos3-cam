'use client';

import { useEffect, useState } from 'react';
import { EXO_REELS_VAST_URL } from './ExoGlobalAds';

interface ReelsVastCreative {
  kind: 'banner' | 'video';
  assetUrl: string;
  clickThrough: string;
  impressions: string[];
  width?: number;
  height?: number;
}

function firePixels(urls: string[]) {
  urls.forEach((url) => {
    if (!url) return;
    const img = new Image();
    img.src = url;
  });
}

async function resolveReelsVast(url: string, depth = 0): Promise<ReelsVastCreative | null> {
  if (depth > 3) return null;

  try {
    const res = await fetch(url, { credentials: 'omit' });
    if (!res.ok) return null;

    const xmlText = await res.text();
    if (!xmlText || !xmlText.includes('<VAST')) return null;

    const parser = new DOMParser();
    const xml = parser.parseFromString(xmlText, 'text/xml');

    const impressions = Array.from(xml.querySelectorAll('Impression'))
      .map((el) => el.textContent?.trim() || '')
      .filter(Boolean);

    const wrapperUri = xml.querySelector('VASTAdTagURI')?.textContent?.trim();
    if (wrapperUri) {
      const nested = await resolveReelsVast(wrapperUri, depth + 1);
      if (!nested) return null;
      return {
        ...nested,
        impressions: [...impressions, ...nested.impressions],
      };
    }

    // 1. Check for NonLinear In-Video Banner creative first
    const nonLinear = xml.querySelector('NonLinear');
    if (nonLinear) {
      const staticRes = nonLinear.querySelector('StaticResource')?.textContent?.trim() || '';
      const clickThrough =
        nonLinear.querySelector('NonLinearClickThrough')?.textContent?.trim() || '';
      if (staticRes) {
        return {
          kind: 'banner',
          assetUrl: staticRes,
          clickThrough,
          impressions,
          width: Number(nonLinear.getAttribute('width')) || 300,
          height: Number(nonLinear.getAttribute('height')) || 250,
        };
      }
    }

    // 2. Fallback to Linear MediaFile if ExoClick returns a video creative
    const mediaFiles = Array.from(xml.querySelectorAll('MediaFile'));
    const mp4File =
      mediaFiles.find((el) =>
        (el.getAttribute('type') || '').toLowerCase().includes('mp4')
      ) || mediaFiles[0];

    const mediaUrl = mp4File?.textContent?.trim() || '';
    if (!mediaUrl) return null;

    const clickThrough =
      xml.querySelector('VideoClicks > ClickThrough')?.textContent?.trim() || '';

    return {
      kind: 'video',
      assetUrl: mediaUrl,
      clickThrough,
      impressions,
    };
  } catch {
    return null;
  }
}

export default function ReelsVastAd() {
  const [creative, setCreative] = useState<ReelsVastCreative | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    resolveReelsVast(EXO_REELS_VAST_URL).then((res) => {
      if (!active || !res) return;
      firePixels(res.impressions);
      setCreative(res);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!creative || dismissed) return null;

  return (
    <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] bg-black/90 border border-gray-700 rounded-xl shadow-2xl p-2">
      <div className="flex items-center justify-between gap-3 mb-1 px-1">
        <span className="text-[10px] font-black uppercase tracking-wider text-[#8B5CF6]">
          Ad
        </span>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Close ad"
          className="text-xs font-bold text-gray-300 hover:text-white px-1.5 py-0.5 rounded bg-white/10"
        >
          ✕
        </button>
      </div>

      {creative.kind === 'banner' ? (
        <a
          href={creative.clickThrough || '#'}
          target="_blank"
          rel="noopener noreferrer"
          className="block overflow-hidden rounded-lg"
        >
          <img
            src={creative.assetUrl}
            alt="Sponsored"
            style={{
              maxWidth: creative.width ? `${creative.width}px` : '300px',
              maxHeight: creative.height ? `${creative.height}px` : '250px',
            }}
            className="w-auto h-auto object-contain mx-auto"
          />
        </a>
      ) : (
        <video
          src={creative.assetUrl}
          autoPlay
          muted
          loop
          playsInline
          onClick={() => {
            if (creative.clickThrough) {
              window.open(creative.clickThrough, '_blank', 'noopener,noreferrer');
            }
          }}
          className="w-64 sm:w-72 aspect-video object-cover rounded-lg cursor-pointer"
        />
      )}
    </div>
  );
}
