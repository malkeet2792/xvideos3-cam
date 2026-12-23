'use client';
import ExoNativeAd from '../components/ExoNativeAd';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../lib/supabase';
import { signInWithGoogle } from '../lib/authHistory';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!supabase) {
      setError(
        'Supabase keys are missing. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel Environment Variables and redeploy.'
      );
      return;
    }

    setLoading(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    router.push('/history');
    router.refresh();
  };

  const handleGoogleLogin = async () => {
    setError('');
    const { error: oauthErr } = await signInWithGoogle();
    if (oauthErr) setError(oauthErr);
  };

  return (
    <div className="min-h-screen bg-[#050507] text-[#ddd] flex flex-col">
      <ExoNativeAd position="top" />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-[#12121c] border border-gray-800 rounded-2xl p-8 shadow-2xl">
          <h1 className="text-2xl font-black text-white text-center mb-2">
            Sign In to <span className="text-[#8B5CF6]">IndianSexVideo.tv</span>
          </h1>
          <p className="text-sm text-gray-400 text-center mb-6">
            Access your private watch history across devices.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full py-3 px-4 rounded-xl bg-white hover:bg-gray-100 text-black font-bold text-sm flex items-center justify-center gap-3 transition mb-6 cursor-pointer"
          >
            <span>Continue with Google</span>
          </button>

          <div className="flex items-center gap-3 my-6">
            <div className="h-px bg-gray-800 flex-1" />
            <span className="text-xs text-gray-500 uppercase font-bold">or email</span>
            <div className="h-px bg-gray-800 flex-1" />
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-400 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-white/10 border border-gray-700 focus:border-[#8B5CF6] rounded-xl px-4 py-3 text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 mb-1.5">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/10 border border-gray-700 focus:border-[#8B5CF6] rounded-xl px-4 py-3 text-white outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#8B5CF6] hover:bg-[#ffaa33] text-black font-black rounded-xl transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Signing In...' : 'SIGN IN'}
            </button>
          </form>

          <p className="text-sm text-gray-400 text-center mt-6">
            Don&apos;t have an account?{' '}
            <Link prefetch={false} href="/signup" className="text-[#8B5CF6] font-bold hover:underline">
              Sign Up Free
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}