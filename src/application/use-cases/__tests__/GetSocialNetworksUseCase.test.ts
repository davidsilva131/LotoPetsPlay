import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GetSocialNetworksUseCase } from '../GetSocialNetworksUseCase';
import { createMockSocialNetworkRepository } from '@/lib/test/mock-repositories';
import { makeSocialNetwork } from '@/lib/test/factories';
import type { ISocialNetworkRepository } from '@/domain/repositories/ISocialNetworkRepository';

describe('GetSocialNetworksUseCase', () => {
  let socialNetworkRepo: ISocialNetworkRepository;
  let useCase: GetSocialNetworksUseCase;

  beforeEach(() => {
    socialNetworkRepo = createMockSocialNetworkRepository();
    useCase = new GetSocialNetworksUseCase(socialNetworkRepo);
  });

  it('retorna social networks del repo', async () => {
    const networks = [makeSocialNetwork(), makeSocialNetwork({ name: 'Twitter' })];
    vi.mocked(socialNetworkRepo.getSocialNetworks).mockResolvedValue(networks);

    const result = await useCase.execute();

    expect(result).toEqual(networks);
    expect(socialNetworkRepo.getSocialNetworks).toHaveBeenCalled();
  });

  it('error del repo → propaga el error', async () => {
    vi.mocked(socialNetworkRepo.getSocialNetworks).mockRejectedValue(new Error('Network error'));

    await expect(useCase.execute()).rejects.toThrow('Network error');
  });
});
