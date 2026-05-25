import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/admin/',
          '/dashboard/',
          // Private/authenticated areas
          '/home',
          '/profile',
          '/recharge',
          '/reset-password',
          '/wallet/',
          '/historial/',
          '/private/',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: [
          '/api/',
          '/admin/',
          '/dashboard/',
          '/home',
          '/profile',
          '/recharge',
          '/reset-password',
          '/wallet/',
          '/historial/',
        ],
        crawlDelay: 0,
      },
      {
        userAgent: 'Bingbot',
        allow: '/',
        disallow: [
          '/api/',
          '/admin/',
          '/dashboard/',
          '/home',
          '/profile',
          '/recharge',
          '/reset-password',
          '/wallet/',
          '/historial/',
        ],
        crawlDelay: 0,
      },
    ],
    sitemap: 'https://lotopetsplay.com/sitemap.xml',
  };
}
