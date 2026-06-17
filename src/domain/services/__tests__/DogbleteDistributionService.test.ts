import { describe, it, expect } from 'vitest';
import { calculateDogbleteDistribution } from '../DogbleteDistributionService';

describe('DogbleteDistributionService', () => {
  it('distribuye proporcionalmente entre apuestas USD', () => {
    const result = calculateDogbleteDistribution(
      { poolUsd: 1000, poolVes: 0 },
      [
        { userId: 'user-a', betAmount: 5, currency: 'USD' },
        { userId: 'user-b', betAmount: 3, currency: 'USD' },
        { userId: 'user-c', betAmount: 2, currency: 'USD' },
      ],
      50,
    );

    expect(result).toHaveLength(3);
    expect(result[0]?.poolShareAmount).toBe(500); // 50% de 1000
    expect(result[0]?.poolShareCurrency).toBe('USD');
    expect(result[1]?.poolShareAmount).toBe(300); // 30% de 1000
    expect(result[2]?.poolShareAmount).toBe(200); // 20% de 1000
  });

  it('distribuye proporcionalmente entre apuestas VES', () => {
    const result = calculateDogbleteDistribution(
      { poolUsd: 1000, poolVes: 0 },
      [
        { userId: 'user-a', betAmount: 250, currency: 'VES' }, // 5 USD equivalent
        { userId: 'user-b', betAmount: 150, currency: 'VES' }, // 3 USD equivalent
      ],
      50,
    );

    expect(result).toHaveLength(2);
    expect(result[0]?.poolShareAmount).toBe(31250); // 62.5% de 1000 USD -> 625 USD -> 31250 VES
    expect(result[0]?.poolShareCurrency).toBe('VES');
    expect(result[1]?.poolShareAmount).toBe(18750); // 37.5% de 1000 USD -> 375 USD -> 18750 VES
    expect(result[1]?.poolShareCurrency).toBe('VES');
  });

  it('distribuye correctamente con monedas mixtas', () => {
    const result = calculateDogbleteDistribution(
      { poolUsd: 1000, poolVes: 0 },
      [
        { userId: 'user-a', betAmount: 5, currency: 'USD' },
        { userId: 'user-b', betAmount: 250, currency: 'VES' }, // 5 USD equivalent
      ],
      50,
    );

    expect(result).toHaveLength(2);
    expect(result[0]?.poolShareAmount).toBe(500); // 50% en USD
    expect(result[0]?.poolShareCurrency).toBe('USD');
    expect(result[1]?.poolShareAmount).toBe(25000); // 50% en VES: 500 USD * 50
    expect(result[1]?.poolShareCurrency).toBe('VES');
  });

  it('incluye pool_ves convertido al repartir', () => {
    const result = calculateDogbleteDistribution(
      { poolUsd: 500, poolVes: 25000 }, // total = 500 + 500 = 1000 USD
      [{ userId: 'user-a', betAmount: 10, currency: 'USD' }],
      50,
    );

    expect(result[0]?.poolShareAmount).toBe(1000);
  });

  it('lanza error si no hay apuestas', () => {
    expect(() => calculateDogbleteDistribution({ poolUsd: 1000, poolVes: 0 }, [], 50)).toThrow();
  });

  it('lanza error si rate es menor o igual a cero', () => {
    expect(() =>
      calculateDogbleteDistribution(
        { poolUsd: 1000, poolVes: 0 },
        [{ userId: 'user-a', betAmount: 10, currency: 'USD' }],
        0,
      ),
    ).toThrow();
  });

  it('lanza error si total de apuestas en USD es cero', () => {
    expect(() =>
      calculateDogbleteDistribution(
        { poolUsd: 1000, poolVes: 0 },
        [{ userId: 'user-a', betAmount: 0, currency: 'USD' }],
        50,
      ),
    ).toThrow();
  });
});
