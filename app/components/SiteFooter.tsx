import ExoNativeAd from './ExoNativeAd';
import Link from 'next/link';

export default function SiteFooter() {
  return (
    <>
      <ExoNativeAd position="bottom" />
      <footer className="mt-10 pt-6 pb-8 border-t border-gray-800 text-xs text-gray-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="space-y-1 max-w-2xl">
        <p>
          <strong className="text-gray-200">IndianSexVideo.tv</strong> — Curated HD Indian &amp; Desi videos, amateur clips, and viral Desi MMS.
        </p>
        <p className="text-[11px] text-gray-500">
          All models and performers depicted are 18 years of age or older. Content links and embeds are indexed for user convenience.
        </p>
      </div>
      <nav aria-label="Legal and compliance links" className="flex flex-wrap items-center gap-4">
        <Link prefetch={false} href="/web-series" className="hover:text-[#FF9900] transition">18+ Web Series</Link>
        <Link prefetch={false} href="/telegram" className="text-[#29A9EA] hover:text-white font-bold transition">Telegram Channels</Link>
          <Link prefetch={false} href="/terms" className="hover:text-[#FF9900] transition">
          Terms
        </Link>
        <Link prefetch={false} href="/privacy" className="hover:text-[#FF9900] transition">
          Privacy
        </Link>
        <Link prefetch={false} href="/dmca" className="hover:text-[#FF9900] transition">
          DMCA
        </Link>
            <Link prefetch={false} href="/how-to-safely-stream-adult-videos-online" className="hover:text-[#FF9900] transition">Safe Streaming Guide</Link>
        <Link prefetch={false} href="/2257" className="hover:text-[#FF9900] transition">
          18 U.S.C. § 2257
        </Link>
      </nav>
    </footer>
    </>
  );
}
