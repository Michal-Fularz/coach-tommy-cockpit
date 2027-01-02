import { computeComparisonKinematics, computeDelta } from '../core/kinematics';
import { summarizeDelta } from '../core/summary';
import { RANGES } from '../core/types';
import {
  cloneBikeFrames,
  isValidComparisonState,
  MAX_BIKE_NAME_LENGTH,
} from '../core/validation';
import type {
  BarGeometry,
  BarNumericField,
  BikeFrames,
  CockpitSetup,
  ComparisonState,
  DeltaResult,
  HandlebarSpec,
  NumericRange,
  PrimaryBikeFrame,
  SecondaryBikeFrame,
  SetupId,
  SetupKinematics,
  StemField,
  StemFitGeometry,
  StemSpec,
  WidthMode,
} from '../core/types';
import { createDefaultScenario, SETUP_VISUALS } from '../data/defaultScenario';

export interface ApplyHandlebarPresetAction {
  type: 'APPLY_HANDLEBAR_PRESET';
  setupId: SetupId;
  spec: BarGeometry;
  name?: string;
}

export interface ApplyStemPresetAction {
  type: 'APPLY_STEM_PRESET';
  setupId: SetupId;
  spec: StemFitGeometry;
}

export interface ApplyCockpitPresetAction {
  type: 'APPLY_COCKPIT_PRESET';
  setupId: SetupId;
  presetId: string;
  stem: StemFitGeometry;
  bar: BarGeometry;
  name?: string;
}

export interface EnableSecondBikeAction {
  type: 'ENABLE_SECOND_BIKE';
  bike1: PrimaryBikeFrame & { htaDeg: number };
  bike2: SecondaryBikeFrame;
  setupC?: {
    stem: StemSpec;
    bar: HandlebarSpec;
    integratedPresetId?: string;
    hoodOffsetMm?: number;
  };
}

export interface UpdateBike1FrameAction {
  type: 'UPDATE_BIKE1_FRAME';
  frame: PrimaryBikeFrame & { htaDeg: number };
}

export interface UpdateBike2FrameAction {
  type: 'UPDATE_BIKE2_FRAME';
  frame: SecondaryBikeFrame;
}

export type ComparisonAction =
  | { type: 'SET_HTA'; value: number }
  | { type: 'SET_WIDTH_MODE'; setupId: SetupId; mode: WidthMode }
  | { type: 'SET_STEM_FIELD'; setupId: SetupId; field: StemField; value: number }
  | { type: 'SET_BAR_FIELD'; setupId: SetupId; field: BarNumericField; value: number }
  | { type: 'SET_HOOD_OFFSET'; setupId: SetupId; value: number }
  | ApplyHandlebarPresetAction
  | ApplyStemPresetAction
  | ApplyCockpitPresetAction
  | { type: 'COPY_A_TO_B' }
  | { type: 'SWAP_A_B' }
  | { type: 'ADD_THIRD_SETUP' }
  | { type: 'REMOVE_THIRD_SETUP' }
  | EnableSecondBikeAction
  | UpdateBike1FrameAction
  | UpdateBike2FrameAction
  | { type: 'REMOVE_SECOND_BIKE' }
  | { type: 'RESET_DEFAULT' }
  | { type: 'LOAD_STATE'; state: ComparisonState };

export interface DerivedComparison {
  setupIndex: number;
  setupId: SetupId;
  label: string;
  delta: DeltaResult;
  summary: string;
}

export interface DerivedComparisonData {
  kinematics: SetupKinematics[];
  comparisons: DerivedComparison[];
}

function clampValue(value: number, range: NumericRange): number | null {
  if (!Number.isFinite(value)) return null;
  const clamped = Math.min(range.max, Math.max(range.min, value));
  return Object.is(clamped, -0) ? 0 : clamped;
}

function cloneSetup(setup: CockpitSetup): CockpitSetup {
  return {
    id: setup.id,
    label: setup.label,
    stem: { ...setup.stem },
    bar: { ...setup.bar },
    ...(setup.integratedPresetId ? { integratedPresetId: setup.integratedPresetId } : {}),
    ...(setup.hoodOffsetMm ? { hoodOffsetMm: setup.hoodOffsetMm } : {}),
  };
}

function sanitizeBikeName(name: string | undefined): string | undefined {
  if (name === undefined) return undefined;
  const trimmed = name.trim();
  if (trimmed.length === 0) return undefined;
  return trimmed.slice(0, MAX_BIKE_NAME_LENGTH);
}

function cloneState(state: ComparisonState): ComparisonState {
  return {
    version: 1,
    htaDeg: state.htaDeg,
    setups: state.setups.map(cloneSetup),
    ...(state.frames ? { frames: cloneBikeFrames(state.frames) } : {}),
  };
}

function updateSetup(
  state: ComparisonState,
  setupId: SetupId,
  updater: (setup: CockpitSetup) => CockpitSetup,
): ComparisonState {
  let changed = false;
  const setups = state.setups.map((setup) => {
    if (setup.id !== setupId) return setup;
    const next = updater(setup);
    if (next !== setup) changed = true;
    return next;
  });
  if (!changed) return state;
  return { ...state, setups };
}

function withoutIntegrated(setup: CockpitSetup): CockpitSetup {
  const { integratedPresetId: _removed, ...rest } = setup;
  void _removed;
  return rest;
}

function withoutBarName(setup: CockpitSetup): CockpitSetup {
  const { name: _name, ...barRest } = setup.bar;
  void _name;
  return { ...setup, bar: barRest };
}

function detachIntegrated(setup: CockpitSetup): CockpitSetup {
  if (!setup.integratedPresetId) return setup;
  return withoutBarName(withoutIntegrated(setup));
}

export function comparisonReducer(
  state: ComparisonState,
  action: ComparisonAction,
): ComparisonState {
  switch (action.type) {
    case 'SET_HTA': {
      const value = clampValue(action.value, RANGES.htaDeg);
      if (value === null || value === state.htaDeg) return state;
      return { ...state, htaDeg: value };
    }
    case 'SET_WIDTH_MODE': {
      return updateSetup(state, action.setupId, (setup) => {
        if (setup.bar.widthMode === action.mode) return setup;
        const detached = detachIntegrated(setup);
        const { name: _name, ...barRest } = detached.bar;
        void _name;
        return { ...detached, bar: { ...barRest, widthMode: action.mode } };
      });
    }
    case 'SET_STEM_FIELD': {
      const range = RANGES.stem[action.field];
      const value = clampValue(action.value, range);
      if (value === null) return state;
      return updateSetup(state, action.setupId, (setup) => {
        if (setup.stem[action.field] === value) return setup;
        const keepsIntegrated = action.field === 'spacersMm' || action.field === 'dustCapMm';
        const next = keepsIntegrated ? setup : detachIntegrated(setup);
        return { ...next, stem: { ...next.stem, [action.field]: value } };
      });
    }
    case 'SET_BAR_FIELD': {
      const range = RANGES.bar[action.field];
      const value = clampValue(action.value, range);
      if (value === null) return state;
      return updateSetup(state, action.setupId, (setup) => {
        if (setup.bar[action.field] === value) return setup;
        const detached = detachIntegrated(setup);
        const { name: _name, ...barRest } = detached.bar;
        void _name;
        return { ...detached, bar: { ...barRest, [action.field]: value } };
      });
    }
    case 'SET_HOOD_OFFSET': {
      const value = clampValue(action.value, RANGES.hoodOffsetMm);
      if (value === null) return state;
      return updateSetup(state, action.setupId, (setup) => {
        const current = setup.hoodOffsetMm ?? 0;
        if (current === value) return setup;
        if (value === 0) {
          const { hoodOffsetMm: _removed, ...rest } = setup;
          void _removed;
          return rest;
        }
        return { ...setup, hoodOffsetMm: value };
      });
    }
    case 'APPLY_HANDLEBAR_PRESET': {
      return updateSetup(state, action.setupId, (setup) => {
        const detached = withoutIntegrated(setup);
        const bar: CockpitSetup['bar'] = {
          ...action.spec,
          ...(action.name ? { name: action.name } : {}),
        };
        return { ...detached, bar };
      });
    }
    case 'APPLY_STEM_PRESET': {
      return updateSetup(state, action.setupId, (setup) => {
        const detached = detachIntegrated(setup);
        return {
          ...detached,
          stem: {
            ...detached.stem,
            lengthMm: action.spec.lengthMm,
            angleDeg: action.spec.angleDeg,
            clampStackMm: action.spec.clampStackMm,
          },
        };
      });
    }
    case 'APPLY_COCKPIT_PRESET': {
      return updateSetup(state, action.setupId, (setup) => {
        const bar: CockpitSetup['bar'] = {
          ...action.bar,
          ...(action.name ? { name: action.name } : {}),
        };
        return {
          ...setup,
          stem: {
            ...setup.stem,
            lengthMm: action.stem.lengthMm,
            angleDeg: action.stem.angleDeg,
            clampStackMm: action.stem.clampStackMm,
          },
          bar,
          integratedPresetId: action.presetId,
        };
      });
    }
    case 'COPY_A_TO_B': {
      const setupA = state.setups.find((setup) => setup.id === 'A');
      if (!setupA) return state;
      return updateSetup(state, 'B', (setupB) => ({
        id: setupB.id,
        label: setupB.label,
        stem: { ...setupA.stem },
        bar: { ...setupA.bar },
        ...(setupA.integratedPresetId
          ? { integratedPresetId: setupA.integratedPresetId }
          : {}),
        ...(setupA.hoodOffsetMm ? { hoodOffsetMm: setupA.hoodOffsetMm } : {}),
      }));
    }
    case 'SWAP_A_B': {
      const setupA = state.setups.find((setup) => setup.id === 'A');
      const setupB = state.setups.find((setup) => setup.id === 'B');
      if (!setupA || !setupB) return state;
      return {
        ...state,
        setups: state.setups.map((setup) => {
          if (setup.id === 'A') {
            return {
              id: 'A',
              label: setupA.label,
              stem: { ...setupB.stem },
              bar: { ...setupB.bar },
              ...(setupB.integratedPresetId
                ? { integratedPresetId: setupB.integratedPresetId }
                : {}),
              ...(setupB.hoodOffsetMm ? { hoodOffsetMm: setupB.hoodOffsetMm } : {}),
            };
          }
          if (setup.id === 'B') {
            return {
              id: 'B',
              label: setupB.label,
              stem: { ...setupA.stem },
              bar: { ...setupA.bar },
              ...(setupA.integratedPresetId
                ? { integratedPresetId: setupA.integratedPresetId }
                : {}),
              ...(setupA.hoodOffsetMm ? { hoodOffsetMm: setupA.hoodOffsetMm } : {}),
            };
          }
          return setup;
        }),
      };
    }
    case 'ADD_THIRD_SETUP': {
      if (state.setups.length !== 2) return state;
      const setupB = state.setups.find((setup) => setup.id === 'B') ?? state.setups[1];
      if (!setupB) return state;
      const setupC: CockpitSetup = {
        id: 'C',
        label: SETUP_VISUALS.C.defaultLabel,
        stem: { ...setupB.stem },
        bar: { ...setupB.bar },
        ...(setupB.integratedPresetId
          ? { integratedPresetId: setupB.integratedPresetId }
          : {}),
        ...(setupB.hoodOffsetMm ? { hoodOffsetMm: setupB.hoodOffsetMm } : {}),
      };
      return { ...state, setups: [...state.setups, setupC] };
    }
    case 'REMOVE_THIRD_SETUP': {
      if (state.setups.length <= 2 && !state.frames) return state;
      const { frames: _frames, ...rest } = state;
      void _frames;
      return { ...rest, setups: state.setups.slice(0, 2) };
    }
    case 'ENABLE_SECOND_BIKE': {
      const bike1Stack = clampValue(action.bike1.stackMm, RANGES.frame.stackMm);
      const bike1Reach = clampValue(action.bike1.reachMm, RANGES.frame.reachMm);
      const bike1Hta = clampValue(action.bike1.htaDeg, RANGES.htaDeg);
      const bike2Stack = clampValue(action.bike2.stackMm, RANGES.frame.stackMm);
      const bike2Reach = clampValue(action.bike2.reachMm, RANGES.frame.reachMm);
      const bike2Hta = clampValue(action.bike2.htaDeg, RANGES.htaDeg);
      if (
        bike1Stack === null ||
        bike1Reach === null ||
        bike1Hta === null ||
        bike2Stack === null ||
        bike2Reach === null ||
        bike2Hta === null
      ) {
        return state;
      }

      const bike1Name = sanitizeBikeName(action.bike1.name);
      const bike2Name = sanitizeBikeName(action.bike2.name);
      const existingC = state.setups.find((setup) => setup.id === 'C');
      const fallbackSetup = state.setups.find((setup) => setup.id === 'B') ?? state.setups[1];
      if (!existingC && !fallbackSetup && !action.setupC) return state;

      const sourceC = action.setupC ?? existingC ?? fallbackSetup;
      if (!sourceC) return state;

      const setupC: CockpitSetup = {
        id: 'C',
        label: bike2Name ?? 'Bike 2',
        stem: { ...sourceC.stem },
        bar: { ...sourceC.bar },
        ...(sourceC.integratedPresetId
          ? { integratedPresetId: sourceC.integratedPresetId }
          : {}),
        ...(sourceC.hoodOffsetMm ? { hoodOffsetMm: sourceC.hoodOffsetMm } : {}),
      };

      const nextSetups = [...state.setups.slice(0, 2), setupC];
      const frames: BikeFrames = {
        bike1: {
          ...(bike1Name ? { name: bike1Name } : {}),
          stackMm: bike1Stack,
          reachMm: bike1Reach,
        },
        bike2: {
          ...(bike2Name ? { name: bike2Name } : {}),
          stackMm: bike2Stack,
          reachMm: bike2Reach,
          htaDeg: bike2Hta,
        },
      };

      return {
        version: 1,
        htaDeg: bike1Hta,
        setups: nextSetups,
        frames,
      };
    }
    case 'UPDATE_BIKE1_FRAME': {
      if (!state.frames) return state;
      const stackMm = clampValue(action.frame.stackMm, RANGES.frame.stackMm);
      const reachMm = clampValue(action.frame.reachMm, RANGES.frame.reachMm);
      const htaDeg = clampValue(action.frame.htaDeg, RANGES.htaDeg);
      if (stackMm === null || reachMm === null || htaDeg === null) return state;
      const name = sanitizeBikeName(action.frame.name);
      return {
        ...state,
        htaDeg,
        frames: {
          bike1: {
            ...(name ? { name } : {}),
            stackMm,
            reachMm,
          },
          bike2: { ...state.frames.bike2 },
        },
      };
    }
    case 'UPDATE_BIKE2_FRAME': {
      if (!state.frames) return state;
      const stackMm = clampValue(action.frame.stackMm, RANGES.frame.stackMm);
      const reachMm = clampValue(action.frame.reachMm, RANGES.frame.reachMm);
      const htaDeg = clampValue(action.frame.htaDeg, RANGES.htaDeg);
      if (stackMm === null || reachMm === null || htaDeg === null) return state;
      const name = sanitizeBikeName(action.frame.name);
      const label = name ?? 'Bike 2';
      return {
        ...state,
        setups: state.setups.map((setup) =>
          setup.id === 'C' ? { ...setup, label } : setup,
        ),
        frames: {
          bike1: { ...state.frames.bike1 },
          bike2: {
            ...(name ? { name } : {}),
            stackMm,
            reachMm,
            htaDeg,
          },
        },
      };
    }
    case 'REMOVE_SECOND_BIKE': {
      if (!state.frames && state.setups.length <= 2) return state;
      const { frames: _frames, ...rest } = state;
      void _frames;
      return { ...rest, setups: state.setups.slice(0, 2) };
    }
    case 'RESET_DEFAULT':
      return createDefaultScenario();
    case 'LOAD_STATE': {
      if (!isValidComparisonState(action.state)) return state;
      return cloneState(action.state);
    }
    default:
      return state;
  }
}

export function getSetupById(state: ComparisonState, id: SetupId): CockpitSetup | undefined {
  return state.setups.find((setup) => setup.id === id);
}

export function deriveComparison(state: ComparisonState): DerivedComparisonData {
  const kinematics = computeComparisonKinematics(state);
  const baseline = kinematics[0];
  const comparisons: DerivedComparison[] = [];
  if (baseline) {
    state.setups.forEach((setup, index) => {
      if (index === 0) return;
      const other = kinematics[index];
      if (!other) return;
      const delta = computeDelta(baseline, other);
      comparisons.push({
        setupIndex: index,
        setupId: setup.id,
        label: `${setup.id} vs A`,
        delta,
        summary: summarizeDelta(delta),
      });
    });
  }
  return { kinematics, comparisons };
}
