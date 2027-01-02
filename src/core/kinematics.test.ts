import { describe, expect, it } from 'vitest';
import {
  computeComparisonKinematics,
  computeDelta,
  computeSetup,
  computeSteererSegments,
  normalizeWidths,
  TOPS_FRACTION,
} from './kinematics';
import { summarizeDelta } from './summary';
import type { CockpitSetup, ComparisonState, HandlebarSpec, SetupId, StemSpec } from './types';

const TOL = 0.02;
const DEG_TO_RAD = Math.PI / 180;

function expectClose(actual: number, expected: number, label = 'value'): void {
  expect(Math.abs(actual - expected), `${label}: ${actual} vs ${expected}`).toBeLessThanOrEqual(TOL);
}

function expectPointClose(
  actual: { x: number; y: number; z: number },
  expected: { x: number; y: number; z?: number },
  label = 'point',
): void {
  expectClose(actual.x, expected.x, `${label}.x`);
  expectClose(actual.y, expected.y, `${label}.y`);
  if (expected.z !== undefined) {
    expectClose(actual.z, expected.z, `${label}.z`);
  }
}

interface SetupInput {
  id?: SetupId;
  stem?: Partial<StemSpec>;
  bar?: Partial<HandlebarSpec>;
  hoodOffsetMm?: number;
}

function makeSetup(input: SetupInput = {}): CockpitSetup {
  const id = input.id ?? 'A';
  return {
    id,
    label: id === 'A' ? 'Current' : id === 'B' ? 'New' : 'Option C',
    stem: {
      lengthMm: 90,
      angleDeg: -6,
      spacersMm: 0,
      dustCapMm: 0,
      clampStackMm: 40,
      ...input.stem,
    },
    bar: {
      widthMm: 400,
      widthMode: 'hood-cc',
      reachMm: 75,
      dropMm: 125,
      riseMm: 0,
      flareDeg: 0,
      backsweepDeg: 0,
      ...input.bar,
    },
    ...(input.hoodOffsetMm !== undefined ? { hoodOffsetMm: input.hoodOffsetMm } : {}),
  };
}

function barWith(overrides: Partial<HandlebarSpec>): HandlebarSpec {
  return {
    widthMm: 400,
    widthMode: 'hood-cc',
    reachMm: 75,
    dropMm: 125,
    riseMm: 0,
    flareDeg: 0,
    backsweepDeg: 0,
    ...overrides,
  };
}

describe('TC1 — horizontal stem sanity (−17° on 73° HTA)', () => {
  const setup = makeSetup({
    stem: { lengthMm: 100, angleDeg: -17, spacersMm: 0, dustCapMm: 0, clampStackMm: 40 },
    bar: {
      widthMm: 400,
      widthMode: 'hood-cc',
      reachMm: 80,
      dropMm: 125,
      riseMm: 0,
      flareDeg: 0,
      backsweepDeg: 0,
    },
  });
  const k = computeSetup(setup, 73);

  it('places steerer, clamp and contact points exactly', () => {
    expectClose(k.steerer.x, -5.8474, 'steerer.x');
    expectClose(k.steerer.y, 19.1261, 'steerer.y');
    expectClose(k.clamp.x, 94.1526, 'clamp.x');
    expectClose(k.clamp.y, 19.1261, 'clamp.y');
    expectHorizontalClamp(k);
    expectPointClose(k.shoulder, { x: 94.1526, y: 19.1261, z: 200.0 }, 'shoulder');
    expectPointClose(k.tops, { x: 94.1526, y: 19.1261, z: 138.0 }, 'tops');
    expectPointClose(k.hoods, { x: 174.1526, y: 19.1261, z: 200.0 }, 'hoods');
    expectPointClose(k.drops, { x: 144.1526, y: -105.8739, z: 200.0 }, 'drops');
  });

  it('reports normalized widths', () => {
    expectClose(k.widths.hoodCcMm, 400.0, 'hood C-C');
    expectClose(k.widths.dropsCcMm, 400.0, 'drops C-C');
    expectClose(k.widths.dropsOoMm, 423.8, 'drops O-O');
    expectClose(k.widths.hoodOoMm, 423.8, 'hoods O-O');
  });
});

function expectHorizontalClamp(k: ReturnType<typeof computeSetup>): void {
  expectClose(k.stemElevRad, 0, 'stem elevation');
  expect(Math.abs(k.clamp.y - k.steerer.y)).toBeLessThan(1e-9);
}

describe('TC2 — gravel cockpit swap (A → B)', () => {
  const setupA = makeSetup({
    id: 'A',
    stem: { lengthMm: 90, angleDeg: -6, spacersMm: 20, dustCapMm: 10, clampStackMm: 40 },
    bar: {
      widthMm: 420,
      widthMode: 'hood-cc',
      reachMm: 70,
      dropMm: 115,
      riseMm: 0,
      flareDeg: 16,
      backsweepDeg: 3,
    },
  });
  const setupB = makeSetup({
    id: 'B',
    stem: { lengthMm: 100, angleDeg: -6, spacersMm: 10, dustCapMm: 10, clampStackMm: 40 },
    bar: {
      widthMm: 380,
      widthMode: 'hood-cc',
      reachMm: 75,
      dropMm: 125,
      riseMm: 0,
      flareDeg: 12,
      backsweepDeg: 0,
    },
  });
  const a = computeSetup(setupA, 70.5);
  const b = computeSetup(setupB, 70.5);

  it('matches setup A and B points', () => {
    expectPointClose(a.steerer, { x: -16.6903, y: 47.1321 }, 'A.steerer');
    expectPointClose(b.steerer, { x: -13.3523, y: 37.7057 }, 'B.steerer');
    expectPointClose(a.clamp, { x: 70.8229, y: 68.1422 }, 'A.clamp');
    expectPointClose(b.clamp, { x: 83.8847, y: 61.0502 }, 'B.clamp');
    expectPointClose(a.shoulder, { x: 62.1757, y: 68.1422, z: 210.0 }, 'A.shoulder');
    expectPointClose(b.shoulder, { x: 83.8847, y: 61.0502, z: 190.0 }, 'B.shoulder');
    expectPointClose(a.tops, { x: 65.6346, y: 68.1422, z: 144.0 }, 'A.tops');
    expectPointClose(b.tops, { x: 83.8847, y: 61.0502, z: 132.0 }, 'B.tops');
    expectPointClose(a.hoods, { x: 140.8229, y: 68.1422, z: 210.0 }, 'A.hoods');
    expectPointClose(b.hoods, { x: 158.8847, y: 61.0502, z: 190.0 }, 'B.hoods');
    expectPointClose(a.drops, { x: 110.8229, y: -46.8578, z: 242.9757 }, 'A.drops');
    expectPointClose(b.drops, { x: 128.8847, y: -63.9498, z: 216.5696 }, 'B.drops');
  });

  it('matches widths and shoulders', () => {
    expectClose(a.widths.hoodCcMm, 420.0, 'A hood C-C');
    expectClose(a.widths.dropsCcMm, 485.9514, 'A drop C-C');
    expectClose(b.widths.hoodCcMm, 380.0, 'B hood C-C');
    expectClose(b.widths.dropsCcMm, 433.1391, 'B drop C-C');
    expectClose(a.shoulder.x, 62.1757, 'A shoulder x');
    expectClose(a.clamp.x - a.shoulder.x, 8.6472, 'A backsweep shift');
  });

  it('matches B − A deltas', () => {
    const delta = computeDelta(a, b);
    expectClose(delta.clamp.dx, 13.0618, 'clamp dx');
    expectClose(delta.clamp.dy, -7.092, 'clamp dy');
    expect(delta.clamp.dw).toBe(0);
    expectClose(delta.tops.dx, 18.2501, 'tops dx');
    expectClose(delta.tops.dy, -7.092, 'tops dy');
    expectClose(delta.tops.dw, -24.0, 'tops dw');
    expectClose(delta.hoods.dx, 18.0618, 'hoods dx');
    expectClose(delta.hoods.dy, -7.092, 'hoods dy');
    expectClose(delta.hoods.dw, -40.0, 'hoods dw');
    expectClose(delta.drops.dx, 18.0618, 'drops dx');
    expectClose(delta.drops.dy, -17.092, 'drops dy');
    expectClose(delta.drops.dw, -52.8123, 'drops dw');
  });
});

describe('TC3 — O-O width & riser drop bar', () => {
  const setup = makeSetup({
    stem: { lengthMm: 100, angleDeg: -17, spacersMm: 10, dustCapMm: 0, clampStackMm: 40 },
    bar: {
      widthMm: 420,
      widthMode: 'oo',
      reachMm: 75,
      dropMm: 130,
      riseMm: 15,
      flareDeg: 0,
      backsweepDeg: 0,
    },
  });
  const k = computeSetup(setup, 73);

  it('normalizes O-O width and places points', () => {
    expectClose(k.widths.hoodCcMm, 396.2, 'hood C-C');
    expectClose(k.hoods.z, 198.1, 'Z_hoods');
    expectPointClose(k.steerer, { x: -8.7712, y: 28.6891 }, 'steerer');
    expectPointClose(k.clamp, { x: 91.2288, y: 28.6891 }, 'clamp');
    expectPointClose(k.shoulder, { x: 91.2288, y: 43.6891, z: 198.1 }, 'shoulder');
    expectPointClose(k.tops, { x: 91.2288, y: 43.6891, z: 136.86 }, 'tops');
    expectPointClose(k.hoods, { x: 166.2288, y: 43.6891, z: 198.1 }, 'hoods');
    expectPointClose(k.drops, { x: 136.2288, y: -86.3109, z: 198.1 }, 'drops');
    expectClose(k.widths.dropsCcMm, 396.2, 'drop C-C');
    expectClose(k.widths.hoodOoMm, 420.0, 'hood O-O');
    expectClose(k.widths.dropsOoMm, 420.0, 'drop O-O');
  });
});

describe('TC4 — stem clamp stack sensitivity', () => {
  const a = computeSetup(
    makeSetup({
      id: 'A',
      stem: { lengthMm: 100, angleDeg: -6, spacersMm: 15, dustCapMm: 0, clampStackMm: 42 },
      bar: { widthMm: 400, widthMode: 'hood-cc', reachMm: 75, dropMm: 125, riseMm: 0, flareDeg: 0, backsweepDeg: 0 },
    }),
    72,
  );
  const b = computeSetup(
    makeSetup({
      id: 'B',
      stem: { lengthMm: 100, angleDeg: -6, spacersMm: 15, dustCapMm: 0, clampStackMm: 36 },
      bar: { widthMm: 400, widthMode: 'hood-cc', reachMm: 75, dropMm: 125, riseMm: 0, flareDeg: 0, backsweepDeg: 0 },
    }),
    72,
  );

  it('matches clamp positions and deltas', () => {
    expectPointClose(a.clamp, { x: 86.6901, y: 55.0292 }, 'A.clamp');
    expectPointClose(b.clamp, { x: 87.6172, y: 52.176 }, 'B.clamp');
    const delta = computeDelta(a, b);
    expectClose(delta.clamp.dx, 0.9271, 'clamp dx');
    expectClose(delta.clamp.dy, -2.8532, 'clamp dy');
    expect(delta.clamp.dw).toBe(0);
  });
});

describe('TC5 — drop-end C-C width normalization', () => {
  const setup = makeSetup({
    stem: { lengthMm: 100, angleDeg: -6, spacersMm: 0, dustCapMm: 0, clampStackMm: 40 },
    bar: {
      widthMm: 380,
      widthMode: 'drop-cc',
      reachMm: 70,
      dropMm: 120,
      riseMm: 0,
      flareDeg: 4,
      backsweepDeg: 0,
    },
  });
  const k = computeSetup(setup, 72);

  it('infers hood width from drop and flare', () => {
    expectClose(k.widths.hoodCcMm, 363.2176, 'hood C-C');
    expectClose(k.widths.dropsCcMm, 380.0, 'drop C-C');
    expectClose(k.widths.dropsOoMm, 403.8, 'drop O-O');
    expectPointClose(k.steerer, { x: -6.1803, y: 19.0211 }, 'steerer');
    expectPointClose(k.clamp, { x: 91.6344, y: 39.8123 }, 'clamp');
    expectPointClose(k.shoulder, { x: 91.6344, y: 39.8123, z: 181.6088 }, 'shoulder');
    expectPointClose(k.tops, { x: 91.6344, y: 39.8123, z: 126.9653 }, 'tops');
    expectPointClose(k.hoods, { x: 161.6344, y: 39.8123, z: 181.6088 }, 'hoods');
    expectPointClose(k.drops, { x: 131.6344, y: -80.1877, z: 190.0 }, 'drops');
  });
});

describe('Width normalization edge cases', () => {
  it('hood-cc with zero flare leaves all widths equal', () => {
    const widths = normalizeWidths(barWith({ widthMm: 400, widthMode: 'hood-cc', flareDeg: 0 }));
    expect(widths.hoodCcMm).toBe(400);
    expect(widths.dropsCcMm).toBe(400);
    expect(widths.hoodOoMm).toBe(423.8);
    expect(widths.dropsOoMm).toBe(423.8);
  });

  it('oo subtracts tube diameter exactly', () => {
    const widths = normalizeWidths(barWith({ widthMm: 400, widthMode: 'oo', flareDeg: 0 }));
    expectClose(widths.hoodCcMm, 376.2, 'hood C-C');
    expectClose(widths.hoodOoMm, 400, 'hood O-O');
    expectClose(widths.dropsCcMm, 376.2, 'drop C-C');
  });

  it('drop-cc with zero flare equals input', () => {
    const widths = normalizeWidths(barWith({ widthMm: 380, widthMode: 'drop-cc', dropMm: 150, flareDeg: 0 }));
    expectClose(widths.hoodCcMm, 380, 'hood C-C');
    expectClose(widths.dropsCcMm, 380, 'drop C-C');
  });

  it('oo plus flare applies both offsets', () => {
    const bar = barWith({ widthMm: 420, widthMode: 'oo', dropMm: 130, flareDeg: 12 });
    const widths = normalizeWidths(bar);
    const expectedHood = 420 - 23.8;
    const expectedDrops = expectedHood + 2 * 130 * Math.tan(12 * DEG_TO_RAD);
    expectClose(widths.hoodCcMm, expectedHood, 'hood C-C');
    expectClose(widths.dropsCcMm, expectedDrops, 'drop C-C');
    expectClose(widths.hoodOoMm, 420, 'hood O-O');
    expectClose(widths.dropsOoMm, expectedDrops + 23.8, 'drop O-O');
  });

  it('handles boundary inputs 320 and 520', () => {
    expect(normalizeWidths(barWith({ widthMm: 320 })).hoodCcMm).toBe(320);
    expect(normalizeWidths(barWith({ widthMm: 520 })).hoodCcMm).toBe(520);
    expect(normalizeWidths(barWith({ widthMm: 320, widthMode: 'oo' })).hoodCcMm).toBeCloseTo(296.2, 6);
    expect(normalizeWidths(barWith({ widthMm: 520, widthMode: 'oo' })).hoodCcMm).toBeCloseTo(496.2, 6);
  });

  it('handles max flare 30 degrees without non-positive hood width', () => {
    const widths = normalizeWidths(barWith({ widthMm: 320, widthMode: 'drop-cc', dropMm: 160, flareDeg: 30 }));
    expect(widths.hoodCcMm).toBeGreaterThan(0);
    expectClose(widths.dropsCcMm, 320, 'drop C-C');
  });
});

describe('Clamp-zone cap (min(45, 0.25w))', () => {
  it('caps z_cl at 45 mm when half hood width is 180 mm', () => {
    const setup = makeSetup({ bar: { widthMm: 360, widthMode: 'hood-cc', backsweepDeg: 10 } });
    const k = computeSetup(setup, 73);
    const w = 180;
    const zCl = 45;
    const u = w - zCl;
    expectClose(k.tops.z, zCl + TOPS_FRACTION * u, 'tops z');
    expectClose(k.shoulder.z, w, 'shoulder z');
  });

  it('uses 0.25w when half hood width is below 180 mm', () => {
    const setup = makeSetup({ bar: { widthMm: 340, widthMode: 'hood-cc', backsweepDeg: 10 } });
    const k = computeSetup(setup, 73);
    const w = 170;
    const zCl = 0.25 * w;
    const u = w - zCl;
    expectClose(k.tops.z, zCl + TOPS_FRACTION * u, 'tops z');
    expectClose(k.shoulder.z, w, 'shoulder z');
    expectClose(k.clampZoneEnd.z, zCl, 'clamp zone end z');
    expectClose(k.clampZoneEnd.x, k.clamp.x, 'clamp zone end x');
    expectClose(k.clampZoneEnd.y, k.clamp.y, 'clamp zone end y');
  });
});

describe('Extreme inputs', () => {
  it('handles extreme stem angles and HTA boundaries with finite values', () => {
    for (const htaDeg of [65, 76]) {
      for (const angleDeg of [-25, 35]) {
        for (const backsweepDeg of [-10, 15]) {
          const k = computeSetup(
            makeSetup({
              stem: { lengthMm: 150, angleDeg, spacersMm: 60, dustCapMm: 30, clampStackMm: 55 },
              bar: {
                widthMm: 520,
                widthMode: 'drop-cc',
                reachMm: 115,
                dropMm: 160,
                riseMm: 60,
                flareDeg: 30,
                backsweepDeg,
              },
            }),
            htaDeg,
          );
          for (const point of [k.steerer, k.clamp, k.shoulder, k.tops, k.hoods, k.drops, k.dropTail]) {
            expect(Number.isFinite(point.x)).toBe(true);
            expect(Number.isFinite(point.y)).toBe(true);
            expect(Number.isFinite(point.z)).toBe(true);
          }
        }
      }
    }
  });

  it('a −7° stem on 72° HTA points upward while −17° is horizontal', () => {
    const up = computeSetup(makeSetup({ stem: { lengthMm: 100, angleDeg: -7 } }), 72);
    const flat = computeSetup(makeSetup({ stem: { lengthMm: 100, angleDeg: -17 } }), 72);
    expectClose(up.stemElevRad / DEG_TO_RAD, 11, 'elevation');
    expect(up.clamp.y).toBeGreaterThan(up.steerer.y);
    expectClose(flat.stemElevRad / DEG_TO_RAD, 1, 'flat elevation');
    expect(flat.clamp.y).toBeGreaterThan(flat.steerer.y);
  });

  it('handles rise, drop, backsweep and flare boundaries', () => {
    const lowRise = computeSetup(
      makeSetup({ bar: { riseMm: -10, dropMm: 85, flareDeg: 0, backsweepDeg: 0 } }),
      73,
    );
    const highRise = computeSetup(
      makeSetup({ bar: { riseMm: 60, dropMm: 160, flareDeg: 30, backsweepDeg: 15 } }),
      73,
    );
    expectClose(lowRise.hoods.y, lowRise.clamp.y - 10, 'low rise shift');
    expectClose(lowRise.drops.y, lowRise.clamp.y - 10 - 85, 'low drop shift');
    expect(highRise.drops.z).toBeGreaterThan(highRise.hoods.z);
    expect(highRise.shoulder.x).toBeLessThan(highRise.clamp.x);
    expect(highRise.tops.x).toBeLessThan(highRise.clamp.x);
  });

  it('keeps shoulder strictly behind hoods at extreme -10° forward sweep (520 mm width, 50 mm reach)', () => {
    const extreme = computeSetup(
      makeSetup({
        bar: {
          widthMm: 520,
          widthMode: 'hood-cc',
          reachMm: 50,
          dropMm: 120,
          riseMm: 0,
          flareDeg: 0,
          backsweepDeg: -10,
        },
      }),
      72,
    );
    expectClose(extreme.shoulder.x - extreme.clamp.x, 37.9103, 'max forward shoulder shift');
    expectClose(extreme.tops.x - extreme.clamp.x, 22.7462, 'max forward tops shift');
    expect(extreme.clamp.x).toBeLessThan(extreme.tops.x);
    expect(extreme.tops.x).toBeLessThan(extreme.shoulder.x);
    expect(extreme.shoulder.x).toBeLessThan(extreme.hoods.x);
    expectClose(extreme.hoods.x - extreme.clamp.x, 50, 'hoods reach unchanged');
  });

  it('computes stack along steerer at boundaries', () => {
    const min = computeSetup(
      makeSetup({ stem: { dustCapMm: 0, spacersMm: 0, clampStackMm: 20 } }),
      73,
    );
    const max = computeSetup(
      makeSetup({ stem: { dustCapMm: 30, spacersMm: 60, clampStackMm: 55 } }),
      73,
    );
    expect(min.stackAlongSteererMm).toBe(10);
    expect(max.stackAlongSteererMm).toBe(117.5);
  });

  it('computes steerer stack segment endpoints along the steerer axis', () => {
    const setup = makeSetup({
      stem: { dustCapMm: 10, spacersMm: 10, clampStackMm: 40 },
    });
    const segments = computeSteererSegments(setup, 70.5);
    const at = (d: number): { x: number; y: number } => ({
      x: -d * Math.cos(70.5 * DEG_TO_RAD),
      y: d * Math.sin(70.5 * DEG_TO_RAD),
    });
    expectPointClose(segments.origin, { x: 0, y: 0, z: 0 }, 'origin');
    expectPointClose(segments.dustEnd, at(10), 'dustEnd');
    expectPointClose(segments.spacersEnd, at(20), 'spacersEnd');
    expectPointClose(segments.clampEnd, at(60), 'clampEnd');
    expectClose(segments.clampEnd.x, -20.0284, 'clampEnd.x');
    expectClose(segments.clampEnd.y, 56.5585, 'clampEnd.y');
  });
});

describe('Geometry sanity and delta invariants', () => {
  const base = makeSetup({
    stem: { lengthMm: 100, angleDeg: -6, spacersMm: 15, dustCapMm: 10, clampStackMm: 40 },
    bar: { widthMm: 400, reachMm: 75, dropMm: 120, riseMm: 0, flareDeg: 8, backsweepDeg: 4 },
  });

  it('+10 mm reach moves hoods and drops X by exactly +10 mm', () => {
    const a = computeSetup(base, 72);
    const b = computeSetup(makeSetup({ stem: base.stem, bar: { ...base.bar, reachMm: 85 } }), 72);
    expectClose(b.hoods.x - a.hoods.x, 10, 'hoods dx');
    expectClose(b.drops.x - a.drops.x, 10, 'drops dx');
  });

  it('flare changes only drop width', () => {
    const a = computeSetup(
      makeSetup({ bar: { widthMm: 400, reachMm: 75, dropMm: 120, flareDeg: 8 } }),
      72,
    );
    const b = computeSetup(
      makeSetup({ bar: { widthMm: 400, reachMm: 75, dropMm: 120, flareDeg: 13 } }),
      72,
    );
    expect(b.hoods.z).toBe(a.hoods.z);
    expectClose(
      b.drops.z - a.drops.z,
      120 * (Math.tan(13 * DEG_TO_RAD) - Math.tan(8 * DEG_TO_RAD)),
      'drop z shift',
    );
  });

  it('backsweep moves shoulders/tops X only; rise shifts Y; drop moves drops only', () => {
    const zero = computeSetup(makeSetup({ bar: { backsweepDeg: 0, riseMm: 0, dropMm: 120 } }), 72);
    const swept = computeSetup(makeSetup({ bar: { backsweepDeg: 10, riseMm: 0, dropMm: 120 } }), 72);
    expect(swept.hoods.x).toBe(zero.hoods.x);
    expect(swept.drops.x).toBe(zero.drops.x);
    expect(swept.tops.x).toBeLessThan(zero.tops.x);
    expect(swept.shoulder.x).toBeLessThan(zero.shoulder.x);

    const risen = computeSetup(makeSetup({ bar: { backsweepDeg: 0, riseMm: 20, dropMm: 120 } }), 72);
    expectClose(risen.shoulder.y - zero.shoulder.y, 20, 'rise shoulder');
    expectClose(risen.hoods.y - zero.hoods.y, 20, 'rise hoods');
    expectClose(risen.drops.y - zero.drops.y, 20, 'rise drops');

    const deeper = computeSetup(makeSetup({ bar: { backsweepDeg: 0, riseMm: 0, dropMm: 140 } }), 72);
    expectClose(deeper.drops.y - zero.drops.y, -20, 'drop shift');
    expect(deeper.hoods.y).toBe(zero.hoods.y);
  });

  it('identical setups produce zero deltas', () => {
    const k = computeSetup(base, 72);
    const delta = computeDelta(k, k);
    expect(delta.clamp).toEqual({ dx: 0, dy: 0, dw: 0 });
    expect(delta.tops).toEqual({ dx: 0, dy: 0, dw: 0 });
    expect(delta.hoods).toEqual({ dx: 0, dy: 0, dw: 0 });
    expect(delta.drops).toEqual({ dx: 0, dy: 0, dw: 0 });
  });

  it('swapping A and B negates every delta', () => {
    const a = computeSetup(base, 72);
    const b = computeSetup(
      makeSetup({
        id: 'B',
        stem: { lengthMm: 110, angleDeg: -17, spacersMm: 5, dustCapMm: 10, clampStackMm: 44 },
        bar: { widthMm: 440, widthMode: 'oo', reachMm: 85, dropMm: 110, riseMm: 10, flareDeg: 14, backsweepDeg: 6 },
      }),
      72,
    );
    const forward = computeDelta(a, b);
    const reverse = computeDelta(b, a);
    for (const key of ['clamp', 'tops', 'hoods', 'drops'] as const) {
      expectClose(reverse[key].dx, -forward[key].dx, `${key} dx`);
      expectClose(reverse[key].dy, -forward[key].dy, `${key} dy`);
      expectClose(reverse[key].dw, -forward[key].dw, `${key} dw`);
    }
  });

  it('C−A is independent of B', () => {
    const horizontalStem = { ...base.stem, angleDeg: -17 };
    const a = computeSetup(makeSetup({ stem: horizontalStem }), 73);
    const b = computeSetup(
      makeSetup({ id: 'B', stem: { ...horizontalStem, lengthMm: 110 } }),
      73,
    );
    const c = computeSetup(
      makeSetup({ id: 'C', stem: { ...horizontalStem, lengthMm: 80 } }),
      73,
    );
    const ca = computeDelta(a, c);
    const cb = computeDelta(a, b);
    expectClose(ca.clamp.dx, -20, 'C clamp dx');
    expectClose(cb.clamp.dx, 10, 'B clamp dx');
  });
});

describe('TC7 — two-bike BB-aligned comparison (Terrel CF M vs 2020 Fuji Jari Carbon 1.1 56)', () => {
  const setupA = makeSetup({
    id: 'A',
    stem: { lengthMm: 90, angleDeg: -6, spacersMm: 10, dustCapMm: 10, clampStackMm: 40 },
    bar: {
      name: 'Zipp Service Course 70 XPLR 420',
      widthMm: 420,
      widthMode: 'hood-cc',
      reachMm: 70,
      dropMm: 115,
      riseMm: 0,
      flareDeg: 5,
      backsweepDeg: 3,
    },
  });
  const setupB = makeSetup({
    id: 'B',
    stem: { lengthMm: 100, angleDeg: -17, spacersMm: 10, dustCapMm: 10, clampStackMm: 40 },
    bar: { ...setupA.bar },
  });
  const setupC = makeSetup({
    id: 'C',
    stem: { lengthMm: 100, angleDeg: -6, spacersMm: 10, dustCapMm: 10, clampStackMm: 40 },
    bar: {
      name: 'PRO PLT Compact 38 (2021)',
      widthMm: 380,
      widthMode: 'hood-cc',
      reachMm: 75,
      dropMm: 128,
      riseMm: 0,
      flareDeg: 0,
      backsweepDeg: 0,
    },
  });

  const twoBikeState: ComparisonState = {
    version: 1,
    htaDeg: 70.5,
    setups: [setupA, setupB, { ...setupC, label: '2020 Fuji Jari Carbon 1.1 (Size 56)' }],
    frames: {
      bike1: { name: 'Propain Terrel CF (Size M)', stackMm: 583, reachMm: 405 },
      bike2: { name: '2020 Fuji Jari Carbon 1.1 (Size 56)', stackMm: 592, reachMm: 379, htaDeg: 72 },
    },
  };

  const [a, b, c] = computeComparisonKinematics(twoBikeState);

  it('matches all BB-aligned coordinates for A, B, and C within ±0.02 mm', () => {
    if (!a || !b || !c) throw new Error('missing TC7 kinematics');
    expectPointClose(a.steerer, { x: 391.6477, y: 620.7057 }, 'A.steerer');
    expectPointClose(a.clamp, { x: 479.161, y: 641.7157 }, 'A.clamp');
    expectPointClose(a.tops, { x: 473.9726, y: 641.7157, z: 144.0 }, 'A.tops');
    expectPointClose(a.hoods, { x: 549.161, y: 641.7157, z: 210.0 }, 'A.hoods');
    expectPointClose(a.drops, { x: 519.161, y: 526.7157, z: 220.0612 }, 'A.drops');

    expectPointClose(b.steerer, { x: 391.6477, y: 620.7057 }, 'B.steerer');
    expectPointClose(b.clamp, { x: 491.5525, y: 625.0676 }, 'B.clamp');
    expectPointClose(b.tops, { x: 486.3642, y: 625.0676, z: 144.0 }, 'B.tops');
    expectPointClose(b.hoods, { x: 561.5525, y: 625.0676, z: 210.0 }, 'B.hoods');
    expectPointClose(b.drops, { x: 531.5525, y: 510.0676, z: 220.0612 }, 'B.drops');

    expectPointClose(c.steerer, { x: 366.6393, y: 630.0423 }, 'C.steerer');
    expectPointClose(c.clamp, { x: 464.4541, y: 650.8334 }, 'C.clamp');
    expectPointClose(c.tops, { x: 464.4541, y: 650.8334, z: 132.0 }, 'C.tops');
    expectPointClose(c.hoods, { x: 539.4541, y: 650.8334, z: 190.0 }, 'C.hoods');
    expectPointClose(c.drops, { x: 509.4541, y: 522.8334, z: 190.0 }, 'C.drops');
  });

  it('carries per-bike steererSegments shifted to each head-tube top origin', () => {
    if (!a || !c) throw new Error('missing TC7 kinematics');
    expectPointClose(a.steererSegments.origin, { x: 405, y: 583, z: 0 }, 'A.origin');
    expectPointClose(c.steererSegments.origin, { x: 379, y: 592, z: 0 }, 'C.origin');
    const cExpectedSegments = computeSteererSegments(setupC, 72, { x: 379, y: 592 });
    expectPointClose(c.steererSegments.clampEnd, cExpectedSegments.clampEnd, 'C.clampEnd');
  });

  it('keeps B − A invariant vs single-bike TC6 and computes exact C − A deltas', () => {
    if (!a || !b || !c) throw new Error('missing TC7 kinematics');
    const singleBikeA = computeSetup(setupA, 70.5);
    const singleBikeB = computeSetup(setupB, 70.5);
    const singleDelta = computeDelta(singleBikeA, singleBikeB);
    const ba = computeDelta(a, b);
    const ca = computeDelta(a, c);

    for (const key of ['clamp', 'tops', 'hoods', 'drops'] as const) {
      expectClose(ba[key].dx, 12.3915, `B-A ${key} dx`);
      expectClose(ba[key].dy, -16.6481, `B-A ${key} dy`);
      expectClose(ba[key].dw, 0, `B-A ${key} dw`);
      expect(ba[key].dx).toBeCloseTo(singleDelta[key].dx, 9);
      expect(ba[key].dy).toBeCloseTo(singleDelta[key].dy, 9);
      expect(ba[key].dw).toBeCloseTo(singleDelta[key].dw, 9);
    }

    expectClose(ca.clamp.dx, -14.7069, 'C-A clamp dx');
    expectClose(ca.clamp.dy, 9.1177, 'C-A clamp dy');
    expectClose(ca.clamp.dw, 0, 'C-A clamp dw');
    expectClose(ca.tops.dx, -9.5186, 'C-A tops dx');
    expectClose(ca.tops.dy, 9.1177, 'C-A tops dy');
    expectClose(ca.tops.dw, -24.0, 'C-A tops dw');
    expectClose(ca.hoods.dx, -9.7069, 'C-A hoods dx');
    expectClose(ca.hoods.dy, 9.1177, 'C-A hoods dy');
    expectClose(ca.hoods.dw, -40.0, 'C-A hoods dw');
    expectClose(ca.drops.dx, -9.7069, 'C-A drops dx');
    expectClose(ca.drops.dy, -3.8823, 'C-A drops dy');
    expectClose(ca.drops.dw, -60.1224, 'C-A drops dw');

    expect(summarizeDelta(ca)).toBe(
      'Hoods move 10 mm shorter, 9 mm higher, and 40 mm narrower; drops sit 10 mm shorter, 4 mm lower, and 60 mm narrower.',
    );
  });
});

describe('TC8 — forward-swept handlebar (Orbea Terra 2020 / PRO Discover Aero Carbon 40, −4°)', () => {
  const setupA = makeSetup({
    id: 'A',
    stem: { lengthMm: 90, angleDeg: -8, spacersMm: 10, dustCapMm: 10, clampStackMm: 40 },
    bar: {
      name: 'Orbea OC1 All Road 42',
      widthMm: 420,
      widthMode: 'hood-cc',
      reachMm: 80,
      dropMm: 125,
      riseMm: 0,
      flareDeg: 12,
      backsweepDeg: 0,
    },
  });
  const setupB = makeSetup({
    id: 'B',
    stem: { lengthMm: 100, angleDeg: -8, spacersMm: 10, dustCapMm: 10, clampStackMm: 40 },
    bar: {
      name: 'PRO Discover Aero Carbon 40',
      widthMm: 400,
      widthMode: 'hood-cc',
      reachMm: 72,
      dropMm: 100,
      riseMm: 0,
      flareDeg: 12,
      backsweepDeg: -4,
    },
  });

  const a = computeSetup(setupA, 71);
  const b = computeSetup(setupB, 71);
  const delta = computeDelta(a, b);

  it('matches all TC8 coordinates and forward-sweep shifts within ±0.02 mm', () => {
    expectPointClose(b.clamp, { x: 85.14, y: 56.9016, z: 0 }, 'B.clamp');
    expectPointClose(b.shoulder, { x: 95.9786, y: 56.9016, z: 200.0 }, 'B.shoulder');
    expectPointClose(b.tops, { x: 91.6432, y: 56.9016, z: 138.0 }, 'B.tops');
    expectPointClose(b.hoods, { x: 157.14, y: 56.9016, z: 200.0 }, 'B.hoods');
    expectPointClose(b.drops, { x: 127.14, y: -43.0984, z: 221.2557 }, 'B.drops');

    expectClose(b.shoulder.x - b.clamp.x, 10.8387, 'B forward shoulder shift');
    expectClose(b.tops.x - b.clamp.x, 6.5032, 'B forward tops shift');
  });

  it('matches TC8 B − A deltas (Tops ΔX +16.3195 mm) while Hoods/Drops remain clamp-anchored', () => {
    expectClose(delta.clamp.dx, 9.8163, 'clamp dx');
    expectClose(delta.clamp.dy, 1.9081, 'clamp dy');
    expectClose(delta.clamp.dw, 0, 'clamp dw');

    expectClose(delta.tops.dx, 16.3195, 'tops dx');
    expectClose(delta.tops.dy, 1.9081, 'tops dy');
    expectClose(delta.tops.dw, -12.0, 'tops dw');

    expectClose(delta.hoods.dx, 1.8163, 'hoods dx');
    expectClose(delta.hoods.dy, 1.9081, 'hoods dy');
    expectClose(delta.hoods.dw, -20.0, 'hoods dw');

    expectClose(delta.drops.dx, 1.8163, 'drops dx');
    expectClose(delta.drops.dy, 26.9081, 'drops dy');
    expectClose(delta.drops.dw, -30.6278, 'drops dw');
  });
});

describe('TC9 — lever / hood reach offset (Terrel CF M stem swap, Shimano mech vs SRAM AXS)', () => {
  const bar = {
    name: 'Zipp Service Course 70 XPLR 420',
    widthMm: 420,
    widthMode: 'hood-cc' as const,
    reachMm: 70,
    dropMm: 115,
    riseMm: 0,
    flareDeg: 5,
    backsweepDeg: 3,
  };
  const setupA = makeSetup({
    id: 'A',
    stem: { lengthMm: 90, angleDeg: -6, spacersMm: 10, dustCapMm: 10, clampStackMm: 40 },
    bar,
    hoodOffsetMm: 8,
  });
  const setupB = makeSetup({
    id: 'B',
    stem: { lengthMm: 100, angleDeg: -17, spacersMm: 10, dustCapMm: 10, clampStackMm: 40 },
    bar,
    hoodOffsetMm: 15,
  });

  const a = computeSetup(setupA, 70.5);
  const b = computeSetup(setupB, 70.5);
  const delta = computeDelta(a, b);

  it('shifts hoods.x by exact δ_hood while keeping clamp, tops, shoulder, drops, dropTail and widths invariant', () => {
    expectPointClose(a.clamp, { x: 74.161, y: 58.7157, z: 0 }, 'A.clamp');
    expectPointClose(a.tops, { x: 68.9726, y: 58.7157, z: 144.0 }, 'A.tops');
    expectPointClose(a.hoods, { x: 152.161, y: 58.7157, z: 210.0 }, 'A.hoods');
    expectPointClose(a.drops, { x: 114.161, y: -56.2843, z: 220.0612 }, 'A.drops');

    expectPointClose(b.clamp, { x: 86.5525, y: 42.0676, z: 0 }, 'B.clamp');
    expectPointClose(b.tops, { x: 81.3642, y: 42.0676, z: 144.0 }, 'B.tops');
    expectPointClose(b.hoods, { x: 171.5525, y: 42.0676, z: 210.0 }, 'B.hoods');
    expectPointClose(b.drops, { x: 126.5525, y: -72.9324, z: 220.0612 }, 'B.drops');

    expectClose(a.widths.hoodCcMm, 420.0, 'A hood C-C');
    expectClose(a.widths.dropsCcMm, 440.1224, 'A drop C-C');
    expectClose(b.widths.hoodCcMm, 420.0, 'B hood C-C');
    expectClose(b.widths.dropsCcMm, 440.1224, 'B drop C-C');
  });

  it('matches TC9 B − A deltas and emits both hoods and drops clauses in summarizeDelta', () => {
    expectClose(delta.clamp.dx, 12.3915, 'clamp dx');
    expectClose(delta.clamp.dy, -16.6481, 'clamp dy');
    expect(delta.clamp.dw).toBe(0);

    expectClose(delta.tops.dx, 12.3915, 'tops dx');
    expectClose(delta.tops.dy, -16.6481, 'tops dy');
    expect(delta.tops.dw).toBe(0);

    expectClose(delta.hoods.dx, 19.3915, 'hoods dx');
    expectClose(delta.hoods.dy, -16.6481, 'hoods dy');
    expect(delta.hoods.dw).toBe(0);

    expectClose(delta.drops.dx, 12.3915, 'drops dx');
    expectClose(delta.drops.dy, -16.6481, 'drops dy');
    expect(delta.drops.dw).toBe(0);

    expect(summarizeDelta(delta)).toBe(
      'Hoods move 19 mm longer and 17 mm lower; drops sit 12 mm longer and 17 mm lower.',
    );
  });

  it('handles a pure lever-only swap (bare 0 mm vs SRAM AXS 15 mm) with zero drift on other points', () => {
    const bare = computeSetup(makeSetup({ id: 'A', stem: setupA.stem, bar }), 70.5);
    const axs = computeSetup(
      makeSetup({ id: 'B', stem: setupA.stem, bar, hoodOffsetMm: 15 }),
      70.5,
    );
    const leverOnlyDelta = computeDelta(bare, axs);

    expect(leverOnlyDelta.clamp).toEqual({ dx: 0, dy: 0, dw: 0 });
    expect(leverOnlyDelta.tops).toEqual({ dx: 0, dy: 0, dw: 0 });
    expect(leverOnlyDelta.drops).toEqual({ dx: 0, dy: 0, dw: 0 });
    expect(axs.shoulder).toEqual(bare.shoulder);
    expect(axs.dropTail).toEqual(bare.dropTail);
    expect(axs.widths).toEqual(bare.widths);
    expectClose(leverOnlyDelta.hoods.dx, 15.0, 'lever-only hoods dx');
    expect(leverOnlyDelta.hoods.dy).toBe(0);
    expect(leverOnlyDelta.hoods.dw).toBe(0);
    expect(summarizeDelta(leverOnlyDelta)).toBe('Hoods move 15 mm longer.');
  });
});
