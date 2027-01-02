import { describe, expect, it } from 'vitest';
import { isValidSavedComparison, isValidUserPreset } from '../core/validation';
import type {
  BarGeometry,
  ComparisonState,
  ExportBundle,
  SavedComparison,
  StemFitGeometry,
  UserPreset,
} from '../core/types';
import { createDefaultScenario, createGenericSetup } from './defaultScenario';
import {
  createExportBundle,
  createSavedComparisonId,
  createSavedComparisonStore,
  createUserPresetId,
  createUserPresetStore,
  EXPORT_SCHEMA,
  exportFilename,
  mergeSavedComparisons,
  mergeUserPresets,
  parseImportText,
  parseUserPresetList,
  SAVED_COMPARISONS_KEY,
  serializeExportBundle,
  USER_PRESETS_KEY,
  validateImportBundle,
} from './storage';
import type { StorageLike, ImportValidationResult } from './storage';

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  failOnSet = false;
  failOnGet = false;

  getItem(key: string): string | null {
    if (this.failOnGet) throw new Error('storage blocked');
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.failOnSet) throw new Error('quota exceeded');
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

const BAR_SPEC: BarGeometry = {
  widthMm: 380,
  widthMode: 'hood-cc',
  reachMm: 75,
  dropMm: 128,
  riseMm: 0,
  flareDeg: 0,
  backsweepDeg: 0,
};

const STEM_SPEC: StemFitGeometry = { lengthMm: 100, angleDeg: -6, clampStackMm: 40 };

function makeBarPreset(id = 'user-test-bar'): UserPreset {
  return {
    id,
    kind: 'handlebar',
    name: 'My bar',
    savedAt: '2026-12-28T10:00:00.000Z',
    spec: { ...BAR_SPEC },
  };
}

function makeStemPreset(id = 'user-test-stem'): UserPreset {
  return {
    id,
    kind: 'stem',
    name: 'My stem',
    savedAt: '2026-12-28T10:00:00.000Z',
    spec: { ...STEM_SPEC },
  };
}

describe('user preset validation and ids', () => {
  it('validates user preset shapes', () => {
    expect(isValidUserPreset(makeBarPreset())).toBe(true);
    expect(isValidUserPreset(makeStemPreset())).toBe(true);
    expect(isValidUserPreset({ ...makeBarPreset(), id: 'bar' })).toBe(false);
    expect(isValidUserPreset({ ...makeBarPreset(), name: '  padded  ' })).toBe(false);
    expect(isValidUserPreset({ ...makeBarPreset(), name: '' })).toBe(false);
    expect(isValidUserPreset({ ...makeBarPreset(), savedAt: 'not-a-date' })).toBe(false);
    expect(isValidUserPreset({ ...makeBarPreset(), savedAt: '2026' })).toBe(false);
    expect(isValidUserPreset({ ...makeBarPreset(), savedAt: '2026-12-28' })).toBe(false);
    expect(isValidUserPreset({ ...makeBarPreset(), kind: 'cockpit' })).toBe(false);
    expect(
      isValidUserPreset({ ...makeBarPreset(), spec: { ...BAR_SPEC, widthMm: 900 } }),
    ).toBe(false);
    expect(
      isValidUserPreset({ ...makeBarPreset(), spec: { ...BAR_SPEC, widthMode: 'bad' } }),
    ).toBe(false);
    expect(
      isValidUserPreset({ ...makeBarPreset(), spec: { ...BAR_SPEC, backsweepDeg: -4 } }),
    ).toBe(true);
    expect(
      isValidUserPreset({ ...makeBarPreset(), spec: { ...BAR_SPEC, backsweepDeg: -10 } }),
    ).toBe(true);
    expect(
      isValidUserPreset({ ...makeBarPreset(), spec: { ...BAR_SPEC, backsweepDeg: -11 } }),
    ).toBe(false);
    expect(isValidUserPreset(null)).toBe(false);
    expect(isValidUserPreset([])).toBe(false);
  });

  it('generates unique kebab-case user ids', () => {
    const ids = new Set(Array.from({ length: 20 }, () => createUserPresetId()));
    expect(ids.size).toBe(20);
    for (const id of ids) {
      expect(id).toMatch(/^user-[a-z0-9-]+$/);
    }
  });
});

describe('user preset store', () => {
  it('reads and writes validated presets to localStorage', () => {
    const storage = new MemoryStorage();
    const store = createUserPresetStore({ storage });
    expect(store.read()).toEqual({ presets: [] });

    const result = store.write([makeBarPreset()]);
    expect(result.notice).toBeUndefined();
    expect(result.presets).toHaveLength(1);
    expect(storage.data.has(USER_PRESETS_KEY)).toBe(true);

    const read = store.read();
    expect(read.presets).toEqual([makeBarPreset()]);
    expect(read.notice).toBeUndefined();
  });

  it('ignores corrupted entries but keeps valid ones', () => {
    const storage = new MemoryStorage();
    const valid = makeBarPreset();
    const invalid = { ...makeBarPreset('user-bad'), spec: { ...BAR_SPEC, widthMm: 9999 } };
    storage.setItem(USER_PRESETS_KEY, JSON.stringify([valid, invalid, { garbage: true }]));
    const store = createUserPresetStore({ storage });
    const read = store.read();
    expect(read.presets).toEqual([valid]);
    expect(read.notice).toBeUndefined();
  });

  it('returns [] and a one-time notice for a corrupt blob', () => {
    const storage = new MemoryStorage();
    storage.setItem(USER_PRESETS_KEY, '{not json');
    const store = createUserPresetStore({ storage });
    const first = store.read();
    expect(first.presets).toEqual([]);
    expect(first.notice).toContain('could not be read');
    expect(storage.data.has(USER_PRESETS_KEY)).toBe(false);

    const second = store.read();
    expect(second.presets).toEqual([]);
    expect(second.notice).toBeUndefined();
  });

  it('returns [] and a notice when the blob is not an array', () => {
    const storage = new MemoryStorage();
    storage.setItem(USER_PRESETS_KEY, JSON.stringify({ not: 'array' }));
    const store = createUserPresetStore({ storage });
    const result = store.read();
    expect(result.presets).toEqual([]);
    expect(result.notice).toBeDefined();
  });

  it('falls back to in-memory storage when localStorage is unavailable', () => {
    const store = createUserPresetStore({ storage: null });
    expect(store.isFallback()).toBe(true);
    const firstRead = store.read();
    expect(firstRead.presets).toEqual([]);
    expect(firstRead.notice).toContain('unavailable');

    const write = store.write([makeStemPreset()]);
    expect(write.presets).toHaveLength(1);
    const secondRead = store.read();
    expect(secondRead.presets).toEqual([makeStemPreset()]);
    expect(secondRead.notice).toBeUndefined();
  });

  it('falls back to memory when setItem throws (quota/unavailable)', () => {
    const storage = new MemoryStorage();
    const store = createUserPresetStore({ storage });
    store.read();
    storage.failOnSet = true;
    const write = store.write([makeBarPreset()]);
    expect(write.notice).toContain('unavailable');
    expect(store.isFallback()).toBe(true);
    expect(store.read().presets).toEqual([makeBarPreset()]);
  });

  it('falls back to memory when getItem throws', () => {
    const storage = new MemoryStorage();
    storage.failOnGet = true;
    const store = createUserPresetStore({ storage });
    const result = store.read();
    expect(result.presets).toEqual([]);
    expect(result.notice).toContain('unavailable');
    expect(store.isFallback()).toBe(true);
  });

  it('parseUserPresetList tolerates bad JSON and filters invalid entries', () => {
    expect(parseUserPresetList(null)).toEqual([]);
    expect(parseUserPresetList('nope')).toEqual([]);
    expect(parseUserPresetList('{}')).toEqual([]);
    expect(parseUserPresetList(JSON.stringify([makeStemPreset(), { bad: 1 }]))).toEqual([
      makeStemPreset(),
    ]);
  });

  it('write clones its input so later mutation does not leak', () => {
    const storage = new MemoryStorage();
    const store = createUserPresetStore({ storage });
    const preset = makeBarPreset();
    const write = store.write([preset]);
    const written = write.presets[0];
    if (written && written.kind === 'handlebar') {
      written.spec.widthMm = 500;
    }
    const read = store.read();
    expect(read.presets[0]?.kind).toBe('handlebar');
    if (read.presets[0]?.kind === 'handlebar') {
      expect(read.presets[0].spec.widthMm).toBe(380);
    }
  });
});

describe('JSON export bundle', () => {
  const now = new Date('2026-12-28T12:34:56.000Z');

  it('creates a versioned export bundle with a cloned comparison and presets', () => {
    const state = createDefaultScenario();
    const presets = [makeBarPreset(), makeStemPreset()];
    const bundle = createExportBundle(state, presets, now);
    expect(bundle.schema).toBe(EXPORT_SCHEMA);
    expect(bundle.version).toBe(1);
    expect(bundle.exportedAt).toBe('2026-12-28T12:34:56.000Z');
    expect(bundle.comparison).toEqual(state);
    expect(bundle.comparison.setups[0]).not.toBe(state.setups[0]);
    expect(bundle.userPresets).toEqual(presets);
    expect(bundle.userPresets[0]).not.toBe(presets[0]);
  });

  it('builds the dated filename', () => {
    expect(exportFilename(now)).toBe('coach-tommy-cockpit-2026-12-28.json');
  });

  it('serializes as parseable JSON', () => {
    const bundle = createExportBundle(createDefaultScenario(), [makeBarPreset()], now);
    const text = serializeExportBundle(bundle);
    expect(JSON.parse(text)).toEqual(bundle);
  });
  it('emits version 2 and deep-clones frames when two-bike mode is active', () => {
    const base = createDefaultScenario();
    const state: ComparisonState = {
      ...base,
      setups: [...base.setups, { ...createGenericSetup('C'), label: 'Fuji Jari 56' }],
      frames: {
        bike1: { name: 'Terrel CF M', stackMm: 583, reachMm: 405 },
        bike2: { name: 'Fuji Jari 56', stackMm: 592, reachMm: 379, htaDeg: 72 },
      },
    };
    const bundle = createExportBundle(state, [makeBarPreset()], now);
    expect(bundle.version).toBe(2);
    expect(bundle.comparison.version).toBe(1);
    expect(bundle.comparison.frames).toEqual(state.frames);
    expect(bundle.comparison.frames).not.toBe(state.frames);
    expect(bundle.comparison.frames?.bike1).not.toBe(state.frames?.bike1);

    const parsed = parseImportText(serializeExportBundle(bundle));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.comparison).toEqual(state);
    expect(parsed.comparison.frames).not.toBe(bundle.comparison.frames);
  });

  it('round-trips valid forward-swept bars in both JSON v1 and JSON v2 export bundles', () => {
    const base = createDefaultScenario();
    const v1State: ComparisonState = {
      ...base,
      setups: [
        base.setups[0]!,
        { ...base.setups[1]!, bar: { ...base.setups[1]!.bar, backsweepDeg: -4 } },
      ],
    };
    const v1Bundle = createExportBundle(v1State, [], now);
    expect(v1Bundle.version).toBe(1);
    const v1Parsed = parseImportText(serializeExportBundle(v1Bundle));
    expect(v1Parsed.ok).toBe(true);
    if (v1Parsed.ok) {
      expect(v1Parsed.comparison.setups[1]?.bar.backsweepDeg).toBe(-4);
    }

    const v2State: ComparisonState = {
      ...v1State,
      setups: [
        ...v1State.setups,
        {
          ...createGenericSetup('C'),
          label: 'Fuji Jari 56',
          bar: { ...createGenericSetup('C').bar, backsweepDeg: -10 },
        },
      ],
      frames: {
        bike1: { name: 'Terrel CF M', stackMm: 583, reachMm: 405 },
        bike2: { name: 'Fuji Jari 56', stackMm: 592, reachMm: 379, htaDeg: 72 },
      },
    };
    const v2Bundle = createExportBundle(v2State, [], now);
    expect(v2Bundle.version).toBe(2);
    const v2Parsed = parseImportText(serializeExportBundle(v2Bundle));
    expect(v2Parsed.ok).toBe(true);
    if (v2Parsed.ok) {
      expect(v2Parsed.comparison.setups[1]?.bar.backsweepDeg).toBe(-4);
      expect(v2Parsed.comparison.setups[2]?.bar.backsweepDeg).toBe(-10);
    }
  });
});

describe('JSON import validation and merge', () => {
  const now = new Date('2026-12-28T12:34:56.000Z');
  const validBundle: ExportBundle = createExportBundle(
    createDefaultScenario(),
    [makeBarPreset(), makeStemPreset()],
    now,
  );

  it('accepts a valid export bundle and clones its payload', () => {
    const result = validateImportBundle(JSON.parse(serializeExportBundle(validBundle)));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.comparison).toEqual(validBundle.comparison);
    expect(result.comparison.setups[0]).not.toBe(validBundle.comparison.setups[0]);
    expect(result.userPresets).toEqual(validBundle.userPresets);
    expect(result.userPresets[0]).not.toBe(validBundle.userPresets[0]);
  });

  it('parses and validates raw JSON text', () => {
    const result = parseImportText(serializeExportBundle(validBundle));
    expect(result.ok).toBe(true);
  });

  it('returns friendly errors for malformed or invalid imports', () => {
    const cases: Array<{ label: string; result: ImportValidationResult }> = [
      { label: 'malformed JSON', result: parseImportText('{oops') },
      { label: 'non-object', result: validateImportBundle('hello') },
      { label: 'wrong schema', result: validateImportBundle({ ...validBundle, schema: 'other' }) },
      { label: 'wrong version', result: validateImportBundle({ ...validBundle, version: 3 }) },
      {
        label: 'frames without 3 setups',
        result: validateImportBundle({
          ...validBundle,
          version: 2,
          comparison: {
            ...validBundle.comparison,
            frames: {
              bike1: { stackMm: 583, reachMm: 405 },
              bike2: { stackMm: 592, reachMm: 379, htaDeg: 72 },
            },
          },
        }),
      },
      {
        label: 'out-of-range frame stack',
        result: validateImportBundle({
          ...validBundle,
          version: 2,
          comparison: {
            ...validBundle.comparison,
            setups: [...validBundle.comparison.setups, createGenericSetup('C')],
            frames: {
              bike1: { stackMm: 999, reachMm: 405 },
              bike2: { stackMm: 592, reachMm: 379, htaDeg: 72 },
            },
          },
        }),
      },
      {
        label: 'whitespace-only bike name',
        result: validateImportBundle({
          ...validBundle,
          version: 2,
          comparison: {
            ...validBundle.comparison,
            setups: [...validBundle.comparison.setups, createGenericSetup('C')],
            frames: {
              bike1: { name: '   ', stackMm: 583, reachMm: 405 },
              bike2: { stackMm: 592, reachMm: 379, htaDeg: 72 },
            },
          },
        }),
      },
      {
        label: 'untrimmed bike name',
        result: validateImportBundle({
          ...validBundle,
          version: 2,
          comparison: {
            ...validBundle.comparison,
            setups: [...validBundle.comparison.setups, createGenericSetup('C')],
            frames: {
              bike1: { name: ' Terrel ', stackMm: 583, reachMm: 405 },
              bike2: { stackMm: 592, reachMm: 379, htaDeg: 72 },
            },
          },
        }),
      },
      { label: 'bad exportedAt', result: validateImportBundle({ ...validBundle, exportedAt: 'x' }) },
      {
        label: 'loose exportedAt',
        result: validateImportBundle({ ...validBundle, exportedAt: '2026-12-28' }),
      },
      {
        label: 'invalid comparison',
        result: validateImportBundle({
          ...validBundle,
          comparison: { ...validBundle.comparison, htaDeg: 200 },
        }),
      },
      {
        label: 'invalid comparison setups',
        result: validateImportBundle({
          ...validBundle,
          comparison: { ...validBundle.comparison, setups: [validBundle.comparison.setups[0]] },
        }),
      },
      {
        label: 'comparison backsweep below -10 deg (-11)',
        result: validateImportBundle({
          ...validBundle,
          comparison: {
            ...validBundle.comparison,
            setups: [
              validBundle.comparison.setups[0]!,
              {
                ...validBundle.comparison.setups[1]!,
                bar: { ...validBundle.comparison.setups[1]!.bar, backsweepDeg: -11 },
              },
            ],
          },
        }),
      },
      {
        label: 'comparison backsweep below -10 deg (-10.5)',
        result: validateImportBundle({
          ...validBundle,
          comparison: {
            ...validBundle.comparison,
            setups: [
              validBundle.comparison.setups[0]!,
              {
                ...validBundle.comparison.setups[1]!,
                bar: { ...validBundle.comparison.setups[1]!.bar, backsweepDeg: -10.5 },
              },
            ],
          },
        }),
      },
      {
        label: 'v2 comparison backsweep below -10 deg (-10.5 on setup C)',
        result: validateImportBundle({
          ...validBundle,
          version: 2,
          comparison: {
            ...validBundle.comparison,
            setups: [
              validBundle.comparison.setups[0]!,
              validBundle.comparison.setups[1]!,
              {
                ...createGenericSetup('C'),
                bar: { ...createGenericSetup('C').bar, backsweepDeg: -10.5 },
              },
            ],
            frames: {
              bike1: { stackMm: 583, reachMm: 405 },
              bike2: { stackMm: 592, reachMm: 379, htaDeg: 72 },
            },
          },
        }),
      },
      {
        label: 'invalid userPresets',
        result: validateImportBundle({ ...validBundle, userPresets: 'nope' }),
      },
      {
        label: 'invalid user preset entry',
        result: validateImportBundle({
          ...validBundle,
          userPresets: [{ ...makeBarPreset(), id: 'bad-id' }],
        }),
      },
    ];
    for (const { label, result } of cases) {
      expect(result.ok, label).toBe(false);
      if (!result.ok) expect(result.error.length).toBeGreaterThan(0);
    }
  });

  it('never throws on malformed JSON text', () => {
    for (const text of ['', 'null', '[', '{"schema":', 'undefined']) {
      expect(() => parseImportText(text)).not.toThrow();
      expect(parseImportText(text).ok).toBe(false);
    }
  });

  it('merges imported presets by id and keeps local-only presets', () => {
    const localOnly = makeBarPreset('user-local-only');
    const existing = [makeBarPreset('user-shared'), localOnly];
    const updatedShared: UserPreset = {
      ...makeBarPreset('user-shared'),
      name: 'Updated name',
    };
    const incoming = [updatedShared, makeStemPreset('user-new')];
    const result = mergeUserPresets(existing, incoming);
    expect(result.merged.map((preset) => preset.id)).toEqual([
      'user-shared',
      'user-local-only',
      'user-new',
    ]);
    expect(result.addedCount).toBe(1);
    expect(result.updatedCount).toBe(1);
    expect(result.merged.find((preset) => preset.id === 'user-shared')?.name).toBe(
      'Updated name',
    );
  });
});

function makeSavedComparison(
  id = 'comp-test-1',
  name = 'Terrel stem swap',
  savedAt = '2027-01-02T10:00:00.000Z',
  state: ComparisonState = createDefaultScenario(),
): SavedComparison {
  return { id, name, savedAt, state };
}

function makeTwoBikeState(): ComparisonState {
  const base = createDefaultScenario();
  return {
    ...base,
    setups: [...base.setups, { ...createGenericSetup('C'), label: 'Fuji Jari 56' }],
    frames: {
      bike1: { name: 'Terrel CF M', stackMm: 583, reachMm: 405 },
      bike2: { name: 'Fuji Jari 56', stackMm: 592, reachMm: 379, htaDeg: 72 },
    },
  };
}

describe('saved comparison store, ids, merge, and export/import', () => {
  const now = new Date('2027-01-02T12:34:56.000Z');

  it('generates unique kebab-case comparison ids', () => {
    const ids = new Set(Array.from({ length: 20 }, () => createSavedComparisonId()));
    expect(ids.size).toBe(20);
    for (const id of ids) {
      expect(id).toMatch(/^comp-[a-z0-9-]+$/);
    }
  });

  it('reads, writes, and deep-clones saved comparisons in localStorage', () => {
    const storage = new MemoryStorage();
    const store = createSavedComparisonStore({ storage });
    expect(store.read()).toEqual({ comparisons: [] });

    const entry = makeSavedComparison('comp-two-bike', 'Terrel vs Fuji', '2027-01-02T10:00:00.000Z', makeTwoBikeState());
    expect(isValidSavedComparison(entry)).toBe(true);

    const write = store.write([entry]);
    expect(write.notice).toBeUndefined();
    expect(storage.data.has(SAVED_COMPARISONS_KEY)).toBe(true);

    // Mutating returned object does not leak into store
    write.comparisons[0]!.state.htaDeg = 75;
    write.comparisons[0]!.state.frames!.bike1.stackMm = 650;

    const read = store.read();
    expect(read.notice).toBeUndefined();
    expect(read.comparisons).toHaveLength(1);
    expect(read.comparisons[0]!.state.htaDeg).toBe(70.5);
    expect(read.comparisons[0]!.state.frames?.bike1.stackMm).toBe(583);
  });

  it('filters corrupt entries, recovers from corrupt JSON/non-array, and falls back when storage fails', () => {
    const storage = new MemoryStorage();
    const valid = makeSavedComparison('comp-valid', 'Valid build');
    storage.setItem(
      SAVED_COMPARISONS_KEY,
      JSON.stringify([valid, { id: 'bad', name: 'x' }, null]),
    );
    const store = createSavedComparisonStore({ storage });
    expect(store.read()).toEqual({ comparisons: [valid] });

    storage.setItem(SAVED_COMPARISONS_KEY, '{corrupt');
    const corruptRead = store.read();
    expect(corruptRead.comparisons).toEqual([]);
    expect(corruptRead.notice).toContain('could not be read');
    expect(storage.data.has(SAVED_COMPARISONS_KEY)).toBe(false);

    storage.setItem(SAVED_COMPARISONS_KEY, JSON.stringify({ not: 'array' }));
    const nonArrayRead = store.read();
    expect(nonArrayRead.comparisons).toEqual([]);
    expect(nonArrayRead.notice).toBeDefined();

    const fallbackStore = createSavedComparisonStore({ storage: null });
    expect(fallbackStore.isFallback()).toBe(true);
    const firstFallback = fallbackStore.read();
    expect(firstFallback.comparisons).toEqual([]);
    expect(firstFallback.notice).toContain('unavailable');
    fallbackStore.write([valid]);
    expect(fallbackStore.read()).toEqual({ comparisons: [valid] });

    const failSetStorage = new MemoryStorage();
    const failSetStore = createSavedComparisonStore({ storage: failSetStorage });
    failSetStore.read();
    failSetStorage.failOnSet = true;
    const writeFallback = failSetStore.write([valid]);
    expect(writeFallback.notice).toContain('unavailable');
    expect(failSetStore.isFallback()).toBe(true);
    expect(failSetStore.read().comparisons).toEqual([valid]);

    const failGetStorage = new MemoryStorage();
    failGetStorage.failOnGet = true;
    const failGetStore = createSavedComparisonStore({ storage: failGetStorage });
    const getFallback = failGetStore.read();
    expect(getFallback.comparisons).toEqual([]);
    expect(getFallback.notice).toContain('unavailable');
    expect(failGetStore.isFallback()).toBe(true);
  });

  it('merges saved comparisons by id while preserving local-only entries', () => {
    const existing = [
      makeSavedComparison('comp-shared', 'Old name'),
      makeSavedComparison('comp-local', 'Local build'),
    ];
    const incoming = [
      makeSavedComparison('comp-shared', 'Updated name'),
      makeSavedComparison('comp-new', 'Imported build', '2027-01-02T11:00:00.000Z', makeTwoBikeState()),
    ];
    const result = mergeSavedComparisons(existing, incoming);
    expect(result.addedCount).toBe(1);
    expect(result.updatedCount).toBe(1);
    expect(result.merged.map((item) => item.id)).toEqual([
      'comp-shared',
      'comp-local',
      'comp-new',
    ]);
    expect(result.merged.find((item) => item.id === 'comp-shared')?.name).toBe('Updated name');
  });

  it('decodes legacy v1/v2 bundles without savedComparisons to [] and round-trips bundles with savedComparisons', () => {
    const legacyV1 = createExportBundle(createDefaultScenario(), [makeBarPreset()], now);
    expect('savedComparisons' in legacyV1).toBe(false);
    const parsedLegacy = parseImportText(serializeExportBundle(legacyV1));
    expect(parsedLegacy.ok).toBe(true);
    if (!parsedLegacy.ok) return;
    expect(parsedLegacy.savedComparisons).toEqual([]);

    const garage = [
      makeSavedComparison('comp-1', 'Single bike', '2027-01-02T09:00:00.000Z'),
      makeSavedComparison('comp-2', 'Two bikes', '2027-01-02T11:00:00.000Z', makeTwoBikeState()),
    ];
    const bundleWithGarage = createExportBundle(
      createDefaultScenario(),
      [makeBarPreset()],
      now,
      garage,
    );
    expect(bundleWithGarage.version).toBe(1);
    expect(bundleWithGarage.savedComparisons).toEqual(garage);
    expect(bundleWithGarage.savedComparisons?.[0]).not.toBe(garage[0]);

    const parsedWithGarage = parseImportText(serializeExportBundle(bundleWithGarage));
    expect(parsedWithGarage.ok).toBe(true);
    if (!parsedWithGarage.ok) return;
    expect(parsedWithGarage.savedComparisons).toEqual(garage);
    expect(parsedWithGarage.savedComparisons[1]?.state.frames).toEqual(makeTwoBikeState().frames);
  });

  it('rejects export bundles with invalid savedComparisons', () => {
    const baseBundle = createExportBundle(createDefaultScenario(), [], now);
    const nonArray = validateImportBundle({ ...baseBundle, savedComparisons: 'nope' });
    expect(nonArray.ok).toBe(false);
    if (!nonArray.ok) expect(nonArray.error).toContain('saved comparisons');

    const badEntry = validateImportBundle({
      ...baseBundle,
      savedComparisons: [{ ...makeSavedComparison(), id: 'wrong-prefix' }],
    });
    expect(badEntry.ok).toBe(false);
    if (!badEntry.ok) expect(badEntry.error).toContain('saved comparisons');
  });

  it('preserves hoodOffsetMm across JSON export/import and My Garage localStorage round-trips', () => {
    const base = createDefaultScenario();
    const stateWithHoods: ComparisonState = {
      ...base,
      setups: [
        { ...base.setups[0]!, hoodOffsetMm: 8 },
        { ...base.setups[1]!, hoodOffsetMm: 15 },
      ],
    };

    const storage = new MemoryStorage();
    const store = createSavedComparisonStore({ storage });
    const entry = makeSavedComparison('comp-hoods', 'Shimano vs AXS', '2027-01-02T12:00:00.000Z', stateWithHoods);
    store.write([entry]);
    const read = store.read();
    expect(read.comparisons[0]?.state.setups[0]?.hoodOffsetMm).toBe(8);
    expect(read.comparisons[0]?.state.setups[1]?.hoodOffsetMm).toBe(15);

    const bundle = createExportBundle(stateWithHoods, [], now, [entry]);
    const parsed = parseImportText(serializeExportBundle(bundle));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.comparison.setups[0]?.hoodOffsetMm).toBe(8);
    expect(parsed.comparison.setups[1]?.hoodOffsetMm).toBe(15);
    expect(parsed.savedComparisons[0]?.state.setups[1]?.hoodOffsetMm).toBe(15);

    const invalidHood = validateImportBundle({
      ...bundle,
      comparison: {
        ...stateWithHoods,
        setups: [
          { ...base.setups[0]!, hoodOffsetMm: 25 },
          base.setups[1]!,
        ],
      },
    });
    expect(invalidHood.ok).toBe(false);
  });
});
