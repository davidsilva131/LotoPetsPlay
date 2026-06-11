'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';
import { ANIMALS } from '@/lib/data/animals';
import type { Animal } from '@/src/domain/entities/Animal';
import { usePageFocus } from '@/lib/hooks/use-page-focus';
import { getLatestGameRoundsUseCase } from '@/src/infrastructure/di/container';
import type { GameRound } from '@/domain/entities';

interface UseWinnersHistoryOptions {
  enabled?: boolean;
}

interface UseWinnersHistoryReturn {
  winners: GameRound[];
  isLoading: boolean;
  error: string | null;
  addPendingWinner: () => void;
  hasPendingWinner: boolean;
  refresh: () => void;
}

export function useWinnersHistory(
  limit: number = 20,
  options: UseWinnersHistoryOptions = {},
): UseWinnersHistoryReturn {
  const { enabled = true } = options;
  const [winners, setWinners] = useState<GameRound[]>([]);
  const [pendingWinner, setPendingWinner] = useState<GameRound | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const winnersRef = useRef(winners);
  useEffect(() => {
    winnersRef.current = winners;
  }, [winners]);

  const getAnimalByNumber = useCallback((number: string): Animal | null => {
    return ANIMALS.find((animal) => animal.number === number) || null;
  }, []);

  const transformToGameRound = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (round: any): GameRound | null => {
      if (!round.winning_number) return null;

      const animal = getAnimalByNumber(round.winning_number);
      if (!animal) return null;

      return {
        id: round.id,
        roundNumber: round.round_number,
        winningNumber: round.winning_number,
        winningAnimal: round.winning_animal || animal.name,
        animal,
        createdAt: new Date(round.created_at),
      };
    },
    [getAnimalByNumber],
  );

  const fetchWinnersHistory = useCallback(async () => {
    try {
      setIsLoading(true);

      const data = await getLatestGameRoundsUseCase.execute(limit);

      setWinners(data);
    } catch {
      setError('Error al cargar el historial');
      setWinners([]);
    } finally {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
      setIsLoading(false);
    }
  }, [limit]);

  usePageFocus(fetchWinnersHistory);

  useEffect(() => {
    if (!enabled) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsLoading(false);
      setWinners([]);
      return;
    }

    loadingTimeoutRef.current = setTimeout(() => {
      setIsLoading(false);
      if (winnersRef.current.length === 0) {
        setWinners([]);
      }
    }, 5000);

    fetchWinnersHistory();

    const channel = supabase
      .channel('winners_history_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'game_rounds',
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          if (payload.eventType === 'UPDATE') {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const updatedRound = payload.new as any;

            if (updatedRound.winning_number) {
              const newWinner = transformToGameRound(updatedRound);

              if (newWinner) {
                setWinners((prev) => {
                  const exists = prev.some((w) => w.id === newWinner.id);
                  if (exists) {
                    return prev.map((w) => (w.id === newWinner.id ? newWinner : w));
                  }

                  setPendingWinner(newWinner);
                  return prev;
                });
              }
            }
          }

          if (payload.eventType === 'INSERT') {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const newRound = payload.new as any;

            if (newRound.winning_number) {
              const newWinner = transformToGameRound(newRound);

              if (newWinner) {
                setPendingWinner(newWinner);
              }
            }
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }
    };
  }, [fetchWinnersHistory, transformToGameRound, limit, enabled]);

  const addPendingWinner = useCallback(() => {
    if (pendingWinner) {
      setWinners((prev) => {
        const exists = prev.some((w) => w.id === pendingWinner.id);
        if (exists) {
          return prev;
        }
        const updated = [pendingWinner, ...prev].slice(0, limit);

        return updated;
      });
      setPendingWinner(null);
    }
  }, [pendingWinner, limit]);

  const refresh = useCallback(() => {
    fetchWinnersHistory();
  }, [fetchWinnersHistory]);

  return {
    winners,
    isLoading,
    error,
    addPendingWinner,
    hasPendingWinner: pendingWinner !== null,
    refresh,
  };
}
