import type { Metadata } from 'next';
import Link from 'next/link';
import ExoNativeAd from '../components/ExoNativeAd';
import AdaptiveNarrowSearch from '../components/AdaptiveNarrowSearch';
import SiteFooter from '../components/SiteFooter';
import { NARROW_SEARCH_TERMS } from '../lib/seoData';

const PAGE_URL = 'https://indiansexvideo.tv/web-series';

export const metadata: Metadata = {
  title: '18+ Indian & Hindi Web Series Directory – Boomex, Bindastimes & Uncut OTT | IndianSexVideo.tv',
  description:
    'Browse the complete 18+ Indian and Hindi web series directory on IndianSexVideo.tv. Explore Boomex, Bindastimes uncut, Ullu bold drama, and trending OTT episode collections in HD.',
  keywords: [
    '18+ web series',
    'hindi hot web series',
    'boomex web series',
    'bindastimes uncut web series',
    'indian bold web series',
    'desi ott web series',
    'indiansexvideo.tv web series',
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    type: 'website',
    url: PAGE_URL,
    siteName: 'IndianSexVideo.tv',
    title: '18+ Indian & Hindi Web Series Directory | IndianSexVideo.tv',
    description:
      'Explore curated 18+ Hindi web series, Boomex releases, Bindastimes uncut episodes, and Indian bold OTT scenes streaming free in HD.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

interface SeriesHubItem {
  name: string;
  badge: string;
  href: string;
  summary: string;
  highlights: string[];
}

const SERIES_HUBS: SeriesHubItem[] = [
  {
    name: '18+ Hindi Hot Web Series (All Releases)',
    badge: 'MAIN ARCHIVE',
    href: '/category/18-web-series',
    summary:
      'Central catalog covering newly indexed 18+ Hindi drama series, romantic thrillers, and full-length bold OTT episodes organized for instant mobile playback.',
    highlights: ['Full Episode Clips', 'Hindi Audio', 'Updated Daily'],
  },
  {
    name: 'Boomex Web Series 18+',
    badge: 'TRENDING LABEL',
    href: '/category/boomex-web-series',
    summary:
      'Dedicated collection of Boomex 18+ releases and multi-episode Hindi bold series, indexed by episode title and cast tags so viewers can jump straight to specific parts.',
    highlights: ['Boomex Originals', 'Season 1 & 2', 'HD Playback'],
  },
  {
    name: 'Bindastimes Uncut Web Series',
    badge: 'UNCUT EDITION',
    href: '/category/bindastimes-uncut',
    summary:
      'Uncut Bindastimes episodes and extended scenes formatted for direct browser streaming without third-party app installs or broken file links.',
    highlights: ['Uncut Scenes', '2026 Releases', 'Fast Mobile Load'],
  },
  {
    name: 'Ullu & Indian Bold OTT Scenes',
    badge: 'POPULAR OTT',
    href: '/category/ullu-hot-web-series',
    summary:
      'Curated scenes and episode highlights from popular Indian bold streaming platforms featuring bhabhi-devar drama, newlywed romance, and suspense storylines.',
    highlights: ['Bhabhi & Couple Drama', 'Hindi & Regional', 'Verified Streams'],
  },
  {
    name: 'Hindi Hot Web Series & Romantic Drama',
    badge: 'HINDI STREAM',
    href: '/category/hindi-hot-web-series',
    summary:
      'Focused feed of Hindi-language romantic and bold web series episodes, including trending viral episode searches and full scene compilations.',
    highlights: ['Hindi Dialogues', 'Long Runtime', 'No App Required'],
  },
  {
    name: 'Devrani, Jethani & Bhabhi Series',
    badge: 'FAMILY DRAMA NICHE',
    href: '/category/devrani-bhabhi',
    summary:
      'Story-driven Indian household and bhabhi drama clips inspired by top-searched Hindi OTT themes and regional couple roleplay.',
    highlights: ['Desi Saree & Salwar', 'Storyline Clips', 'High HD Rating'],
  },
];

const TRENDING_EPISODE_SEARCHES = [
  { label: 'Jabariya Dulhan Episode 1', query: 'jabariya dulhan' },
  { label: 'Jhoothe Vaade Episode 1', query: 'jhoothe vaade' },
  { label: 'Mummy Season 1 Boomex', query: 'boomex' },
  { label: 'Bindastimes Uncut 2026', query: 'bindastimes' },
  { label: 'Hindi Hot Web Series', query: 'hindi web series' },
  { label: '18+ Indian OTT Uncut', query: '18+ web series' },
  { label: 'Devrani Bhabhi Hindi Series', query: 'devrani bhabhi' },
  { label: 'Desi Saree Web Series', query: 'desi saree web series' },
];

export default function WebSeriesDirectoryPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${PAGE_URL}#webpage`,
        url: PAGE_URL,
        name: '18+ Indian & Hindi Web Series Directory | IndianSexVideo.tv',
        description:
          'Organized directory of 18+ Indian and Hindi web series categories including Boomex, Bindastimes uncut, and Ullu bold OTT collections.',
        isPartOf: {
          '@type': 'WebSite',
          name: 'IndianSexVideo.tv',
          url: 'https://indiansexvideo.tv/',
        },
        mainEntity: {
          '@type': 'ItemList',
          name: '18+ Indian Web Series Collections',
          numberOfItems: SERIES_HUBS.length,
          itemListElement: SERIES_HUBS.map((item, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: item.name,
            url: `https://indiansexvideo.tv${item.href}`,
          })),
        },
      },
      {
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
            name: '18+ Web Series Directory',
            item: PAGE_URL,
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-black text-[#e5e5e5]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <ExoNativeAd position="top" />

      <main className="max-w-[1360px] mx-auto px-4 py-6">
        <section className="bg-[#0a0a10] border border-gray-800 rounded-2xl p-5 sm:p-7">
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/30 px-3 py-1 rounded-full">
            Indian &amp; Hindi OTT Hub
          </span>
          <h1 className="mt-3 text-2xl sm:text-4xl font-black text-white leading-tight">
            18+ Indian &amp; Hindi Web Series Directory
          </h1>
          <p className="mt-3 max-w-4xl text-xs sm:text-sm text-gray-300 leading-relaxed">
            Discover organized 18+ Hindi web series collections, Boomex releases, Bindastimes uncut episodes, and bold Indian OTT drama scenes on IndianSexVideo.tv. Each hub below links directly to playable HD video feeds filtered by platform, language, and storyline so you can stream on mobile without broken redirects.
          </p>
        </section>

        <div className="mt-4">
          <ExoNativeAd position="infeed" />
        </div>

        <section aria-label="Featured 18+ Web Series Hubs" className="mt-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg sm:text-xl font-black text-[#8B5CF6]">
              Browse by Web Series Label &amp; Genre
            </h2>
            <span className="text-xs text-gray-400">6 Curated Hubs</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SERIES_HUBS.map((hub) => (
              <Link
                key={hub.href}
                prefetch={false}
                href={hub.href}
                className="group bg-[#0e0e16]/85 backdrop-blur-md hover:bg-[#161622] border border-gray-800 hover:border-[#8B5CF6] rounded-2xl p-5 flex flex-col justify-between transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-[10px] font-extrabold tracking-wider uppercase text-[#8B5CF6] bg-black px-2.5 py-0.5 rounded border border-[#8B5CF6]/30">
                      {hub.badge}
                    </span>
                    <span className="text-xs text-gray-400 group-hover:text-[#8B5CF6] transition">
                      Open Feed →
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-[#8B5CF6] transition">
                    {hub.name}
                  </h3>
                  <p className="mt-2 text-xs text-gray-400 leading-relaxed">
                    {hub.summary}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-800/80 flex flex-wrap gap-1.5">
                  {hub.highlights.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] bg-black text-gray-300 px-2.5 py-0.5 rounded-full border border-gray-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section
          aria-label="Popular Episode Searches"
          className="mt-8 bg-[#0e0e16]/85 backdrop-blur-md border border-gray-800 rounded-2xl p-5"
        >
          <h2 className="text-base sm:text-lg font-black text-white">
            Trending 18+ Web Series &amp; Episode Searches
          </h2>
          <p className="mt-1 text-xs text-gray-400">
            Jump straight into live search results for frequently requested Hindi OTT titles and uncut series:
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {TRENDING_EPISODE_SEARCHES.map((item) => (
              <Link
                key={item.query}
                prefetch={false}
                href={`/?q=${encodeURIComponent(item.query)}`}
                className="text-xs bg-[#161622] hover:bg-[#8B5CF6] hover:text-white text-gray-200 font-semibold px-3.5 py-1.5 rounded-full border border-gray-800 transition"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </section>

        <div className="mt-6">
          <ExoNativeAd position="mid" />
        </div>

        <AdaptiveNarrowSearch
          defaultTerms={NARROW_SEARCH_TERMS}
          page={1}
          contextSeed="web-series"
        />

        <SiteFooter />
      </main>
    </div>
  );
}
