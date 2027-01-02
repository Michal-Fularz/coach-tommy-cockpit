import { describe, expect, it } from 'vitest';
import { createDefaultScenario, createGenericSetup } from '../data/defaultScenario';
import type { ComparisonState, SavedComparison } from './types';
import { isValidSavedComparison, isValidSetup } from './validation';

function makeSavedComparison(overrides?: Partial<SavedComparison>): SavedComparison {
  return {
    id: 'comp-test-1',
    name: 'Terrel stem swap',
    savedAt: '2027-01-02T10:00:00.000Z',
    state: createDefaultScenario(),
    ...overrides,
  };
}

describe('isValidSavedComparison', () => {
  it('accepts valid single-bike and two-bike saved comparisons', () => {
    expect(isValidSavedComparison(makeSavedComparison())).toBe(true);

    const base = createDefaultScenario();
    const twoBikeState: ComparisonState = {
      ...base,
      setups: [...base.setups, { ...createGenericSetup('C'), label: 'Fuji Jari 56' }],
      frames: {
        bike1: { name: 'Terrel CF M', stackMm: 583, reachMm: 405 },
        bike2: { name: 'Fuji Jari 56', stackMm: 592, reachMm: 379, htaDeg: 72 },
      },
    };
    expect(isValidSavedComparison(makeSavedComparison({ state: twoBikeState }))).toBe(true);
    expect(isValidSavedComparison(makeSavedComparison({ name: 'a'.repeat(60) }))).toBe(true);
  });

  it('rejects invalid ids, names, timestamps, and states', () => {
    const cases: Array<{ label: string; value: unknown }> = [
      { label: 'null', value: null },
      { label: 'array', value: [] },
      { label: 'wrong id prefix', value: makeSavedComparison({ id: 'user-123' }) },
      { label: 'uppercase id', value: makeSavedComparison({ id: 'comp-ABC' }) },
      { label: 'empty id', value: makeSavedComparison({ id: '' }) },
      { label: 'empty name', value: makeSavedComparison({ name: '' }) },
      { label: 'whitespace name', value: makeSavedComparison({ name: '   ' }) },
      { label: 'untrimmed name', value: makeSavedComparison({ name: ' Terrel ' }) },
      { label: 'name over 60 chars', value: makeSavedComparison({ name: 'a'.repeat(61) }) },
      { label: 'invalid savedAt', value: makeSavedComparison({ savedAt: '2027-01-02' }) },
      { label: 'non-date savedAt', value: makeSavedComparison({ savedAt: 'not-a-date' }) },
      {
        label: 'invalid HTA in state',
        value: makeSavedComparison({
          state: { ...createDefaultScenario(), htaDeg: 100 },
        }),
      },
      {
        label: 'frames with only 2 setups',
        value: makeSavedComparison({
          state: {
            ...createDefaultScenario(),
            frames: {
              bike1: { stackMm: 583, reachMm: 405 },
              bike2: { stackMm: 592, reachMm: 379, htaDeg: 72 },
            },
          },
        }),
      },
      {
        label: 'missing state',
        value: { id: 'comp-1', name: 'Missing state', savedAt: '2027-01-02T10:00:00.000Z' },
      },
    ];

    for (const { label, value } of cases) {
      expect(isValidSavedComparison(value), label).toBe(false);
    }
  });
});

describe('isValidSetup hoodOffsetMm validation', () => {
  it('accepts omitted or in-range hoodOffsetMm and rejects invalid values', () => {
    const baseSetup = createDefaultScenario().setups[0]!;
    expect(isValidSetup(baseSetup)).toBe(true);
    expect(isValidSetup({ ...baseSetup, hoodOffsetMm: 0 })).toBe(true);
    expect(isValidSetup({ ...baseSetup, hoodOffsetMm: 15 })).toBe(true);
    expect(isValidSetup({ ...baseSetup, hoodOffsetMm: 20 })).toBe(true);

    expect(isValidSetup({ ...baseSetup, hoodOffsetMm: -1 })).toBe(false);
    expect(isValidSetup({ ...baseSetup, hoodOffsetMm: 21 })).toBe(false);
    expect(isValidSetup({ ...baseSetup, hoodOffsetMm: Number.NaN })).toBe(false);
    expect(isValidSetup({ ...baseSetup, hoodOffsetMm: Number.POSITIVE_INFINITY })).toBe(false);
    expect(isValidSetup({ ...baseSetup, hoodOffsetMm: '15' })).toBe(false);
  });
});
