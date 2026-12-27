import ExoNativeAd from '../components/ExoNativeAd';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: '18 U.S.C. § 2257 Compliance Statement | IndianSexVideo.tv',
  description: '18 U.S.C. 2257 Record-Keeping Requirements Compliance Statement for indiansexvideo.tv.',
  alternates: { canonical: '/2257' },
};

export default function Compliance2257Page() {
  return (
    <div className="min-h-screen bg-[#050507] text-[#ddd]">
      <ExoNativeAd position="top" />

      <main className="max-w-4xl mx-auto px-4 py-10 space-y-6 text-sm leading-relaxed text-gray-300">
        <h1 className="text-3xl font-black text-[#8B5CF6]">
          18 U.S.C. § 2257 Record-Keeping Requirements Compliance Statement
        </h1>
      <ExoNativeAd position="infeed" />

        <p>
          indiansexvideo.tv (&ldquo;IndianSexVideo.tv&rdquo;) is not a producer (whether primary or secondary) of any of the visual content found on this website. All visual depictions indexed on indiansexvideo.tv are embedded from third-party content providers and adult tube platforms.
        </p>

        <p>
          Pursuant to 18 U.S.C. § 2257 and 28 C.F.R. Part 75, the records required to be maintained for all visual depictions are kept by the respective third-party primary or secondary producers and hosting platforms from which the embeds originate.
        </p>
<p>
          For compliance inquiries or immediate link removal, contact <strong className="text-[#8B5CF6]">indiansexvideo@proton.me</strong>.
        </p>
      </main>
    </div>
  );
}