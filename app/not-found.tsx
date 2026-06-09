import type { Metadata } from 'next';
import Link from 'next/link';
import { Home, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Página no encontrada',
  description:
    'La página que buscas no existe o fue movida. Vuelve a Loto Pets Play y sigue disfrutando de la lotería de animales online.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://lotopetsplay.com/404',
  },
  openGraph: {
    title: 'Página no encontrada | Loto Pets Play',
    description: 'La página que buscas no existe. Regresa a Loto Pets Play para seguir jugando.',
    url: 'https://lotopetsplay.com/404',
    type: 'website',
    locale: 'es_ES',
    siteName: 'Loto Pets Play',
  },
};

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-subtle">
      <div className="flex flex-col items-center text-center gap-6 max-w-md">
        <div className="flex flex-col items-center gap-2">
          <span className="text-7xl sm:text-8xl font-bold text-white leading-none">404</span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white">Página no encontrada</h1>
        </div>

        <p className="text-white text-sm sm:text-base">
          La página que buscas no existe o fue movida. Vuelve al inicio y sigue disfrutando de la
          lotería de animales online.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          <Button asChild size="lg">
            <Link href="/">
              <Home data-icon="inline-start" />
              Volver al inicio
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/home">
              <Search data-icon="inline-start" />
              Ir al juego
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
