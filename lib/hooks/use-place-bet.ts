'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';
import { betRepository } from '@/src/infrastructure/repositories/BetRepository';
import type { Bet, PlaceBetResponse, GameSettings } from '@/src/domain/entities/Bet';
import { useAuthStore } from '@/lib/store/auth-store';
import { showToast } from '@/lib/utils/toast';

interface UsePlaceBetReturn {
  placeBet: (animalNumber: string, animalName: string, amount: number) => Promise<PlaceBetResponse>;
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

  // Calcular total apostado en la ronda
  const totalBetInRound = userBets.reduce((sum, bet) => sum + bet.betAmount, 0);

  // Cargar configuraciones del juego
  useEffect(() => {
    const loadSettings = async () => {
      const settings = await betRepository.getGameSettings();
      setGameSettings(settings);
    };
    loadSettings();
  }, []);

  // Cargar apuestas del usuario para la ronda actual
  const refreshBets = useCallback(async () => {
    if (!user?.id || !roundId) {
      setUserBets([]);
      return;
    }

    try {
      const bets = await betRepository.getUserBetsForRound(user.id, roundId);
      setUserBets(bets);
    } catch (error) {
      console.error('Error loading user bets:', error);
    }
  }, [user?.id, roundId]);

  // Cargar apuestas cuando cambia la ronda o el usuario
  useEffect(() => {
    refreshBets();
  }, [refreshBets]);

  // Hook para refrescar cuando la ventana vuelve a estar visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        console.log('🔄 Página visible, refrescando apuestas...');
        refreshBets();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [refreshBets]);

  // Suscribirse a cambios en las apuestas del usuario
  useEffect(() => {
    if (!user?.id || !roundId) return;

    const channel = supabase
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
          console.log('🎰 Cambio en apuestas:', payload);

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
                  createdAt: new Date(newBet.created_at),
                },
                ...prev,
              ]);
            }
          }

          if (payload.eventType === 'UPDATE') {
            // payload.new and payload.old contain the row after/before the update
            const updated = payload.new as {
              id: string;
              round_id?: string;
              is_winner?: boolean;
              payout_amount?: number;
            };
            const previous = payload.old as {
              is_winner?: boolean;
            } | null;

            // If the update is for a different round (defensive), ignore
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

            // Mostrar notificación sólo si is_winner cambió de false (o inexistente) a true
            const becameWinner = !!updated.is_winner && !previous?.is_winner;
            const payout = Number(updated.payout_amount ?? 0);
            if (becameWinner && payout > 0) {
              showToast.success(`¡Ganaste $${payout.toFixed(2)} USD!`);
            }
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, roundId]);

  // Función para realizar una apuesta
  const placeBet = useCallback(
    async (animalNumber: string, animalName: string, amount: number): Promise<PlaceBetResponse> => {
      if (!user?.id) {
        return { success: false, error: 'Debes iniciar sesión para apostar' };
      }

      if (!roundId) {
        return { success: false, error: 'No hay una ronda activa' };
      }

      setIsLoading(true);

      try {
        const response = await betRepository.placeBet({
          userId: user.id,
          roundId,
          animalNumber,
          animalName,
          betAmount: amount,
        });

        if (response.success && response.newBalance !== undefined) {
          // Actualizar el balance en el store
          setUser({
            ...user,
            balance: response.newBalance,
          });

          showToast.success(response.message || `Apuesta de $${amount} al ${animalName} realizada`);
        } else if (!response.success) {
          showToast.error(response.error || 'Error al realizar la apuesta');
        }

        return response;
      } catch (error) {
        console.error('Error placing bet:', error);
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
