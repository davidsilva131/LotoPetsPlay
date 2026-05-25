'use client';

import { useEffect, useCallback } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';
import { useAuthStore } from '@/lib/store/auth-store';
import { showToast } from '@/lib/utils/toast';

/**
 * Hook para suscribirse a cambios en el balance del usuario en tiempo real
 * Actualiza automáticamente el store cuando el balance cambia
 */
export function useBalanceRealtime() {
  const { user, setUser } = useAuthStore();

  const refreshBalance = useCallback(async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('balance')
        .eq('id', user.id)
        .single();

      if (error) {
        console.error('Error fetching balance:', error);
        return;
      }

      if (data && data.balance !== user.balance) {
        console.log('💰 Balance actualizado:', data.balance);
        setUser({
          ...user,
          balance: data.balance,
        });
      }
    } catch (error) {
      console.error('Error refreshing balance:', error);
    }
  }, [user, setUser]);

  useEffect(() => {
    if (!user?.id) return;

    console.log('📡 Suscribiendo a cambios de balance para usuario:', user.id);

    // Suscribirse a cambios en el perfil del usuario
    const channel = supabase
      .channel(`profile_balance_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${user.id}`,
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          const newData = payload.new as { balance: number };
          const oldData = payload.old as { balance: number };

          const oldBalance = oldData?.balance ?? undefined;
          console.log('💰 Cambio de balance detectado:', { old: oldBalance, new: newData.balance });

          if (newData.balance !== undefined) {
            // Actualizar el store con el nuevo balance.
            // NOTA: No mostramos aquí un toast de "¡Ganaste!" porque las
            // ganancias reales se manejan via la tabla `winners` (INSERT).
            // Mostrar toasts basados únicamente en cambios de perfil puede
            // generar falsos positivos (p. ej. al apostar el balance cambia).
            setUser({
              ...user,
              balance: newData.balance,
            });
          }
        },
      )
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .subscribe((status: any) => {
        console.log('📡 Estado de suscripción balance:', status);
      });

    // También suscribirse a la tabla winners para detectar ganancias
    const winnersChannel = supabase
      .channel(`winners_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'winners',
          filter: `user_id=eq.${user.id}`,
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          const winnerData = payload.new as {
            animal_name: string;
            bet_amount: number;
            win_amount: number;
            multiplier: number;
          };

          console.log('🏆 ¡GANASTE!', winnerData);

          // Mostrar notificación más detallada
          const winType =
            winnerData.multiplier >= 100
              ? '🐕 ¡DOGBLETTE!'
              : winnerData.multiplier <= 5
                ? '📍 Aproximación'
                : '🎯 ¡Acierto!';

          showToast.success(
            `${winType} ${winnerData.animal_name}: +$${winnerData.win_amount.toFixed(2)} (${winnerData.multiplier}x)`,
          );

          // Refrescar balance
          refreshBalance();
        },
      )
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .subscribe((status: any) => {
        console.log('📡 Estado de suscripción winners:', status);
      });

    return () => {
      console.log('🔌 Desuscribiendo de cambios de balance...');
      supabase.removeChannel(channel);
      supabase.removeChannel(winnersChannel);
    };
  }, [user?.id, user, setUser, refreshBalance]);

  return { refreshBalance };
}
