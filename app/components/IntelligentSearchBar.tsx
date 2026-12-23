'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import {
  INTENT_STORAGE_KEY,
  RECENT_SEARCHES_KEY,
  extractClientKeywords,
  saveUserIntent,
} from './UserIntentTracker';

type SuggestionItem = {
  label: string;
  type: 'recent' | 'interest' | 'desi' | 'category' | 'pornstar' | 'video';
};

const DEFAULT_TRENDING_HINTS: SuggestionItem[] = [
  { label: 'Indian Sex Video', type: 'desi' },
  { label: 'Desi MMS', type: 'desi' },
  { label: 'Indian Bhabhi', type: 'desi' },
  { label: 'Desi Aunty', type: 'desi' },
  { label: 'Viral Desi MMS', type: 'desi' },
  { label: 'Hindi Audio Sex', type: 'desi' },
  { label: 'Telugu Sex Video', type: 'desi' },
  { label: 'Indian Web Series 18+', type: 'desi' },
];

const BADGE_STYLE: Record<SuggestionItem['type'], { text: string; cls: string }> = {
  recent: { text: 'RECENT', cls: 'bg-emerald-500/20 text-emerald-300' },
  interest: { text: 'FOR YOU', cls: 'bg-purple-500/20 text-purple-300' },
  desi: { text: 'TRENDING', cls: 'bg-[#8B5CF6]/20 text-[#8B5CF6]' },
  category: { text: 'CATEGORY', cls: 'bg-blue-500/20 text-blue-300' },
  pornstar: { text: 'STAR', cls: 'bg-pink-500/20 text-pink-300' },
  video: { text: 'SUGGESTED', cls: 'bg-neutral-700 text-neutral-300' },
};

export default function IntelligentSearchBar({
  initialQuery = '',
}: {
  initialQuery?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams?.get('q') || initialQuery || '';

  const [query, setQuery] = useState<string>(urlQuery);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [open, setOpen] = useState<boolean>(false);
  const [activeIdx, setActiveIdx] = useState<number>(-1);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setQuery(urlQuery);
    setIsSearching(false);
  }, [urlQuery, pathname]);

  useEffect(() => {
    if (!isSearching) return;
    const safetyTimer = setTimeout(() => setIsSearching(false), 8000);
    return () => clearTimeout(safetyTimer);
  }, [isSearching]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const buildLocalPersonalizedHints = (term: string): SuggestionItem[] => {
    const lower = term.toLowerCase().trim();
    const out: SuggestionItem[] = [];
    const seen = new Set<string>();

    const push = (label: string, type: SuggestionItem['type']) => {
      const k = label.toLowerCase().trim();
      if (!k || seen.has(k)) return;
      seen.add(k);
      out.push({ label: label.trim(), type });
    };

    try {
      const rawRecent = localStorage.getItem(RECENT_SEARCHES_KEY);
      const recent: string[] = rawRecent ? JSON.parse(rawRecent) : [];
      for (const r of recent) {
        if (!lower || r.toLowerCase().includes(lower)) push(r, 'recent');
      }
    } catch {}

    try {
      const rawIntent = localStorage.getItem(INTENT_STORAGE_KEY);
      const intents: string[] = rawIntent ? JSON.parse(rawIntent) : [];
      for (const kw of intents.slice(0, 6)) {
        const formatted = kw.replace(/\b\w/g, (c) => c.toUpperCase());
        if (!lower || formatted.toLowerCase().includes(lower)) {
          push(formatted, 'interest');
        }
      }
    } catch {}

    for (const item of DEFAULT_TRENDING_HINTS) {
      if (!lower || item.label.toLowerCase().includes(lower)) {
        push(item.label, item.type);
      }
    }

    return out.slice(0, 10);
  };

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    const local = buildLocalPersonalizedHints(trimmed);
    setSuggestions(local);
    setActiveIdx(-1);

    if (!trimmed) return;

    const timer = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(trimmed)}`, {
          signal: ctrl.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data?.hints)) {
          const seen = new Set(local.map((x) => x.label.toLowerCase()));
          const remote: SuggestionItem[] = [];
          for (const h of data.hints) {
            if (h?.label && !seen.has(h.label.toLowerCase())) {
              seen.add(h.label.toLowerCase());
              remote.push({ label: h.label, type: h.type || 'video' });
            }
          }
          setSuggestions([...local, ...remote].slice(0, 12));
        }
      } catch {}
    }, 120);

    return () => clearTimeout(timer);
  }, [query, open]);

  const submitSearch = (targetTerm: string) => {
    const clean = targetTerm.trim();
    setOpen(false);
    if (!clean) {
      setIsSearching(false);
      router.push('/');
      return;
    }
    setQuery(clean);
    if (clean.toLowerCase() !== urlQuery.trim().toLowerCase() || pathname !== '/') {
      setIsSearching(true);
    }
    const extracted = extractClientKeywords(clean);
    saveUserIntent([clean.toLowerCase(), ...extracted], clean);
    router.push(`/?q=${encodeURIComponent(clean)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIdx >= 0 && suggestions[activeIdx]) {
      e.preventDefault();
      submitSearch(suggestions[activeIdx].label);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapRef} className="relative flex-1 min-w-[200px] max-w-xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitSearch(query);
        }}
        className="flex items-center gap-1.5"
      >
        <div className="relative flex-1">
          <input
            type="text"
            name="q"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search Indian, Desi MMS, Bhabhi, Telugu..."
            autoComplete="off"
            aria-label="Search videos"
            className="w-full bg-[#1a1a1a] text-white text-sm pl-4 pr-8 py-2 rounded-full border border-gray-700 focus:border-[#8B5CF6] focus:outline-none"
          />
          {query && !isSearching && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIdx(-1);
                setOpen(true);
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white text-xs cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={isSearching}
          className="bg-[#8B5CF6] hover:bg-[#ffaa33] disabled:opacity-90 text-black font-black text-xs sm:text-sm px-4 py-2 rounded-full shrink-0 transition cursor-pointer flex items-center gap-1.5"
        >
          {isSearching ? (
            <>
              <span className="inline-block w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
              <span>Searching...</span>
            </>
          ) : (
            <span>Search</span>
          )}
        </button>
      </form>

      {isSearching && (
        <div className="fixed top-[62px] left-1/2 -translate-x-1/2 z-[10000] bg-[#161622] border border-[#8B5CF6] text-[#8B5CF6] px-4 py-1.5 rounded-full shadow-2xl flex items-center gap-2 text-xs font-black pointer-events-none">
          <span className="inline-block w-3.5 h-3.5 border-2 border-[#8B5CF6] border-t-transparent rounded-full animate-spin" />
          <span>Searching for &ldquo;{query}&rdquo;...</span>
        </div>
      )}

      {open && !isSearching && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 mt-1.5 bg-[#12121c] border border-gray-700 rounded-2xl shadow-2xl z-[9999] max-h-80 overflow-y-auto">
          {suggestions.map((item, idx) => {
            const badge = BADGE_STYLE[item.type] || BADGE_STYLE.video;
            const isHighlighted = idx === activeIdx;
            return (
              <button
                key={`${item.type}-${item.label}-${idx}`}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  submitSearch(item.label);
                }}
                className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-2 text-xs sm:text-sm border-b border-gray-800/70 last:border-b-0 transition cursor-pointer ${
                  isHighlighted
                    ? 'bg-[#8B5CF6]/20 text-[#8B5CF6]'
                    : 'text-gray-200 hover:bg-[#1f1f1f]'
                }`}
              >
                <span className="truncate font-medium">🔍 {item.label}</span>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 ${badge.cls}`}
                >
                  {badge.text}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
