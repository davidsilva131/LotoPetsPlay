import type { SocialNetwork } from '../entities';

export interface ISocialNetworkRepository {
  getSocialNetworks(): Promise<SocialNetwork[]>;
}
