import {
  cloneBikeFrames,
  isValidComparisonState,
  isValidSavedComparison,
  isValidUserPreset,
  isIsoTimestamp,
} from '../core/validation';
import type { ComparisonState, ExportBundle, SavedComparison, UserPreset } from '../core/types';

export const USER_PRESETS_KEY = 'cockpit-comparator:v1:user-presets';
export const SAVED_COMPARISONS_KEY = 'cockpit-comparator:v1:saved-comparisons';
export const EXPORT_SCHEMA = 'coach-tommy-cockpit/export';
export const EXPORT_VERSION = 1;
export const EXPORT_VERSION_V2 = 2;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface UserPresetReadResult {
  presets: UserPreset[];
  notice?: string;
}

export interface UserPresetWriteResult {
  presets: UserPreset[];
  notice?: string;
}

export interface UserPresetStore {
  read(): UserPresetReadResult;
  write(presets: UserPreset[]): UserPresetWriteResult;
  isFallback(): boolean;
}

export interface SavedComparisonReadResult {
  comparisons: SavedComparison[];
  notice?: string;
}

export interface SavedComparisonWriteResult {
  comparisons: SavedComparison[];
  notice?: string;
}

export interface SavedComparisonStore {
  read(): SavedComparisonReadResult;
  write(comparisons: SavedComparison[]): SavedComparisonWriteResult;
  isFallback(): boolean;
}

const FALLBACK_NOTICE =
  'Local storage is unavailable — custom presets will last for this session only.';
const CORRUPT_NOTICE =
  'Saved custom presets could not be read — starting with an empty list.';
const GARAGE_FALLBACK_NOTICE =
  'Local storage is unavailable — saved comparisons will last for this session only.';
const GARAGE_CORRUPT_NOTICE =
  'Saved comparisons could not be read — starting with an empty garage.';

function cloneUserPreset(preset: UserPreset): UserPreset {
  if (preset.kind === 'handlebar') {
    return {
      id: preset.id,
      kind: 'handlebar',
      name: preset.name,
      savedAt: preset.savedAt,
      spec: { ...preset.spec },
    };
  }
  return {
    id: preset.id,
    kind: 'stem',
    name: preset.name,
    savedAt: preset.savedAt,
    spec: { ...preset.spec },
  };
}

function detectLocalStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return null;
    }
    const storage = window.localStorage;
    const probe = 'cockpit-comparator:v1:probe';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

export function createUserPresetStore(options?: {
  storage?: StorageLike | null;
}): UserPresetStore {
  let storage: StorageLike | null;
  let fallback = false;
  let pendingNotice: string | undefined;
  let memoryPresets: UserPreset[] = [];

  if (options && 'storage' in options) {
    storage = options.storage ?? null;
    if (!storage) {
      fallback = true;
      pendingNotice = FALLBACK_NOTICE;
    }
  } else {
    storage = detectLocalStorage();
    if (!storage) {
      fallback = true;
      pendingNotice = FALLBACK_NOTICE;
    }
  }

  const takeNotice = (): string | undefined => {
    const notice = pendingNotice;
    pendingNotice = undefined;
    return notice;
  };

  const read = (): UserPresetReadResult => {
    if (fallback || !storage) {
      const notice = takeNotice();
      return {
        presets: memoryPresets.map(cloneUserPreset),
        ...(notice ? { notice } : {}),
      };
    }
    let raw: string | null;
    try {
      raw = storage.getItem(USER_PRESETS_KEY);
    } catch {
      fallback = true;
      return {
        presets: memoryPresets.map(cloneUserPreset),
        notice: FALLBACK_NOTICE,
      };
    }
    if (raw === null || raw === '') {
      const notice = takeNotice();
      return { presets: [], ...(notice ? { notice } : {}) };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      try {
        storage.removeItem(USER_PRESETS_KEY);
      } catch {
      }
      return { presets: [], notice: CORRUPT_NOTICE };
    }
    if (!Array.isArray(parsed)) {
      try {
        storage.removeItem(USER_PRESETS_KEY);
      } catch {
      }
      return { presets: [], notice: CORRUPT_NOTICE };
    }
    const valid = parsed.filter(isValidUserPreset).map(cloneUserPreset);
    memoryPresets = valid.map(cloneUserPreset);
    const notice = takeNotice();
    return { presets: valid, ...(notice ? { notice } : {}) };
  };

  const write = (presets: UserPreset[]): UserPresetWriteResult => {
    const cloned = presets.map(cloneUserPreset);
    memoryPresets = cloned.map(cloneUserPreset);
    if (fallback || !storage) {
      const notice = takeNotice();
      return { presets: cloned, ...(notice ? { notice } : {}) };
    }
    try {
      storage.setItem(USER_PRESETS_KEY, JSON.stringify(cloned));
      return { presets: cloned };
    } catch {
      fallback = true;
      return { presets: cloned, notice: FALLBACK_NOTICE };
    }
  };

  return {
    read,
    write,
    isFallback: () => fallback,
  };
}

export function createUserPresetId(): string {
  const timePart = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 8) || 'preset';
  return `user-${timePart}-${randomPart}`;
}

export function parseUserPresetList(raw: string | null): UserPreset[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidUserPreset).map(cloneUserPreset);
  } catch {
    return [];
  }
}

function cloneComparison(state: ComparisonState): ComparisonState {
  return {
    version: 1,
    htaDeg: state.htaDeg,
    setups: state.setups.map((setup) => ({
      id: setup.id,
      label: setup.label,
      stem: { ...setup.stem },
      bar: { ...setup.bar },
      ...(setup.integratedPresetId ? { integratedPresetId: setup.integratedPresetId } : {}),
      ...(setup.hoodOffsetMm ? { hoodOffsetMm: setup.hoodOffsetMm } : {}),
    })),
    ...(state.frames ? { frames: cloneBikeFrames(state.frames) } : {}),
  };
}

function cloneSavedComparison(item: SavedComparison): SavedComparison {
  return {
    id: item.id,
    name: item.name,
    savedAt: item.savedAt,
    state: cloneComparison(item.state),
  };
}

export function createSavedComparisonStore(options?: {
  storage?: StorageLike | null;
}): SavedComparisonStore {
  let storage: StorageLike | null;
  let fallback = false;
  let pendingNotice: string | undefined;
  let memoryComparisons: SavedComparison[] = [];

  if (options && 'storage' in options) {
    storage = options.storage ?? null;
    if (!storage) {
      fallback = true;
      pendingNotice = GARAGE_FALLBACK_NOTICE;
    }
  } else {
    storage = detectLocalStorage();
    if (!storage) {
      fallback = true;
      pendingNotice = GARAGE_FALLBACK_NOTICE;
    }
  }

  const takeNotice = (): string | undefined => {
    const notice = pendingNotice;
    pendingNotice = undefined;
    return notice;
  };

  const read = (): SavedComparisonReadResult => {
    if (fallback || !storage) {
      const notice = takeNotice();
      return {
        comparisons: memoryComparisons.map(cloneSavedComparison),
        ...(notice ? { notice } : {}),
      };
    }
    let raw: string | null;
    try {
      raw = storage.getItem(SAVED_COMPARISONS_KEY);
    } catch {
      fallback = true;
      return {
        comparisons: memoryComparisons.map(cloneSavedComparison),
        notice: GARAGE_FALLBACK_NOTICE,
      };
    }
    if (raw === null || raw === '') {
      const notice = takeNotice();
      return { comparisons: [], ...(notice ? { notice } : {}) };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      try {
        storage.removeItem(SAVED_COMPARISONS_KEY);
      } catch {
      }
      return { comparisons: [], notice: GARAGE_CORRUPT_NOTICE };
    }
    if (!Array.isArray(parsed)) {
      try {
        storage.removeItem(SAVED_COMPARISONS_KEY);
      } catch {
      }
      return { comparisons: [], notice: GARAGE_CORRUPT_NOTICE };
    }
    const valid = parsed.filter(isValidSavedComparison).map(cloneSavedComparison);
    memoryComparisons = valid.map(cloneSavedComparison);
    const notice = takeNotice();
    return { comparisons: valid, ...(notice ? { notice } : {}) };
  };

  const write = (comparisons: SavedComparison[]): SavedComparisonWriteResult => {
    const cloned = comparisons.map(cloneSavedComparison);
    memoryComparisons = cloned.map(cloneSavedComparison);
    if (fallback || !storage) {
      const notice = takeNotice();
      return { comparisons: cloned, ...(notice ? { notice } : {}) };
    }
    try {
      storage.setItem(SAVED_COMPARISONS_KEY, JSON.stringify(cloned));
      return { comparisons: cloned };
    } catch {
      fallback = true;
      return { comparisons: cloned, notice: GARAGE_FALLBACK_NOTICE };
    }
  };

  return {
    read,
    write,
    isFallback: () => fallback,
  };
}

export function createSavedComparisonId(): string {
  const timePart = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 8) || 'comp';
  return `comp-${timePart}-${randomPart}`;
}

export function createExportBundle(
  state: ComparisonState,
  userPresets: UserPreset[],
  now: Date = new Date(),
  savedComparisons: SavedComparison[] = [],
): ExportBundle {
  const version = state.frames ? EXPORT_VERSION_V2 : EXPORT_VERSION;
  return {
    schema: EXPORT_SCHEMA,
    version,
    exportedAt: now.toISOString(),
    comparison: cloneComparison(state),
    userPresets: userPresets.map(cloneUserPreset),
    ...(savedComparisons.length > 0
      ? { savedComparisons: savedComparisons.map(cloneSavedComparison) }
      : {}),
  };
}

export function exportFilename(now: Date = new Date()): string {
  return `coach-tommy-cockpit-${now.toISOString().slice(0, 10)}.json`;
}

export function serializeExportBundle(bundle: ExportBundle): string {
  return JSON.stringify(bundle, null, 2);
}

export type ImportValidationResult =
  | {
      ok: true;
      comparison: ComparisonState;
      userPresets: UserPreset[];
      savedComparisons: SavedComparison[];
    }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fail(error: string): ImportValidationResult {
  return { ok: false, error };
}

export function validateImportBundle(value: unknown): ImportValidationResult {
  if (!isRecord(value)) {
    return fail("That file doesn't contain a Coach Tommy Cockpit export.");
  }
  if (value.schema !== EXPORT_SCHEMA) {
    return fail("That file isn't a Coach Tommy Cockpit export (schema mismatch).");
  }
  if (value.version !== EXPORT_VERSION && value.version !== EXPORT_VERSION_V2) {
    return fail(`Unsupported export version: ${String(value.version)}.`);
  }
  if (!isIsoTimestamp(value.exportedAt)) {
    return fail('The export timestamp is missing or invalid.');
  }
  if (!isValidComparisonState(value.comparison)) {
    return fail('The comparison in that file is missing data or has values out of range.');
  }
  if (!Array.isArray(value.userPresets)) {
    return fail('The custom presets list in that file is invalid.');
  }
  if (!value.userPresets.every(isValidUserPreset)) {
    return fail('One or more custom presets in that file are invalid.');
  }
  let savedComparisons: SavedComparison[] = [];
  if (value.savedComparisons !== undefined) {
    if (!Array.isArray(value.savedComparisons)) {
      return fail('The saved comparisons list in that file is invalid.');
    }
    if (!value.savedComparisons.every(isValidSavedComparison)) {
      return fail('One or more saved comparisons in that file are invalid.');
    }
    savedComparisons = value.savedComparisons.map(cloneSavedComparison);
  }
  return {
    ok: true,
    comparison: cloneComparison(value.comparison),
    userPresets: value.userPresets.map(cloneUserPreset),
    savedComparisons,
  };
}

export function parseImportText(text: string): ImportValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return fail("That file couldn't be read as JSON.");
  }
  return validateImportBundle(parsed);
}

export interface MergeUserPresetsResult {
  merged: UserPreset[];
  addedCount: number;
  updatedCount: number;
}

export function mergeUserPresets(
  existing: UserPreset[],
  incoming: UserPreset[],
): MergeUserPresetsResult {
  const map = new Map<string, UserPreset>();
  for (const preset of existing) {
    map.set(preset.id, cloneUserPreset(preset));
  }
  let addedCount = 0;
  let updatedCount = 0;
  for (const preset of incoming) {
    if (map.has(preset.id)) {
      updatedCount += 1;
    } else {
      addedCount += 1;
    }
    map.set(preset.id, cloneUserPreset(preset));
  }
  return { merged: [...map.values()], addedCount, updatedCount };
}

export interface MergeSavedComparisonsResult {
  merged: SavedComparison[];
  addedCount: number;
  updatedCount: number;
}

export function mergeSavedComparisons(
  existing: SavedComparison[],
  incoming: SavedComparison[],
): MergeSavedComparisonsResult {
  const map = new Map<string, SavedComparison>();
  for (const item of existing) {
    map.set(item.id, cloneSavedComparison(item));
  }
  let addedCount = 0;
  let updatedCount = 0;
  for (const item of incoming) {
    if (map.has(item.id)) {
      updatedCount += 1;
    } else {
      addedCount += 1;
    }
    map.set(item.id, cloneSavedComparison(item));
  }
  return { merged: [...map.values()], addedCount, updatedCount };
}
