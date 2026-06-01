'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';
import { ANIMALS, type Animal } from '@/lib/data/animals';

export interface WinnerRecord {
  id: string;
  round_number: number;
  winning_number: string;
  winning_animal: string;
  animal: Animal;
  created_at: string;
}

interface UseWinnersHistoryOptions {
  enabled?: boolean;
}

interface UseWinnersHistoryReturn {
  winners: WinnerRecord[];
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
  const [winners, setWinners] = useState<WinnerRecord[]>([]);
  const [pendingWinner, setPendingWinner] = useState<WinnerRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const winnersRef = useRef(winners);
  winnersRef.current = winners;

  const getAnimalByNumber = useCallback((number: string): Animal | null => {
    return ANIMALS.find((animal) => animal.number === number) || null;
  }, []);

  const transformToWinnerRecord = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (round: any): WinnerRecord | null => {
      if (!round.winning_number) return null;

      const animal = getAnimalByNumber(round.winning_number);
      if (!animal) return null;

      return {
        id: round.id,
        round_number: round.round_number,
        winning_number: round.winning_number,
        winning_animal: round.winning_animal || animal.name,
        animal,
        created_at: round.created_at,
      };
    },
    [getAnimalByNumber],
  );

  const fetchWinnersHistory = useCallback(async () => {
    try {
      setIsLoading(true);

      const { data, error: fetchError } = await supabase
        .from('game_rounds')
        .select('id, round_number, winning_number, winning_animal, created_at')
        .not('winning_number', 'is', null)
        .order('round_number', { ascending: false })
        .limit(limit);

      if (fetchError) throw fetchError;

      if (data) {
        const transformedWinners = data
          .map(transformToWinnerRecord)
          .filter((w: WinnerRecord | null): w is WinnerRecord => w !== null);

        setWinners(transformedWinners);
      }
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
  }, [limit, transformToWinnerRecord]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchWinnersHistory();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [fetchWinnersHistory]);

  useEffect(() => {
    if (!enabled) {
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
              const newWinner = transformToWinnerRecord(updatedRound);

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
              const newWinner = transformToWinnerRecord(newRound);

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
  }, [fetchWinnersHistory, transformToWinnerRecord, limit, enabled]);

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
