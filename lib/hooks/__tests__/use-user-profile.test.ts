import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { act } from 'react';
import { useUserProfile } from '../use-user-profile';
import { useUserRepository } from '@/lib/hooks/use-repositories';
import { createMockAuthRepository } from '@/lib/test/mock-repositories';

vi.mock('@/lib/hooks/use-repositories', () => ({
  useUserRepository: vi.fn(),
  useBetRepository: vi.fn(),
}));

const mockProfile = {
  balance: 100,
  balance_ves: 3600,
  avatar_url: 'https://example.com/avatar.jpg',
  username: 'testuser',
};

describe('useUserProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna datos del perfil', async () => {
    const mockGetProfile = vi.fn().mockResolvedValue(mockProfile);
    const mockRepo = createMockAuthRepository();
    mockRepo.getProfile = mockGetProfile;
    vi.mocked(useUserRepository).mockReturnValue(mockRepo);

    const { result } = renderHook(() => useUserProfile());

    let profile: unknown;
    await act(async () => {
      profile = await result.current.fetchProfile('user-1');
    });

    expect(profile).toEqual(mockProfile);
    expect(mockGetProfile).toHaveBeenCalledWith('user-1');
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('maneja error', async () => {
    const mockGetProfile = vi.fn().mockRejectedValue(new Error('fail'));
    const mockRepo = createMockAuthRepository();
    mockRepo.getProfile = mockGetProfile;
    vi.mocked(useUserRepository).mockReturnValue(mockRepo);

    const { result } = renderHook(() => useUserProfile());

    let r: unknown;
    await act(async () => {
      r = await result.current.fetchProfile('user-1');
    });

    expect(r).toBeNull();
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.isLoading).toBe(false);
  });
});
