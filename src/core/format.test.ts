import { describe, expect, it } from 'vitest';
import { formatSweep, formatSweepChip, formatSweepShort } from './format';

describe('sweep formatters', () => {
  it('formats backsweep, forward sweep, zero, -0, and sub-precision values with plain words', () => {
    expect(formatSweep(3)).toBe('3° backsweep');
    expect(formatSweep(4.6)).toBe('4.6° backsweep');
    expect(formatSweep(-4)).toBe('4° forward sweep');
    expect(formatSweep(-10)).toBe('10° forward sweep');
    expect(formatSweep(0)).toBe('0° sweep');
    expect(formatSweep(-0)).toBe('0° sweep');
    expect(formatSweep(0.04)).toBe('0° sweep');
    expect(formatSweep(-0.04)).toBe('0° sweep');

    expect(formatSweepChip(3)).toBe('3° back sweep');
    expect(formatSweepChip(4.6)).toBe('4.6° back sweep');
    expect(formatSweepChip(-4)).toBe('4° forward sweep');
    expect(formatSweepChip(0)).toBe('0° straight');
    expect(formatSweepChip(-0)).toBe('0° straight');
    expect(formatSweepChip(-0.04)).toBe('0° straight');

    expect(formatSweepShort(3)).toBe('3° back');
    expect(formatSweepShort(4.6)).toBe('4.6° back');
    expect(formatSweepShort(-4)).toBe('4° forward');
    expect(formatSweepShort(0)).toBe('Straight (0°)');
    expect(formatSweepShort(-0)).toBe('Straight (0°)');
    expect(formatSweepShort(0.04)).toBe('Straight (0°)');
    expect(formatSweepShort(-0.04)).toBe('Straight (0°)');
  });
});
