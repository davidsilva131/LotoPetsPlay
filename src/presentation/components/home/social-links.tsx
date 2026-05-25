'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getSocialNetworksUseCase } from '@/infrastructure/di/container';
import type { SocialNetwork } from '@/domain/entities';

export function SocialLinksComponent() {
  const [socialNetworks, setSocialNetworks] = useState<SocialNetwork[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadSocialNetworks = async () => {
      try {
        const data = await getSocialNetworksUseCase.execute();
        setSocialNetworks(data);
      } catch (error) {
        console.error('Error loading social networks:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSocialNetworks();
  }, []);

  if (isLoading) {
    return (
      <nav
        className="flex gap-2 items-center justify-start border-2 border-transparent px-8 py-3 min-w-60"
        aria-label="Redes sociales"
      >
        <div className="text-white text-xs">Cargando...</div>
      </nav>
    );
  }

  return (
    <nav
      className="flex gap-2 items-center justify-start border-2 border-transparent px-8 py-3 min-w-60"
      aria-label="Redes sociales"
    >
      {socialNetworks.map((social) => (
        <Link
          key={social.name}
          href={social.url}
          className="hover:scale-110 transition-transform"
          aria-label={social.ariaLabel}
        >
          <Image src={social.icon} alt="" width={28} height={28} aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}
