import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: [
          'GPTBot',
          'ChatGPT-User',
          'CCBot',
          'ClaudeBot',
          'anthropic-ai',
          'Bytespider',
          'AhrefsBot',
          'SemrushBot',
          'DotBot',
          'MJ12bot',
          'DataForSeoBot',
          'PetalBot',
          'Amazonbot',
        ],
        disallow: '/',
      },
      {
        userAgent: 'Bingbot',
        allow: ['/', '/api/tg-thumb/', '/api/tg-stream/'],
        disallow: ['/api/', '/login', '/signup', '/history', '/*?q=', '/*?sort='],
        crawlDelay: 2,
      },
      {
        userAgent: 'YandexBot',
        allow: ['/', '/api/tg-thumb/', '/api/tg-stream/'],
        disallow: ['/api/', '/login', '/signup', '/history', '/*?q=', '/*?sort='],
        crawlDelay: 2,
      },
      {
        userAgent: '*',
        allow: ['/', '/api/tg-thumb/', '/api/tg-stream/'],
        disallow: ['/api/', '/login', '/signup', '/history', '/*?q=', '/*?sort='],
      },
    ],
    sitemap: [
      'https://indiansexvideo.tv/sitemap-telegram.xml',
      'https://indiansexvideo.tv/sitemap.xml',
      'https://indiansexvideo.tv/sitemap-index.xml',
    ],
  };
}
