import { describe, expect, it } from 'vitest';
import { describeComponent, directionLabel, roundedDeltaVector, summarizeDelta } from './summary';
import type { DeltaResult, PointDelta } from './types';

const ZERO: PointDelta = { dx: 0, dy: 0, dw: 0 };

function makeDelta(overrides: Partial<Record<keyof DeltaResult, Partial<PointDelta>>>): DeltaResult {
  return {
    clamp: { ...ZERO, ...overrides.clamp },
    tops: { ...ZERO, ...overrides.tops },
    hoods: { ...ZERO, ...overrides.hoods },
    drops: { ...ZERO, ...overrides.drops },
  };
}

describe('summarizeDelta', () => {
  it('reports no meaningful change for zero deltas', () => {
    expect(summarizeDelta(makeDelta({}))).toBe('No meaningful change — hoods and drops match.');
  });

  it('uses the clamp-only fallback when hoods and drops are unchanged', () => {
    const delta = makeDelta({ clamp: { dx: 3, dy: -2 } });
    expect(summarizeDelta(delta)).toBe(
      'Hoods and drops unchanged; stem clamp moves 3 mm longer and 2 mm lower.',
    );
  });

  it('reports hoods unchanged and differing drops', () => {
    const delta = makeDelta({ drops: { dy: -10 } });
    expect(summarizeDelta(delta)).toBe('Hoods unchanged; drops sit 10 mm lower.');
  });

  it('reports width-only change', () => {
    const delta = makeDelta({ hoods: { dw: -40 } });
    expect(summarizeDelta(delta)).toBe('Hoods move 40 mm narrower.');
  });

  it('omits the drops clause when rounded vectors are identical', () => {
    const delta = makeDelta({ hoods: { dx: 12 }, drops: { dx: 12 } });
    expect(summarizeDelta(delta)).toBe('Hoods move 12 mm longer.');
  });

  it('uses the Oxford comma for three components', () => {
    const delta = makeDelta({ hoods: { dx: 18, dy: -7, dw: -40 } });
    expect(summarizeDelta(delta)).toBe(
      'Hoods move 18 mm longer, 7 mm lower, and 40 mm narrower.',
    );
  });

  it('treats exactly 0.5 mm as meaningful', () => {
    const delta = makeDelta({ hoods: { dx: 0.5 } });
    expect(summarizeDelta(delta)).toBe('Hoods move 1 mm longer.');
  });

  it('treats 0.49 mm as unchanged', () => {
    const delta = makeDelta({ hoods: { dx: 0.49 } });
    expect(summarizeDelta(delta)).toBe('No meaningful change — hoods and drops match.');
  });

  it('matches the transcript format example', () => {
    const delta = makeDelta({
      hoods: { dx: 18, dy: -7, dw: -40 },
      drops: { dx: 0, dy: -17, dw: -53 },
    });
    expect(summarizeDelta(delta)).toBe(
      'Hoods move 18 mm longer, 7 mm lower, and 40 mm narrower; drops sit 17 mm lower and 53 mm narrower.',
    );
  });

  it('handles two-item joining with "and"', () => {
    const delta = makeDelta({ hoods: { dx: 12.39, dy: -16.65 } });
    expect(summarizeDelta(delta)).toBe('Hoods move 12 mm longer and 17 mm lower.');
  });

  it('prefers true minus and rounds prose magnitudes', () => {
    const delta = makeDelta({ hoods: { dy: -16.6481 } });
    expect(summarizeDelta(delta)).toBe('Hoods move 17 mm lower.');
  });

  it('adds an optional setup label prefix only when passed', () => {
    const delta = makeDelta({ hoods: { dx: 5 } });
    expect(summarizeDelta(delta, 'B vs A')).toBe('B vs A: Hoods move 5 mm longer.');
  });

  it('handles drops differing only in width', () => {
    const delta = makeDelta({
      hoods: { dx: 10, dy: -5, dw: 0 },
      drops: { dx: 10, dy: -5, dw: 20 },
    });
    expect(summarizeDelta(delta)).toBe(
      'Hoods move 10 mm longer and 5 mm lower; drops sit 10 mm longer, 5 mm lower, and 20 mm wider.',
    );
  });

  it('handles hoods-only reach shift (lever offset on identical cockpit) and differing hoods vs drops reach', () => {
    const leverOnly = makeDelta({ hoods: { dx: 15 } });
    expect(summarizeDelta(leverOnly)).toBe('Hoods move 15 mm longer.');

    const stemPlusLever = makeDelta({
      hoods: { dx: 19.3915, dy: -16.6481, dw: 0 },
      drops: { dx: 12.3915, dy: -16.6481, dw: 0 },
    });
    expect(summarizeDelta(stemPlusLever)).toBe(
      'Hoods move 19 mm longer and 17 mm lower; drops sit 12 mm longer and 17 mm lower.',
    );
  });
});

describe('summary helpers', () => {
  it('directionLabel returns direction words or unchanged', () => {
    expect(directionLabel('x', 2)).toBe('longer');
    expect(directionLabel('x', -2)).toBe('shorter');
    expect(directionLabel('y', 2)).toBe('higher');
    expect(directionLabel('y', -2)).toBe('lower');
    expect(directionLabel('w', 2)).toBe('wider');
    expect(directionLabel('w', -2)).toBe('narrower');
    expect(directionLabel('x', 0.4)).toBe('unchanged');
    expect(directionLabel('y', 0.5)).toBe('higher');
  });

  it('roundedDeltaVector maps sub-threshold components to zero', () => {
    expect(roundedDeltaVector({ dx: 12.39, dy: -16.65, dw: 0.4 })).toEqual({
      x: 12,
      y: -17,
      w: 0,
    });
  });

  it('describeComponent formats prose items', () => {
    expect(describeComponent('x', 18.4)).toBe('18 mm longer');
    expect(describeComponent('y', -7.1)).toBe('7 mm lower');
    expect(describeComponent('w', -40)).toBe('40 mm narrower');
  });
});
