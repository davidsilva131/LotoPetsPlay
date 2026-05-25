import type { ISocialNetworkRepository } from '@/domain/repositories';
import type { SocialNetwork } from '@/domain/entities';

export class GetSocialNetworksUseCase {
  constructor(private readonly socialNetworkRepository: ISocialNetworkRepository) {}

  async execute(): Promise<SocialNetwork[]> {
    return await this.socialNetworkRepository.getSocialNetworks();
  }
}
