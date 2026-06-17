'use client';

import { useState, useEffect, useRef, memo, useMemo, useCallback } from 'react';

import { ANIMALS } from '@/lib/data/animals';
import type { Bet } from '@/src/domain/entities/Bet';
import type { GameSettings } from '@/src/domain/entities/BetSettings';
import type { MultipleBetItemDTO } from '@/src/application/dto/betting/bet-requests.dto';
import { AnimalSearchCombobox } from './animal-search-combobox';
import { useMediaQuery } from '@/lib/hooks/use-media-query';
import { usePlaceMultipleBets } from '@/lib/hooks/use-place-multiple-bets';
import { showToast } from '@/lib/utils/toast';
import { formatCurrency, usdToVes, vesToUsd, type Currency } from '@/lib/utils/currency';
import { Switch } from '@/components/ui/switch';
import Image from 'next/image';

interface BettingBoardProps {
  userBalance: number;
  userBalanceVes: number;
  activeCurrency: Currency;
  exchangeRate: number | null;
  roundStatus: 'active' | 'finished' | 'pending' | string;
  roundId: string | null;
  gameSettings: GameSettings | null;
  isDogbleteRound?: boolean;
  userBets: Bet[];
  totalBetInRound: number;
  isLoading: boolean;
  onPlaceBet: (animalNumber: string, animalName: string, amount: number) => Promise<void>;
  onRefreshBets: () => void;
}

interface AnimalGridItemProps {
  animal: { number: string; name: string; image: string };
  isSelected: boolean;
  isMultipleSelected: boolean;
  hasBet: boolean;
  existingBetAmount?: number;
  disabled: boolean;
  onClick: (number: string, name: string) => void;
}

const AnimalGridItem = memo(function AnimalGridItem({
  animal,
  isSelected,
  isMultipleSelected,
  hasBet,
  existingBetAmount,
  disabled,
  onClick,
}: AnimalGridItemProps) {
  return (
    <button
      id={`animal-${animal.number}`}
      onClick={() => onClick(animal.number, animal.name)}
      disabled={disabled}
      className={`
        w-full aspect-square flex flex-col items-center justify-center
        border transition-all transform relative rounded-sm
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'active:scale-95 hover:scale-105 hover:z-10'}
        ${
          isMultipleSelected
            ? 'border-yellow-400 bg-yellow-500/30 scale-105 z-10 ring-2 ring-yellow-400'
            : isSelected
              ? 'border-yellow-400 bg-yellow-500/30 scale-105 z-10 ring-2 ring-yellow-400'
              : hasBet
                ? 'border-green-400 bg-green-500/20'
                : 'border-white/40 hover:border-yellow-300 bg-black/40'
        }
      `}
      title={`${animal.name} (${animal.number})${hasBet ? ` - Apostado: $${existingBetAmount}` : ''}`}
    >
      <div className="relative w-4/5 aspect-square">
        <Image
          src={animal.image}
          alt={animal.name}
          width={64}
          height={64}
          sizes="40px"
          className="absolute inset-0 w-full h-full object-contain"
          loading="lazy"
        />
      </div>
      {hasBet && (
        <div className="absolute top-0.5 right-0.5 w-3 h-3 bg-green-500 rounded-full flex items-center justify-center">
          <span className="text-[7px] text-white font-bold">✓</span>
        </div>
      )}
    </button>
  );
});

export function BettingBoard({
  userBalance,
  userBalanceVes,
  activeCurrency,
  exchangeRate,
  roundStatus,
  roundId,
  gameSettings,
  isDogbleteRound = false,
  userBets,
  totalBetInRound,
  isLoading,
  onPlaceBet,
  onRefreshBets,
}: BettingBoardProps) {
  const [betAmount, setBetAmount] = useState('');
  const [selectedAnimal, setSelectedAnimal] = useState<{ number: string; name: string } | null>(
    null,
  );
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMultipleMode, setIsMultipleMode] = useState(false);
  const [selectedAnimals, setSelectedAnimals] = useState<
    Map<string, { number: string; name: string }>
  >(new Map());
  const gridRef = useRef<HTMLDivElement>(null);
  const isMobile = useMediaQuery('(max-width: 768px)');

  const { placeMultipleBets, isLoading: isLoadingMultiple } = usePlaceMultipleBets();

  // Balance en la moneda activa (lo que el usuario ve)
  const displayBalance = activeCurrency === 'VES' ? userBalanceVes : userBalance;

  // El input siempre guarda el valor en la moneda activa
  const amount = parseFloat(betAmount) || 0;

  // Convertir a USD para validaciones y envío al backend
  const amountInUSD = amount;

  // Límites en la moneda activa para mostrar
  const minBetUSD = gameSettings?.minBetAmount ?? 1;
  const maxBetUSD = gameSettings?.maxBetAmount ?? 500;
  const maxTotalPerRound = gameSettings?.maxTotalBetPerRound ?? 1000;
  const totalBetInUSD =
    activeCurrency === 'VES' && exchangeRate
      ? vesToUsd(totalBetInRound, exchangeRate)
      : totalBetInRound;
  const remainingBudgetUSD = maxTotalPerRound - totalBetInUSD;

  const minBet =
    activeCurrency === 'VES' && exchangeRate ? usdToVes(minBetUSD, exchangeRate) : minBetUSD;
  const maxBet =
    activeCurrency === 'VES' && exchangeRate ? usdToVes(maxBetUSD, exchangeRate) : maxBetUSD;
  const remainingBudget =
    activeCurrency === 'VES' && exchangeRate
      ? usdToVes(remainingBudgetUSD, exchangeRate)
      : remainingBudgetUSD;

  const dogNumberString = String(gameSettings?.dogNumber ?? 27).padStart(2, '0');
  const isDogblette = selectedAnimal?.number === dogNumberString;
  const multiplier = isDogblette
    ? (gameSettings?.dogbletteMultiplier ?? 100)
    : (gameSettings?.winMultiplier ?? 50);
  const potentialWin = amount * multiplier;

  const bettingEnabled = roundStatus === 'active' || roundStatus === 'betting';
  const multipleBetAmount = amount;
  const totalMultipleBet = multipleBetAmount * selectedAnimals.size;
  const canSelectMore = useMemo(
    () => multipleBetAmount > 0 && totalMultipleBet + multipleBetAmount <= displayBalance,
    [multipleBetAmount, totalMultipleBet, displayBalance],
  );

  const existingBetsMap = useMemo(() => {
    const map = new Map<string, Bet>();
    for (const bet of userBets) {
      map.set(bet.animalNumber, bet);
    }
    return map;
  }, [userBets]);

  const handleAnimalClick = useCallback(
    (number: string, name: string) => {
      if (!bettingEnabled) return;

      if (isMultipleMode) {
        if (selectedAnimals.has(number)) {
          const newSelected = new Map(selectedAnimals);
          newSelected.delete(number);
          setSelectedAnimals(newSelected);
        } else {
          if (multipleBetAmount <= 0) return;
          if (!canSelectMore) {
            showToast.error('No tienes saldo suficiente para más apuestas');
            return;
          }
          const newSelected = new Map(selectedAnimals);
          newSelected.set(number, { number, name });
          setSelectedAnimals(newSelected);
        }
        setError(null);
      } else {
        if (selectedAnimal?.number === number) {
          setSelectedAnimal(null);
        } else {
          setSelectedAnimal({ number, name });
        }
        setError(null);
      }
    },
    [
      bettingEnabled,
      isMultipleMode,
      selectedAnimals,
      multipleBetAmount,
      canSelectMore,
      selectedAnimal,
    ],
  );

  const handleToggleMultiple = (animal: { number: string; name: string }) => {
    if (!bettingEnabled || !isMultipleMode) return;

    if (selectedAnimals.has(animal.number)) {
      const newSelected = new Map(selectedAnimals);
      newSelected.delete(animal.number);
      setSelectedAnimals(newSelected);
    } else {
      if (multipleBetAmount <= 0) return;
      if (!canSelectMore) {
        showToast.error('No tienes saldo suficiente para más apuestas');
        return;
      }
      const newSelected = new Map(selectedAnimals);
      newSelected.set(animal.number, { number: animal.number, name: animal.name });
      setSelectedAnimals(newSelected);
    }
    setError(null);
  };

  const handleRemoveMultiple = (animalNumber: string) => {
    const newSelected = new Map(selectedAnimals);
    newSelected.delete(animalNumber);
    setSelectedAnimals(newSelected);
  };

  const handleBetAmountChange = (value: string) => {
    const cleaned = value.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    const formatted = parts.length > 2 ? parts[0] + '.' + parts.slice(1).join('') : cleaned;

    const numValue = parseFloat(formatted) || 0;
    const maxAllowed = Math.min(displayBalance, maxBet, remainingBudget);

    if (numValue > maxAllowed) {
      setBetAmount(maxAllowed.toString());
    } else {
      setBetAmount(formatted);
    }
    setError(null);

    if (isMultipleMode && selectedAnimals.size > 0 && multipleBetAmount > 0) {
      if (numValue * selectedAnimals.size > displayBalance) {
        setSelectedAnimals(new Map());
        showToast.error('El monto cambió. Tus selecciones fueron removidas.');
      }
    }
  };

  const adjustBetAmount = (delta: number) => {
    const current = parseFloat(betAmount) || 0;
    const maxAllowed = Math.min(displayBalance, maxBet, remainingBudget);
    const newAmount = Math.max(0, Math.min(current + delta, maxAllowed));
    setBetAmount(newAmount.toString());
    setError(null);
  };

  const validateBet = (): string | null => {
    if (isMultipleMode) {
      if (selectedAnimals.size === 0) {
        return 'Selecciona al menos un animal para apostar';
      }
      if (multipleBetAmount < minBet) {
        return `El monto mínimo es ${formatCurrency(minBet, activeCurrency)}`;
      }
      if (multipleBetAmount > maxBet) {
        return `El monto máximo por apuesta es ${formatCurrency(maxBet, activeCurrency)}`;
      }
      if (totalMultipleBet > displayBalance) {
        return `Saldo insuficiente. Tu saldo es ${formatCurrency(displayBalance, activeCurrency)}`;
      }
      if (totalMultipleBet > remainingBudget) {
        return `Excedes el límite por ronda. Te quedan ${formatCurrency(remainingBudget, activeCurrency)} disponibles`;
      }
    } else {
      if (!selectedAnimal) {
        return 'Selecciona un animal para apostar';
      }
      if (amount < minBet) {
        return `El monto mínimo es ${formatCurrency(minBet, activeCurrency)}`;
      }
      if (amount > maxBet) {
        return `El monto máximo por apuesta es ${formatCurrency(maxBet, activeCurrency)}`;
      }
      if (amount > displayBalance) {
        return `Saldo insuficiente. Tu saldo es ${formatCurrency(displayBalance, activeCurrency)}`;
      }
      if (amount > remainingBudget) {
        return `Excedes el límite por ronda. Te quedan ${formatCurrency(remainingBudget, activeCurrency)} disponibles`;
      }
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

    try {
      if (isMultipleMode) {
        const bets: MultipleBetItemDTO[] = Array.from(selectedAnimals.values()).map((animal) => ({
          animalNumber: animal.number,
          animalName: animal.name,
          betAmount: amountInUSD,
        }));

        const result = await placeMultipleBets(bets, roundId || '', activeCurrency);
        if (result.success) {
          setBetAmount('');
          setSelectedAnimals(new Map());
          setAcceptTerms(false);
          setIsMultipleMode(false);
          onRefreshBets();
        }
      } else {
        if (!selectedAnimal) return;
        await onPlaceBet(selectedAnimal.number, selectedAnimal.name, amountInUSD);
        setBetAmount('');
        setSelectedAnimal(null);
        setAcceptTerms(false);
      }
    } catch {
      setError('Error al procesar la apuesta');
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setSelectedAnimal(null);
    setBetAmount('');
    setAcceptTerms(false);
    setError(null);
    setIsMultipleMode(false);
    setSelectedAnimals(new Map());
  }, [roundStatus]);
  /* eslint-enable react-hooks/set-state-in-effect */

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (
      isMultipleMode &&
      multipleBetAmount > 0 &&
      selectedAnimals.size > 0 &&
      totalMultipleBet > userBalance
    ) {
      setSelectedAnimals(new Map());
      showToast.error('El monto cambió. Tus selecciones fueron removidas.');
    }
  }, [userBalance, isMultipleMode, multipleBetAmount, selectedAnimals.size, totalMultipleBet]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!selectedAnimal || !isMobile || isMultipleMode) return;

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
  }, [selectedAnimal, isMobile, isMultipleMode]);

  const isGridButtonDisabled = (animalNumber: string) => {
    if (!bettingEnabled) return true;
    if (isMultipleMode) {
      if (multipleBetAmount <= 0) return true;
      if (selectedAnimals.has(animalNumber)) return false;
      return !canSelectMore;
    }
    return false;
  };

  return (
    <div className="bg-[#0a0a1a] rounded-xl md:rounded-2xl p-3 md:p-6 border border-gray-700">
      {isDogbleteRound && (
        <div className="mb-4 p-3 bg-yellow-900/30 border border-yellow-500/50 rounded-lg text-center">
          <span className="text-yellow-400 font-semibold">
            🐕 ¡RONDA DOGBLETE! — El premio acumulado se juega esta ronda
          </span>
        </div>
      )}

      {!bettingEnabled && (
        <div className="mb-4 p-3 bg-red-900/30 border border-red-500/50 rounded-lg text-center">
          <span className="text-red-400 font-semibold">
            🔒 Las apuestas están cerradas para esta ronda
          </span>
        </div>
      )}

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
                      sizes="16px"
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

      <div className="mb-4">
        <AnimalSearchCombobox
          disabled={!bettingEnabled}
          selectedAnimal={selectedAnimal}
          selectedAnimals={selectedAnimals}
          isMultipleMode={isMultipleMode}
          dogNumber={gameSettings?.dogNumber}
          existingBets={userBets}
          onSelect={({ number, name }) => {
            setSelectedAnimal({ number, name });
            setError(null);
          }}
          onToggleMultiple={handleToggleMultiple}
          onRemoveMultiple={handleRemoveMultiple}
        />
      </div>

      <div className="w-full mb-4 md:mb-6">
        <div
          ref={gridRef}
          className="grid grid-cols-5 xs:grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-16 gap-1 w-full"
        >
          {ANIMALS.map((animal) => {
            const isSelected = selectedAnimal?.number === animal.number;
            const isMultipleSelected = selectedAnimals.has(animal.number);
            const existingBet = existingBetsMap.get(animal.number);
            const hasBet = !!existingBet;
            const disabled = isGridButtonDisabled(animal.number);

            return (
              <AnimalGridItem
                key={animal.number}
                animal={animal}
                isSelected={isSelected}
                isMultipleSelected={isMultipleSelected}
                hasBet={hasBet}
                existingBetAmount={existingBet?.betAmount}
                disabled={disabled}
                onClick={handleAnimalClick}
              />
            );
          })}
        </div>
      </div>

      {isMultipleMode && selectedAnimals.size > 0 && (
        <div className="mb-4 p-3 bg-yellow-900/30 border border-yellow-500/50 rounded-lg text-center">
          <span className="text-yellow-400 font-semibold">
            Apostando a {selectedAnimals.size} animal(es): ${totalMultipleBet.toFixed(2)} total
          </span>
        </div>
      )}

      {selectedAnimal && !isMultipleMode && (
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
                  sizes="20px"
                  className="object-contain inline-block mr-1"
                />
              ) : null;
            })()}{' '}
            Apostando al: {selectedAnimal.name} ({selectedAnimal.number})
            {isDogblette && <span className="ml-2 text-pink-400">🐕 ¡Dogblette 100x!</span>}
          </span>
        </div>
      )}

      <div className="flex flex-col md:flex-row items-center justify-center gap-2 md:gap-3">
        <div className="flex flex-col items-center bg-black/60 rounded-lg px-4 md:px-6 py-2 md:py-3 border border-gray-600 w-full md:w-auto">
          <span className="text-gray-400 text-xs md:text-sm">{activeCurrency}</span>
          <span className="text-orange-400 text-lg md:text-2xl font-bold">
            {formatCurrency(displayBalance, activeCurrency)}
          </span>
          <span className="text-orange-400 text-[10px] md:text-xs font-semibold">SALDO</span>
        </div>

        <div className="flex items-center gap-2 md:gap-4 bg-blue-900 rounded-lg px-3 md:px-6 py-2 md:py-3 flex-1 w-full md:max-w-sm lg:max-w-md">
          <button
            onClick={() => adjustBetAmount(-1)}
            disabled={!bettingEnabled || amount <= 0}
            className="w-8 h-8 md:w-10 md:h-10 bg-blue-700 hover:bg-blue-600 disabled:bg-blue-900 disabled:cursor-not-allowed rounded text-white text-xl md:text-2xl font-bold flex items-center justify-center"
          >
            −
          </button>

          <div className="flex-1 text-center">
            <span className="text-gray-300 text-xs md:text-sm block">{activeCurrency}</span>
            <input
              type="text"
              value={betAmount ? betAmount : ''}
              onChange={(e) => {
                handleBetAmountChange(e.target.value);
              }}
              disabled={!bettingEnabled}
              className="bg-transparent text-white text-xl md:text-3xl font-bold text-center w-full outline-none disabled:cursor-not-allowed"
              placeholder={activeCurrency === 'VES' ? 'Bs. 0,00' : '$0.00'}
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

        <div className="flex flex-col items-center bg-black/60 rounded-lg px-4 md:px-6 py-2 md:py-3 border border-gray-600 w-full md:w-auto">
          <span className="text-gray-400 text-xs md:text-sm">{activeCurrency}</span>
          <span className="text-green-400 text-lg md:text-2xl font-bold">
            {formatCurrency(
              isMultipleMode ? potentialWin * selectedAnimals.size : potentialWin,
              activeCurrency,
            )}
          </span>
          <span className="text-green-400 text-[10px] md:text-xs font-semibold">
            {isMultipleMode
              ? `GANANCIA (${selectedAnimals.size}x ${multiplier}x)`
              : `GANANCIA (${multiplier}x)`}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3 mt-4">
        <label className="flex items-center gap-3 cursor-pointer bg-black/40 rounded-lg px-4 py-3 border border-gray-600 hover:border-yellow-500/50 transition-colors">
          <Switch
            checked={isMultipleMode}
            onCheckedChange={(checked) => {
              setIsMultipleMode(checked);
              if (checked) {
                setSelectedAnimal(null);
                setSelectedAnimals(new Map());
              } else {
                setSelectedAnimals(new Map());
              }
            }}
            disabled={!bettingEnabled}
            className="data-[state=checked]:bg-yellow-400 data-[state=unchecked]:bg-gray-600"
          />
          <div className="flex flex-col">
            <span className="text-white text-sm md:text-base font-semibold">Apuesta Múltiple</span>
            <span className="text-gray-400 text-xs hidden md:block">
              Seleccionar varios animales
            </span>
          </div>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-gray-400">
        <span>Mín: {formatCurrency(minBet, activeCurrency)}</span>
        <span>Máx: {formatCurrency(maxBet, activeCurrency)}</span>
        <span>Disponible en ronda: {formatCurrency(remainingBudget, activeCurrency)}</span>
      </div>

      {error && (
        <div className="mt-3 p-2 bg-red-900/30 border border-red-500/50 rounded text-center">
          <span className="text-red-400 text-sm">{error}</span>
        </div>
      )}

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

      <div className="mt-3 md:mt-4 flex justify-center">
        <button
          onClick={handlePlaceBet}
          disabled={
            !bettingEnabled ||
            !acceptTerms ||
            amount <= 0 ||
            (isMultipleMode ? selectedAnimals.size === 0 : !selectedAnimal) ||
            isLoading ||
            isLoadingMultiple
          }
          className="bg-yellow-500 hover:bg-yellow-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-black font-bold text-base md:text-xl px-8 md:px-16 py-2 md:py-3 rounded-lg transition-all transform hover:scale-105 disabled:scale-100 uppercase flex items-center gap-2"
        >
          {isLoading || isLoadingMultiple ? (
            <>
              <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
              Procesando...
            </>
          ) : isMultipleMode ? (
            `Apostar Múltiple (${selectedAnimals.size})`
          ) : (
            'Apostar'
          )}
        </button>
      </div>
    </div>
  );
}
