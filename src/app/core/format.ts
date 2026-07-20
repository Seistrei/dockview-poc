const priceFmt = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const fxFmt = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
});

export function fmtPrice(value: number): string {
  return Math.abs(value) < 10 ? fxFmt.format(value) : priceFmt.format(value);
}

export function fmtSigned(value: number, digits = 2): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(digits)}`;
}

export function fmtPct(value: number): string {
  return `${fmtSigned(value)}%`;
}

export function fmtMoney(value: number): string {
  const sign = value < 0 ? '-' : value > 0 ? '+' : '';
  return `${sign}$${priceFmt.format(Math.abs(value))}`;
}

export function fmtTime(date: Date): string {
  return date.toLocaleTimeString('en-US', { hour12: false });
}
