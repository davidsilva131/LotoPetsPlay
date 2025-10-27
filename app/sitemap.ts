import { MetadataRoute } from 'next'
 
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://lotopetsplay.com'
  
  // URLs principales de la plataforma de lotería
  const routes = [
    { path: '', priority: 1, changeFreq: 'daily' as const },
    { path: '/jugar', priority: 0.9, changeFreq: 'hourly' as const },
    { path: '/registro', priority: 0.9, changeFreq: 'weekly' as const },
    { path: '/login', priority: 0.8, changeFreq: 'weekly' as const },
    { path: '/depositar', priority: 0.8, changeFreq: 'weekly' as const },
    { path: '/retirar', priority: 0.8, changeFreq: 'weekly' as const },
    { path: '/como-jugar', priority: 0.7, changeFreq: 'monthly' as const },
    { path: '/reglas', priority: 0.7, changeFreq: 'monthly' as const },
    { path: '/resultados', priority: 0.8, changeFreq: 'daily' as const },
    { path: '/contacto', priority: 0.6, changeFreq: 'monthly' as const },
  ].map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified: new Date().toISOString(),
    changeFrequency: route.changeFreq,
    priority: route.priority,
  }))

  return routes
}
