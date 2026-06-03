'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';
import { ANIMALS, type Animal } from '@/lib/data/animals';

export type GameStatus = 'pending' | 'active' | 'betting' | 'spinning' | 'finished' | 'completed';

export interface GameRound {
  id: string;
  round_number: number;
  start_time: string;
  end_time: string | null;
  winning_number: string | null;
  winning_animal: string | null;
  total_bets_amount: number | null;
  total_payouts: number | null;
  house_profit: number | null;
  status: GameStatus;
  created_at: string;
  updated_at: string | null;
}

interface UseGameRoundReturn {
  currentRound: GameRound | null;
  previousRound: GameRound | null;
  isLoading: boolean;
  error: string | null;
  timeRemaining: number;
  winningAnimal: Animal | null;
  shouldSpin: boolean;
  resetSpin: () => void;
  refresh: () => void;
}

export function useGameRound(): UseGameRoundReturn {
  const [currentRound, setCurrentRound] = useState<GameRound | null>(null);
  const [previousRound, setPreviousRound] = useState<GameRound | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [shouldSpin, setShouldSpin] = useState(false);
  const [winningAnimal, setWinningAnimal] = useState<Animal | null>(null);
  const [hasCalledFinish, setHasCalledFinish] = useState(false);

  const getAnimalByNumber = useCallback((number: string): Animal | null => {
    return ANIMALS.find((animal) => animal.number === number) || null;
  }, []);

  const fetchPreviousRoundWinner = useCallback(
    async (roundNumber: number) => {
      try {
        const { data, error: fetchError } = await supabase
          .from('game_rounds')
          .select('*')
          .eq('round_number', roundNumber)
          .single();

        if (fetchError) {
          return;
        }

        if (data && data.winning_number) {
          const prevRound = data as GameRound;
          setPreviousRound(prevRound);

          const animal = getAnimalByNumber(prevRound.winning_number!);
          if (animal) {
            setWinningAnimal(animal);
            setShouldSpin(true);
          }
        }
      } catch {
        // Silently fail
      }
    },
    [getAnimalByNumber],
  );

  const fetchCurrentRound = useCallback(async () => {
    try {
      const { data, error: fetchError } = await supabase
        .from('game_rounds')
        .select('*')
        .order('round_number', { ascending: false })
        .limit(2);

      if (fetchError) throw fetchError;

      if (data && data.length > 0) {
        const latestRound = data[0] as GameRound;
        setCurrentRound(latestRound);

        if (data.length > 1) {
          const prevRound = data[1] as GameRound;
          setPreviousRound(prevRound);
        }

        if (latestRound.winning_number) {
          const animal = getAnimalByNumber(latestRound.winning_number);
          setWinningAnimal(animal);
        }
      }
    } catch {
      setError('Error al cargar la ronda actual');
    } finally {
      setIsLoading(false);
    }
  }, [getAnimalByNumber]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchCurrentRound();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [fetchCurrentRound]);

  useEffect(() => {
    fetchCurrentRound();

    const channel = supabase
      .channel('game_rounds_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'game_rounds',
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          if (payload.eventType === 'INSERT') {
            const newRound = payload.new as GameRound;

            setCurrentRound((prev) => {
              if (prev && prev.winning_number) {
                setPreviousRound(prev);

                const animal = getAnimalByNumber(prev.winning_number);
                if (animal) {
                  setWinningAnimal(animal);
                  setShouldSpin(true);
                }
              } else {
                fetchPreviousRoundWinner(newRound.round_number - 1);
              }
              return newRound;
            });
          }

          if (payload.eventType === 'UPDATE') {
            const updatedRound = payload.new as GameRound;
            const oldRound = payload.old as Partial<GameRound>;

            setCurrentRound(updatedRound);

            const statusChangedToFinished =
              (oldRound.status !== 'finished' && updatedRound.status === 'finished') ||
              (oldRound.status !== 'spinning' && updatedRound.status === 'spinning') ||
              (oldRound.status !== 'completed' && updatedRound.status === 'completed');

            const winningNumberAdded = !oldRound.winning_number && updatedRound.winning_number;

            if (statusChangedToFinished || winningNumberAdded) {
              if (updatedRound.winning_number) {
                const animal = getAnimalByNumber(updatedRound.winning_number);
                if (animal) {
                  setWinningAnimal(animal);
                  setShouldSpin(true);
                }
              }
            }
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchCurrentRound, fetchPreviousRoundWinner, getAnimalByNumber]);

  useEffect(() => {
    const calculateTimeRemaining = () => {
      if (currentRound?.end_time) {
        const endTime = new Date(currentRound.end_time).getTime();
        const now = Date.now();
        const remaining = Math.max(0, Math.floor((endTime - now) / 1000));
        return remaining;
      }

      if (currentRound?.start_time) {
        const startTime = new Date(currentRound.start_time).getTime();
        const roundDuration = 5 * 60 * 1000;
        const expectedEndTime = startTime + roundDuration;
        const now = Date.now();
        const remaining = Math.max(0, Math.floor((expectedEndTime - now) / 1000));
        return remaining;
      }

      const now = new Date();
      const minutes = now.getMinutes();
      const nextRoundMinutes = Math.ceil((minutes + 1) / 5) * 5;
      const nextRound = new Date(now);
      nextRound.setMinutes(nextRoundMinutes, 0, 0);

      if (nextRound.getTime() <= now.getTime()) {
        nextRound.setMinutes(nextRound.getMinutes() + 5);
      }

      const remaining = Math.max(0, Math.floor((nextRound.getTime() - now.getTime()) / 1000));
      return remaining;
    };

    const initialRemaining = calculateTimeRemaining();
    setTimeRemaining(initialRemaining);

    const tick = () => {
      if (document.visibilityState === 'hidden') return;
      const remaining = calculateTimeRemaining();
      setTimeRemaining(remaining);
    };

    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [currentRound?.end_time, currentRound?.start_time]);

  useEffect(() => {
    const checkFinish = async () => {
      if (!currentRound?.end_time) return;

      const endTime = new Date(currentRound.end_time).getTime();
      const now = Date.now();

      if (
        endTime <= now &&
        !hasCalledFinish &&
        (currentRound?.status === 'betting' || currentRound?.status === 'active')
      ) {
        setHasCalledFinish(true);
        try {
          const { error } = await supabase.rpc('check_and_finish_round');
          if (error) {
            // Silently fail
          }
        } catch {
          // Silently fail
        }
      }

      if (endTime > now && hasCalledFinish) {
        setHasCalledFinish(false);
      }
    };

    checkFinish();
    const interval = setInterval(checkFinish, 1000);
    return () => clearInterval(interval);
  }, [currentRound?.end_time, currentRound?.status, hasCalledFinish]);

  const resetSpin = useCallback(() => {
    setShouldSpin(false);
  }, []);

  const refresh = useCallback(() => {
    fetchCurrentRound();
  }, [fetchCurrentRound]);

  return {
    currentRound,
    previousRound,
    isLoading,
    error,
    timeRemaining,
    winningAnimal,
    shouldSpin,
    resetSpin,
    refresh,
  };
}
