import type { ISocialNetworkRepository } from '@/domain/repositories';
import type { SocialNetwork } from '@/domain/entities';

export class SocialNetworkRepository implements ISocialNetworkRepository {
  async getSocialNetworks(): Promise<SocialNetwork[]> {
    // Datos estáticos de redes sociales
    return [
      {
        name: 'Facebook',
        icon: '/assets/face-red.svg',
        url: '#',
        ariaLabel: 'Visitar nuestro Facebook',
      },
      {
        name: 'TikTok',
        icon: '/assets/tiktok-red.svg',
        url: '#',
        ariaLabel: 'Visitar nuestro TikTok',
      },
      {
        name: 'Instagram',
        icon: '/assets/instagram-red.svg',
        url: '#',
        ariaLabel: 'Visitar nuestro Instagram',
      },
      {
        name: 'YouTube',
        icon: '/assets/youtube-red.svg',
        url: '#',
        ariaLabel: 'Visitar nuestro YouTube',
      },
      {
        name: 'Twitch',
        icon: '/assets/twitch-red.svg',
        url: '#',
        ariaLabel: 'Visitar nuestro Twitch',
      },
      {
        name: 'WhatsApp',
        icon: '/assets/whatsapp-red.svg',
        url: '#',
        ariaLabel: 'Contactar por WhatsApp',
      },
    ];
  }
}
