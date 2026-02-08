'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/store/auth-store'
import { useGameRound } from '@/lib/hooks/use-game-round'
import { usePlaceBet } from '@/lib/hooks/use-place-bet'
import { useBalanceRealtime } from '@/lib/hooks/use-balance-realtime'
import Image from 'next/image'
import { Navbar } from '@/components/home'
import { FooterLinks } from '@/components/home/footer-links'
import { AnimalRoulette, BettingBoard, JackpotDisplay, CountdownTimer, WinnerModal, WinnersHistory } from '@/components/game'
import type { WinnersHistoryRef } from '@/components/game/winners-history'
import type { Animal } from '@/lib/data/animals'

export default function HomePage() {
  const { user, isLoading, isAuthenticated } = useAuthStore()
  const router = useRouter()
  const [isSpinning, setIsSpinning] = useState(false)
  const [result, setResult] = useState<Animal | null>(null)
  const [showWinnerModal, setShowWinnerModal] = useState(false)
  
  // Ref para el componente de historial de ganadores
  const winnersHistoryRef = useRef<WinnersHistoryRef>(null)

  // Hook para suscribirse a cambios de balance en tiempo real
  useBalanceRealtime()

  // Hook para manejar las rondas del juego en tiempo real
  const {
    currentRound,
    previousRound,
    isLoading: isLoadingRound,
    timeRemaining,
    winningAnimal,
    shouldSpin,
    resetSpin,
    refresh: refreshGameRound
  } = useGameRound()

  // Hook para manejar apuestas
  const {
    placeBet,
    userBets,
    totalBetInRound,
    isLoading: isPlacingBet,
    gameSettings,
    refreshBets
  } = usePlaceBet(currentRound?.id || null)

  // Efecto para refrescar todos los datos cuando el usuario regresa a la página
  useEffect(() => {
    const handleFocus = () => {
      console.log('🔄 Usuario regresó a la página, refrescando todos los datos...')
      refreshGameRound()
      refreshBets()
    }

    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [refreshGameRound, refreshBets])

  // Efecto para iniciar el spin cuando llega un resultado
  useEffect(() => {
    if (shouldSpin && winningAnimal && !isSpinning) {
      console.log('🎰 Iniciando spin automático hacia:', winningAnimal.name)
      setIsSpinning(true)
    }
  }, [shouldSpin, winningAnimal, isSpinning])

  // Callback cuando la ruleta termina de girar
  const handleRouletteResult = useCallback((animal: Animal) => {
    console.log('🎯 Ruleta terminó en:', animal.name)
    setResult(animal)
    setIsSpinning(false)
    resetSpin()
    
    // Agregar el ganador al historial ahora que terminó el spin
    winnersHistoryRef.current?.addPendingWinner()
    
    // Mostrar modal con el resultado
    setShowWinnerModal(true)
    
    // Refrescar apuestas para ver resultados
    refreshBets()
  }, [resetSpin, refreshBets])

  // Cerrar modal
  const handleCloseWinnerModal = useCallback(() => {
    setShowWinnerModal(false)
  }, [])

  // Handler para realizar apuestas
  const handlePlaceBet = useCallback(async (animalNumber: string, animalName: string, amount: number) => {
    const response = await placeBet(animalNumber, animalName, amount)
    if (!response.success) {
      throw new Error(response.error)
    }
  }, [placeBet])

  useEffect(() => {
    
    // Si NO está autenticado, redirigir a landing
    if (!isLoading && !isAuthenticated) {
      router.replace('/')
    }
  }, [isLoading, isAuthenticated, router])

  // Mostrar loading mientras verifica sesión
  if (isLoading) {
    return (
      <div className="min-h-screen relative overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 -z-10">
          <Image 
            src="/backgrounds/Back-1.jpg" 
            alt="Background"
            fill
            className="object-cover"
            priority
            quality={100}
          />
        </div>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white text-lg">Verificando sesión...</p>
        </div>
      </div>
    )
  }

  // Si no está autenticado, no mostrar nada (se redirige)
  if (!isAuthenticated) {
    return null
  }

  return (
      <>
        <div className="min-h-screen relative overflow-hidden">
          {/* Fondo con imagen */}
          <div className="absolute inset-0 -z-10">
            <Image 
              src="/backgrounds/Back-1.jpg" 
              alt="Background"
              fill
              className="object-cover"
              priority
              quality={100}
            />
          </div>
          
          {/* Navbar */}
          <Navbar />

          {/* Jackpot Display Flotante */}
          <JackpotDisplay />

          {/* Advertencia +18 */}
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

          {/* Historial de Ganadores */}
          <div className="container mx-auto px-2 md:px-4 py-2">
            <div className="bg-[#1a1a2e] rounded-lg border border-[#2a2a4a] p-3">
              <WinnersHistory ref={winnersHistoryRef} limit={20} />
            </div>
          </div>

          {/* Sección de la Ruleta */}
          <div className="container mx-auto px-2 md:px-4 py-4 md:py-8">
            <div className="bg-linear-to-br from-purple-900/20 to-pink-900/20 backdrop-blur-sm rounded-2xl md:rounded-3xl border border-pink-500/30 p-4 md:p-8 shadow-2xl">
              
              {/* Countdown Timer */}
              <div className="mb-6">
                <CountdownTimer 
                  timeRemaining={timeRemaining}
                  status={currentRound?.status || 'pending'}
                  roundNumber={currentRound?.round_number}
                />
              </div>

              {/* Ruleta */}
              <AnimalRoulette 
                isSpinning={isSpinning}
                targetAnimal={winningAnimal}
                onResult={handleRouletteResult}
              />
            </div>

            {/* Tablero de Apuestas */}
            <div className="mt-8">
              <BettingBoard 
                userBalance={user?.balance ?? 0}
                roundStatus={currentRound?.status || 'pending'}
                gameSettings={gameSettings}
                userBets={userBets}
                totalBetInRound={totalBetInRound}
                isLoading={isPlacingBet}
                onPlaceBet={handlePlaceBet}
              />
            </div>
          </div>
        </div>

        {/* Modal del Ganador */}
        <WinnerModal 
          isOpen={showWinnerModal}
          onClose={handleCloseWinnerModal}
          winningAnimal={winningAnimal}
          roundNumber={currentRound?.round_number}
        />

        <FooterLinks />
      </>
  )
}
