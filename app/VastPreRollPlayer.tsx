'use client';

import { useEffect, useRef, useState } from 'react';
import { EXO_VAST_TAG_URL } from './ExoGlobalAds';

interface VastResult {
  mediaUrl: string;
  clickThrough: string;
  impressions: string[];
  completeTrackers: string[];
}

function firePixels(urls: string[]) {
  urls.forEach((url) => {
    if (!url) return;
    const img = new Image();
    img.src = url;
  });
}

async function resolveVast(url: string, depth = 0): Promise<VastResult | null> {
  if (depth > 3) return null;

  try {
    const res = await fetch(url, { credentials: 'omit' });
    if (!res.ok) return null;

    const xmlText = await res.text();
    const parser = new DOMParser();
    const xml = parser.parseFromString(xmlText, 'text/xml');

    const impressions = Array.from(xml.querySelectorAll('Impression'))
      .map((el) => el.textContent?.trim() || '')
      .filter(Boolean);

    const completeTrackers = Array.from(
      xml.querySelectorAll('Tracking[event="complete"]')
    )
      .map((el) => el.textContent?.trim() || '')
      .filter(Boolean);

    const wrapperUri = xml.querySelector('VASTAdTagURI')?.textContent?.trim();
    if (wrapperUri) {
      const nested = await resolveVast(wrapperUri, depth + 1);
      if (!nested) return null;
      return {
        mediaUrl: nested.mediaUrl,
        clickThrough: nested.clickThrough,
        impressions: [...impressions, ...nested.impressions],
        completeTrackers: [...completeTrackers, ...nested.completeTrackers],
      };
    }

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
      mediaUrl,
      clickThrough,
      impressions,
      completeTrackers,
    };
  } catch {
    return null;
  }
}

export default function VastPreRollPlayer({
  embedUrl,
  title,
  poster,
  className = 'w-full h-full',
}: {
  embedUrl: string;
  title?: string;
  poster?: string;
  className?: string;
}) {
  const [phase, setPhase] = useState<'idle' | 'loading' | 'ad' | 'video'>('idle');
  const [adData, setAdData] = useState<VastResult | null>(null);
  const [skipLeft, setSkipLeft] = useState(5);
  const [muted, setMuted] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (phase !== 'ad' || skipLeft <= 0) return;
    const timer = setTimeout(() => setSkipLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [phase, skipLeft]);

  async function handlePlayClick() {
    setPhase('loading');
    const vast = await resolveVast(EXO_VAST_TAG_URL);
    if (!vast || !vast.mediaUrl) {
      setPhase('video');
      return;
    }

    setAdData(vast);
    setSkipLeft(5);
    firePixels(vast.impressions);
    setPhase('ad');
  }

  function handleAdComplete() {
    if (adData?.completeTrackers.length) {
      firePixels(adData.completeTrackers);
    }
    setPhase('video');
  }

  if (phase === 'video') {
    if (embedUrl.startsWith('/api/tg-stream/')) {
      return (
        <video
          src={embedUrl}
          poster={poster}
          controls
          autoPlay
          playsInline
          className="w-full h-full object-contain bg-black"
        />
      );
    }
    return (
      <iframe
        src={embedUrl}
        title={title || 'Video Player'}
        className={className}
        frameBorder="0"
        allowFullScreen
        allow="autoplay; fullscreen; encrypted-media"
      />
    );
  }

  if (phase === 'ad' && adData) {
    return (
      <div className="relative w-full h-full bg-black select-none">
        <video
          ref={videoRef}
          src={adData.mediaUrl}
          autoPlay
          playsInline
          muted={muted}
          onEnded={handleAdComplete}
          onError={() => setPhase('video')}
          onClick={() => {
            if (adData.clickThrough) {
              window.open(adData.clickThrough, '_blank', 'noopener,noreferrer');
            }
          }}
          className="w-full h-full object-contain cursor-pointer"
        />

        <span className="absolute top-3 left-3 bg-black/75 text-[#FF9900] text-xs font-bold px-2.5 py-1 rounded">
          Ad
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMuted((m) => !m);
          }}
          className="absolute bottom-3 left-3 bg-black/80 hover:bg-black text-white text-xs font-bold px-3 py-1.5 rounded border border-gray-700"
        >
          {muted ? 'Unmute' : 'Mute'}
        </button>

        {skipLeft > 0 ? (
          <div className="absolute bottom-3 right-3 bg-black/80 text-gray-200 text-xs sm:text-sm font-bold px-4 py-2 rounded border border-gray-700">
            Skip Ad in {skipLeft}s
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setPhase('video');
            }}
            className="absolute bottom-3 right-3 bg-[#FF9900] hover:bg-[#ffaa33] text-black text-xs sm:text-sm font-black px-4 py-2 rounded transition"
          >
            Skip Ad →
          </button>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handlePlayClick}
      className="relative w-full h-full bg-black flex items-center justify-center group cursor-pointer"
      aria-label={`Play ${title || 'Video'}`}
    >
      {poster && (
        <img
          src={poster}
          alt={title || 'Video Thumbnail'}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-75 group-hover:opacity-90 transition"
        />
      )}
      <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
        <div className="flex items-center gap-2 bg-[#FF9900] group-hover:bg-[#ffaa33] text-black font-black text-sm sm:text-base px-6 py-3 rounded-full shadow-xl transition">
          {phase === 'loading' ? 'Loading...' : '▶ Play Video'}
        </div>
      </div>
    </button>
  );
}
