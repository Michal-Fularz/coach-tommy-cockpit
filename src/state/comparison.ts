import { computeDelta, computeSetup } from '../core/kinematics';
import { summarizeDelta } from '../core/summary';
import { RANGES } from '../core/types';
import { isValidComparisonState } from '../core/validation';
import type {
  BarGeometry,
  BarNumericField,
  CockpitSetup,
  ComparisonState,
  DeltaResult,
  NumericRange,
  SetupId,
  SetupKinematics,
  StemField,
  StemFitGeometry,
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

export type ComparisonAction =
  | { type: 'SET_HTA'; value: number }
  | { type: 'SET_WIDTH_MODE'; setupId: SetupId; mode: WidthMode }
  | { type: 'SET_STEM_FIELD'; setupId: SetupId; field: StemField; value: number }
  | { type: 'SET_BAR_FIELD'; setupId: SetupId; field: BarNumericField; value: number }
  | ApplyHandlebarPresetAction
  | ApplyStemPresetAction
  | ApplyCockpitPresetAction
  | { type: 'COPY_A_TO_B' }
  | { type: 'SWAP_A_B' }
  | { type: 'ADD_THIRD_SETUP' }
  | { type: 'REMOVE_THIRD_SETUP' }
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
  return Math.min(range.max, Math.max(range.min, value));
}

function cloneSetup(setup: CockpitSetup): CockpitSetup {
  return {
    id: setup.id,
    label: setup.label,
    stem: { ...setup.stem },
    bar: { ...setup.bar },
    ...(setup.integratedPresetId ? { integratedPresetId: setup.integratedPresetId } : {}),
  };
}

function cloneState(state: ComparisonState): ComparisonState {
  return {
    version: 1,
    htaDeg: state.htaDeg,
    setups: state.setups.map(cloneSetup),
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
    changed = true;
    return updater(setup);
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
      };
      return { ...state, setups: [...state.setups, setupC] };
    }
    case 'REMOVE_THIRD_SETUP': {
      if (state.setups.length <= 2) return state;
      return { ...state, setups: state.setups.slice(0, 2) };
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
  const kinematics = state.setups.map((setup) => computeSetup(setup, state.htaDeg));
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
