
function dedupeCaseInsensitive(items: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

export const HOMEPAGE_CATEGORIES = [
  'Indian',
  'Indian Amateur',
  'Desi Amateur',
  'Indian Hardcore',
  'Indian Homemade',
  'Indian Teen',
  '18+',
  'Indian Couple',
  'Desi Homemade',
  'Telugu',
  'Young Indian',
  'Indian Pornstar',
  'Indian Girlfriend',
  'Indian Blowjob',
  'Desi Girlfriend',
  'Indian Babe',
  'Bollywood',
  'Indian MILF',
  'Indian In Public',
  'Indian Mom',
  'Desi Wife',
] as const;

export const NARROW_SEARCH_TERMS = [
  'desi mms',
  'desi girlfriend',
  'desi wife',
  'desi village',
  'desi threesome',
  'desi mom',
  'indian desi',
  'desi blowjob',
  'desi teen 18+',
  'desi maid',
  'desi homemade',
  'desi anal',
  'desi viral',
  'desi ai',
  'desi boobs',
  'desi outdoor',
  'desi indian',
  'desi couple',
] as const;

export const EXTRA_DIRECTORY_CATEGORIES: string[] = [
  "Web Series", "Viral Desi MMS",
  "Amateur", "Homemade", "Couple", "POV", "Hardcore", "Compilation",
  "Solo", "Public", "Outdoor", "Hotel", "Housewives", "Office",
  "Asian", "Japanese", "Latina", "Ebony", "Interracial", "Bisexual",
  "Gay", "Lesbian", "Shemale",
  "Babe", "Teen 18+", "MILF", "Mature", "Older Men", "BBW",
  "Petite", "Big Tits", "Small Tits", "Big Ass", "Blonde", "Brunette", "Redhead",
  "Blowjob", "Handjob", "Footjob", "Anal", "Double Penetration", "Fisting",
  "Creampie", "Cumshot", "Squirt", "Bukkake", "Masturbation", "Toys",
  "Threesome", "Group Sex", "Orgy", "Swinger",
  "Underwater", "Cosplay", "Uniform", "Nurses", "Doctor", "Students",
  "College", "Massage", "Lingerie", "Striptease", "BDSM", "Bondage",
  "Fetish", "Sleep", "Webcam", "ASMR", "For Women", "Pornstar", "Vintage", "Hentai",
  "4K Porn", "1080p HD", "60 FPS", "HD Sex", "VR Porn",
];

export const ALL_CATEGORIES: string[] = dedupeCaseInsensitive([
  ...HOMEPAGE_CATEGORIES,
  ...NARROW_SEARCH_TERMS,
]);

export const ALL_SITE_CATEGORIES: string[] = dedupeCaseInsensitive([
  ...HOMEPAGE_CATEGORIES,
  ...NARROW_SEARCH_TERMS,
  ...EXTRA_DIRECTORY_CATEGORIES,
]);

export const ALL_PORNSTARS: string[] = [
  'Sunny Leone',
  'Mia Khalifa',
  'Priya Rai',
  'Anjali Kara',
  'Sahara Knite',
  'Nadia Ali',
  'Riya Sen',
  'Zara Dar',
  'Leah Gotti',
  'Aaliyah Hadid',
  'Destiny Mira',
  'Deauxma',
];

export const SEO_DESI_HUB_LINKS = [...HOMEPAGE_CATEGORIES];

export function toCategorySlug(label: string): string {
  const normalized = label.trim() === '18+' ? '18-plus' : label.trim();
  return normalized
    .toLowerCase()
    .replace(/\+/g, '-plus')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function fromCategorySlug(slug: string): string {
  const cleanSlug = decodeURIComponent(slug || '').toLowerCase().trim();
  if (cleanSlug === '18-plus' || cleanSlug === '18') return '18+';
  const allTerms = [...HOMEPAGE_CATEGORIES, ...NARROW_SEARCH_TERMS];
  const exact = allTerms.find((item) => toCategorySlug(item) === cleanSlug);
  if (exact) return exact;

  return cleanSlug
    .replace(/-plus\b/g, '+')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

export function toPornstarSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function fromPornstarSlug(slug: string): string {
  const cleanSlug = decodeURIComponent(slug || '').toLowerCase().trim();
  const exact = ALL_PORNSTARS.find((star) => toPornstarSlug(star) === cleanSlug);
  if (exact) return exact;

  return cleanSlug
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

export function formatCategorySeo(rawLabel: string) {
  const cleanLabel = rawLabel.trim();
  const hasVideosSuffix = /\bvideos?$/i.test(cleanLabel);
  const titleHeading =
    cleanLabel === '18+'
      ? '18+ Videos'
      : hasVideosSuffix
      ? cleanLabel
      : `${cleanLabel} Videos`;
  const lowerPhrase = titleHeading.toLowerCase();

  return {
    label: cleanLabel,
    titleHeading,
    metaTitle: `${titleHeading}`,
    metaDescription: `${lowerPhrase} Indiansexvideo.tv . IndianSexVideo.tv is the #1 resource for high quality desi porn.`,
  };
}

export function buildPornstarSeoCopy(name: string, page: number = 1) {
  const cleanName = name.trim();
  const lowerName = cleanName.toLowerCase();
  const pageSuffix = page > 1 ? ` (Page ${page})` : '';

  return {
    displayName: cleanName,
    metaTitle: `${cleanName} Videos${pageSuffix}`,
    metaDescription: `${lowerName} videos Indiansexvideo.tv . IndianSexVideo.tv is the #1 resource for high quality desi porn.`,
    articleParagraphs: [
      `Watch ${cleanName} HD videos on IndianSexVideo.tv (indiansexvideo.tv), featuring full-length scenes and trending Desi releases.`,
      `Browse updated ${cleanName} videos and related Indian categories with fast mobile and desktop playback.`,
    ],
  };
}
