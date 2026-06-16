'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Bet } from '@/src/domain/entities/Bet';
import type { PlaceBetOutputDTO } from '@/src/application/dto/betting/bet-requests.dto';
import type { GameSettings } from '@/src/domain/entities/BetSettings';
import { useAuthStore } from '@/lib/store/auth-store';
import { usePageFocus } from '@/lib/hooks/use-page-focus';
import { showToast } from '@/lib/utils/toast';
import { formatCurrency, type Currency } from '@/lib/utils/currency';
import type { IAuthSessionQueryPort } from '@/domain/repositories/IAuthSessionQueryPort';
import type { IBetSubscriptionPort } from '@/domain/repositories/IBetSubscriptionPort';
import {
  supabaseAuthSessionQueryPort as defaultAuthSessionPort,
  supabaseBetSubscriptionPort as defaultBetSubscriptionPort,
} from '@/src/infrastructure/di/container';

interface UsePlaceBetReturn {
  placeBet: (
    animalNumber: string,
    animalName: string,
    amount: number,
    currency?: Currency,
  ) => Promise<PlaceBetOutputDTO>;
  userBets: Bet[];
  totalBetInRound: number;
  isLoading: boolean;
  gameSettings: GameSettings | null;
  refreshBets: () => Promise<void>;
}

export function usePlaceBet(
  roundId: string | null,
  authSessionPort: IAuthSessionQueryPort = defaultAuthSessionPort,
  betSubscriptionPort: IBetSubscriptionPort = defaultBetSubscriptionPort,
): UsePlaceBetReturn {
  const { user, setUser } = useAuthStore();
  const [userBets, setUserBets] = useState<Bet[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [gameSettings, setGameSettings] = useState<GameSettings | null>(null);

  const totalBetInRound = useMemo(
    () => userBets.reduce((sum, bet) => sum + bet.betAmount, 0),
    [userBets],
  );

  useEffect(() => {
    const loadSettings = async () => {
      const { betRepository } = await import('@/infrastructure/di/container');
      const settings = await betRepository.getGameSettings();
      setGameSettings(settings);
    };
    loadSettings();
  }, []);

  const refreshBets = useCallback(async () => {
    if (!user?.id || !roundId) {
      setUserBets([]);
      return;
    }

    try {
      const token = await authSessionPort.getAccessToken();
      if (!token) {
        return;
      }

      const response = await fetch(`/api/bets/round/${roundId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        return;
      }

      const result = await response.json();
      if (result.success && result.bets) {
        setUserBets(result.bets);
      }
    } catch {
      // Silently fail
    }
  }, [user?.id, roundId, authSessionPort]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshBets();
  }, [refreshBets]);

  usePageFocus(refreshBets);

  useEffect(() => {
    if (!user?.id || !roundId) return;

    const unsub = betSubscriptionPort.subscribeToUserBets(user.id, roundId, (change) => {
      if (change.event === 'INSERT') {
        if (change.new.round_id === roundId) {
          setUserBets((prev) => [
            {
              id: change.new.id,
              roundId: change.new.round_id,
              userId: user.id,
              animalNumber: change.new.animal_number,
              animalName: change.new.animal_name,
              betAmount: change.new.bet_amount,
              potentialWin: change.new.potential_win,
              isWinner: change.new.is_winner,
              payoutAmount: change.new.payout_amount,
              currency: change.new.currency as 'USD' | 'VES' | undefined,
              createdAt: new Date(change.new.created_at),
            },
            ...prev,
          ]);
        }
      }

      if (change.event === 'UPDATE') {
        setUserBets((prev) =>
          prev.map((bet) =>
            bet.id === change.new.id
              ? {
                  ...bet,
                  isWinner: !!change.new.is_winner,
                  payoutAmount: change.new.payout_amount ?? bet.payoutAmount,
                }
              : bet,
          ),
        );

        const previous = change.old ?? {};
        const becameWinner = !!change.new.is_winner && !previous?.is_winner;
        const payout = Number(change.new.payout_amount ?? 0);
        if (becameWinner && payout > 0) {
          const { activeCurrency: currency } = useAuthStore.getState();
          const formatted = formatCurrency(payout, currency);
          showToast.success(`¡Ganaste ${formatted}!`);
        }
      }
    });

    return () => {
      unsub();
    };
  }, [user?.id, roundId, betSubscriptionPort]);

  const placeBet = useCallback(
    async (
      animalNumber: string,
      animalName: string,
      amount: number,
      currency?: Currency,
    ): Promise<PlaceBetOutputDTO> => {
      if (!user?.id) {
        return { success: false, error: 'Debes iniciar sesión para apostar' };
      }

      if (!roundId) {
        return { success: false, error: 'No hay una ronda activa' };
      }

      const activeCurrency: Currency = currency ?? useAuthStore.getState().activeCurrency;

      setIsLoading(true);

      try {
        const token = await authSessionPort.getAccessToken();
        if (!token) {
          showToast.error('Sesión no encontrada');
          return { success: false, error: 'Sesión no encontrada' };
        }

        const payload = {
          roundId,
          animalNumber,
          animalName,
          betAmount: amount,
          currency: activeCurrency,
        };
        const response = await fetch('/api/bets', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });

        const text = await response.text();

        if (!text || text.trim() === '') {
          showToast.error(`Error del servidor: ${response.status} - Sin respuesta`);
          return { success: false, error: `Error del servidor: ${response.status}` };
        }

        let result;
        try {
          result = JSON.parse(text);
        } catch {
          showToast.error(`Respuesta inválida del servidor: ${response.status}`);
          return { success: false, error: `Respuesta inválida: ${response.status}` };
        }

        if (!response.ok || !result.success) {
          showToast.error(result.error || 'Error al realizar la apuesta');
          return {
            success: false,
            error: result.error || 'Error al realizar la apuesta',
          };
        }

        if (result.newBalance !== undefined) {
          if (activeCurrency === 'VES') {
            setUser({ ...user, balance_ves: result.newBalance });
          } else {
            setUser({ ...user, balance: result.newBalance });
          }
        }

        const formattedAmount = formatCurrency(amount, activeCurrency);
        showToast.success(
          result.message || `Apuesta de ${formattedAmount} al ${animalName} realizada`,
        );

        return result;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Error inesperado';
        showToast.error(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setIsLoading(false);
      }
    },
    [user, roundId, setUser, authSessionPort],
  );

  return {
    placeBet,
    userBets,
    totalBetInRound,
    isLoading,
    gameSettings,
    refreshBets,
  };
}
