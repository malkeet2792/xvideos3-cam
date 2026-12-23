'use client';
import { buildWatchPath } from "../../lib/watchUrl";
import ExoNativeAd from '../components/ExoNativeAd';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import VideoCard from '../VideoCard';
import { supabase } from '../lib/supabase';
import {
  type HistoryVideo,
  getLoggedInUser,
  getCloudWatchHistory,
  clearCloudWatchHistory,
} from '../lib/authHistory';

export default function HistoryPage() {
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [videos, setVideos] = useState<HistoryVideo[]>([]);
  const [clearing, setClearing] = useState(false);

  const loadHistory = useCallback(async () => {
    const user = await getLoggedInUser();
    if (!user) {
      setUserEmail(null);
      setVideos([]);
      setLoading(false);
      return;
    }

    setUserEmail(user.email || 'Member');
    const history = await getCloudWatchHistory();
    setVideos(history);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadHistory();

    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        loadHistory();
      } else {
        setUserEmail(null);
        setVideos([]);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [loadHistory]);

  const handleClear = async () => {
    setClearing(true);
    const ok = await clearCloudWatchHistory();
    if (ok) setVideos([]);
    setClearing(false);
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    setUserEmail(null);
    setVideos([]);
  };

  return (
    <div className="min-h-screen bg-[#050507] text-[#ddd]">
      <ExoNativeAd position="top" />

      <main className="max-w-7xl mx-auto px-4 py-10">
        <ExoNativeAd position="infeed" />
        {loading ? (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="bg-[#1a1a1a] rounded-2xl aspect-video animate-pulse" />
            ))}
          </div>
        ) : !userEmail ? (
          <div className="max-w-lg mx-auto mt-12 bg-[#12121c] border border-gray-800 rounded-2xl p-8 text-center shadow-2xl">
            <div className="text-5xl mb-4">🔒</div>
            <h1 className="text-2xl font-black text-white mb-2">
              Sign In to View Watch History
            </h1>
            <p className="text-gray-400 text-sm mb-8 leading-relaxed">
              Watch history is private and only saved for registered members. Sign in or create a free account to track the videos you watch.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link prefetch={false}
                href="/login"
                className="px-8 py-3.5 bg-[#8B5CF6] hover:bg-[#ffaa33] text-black font-black rounded-full transition"
              >
                SIGN IN
              </Link>
              <Link prefetch={false}
                href="/signup"
                className="px-8 py-3.5 bg-white/10 hover:bg-[#333] text-white border border-gray-700 font-black rounded-full transition"
              >
                SIGN UP FREE
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between flex-wrap gap-3 mb-8">
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-[#8B5CF6]">
                  Watch History
                </h1>
                <p className="text-xs text-gray-400 mt-1">Signed in as {userEmail}</p>
              </div>
              {videos.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={clearing}
                  className="text-sm font-bold bg-white/10 hover:bg-red-600 text-gray-300 hover:text-white px-4 py-2 rounded-full transition disabled:opacity-50 cursor-pointer"
                >
                  {clearing ? 'Clearing...' : 'Clear History'}
                </button>
              )}
            </div>

            {videos.length === 0 ? (
              <div className="bg-[#12121c] border border-gray-800 rounded-2xl p-12 text-center">
                <p className="text-gray-300 text-lg font-bold mb-2">No watched videos yet</p>
                <p className="text-gray-500 text-sm mb-6">
                  Videos you watch while signed in will appear here automatically.
                </p>
                <Link prefetch={false}
                  href="/"
                  className="inline-block px-8 py-3 bg-[#8B5CF6] text-white font-black rounded-full hover:bg-[#ffaa33] transition"
                >
                  Browse Videos
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                {videos.map((v) => (
                  <Link prefetch={false} key={v.id} href={buildWatchPath(v.id, v.title)} className="block">
                    <VideoCard video={v} />
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}