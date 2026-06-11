export const USD_SYMBOL = '$';
export const VES_SYMBOL = 'Bs.';

export type Currency = 'USD' | 'VES';

function formatNumberEsVe(amount: number): string {
  return amount.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatUSD(amount: number): string {
  return `${USD_SYMBOL}${formatNumberEsVe(amount)}`;
}

export function formatVES(amount: number): string {
  return `${VES_SYMBOL} ${formatNumberEsVe(amount)}`;
}

export function formatCurrency(amount: number, currency: Currency): string {
  return currency === 'VES' ? formatVES(amount) : formatUSD(amount);
}

export function usdToVes(usdAmount: number, rate: number): number {
  return Math.round(usdAmount * rate * 100) / 100;
}

export function vesToUsd(vesAmount: number, rate: number): number {
  return Math.round((vesAmount / rate) * 100) / 100;
}

export function formatDual(
  amount: number,
  currency: Currency,
  rate: number,
): { primary: string; secondary: string } {
  if (currency === 'VES') {
    return {
      primary: formatVES(amount),
      secondary: formatUSD(usdToVes(amount, rate)),
    };
  }
  return {
    primary: formatUSD(amount),
    secondary: formatVES(usdToVes(amount, rate)),
  };
}

export function formatCompact(amount: number, currency: Currency): string {
  const symbol = currency === 'VES' ? VES_SYMBOL : USD_SYMBOL;
  return `${symbol} ${formatNumberEsVe(amount)}`;
}
