'use client';

import { useEffect, useCallback } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';
import { useAuthStore } from '@/lib/store/auth-store';
import { showToast } from '@/lib/utils/toast';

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
        return;
      }

      if (data && data.balance !== user.balance) {
        setUser({
          ...user,
          balance: data.balance,
        });
      }
    } catch {
      // Silently fail
    }
  }, [user, setUser]);

  useEffect(() => {
    if (!user?.id) return;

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

          if (newData.balance !== undefined) {
            setUser({
              ...user,
              balance: newData.balance,
            });
          }
        },
      )
      .subscribe();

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

          const winType =
            winnerData.multiplier >= 100
              ? '🐕 ¡DOGBLETTE!'
              : winnerData.multiplier <= 5
                ? '📍 Aproximación'
                : '🎯 ¡Acierto!';

          showToast.success(
            `${winType} ${winnerData.animal_name}: +$${winnerData.win_amount.toFixed(2)} (${winnerData.multiplier}x)`,
          );

          refreshBalance();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      supabase.removeChannel(winnersChannel);
    };
  }, [user?.id, user, setUser, refreshBalance]);

  return { refreshBalance };
}
