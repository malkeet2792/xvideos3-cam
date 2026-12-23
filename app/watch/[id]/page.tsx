import { notFound, permanentRedirect } from "next/navigation";
import { isBlockedVideoId } from "../../../lib/blockedVideos";
import { fetchTelegramVideoById } from '../../../lib/telegramFeed';
import ExoNativeAd from '../../components/ExoNativeAd';
import AdaptiveNarrowSearch from '../../components/AdaptiveNarrowSearch';
import SiteFooter from '../../components/SiteFooter';
import type { Metadata } from 'next';
import Link from 'next/link';
import VideoCard from '../../VideoCard';
import VastPreRollPlayer from '../../VastPreRollPlayer';
import { getRelevantWatchVideos } from '../../../lib/recommendationEngine';
import { type FeedVideo } from '../../../lib/smartFeed';

export const revalidate = 3600;
const WATCH_NARROW_TERMS = ['indian', 'desi mms', 'bhabhi', 'telugu', 'amateur', 'homemade', 'couple', 'punjabi', 'tamil', 'mallu'];

interface EpornerVideo {
  id: string;
  title?: string;
  description?: string;
  keywords?: string;
  views?: number;
  rate?: string;
  url?: string;
  added?: string;
  length_sec?: number;
  length_min?: string;
  embed?: string;
  default_thumb?: { src?: string };
  thumbs?: Array<{ src?: string }>;
}

function extractVideoId(rawParam: string): string {
  const decoded = decodeURIComponent(rawParam || '').trim();
  const tgSuffix = decoded.match(/(?:^|-)(tg-\d+)$/i);
  if (tgSuffix) return tgSuffix[1].toLowerCase();
  if (decoded.includes('-')) {
    const parts = decoded.split('-');
    return parts[parts.length - 1];
  }
  return decoded;
}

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

async function fetchEpornerVideo(id: string): Promise<EpornerVideo | null> {
  if (isBlockedVideoId(id)) return null;
  if (id.startsWith('tg-')) {
    const tg = await fetchTelegramVideoById(id);
    return tg as unknown as EpornerVideo | null;
  }
  try {
    const res = await fetch(
      `https://www.eporner.com/api/v2/video/id/?id=${encodeURIComponent(id)}&thumbsize=big&format=json`,
      { next: { revalidate: 3600 }, signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as EpornerVideo;
    if (!data || !data.id) return null;
    return data;
  } catch {
    return null;
  }
}

function buildWatchSeo(video: EpornerVideo | null, id: string) {
  const rawTitle = (video?.title || '')
    .replace(/\s*[-|–—•]\s*hubtube(?:\s*[-|–—•]\s*indian\s*sex\s*video(?:\.tv)?)?/gi, '')
    .replace(/\bhubtube(?:\s+inc)?\b/gi, '')
    .replace(/(\bindian\s*sex\s*video(?:\.tv)?)(\s*[-|–—•]\s*\1)+/gi, '$1')
    .replace(/\s*[-|–—•]\s*$/g, '')
    .trim();
  const cleaned = rawTitle
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/@\w+/g, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  const wordCount = cleaned.split(/\s+/).filter((w) => /[a-zA-Z]{2,}/.test(w)).length;
  const isGenericOrEmpty =
    !video ||
    !cleaned ||
    cleaned.length < 12 ||
    wordCount < 2 ||
    /^(watch\s+free\s+hd\s+video|free\s+hd\s+video|hd\s+video|indian\s+video|hd\s+indian\s+video|untitled|video\s*\d*|none|n\/a)$/i.test(cleaned) ||
    /watch\s+free\s+hd\s+video/i.test(cleaned);

  const isSpam =
    /join\s+(channel|telegram)|vip\s+membership|dm\s+me|t\.me\/|whatsapp|paid\s+video/i.test(rawTitle);

  const desiSignalText = `${cleaned} ${video?.keywords || ""} ${video?.description || ""}`;
  const isDesiIndian =
    /\b(indian|india|desi|hindi|urdu|bhabhi|aunty|auntie|punjabi|bengali|bangla|tamil|telugu|malayalam|mallu|marathi|gujarati|bhojpuri|haryanvi|kannada|nepali|pakistani|kolkata|delhi|mumbai|jaipur|kerala|chennai|hyderabad|ullu|kooku|altbalaji|web\s*series|saree|salwar|kurti|gaon|village|devar|jija|sali|randi|chudai|suhagrat|honeymoon)\b/i.test(desiSignalText);

  const shouldIndex = !isGenericOrEmpty && !isSpam && isDesiIndian;
  const cleanTitle = (shouldIndex ? cleaned : `Video ${id}`).slice(0, 70);
  const pageTitle = /indian\s*sex\s*video/i.test(cleanTitle) ? cleanTitle : `${cleanTitle} | IndianSexVideo.tv`;

  const rawDetails = (video?.description || video?.keywords || '')
    .replace(/@\w+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const detailSnippet = rawDetails ? ` Tags: ${rawDetails.slice(0, 120)}.` : '';
  const durationLabel = video?.length_min ? ` (${video.length_min})` : '';
  const metaDescription = shouldIndex
    ? `Watch ${cleanTitle}${durationLabel} in HD on IndianSexVideo.tv.${detailSnippet}`.trim()
    : 'Watch HD video on IndianSexVideo.tv.';
  const thumbUrl = video?.default_thumb?.src || video?.thumbs?.[0]?.src || '';

  return { cleanTitle, pageTitle, metaDescription, thumbUrl, shouldIndex };
}

function toIsoDuration(totalSeconds?: number): string | undefined {
  if (!totalSeconds || totalSeconds <= 0) return undefined;
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `PT${hrs > 0 ? `${hrs}H` : ''}${mins > 0 ? `${mins}M` : ''}${secs}S`;
}

function toIsoUploadDate(added?: string): string {
  if (added) {
    const normalized = added.includes('T') ? added : added.replace(' ', 'T') + 'Z';
    const parsed = new Date(normalized);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return new Date().toISOString();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id: rawParam } = await params;
  const id = extractVideoId(rawParam);
  if (isBlockedVideoId(id)) notFound();
  const video = await fetchEpornerVideo(id);
  const { cleanTitle, pageTitle, metaDescription, thumbUrl, shouldIndex } = buildWatchSeo(video, id);
  const watchPath = shouldIndex ? buildWatchPath(id, cleanTitle) : `/watch/${encodeURIComponent(id)}`;
  const canonicalUrl = `https://indiansexvideo.tv${watchPath}`;

  return {
    robots: shouldIndex ? { index: true, follow: true } : { index: false, follow: true },
    title: {
      absolute: pageTitle,
    },
    description: metaDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: pageTitle,
      description: metaDescription,
      url: canonicalUrl,
      siteName: 'IndianSexVideo.tv',
      type: 'video.other',
      images: thumbUrl ? [{ url: thumbUrl, alt: cleanTitle }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: metaDescription,
      images: thumbUrl ? [thumbUrl] : undefined,
    },
  };
}

export default async function WatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { id: rawParam } = await params;
  const id = extractVideoId(rawParam);
  if (isBlockedVideoId(id)) notFound();

  const sp = await searchParams;
  const relatedPage = Math.max(1, Number(sp?.page) || 1);

  const video = await fetchEpornerVideo(id);
  const { cleanTitle, pageTitle, metaDescription, thumbUrl, shouldIndex } = buildWatchSeo(video, id);

  const canonicalPath = shouldIndex ? buildWatchPath(id, cleanTitle) : `/watch/${id}`;
  if (shouldIndex && relatedPage === 1 && decodeURIComponent(rawParam) !== canonicalPath.replace('/watch/', '')) {
    permanentRedirect(canonicalPath);
  }

  const similarVideos: FeedVideo[] = (await getRelevantWatchVideos(
    cleanTitle,
    video?.keywords || '',
    id,
    relatedPage,
    25
  )) as FeedVideo[];

  const embedUrl =
    video?.embed || `https://www.eporner.com/embed/${encodeURIComponent(id)}/`;

  const keywordList = (video?.keywords || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean)
    .slice(0, 15);

  const videoJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: pageTitle,
    description: metaDescription,
    thumbnailUrl: thumbUrl ? [thumbUrl] : undefined,
    uploadDate: toIsoUploadDate(video?.added),
    duration: toIsoDuration(video?.length_sec),
    embedUrl,
    contentUrl: `https://indiansexvideo.tv${canonicalPath}`,
  };

  return (
    <div className="min-h-screen bg-[#050507] text-[#ddd]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(videoJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <ExoNativeAd position="top" />

      <main className="max-w-7xl mx-auto px-4 py-6">
        <section className="mt-5">
          <div className="w-full aspect-video bg-black rounded-2xl overflow-hidden border border-gray-800 shadow-lg">
            <VastPreRollPlayer embedUrl={embedUrl} title={pageTitle} poster={thumbUrl} />
          </div>

          <div className="mt-4 bg-[#0e0e16]/85 backdrop-blur-md border border-gray-800 rounded-2xl p-4 sm:p-5">
            <h1 className="text-lg sm:text-2xl font-black text-white leading-snug">
              {cleanTitle}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs sm:text-sm text-gray-400">
              {video?.length_min && <span>⏱ {video.length_min}</span>}
              {typeof video?.views === 'number' && (
                <span>👁 {video.views.toLocaleString()} views</span>
              )}
              {video?.rate && <span>👍 {video.rate}</span>}
            </div>

            {video?.description && (
              <p className="mt-3 text-sm text-gray-300 leading-relaxed">
                {video.description}
              </p>
            )}

            {keywordList.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {keywordList.map((tag) => (
                  <Link
                    prefetch={false}
                    key={tag}
                    href={`/?q=${encodeURIComponent(tag)}`}
                    className="text-xs bg-[#1a1a1a] hover:bg-[#8B5CF6] hover:text-white text-gray-300 px-3 py-1 rounded-full border border-gray-800 transition"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        <section aria-label="Relevant Videos Based on What You Watched" className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg sm:text-2xl font-black text-[#8B5CF6]">
              Similar Videos
            </h2>
            <span className="text-xs text-gray-400">Page {relatedPage}</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-7">
            {similarVideos.map((item) => (
              <Link
                prefetch={false}
                key={item.id}
                href={buildWatchPath(item.id, item.title)}
                data-video-title={item.title || ''}
                data-video-keywords={item.keywords || ''}
                className="block"
              >
                <VideoCard video={item as never} />
              </Link>
            ))}
          </div>

          <div className="mt-8 flex justify-center items-center gap-3">
            {relatedPage > 1 && (
              <Link
                prefetch={false}
                href={`${canonicalPath}?page=${relatedPage - 1}`}
                className="active:scale-95 px-6 py-2.5 bg-white/10 hover:bg-[#8B5CF6] hover:text-white rounded-full font-bold text-sm transition"
              >
                ← Prev
              </Link>
            )}
            <span className="px-4 py-2 bg-[#161622] rounded-full text-xs font-bold text-[#8B5CF6]">
              Page {relatedPage}
            </span>
            <Link
              prefetch={false}
              href={`${canonicalPath}?page=${relatedPage + 1}`}
              className="active:scale-95 px-6 py-2.5 bg-white/10 hover:bg-[#8B5CF6] hover:text-white rounded-full font-bold text-sm transition"
            >
              Next →
            </Link>
          </div>
        </section>
        <AdaptiveNarrowSearch defaultTerms={WATCH_NARROW_TERMS} page={relatedPage} contextSeed={id} />
        <SiteFooter />
      </main>
    </div>
  );
}
