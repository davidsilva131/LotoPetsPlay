'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { ANIMALS_BY_NUMBER } from '@/lib/data/animals';
import type { Animal } from '@/src/domain/entities/Animal';
import { usePageFocus } from '@/lib/hooks/use-page-focus';
import { usePausableInterval } from '@/lib/hooks/use-pausable-interval';
import type { GameRoundRow } from '@/domain/types/game-round-row';
import type { IGameRoundQueryPort } from '@/domain/repositories/IGameRoundQueryPort';
import type { IGameRoundSubscriptionPort } from '@/domain/repositories/IGameRoundSubscriptionPort';
import type { IRoundFinisherPort } from '@/domain/repositories/IRoundFinisherPort';
import {
  supabaseGameRoundQueryPort as defaultQueryPort,
  supabaseGameRoundSubscriptionPort as defaultSubscriptionPort,
  supabaseRoundFinisherPort as defaultFinisherPort,
} from '@/src/infrastructure/di/container';

export type GameStatus = 'pending' | 'active' | 'betting' | 'spinning' | 'finished' | 'completed';

const ROUND_DURATION_MS = 5 * 60 * 1000;

interface UseGameRoundReturn {
  currentRound: GameRoundRow | null;
  previousRound: GameRoundRow | null;
  isLoading: boolean;
  error: string | null;
  timeRemaining: number;
  winningAnimal: Animal | null;
  shouldSpin: boolean;
  resetSpin: () => void;
  refresh: () => void;
}

export function useGameRound(
  queryPort: IGameRoundQueryPort = defaultQueryPort,
  subscriptionPort: IGameRoundSubscriptionPort = defaultSubscriptionPort,
  roundFinisherPort: IRoundFinisherPort = defaultFinisherPort,
): UseGameRoundReturn {
  const [currentRound, setCurrentRound] = useState<GameRoundRow | null>(null);
  const [previousRound, setPreviousRound] = useState<GameRoundRow | null>(null);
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
        const data = await queryPort.getRoundByNumber(roundNumber);

        if (data && data.winning_number) {
          setPreviousRound(data);

          const animal = getAnimalByNumber(data.winning_number);
          if (animal) {
            setWinningAnimal(animal);
            setShouldSpin(true);
          }
        }
      } catch {
        // Silently fail
      }
    },
    [queryPort, getAnimalByNumber],
  );

  const fetchCurrentRound = useCallback(async () => {
    try {
      const data = await queryPort.getLatestRounds(2);

      if (data && data.length > 0) {
        setCurrentRound(data[0]);

        if (data.length > 1) {
          setPreviousRound(data[1]);
        }

        if (data[0].winning_number) {
          const animal = getAnimalByNumber(data[0].winning_number);
          setWinningAnimal(animal);
        }
      }
    } catch {
      setError('Error al cargar la ronda actual');
    } finally {
      setIsLoading(false);
    }
  }, [queryPort, getAnimalByNumber]);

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
        await roundFinisherPort.checkAndFinishRound();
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

    const unsub = subscriptionPort.subscribeToChanges((change) => {
      if (change.event === 'INSERT') {
        setCurrentRound((prev) => {
          if (prev && prev.winning_number) {
            setPreviousRound(prev);

            const animal = getAnimalByNumber(prev.winning_number);
            if (animal) {
              setWinningAnimal(animal);
              setShouldSpin(true);
            }
          } else {
            fetchPreviousRoundWinner(change.new.round_number - 1);
          }
          return change.new;
        });
      }

      if (change.event === 'UPDATE') {
        setCurrentRound(change.new);

        const oldRound = change.old ?? {};
        const oldStatus = (oldRound as Partial<GameRoundRow>).status;
        const statusChangedToFinished =
          (oldStatus !== 'finished' && change.new.status === 'finished') ||
          (oldStatus !== 'spinning' && change.new.status === 'spinning') ||
          (oldStatus !== 'completed' && change.new.status === 'completed');

        const winningNumberAdded =
          !(oldRound as Partial<GameRoundRow>).winning_number && change.new.winning_number;

        if (statusChangedToFinished || winningNumberAdded) {
          if (change.new.winning_number) {
            const animal = getAnimalByNumber(change.new.winning_number);
            if (animal) {
              setWinningAnimal(animal);
              setShouldSpin(true);
            }
          }
        }
      }
    });

    return () => {
      unsub();
    };
  }, [fetchCurrentRound, fetchPreviousRoundWinner, getAnimalByNumber, subscriptionPort]);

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
        const expectedEndTime = startTime + ROUND_DURATION_MS;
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
