import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Loto Pets Play - Lotería de Animales Online',
    short_name: 'Loto Pets',
    description: 'Juega a la lotería de animales. Apuesta, gira la ruleta y gana premios en efectivo.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#483E8C',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable'
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      }
    ],
    categories: ['games', 'entertainment', 'casino'],
    lang: 'es',
    dir: 'ltr',
  }
}
