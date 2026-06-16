import { describe, it, expect } from 'vitest';
import { SOCIAL_NETWORKS } from '../social-networks';

describe('SOCIAL_NETWORKS', () => {
  it('contiene al menos 4 redes sociales', () => {
    expect(SOCIAL_NETWORKS.length).toBeGreaterThanOrEqual(4);
  });

  it('cada red tiene name, icon, url, ariaLabel', () => {
    SOCIAL_NETWORKS.forEach((network) => {
      expect(network).toHaveProperty('name');
      expect(network).toHaveProperty('icon');
      expect(network).toHaveProperty('url');
      expect(network).toHaveProperty('ariaLabel');
    });
  });

  it('contiene Facebook, TikTok, Instagram, YouTube, Twitch, WhatsApp', () => {
    const names = SOCIAL_NETWORKS.map((n) => n.name);
    expect(names).toContain('Facebook');
    expect(names).toContain('TikTok');
    expect(names).toContain('Instagram');
    expect(names).toContain('YouTube');
    expect(names).toContain('Twitch');
    expect(names).toContain('WhatsApp');
  });
});
