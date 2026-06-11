'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';
import { ANIMALS_BY_NUMBER } from '@/lib/data/animals';
import type { Animal } from '@/src/domain/entities/Animal';
import { usePageFocus } from '@/lib/hooks/use-page-focus';
import { usePausableInterval } from '@/lib/hooks/use-pausable-interval';

export type GameStatus = 'pending' | 'active' | 'betting' | 'spinning' | 'finished' | 'completed';

const ROUND_DURATION_MS = 5 * 60 * 1000;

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
    return ANIMALS_BY_NUMBER.get(number) || null;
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

  usePageFocus(fetchCurrentRound);

  const endTimeMs = currentRound?.end_time ? new Date(currentRound.end_time).getTime() : null;
  const startTimeMs = currentRound?.start_time ? new Date(currentRound.start_time).getTime() : null;

  const tickRef = useRef<() => void>(() => {});
  useEffect(() => {
    tickRef.current = () => {
      const now = Date.now();
      let remaining: number;
      if (endTimeMs !== null) {
        remaining = Math.max(0, Math.floor((endTimeMs - now) / 1000));
      } else if (startTimeMs !== null) {
        remaining = Math.max(0, Math.floor((startTimeMs + ROUND_DURATION_MS - now) / 1000));
      } else {
        const nextRound = new Date(now);
        const minutes = nextRound.getMinutes();
        const nextRoundMinutes = Math.ceil((minutes + 1) / 5) * 5;
        nextRound.setMinutes(nextRoundMinutes, 0, 0);
        if (nextRound.getTime() <= now) {
          nextRound.setMinutes(nextRound.getMinutes() + 5);
        }
        remaining = Math.max(0, Math.floor((nextRound.getTime() - now) / 1000));
      }
      setTimeRemaining(remaining);
    };
  }, [endTimeMs, startTimeMs]);
  usePausableInterval(() => tickRef.current(), 1000);

  const hasCalledFinishRef = useRef(hasCalledFinish);
  useEffect(() => {
    hasCalledFinishRef.current = hasCalledFinish;
  }, [hasCalledFinish]);
  const currentRoundStatusRef = useRef(currentRound?.status);
  useEffect(() => {
    currentRoundStatusRef.current = currentRound?.status;
  }, [currentRound?.status]);

  usePausableInterval(async () => {
    if (endTimeMs === null) return;
    const now = Date.now();
    if (
      endTimeMs <= now &&
      !hasCalledFinishRef.current &&
      (currentRoundStatusRef.current === 'betting' || currentRoundStatusRef.current === 'active')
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
    if (endTimeMs > now && hasCalledFinishRef.current) {
      setHasCalledFinish(false);
    }
  }, 1000);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchCurrentRound();

    let channel: ReturnType<typeof supabase.channel> | null = null;

    const timer = setTimeout(() => {
      channel = supabase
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
    }, 500);

    return () => {
      clearTimeout(timer);
      if (channel) supabase.removeChannel(channel);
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTimeRemaining(initialRemaining);
  }, [currentRound?.end_time, currentRound?.start_time]);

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
