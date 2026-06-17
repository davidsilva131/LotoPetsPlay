'use client';

import { useEffect, useState } from 'react';
import { dogbleteWinnerRepository } from '@/src/infrastructure/di/container';
import type { IDogbleteWinnerRepository } from '@/src/domain/repositories/IDogbleteWinnerRepository';
import type { DogbleteWinner } from '@/src/domain/entities/DogbleteWinner';

export function useDogbleteWinners(
  limit: number = 10,
  repository: IDogbleteWinnerRepository = dogbleteWinnerRepository,
) {
  const [winners, setWinners] = useState<DogbleteWinner[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchWinners = async () => {
      try {
        const data = await repository.getLatestWinners(limit);
        setWinners(data);
      } catch {
        setWinners([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchWinners();
  }, [repository, limit]);

  return { winners, isLoading };
}
