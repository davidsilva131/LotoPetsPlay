import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Loto Pets Play - Lotería de Animales Online',
    short_name: 'Loto Pets',
    description:
      'Juega a la lotería de animales. Apuesta, gira la ruleta y gana premios en efectivo.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#483E8C',
    orientation: 'portrait-primary',
    // TODO: add real icon assets (e.g. /icon-192.png and /icon-512.png)
    // to enable full PWA install experience.
    icons: [],
    categories: ['games', 'entertainment', 'casino'],
    lang: 'es',
    dir: 'ltr',
  };
}
