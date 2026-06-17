import { CurrencyPair } from '../value-objects/CurrencyPair';

interface PoolAmount {
  poolUsd: number;
  poolVes: number;
}

interface DogbleteBet {
  userId: string;
  betAmount: number;
  currency: 'USD' | 'VES';
}

interface PoolShare {
  userId: string;
  poolShareAmount: number;
  poolShareCurrency: 'USD' | 'VES';
}

function betToUsdEquivalent(bet: DogbleteBet, exchangeRate: number): number {
  return bet.currency === 'USD' ? bet.betAmount : bet.betAmount / exchangeRate;
}

export function calculateDogbleteDistribution(
  pool: PoolAmount,
  bets: DogbleteBet[],
  exchangeRate: number,
): PoolShare[] {
  if (bets.length === 0) {
    throw new Error('No hay apuestas para distribuir la piscina');
  }

  const poolPair = CurrencyPair.of(pool.poolUsd, pool.poolVes);
  const totalPoolUsd = poolPair.toUsd(exchangeRate);

  const betsWithUsdEquivalent = bets.map((bet) => ({
    ...bet,
    usdEquivalent: betToUsdEquivalent(bet, exchangeRate),
  }));

  const totalBetsUsd = betsWithUsdEquivalent.reduce((sum, bet) => sum + bet.usdEquivalent, 0);

  if (totalBetsUsd <= 0) {
    throw new Error('El total de apuestas debe ser mayor a 0');
  }

  return betsWithUsdEquivalent.map((bet) => {
    const proportion = bet.usdEquivalent / totalBetsUsd;
    const poolShareUsd = proportion * totalPoolUsd;

    return {
      userId: bet.userId,
      poolShareAmount: poolPair.shareToCurrency(poolShareUsd, bet.currency, exchangeRate),
      poolShareCurrency: bet.currency,
    };
  });
}
