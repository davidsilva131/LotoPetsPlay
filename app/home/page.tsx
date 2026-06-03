'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store/auth-store';
import { useGameRound } from '@/lib/hooks/use-game-round';
import { usePlaceBet } from '@/lib/hooks/use-place-bet';
import { useBalanceRealtime } from '@/lib/hooks/use-balance-realtime';
import Image from 'next/image';
import { Navbar } from '@/components/home/navbar';
import { AnimalRoulette, JackpotDisplay, CountdownTimer } from '@/components/game';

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
  const { user, isLoading, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [isSpinning, setIsSpinning] = useState(false);
  const [showWinnerModal, setShowWinnerModal] = useState(false);

  const pendingWinnerRef = useRef<(() => void) | null>(null);

  useBalanceRealtime();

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

  useEffect(() => {
    const handleFocus = () => {
      refreshGameRound();
      refreshBets();
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refreshGameRound, refreshBets]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (shouldSpin && winningAnimal && !isSpinning) {
      setIsSpinning(true);
    }
  }, [shouldSpin, winningAnimal, isSpinning]);
  /* eslint-enable react-hooks/set-state-in-effect */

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

  const handlePlaceBet = useCallback(
    async (animalNumber: string, animalName: string, amount: number) => {
      const response = await placeBet(animalNumber, animalName, amount);
      if (!response.success) {
        throw new Error(response.error);
      }
    },
    [placeBet],
  );

  const handleWinnersHistoryReady = useCallback((addPendingWinner: () => void) => {
    pendingWinnerRef.current = addPendingWinner;
  }, []);

  useEffect(() => {
    if (isLoading) {
      const timeout = setTimeout(() => {
        useAuthStore.getState().setLoading(false);
      }, 5000);
      return () => clearTimeout(timeout);
    }
  }, [isLoading]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-gradient-subtle">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white text-lg">Verificando sesión...</p>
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

        <JackpotDisplay />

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
              roundStatus={currentRound?.status || 'pending'}
              roundId={currentRound?.id || null}
              gameSettings={gameSettings}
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
