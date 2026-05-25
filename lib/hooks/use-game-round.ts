'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';
import { ANIMALS, type Animal } from '@/lib/data/animals';

export type GameStatus = 'pending' | 'active' | 'betting' | 'spinning' | 'finished' | 'completed';

export interface GameRound {
  id: string;
  round_number: number;
  start_time: string;
  end_time: string | null;
  winning_number: string | null;
  winning_animal: string | null;
  total_bets_amount: number | null;
  total_payouts: number | null;
  house_profit: number | null;
  status: GameStatus;
  created_at: string;
  updated_at: string | null;
}

interface UseGameRoundReturn {
  currentRound: GameRound | null;
  previousRound: GameRound | null;
  isLoading: boolean;
  error: string | null;
  timeRemaining: number; // segundos restantes hasta end_time
  winningAnimal: Animal | null;
  shouldSpin: boolean;
  resetSpin: () => void;
  refresh: () => void; // Nueva función para refrescar datos manualmente
}

export function useGameRound(): UseGameRoundReturn {
  const [currentRound, setCurrentRound] = useState<GameRound | null>(null);
  const [previousRound, setPreviousRound] = useState<GameRound | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [shouldSpin, setShouldSpin] = useState(false);
  const [winningAnimal, setWinningAnimal] = useState<Animal | null>(null);
  const [hasCalledFinish, setHasCalledFinish] = useState(false);

  // Función para obtener el animal por su número
  const getAnimalByNumber = useCallback((number: string): Animal | null => {
    return ANIMALS.find((animal) => animal.number === number) || null;
  }, []);

  // Función para buscar el ganador de una ronda específica
  const fetchPreviousRoundWinner = useCallback(
    async (roundNumber: number) => {
      try {
        console.log('🔍 Buscando ganador de ronda:', roundNumber);
        const { data, error: fetchError } = await supabase
          .from('game_rounds')
          .select('*')
          .eq('round_number', roundNumber)
          .single();

        if (fetchError) {
          console.error('Error buscando ronda anterior:', fetchError);
          return;
        }

        if (data && data.winning_number) {
          const prevRound = data as GameRound;
          setPreviousRound(prevRound);

          const animal = getAnimalByNumber(prevRound.winning_number!);
          if (animal) {
            console.log('🎡 Ganador encontrado, disparando spin:', animal.name);
            setWinningAnimal(animal);
            setShouldSpin(true);
          }
        }
      } catch (err) {
        console.error('Error en fetchPreviousRoundWinner:', err);
      }
    },
    [getAnimalByNumber],
  );

  // Obtener la ronda actual (la más reciente)
  const fetchCurrentRound = useCallback(async () => {
    try {
      const { data, error: fetchError } = await supabase
        .from('game_rounds')
        .select('*')
        .order('round_number', { ascending: false })
        .limit(2);

      if (fetchError) throw fetchError;

      if (data && data.length > 0) {
        const latestRound = data[0] as GameRound;
        setCurrentRound(latestRound);

        console.log('🎰 Ronda actual cargada:', {
          round_number: latestRound.round_number,
          status: latestRound.status,
          winning_number: latestRound.winning_number,
          winning_animal: latestRound.winning_animal,
          start_time: latestRound.start_time,
          end_time: latestRound.end_time,
        });

        // Si hay una ronda anterior con ganador, guardarla
        if (data.length > 1) {
          const prevRound = data[1] as GameRound;
          setPreviousRound(prevRound);

          console.log('📜 Ronda anterior:', {
            round_number: prevRound.round_number,
            winning_number: prevRound.winning_number,
            winning_animal: prevRound.winning_animal,
          });
        }

        // Si la ronda actual tiene ganador, establecer el animal
        if (latestRound.winning_number) {
          const animal = getAnimalByNumber(latestRound.winning_number);
          setWinningAnimal(animal);
        }
      }
    } catch (err) {
      console.error('Error fetching current round:', err);
      setError('Error al cargar la ronda actual');
    } finally {
      setIsLoading(false);
    }
  }, [getAnimalByNumber]);

  // Hook para refrescar cuando la ventana vuelve a estar visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        console.log('🔄 Página visible, refrescando datos...');
        fetchCurrentRound();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [fetchCurrentRound]);

  // Suscripción a Realtime
  useEffect(() => {
    fetchCurrentRound();

    // Suscribirse a cambios en game_rounds
    const channel = supabase
      .channel('game_rounds_changes')
      .on(
        'postgres_changes',
        {
          event: '*', // INSERT, UPDATE, DELETE
          schema: 'public',
          table: 'game_rounds',
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          console.log('🔔 Cambio detectado en game_rounds:', payload);

          if (payload.eventType === 'INSERT') {
            // Nueva ronda creada - significa que la ronda anterior terminó
            const newRound = payload.new as GameRound;
            console.log('🆕 Nueva ronda creada:', newRound);

            setCurrentRound((prev) => {
              // La ronda actual (que está terminando) pasa a ser la anterior
              if (prev && prev.winning_number) {
                console.log(
                  '🎯 Ronda anterior tenía ganador:',
                  prev.winning_animal,
                  prev.winning_number,
                );
                setPreviousRound(prev);

                // Disparar el spin con el ganador de la ronda que acaba de terminar
                const animal = getAnimalByNumber(prev.winning_number);
                if (animal) {
                  console.log('🎡 Disparando spin para mostrar ganador:', animal.name);
                  setWinningAnimal(animal);
                  setShouldSpin(true);
                }
              } else {
                // Si no hay ganador previo, intentar obtener la ronda anterior del servidor
                console.log('⚠️ Ronda anterior sin ganador, buscando en servidor...');
                fetchPreviousRoundWinner(newRound.round_number - 1);
              }
              return newRound;
            });
          }

          if (payload.eventType === 'UPDATE') {
            const updatedRound = payload.new as GameRound;
            const oldRound = payload.old as Partial<GameRound>;

            console.log('📝 Ronda actualizada:', {
              old: oldRound,
              new: updatedRound,
            });

            setCurrentRound(updatedRound);

            // Si cambió a 'finished' y tiene winning_number, disparar la animación
            // Soportamos tanto 'finished' (nuevo) como 'spinning'/'completed' (legacy)
            const statusChangedToFinished =
              (oldRound.status !== 'finished' && updatedRound.status === 'finished') ||
              (oldRound.status !== 'spinning' && updatedRound.status === 'spinning') ||
              (oldRound.status !== 'completed' && updatedRound.status === 'completed');

            const winningNumberAdded = !oldRound.winning_number && updatedRound.winning_number;

            if (statusChangedToFinished || winningNumberAdded) {
              console.log('🎡 ¡Ronda finalizada! Animal ganador:', updatedRound.winning_animal);

              if (updatedRound.winning_number) {
                const animal = getAnimalByNumber(updatedRound.winning_number);
                if (animal) {
                  console.log('🎰 Disparando spin hacia:', animal.name);
                  setWinningAnimal(animal);
                  setShouldSpin(true);
                }
              }
            }
          }
        },
      )
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .subscribe((status: any) => {
        console.log('📡 Estado de suscripción Realtime:', status);
      });

    return () => {
      console.log('🔌 Desuscribiendo de game_rounds...');
      supabase.removeChannel(channel);
    };
  }, [fetchCurrentRound, fetchPreviousRoundWinner, getAnimalByNumber]);

  // Timer para countdown
  useEffect(() => {
    const calculateTimeRemaining = () => {
      // Si hay end_time, usar ese
      if (currentRound?.end_time) {
        const endTime = new Date(currentRound.end_time).getTime();
        const now = Date.now();
        const remaining = Math.max(0, Math.floor((endTime - now) / 1000));

        return remaining;
      }

      // Si no hay end_time, calcular basándose en start_time + 5 minutos
      if (currentRound?.start_time) {
        const startTime = new Date(currentRound.start_time).getTime();
        const roundDuration = 5 * 60 * 1000; // 5 minutos en milisegundos
        const expectedEndTime = startTime + roundDuration;
        const now = Date.now();
        const remaining = Math.max(0, Math.floor((expectedEndTime - now) / 1000));

        return remaining;
      }

      // Si no hay ninguno, calcular próxima ronda (cada 5 minutos desde hora en punto)
      const now = new Date();
      const minutes = now.getMinutes();
      const nextRoundMinutes = Math.ceil((minutes + 1) / 5) * 5;
      const nextRound = new Date(now);
      nextRound.setMinutes(nextRoundMinutes, 0, 0);

      if (nextRound.getTime() <= now.getTime()) {
        nextRound.setMinutes(nextRound.getMinutes() + 5);
      }

      const remaining = Math.max(0, Math.floor((nextRound.getTime() - now.getTime()) / 1000));

      return remaining;
    };

    // Calcular inmediatamente
    const initialRemaining = calculateTimeRemaining();
    setTimeRemaining(initialRemaining);

    // Actualizar cada segundo
    const interval = setInterval(async () => {
      const remaining = calculateTimeRemaining();
      setTimeRemaining(remaining);

      // Si llegó a 0, llamar al backend para acelerar la finalización (una sola vez)
      if (
        remaining === 0 &&
        !hasCalledFinish &&
        (currentRound?.status === 'betting' || currentRound?.status === 'active')
      ) {
        console.log('⏰ Tiempo agotado, solicitando finalización al servidor...');
        setHasCalledFinish(true);

        try {
          const { error } = await supabase.rpc('check_and_finish_round');
          if (error) {
            console.error('Error al solicitar finalización:', error);
          } else {
            console.log('✅ Solicitud de finalización enviada');
          }
        } catch (err) {
          console.error('Error en check_and_finish_round:', err);
        }
      }

      // Reset flag cuando hay tiempo restante (nueva ronda)
      if (remaining > 0 && hasCalledFinish) {
        setHasCalledFinish(false);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [currentRound?.end_time, currentRound?.start_time, currentRound?.status, hasCalledFinish]);

  const resetSpin = useCallback(() => {
    setShouldSpin(false);
  }, []);

  const refresh = useCallback(() => {
    console.log('🔄 Refrescando datos de ronda...');
    fetchCurrentRound();
  }, [fetchCurrentRound]);

  return {
    currentRound,
    previousRound,
    isLoading,
    error,
    timeRemaining,
    winningAnimal,
    shouldSpin,
    resetSpin,
    refresh,
  };
}
