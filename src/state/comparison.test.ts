import { describe, expect, it } from 'vitest';
import { computeDelta, computeSetup } from '../core/kinematics';
import type {
  BarGeometry,
  CockpitSetup,
  ComparisonState,
  StemFitGeometry,
} from '../core/types';
import { createDefaultScenario } from '../data/defaultScenario';
import {
  comparisonReducer,
  deriveComparison,
  getSetupById,
} from './comparison';
import type { ComparisonAction } from './comparison';

function apply(state: ComparisonState, action: ComparisonAction): ComparisonState {
  return comparisonReducer(state, action);
}

function requireSetup(state: ComparisonState, id: 'A' | 'B' | 'C'): CockpitSetup {
  const setup = getSetupById(state, id);
  if (!setup) throw new Error(`Missing setup ${id}`);
  return setup;
}

function withIntegrated(state: ComparisonState): ComparisonState {
  return apply(state, {
    type: 'APPLY_COCKPIT_PRESET',
    setupId: 'B',
    presetId: 'test-integrated',
    name: 'Test Integrated Cockpit',
    stem: { lengthMm: 110, angleDeg: -8, clampStackMm: 42 },
    bar: {
      widthMm: 420,
      widthMode: 'hood-cc',
      reachMm: 100,
      dropMm: 127,
      riseMm: 0,
      flareDeg: 0,
      backsweepDeg: 0,
    },
  });
}

describe('comparisonReducer field updates and boundaries', () => {
  it('clamps HTA to 65–76 and ignores non-finite values', () => {
    const state = createDefaultScenario();
    expect(apply(state, { type: 'SET_HTA', value: 80 }).htaDeg).toBe(76);
    expect(apply(state, { type: 'SET_HTA', value: 60 }).htaDeg).toBe(65);
    expect(apply(state, { type: 'SET_HTA', value: 71.5 }).htaDeg).toBe(71.5);
    expect(apply(state, { type: 'SET_HTA', value: Number.NaN })).toBe(state);
    expect(apply(state, { type: 'SET_HTA', value: Number.POSITIVE_INFINITY })).toBe(state);
  });

  it('clamps stem and bar fields to their documented ranges', () => {
    const state = createDefaultScenario();
    const clampedLength = apply(state, {
      type: 'SET_STEM_FIELD',
      setupId: 'A',
      field: 'lengthMm',
      value: 999,
    });
    expect(requireSetup(clampedLength, 'A').stem.lengthMm).toBe(150);
    const clampedAngle = apply(state, {
      type: 'SET_STEM_FIELD',
      setupId: 'A',
      field: 'angleDeg',
      value: -99,
    });
    expect(requireSetup(clampedAngle, 'A').stem.angleDeg).toBe(-25);
    const clampedWidth = apply(state, {
      type: 'SET_BAR_FIELD',
      setupId: 'B',
      field: 'widthMm',
      value: 100,
    });
    expect(requireSetup(clampedWidth, 'B').bar.widthMm).toBe(320);
    const clampedFlare = apply(state, {
      type: 'SET_BAR_FIELD',
      setupId: 'B',
      field: 'flareDeg',
      value: 99,
    });
    expect(requireSetup(clampedFlare, 'B').bar.flareDeg).toBe(30);
    const invalid = apply(state, {
      type: 'SET_BAR_FIELD',
      setupId: 'B',
      field: 'reachMm',
      value: Number.NaN,
    });
    expect(invalid).toBe(state);
  });

  it('never mutates the previous state', () => {
    const state = createDefaultScenario();
    const next = apply(state, {
      type: 'SET_STEM_FIELD',
      setupId: 'A',
      field: 'lengthMm',
      value: 120,
    });
    expect(requireSetup(state, 'A').stem.lengthMm).toBe(90);
    expect(requireSetup(next, 'A').stem.lengthMm).toBe(120);
    expect(next).not.toBe(state);
    expect(next.setups).not.toBe(state.setups);
  });

  it('SET_WIDTH_MODE changes convention only and clears bar name', () => {
    const state = createDefaultScenario();
    const next = apply(state, { type: 'SET_WIDTH_MODE', setupId: 'B', mode: 'oo' });
    const setupB = requireSetup(next, 'B');
    expect(setupB.bar.widthMode).toBe('oo');
    expect(setupB.bar.widthMm).toBe(420);
    expect(setupB.bar.name).toBeUndefined();
    expect(requireSetup(next, 'A').bar.name).toBe('Zipp Service Course 70 XPLR 420');
  });

  it('SET_BAR_FIELD clears bar name for custom edits', () => {
    const state = createDefaultScenario();
    const next = apply(state, {
      type: 'SET_BAR_FIELD',
      setupId: 'A',
      field: 'reachMm',
      value: 80,
    });
    const setupA = requireSetup(next, 'A');
    expect(setupA.bar.reachMm).toBe(80);
    expect(setupA.bar.name).toBeUndefined();
  });
});

describe('preset application and integrated cockpit detach rules', () => {
  const handlebarSpec: BarGeometry = {
    widthMm: 380,
    widthMode: 'oo',
    reachMm: 75,
    dropMm: 128,
    riseMm: 0,
    flareDeg: 0,
    backsweepDeg: 0,
  };
  const stemSpec: StemFitGeometry = { lengthMm: 110, angleDeg: -17, clampStackMm: 44 };

  it('applies handlebar presets, clearing integrated state and preserving stem', () => {
    const state = createDefaultScenario();
    const next = apply(state, {
      type: 'APPLY_HANDLEBAR_PRESET',
      setupId: 'A',
      spec: handlebarSpec,
      name: 'PRO PLT Compact 38',
    });
    const setupA = requireSetup(next, 'A');
    expect(setupA.bar).toEqual({ ...handlebarSpec, name: 'PRO PLT Compact 38' });
    expect(setupA.stem).toEqual(requireSetup(state, 'A').stem);
    expect(setupA.integratedPresetId).toBeUndefined();
  });

  it('applies stem presets leaving spacers and dust cap untouched', () => {
    const state = createDefaultScenario();
    const next = apply(state, { type: 'APPLY_STEM_PRESET', setupId: 'B', spec: stemSpec });
    const setupB = requireSetup(next, 'B');
    expect(setupB.stem).toEqual({
      ...requireSetup(state, 'B').stem,
      ...stemSpec,
    });
    expect(setupB.stem.spacersMm).toBe(10);
    expect(setupB.stem.dustCapMm).toBe(10);
    expect(setupB.bar).toEqual(requireSetup(state, 'B').bar);
  });

  it('applies cockpit presets as fixed presets and leaves bike params untouched', () => {
    const state = createDefaultScenario();
    const next = withIntegrated(state);
    const setupB = requireSetup(next, 'B');
    expect(setupB.integratedPresetId).toBe('test-integrated');
    expect(setupB.bar.name).toBe('Test Integrated Cockpit');
    expect(setupB.bar.widthMode).toBe('hood-cc');
    expect(setupB.stem.lengthMm).toBe(110);
    expect(setupB.stem.angleDeg).toBe(-8);
    expect(setupB.stem.clampStackMm).toBe(42);
    expect(setupB.stem.spacersMm).toBe(10);
    expect(setupB.stem.dustCapMm).toBe(10);
    expect(next.htaDeg).toBe(state.htaDeg);
  });

  it('keeps integrated preset on HTA, spacer and dust cap edits', () => {
    const state = withIntegrated(createDefaultScenario());
    const hta = apply(state, { type: 'SET_HTA', value: 72 });
    expect(requireSetup(hta, 'B').integratedPresetId).toBe('test-integrated');

    const spacers = apply(state, {
      type: 'SET_STEM_FIELD',
      setupId: 'B',
      field: 'spacersMm',
      value: 25,
    });
    expect(requireSetup(spacers, 'B').integratedPresetId).toBe('test-integrated');

    const dust = apply(state, {
      type: 'SET_STEM_FIELD',
      setupId: 'B',
      field: 'dustCapMm',
      value: 0,
    });
    expect(requireSetup(dust, 'B').integratedPresetId).toBe('test-integrated');
  });

  it('detaches integrated preset on stem fit, bar and width mode edits', () => {
    const state = withIntegrated(createDefaultScenario());

    for (const field of ['lengthMm', 'angleDeg', 'clampStackMm'] as const) {
      const next = apply(state, {
        type: 'SET_STEM_FIELD',
        setupId: 'B',
        field,
        value: field === 'lengthMm' ? 100 : field === 'angleDeg' ? -17 : 40,
      });
      const setupB = requireSetup(next, 'B');
      expect(setupB.integratedPresetId).toBeUndefined();
      expect(setupB.bar.name).toBeUndefined();
    }

    const barEdit = apply(state, {
      type: 'SET_BAR_FIELD',
      setupId: 'B',
      field: 'reachMm',
      value: 95,
    });
    expect(requireSetup(barEdit, 'B').integratedPresetId).toBeUndefined();

    const modeEdit = apply(state, { type: 'SET_WIDTH_MODE', setupId: 'B', mode: 'oo' });
    expect(requireSetup(modeEdit, 'B').integratedPresetId).toBeUndefined();

    const handlebarPreset = apply(state, {
      type: 'APPLY_HANDLEBAR_PRESET',
      setupId: 'B',
      spec: handlebarSpec,
      name: 'Bar',
    });
    expect(requireSetup(handlebarPreset, 'B').integratedPresetId).toBeUndefined();

    const stemPreset = apply(state, {
      type: 'APPLY_STEM_PRESET',
      setupId: 'B',
      spec: stemSpec,
    });
    expect(requireSetup(stemPreset, 'B').integratedPresetId).toBeUndefined();
  });
});

describe('copy, swap and third setup lifecycle', () => {
  it('COPY_A_TO_B deep-copies A into B and leaves C untouched', () => {
    let state = createDefaultScenario();
    state = apply(state, {
      type: 'SET_STEM_FIELD',
      setupId: 'A',
      field: 'spacersMm',
      value: 30,
    });
    state = withIntegrated(state);
    state = apply(state, { type: 'ADD_THIRD_SETUP' });
    const beforeC = requireSetup(state, 'C');

    const copied = apply(state, { type: 'COPY_A_TO_B' });
    const setupA = requireSetup(copied, 'A');
    const setupB = requireSetup(copied, 'B');
    expect(setupB.id).toBe('B');
    expect(setupB.label).toBe('New');
    expect(setupB.stem).toEqual(setupA.stem);
    expect(setupB.bar).toEqual(setupA.bar);
    expect(setupB.integratedPresetId).toBe(setupA.integratedPresetId);
    expect(setupB.stem).not.toBe(setupA.stem);
    expect(setupB.bar).not.toBe(setupA.bar);
    expect(requireSetup(copied, 'C')).toEqual(beforeC);
    setupB.stem.lengthMm = 140;
    expect(requireSetup(copied, 'A').stem.lengthMm).toBe(90);
  });

  it('SWAP_A_B swaps geometry while keeping slots and flipping delta signs', () => {
    const state = withIntegrated(createDefaultScenario());
    const beforeA = computeSetup(requireSetup(state, 'A'), state.htaDeg);
    const beforeB = computeSetup(requireSetup(state, 'B'), state.htaDeg);
    const beforeDelta = computeDelta(beforeA, beforeB);

    const swapped = apply(state, { type: 'SWAP_A_B' });
    const setupA = requireSetup(swapped, 'A');
    const setupB = requireSetup(swapped, 'B');
    expect(setupA.id).toBe('A');
    expect(setupA.label).toBe('Current');
    expect(setupB.id).toBe('B');
    expect(setupB.label).toBe('New');
    expect(setupA.stem).toEqual(requireSetup(state, 'B').stem);
    expect(setupA.bar).toEqual(requireSetup(state, 'B').bar);
    expect(setupA.integratedPresetId).toBe('test-integrated');
    expect(setupB.stem).toEqual(requireSetup(state, 'A').stem);
    expect(setupB.bar).toEqual(requireSetup(state, 'A').bar);
    expect(setupB.integratedPresetId).toBeUndefined();

    const afterA = computeSetup(setupA, swapped.htaDeg);
    const afterB = computeSetup(setupB, swapped.htaDeg);
    const afterDelta = computeDelta(afterA, afterB);
    for (const key of ['clamp', 'tops', 'hoods', 'drops'] as const) {
      expect(afterDelta[key].dx).toBeCloseTo(-beforeDelta[key].dx, 6);
      expect(afterDelta[key].dy).toBeCloseTo(-beforeDelta[key].dy, 6);
      expect(afterDelta[key].dw).toBeCloseTo(-beforeDelta[key].dw, 6);
    }
  });

  it('ADD_THIRD_SETUP clones B into C and REMOVE_THIRD_SETUP pops C', () => {
    const state = withIntegrated(createDefaultScenario());
    const added = apply(state, { type: 'ADD_THIRD_SETUP' });
    expect(added.setups).toHaveLength(3);
    const setupB = requireSetup(added, 'B');
    const setupC = requireSetup(added, 'C');
    expect(setupC.id).toBe('C');
    expect(setupC.label).toBe('Option C');
    expect(setupC.stem).toEqual(setupB.stem);
    expect(setupC.bar).toEqual(setupB.bar);
    expect(setupC.integratedPresetId).toBe('test-integrated');
    expect(setupC.stem).not.toBe(setupB.stem);
    expect(setupC.bar).not.toBe(setupB.bar);

    expect(apply(added, { type: 'ADD_THIRD_SETUP' })).toBe(added);

    const removed = apply(added, { type: 'REMOVE_THIRD_SETUP' });
    expect(removed.setups.map((setup) => setup.id)).toEqual(['A', 'B']);

    expect(apply(removed, { type: 'REMOVE_THIRD_SETUP' })).toBe(removed);
  });

  it('RESET_DEFAULT returns a fresh default scenario', () => {
    const modified = apply(createDefaultScenario(), {
      type: 'SET_HTA',
      value: 73,
    });
    const reset = apply(modified, { type: 'RESET_DEFAULT' });
    expect(reset.htaDeg).toBe(70.5);
    expect(reset).toEqual(createDefaultScenario());
    expect(reset).not.toBe(modified);
  });

  it('LOAD_STATE clones valid states and ignores invalid ones', () => {
    const source = createDefaultScenario();
    const loaded = apply(source, { type: 'LOAD_STATE', state: source });
    expect(loaded).toEqual(createDefaultScenario());
    expect(loaded).not.toBe(source);
    expect(loaded.setups[0]).not.toBe(source.setups[0]);

    const state = createDefaultScenario();
    const invalidVersion = { ...createDefaultScenario(), version: 2 } as unknown as ComparisonState;
    expect(apply(state, { type: 'LOAD_STATE', state: invalidVersion })).toBe(state);

    const tooFew = { ...createDefaultScenario(), setups: [state.setups[0] as CockpitSetup] };
    expect(apply(state, { type: 'LOAD_STATE', state: tooFew })).toBe(state);

    const outOfRange: ComparisonState = createDefaultScenario();
    const first = outOfRange.setups[0];
    if (first) first.stem.lengthMm = 10;
    expect(apply(state, { type: 'LOAD_STATE', state: outOfRange })).toBe(state);

    const badHta = { ...createDefaultScenario(), htaDeg: Number.NaN };
    expect(apply(state, { type: 'LOAD_STATE', state: badHta })).toBe(state);
  });

  it('SET_BAR_FIELD backsweepDeg accepts forward sweep, normalizes -0, and clamps to [-10, +15]', () => {
    let state = createDefaultScenario();
    state = apply(state, { type: 'SET_BAR_FIELD', setupId: 'B', field: 'backsweepDeg', value: -4 });
    expect(requireSetup(state, 'B').bar.backsweepDeg).toBe(-4);

    state = apply(state, { type: 'SET_BAR_FIELD', setupId: 'B', field: 'backsweepDeg', value: -15 });
    expect(requireSetup(state, 'B').bar.backsweepDeg).toBe(-10);

    state = apply(state, { type: 'SET_BAR_FIELD', setupId: 'B', field: 'backsweepDeg', value: 20 });
    expect(requireSetup(state, 'B').bar.backsweepDeg).toBe(15);

    state = apply(state, { type: 'SET_BAR_FIELD', setupId: 'B', field: 'backsweepDeg', value: -0 });
    expect(Object.is(requireSetup(state, 'B').bar.backsweepDeg, 0)).toBe(true);
  });
});

describe('deriveComparison selector', () => {
  it('derives TC6 kinematics, delta and summary for the default scenario', () => {
    const result = deriveComparison(createDefaultScenario());
    expect(result.kinematics).toHaveLength(2);
    expect(result.comparisons).toHaveLength(1);
    const comparison = result.comparisons[0];
    if (!comparison) throw new Error('missing comparison');
    expect(comparison.setupId).toBe('B');
    expect(comparison.setupIndex).toBe(1);
    expect(comparison.label).toBe('B vs A');
    expect(comparison.summary).toBe('Hoods move 12 mm longer and 17 mm lower.');
    expect(comparison.delta.hoods.dx).toBeCloseTo(12.3915, 3);
    expect(comparison.delta.hoods.dy).toBeCloseTo(-16.6481, 3);
  });

  it('computes both B vs A and C vs A against baseline A', () => {
    let state = createDefaultScenario();
    state = apply(state, {
      type: 'SET_STEM_FIELD',
      setupId: 'B',
      field: 'spacersMm',
      value: 30,
    });
    state = apply(state, { type: 'ADD_THIRD_SETUP' });
    state = apply(state, { type: 'SET_STEM_FIELD', setupId: 'C', field: 'lengthMm', value: 70 });
    const result = deriveComparison(state);
    expect(result.comparisons.map((item) => item.label)).toEqual(['B vs A', 'C vs A']);
    expect(result.comparisons[1]?.setupId).toBe('C');
    const cComparison = result.comparisons[1];
    const aKinematics = result.kinematics[0];
    const cKinematics = result.kinematics[2];
    if (!cComparison || !aKinematics || !cKinematics) throw new Error('missing data');
    expect(cComparison.delta.clamp.dx).toBeCloseTo(
      cKinematics.clamp.x - aKinematics.clamp.x,
      6,
    );
  });
});

describe('two-bike BB-aligned reducer actions and invariants', () => {
  it('ENABLE_SECOND_BIKE adds Setup C, sets frames, updates Bike 1 HTA, and derives TC7 deltas', () => {
    const base = createDefaultScenario();
    const enabled = apply(base, {
      type: 'ENABLE_SECOND_BIKE',
      bike1: { name: '  Propain Terrel CF (Size M)  ', stackMm: 583, reachMm: 405, htaDeg: 70.5 },
      bike2: { name: '2020 Fuji Jari Carbon 1.1 (Size 56)', stackMm: 592, reachMm: 379, htaDeg: 72 },
      setupC: {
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
      },
    });

    expect(enabled.version).toBe(1);
    expect(enabled.htaDeg).toBe(70.5);
    expect(enabled.setups).toHaveLength(3);
    expect(enabled.frames).toEqual({
      bike1: { name: 'Propain Terrel CF (Size M)', stackMm: 583, reachMm: 405 },
      bike2: { name: '2020 Fuji Jari Carbon 1.1 (Size 56)', stackMm: 592, reachMm: 379, htaDeg: 72 },
    });
    expect(requireSetup(enabled, 'C').label).toBe('2020 Fuji Jari Carbon 1.1 (Size 56)');

    const derived = deriveComparison(enabled);
    expect(derived.comparisons[0]?.delta.hoods.dx).toBeCloseTo(12.3915, 3);
    expect(derived.comparisons[1]?.delta.hoods.dx).toBeCloseTo(-9.7069, 3);
    expect(derived.comparisons[1]?.delta.hoods.dy).toBeCloseTo(9.1177, 3);
  });

  it('upgrades legacy same-bike Option C in-place when ENABLE_SECOND_BIKE omits setupC', () => {
    let state = apply(createDefaultScenario(), { type: 'ADD_THIRD_SETUP' });
    state = apply(state, { type: 'SET_STEM_FIELD', setupId: 'C', field: 'lengthMm', value: 120 });
    const upgraded = apply(state, {
      type: 'ENABLE_SECOND_BIKE',
      bike1: { stackMm: 583, reachMm: 405, htaDeg: 70.5 },
      bike2: { name: 'Road Bike', stackMm: 572, reachMm: 393, htaDeg: 73.5 },
    });
    expect(requireSetup(upgraded, 'C').stem.lengthMm).toBe(120);
    expect(requireSetup(upgraded, 'C').label).toBe('Road Bike');
    expect(upgraded.frames?.bike2.htaDeg).toBe(73.5);
  });

  it('UPDATE_BIKE1_FRAME and UPDATE_BIKE2_FRAME clamp values and keep Bike 1 HTA in sync', () => {
    let state = apply(createDefaultScenario(), {
      type: 'ENABLE_SECOND_BIKE',
      bike1: { name: 'Terrel', stackMm: 583, reachMm: 405, htaDeg: 70.5 },
      bike2: { name: 'Jari', stackMm: 592, reachMm: 379, htaDeg: 72 },
    });

    state = apply(state, {
      type: 'UPDATE_BIKE1_FRAME',
      frame: { name: 'Terrel Custom', stackMm: 999, reachMm: 100, htaDeg: 71.5 },
    });
    expect(state.htaDeg).toBe(71.5);
    expect(state.frames?.bike1).toEqual({ name: 'Terrel Custom', stackMm: 700, reachMm: 300 });

    state = apply(state, {
      type: 'UPDATE_BIKE2_FRAME',
      frame: { name: '', stackMm: 572, reachMm: 393, htaDeg: 73.5 },
    });
    expect(state.frames?.bike2).toEqual({ stackMm: 572, reachMm: 393, htaDeg: 73.5 });
    expect(requireSetup(state, 'C').label).toBe('Bike 2');
  });

  it('REMOVE_SECOND_BIKE and REMOVE_THIRD_SETUP both clear frames and Setup C cleanly', () => {
    const enabled = apply(createDefaultScenario(), {
      type: 'ENABLE_SECOND_BIKE',
      bike1: { stackMm: 583, reachMm: 405, htaDeg: 70.5 },
      bike2: { stackMm: 592, reachMm: 379, htaDeg: 72 },
    });

    const removed = apply(enabled, { type: 'REMOVE_SECOND_BIKE' });
    expect(removed.frames).toBeUndefined();
    expect(removed.setups.map((s) => s.id)).toEqual(['A', 'B']);

    const removedViaThird = apply(enabled, { type: 'REMOVE_THIRD_SETUP' });
    expect(removedViaThird.frames).toBeUndefined();
    expect(removedViaThird.setups.map((s) => s.id)).toEqual(['A', 'B']);
  });

  it('LOAD_STATE deep-clones frames and rejects frames with only 2 setups', () => {
    const enabled = apply(createDefaultScenario(), {
      type: 'ENABLE_SECOND_BIKE',
      bike1: { name: 'Terrel', stackMm: 583, reachMm: 405, htaDeg: 70.5 },
      bike2: { name: 'Jari', stackMm: 592, reachMm: 379, htaDeg: 72 },
    });
    const loaded = apply(createDefaultScenario(), { type: 'LOAD_STATE', state: enabled });
    expect(loaded.frames).toEqual(enabled.frames);
    expect(loaded.frames).not.toBe(enabled.frames);
    expect(loaded.frames?.bike1).not.toBe(enabled.frames?.bike1);

    const invalidTwoSetupFrames: ComparisonState = {
      ...createDefaultScenario(),
      frames: enabled.frames,
    };
    const base = createDefaultScenario();
    expect(apply(base, { type: 'LOAD_STATE', state: invalidTwoSetupFrames })).toBe(base);
  });
});

describe('lever / hood reach offset reducer actions', () => {
  it('sets, clamps, omits on 0, ignores non-finite, and preserves integrated cockpits', () => {
    let state = withIntegrated(createDefaultScenario());
    expect(requireSetup(state, 'B').hoodOffsetMm).toBeUndefined();

    state = apply(state, { type: 'SET_HOOD_OFFSET', setupId: 'B', value: 15 });
    expect(requireSetup(state, 'B').hoodOffsetMm).toBe(15);
    expect(requireSetup(state, 'B').integratedPresetId).toBe('test-integrated');

    const clampedHigh = apply(state, { type: 'SET_HOOD_OFFSET', setupId: 'B', value: 99 });
    expect(requireSetup(clampedHigh, 'B').hoodOffsetMm).toBe(20);

    const clampedZero = apply(state, { type: 'SET_HOOD_OFFSET', setupId: 'B', value: -5 });
    expect(requireSetup(clampedZero, 'B').hoodOffsetMm).toBeUndefined();
    expect('hoodOffsetMm' in requireSetup(clampedZero, 'B')).toBe(false);

    expect(apply(state, { type: 'SET_HOOD_OFFSET', setupId: 'B', value: Number.NaN })).toBe(state);
    expect(apply(state, { type: 'SET_HOOD_OFFSET', setupId: 'B', value: 15 })).toBe(state);
  });

  it('preserves hoodOffsetMm across bar/cockpit presets, COPY_A_TO_B, SWAP_A_B, ADD_THIRD_SETUP, and ENABLE_SECOND_BIKE', () => {
    let state = createDefaultScenario();
    state = apply(state, { type: 'SET_HOOD_OFFSET', setupId: 'A', value: 8 });
    state = apply(state, { type: 'SET_HOOD_OFFSET', setupId: 'B', value: 15 });

    // Applying a handlebar preset preserves lever offset
    state = apply(state, {
      type: 'APPLY_HANDLEBAR_PRESET',
      setupId: 'A',
      name: 'PRO PLT 38',
      spec: {
        widthMm: 380,
        widthMode: 'hood-cc',
        reachMm: 75,
        dropMm: 128,
        riseMm: 0,
        flareDeg: 0,
        backsweepDeg: 0,
      },
    });
    expect(requireSetup(state, 'A').hoodOffsetMm).toBe(8);

    // Applying an integrated cockpit preset preserves lever offset
    state = apply(state, {
      type: 'APPLY_COCKPIT_PRESET',
      setupId: 'B',
      presetId: 'test-integrated',
      name: 'Test Integrated',
      stem: { lengthMm: 100, angleDeg: -6, clampStackMm: 40 },
      bar: {
        widthMm: 420,
        widthMode: 'hood-cc',
        reachMm: 70,
        dropMm: 115,
        riseMm: 0,
        flareDeg: 5,
        backsweepDeg: 0,
      },
    });
    expect(requireSetup(state, 'B').hoodOffsetMm).toBe(15);

    const swapped = apply(state, { type: 'SWAP_A_B' });
    expect(requireSetup(swapped, 'A').hoodOffsetMm).toBe(15);
    expect(requireSetup(swapped, 'B').hoodOffsetMm).toBe(8);

    const copied = apply(state, { type: 'COPY_A_TO_B' });
    expect(requireSetup(copied, 'B').hoodOffsetMm).toBe(8);

    const withThird = apply(state, { type: 'ADD_THIRD_SETUP' });
    expect(requireSetup(withThird, 'C').hoodOffsetMm).toBe(15);

    const withBike2 = apply(state, {
      type: 'ENABLE_SECOND_BIKE',
      bike1: { stackMm: 583, reachMm: 405, htaDeg: 70.5 },
      bike2: { name: 'Fuji', stackMm: 592, reachMm: 379, htaDeg: 72 },
      setupC: {
        stem: requireSetup(state, 'B').stem,
        bar: requireSetup(state, 'B').bar,
        hoodOffsetMm: 12,
      },
    });
    expect(requireSetup(withBike2, 'C').hoodOffsetMm).toBe(12);
    const loaded = apply(createDefaultScenario(), { type: 'LOAD_STATE', state: withBike2 });
    expect(requireSetup(loaded, 'A').hoodOffsetMm).toBe(8);
    expect(requireSetup(loaded, 'C').hoodOffsetMm).toBe(12);
  });
});
