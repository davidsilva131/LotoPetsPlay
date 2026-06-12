import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PlaceMultipleBetsUseCase } from '../PlaceMultipleBetsUseCase';
import { createMockBetRepository } from '@/lib/test/mock-repositories';
import { makePlaceMultipleBetsRequest, makeMultipleBetItem } from '@/lib/test/factories';
import type { IBetRepository } from '@/domain/repositories/IBetRepository';

describe('PlaceMultipleBetsUseCase', () => {
  let betRepo: IBetRepository;
  let useCase: PlaceMultipleBetsUseCase;

  beforeEach(() => {
    betRepo = createMockBetRepository();
    useCase = new PlaceMultipleBetsUseCase(betRepo);
  });

  it('bets vacio → retorna error', async () => {
    const request = makePlaceMultipleBetsRequest({ bets: [] });

    const result = await useCase.execute(request);

    expect(result).toEqual({
      success: false,
      error: 'Debes seleccionar al menos un animal para apostar',
    });
    expect(betRepo.placeMultipleBets).not.toHaveBeenCalled();
  });

  it('bet sin animalNumber → retorna error', async () => {
    const request = makePlaceMultipleBetsRequest({
      bets: [makeMultipleBetItem({ animalNumber: '' })],
    });

    const result = await useCase.execute(request);

    expect(result).toEqual({
      success: false,
      error: 'Cada apuesta debe tener un animal seleccionado',
    });
  });

  it('bet sin animalName → retorna error', async () => {
    const request = makePlaceMultipleBetsRequest({
      bets: [makeMultipleBetItem({ animalName: '' })],
    });

    const result = await useCase.execute(request);

    expect(result).toEqual({
      success: false,
      error: 'Cada apuesta debe tener un animal seleccionado',
    });
  });

  it('bet con betAmount 0 → retorna error', async () => {
    const request = makePlaceMultipleBetsRequest({
      bets: [makeMultipleBetItem({ betAmount: 0 })],
    });

    const result = await useCase.execute(request);

    expect(result).toEqual({
      success: false,
      error: 'El monto de cada apuesta debe ser mayor a 0',
    });
  });

  it('request valido → delega al repo', async () => {
    const request = makePlaceMultipleBetsRequest({
      bets: [
        makeMultipleBetItem(),
        makeMultipleBetItem({ animalNumber: '02', animalName: 'Tigre' }),
      ],
    });
    const response = { success: true as const, betIds: ['bet-1', 'bet-2'] };
    vi.mocked(betRepo.placeMultipleBets).mockResolvedValue(response);

    const result = await useCase.execute(request);

    expect(result).toEqual(response);
    expect(betRepo.placeMultipleBets).toHaveBeenCalledWith(request);
  });

  it('error del repo → propaga el error', async () => {
    const request = makePlaceMultipleBetsRequest();
    vi.mocked(betRepo.placeMultipleBets).mockRejectedValue(new Error('Round cerrado'));

    await expect(useCase.execute(request)).rejects.toThrow('Round cerrado');
  });
});
