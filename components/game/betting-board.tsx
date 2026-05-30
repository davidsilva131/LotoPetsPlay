'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { ANIMALS } from '@/lib/data/animals';
import type { GameSettings, Bet } from '@/src/domain/entities/Bet';
import { AnimalSearchCombobox } from './animal-search-combobox';
import { useMediaQuery } from '@/lib/hooks/use-media-query';

interface BettingBoardProps {
  userBalance: number;
  roundStatus: 'active' | 'finished' | 'pending' | string;
  gameSettings: GameSettings | null;
  userBets: Bet[];
  totalBetInRound: number;
  isLoading: boolean;
  onPlaceBet: (animalNumber: string, animalName: string, amount: number) => Promise<void>;
}

export function BettingBoard({
  userBalance,
  roundStatus,
  gameSettings,
  userBets,
  totalBetInRound,
  isLoading,
  onPlaceBet,
}: BettingBoardProps) {
  const [betAmount, setBetAmount] = useState('');
  const [selectedAnimal, setSelectedAnimal] = useState<{ number: string; name: string } | null>(
    null,
  );
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const isMobile = useMediaQuery('(max-width: 768px)');

  const amount = parseFloat(betAmount) || 0;
  const minBet = gameSettings?.minBetAmount ?? 1;
  const maxBet = gameSettings?.maxBetAmount ?? 500;
  const maxTotalPerRound = gameSettings?.maxTotalBetPerRound ?? 1000;
  const remainingBudget = maxTotalPerRound - totalBetInRound;

  // Calcular multiplicador y ganancia potencial
  const isDogblette = selectedAnimal?.number === '27';
  const multiplier = isDogblette
    ? (gameSettings?.dogbletteMultiplier ?? 100)
    : (gameSettings?.winMultiplier ?? 50);
  const potentialWin = amount * multiplier;

  // Verificar si el animal ya tiene una apuesta en esta ronda
  const getExistingBet = (animalNumber: string) => {
    return userBets.find((bet) => bet.animalNumber === animalNumber);
  };

  // Determinar si las apuestas están habilitadas
  // Soporta tanto 'active' (DB) como 'betting' (legacy)
  const bettingEnabled = roundStatus === 'active' || roundStatus === 'betting';

  const handleAnimalClick = (number: string, name: string) => {
    if (!bettingEnabled) return;

    // Toggle selection - si es el mismo animal, deseleccionar
    if (selectedAnimal?.number === number) {
      setSelectedAnimal(null);
    } else {
      setSelectedAnimal({ number, name });
    }
    setError(null);
  };

  const handleBetAmountChange = (value: string) => {
    // Solo permitir números y un punto decimal
    const cleaned = value.replace(/[^0-9.]/g, '');
    // Evitar múltiples puntos decimales
    const parts = cleaned.split('.');
    const formatted = parts.length > 2 ? parts[0] + '.' + parts.slice(1).join('') : cleaned;

    // Limitar al máximo permitido (el menor entre: balance, maxBet y remainingBudget)
    const numValue = parseFloat(formatted) || 0;
    const maxAllowed = Math.min(userBalance, maxBet, remainingBudget);

    if (numValue > maxAllowed) {
      setBetAmount(maxAllowed.toString());
    } else {
      setBetAmount(formatted);
    }
    setError(null);
  };

  const adjustBetAmount = (delta: number) => {
    const current = parseFloat(betAmount) || 0;
    // Limitar al máximo permitido (el menor entre: balance, maxBet y remainingBudget)
    const maxAllowed = Math.min(userBalance, maxBet, remainingBudget);
    const newAmount = Math.max(0, Math.min(current + delta, maxAllowed));
    setBetAmount(newAmount.toString());
    setError(null);
  };

  const validateBet = (): string | null => {
    if (!selectedAnimal) {
      return 'Selecciona un animal para apostar';
    }

    if (amount < minBet) {
      return `El monto mínimo es $${minBet} USD`;
    }

    if (amount > maxBet) {
      return `El monto máximo por apuesta es $${maxBet} USD`;
    }

    if (amount > userBalance) {
      return `Saldo insuficiente. Tu saldo es $${userBalance.toFixed(2)} USD`;
    }

    if (amount > remainingBudget) {
      return `Excedes el límite por ronda. Te quedan $${remainingBudget.toFixed(2)} USD disponibles`;
    }

    if (!acceptTerms) {
      return 'Debes aceptar los términos y condiciones';
    }

    return null;
  };

  const handlePlaceBet = async () => {
    const validationError = validateBet();
    if (validationError) {
      setError(validationError);
      return;
    }

    if (!selectedAnimal) return;

    try {
      await onPlaceBet(selectedAnimal.number, selectedAnimal.name, amount);
      // Limpiar después de apostar exitosamente
      setBetAmount('');
      setSelectedAnimal(null);
      setAcceptTerms(false);
    } catch {
      setError('Error al procesar la apuesta');
    }
  };

  // Limpiar selección cuando cambia la ronda
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setSelectedAnimal(null);
    setBetAmount('');
    setAcceptTerms(false);
    setError(null);
  }, [roundStatus]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Scroll to selected animal on mobile
  useEffect(() => {
    if (!selectedAnimal || !isMobile) return;

    const element = document.getElementById(`animal-${selectedAnimal.number}`);
    if (!element) return;

    const scrollParent = (node: HTMLElement): HTMLElement | null => {
      let parent = node.parentElement;
      while (parent) {
        const style = window.getComputedStyle(parent);
        if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
          return parent;
        }
        parent = parent.parentElement;
      }
      return null;
    };

    const isInViewport = (el: HTMLElement): boolean => {
      const rect = el.getBoundingClientRect();
      return (
        rect.top >= 0 &&
        rect.bottom <= (window.innerHeight || document.documentElement.clientHeight)
      );
    };

    const doScroll = () => {
      const container = scrollParent(element) || document.documentElement;
      const elementTop = element.offsetTop;
      const elementHeight = element.offsetHeight;
      const containerHeight = container.clientHeight;

      const targetScroll = elementTop - containerHeight / 2 + elementHeight / 2;
      container.scrollTo({ top: targetScroll, behavior: 'smooth' });
    };

    if (!isInViewport(element)) {
      setTimeout(doScroll, 100);
    }
  }, [selectedAnimal, isMobile]);

  return (
    <div className="bg-[#0a0a1a] rounded-xl md:rounded-2xl p-3 md:p-6 border border-gray-700">
      {/* Estado de apuestas */}
      {!bettingEnabled && (
        <div className="mb-4 p-3 bg-red-900/30 border border-red-500/50 rounded-lg text-center">
          <span className="text-red-400 font-semibold">
            🔒 Las apuestas están cerradas para esta ronda
          </span>
        </div>
      )}

      {/* Apuestas realizadas en esta ronda */}
      {userBets.length > 0 && (
        <div className="mb-4 p-3 bg-blue-900/30 border border-blue-500/50 rounded-lg">
          <h4 className="text-blue-400 font-semibold text-sm mb-2">
            Tus apuestas en esta ronda (${totalBetInRound.toFixed(2)} total):
          </h4>
          <div className="flex flex-wrap gap-2">
            {userBets.map((bet) => (
              <div
                key={bet.id}
                className="bg-blue-900/50 px-2 py-1 rounded text-xs text-white flex items-center gap-1"
              >
                {(() => {
                  const a = ANIMALS.find((a) => a.number === bet.animalNumber);
                  return a ? (
                    <Image
                      src={a.image}
                      alt={a.name}
                      width={16}
                      height={16}
                      className="object-contain"
                    />
                  ) : null;
                })()}
                <span>{bet.animalName}</span>
                <span className="text-blue-300">${bet.betAmount.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Buscador de animales */}
      <div className="mb-4">
        <AnimalSearchCombobox
          disabled={!bettingEnabled}
          selectedAnimal={selectedAnimal}
          existingBets={userBets}
          onSelect={({ number, name }) => {
            setSelectedAnimal({ number, name });
            setError(null);
          }}
        />
      </div>

      {/* Tablero de números */}
      <div className="w-full mb-4 md:mb-6">
        <div
          ref={gridRef}
          className="grid grid-cols-5 xs:grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-16 gap-1 w-full"
        >
          {ANIMALS.map((animal) => {
            const isSelected = selectedAnimal?.number === animal.number;
            const existingBet = getExistingBet(animal.number);
            const hasBet = !!existingBet;

            return (
              <button
                id={`animal-${animal.number}`}
                key={animal.number}
                onClick={() => handleAnimalClick(animal.number, animal.name)}
                disabled={!bettingEnabled}
                className={`
                  w-full aspect-square flex flex-col items-center justify-center
                  border transition-all transform relative rounded-sm
                  ${
                    !bettingEnabled
                      ? 'opacity-50 cursor-not-allowed'
                      : 'active:scale-95 hover:scale-105 hover:z-10'
                  }
                  ${
                    isSelected
                      ? 'border-yellow-400 bg-yellow-500/30 scale-105 z-10 ring-2 ring-yellow-400'
                      : hasBet
                        ? 'border-green-400 bg-green-500/20'
                        : 'border-white/40 hover:border-yellow-300 bg-black/40'
                  }
                `}
                title={`${animal.name} (${animal.number})${hasBet ? ` - Apostado: $${existingBet.betAmount}` : ''}`}
              >
                {/* Imagen */}
                <div className="relative w-4/5 aspect-square">
                  <Image
                    src={animal.image}
                    alt={animal.name}
                    fill
                    className="object-contain"
                    sizes="(max-width: 640px) 20vw, (max-width: 768px) 12vw, (max-width: 1024px) 10vw, 6vw"
                  />
                </div>
                {/* Indicador de apuesta existente */}
                {hasBet && (
                  <div className="absolute top-0.5 right-0.5 w-3 h-3 bg-green-500 rounded-full flex items-center justify-center">
                    <span className="text-[7px] text-white font-bold">✓</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Animal seleccionado */}
      {selectedAnimal && (
        <div className="mb-4 p-3 bg-yellow-900/30 border border-yellow-500/50 rounded-lg text-center">
          <span className="text-yellow-400 font-semibold">
            {(() => {
              const a = ANIMALS.find((a) => a.number === selectedAnimal.number);
              return a ? (
                <Image
                  src={a.image}
                  alt={a.name}
                  width={20}
                  height={20}
                  className="object-contain inline-block mr-1"
                />
              ) : null;
            })()}{' '}
            Apostando al: {selectedAnimal.name} ({selectedAnimal.number})
            {isDogblette && <span className="ml-2 text-pink-400">🐕 ¡Dogblette 100x!</span>}
          </span>
        </div>
      )}

      {/* Sección de apuesta */}
      <div className="flex flex-col md:flex-row items-center justify-center gap-2 md:gap-3">
        {/* Saldo */}
        <div className="flex flex-col items-center bg-black/60 rounded-lg px-4 md:px-6 py-2 md:py-3 border border-gray-600 w-full md:w-auto">
          <span className="text-gray-400 text-xs md:text-sm">USD</span>
          <span className="text-orange-400 text-lg md:text-2xl font-bold">
            $
            {userBalance.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
          <span className="text-orange-400 text-[10px] md:text-xs font-semibold">SALDO</span>
        </div>

        {/* Apuesta Total */}
        <div className="flex items-center gap-2 md:gap-4 bg-blue-900 rounded-lg px-3 md:px-6 py-2 md:py-3 flex-1 w-full md:max-w-sm lg:max-w-md">
          <button
            onClick={() => adjustBetAmount(-1)}
            disabled={!bettingEnabled || amount <= 0}
            className="w-8 h-8 md:w-10 md:h-10 bg-blue-700 hover:bg-blue-600 disabled:bg-blue-900 disabled:cursor-not-allowed rounded text-white text-xl md:text-2xl font-bold flex items-center justify-center"
          >
            −
          </button>

          <div className="flex-1 text-center">
            <span className="text-gray-300 text-xs md:text-sm block">USD</span>
            <input
              type="text"
              value={betAmount ? `$${betAmount}` : ''}
              onChange={(e) => {
                const value = e.target.value.replace(/^\$/, '');
                handleBetAmountChange(value);
              }}
              disabled={!bettingEnabled}
              className="bg-transparent text-white text-xl md:text-3xl font-bold text-center w-full outline-none disabled:cursor-not-allowed"
              placeholder="$0.00"
            />
            <span className="text-white text-[10px] md:text-xs font-semibold block">APUESTA</span>
          </div>

          <button
            onClick={() => adjustBetAmount(1)}
            disabled={!bettingEnabled}
            className="w-8 h-8 md:w-10 md:h-10 bg-blue-700 hover:bg-blue-600 disabled:bg-blue-900 disabled:cursor-not-allowed rounded text-white text-xl md:text-2xl font-bold flex items-center justify-center"
          >
            +
          </button>
        </div>

        {/* Ganancia Potencial */}
        <div className="flex flex-col items-center bg-black/60 rounded-lg px-4 md:px-6 py-2 md:py-3 border border-gray-600 w-full md:w-auto">
          <span className="text-gray-400 text-xs md:text-sm">USD</span>
          <span className="text-green-400 text-lg md:text-2xl font-bold">
            $
            {potentialWin.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
          <span className="text-green-400 text-[10px] md:text-xs font-semibold">
            GANANCIA ({multiplier}x)
          </span>
        </div>
      </div>

      {/* Límites informativos */}
      <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-gray-400">
        <span>Mín: ${minBet}</span>
        <span>Máx: ${maxBet}</span>
        <span>Disponible en ronda: ${remainingBudget.toFixed(2)}</span>
      </div>

      {/* Mensaje de error */}
      {error && (
        <div className="mt-3 p-2 bg-red-900/30 border border-red-500/50 rounded text-center">
          <span className="text-red-400 text-sm">{error}</span>
        </div>
      )}

      {/* Términos y condiciones */}
      <div className="mt-3 md:mt-4 flex items-center justify-center gap-2">
        <input
          type="checkbox"
          id="terms"
          checked={acceptTerms}
          onChange={(e) => setAcceptTerms(e.target.checked)}
          disabled={!bettingEnabled}
          className="w-3 h-3 md:w-4 md:h-4 accent-blue-600"
        />
        <label htmlFor="terms" className="text-white text-xs md:text-sm underline cursor-pointer">
          Acepto términos y condiciones
        </label>
      </div>

      {/* Botón de apostar */}
      <div className="mt-3 md:mt-4 flex justify-center">
        <button
          onClick={handlePlaceBet}
          disabled={!bettingEnabled || !acceptTerms || amount <= 0 || !selectedAnimal || isLoading}
          className="bg-yellow-500 hover:bg-yellow-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-black font-bold text-base md:text-xl px-8 md:px-16 py-2 md:py-3 rounded-lg transition-all transform hover:scale-105 disabled:scale-100 uppercase flex items-center gap-2"
        >
          {isLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
              Procesando...
            </>
          ) : (
            'Apostar'
          )}
        </button>
      </div>
    </div>
  );
}
