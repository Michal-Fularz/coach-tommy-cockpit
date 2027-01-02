import { RANGES } from './types';
import type {
  BarGeometry,
  BikeFrames,
  CockpitSetup,
  ComparisonState,
  HandlebarSpec,
  NumericRange,
  PrimaryBikeFrame,
  SavedComparison,
  SecondaryBikeFrame,
  StemFitGeometry,
  StemSpec,
  UserPreset,
  WidthMode,
} from './types';

export const MAX_BIKE_NAME_LENGTH = 40;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function inRange(value: unknown, range: NumericRange): value is number {
  return isFiniteNumber(value) && value >= range.min && value <= range.max;
}

export function isValidWidthMode(value: unknown): value is WidthMode {
  return value === 'hood-cc' || value === 'oo' || value === 'drop-cc';
}

export function isValidStemSpec(value: unknown): value is StemSpec {
  if (!isRecord(value)) return false;
  return (
    inRange(value.lengthMm, RANGES.stem.lengthMm) &&
    inRange(value.angleDeg, RANGES.stem.angleDeg) &&
    inRange(value.spacersMm, RANGES.stem.spacersMm) &&
    inRange(value.dustCapMm, RANGES.stem.dustCapMm) &&
    inRange(value.clampStackMm, RANGES.stem.clampStackMm)
  );
}

export function isValidStemFitGeometry(value: unknown): value is StemFitGeometry {
  if (!isRecord(value)) return false;
  return (
    inRange(value.lengthMm, RANGES.stem.lengthMm) &&
    inRange(value.angleDeg, RANGES.stem.angleDeg) &&
    inRange(value.clampStackMm, RANGES.stem.clampStackMm)
  );
}

export function isValidBarGeometry(value: unknown): value is BarGeometry {
  if (!isRecord(value)) return false;
  return (
    inRange(value.widthMm, RANGES.bar.widthMm) &&
    isValidWidthMode(value.widthMode) &&
    inRange(value.reachMm, RANGES.bar.reachMm) &&
    inRange(value.dropMm, RANGES.bar.dropMm) &&
    inRange(value.riseMm, RANGES.bar.riseMm) &&
    inRange(value.flareDeg, RANGES.bar.flareDeg) &&
    inRange(value.backsweepDeg, RANGES.bar.backsweepDeg)
  );
}

export function isValidHandlebarSpec(value: unknown): value is HandlebarSpec {
  if (!isValidBarGeometry(value)) return false;
  const record = value as Record<string, unknown>;
  if (record.name !== undefined && typeof record.name !== 'string') return false;
  return true;
}

function isValidLabel(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 60;
}

export function isValidSetup(value: unknown): value is CockpitSetup {
  if (!isRecord(value)) return false;
  if (value.id !== 'A' && value.id !== 'B' && value.id !== 'C') return false;
  if (!isValidLabel(value.label)) return false;
  if (!isValidStemSpec(value.stem)) return false;
  if (!isValidHandlebarSpec(value.bar)) return false;
  if (value.integratedPresetId !== undefined && typeof value.integratedPresetId !== 'string') {
    return false;
  }
  if (value.hoodOffsetMm !== undefined && !inRange(value.hoodOffsetMm, RANGES.hoodOffsetMm)) {
    return false;
  }
  return true;
}

function isValidBikeName(value: unknown): value is string | undefined {
  if (value === undefined) return true;
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_BIKE_NAME_LENGTH && trimmed === value;
}

export function cloneBikeFrames(frames: BikeFrames): BikeFrames {
  return {
    bike1: {
      ...(frames.bike1.name !== undefined ? { name: frames.bike1.name } : {}),
      stackMm: frames.bike1.stackMm,
      reachMm: frames.bike1.reachMm,
    },
    bike2: {
      ...(frames.bike2.name !== undefined ? { name: frames.bike2.name } : {}),
      stackMm: frames.bike2.stackMm,
      reachMm: frames.bike2.reachMm,
      htaDeg: frames.bike2.htaDeg,
    },
  };
}

export function isValidPrimaryBikeFrame(value: unknown): value is PrimaryBikeFrame {
  if (!isRecord(value)) return false;
  return (
    isValidBikeName(value.name) &&
    inRange(value.stackMm, RANGES.frame.stackMm) &&
    inRange(value.reachMm, RANGES.frame.reachMm)
  );
}

export function isValidSecondaryBikeFrame(value: unknown): value is SecondaryBikeFrame {
  if (!isValidPrimaryBikeFrame(value)) return false;
  const record = value as unknown as Record<string, unknown>;
  return inRange(record.htaDeg, RANGES.htaDeg);
}

export function isValidBikeFrames(value: unknown): value is BikeFrames {
  if (!isRecord(value)) return false;
  return isValidPrimaryBikeFrame(value.bike1) && isValidSecondaryBikeFrame(value.bike2);
}

export function isValidComparisonState(value: unknown): value is ComparisonState {
  if (!isRecord(value)) return false;
  if (value.version !== 1) return false;
  if (!inRange(value.htaDeg, RANGES.htaDeg)) return false;
  if (!Array.isArray(value.setups)) return false;
  if (value.setups.length < 2 || value.setups.length > 3) return false;
  if (!value.setups.every(isValidSetup)) return false;
  const ids = value.setups.map((setup) => (setup as CockpitSetup).id);
  if (ids[0] !== 'A' || ids[1] !== 'B') return false;
  if (ids.length === 3 && ids[2] !== 'C') return false;
  if (value.frames !== undefined) {
    if (!isValidBikeFrames(value.frames)) return false;
    if (value.setups.length !== 3) return false;
  }
  return true;
}

const USER_PRESET_ID_RE = /^user-[a-z0-9-]+$/;
const SAVED_COMPARISON_ID_RE = /^comp-[a-z0-9-]+$/;
const ISO_TIMESTAMP_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

export function isIsoTimestamp(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    ISO_TIMESTAMP_RE.test(value) &&
    !Number.isNaN(Date.parse(value))
  );
}

export function isValidUserPreset(value: unknown): value is UserPreset {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || !USER_PRESET_ID_RE.test(value.id)) return false;
  if (typeof value.name !== 'string') return false;
  const trimmed = value.name.trim();
  if (trimmed.length === 0 || trimmed.length > 60 || trimmed !== value.name) return false;
  if (!isIsoTimestamp(value.savedAt)) return false;
  if (value.kind === 'handlebar') return isValidBarGeometry(value.spec);
  if (value.kind === 'stem') return isValidStemFitGeometry(value.spec);
  return false;
}

export function isValidSavedComparison(value: unknown): value is SavedComparison {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || !SAVED_COMPARISON_ID_RE.test(value.id)) return false;
  if (typeof value.name !== 'string') return false;
  const trimmed = value.name.trim();
  if (trimmed.length === 0 || trimmed.length > 60 || trimmed !== value.name) return false;
  if (!isIsoTimestamp(value.savedAt)) return false;
  return isValidComparisonState(value.state);
}
