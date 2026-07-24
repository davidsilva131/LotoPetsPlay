'use client';

import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { isDogbleteRound } from '@/lib/utils/dogblete';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store/auth-store';
import { useExchangeRateStore } from '@/lib/store/exchange-rate-store';
import { useGameRound } from '@/lib/hooks/use-game-round';
import { usePlaceBet } from '@/lib/hooks/use-place-bet';
import { useBalanceRealtime } from '@/lib/hooks/use-balance-realtime';
import { usePageFocus } from '@/lib/hooks/use-page-focus';
import { useBfcache } from '@/lib/hooks/use-bfcache';
import Image from 'next/image';
import { Navbar } from '@/components/home/navbar';
import { AnimalRoulette } from '@/components/game/animal-roulette';
import { DogbleteFab } from '@/components/game/dogblete-fab';
import { CountdownTimer } from '@/components/game/countdown-timer';

const BettingBoard = dynamic(() =>
  import('@/components/game/betting-board').then((m) => ({ default: m.BettingBoard })),
);
const WinnersHistory = dynamic(() =>
  import('@/components/game/winners-history').then((m) => ({ default: m.WinnersHistory })),
);
const WinnerModal = dynamic(
  () => import('@/components/game/winner-modal').then((m) => ({ default: m.WinnerModal })),
  { ssr: false },
);
const FooterLinks = dynamic(
  () => import('@/components/home/footer-links').then((m) => ({ default: m.FooterLinks })),
  { ssr: false },
);

export default function HomePage() {
  const { user, isLoading, isAuthenticated, activeCurrency } = useAuthStore();
  const exchangeRate = useExchangeRateStore((s) => s.rate);
  const router = useRouter();
  const [isSpinning, setIsSpinning] = useState(false);
  const [showWinnerModal, setShowWinnerModal] = useState(false);

  const pendingWinnerRef = useRef<(() => void) | null>(null);

  useBalanceRealtime();

  useBfcache();

  const {
    currentRound,
    timeRemaining,
    winningAnimal,
    shouldSpin,
    resetSpin,
    refresh: refreshGameRound,
  } = useGameRound();

  const {
    placeBet,
    userBets,
    totalBetInRound,
    isLoading: isPlacingBet,
    gameSettings,
    refreshBets,
  } = usePlaceBet(currentRound?.id || null);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (shouldSpin && winningAnimal && !isSpinning) {
      setIsSpinning(true);
    }
  }, [shouldSpin, winningAnimal, isSpinning]);
  /* eslint-enable react-hooks/set-state-in-effect */

  usePageFocus(() => {
    refreshGameRound();
    refreshBets();
  });

  const handleRouletteResult = useCallback(() => {
    setIsSpinning(false);
    resetSpin();
    pendingWinnerRef.current?.();
    setShowWinnerModal(true);
    refreshBets();
  }, [resetSpin, refreshBets]);

  const handleCloseWinnerModal = useCallback(() => {
    setShowWinnerModal(false);
  }, []);

  const isDogbleteRoundValue = useMemo(() => {
    if (!gameSettings) return false;
    return isDogbleteRound(
      currentRound?.start_time,
      gameSettings.dogbleteDay,
      gameSettings.dogbleteHour,
    );
  }, [currentRound?.start_time, gameSettings]);

  const handlePlaceBet = useCallback(
    async (animalNumber: string, animalName: string, amount: number) => {
      await placeBet(animalNumber, animalName, amount, activeCurrency);
    },
    [placeBet, activeCurrency],
  );

  const handleWinnersHistoryReady = useCallback((addPendingWinner: () => void) => {
    pendingWinnerRef.current = addPendingWinner;
  }, []);

  const didRedirectRef = useRef(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !didRedirectRef.current) {
      didRedirectRef.current = true;
      router.replace('/');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen relative overflow-hidden bg-gradient-subtle">
        <nav className="w-full shadow-lg relative z-50 bg-white/5 backdrop-blur-md border-b border-white/10">
          <div className="container mx-auto px-4 lg:px-8">
            <div className="flex items-center justify-between h-20">
              <div className="shrink-0">
                <Image
                  src="/assets/LotoPetsPlay.svg"
                  alt="Loto Pets Play"
                  width={180}
                  height={54}
                  className="h-10 w-auto"
                  priority
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="h-9 w-20 bg-white/10 rounded animate-pulse" />
                <div className="h-9 w-9 rounded-full bg-white/10 animate-pulse" />
              </div>
            </div>
          </div>
        </nav>

        <div className="flex items-center justify-center py-2 md:py-3 px-2">
          <div className="flex items-center gap-2 md:gap-3 px-3 md:px-6 py-2 md:py-0">
            <div className="w-8 h-8 md:w-10 md:h-10 bg-white/10 rounded animate-pulse shrink-0" />
            <div className="h-3 md:h-4 w-48 md:w-64 bg-white/10 rounded animate-pulse" />
          </div>
        </div>

        <div className="container mx-auto px-2 md:px-4 py-2">
          <div className="bg-[#1a1a2e] rounded-lg border border-[#2a2a4a] p-3 h-20 md:h-24 flex items-center gap-2">
            <div className="h-3 w-24 bg-white/10 rounded animate-pulse" />
            <div className="flex gap-2 flex-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-10 w-16 bg-white/10 rounded animate-pulse"
                  style={{ animationDelay: `${i * 100}ms` }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="container mx-auto px-2 md:px-4 py-4 md:py-8">
          <div className="bg-linear-to-br from-purple-900/20 to-pink-900/20 backdrop-blur-sm rounded-2xl md:rounded-3xl border border-pink-500/30 p-4 md:p-8 shadow-2xl">
            <div className="mb-6 flex justify-center">
              <div className="h-10 md:h-12 w-48 md:w-64 bg-white/10 rounded animate-pulse" />
            </div>
            <div className="h-32 md:h-38 bg-white/5 rounded-lg animate-pulse" />
          </div>

          <div className="mt-8 bg-[#0a0a1a] rounded-xl md:rounded-2xl p-3 md:p-6 border border-gray-700 h-64 md:h-80 flex flex-col gap-3">
            <div className="h-6 w-32 bg-white/10 rounded animate-pulse" />
            <div className="grid grid-cols-5 xs:grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-16 gap-1 w-full flex-1">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
                <div
                  key={i}
                  className="aspect-square bg-white/5 rounded-sm border border-white/10 animate-pulse"
                  style={{ animationDelay: `${i * 50}ms` }}
                />
              ))}
            </div>
            <div className="h-12 w-full bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <>
      <div className="min-h-screen relative overflow-hidden bg-gradient-subtle">
        <Navbar />

        <DogbleteFab />

        <div className="flex items-center justify-center py-2 md:py-3 px-2">
          <div className="flex items-center gap-2 md:gap-3 px-3 md:px-6 py-2 md:py-0">
            <Image
              src="/assets/+18.svg"
              alt="Mayores de 18 años"
              width={40}
              height={40}
              className="w-8 h-8 md:w-10 md:h-10 shrink-0"
            />
            <p className="text-white text-xs md:text-sm font-semibold leading-tight">
              Al acceder a este sitio, confirmas tener más de 18 años.
            </p>
          </div>
        </div>

        <div className="container mx-auto px-2 md:px-4 py-2">
          <div className="bg-[#1a1a2e] rounded-lg border border-[#2a2a4a] p-3">
            <WinnersHistory onReady={handleWinnersHistoryReady} limit={20} />
          </div>
        </div>

        <div className="container mx-auto px-2 md:px-4 py-4 md:py-8">
          <div className="bg-linear-to-br from-purple-900/20 to-pink-900/20 backdrop-blur-sm rounded-2xl md:rounded-3xl border border-pink-500/30 p-4 md:p-8 shadow-2xl">
            <div className="mb-6">
              <CountdownTimer
                timeRemaining={timeRemaining}
                status={currentRound?.status || 'pending'}
                roundNumber={currentRound?.round_number}
              />
            </div>

            <AnimalRoulette
              isSpinning={isSpinning}
              targetAnimal={winningAnimal}
              onResult={handleRouletteResult}
            />
          </div>

          <div className="mt-8">
            <BettingBoard
              userBalance={user?.balance ?? 0}
              userBalanceVes={user?.balance_ves ?? 0}
              activeCurrency={activeCurrency}
              exchangeRate={exchangeRate}
              roundStatus={currentRound?.status || 'pending'}
              roundId={currentRound?.id || null}
              gameSettings={gameSettings}
              isDogbleteRound={isDogbleteRoundValue}
              userBets={userBets}
              totalBetInRound={totalBetInRound}
              isLoading={isPlacingBet}
              onPlaceBet={handlePlaceBet}
              onRefreshBets={refreshBets}
            />
          </div>
        </div>
      </div>

      {showWinnerModal && (
        <WinnerModal
          isOpen={showWinnerModal}
          onClose={handleCloseWinnerModal}
          winningAnimal={winningAnimal}
          roundNumber={currentRound?.round_number}
        />
      )}

      <FooterLinks />
    </>
  );
}
