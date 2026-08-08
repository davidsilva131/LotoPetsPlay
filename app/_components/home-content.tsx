'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store/auth-store';
import { StructuredData } from '@/components/seo/structured-data';
import { generateOrganizationSchema, generateLotteryFAQSchema } from '@/lib/seo';
import {
  HeroSection,
  WinnersSection,
  CookieConsentBanner,
  CookieConsentFloatingButton,
} from '@/components/home';

export function HomeContent() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();

  const didRedirectRef = useRef(false);

  useEffect(() => {
    if (!isLoading && isAuthenticated && !didRedirectRef.current) {
      didRedirectRef.current = true;
      router.replace('/home');
    }
  }, [isAuthenticated, isLoading, router]);

  const organizationSchema = generateOrganizationSchema();
  const faqSchema = generateLotteryFAQSchema();

  const gameSchema = {
    '@context': 'https://schema.org',
    '@type': 'Game',
    name: 'Loto Pets Play',
    description:
      'Lotería de animales online estilo ruleta. Apuesta por tu animal favorito y gana premios en efectivo.',
    genre: 'Casino, Lotería',
    gamePlatform: 'Web, Mobile',
  };

  return (
    <>
      <StructuredData id="structured-data-org" data={organizationSchema} />
      <StructuredData id="structured-data-game" data={gameSchema} />
      <StructuredData id="structured-data-faq" data={faqSchema} />

      <main className="min-h-screen relative overflow-hidden bg-gradient-subtle">
        <h1
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            overflow: 'hidden',
            clip: 'rect(0, 0, 0, 0)',
            whiteSpace: 'nowrap',
            borderWidth: 0,
          }}
        >
          Loto Pets Play - Loteria de Animales Online
        </h1>
        <div className="flex items-center justify-center min-h-screen px-4 py-10 sm:py-12">
          <div className="flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-12 w-full max-w-7xl">
            <HeroSection />
            <WinnersSection />
          </div>
        </div>
      </main>

      <CookieConsentBanner />
      <CookieConsentFloatingButton />
    </>
  );
}
