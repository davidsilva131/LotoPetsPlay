import type {
  PlaceBetInputDTO,
  PlaceBetOutputDTO,
} from '@/application/dto/betting/bet-requests.dto';
import type { IBetRepository } from '@/src/domain/repositories/IBetRepository';

export class PlaceBetUseCase {
  constructor(private readonly betRepository: IBetRepository) {}

  async execute(request: PlaceBetInputDTO): Promise<PlaceBetOutputDTO> {
    if (!request.animalNumber || request.animalNumber.trim() === '') {
      return {
        success: false,
        error: 'Animal requerido',
      };
    }

    if (!request.animalName || request.animalName.trim() === '') {
      return {
        success: false,
        error: 'Nombre del animal requerido',
      };
    }

    if (!request.betAmount || request.betAmount <= 0) {
      return {
        success: false,
        error: 'El monto de la apuesta debe ser mayor a 0',
      };
    }

    return this.betRepository.placeBet(request);
  }
}
