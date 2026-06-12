import type {
  PlaceMultipleBetsInputDTO,
  PlaceMultipleBetsOutputDTO,
} from '@/application/dto/betting/bet-requests.dto';
import type { IBetRepository } from '@/src/domain/repositories/IBetRepository';

export class PlaceMultipleBetsUseCase {
  constructor(private readonly betRepository: IBetRepository) {}

  async execute(request: PlaceMultipleBetsInputDTO): Promise<PlaceMultipleBetsOutputDTO> {
    if (!request.bets || request.bets.length === 0) {
      return {
        success: false,
        error: 'Debes seleccionar al menos un animal para apostar',
      };
    }

    for (const bet of request.bets) {
      if (!bet.animalNumber || !bet.animalName) {
        return {
          success: false,
          error: 'Cada apuesta debe tener un animal seleccionado',
        };
      }
      if (bet.betAmount <= 0) {
        return {
          success: false,
          error: 'El monto de cada apuesta debe ser mayor a 0',
        };
      }
    }

    return this.betRepository.placeMultipleBets(request);
  }
}
