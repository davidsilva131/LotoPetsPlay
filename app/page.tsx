import type { Metadata } from 'next';
import { HomeContent } from './_components/home-content';

export const metadata: Metadata = {
  title: 'Loto Pets Play - Lotería de Animales Online | Juega y Gana',
  description:
    'La lotería de animales más emocionante. Apuesta, gira la ruleta y gana. Registro rápido, depósitos seguros y retiros instantáneos en Loto Pets Play.',
  keywords: [
    'lotería de animales',
    'lotería online',
    'juegos de azar',
    'ruleta de animales',
    'apuestas online',
    'casino online',
    'juegos de lotería',
    'apuestas deportivas',
    'lotería en línea',
    'ganar dinero online',
    'juegos de suerte',
    'loto pets',
    'ruleta online',
  ],
  alternates: {
    canonical: 'https://lotopetsplay.com',
  },
  openGraph: {
    title: 'Loto Pets Play - Lotería de Animales Online | Juega y Gana',
    description:
      'La lotería de animales más emocionante. Apuesta, gira la ruleta y gana. Registro rápido, depósitos seguros y retiros instantáneos en Loto Pets Play.',
    url: 'https://lotopetsplay.com',
    type: 'website',
    locale: 'es_ES',
    siteName: 'Loto Pets Play',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Loto Pets Play - Lotería de Animales Online',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Loto Pets Play - Lotería de Animales Online | Juega y Gana',
    description: 'La lotería de animales más emocionante. Apuesta, gira la ruleta y gana.',
    creator: '@lotopetsplay',
    images: ['/twitter-image'],
  },
};

export default function Home() {
  return <HomeContent />;
}
