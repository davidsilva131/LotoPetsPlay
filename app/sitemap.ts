import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://lotopetsplay.com';

  // Importante: solo listar rutas que realmente existen y que deben indexarse.
  // Rutas privadas (home/profile/recharge/reset-password) se mantienen fuera del sitemap.
  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
  ];
}
