type CurrencyCode = 'USD' | 'VES';

export class CurrencyPair {
  readonly usd: number;
  readonly ves: number;

  private constructor(usd: number, ves: number) {
    this.usd = usd;
    this.ves = ves;
  }

  static of(usd: number, ves: number): CurrencyPair {
    if (usd < 0 || ves < 0) {
      throw new Error('Los montos no pueden ser negativos');
    }

    return new CurrencyPair(Math.round(usd * 100) / 100, Math.round(ves * 100) / 100);
  }

  toUsd(exchangeRate: number): number {
    this.validateRate(exchangeRate);
    return Math.round((this.usd + this.ves / exchangeRate) * 100) / 100;
  }

  toVes(exchangeRate: number): number {
    this.validateRate(exchangeRate);
    return Math.round((this.usd * exchangeRate + this.ves) * 100) / 100;
  }

  shareToCurrency(shareUsd: number, targetCurrency: CurrencyCode, exchangeRate: number): number {
    this.validateRate(exchangeRate);

    if (targetCurrency === 'USD') {
      return Math.round(shareUsd * 100) / 100;
    }

    if (targetCurrency === 'VES') {
      return Math.round(shareUsd * exchangeRate * 100) / 100;
    }

    throw new Error(`Moneda inválida: ${targetCurrency}`);
  }

  private validateRate(exchangeRate: number): void {
    if (exchangeRate <= 0) {
      throw new Error('El rate de cambio debe ser mayor a 0');
    }
  }
}
