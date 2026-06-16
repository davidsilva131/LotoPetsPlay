'use client';

import { useEffect, useCallback } from 'react';
import type { IBalanceQueryPort } from '@/domain/repositories/IBalanceQueryPort';
import type { IBalanceSubscriptionPort } from '@/domain/repositories/IBalanceSubscriptionPort';
import { useAuthStore } from '@/lib/store/auth-store';
import { useExchangeRateStore } from '@/lib/store/exchange-rate-store';
import { showToast } from '@/lib/utils/toast';
import { formatCurrency } from '@/lib/utils/currency';
import {
  supabaseBalanceQueryPort as defaultBalanceQueryPort,
  supabaseBalanceSubscriptionPort as defaultBalanceSubscriptionPort,
} from '@/src/infrastructure/di/container';

export function useBalanceRealtime(
  balanceQueryPort: IBalanceQueryPort = defaultBalanceQueryPort,
  balanceSubscriptionPort: IBalanceSubscriptionPort = defaultBalanceSubscriptionPort,
) {
  const userId = useAuthStore((s) => s.user?.id);
  const setUser = useAuthStore((s) => s.setUser);
  const activeCurrency = useAuthStore((s) => s.activeCurrency);
  const rate = useExchangeRateStore((s) => s.rate);

  const refreshBalance = useCallback(async () => {
    if (!balanceQueryPort) return;
    const { user } = useAuthStore.getState();
    if (!user?.id) return;

    try {
      const data = await balanceQueryPort.getBalance(user.id);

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
  }, [balanceQueryPort]);

  useEffect(() => {
    if (!userId || !balanceSubscriptionPort) return;

    const unsubBalance = balanceSubscriptionPort.subscribeToBalanceChanges(userId, (newData) => {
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
    });

    const unsubWinners = balanceSubscriptionPort.subscribeToWinNotifications(
      userId,
      async (winnerData) => {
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

        if (balanceQueryPort) {
          const { user, setUser: setUserFn } = useAuthStore.getState();
          try {
            if (!user?.id) return;
            const data = await balanceQueryPort.getBalance(user.id);

            if (data && (data.balance !== user.balance || data.balance_ves !== user.balance_ves)) {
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
        }
      },
    );

    return () => {
      unsubBalance();
      unsubWinners();
    };
  }, [userId, setUser, activeCurrency, rate, balanceSubscriptionPort, balanceQueryPort]);

  return { refreshBalance };
}
