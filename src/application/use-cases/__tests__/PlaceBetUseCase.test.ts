import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PlaceBetUseCase } from '../PlaceBetUseCase';
import { createMockBetRepository } from '@/lib/test/mock-repositories';
import { makePlaceBetRequest, makePlaceBetResponse } from '@/lib/test/factories';
import type { IBetRepository } from '@/domain/repositories/IBetRepository';

describe('PlaceBetUseCase', () => {
  let betRepo: IBetRepository;
  let useCase: PlaceBetUseCase;

  beforeEach(() => {
    betRepo = createMockBetRepository();
    useCase = new PlaceBetUseCase(betRepo);
  });

  it('animalNumber vacio → retorna error', async () => {
    const request = makePlaceBetRequest({ animalNumber: '' });

    const result = await useCase.execute(request);

    expect(result).toEqual({ success: false, error: 'Animal requerido' });
    expect(betRepo.placeBet).not.toHaveBeenCalled();
  });

  it('animalName vacio → retorna error', async () => {
    const request = makePlaceBetRequest({ animalName: '' });

    const result = await useCase.execute(request);

    expect(result).toEqual({ success: false, error: 'Nombre del animal requerido' });
    expect(betRepo.placeBet).not.toHaveBeenCalled();
  });

  it('betAmount 0 → retorna error', async () => {
    const request = makePlaceBetRequest({ betAmount: 0 });

    const result = await useCase.execute(request);

    expect(result).toEqual({
      success: false,
      error: 'El monto de la apuesta debe ser mayor a 0',
    });
    expect(betRepo.placeBet).not.toHaveBeenCalled();
  });

  it('betAmount negativo → retorna error', async () => {
    const request = makePlaceBetRequest({ betAmount: -5 });

    const result = await useCase.execute(request);

    expect(result).toEqual({
      success: false,
      error: 'El monto de la apuesta debe ser mayor a 0',
    });
  });

  it('request valido → delega al repo y retorna respuesta', async () => {
    const request = makePlaceBetRequest();
    const response = makePlaceBetResponse();
    vi.mocked(betRepo.placeBet).mockResolvedValue(response);

    const result = await useCase.execute(request);

    expect(result).toEqual(response);
    expect(betRepo.placeBet).toHaveBeenCalledWith(request);
  });

  it('error del repo → propaga el error', async () => {
    const request = makePlaceBetRequest();
    vi.mocked(betRepo.placeBet).mockRejectedValue(new Error('Balance insuficiente'));

    await expect(useCase.execute(request)).rejects.toThrow('Balance insuficiente');
  });
});
