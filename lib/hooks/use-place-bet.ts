'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';
import type { Bet } from '@/src/domain/entities/Bet';
import type { PlaceBetOutputDTO } from '@/src/application/dto/betting/bet-requests.dto';
import type { GameSettings } from '@/src/domain/entities/BetSettings';
import { useAuthStore } from '@/lib/store/auth-store';
import { usePageFocus } from '@/lib/hooks/use-page-focus';
import { showToast } from '@/lib/utils/toast';
import { formatCurrency, type Currency } from '@/lib/utils/currency';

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

export function usePlaceBet(roundId: string | null): UsePlaceBetReturn {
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
      const { betRepository } = await import('@/src/infrastructure/repositories/BetRepository');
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
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        return;
      }

      const response = await fetch(`/api/bets/round/${roundId}`, {
        headers: {
          Authorization: `Bearer ${sessionData.session.access_token}`,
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
  }, [user?.id, roundId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshBets();
  }, [refreshBets]);

  usePageFocus(refreshBets);

  useEffect(() => {
    if (!user?.id || !roundId) return;

    let channel: ReturnType<typeof supabase.channel> | null = null;

    const timer = setTimeout(() => {
      channel = supabase
        .channel(`user_bets_${user.id}_${roundId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'bets',
            filter: `user_id=eq.${user.id}`,
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (payload: any) => {
            if (payload.eventType === 'INSERT') {
              const newBet = payload.new as {
                id: string;
                round_id: string;
                animal_number: string;
                animal_name: string;
                bet_amount: number;
                potential_win: number;
                is_winner: boolean;
                payout_amount: number;
                currency?: 'USD' | 'VES';
                created_at: string;
              };

              if (newBet.round_id === roundId) {
                setUserBets((prev) => [
                  {
                    id: newBet.id,
                    roundId: newBet.round_id,
                    userId: user.id,
                    animalNumber: newBet.animal_number,
                    animalName: newBet.animal_name,
                    betAmount: newBet.bet_amount,
                    potentialWin: newBet.potential_win,
                    isWinner: newBet.is_winner,
                    payoutAmount: newBet.payout_amount,
                    currency: newBet.currency,
                    createdAt: new Date(newBet.created_at),
                  },
                  ...prev,
                ]);
              }
            }

            if (payload.eventType === 'UPDATE') {
              const updated = payload.new as {
                id: string;
                round_id?: string;
                is_winner?: boolean;
                payout_amount?: number;
              };
              const previous = payload.old as {
                is_winner?: boolean;
              } | null;

              if (updated.round_id && updated.round_id !== roundId) return;

              setUserBets((prev) =>
                prev.map((bet) =>
                  bet.id === updated.id
                    ? {
                        ...bet,
                        isWinner: !!updated.is_winner,
                        payoutAmount: updated.payout_amount ?? bet.payoutAmount,
                      }
                    : bet,
                ),
              );

              const becameWinner = !!updated.is_winner && !previous?.is_winner;
              const payout = Number(updated.payout_amount ?? 0);
              if (becameWinner && payout > 0) {
                const { activeCurrency: currency } = useAuthStore.getState();
                const formatted = formatCurrency(payout, currency);
                showToast.success(`¡Ganaste ${formatted}!`);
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
  }, [user?.id, roundId]);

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
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session) {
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
            Authorization: `Bearer ${sessionData.session.access_token}`,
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
    [user, roundId, setUser],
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
