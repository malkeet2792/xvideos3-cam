import type { Metadata } from 'next';
import Link from 'next/link';
import SiteFooter from '../components/SiteFooter';

export const metadata: Metadata = {
  title: 'Official Telegram Channels & Backup Directory',
  description:
    'Join the official IndianSexVideo.tv Telegram channels across All in One, Web Series, Ullu, Punjabi, Bengali, Pakistani, Movies, and Backup Groups.',
  alternates: {
    canonical: '/telegram',
  },
  openGraph: {
    title: 'Official Telegram Channels Directory | IndianSexVideo.tv',
    description:
      'Access all official main Telegram video channels and backup groups in one verified Linktree directory.',
    url: 'https://indiansexvideo.tv/telegram',
    siteName: 'IndianSexVideo.tv',
    type: 'website',
  },
};

interface ChannelItem {
  name: string;
  badge: string;
  description: string;
  url: string;
  accent: string;
  iconPath: string;
}

const MAIN_CHANNELS: ChannelItem[] = [
  {
    name: 'All in One',
    badge: 'MAIN HUB',
    description: 'Daily full-length uploads across every Indian, Desi, and international category.',
    url: 'https://t.me/+XbJeUS3W3QE4OGMx',
    accent: 'from-[#FF9900] to-[#ff6a00]',
    iconPath: 'M12 2L2 7l10 5 10-5-10-5zm0 7.5L4.5 6 12 2.5 19.5 6 12 9.5zm-10 5.5l10 5 10-5-2.2-1.1L12 17.8l-7.8-3.9L2 15zm0 4l10 5 10-5-2.2-1.1L12 21.8l-7.8-3.9L2 19z',
  },
  {
    name: 'Japanese Uncensored',
    badge: 'UNCENSORED HD',
    description: 'Uncensored JAV releases, Tokyo studio exclusives, and high-bitrate uploads.',
    url: 'https://t.me/+FYAPb2fQ0tkyNjVh',
    accent: 'from-[#f43f5e] to-[#be123c]',
    iconPath: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 5.5a4.5 4.5 0 110 9 4.5 4.5 0 010-9z',
  },
  {
    name: 'Web Series',
    badge: 'OTT UNCUT',
    description: 'Latest 18+ Hindi & regional bold web series episodes and uncut OTT scenes.',
    url: 'https://t.me/+6-osth4P4LQyZWQx',
    accent: 'from-[#a855f7] to-[#6d28d9]',
    iconPath: 'M4 5h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V7a2 2 0 012-2zm6 4v6l5-3-5-3z',
  },
  {
    name: 'Ullu',
    badge: 'EXCLUSIVE SERIES',
    description: 'Dedicated Ullu originals, bold drama episodes, and trending scenes in HD.',
    url: 'https://t.me/+OieAYKQHJOs0ZWJh',
    accent: 'from-[#ec4899] to-[#9d174d]',
    iconPath: 'M12 3c-4.97 0-9 3.58-9 8 0 2.86 1.69 5.37 4.24 6.78L6 21l3.69-1.85c.74.22 1.51.35 2.31.35 4.97 0 9-3.58 9-8s-4.03-8-9-8z',
  },
  {
    name: 'Pakistani',
    badge: 'REGIONAL',
    description: 'Trending Pakistani couple clips, private recordings, and viral uploads.',
    url: 'https://t.me/+haSmrYTrKGU5ZjI5',
    accent: 'from-[#10b981] to-[#047857]',
    iconPath: 'M13.5 3a8.5 8.5 0 107.45 12.6A7 7 0 0113.5 3zm4.8 3.2l.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2.7-1.5z',
  },
  {
    name: 'Punjabi',
    badge: 'REGIONAL',
    description: 'Authentic Punjabi bhabhi, couple homemade, and viral North Indian clips.',
    url: 'https://t.me/+qT7HBoQmv1RkYTVh',
    accent: 'from-[#f59e0b] to-[#b45309]',
    iconPath: 'M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 7.1-1.01L12 2z',
  },
  {
    name: 'Bengali',
    badge: 'REGIONAL',
    description: 'Kolkata couple sessions, Bengali bhabhi clips, and regional homemade videos.',
    url: 'https://t.me/+FZ74brWdaPZhZDIx',
    accent: 'from-[#06b6d4] to-[#0e7490]',
    iconPath: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
  },
  {
    name: 'Movies',
    badge: 'FULL LENGTH',
    description: 'Full-length adult movies, uncut feature releases, and cinema collections.',
    url: 'https://t.me/+FvgFfJ-SM7FjYTUx',
    accent: 'from-[#3b82f6] to-[#1d4ed8]',
    iconPath: 'M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V4h-4z',
  },
  {
    name: 'Celebrities',
    badge: 'VIP COLLECTION',
    description: 'Viral celebrity scenes, lookalike compilations, and trending model releases.',
    url: 'https://t.me/+Se3pyBUeKOQ3NGZh',
    accent: 'from-[#eab308] to-[#a16207]',
    iconPath: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
  },
];

const BACKUP_GROUPS: Array<{ number: number; title: string; subtitle: string; url: string }> = [
  { number: 1, title: 'Official Backup Vault #01', subtitle: 'Primary emergency redirect & fresh channel mirror', url: 'https://t.me/+Kt5xRM47DNljZWZh' },
  { number: 2, title: 'Official Backup Vault #02', subtitle: 'Secondary mirror for daily uploads & recovery links', url: 'https://t.me/+xDa6o1asQAozZDAx' },
  { number: 3, title: 'Official Backup Vault #03', subtitle: 'Verified reserve group for Web Series & Ullu links', url: 'https://t.me/+Pw6YFc0NAYEyYWYx' },
  { number: 4, title: 'Official Backup Vault #04', subtitle: 'Regional channels recovery & new invite hub', url: 'https://t.me/+-rvI9PbSKZVlZDMx' },
  { number: 5, title: 'Official Backup Vault #05', subtitle: 'Permanent archive link & community announcement room', url: 'https://t.me/+AkwuE6kuuJA2Yjgx' },
  { number: 6, title: 'Official Backup Vault #06', subtitle: 'High-priority failover group for removed accounts', url: 'https://t.me/+DsGdZmxX9Kk0MTQ5' },
  { number: 7, title: 'Official Backup Vault #07', subtitle: 'Direct domain & Telegram link status board', url: 'https://t.me/+iHpoUAQ-s5hjYjhh' },
  { number: 8, title: 'Official Backup Vault #08', subtitle: 'Reserve broadcast node for new video drops', url: 'https://t.me/+KqRpDE_tHjQ1MGM5' },
  { number: 9, title: 'Official Backup Vault #09', subtitle: 'Final safety-net backup group — save & pin', url: 'https://t.me/+VIe2JVGilaA5MTgx' },
];

export default function TelegramDirectoryPage() {
  return (
    <div className="min-h-screen bg-[#080808] text-[#e5e5e5]">
      {/* Top Navigation */}
      <header className="bg-[#111]/95 backdrop-blur border-b border-gray-800 sticky top-0 z-50 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <Link prefetch={false} href="/" className="text-xl sm:text-2xl font-black tracking-tighter">
            <span className="text-[#FF9900]">INDIANSEXVIDEO</span>
            <span className="text-white">.TV</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              prefetch={false}
              href="/reels"
              className="bg-[#FF9900] hover:bg-[#ffaa33] text-black font-black text-xs px-3 py-1.5 rounded-full transition"
            >
              ▶ REELS
            </Link>
            <Link
              prefetch={false}
              href="/"
              className="bg-[#1f1f1f] hover:bg-[#FF9900] hover:text-black text-white font-bold text-xs px-3 py-1.5 rounded-full transition"
            >
              ← Home
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-7">
        {/* Linktree Profile Hero */}
        <section className="text-center bg-gradient-to-b from-[#151515] to-[#0e0e0e] border border-gray-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-[#29A9EA] to-[#0088cc] flex items-center justify-center shadow-lg shadow-[#29A9EA]/25 mb-4">
            <svg viewBox="0 0 24 24" className="w-11 h-11 fill-white" aria-hidden="true">
              <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
            </svg>
          </div>

          <div className="inline-flex items-center gap-1.5 bg-[#29A9EA]/15 text-[#29A9EA] border border-[#29A9EA]/30 text-[11px] font-black px-3 py-1 rounded-full mb-3">
            <span>✓ VERIFIED OFFICIAL DIRECTORY</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Official Video Channels Directory
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-gray-300 max-w-xl mx-auto">
            IndianSexVideo.tv Official Telegram Network • Free HD Videos, Web Series &amp; Verified Backup Vaults
          </p>

          {/* Multilingual Main Notice (English, Punjabi, Hindi, Hinglish, Urdu) */}
          <div className="mt-5 text-left bg-[#111] border border-gray-800/90 rounded-2xl p-4 space-y-2 text-xs sm:text-[13px] leading-relaxed text-gray-200">
            <p className="font-semibold text-white">
              Join our main channels below to watch free videos across all categories.
            </p>
            <p className="text-gray-300">
              ਸਾਰੀਆਂ ਸ਼੍ਰੇਣੀਆਂ ਵਿੱਚ ਮੁਫ਼ਤ ਵੀਡੀਓ ਦੇਖਣ ਲਈ ਹੇਠਾਂ ਦਿੱਤੇ ਸਾਡੇ ਮੁੱਖ ਚੈਨਲਾਂ ਨੂੰ ਹੁਣੇ ਜੁਆਇਨ ਕਰੋ।
            </p>
            <p className="text-gray-300">
              मुफ़्त वीडियो देखने के लिए नीचे दिए गए सभी मुख्य चैनल्स को अभी जॉइन करें।
            </p>
            <p className="text-gray-300">
              Free videos dekhne ke liye neeche diye gaye sabhi main channels ko abhi join karein.
            </p>
            <p className="text-gray-300" dir="rtl">
              مفت ویڈیوز دیکھنے کے لیے نیچے دیے گئے تمام مرکزی چینلز کو ابھی جوائن کریں۔
            </p>
          </div>

          {/* 100 Followers Upload Milestone Banner */}
          <div className="mt-4 bg-gradient-to-r from-[#FF9900]/20 via-[#FF9900]/10 to-[#FF9900]/20 border border-[#FF9900]/50 rounded-2xl p-4 text-left">
            <div className="flex items-start gap-3">
              <span className="text-xl shrink-0">🚀</span>
              <div className="space-y-1.5 text-xs sm:text-[13px]">
                <p className="font-black text-[#FF9900] uppercase tracking-wide">
                  Next Video Upload Milestone — 100 Followers Goal
                </p>
                <p className="text-gray-200 leading-relaxed">
                  <strong>Next new free videos will be uploaded on whichever channel reaches 100 followers first!</strong> Join your favorite channels below and share the invite links with friends to unlock the next batch of free videos faster.
                </p>
                <p className="text-gray-300 text-xs">
                  ਜਿਸ ਵੀ ਚੈਨਲ &apos;ਤੇ ਸਭ ਤੋਂ ਪਹਿਲਾਂ 100 ਫਾਲੋਅਰਜ਼ ਪੂਰੇ ਹੋਣਗੇ, ਉਸ ਚੈਨਲ &apos;ਤੇ ਅਗਲੀਆਂ ਨਵੀਆਂ ਮੁਫ਼ਤ ਵੀਡੀਓਜ਼ ਅਪਲੋਡ ਕੀਤੀਆਂ ਜਾਣਗੀਆਂ। ਚੈਨਲ ਜੁਆਇਨ ਕਰੋ ਅਤੇ ਅੱਗੇ ਸ਼ੇਅਰ ਕਰੋ!
                </p>
                <p className="text-gray-300 text-xs">
                  जिस भी चैनल पर सबसे पहले 100 फॉलोअर्स पूरे होंगे, उसी चैनल पर अगले नए मुफ़्त वीडियो अपलोड किए जाएंगे। अभी जॉइन करें और शेयर करें!
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Main Channels Linktree Cards */}
        <section aria-label="Main Telegram Channels" className="mt-8">
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-lg sm:text-xl font-black text-white">
              Main Video Channels ({MAIN_CHANNELS.length})
            </h2>
            <span className="text-[11px] font-bold text-[#FF9900] bg-[#FF9900]/10 border border-[#FF9900]/30 px-2.5 py-1 rounded-full">
              100% Free Access
            </span>
          </div>

          <div className="space-y-3">
            {MAIN_CHANNELS.map((ch) => (
              <a
                key={ch.name}
                href={ch.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3.5 sm:gap-4 bg-[#121212] hover:bg-[#181818] border border-gray-800 hover:border-[#FF9900] rounded-2xl p-3.5 sm:p-4 transition duration-200 shadow-lg active:scale-[0.99]"
              >
                {/* Custom Channel Logo */}
                <div
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br ${ch.accent} flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform`}
                >
                  <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-7 sm:h-7 fill-white" aria-hidden="true">
                    <path d={ch.iconPath} />
                  </svg>
                </div>

                {/* Title & Description */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black text-white group-hover:text-[#FF9900] transition truncate">
                      {ch.name}
                    </h3>
                    <span className="text-[10px] font-black tracking-wider bg-black/70 text-gray-300 border border-gray-700 px-2 py-0.5 rounded-md">
                      {ch.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-400 line-clamp-2 leading-relaxed">
                    {ch.description}
                  </p>
                </div>

                {/* Join CTA */}
                <div className="shrink-0">
                  <span className="inline-flex items-center gap-1.5 bg-[#29A9EA] group-hover:bg-[#FF9900] text-white group-hover:text-black font-black text-xs px-3.5 py-2 rounded-full transition">
                    Join
                    <span aria-hidden="true">↗</span>
                  </span>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* Section 2: Important Backup Channels & Groups */}
        <section aria-label="Backup Telegram Groups" className="mt-10">
          <div className="bg-[#12100e] border border-amber-500/40 rounded-3xl p-5 sm:p-6 shadow-xl">
            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-black text-sm">
                🛡️
              </span>
              <h2 className="text-lg sm:text-xl font-black text-amber-400">
                IMPORTANT – BACKUP CHANNELS
              </h2>
            </div>

            {/* Multilingual Backup Notice (English, Punjabi, Hindi, Hinglish, Urdu) */}
            <div className="bg-black/50 border border-gray-800 rounded-2xl p-4 space-y-2 text-xs sm:text-[13px] leading-relaxed text-gray-200 mb-5">
              <p className="font-semibold text-white">
                Make sure to join and save all our backup groups below. If any current accounts or channels get removed in the future, all new links and updates will be posted in these backup groups.
              </p>
              <p className="text-gray-300">
                ਹੇਠਾਂ ਦਿੱਤੇ ਸਾਡੇ ਸਾਰੇ ਬੈਕਅੱਪ ਗਰੁੱਪਾਂ ਨੂੰ ਜ਼ਰੂਰ ਜੁਆਇਨ ਕਰੋ ਅਤੇ ਸੇਵ ਕਰਕੇ ਰੱਖੋ। ਜੇਕਰ ਭਵਿੱਖ ਵਿੱਚ ਕੋਈ ਮੌਜੂਦਾ ਅਕਾਊਂਟ ਜਾਂ ਚੈਨਲ ਹਟਾ ਦਿੱਤਾ ਜਾਂਦਾ ਹੈ, ਤਾਂ ਸਾਰੇ ਨਵੇਂ ਲਿੰਕ ਅਤੇ ਅੱਪਡੇਟ ਇਹਨਾਂ ਬੈਕਅੱਪ ਗਰੁੱਪਾਂ ਵਿੱਚ ਸਾਂਝੇ ਕੀਤੇ ਜਾਣਗੇ।
              </p>
              <p className="text-gray-300">
                नीचे दिए गए सभी बैकअप ग्रुप्स को अवश्य जॉइन करें और सुरक्षित (सेव) रखें। यदि भविष्य में वर्तमान अकाउंट हटा दिया जाता है, तो सभी नए लिंक और अपडेट्स इन्हीं बैकअप ग्रुप्स में साझा किए जाएंगे।
              </p>
              <p className="text-gray-300">
                Neeche diye gaye sabhi backup groups ko zaroor join karein aur save karke rakhein. Agar future mein koi bhi current account remove ho jata hai, toh saare naye links aur updates inhi backup groups mein milenge.
              </p>
              <p className="text-gray-300" dir="rtl">
                نیچے دیے گئے تمام بیک اپ گروپس کو لازمی جوائن کریں اور محفوظ رکھیں۔ اگر مستقبل میں موجودہ اکاؤنٹس ختم ہو جاتے ہیں، تو تمام نئے لنکس اور اپ ڈیٹس انہی بیک اپ گروپس میں شیئر کیے جائیں گے۔
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BACKUP_GROUPS.map((bg) => (
                <a
                  key={bg.number}
                  href={bg.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-3 bg-[#161616] hover:bg-[#1f1f1f] border border-gray-800 hover:border-amber-400 rounded-2xl p-3.5 transition active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 font-black text-xs flex items-center justify-center shrink-0">
                      #{bg.number}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-white group-hover:text-amber-400 transition truncate">
                        {bg.title}
                      </h3>
                      <p className="text-[11px] text-gray-400 truncate">
                        {bg.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-black bg-amber-500/20 group-hover:bg-amber-400 text-amber-300 group-hover:text-black px-3 py-1.5 rounded-full transition">
                    Save ↗
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <div className="mt-10">
          <SiteFooter />
        </div>
      </main>
    </div>
  );
}
