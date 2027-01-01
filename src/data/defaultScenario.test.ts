import { describe, expect, it } from 'vitest';
import { computeDelta, computeSetup } from '../core/kinematics';
import { summarizeDelta } from '../core/summary';
import {
  createDefaultScenario,
  createGenericSetup,
  createOrbeaTerraScenario,
  READY_MADE_EXAMPLES,
  SETUP_VISUALS,
} from './defaultScenario';

const TOL = 0.02;

function expectClose(actual: number, expected: number, label = 'value'): void {
  expect(Math.abs(actual - expected), `${label}: ${actual} vs ${expected}`).toBeLessThanOrEqual(TOL);
}

describe('TC6 — seeded default scenario integration (Propain Terrel CF M stem swap)', () => {
  const scenario = createDefaultScenario();
  const setupA = scenario.setups[0];
  const setupB = scenario.setups[1];

  it('describes the Propain Terrel M stem swap exactly', () => {
    expect(scenario.version).toBe(1);
    expect(scenario.htaDeg).toBe(70.5);
    expect(scenario.setups).toHaveLength(2);
    expect(setupA?.id).toBe('A');
    expect(setupA?.label).toBe('Current');
    expect(setupB?.id).toBe('B');
    expect(setupB?.label).toBe('New');
    expect(setupA?.stem).toEqual({
      lengthMm: 90,
      angleDeg: -6,
      spacersMm: 10,
      dustCapMm: 10,
      clampStackMm: 40,
    });
    expect(setupB?.stem).toEqual({
      lengthMm: 100,
      angleDeg: -17,
      spacersMm: 10,
      dustCapMm: 10,
      clampStackMm: 40,
    });
    expect(setupA?.bar).toEqual({
      name: 'Zipp Service Course 70 XPLR 420',
      widthMm: 420,
      widthMode: 'hood-cc',
      reachMm: 70,
      dropMm: 115,
      riseMm: 0,
      flareDeg: 5,
      backsweepDeg: 3,
    });
    expect(setupB?.bar).toEqual(setupA?.bar);
  });

  it('matches TC6 coordinates', () => {
    if (!setupA || !setupB) throw new Error('missing default setups');
    const a = computeSetup(setupA, scenario.htaDeg);
    const b = computeSetup(setupB, scenario.htaDeg);

    expectClose(a.steerer.x, -13.3523, 'A steerer.x');
    expectClose(a.steerer.y, 37.7057, 'A steerer.y');
    expectClose(b.steerer.x, -13.3523, 'B steerer.x');
    expectClose(b.steerer.y, 37.7057, 'B steerer.y');

    expectClose(a.clamp.x, 74.161, 'A clamp.x');
    expectClose(a.clamp.y, 58.7157, 'A clamp.y');
    expectClose(b.clamp.x, 86.5525, 'B clamp.x');
    expectClose(b.clamp.y, 42.0676, 'B clamp.y');

    expectClose(a.shoulder.x, 65.5137, 'A shoulder.x');
    expectClose(a.shoulder.y, 58.7157, 'A shoulder.y');
    expectClose(a.shoulder.z, 210.0, 'A shoulder.z');
    expectClose(b.shoulder.x, 77.9053, 'B shoulder.x');
    expectClose(b.shoulder.y, 42.0676, 'B shoulder.y');
    expectClose(b.shoulder.z, 210.0, 'B shoulder.z');

    expectClose(a.tops.x, 68.9726, 'A tops.x');
    expectClose(a.tops.y, 58.7157, 'A tops.y');
    expectClose(a.tops.z, 144.0, 'A tops.z');
    expectClose(b.tops.x, 81.3642, 'B tops.x');
    expectClose(b.tops.y, 42.0676, 'B tops.y');
    expectClose(b.tops.z, 144.0, 'B tops.z');

    expectClose(a.hoods.x, 144.161, 'A hoods.x');
    expectClose(a.hoods.y, 58.7157, 'A hoods.y');
    expectClose(a.hoods.z, 210.0, 'A hoods.z');
    expectClose(b.hoods.x, 156.5525, 'B hoods.x');
    expectClose(b.hoods.y, 42.0676, 'B hoods.y');
    expectClose(b.hoods.z, 210.0, 'B hoods.z');

    expectClose(a.drops.x, 114.161, 'A drops.x');
    expectClose(a.drops.y, -56.2843, 'A drops.y');
    expectClose(a.drops.z, 220.0612, 'A drops.z');
    expectClose(b.drops.x, 126.5525, 'B drops.x');
    expectClose(b.drops.y, -72.9324, 'B drops.y');
    expectClose(b.drops.z, 220.0612, 'B drops.z');

    expectClose(a.widths.hoodCcMm, 420.0, 'A hood C-C');
    expectClose(a.widths.dropsCcMm, 440.1224, 'A drop C-C');
    expectClose(a.widths.dropsOoMm, 463.9224, 'A drop O-O');
    expectClose(b.widths.hoodCcMm, 420.0, 'B hood C-C');
    expectClose(b.widths.dropsCcMm, 440.1224, 'B drop C-C');
    expectClose(b.widths.dropsOoMm, 463.9224, 'B drop O-O');
  });

  it('matches TC6 deltas and the expected summary', () => {
    if (!setupA || !setupB) throw new Error('missing default setups');
    const a = computeSetup(setupA, scenario.htaDeg);
    const b = computeSetup(setupB, scenario.htaDeg);
    const delta = computeDelta(a, b);

    for (const key of ['clamp', 'tops', 'hoods', 'drops'] as const) {
      expectClose(delta[key].dx, 12.3915, `${key} dx`);
      expectClose(delta[key].dy, -16.6481, `${key} dy`);
      expect(delta[key].dw).toBe(0);
    }

    expect(summarizeDelta(delta)).toBe('Hoods move 12 mm longer and 17 mm lower.');
  });
});

describe('default scenario factory helpers', () => {
  it('returns fresh independent copies on every call', () => {
    const first = createDefaultScenario();
    const firstSetupA = first.setups[0];
    if (!firstSetupA) throw new Error('missing default setup A');
    firstSetupA.stem.lengthMm = 140;
    first.htaDeg = 66;
    const second = createDefaultScenario();
    expect(second.htaDeg).toBe(70.5);
    expect(second.setups[0]?.stem.lengthMm).toBe(90);
    expect(second.setups[1]?.bar.name).toBe('Zipp Service Course 70 XPLR 420');
  });

  it('builds a generic setup per slot with the documented defaults', () => {
    const setup = createGenericSetup('B');
    expect(setup.id).toBe('B');
    expect(setup.label).toBe('New');
    expect(setup.stem).toEqual({
      lengthMm: 90,
      angleDeg: -6,
      spacersMm: 20,
      dustCapMm: 10,
      clampStackMm: 40,
    });
    expect(setup.bar).toEqual({
      widthMm: 400,
      widthMode: 'hood-cc',
      reachMm: 75,
      dropMm: 125,
      riseMm: 0,
      flareDeg: 0,
      backsweepDeg: 0,
    });
  });

  it('defines distinct colour/shape/dash encoding for A, B, C', () => {
    expect(SETUP_VISUALS.A.color).toBe('#14535c');
    expect(SETUP_VISUALS.A.marker).toBe('circle');
    expect(SETUP_VISUALS.A.dash).toBe('solid');
    expect(SETUP_VISUALS.B.color).toBe('#c2571f');
    expect(SETUP_VISUALS.B.marker).toBe('diamond');
    expect(SETUP_VISUALS.B.dash).toBe('long-dash');
    expect(SETUP_VISUALS.C.color).toBe('#6b4fa3');
    expect(SETUP_VISUALS.C.marker).toBe('triangle');
    expect(SETUP_VISUALS.C.dash).toBe('dotted');
  });
});

describe('Orbea Terra (2020) bar & stem swap demo scenario', () => {
  const scenario = createOrbeaTerraScenario();
  const setupA = scenario.setups[0];
  const setupB = scenario.setups[1];

  it('matches documented Orbea Terra specs and hand-verified deltas', () => {
    expect(scenario.version).toBe(1);
    expect(scenario.htaDeg).toBe(71);
    expect(scenario.setups).toHaveLength(2);
    if (!setupA || !setupB) throw new Error('missing Orbea demo setups');

    expect(setupA.stem).toEqual({
      lengthMm: 90,
      angleDeg: -8,
      spacersMm: 10,
      dustCapMm: 10,
      clampStackMm: 40,
    });
    expect(setupB.stem).toEqual({
      lengthMm: 100,
      angleDeg: -8,
      spacersMm: 10,
      dustCapMm: 10,
      clampStackMm: 40,
    });
    expect(setupA.bar.name).toBe('Orbea OC1 All Road 42');
    expect(setupB.bar.name).toBe('PRO Discover Aero Carbon 40');
    expect(setupB.bar.backsweepDeg).toBe(-4);

    const a = computeSetup(setupA, scenario.htaDeg);
    const b = computeSetup(setupB, scenario.htaDeg);
    const delta = computeDelta(a, b);

    expectClose(a.clamp.x, 75.3237, 'A clamp.x');
    expectClose(a.clamp.y, 54.9936, 'A clamp.y');
    expectClose(b.clamp.x, 85.14, 'B clamp.x');
    expectClose(b.clamp.y, 56.9016, 'B clamp.y');
    expectClose(b.shoulder.x, 95.9786, 'B shoulder.x');
    expectClose(b.tops.x, 91.6432, 'B tops.x');

    expectClose(delta.clamp.dx, 9.8163, 'clamp dx');
    expectClose(delta.clamp.dy, 1.9081, 'clamp dy');
    expectClose(delta.tops.dx, 16.3195, 'tops dx');
    expectClose(delta.tops.dy, 1.9081, 'tops dy');
    expectClose(delta.tops.dw, -12.0, 'tops dw');
    expectClose(delta.hoods.dx, 1.8163, 'hoods dx');
    expectClose(delta.hoods.dy, 1.9081, 'hoods dy');
    expectClose(delta.hoods.dw, -20.0, 'hoods dw');
    expectClose(delta.drops.dx, 1.8163, 'drops dx');
    expectClose(delta.drops.dy, 26.9081, 'drops dy');
    expectClose(delta.drops.dw, -30.6278, 'drops dw');

    expectClose(a.widths.dropsCcMm, 473.1391, 'A drop C-C');
    expectClose(b.widths.dropsCcMm, 442.5113, 'B drop C-C');
    expect(summarizeDelta(delta)).toBe(
      'Hoods move 2 mm longer, 2 mm higher, and 20 mm narrower; drops sit 2 mm longer, 27 mm higher, and 31 mm narrower.',
    );
  });

  it('registers both Terrel and Orbea Terra demos in READY_MADE_EXAMPLES', () => {
    expect(READY_MADE_EXAMPLES.map((example) => example.id)).toEqual([
      'terrel-stem-swap',
      'orbea-terra-cockpit-swap',
    ]);
  });
});
