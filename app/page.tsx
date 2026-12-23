import ExoNativeAd from './components/ExoNativeAd';
import AdaptiveNarrowSearch from './components/AdaptiveNarrowSearch';
import SiteFooter from './components/SiteFooter';
import type { Metadata } from 'next';
import Link from 'next/link';
import VideoCard from './VideoCard';
import {
  getMainPageTargetFeed,
  getIntelligentSearchResults,
} from '../lib/recommendationEngine';
import { NARROW_SEARCH_TERMS } from './lib/seoData';

export const revalidate = 180;

function buildWatchPath(id: string, title?: string): string {
  const slug = (title || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
    .replace(/-$/g, '');
  return slug ? `/watch/${slug}-${id}` : `/watch/${id}`;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const activeQuery = (params?.q || '').trim();
  const page = Math.max(1, Number(params?.page) || 1);
  const isPaginatedOrSearch = Boolean(activeQuery) || page > 1;

  return {
    title: activeQuery
      ? `Search "${activeQuery}"`
      : page > 1
        ? `Indian Sex Videos & Desi HD Videos (Page ${page})`
        : 'Indian Sex Video — Free HD Desi Sex Videos & Viral Desi MMS | IndianSexVideo.tv',
    description:
      'Watch free HD Indian sex videos, Desi MMS, amateur couples, web series, and regional South Asian videos streaming fast on IndianSexVideo.tv.',
    alternates: {
      canonical: '/',
    },
    robots: isPaginatedOrSearch
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      title: 'Indian Sex Video — Free HD Desi Sex Videos & Viral Desi MMS | IndianSexVideo.tv',
      description:
        'Watch free HD Indian sex videos, Desi MMS, amateur couples, web series, and regional South Asian videos streaming fast on IndianSexVideo.tv.',
      siteName: 'IndianSexVideo.tv',
      type: 'website',
      url: 'https://indiansexvideo.tv/',
    },
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const activeQuery = (params?.q || '').trim();
  const page = Math.max(1, Number(params?.page) || 1);

  const todaysVideos = activeQuery
    ? await getIntelligentSearchResults(activeQuery, page, 30)
    : await getMainPageTargetFeed(page, 30);

  return (
    <div className="min-h-screen bg-[#050507] text-[#ddd]">
      <ExoNativeAd position="top" />

      <main className="max-w-7xl mx-auto px-4 py-4">
        <p className="text-xs sm:text-sm text-gray-400">
          Watch free HD Indian sex videos and Desi amateur clips on IndianSexVideo.tv. Explore{' '}
          <Link prefetch={false} href="/viral-desi-mms" className="text-[#8B5CF6] hover:underline">
            Viral Desi MMS
          </Link>
          ,{' '}
          <Link prefetch={false} href="/web-series" className="text-[#8B5CF6] hover:underline">
            Web Series
          </Link>
          ,{' '}
          <Link prefetch={false} href="/trending" className="text-[#8B5CF6] hover:underline">
            Trending
          </Link>
          ,{' '}
          <Link prefetch={false} href="/pornstars" className="text-[#8B5CF6] hover:underline">
            Models
          </Link>
          , and{' '}
          <Link prefetch={false} href="/categories" className="text-[#8B5CF6] hover:underline">
            All Categories
          </Link>
          .
        </p>

        <section aria-label="Indian Sex Videos" className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h1 className="text-lg sm:text-2xl font-black text-[#8B5CF6]">
              {activeQuery
                ? `Search Results: "${activeQuery}"`
                : 'Indian Sex Videos & Desi HD Selection'}
            </h1>
            {activeQuery && (
              <Link prefetch={false} href="/" className="text-xs text-gray-400 hover:text-white underline">
                Reset Filter
              </Link>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-7">
            {todaysVideos.map((video) => (
              <Link
                prefetch={false}
                key={video.id}
                href={buildWatchPath(video.id, video.title)}
                data-video-title={video.title || ''}
                data-video-keywords={video.keywords || ''}
                className="block"
              >
                <VideoCard video={video as never} />
              </Link>
            ))}
          </div>

          <div className="mt-8 flex justify-center items-center gap-3">
            {page > 1 && (
              <Link
                prefetch={false}
                href={`/?${activeQuery ? `q=${encodeURIComponent(activeQuery)}&` : ''}page=${page - 1}`}
                className="active:scale-95 px-6 py-2.5 bg-white/10 hover:bg-[#8B5CF6] hover:text-white rounded-full font-bold text-sm transition"
              >
                ← Prev
              </Link>
            )}
            <span className="px-4 py-2 bg-[#161622] rounded-full text-xs font-bold text-[#8B5CF6]">
              Page {page}
            </span>
            <Link
              prefetch={false}
              href={`/?${activeQuery ? `q=${encodeURIComponent(activeQuery)}&` : ''}page=${page + 1}`}
              className="active:scale-95 px-6 py-2.5 bg-white/10 hover:bg-[#8B5CF6] hover:text-white rounded-full font-bold text-sm transition"
            >
              Next →
            </Link>
          </div>
        </section>

        <AdaptiveNarrowSearch defaultTerms={NARROW_SEARCH_TERMS} page={page} activeQuery={activeQuery} contextSeed="home" />

        <SiteFooter />
      </main>
    </div>
  );
}
