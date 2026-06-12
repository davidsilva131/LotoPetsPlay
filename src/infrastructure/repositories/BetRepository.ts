import { getSupabaseAdmin } from '../config/supabase';
import type { IBetRepository } from '@/src/domain/repositories/IBetRepository';
import type { Bet } from '@/src/domain/entities/Bet';
import type { GameSettings } from '@/src/domain/entities/BetSettings';
import type {
  BetHistoryFiltersDTO,
  BetHistoryItemDTO,
} from '@/application/dto/betting/bet-history.dto';
import type { PaginatedResultDTO } from '@/application/dto/betting/pagination.dto';
import type {
  PlaceBetInputDTO,
  PlaceBetOutputDTO,
  PlaceMultipleBetsInputDTO,
  PlaceMultipleBetsOutputDTO,
} from '@/application/dto/betting/bet-requests.dto';

export class BetRepository implements IBetRepository {
  async placeBet(request: PlaceBetInputDTO): Promise<PlaceBetOutputDTO> {
    try {
      const { data, error } = await getSupabaseAdmin().rpc('place_bet', {
        p_user_id: request.userId,
        p_round_id: request.roundId,
        p_animal_number: request.animalNumber,
        p_animal_name: request.animalName,
        p_bet_amount: request.betAmount,
        p_currency: request.currency ?? 'USD',
      });

      if (error) {
        return {
          success: false,
          error: error.message || 'Error al procesar la apuesta',
        };
      }

      const result = data as {
        success: boolean;
        bet_id?: string;
        new_balance?: number;
        potential_win?: number;
        currency?: 'USD' | 'VES';
        message?: string;
        error?: string;
      };

      if (!result.success) {
        return {
          success: false,
          error: result.error || 'Error desconocido al procesar la apuesta',
        };
      }

      return {
        success: true,
        betId: result.bet_id,
        newBalance: result.new_balance,
        potentialWin: result.potential_win,
        currency: result.currency,
        message: result.message,
      };
    } catch {
      return {
        success: false,
        error: 'Error inesperado',
      };
    }
  }

  async getUserBetsForRound(userId: string, roundId: string): Promise<Bet[]> {
    try {
      const { data, error } = await getSupabaseAdmin().rpc('get_user_bets_for_round', {
        p_user_id: userId,
        p_round_id: roundId,
      });

      if (error) {
        return [];
      }

      if (!data || !Array.isArray(data)) {
        return [];
      }

      return data.map((bet: Record<string, unknown>) => ({
        id: bet.id as string,
        roundId: roundId,
        userId: userId,
        animalNumber: bet.animal_number as string,
        animalName: bet.animal_name as string,
        betAmount: bet.bet_amount as number,
        potentialWin: bet.potential_win as number,
        isWinner: bet.is_winner as boolean,
        payoutAmount: bet.payout_amount as number,
        createdAt: new Date(bet.created_at as string),
      }));
    } catch {
      return [];
    }
  }

  async getGameSettings(): Promise<GameSettings> {
    try {
      const { data, error } = await getSupabaseAdmin().from('game_settings').select('key, value');

      if (error) {
        return this.getDefaultSettings();
      }

      if (!data || data.length === 0) {
        return this.getDefaultSettings();
      }

      const settings: Record<string, number> = {};
      data.forEach((row: { key: string; value: number }) => {
        settings[row.key] = row.value;
      });

      return {
        minBetAmount: settings['min_bet_amount'] ?? 1,
        maxBetAmount: settings['max_bet_amount'] ?? 500,
        maxTotalBetPerRound: settings['max_total_bet_per_round'] ?? 1000,
        winMultiplier: settings['win_multiplier'] ?? 50,
        dogbletteMultiplier: settings['dogblette_multiplier'] ?? 100,
        approximationMultiplier: settings['approximation_multiplier'] ?? 5,
        dogNumber: settings['dog_number'] ?? 28,
      };
    } catch {
      return this.getDefaultSettings();
    }
  }

  async placeMultipleBets(request: PlaceMultipleBetsInputDTO): Promise<PlaceMultipleBetsOutputDTO> {
    try {
      const { data, error } = await getSupabaseAdmin().rpc('place_multiple_bets', {
        p_user_id: request.userId,
        p_round_id: request.roundId,
        p_bets: request.bets,
        p_currency: request.currency ?? 'USD',
      });

      if (error) {
        return {
          success: false,
          error: error.message || 'Error al procesar las apuestas múltiples',
        };
      }

      if (!data) {
        return {
          success: false,
          error: 'No se recibió respuesta del servidor',
        };
      }

      const result =
        typeof data === 'string'
          ? JSON.parse(data)
          : (data as {
              success: boolean;
              bet_ids?: string[];
              new_balance?: number;
              total_bet_amount?: number;
              currency?: 'USD' | 'VES';
              message?: string;
              error?: string;
            });

      if (!result.success) {
        return {
          success: false,
          error: result.error || 'Error desconocido al procesar las apuestas múltiples',
        };
      }

      return {
        success: true,
        betIds: result.bet_ids,
        newBalance: result.new_balance,
        totalBetAmount: result.total_bet_amount,
        currency: result.currency,
        message: result.message,
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error inesperado';
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  async getUserBetHistory(
    userId: string,
    filters: BetHistoryFiltersDTO,
  ): Promise<PaginatedResultDTO<BetHistoryItemDTO>> {
    const { page, limit, animal, isWinner, dateFrom, dateTo, minAmount, maxAmount } = filters;
    const offset = (page - 1) * limit;

    let query = getSupabaseAdmin()
      .from('bets')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (animal) {
      const parts = animal.split(' ');
      if (parts.length >= 2 && /^\d+$/.test(parts[0])) {
        const animalNumber = parts[0];
        query = query.eq('animal_number', animalNumber);
      } else {
        query = query.ilike('animal_name', `%${animal}%`);
      }
    }
    if (isWinner !== undefined) {
      query = query.eq('is_winner', isWinner);
    }
    if (dateFrom) {
      query = query.gte('created_at', dateFrom);
    }
    if (dateTo) {
      query = query.lte('created_at', dateTo);
    }
    if (minAmount !== undefined) {
      query = query.gte('bet_amount', minAmount);
    }
    if (maxAmount !== undefined) {
      query = query.lte('bet_amount', maxAmount);
    }

    const { data, error, count } = await query;

    if (error) {
      return {
        data: [],
        total: 0,
        page,
        limit,
        totalPages: 0,
      };
    }

    if (!data || data.length === 0) {
      return {
        data: [],
        total: count || 0,
        page,
        limit,
        totalPages: 0,
      };
    }

    const bets: BetHistoryItemDTO[] = data.map((bet) => {
      const betRecord = bet as unknown as Record<string, unknown>;
      return {
        id: betRecord.id as string,
        roundId: betRecord.round_id as string,
        roundNumber: 0,
        animalNumber: betRecord.animal_number as string,
        animalName: betRecord.animal_name as string,
        betAmount: betRecord.bet_amount as number,
        potentialWin: betRecord.potential_win as number,
        isWinner: betRecord.is_winner as boolean,
        payoutAmount: betRecord.payout_amount as number,
        winningAnimal: null,
        roundStatus: '',
        createdAt: betRecord.created_at as string,
      };
    });

    const total = count || 0;
    const totalPages = Math.ceil(total / limit);

    return {
      data: bets,
      total,
      page,
      limit,
      totalPages,
    };
  }

  private getDefaultSettings(): GameSettings {
    return {
      minBetAmount: 1,
      maxBetAmount: 500,
      maxTotalBetPerRound: 1000,
      winMultiplier: 50,
      dogbletteMultiplier: 100,
      approximationMultiplier: 5,
      dogNumber: 28,
    };
  }
}

export const betRepository = new BetRepository();
