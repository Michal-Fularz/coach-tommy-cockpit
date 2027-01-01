const MINUS = '−';

export function replaceMinusSign(text: string): string {
  return text.replace(/-/g, MINUS);
}

export function formatFixed(value: number, decimals = 1): string {
  const threshold = 0.5 * 10 ** -decimals;
  const normalized = Math.abs(value) < threshold ? 0 : value;
  return replaceMinusSign(normalized.toFixed(decimals));
}

export function formatSigned(value: number, decimals = 1): string {
  const threshold = 0.5 * 10 ** -decimals;
  if (Math.abs(value) < threshold) return (0).toFixed(decimals);
  const text = Math.abs(value).toFixed(decimals);
  return value > 0 ? `+${text}` : `${MINUS}${text}`;
}

export function formatNumber(value: number, maxDecimals = 1): string {
  const factor = 10 ** maxDecimals;
  const rounded = Math.round(value * factor) / factor;
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  let text = normalized.toFixed(maxDecimals);
  if (text.includes('.')) {
    text = text.replace(/0+$/, '').replace(/\.$/, '');
  }
  return replaceMinusSign(text);
}

export function formatWithUnit(value: number, unit: string, maxDecimals = 1): string {
  return `${formatNumber(value, maxDecimals)}${unit}`;
}

function normalizedSweepDeg(backsweepDeg: number): number {
  const rounded = Math.round(backsweepDeg * 10) / 10;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatSweep(backsweepDeg: number): string {
  const rounded = normalizedSweepDeg(backsweepDeg);
  if (rounded === 0) return '0° sweep';
  if (rounded > 0) return `${formatNumber(rounded)}° backsweep`;
  return `${formatNumber(Math.abs(rounded))}° forward sweep`;
}

export function formatSweepChip(backsweepDeg: number): string {
  const rounded = normalizedSweepDeg(backsweepDeg);
  if (rounded === 0) return '0° straight';
  if (rounded > 0) return `${formatNumber(rounded)}° back sweep`;
  return `${formatNumber(Math.abs(rounded))}° forward sweep`;
}

export function formatSweepShort(backsweepDeg: number): string {
  const rounded = normalizedSweepDeg(backsweepDeg);
  if (rounded === 0) return 'Straight (0°)';
  if (rounded > 0) return `${formatNumber(rounded)}° back`;
  return `${formatNumber(Math.abs(rounded))}° forward`;
}
