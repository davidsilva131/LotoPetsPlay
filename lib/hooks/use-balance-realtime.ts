'use client';

import { useEffect, useCallback } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';
import { useAuthStore } from '@/lib/store/auth-store';
import { useExchangeRateStore } from '@/lib/store/exchange-rate-store';
import { showToast } from '@/lib/utils/toast';
import { formatCurrency } from '@/lib/utils/currency';

export function useBalanceRealtime() {
  const userId = useAuthStore((s) => s.user?.id);
  const setUser = useAuthStore((s) => s.setUser);
  const activeCurrency = useAuthStore((s) => s.activeCurrency);
  const rate = useExchangeRateStore((s) => s.rate);

  const refreshBalance = useCallback(async () => {
    const { user } = useAuthStore.getState();
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('balance, balance_ves')
        .eq('id', user.id)
        .single();

      if (error) {
        return;
      }

      if (data && (data.balance !== user.balance || data.balance_ves !== user.balance_ves)) {
        const { setUser: setUserFn } = useAuthStore.getState();
        setUserFn({
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phoneNumber: user.phoneNumber,
          documentType: user.documentType,
          documentNumber: user.documentNumber,
          createdAt: user.createdAt,
          balance: data.balance,
          balance_ves: data.balance_ves,
          profileImage: user.profileImage,
          avatar_url: user.avatar_url,
          username: user.username,
        });
      }
    } catch {
      // Silently fail
    }
  }, []);

  useEffect(() => {
    if (!userId) return;

    let channel: ReturnType<typeof supabase.channel> | null = null;
    let winnersChannel: ReturnType<typeof supabase.channel> | null = null;

    const timer = setTimeout(() => {
      channel = supabase
        .channel(`profile_balance_${userId}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'profiles',
            filter: `id=eq.${userId}`,
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (payload: any) => {
            const newData = payload.new as { balance: number; balance_ves: number };

            if (newData.balance !== undefined || newData.balance_ves !== undefined) {
              const { user, setUser: setUserFn } = useAuthStore.getState();
              if (user && user.id) {
                setUserFn({
                  id: user.id,
                  email: user.email,
                  firstName: user.firstName,
                  lastName: user.lastName,
                  phoneNumber: user.phoneNumber,
                  documentType: user.documentType,
                  documentNumber: user.documentNumber,
                  createdAt: user.createdAt,
                  balance: newData.balance,
                  balance_ves: newData.balance_ves,
                  profileImage: user.profileImage,
                  avatar_url: user.avatar_url,
                  username: user.username,
                });
              }
            }
          },
        )
        .subscribe();

      winnersChannel = supabase
        .channel(`winners_${userId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'winners',
            filter: `user_id=eq.${userId}`,
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          async (payload: any) => {
            const winnerData = payload.new as {
              animal_name: string;
              bet_amount: number;
              win_amount: number;
              multiplier: number;
              currency?: 'USD' | 'VES';
            };

            const winType =
              winnerData.multiplier >= 100
                ? '🐕 ¡DOGBLETTE!'
                : winnerData.multiplier <= 5
                  ? '📍 Aproximación'
                  : '🎯 ¡Acierto!';

            const currency = winnerData.currency ?? activeCurrency;
            const formattedAmount = formatCurrency(winnerData.win_amount, currency);

            showToast.success(
              `${winType} ${winnerData.animal_name}: +${formattedAmount} (${winnerData.multiplier}x)`,
            );

            const { user, setUser: setUserFn } = useAuthStore.getState();
            try {
              if (!user?.id) return;
              const { data } = await supabase
                .from('profiles')
                .select('balance, balance_ves')
                .eq('id', user.id)
                .single();

              if (
                data &&
                (data.balance !== user.balance || data.balance_ves !== user.balance_ves)
              ) {
                setUserFn({
                  id: user.id,
                  email: user.email,
                  firstName: user.firstName,
                  lastName: user.lastName,
                  phoneNumber: user.phoneNumber,
                  documentType: user.documentType,
                  documentNumber: user.documentNumber,
                  createdAt: user.createdAt,
                  balance: data.balance,
                  balance_ves: data.balance_ves,
                  profileImage: user.profileImage,
                  avatar_url: user.avatar_url,
                  username: user.username,
                });
              }
            } catch {
              // Silently fail
            }
          },
        )
        .subscribe();
    }, 500);

    return () => {
      clearTimeout(timer);
      if (channel) supabase.removeChannel(channel);
      if (winnersChannel) supabase.removeChannel(winnersChannel);
    };
  }, [userId, setUser, activeCurrency, rate]);

  return { refreshBalance };
}
