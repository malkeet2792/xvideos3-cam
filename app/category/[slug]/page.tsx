import { buildWatchPath } from "../../../lib/watchUrl";
import { buildCategorySeoPackage } from '../../lib/categorySeo';
import ExoNativeAd from '../../components/ExoNativeAd';
import AdaptiveNarrowSearch from '../../components/AdaptiveNarrowSearch';
import SiteFooter from '../../components/SiteFooter';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import VideoCard from '../../VideoCard';
import { getPinnedVideos, searchUnifiedVideos } from '../../../lib/keywordFeed';
import {
  NARROW_SEARCH_TERMS,
  formatCategorySeo,
  fromCategorySlug,
} from '../../lib/seoData';

export const revalidate = 3600;

const BLOCKED_CATEGORY_SLUGS = new Set([
  'of', 'under', 'full', 'video', 'videos', 'archive', 'the', 'and', 'for',
  'with', 'in', 'on', 'to', 'a', 'an', 'by', 'at', 'or', 'is', 'it', 'page',
]);

function isInvalidCategoryRequest(slug: string, page: number): boolean {
  const s = (slug || '').toLowerCase().trim();
  return s.length < 2 || BLOCKED_CATEGORY_SLUGS.has(s) || page > 15 || !/^[a-z0-9-]+$/.test(s);
}

function resolveCategoryQuery(slug: string): { label: string; queryTerm: string } {
  const label = fromCategorySlug(slug);
  const queryTerm =
    label === '18+' || label.toLowerCase() === 'indian teens'
      ? 'indian teen'
      : label.replace(/\s*18\+/g, '').trim() || 'indian desi';
  return { label, queryTerm };
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ page?: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};
  const pageNum = Math.max(1, Number(sp?.page || '1') || 1);
  const { queryTerm } = resolveCategoryQuery(slug);

  // Uses the exact same deduplicated cache key as CategoryPage below (zero extra API call)
  const sampleVideos = isInvalidCategoryRequest(slug, pageNum)
    ? []
    : await searchUnifiedVideos(queryTerm, pageNum, 30, '');

  const seo = buildCategorySeoPackage(slug, pageNum, sampleVideos);
  const canonicalUrl = `https://indiansexvideo.tv/category/${encodeURIComponent(slug)}`;

  return {
    title: seo.seoTitle,
    description: seo.metaDescription,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: seo.seoTitle,
      description: seo.metaDescription,
      url: canonicalUrl,
      siteName: 'IndianSexVideo.tv',
      type: 'website',
    },
    robots: seo.shouldIndex ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp?.page) || 1);

  if (isInvalidCategoryRequest(slug, page)) notFound();

  const { label, queryTerm } = resolveCategoryQuery(slug);
  const seo = formatCategorySeo(label);

  const liveVideos = await searchUnifiedVideos(queryTerm, page, 30, '');
  const pinned = page === 1 ? getPinnedVideos(slug) : [];
  const pinnedIds = new Set(pinned.map((p) => p.id));
  const videos = [...pinned, ...liveVideos.filter((v) => !pinnedIds.has(v.id))].slice(0, 30);

  const seoPkg = buildCategorySeoPackage(slug, page, videos);

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'IndianSexVideo.tv',
        item: 'https://indiansexvideo.tv/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: seo.titleHeading,
        item: `https://indiansexvideo.tv/category/${slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#050507] text-[#ddd]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <ExoNativeAd position="top" />

      <main className="max-w-7xl mx-auto px-4 py-6">
        <nav aria-label="Breadcrumb" className="text-xs text-gray-400 mb-3 flex items-center gap-2">
          <Link prefetch={false} href="/" className="hover:text-[#8B5CF6] transition">
            IndianSexVideo.tv
          </Link>
          <span>/</span>
          <span className="text-[#8B5CF6] font-semibold">{seo.titleHeading}</span>
        </nav>

        <div className="bg-[#0e0e16]/85 backdrop-blur-md border border-gray-800 rounded-2xl p-5 mb-6">
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            {seo.titleHeading}{page > 1 ? ` - Page ${page}` : ''}
          </h1>
          <div className="mt-2.5 space-y-3">
            <p className="max-w-4xl text-xs sm:text-sm text-gray-300 leading-relaxed">{seoPkg.introParagraph}</p>
            <p className="max-w-4xl text-xs text-gray-400 leading-relaxed">{seoPkg.secondaryParagraph}</p>
            {seoPkg.relatedSlugs.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] uppercase tracking-wider text-gray-500 font-bold">Related:</span>
                {seoPkg.relatedSlugs.map((relSlug) => (
                  <a
                    key={relSlug}
                    href={`/category/${relSlug}`}
                    className="text-xs bg-[#12121c] hover:bg-[#8B5CF6] hover:text-white text-gray-300 px-3 py-1 rounded-full border border-gray-800 transition capitalize"
                  >
                    {relSlug.replace(/-/g, ' ')}
                  </a>
                ))}
              </div>
            )}
          </div>
          <ExoNativeAd position="infeed" />
          <p className="mt-1.5 text-sm text-gray-300">
            {seo.metaDescription}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-7">
          {videos.map((video) => (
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

        <div className="mt-10 flex justify-center items-center gap-3">
          {page > 1 && (
            <Link
              prefetch={false}
              href={page === 2 ? `/category/${slug}` : `/category/${slug}?page=${page - 1}`}
              className="active:scale-95 px-6 py-3 bg-white/10 hover:bg-[#8B5CF6] hover:text-white rounded-full font-bold transition"
            >
              ← Prev
            </Link>
          )}
          <span className="px-4 py-2 bg-[#161622] rounded-full text-sm font-bold text-[#8B5CF6]">
            Page {page}
          </span>
          <Link
            prefetch={false}
            href={`/category/${slug}?page=${page + 1}`}
            className="active:scale-95 px-6 py-3 bg-white/10 hover:bg-[#8B5CF6] hover:text-white rounded-full font-bold transition"
          >
            Next →
          </Link>
        </div>

        <ExoNativeAd position="mid" />
        <AdaptiveNarrowSearch defaultTerms={NARROW_SEARCH_TERMS} page={page} contextSeed={slug} />
        <SiteFooter />
      </main>
    </div>
  );
}
