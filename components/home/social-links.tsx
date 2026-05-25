import Image from 'next/image';
import Link from 'next/link';

const socialNetworks = [
  { name: 'Facebook', icon: '/assets/face-yellow.svg', url: '#' },
  { name: 'TikTok', icon: '/assets/tiktok-yellow.svg', url: '#' },
  { name: 'Instagram', icon: '/assets/instagram-yellow.svg', url: '#' },
  { name: 'YouTube', icon: '/assets/youtube-yellow.svg', url: '#' },
  { name: 'Twitch', icon: '/assets/twitch-yellow.svg', url: '#' },
  { name: 'WhatsApp', icon: '/assets/whatsapp-yellow.svg', url: '#' },
];

export function SocialLinks() {
  return (
    <nav className="flex gap-2 items-center justify-start" aria-label="Redes sociales">
      {socialNetworks.map((social) => (
        <Link
          key={social.name}
          href={social.url}
          className="hover:scale-110 transition-transform"
          aria-label={`Visitar nuestro ${social.name}`}
        >
          <Image src={social.icon} alt="" width={32} height={32} aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}
