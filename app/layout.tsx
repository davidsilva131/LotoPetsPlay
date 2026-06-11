import type { Metadata, Viewport } from 'next';
import { Poppins } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { AuthStoreProvider } from '@/components/providers/auth-store-provider';
import { SessionTimeoutProvider } from '@/components/providers/session-timeout-provider';
import { ExchangeRateProvider } from '@/components/providers/exchange-rate-provider';
import { SEOScripts } from '@/components/seo';

const poppins = Poppins({
  variable: '--font-poppins',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  preload: true,
});

// SEO Metadata optimizado
export const metadata: Metadata = {
  metadataBase: new URL('https://lotopetsplay.com'),
  title: {
    default: 'Loto Pets Play - Lotería de Animales Online | Juega y Gana',
    template: '%s | Loto Pets Play',
  },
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
  authors: [{ name: 'Loto Pets Play Team' }],
  creator: 'Loto Pets Play',
  publisher: 'Loto Pets Play',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: 'website',
    locale: 'es_ES',
    url: 'https://lotopetsplay.com',
    title: 'Loto Pets Play - Lotería de Animales Online | Juega y Gana',
    description:
      'La lotería de animales más emocionante. Apuesta, gira la ruleta y gana. Registro rápido, depósitos seguros y retiros instantáneos en Loto Pets Play.',
    siteName: 'Loto Pets Play',
    images: [
      {
        // Served by app/opengraph-image.tsx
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
    description:
      'La lotería de animales más emocionante. Apuesta, gira la ruleta y gana. Registro rápido, depósitos seguros y retiros instantáneos en Loto Pets Play.',
    creator: '@lotopetsplay',
    images: ['/twitter-image'],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://lotopetsplay.com',
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
  category: 'pets',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#483E8C' },
    { media: '(prefers-color-scheme: dark)', color: '#1730C0' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${poppins.variable} dark`}>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="manifest" href="/manifest.webmanifest" />
      </head>
      <body className="antialiased" cz-shortcut-listen="true">
        <SEOScripts
          googleAnalyticsId={process.env.NEXT_PUBLIC_GA_ID}
          googleTagManagerId={process.env.NEXT_PUBLIC_GTM_ID}
          facebookPixelId={process.env.NEXT_PUBLIC_FB_PIXEL_ID}
        />
        <AuthStoreProvider>
          <ExchangeRateProvider>
            <SessionTimeoutProvider>{children}</SessionTimeoutProvider>
            <Toaster />
          </ExchangeRateProvider>
        </AuthStoreProvider>
      </body>
    </html>
  );
}
