import { supabase } from '../config/supabase';
import type { IBetRepository } from '@/src/domain/repositories/IBetRepository';
import type {
  Bet,
  PlaceBetRequest,
  PlaceBetResponse,
  PlaceMultipleBetsRequest,
  PlaceMultipleBetsResponse,
  GameSettings,
} from '@/src/domain/entities/Bet';

export class BetRepository implements IBetRepository {
  async placeBet(request: PlaceBetRequest): Promise<PlaceBetResponse> {
    try {
      const { data, error } = await supabase.rpc('place_bet', {
        p_user_id: request.userId,
        p_round_id: request.roundId,
        p_animal_number: request.animalNumber,
        p_animal_name: request.animalName,
        p_bet_amount: request.betAmount,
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
      const { data, error } = await supabase.rpc('get_user_bets_for_round', {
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
      const { data, error } = await supabase.from('game_settings').select('key, value');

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

  async placeMultipleBets(request: PlaceMultipleBetsRequest): Promise<PlaceMultipleBetsResponse> {
    try {
      const { data, error } = await supabase.rpc('place_multiple_bets', {
        p_user_id: request.userId,
        p_round_id: request.roundId,
        p_bets: request.bets,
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
