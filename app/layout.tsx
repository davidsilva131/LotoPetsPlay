import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { AuthStoreProvider } from "@/components/providers/auth-store-provider";
import { SessionTimeoutProvider } from "@/components/providers/session-timeout-provider";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
  display: "swap",
  preload: true,
});

// SEO Metadata optimizado
export const metadata: Metadata = {
  metadataBase: new URL('https://lotopetsplay.com'),
  title: {
    default: 'Loto Pets Play - Lotería de Animales Online | Juega y Gana',
    template: '%s | Loto Pets Play'
  },
  description: 'Juega a la lotería de animales más emocionante. Apuesta por tu animal favorito, gira la ruleta y gana premios increíbles. Registro rápido, depósitos seguros y retiros instantáneos.',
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
    'ruleta online'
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
    description: 'Juega a la lotería de animales más emocionante. Apuesta por tu animal favorito, gira la ruleta y gana premios increíbles. Depósitos seguros y retiros instantáneos.',
    siteName: 'Loto Pets Play',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Loto Pets Play - Lotería de Animales Online',
      }
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Loto Pets Play - Lotería de Animales Online | Juega y Gana',
    description: 'Juega a la lotería de animales más emocionante. Apuesta, gira la ruleta y gana premios increíbles.',
    creator: '@lotopetsplay',
    images: ['/twitter-image.jpg'],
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
    languages: {
      'es-ES': 'https://lotopetsplay.com/es',
      'en-US': 'https://lotopetsplay.com/en',
    },
  },
  verification: {
    google: 'tu-codigo-de-verificacion-google',
    yandex: 'tu-codigo-de-verificacion-yandex',
    yahoo: 'tu-codigo-de-verificacion-yahoo',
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
    { media: '(prefers-color-scheme: dark)', color: '#1730C0' }
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={poppins.variable}>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className="antialiased">
        <AuthStoreProvider>
          <SessionTimeoutProvider>
            {children}
          </SessionTimeoutProvider>
          <Toaster />
        </AuthStoreProvider>
      </body>
    </html>
  );
}
