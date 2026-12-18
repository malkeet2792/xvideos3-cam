import { EXTRA_CURATED_CATEGORIES } from "./lib/categorySeo";
import type { MetadataRoute } from 'next';
import { ALL_CATEGORIES, toCategorySlug } from './lib/seoData';

const BASE_URL = 'https://indiansexvideo.tv';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const corePages: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${BASE_URL}/categories`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/viral-desi-mms`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE_URL}/web-series`, lastModified: now, changeFrequency: 'daily', priority: 0.85 },
    { url: `${BASE_URL}/reels`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${BASE_URL}/pornstars`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE_URL}/telegram`, lastModified: now, changeFrequency: 'weekly', priority: 0.75 },
    { url: `${BASE_URL}/partners`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE_URL}/how-to-safely-stream-adult-videos-online`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE_URL}/dmca`, lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${BASE_URL}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${BASE_URL}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${BASE_URL}/2257`, lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
  ];

  const seen = new Set<string>();
  const categoryPages: MetadataRoute.Sitemap = [];

  for (const cat of [...ALL_CATEGORIES, ...EXTRA_CURATED_CATEGORIES]) {
    const slug = toCategorySlug(cat);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    categoryPages.push({
      url: `${BASE_URL}/category/${slug}`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.8,
    });
  }

  return [...corePages, ...categoryPages];
}
