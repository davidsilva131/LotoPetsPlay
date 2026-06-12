'use client';

import { useState, useCallback } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';
import type {
  PlaceMultipleBetsOutputDTO,
  MultipleBetItemDTO,
} from '@/src/application/dto/betting/bet-requests.dto';
import { useAuthStore } from '@/lib/store/auth-store';
import { showToast } from '@/lib/utils/toast';
import { formatCurrency, type Currency } from '@/lib/utils/currency';

interface UsePlaceMultipleBetsReturn {
  placeMultipleBets: (
    bets: MultipleBetItemDTO[],
    roundId: string,
    currency?: Currency,
  ) => Promise<PlaceMultipleBetsOutputDTO>;
  isLoading: boolean;
}

export function usePlaceMultipleBets(): UsePlaceMultipleBetsReturn {
  const { user, setUser } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);

  const placeMultipleBets = useCallback(
    async (
      bets: MultipleBetItemDTO[],
      roundId: string,
      currency?: Currency,
    ): Promise<PlaceMultipleBetsOutputDTO> => {
      if (!user?.id) {
        showToast.error('Debes iniciar sesión para apostar');
        return { success: false, error: 'Debes iniciar sesión para apostar' };
      }

      if (!roundId) {
        showToast.error('No hay una ronda activa');
        return { success: false, error: 'No hay una ronda activa' };
      }

      if (bets.length === 0) {
        showToast.error('Debes seleccionar al menos un animal');
        return { success: false, error: 'Debes seleccionar al menos un animal' };
      }

      const activeCurrency: Currency = currency ?? useAuthStore.getState().activeCurrency;

      setIsLoading(true);

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session) {
          showToast.error('Sesión no encontrada');
          return { success: false, error: 'Sesión no encontrada' };
        }

        const payload = { roundId, bets, currency: activeCurrency };
        const response = await fetch('/api/bets/multiple', {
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
          showToast.error(result.error || 'Error al procesar las apuestas múltiples');
          return {
            success: false,
            error: result.error || 'Error al procesar las apuestas múltiples',
          };
        }

        if (result.newBalance !== undefined) {
          if (activeCurrency === 'VES') {
            setUser({ ...user, balance_ves: result.newBalance });
          } else {
            setUser({ ...user, balance: result.newBalance });
          }
        }

        const totalAmount = bets.length * bets[0].betAmount;
        const formattedTotal = formatCurrency(totalAmount, activeCurrency);
        showToast.success(`Apuestas múltiples de ${formattedTotal} realizadas exitosamente`);

        return result;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Error inesperado';
        showToast.error(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setIsLoading(false);
      }
    },
    [user, setUser],
  );

  return { placeMultipleBets, isLoading };
}
