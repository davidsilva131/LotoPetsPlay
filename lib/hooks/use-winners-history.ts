'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/src/infrastructure/config/supabase';
import { ANIMALS, type Animal } from '@/lib/data/animals';

export interface WinnerRecord {
  id: string;
  round_number: number;
  winning_number: string;
  winning_animal: string;
  animal: Animal;
  created_at: string;
}

interface UseWinnersHistoryReturn {
  winners: WinnerRecord[];
  isLoading: boolean;
  error: string | null;
  addPendingWinner: () => void; // Función para agregar el ganador pendiente
  hasPendingWinner: boolean;
  refresh: () => void; // Nueva función para refrescar datos manualmente
}

export function useWinnersHistory(limit: number = 20): UseWinnersHistoryReturn {
  const [winners, setWinners] = useState<WinnerRecord[]>([]);
  const [pendingWinner, setPendingWinner] = useState<WinnerRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const winnersRef = useRef(winners);
  winnersRef.current = winners;

  // Función para obtener el animal por su número
  const getAnimalByNumber = useCallback((number: string): Animal | null => {
    return ANIMALS.find((animal) => animal.number === number) || null;
  }, []);

  // Función para transformar los datos de la ronda a WinnerRecord
  const transformToWinnerRecord = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (round: any): WinnerRecord | null => {
      if (!round.winning_number) return null;

      const animal = getAnimalByNumber(round.winning_number);
      if (!animal) return null;

      return {
        id: round.id,
        round_number: round.round_number,
        winning_number: round.winning_number,
        winning_animal: round.winning_animal || animal.name,
        animal,
        created_at: round.created_at,
      };
    },
    [getAnimalByNumber],
  );

  // Cargar historial inicial
  const fetchWinnersHistory = useCallback(async () => {
    try {
      setIsLoading(true);

      const { data, error: fetchError } = await supabase
        .from('game_rounds')
        .select('id, round_number, winning_number, winning_animal, created_at')
        .not('winning_number', 'is', null)
        .order('round_number', { ascending: false })
        .limit(limit);

      if (fetchError) throw fetchError;

      if (data) {
        const transformedWinners = data
          .map(transformToWinnerRecord)
          .filter((w: WinnerRecord | null): w is WinnerRecord => w !== null);

        setWinners(transformedWinners);
        console.log('📜 Historial de ganadores cargado:', transformedWinners.length);
      }
    } catch (err) {
      console.error('Error fetching winners history:', err);
      setError('Error al cargar el historial');
      setWinners([]); // Establecer array vacío en caso de error
    } finally {
      // Limpiar timeout de seguridad
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
      setIsLoading(false);
    }
  }, [limit, transformToWinnerRecord]);

  // Hook para refrescar cuando la ventana vuelve a estar visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        console.log('🔄 Página visible, refrescando historial...');
        fetchWinnersHistory();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [fetchWinnersHistory]);

  // Suscripción a Realtime
  useEffect(() => {
    // Timeout de seguridad: si después de 5 segundos sigue en loading, forzar a false
    loadingTimeoutRef.current = setTimeout(() => {
      console.warn('⚠️ [WINNERS-HISTORY] Timeout de seguridad - forzando setIsLoading(false)');
      setIsLoading(false);
      if (winnersRef.current.length === 0) {
        setWinners([]);
      }
    }, 5000);

    fetchWinnersHistory();

    // Suscribirse a cambios en game_rounds
    const channel = supabase
      .channel('winners_history_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'game_rounds',
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          console.log('🏆 Cambio detectado para historial:', payload.eventType);

          if (payload.eventType === 'UPDATE') {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const updatedRound = payload.new as any;

            // Si se agregó un winning_number, guardarlo como pendiente (no mostrar aún)
            if (updatedRound.winning_number) {
              const newWinner = transformToWinnerRecord(updatedRound);

              if (newWinner) {
                // Verificar si ya existe en el historial
                setWinners((prev) => {
                  const exists = prev.some((w) => w.id === newWinner.id);
                  if (exists) {
                    // Si ya existe, actualizar
                    return prev.map((w) => (w.id === newWinner.id ? newWinner : w));
                  }
                  // Si no existe, guardarlo como pendiente para agregarlo después del spin
                  console.log(
                    '🏆 Ganador pendiente (esperando fin del spin):',
                    newWinner.winning_animal,
                  );
                  setPendingWinner(newWinner);
                  return prev;
                });
              }
            }
          }

          if (payload.eventType === 'INSERT') {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const newRound = payload.new as any;

            // Si la nueva ronda ya tiene ganador (poco común pero posible)
            if (newRound.winning_number) {
              const newWinner = transformToWinnerRecord(newRound);

              if (newWinner) {
                // Guardarlo como pendiente
                setPendingWinner(newWinner);
              }
            }
          }
        },
      )
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .subscribe((status: any) => {
        console.log('📡 Suscripción historial:', status);
      });

    return () => {
      supabase.removeChannel(channel);
      // Limpiar timeout al desmontar
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }
    };
  }, [fetchWinnersHistory, transformToWinnerRecord, limit]);

  // Función para agregar el ganador pendiente al historial (llamar cuando termine el spin)
  const addPendingWinner = useCallback(() => {
    if (pendingWinner) {
      setWinners((prev) => {
        const exists = prev.some((w) => w.id === pendingWinner.id);
        if (exists) {
          return prev;
        }
        const updated = [pendingWinner, ...prev].slice(0, limit);
        console.log('🏆 Ganador agregado al historial:', pendingWinner.winning_animal);
        return updated;
      });
      setPendingWinner(null);
    }
  }, [pendingWinner, limit]);

  const refresh = useCallback(() => {
    console.log('🔄 Refrescando historial de ganadores...');
    fetchWinnersHistory();
  }, [fetchWinnersHistory]);

  return {
    winners,
    isLoading,
    error,
    addPendingWinner,
    hasPendingWinner: pendingWinner !== null,
    refresh,
  };
}
