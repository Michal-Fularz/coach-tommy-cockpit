import { RANGES } from './types';
import { MAX_BIKE_NAME_LENGTH } from './validation';
import type {
  BarGeometry,
  BikeFrames,
  CockpitSetup,
  ComparisonState,
  SetupId,
  StemSpec,
  WidthMode,
} from './types';

export type DecodeResult =
  | { ok: true; state: ComparisonState }
  | { ok: false; reason: string; state: ComparisonState };

const SLOT_KEYS = ['a', 'b', 'c'] as const;
const SLOT_IDS: SetupId[] = ['A', 'B', 'C'];
const SLOT_LABELS = ['Current', 'New', 'Option C'];
const ALLOWED_KEYS_V1 = new Set(['v', 'hta', 'a', 'b', 'c', 'h']);
const ALLOWED_KEYS_V2 = new Set(['v', 'f1', 'f2', 'n1', 'n2', 'a', 'b', 'c', 'h']);

const WIDTH_CODE_BY_MODE: Record<WidthMode, string> = {
  'hood-cc': 'cc',
  oo: 'oo',
  'drop-cc': 'dc',
};

const WIDTH_MODE_BY_CODE: Record<string, WidthMode> = {
  cc: 'hood-cc',
  oo: 'oo',
  dc: 'drop-cc',
};

const NUMBER_RE = /^-?\d+(?:\.\d+)?$/;

function token(value: number | string): string {
  if (typeof value === 'string') return value;
  const normalized = Object.is(value, -0) ? 0 : value;
  return String(normalized);
}

function encodeSetup(setup: CockpitSetup): string {
  return [
    token(setup.stem.lengthMm),
    token(setup.stem.angleDeg),
    token(setup.stem.spacersMm),
    token(setup.stem.dustCapMm),
    token(setup.stem.clampStackMm),
    token(setup.bar.widthMm),
    WIDTH_CODE_BY_MODE[setup.bar.widthMode],
    token(setup.bar.reachMm),
    token(setup.bar.dropMm),
    token(setup.bar.riseMm),
    token(setup.bar.flareDeg),
    token(setup.bar.backsweepDeg),
  ].join(',');
}

function encodeFrameToken(stackMm: number, reachMm: number, htaDeg: number): string {
  return [token(stackMm), token(reachMm), token(htaDeg)].join(',');
}

export function encodeState(state: ComparisonState): string {
  const setups = state.setups.slice(0, 3);
  if (state.frames) {
    if (setups.length !== 3) {
      throw new Error('Cannot encode two-bike frames without 3 setups.');
    }
    const { bike1, bike2 } = state.frames;
    const parts = [
      'v=2',
      `f1=${encodeFrameToken(bike1.stackMm, bike1.reachMm, state.htaDeg)}`,
      `f2=${encodeFrameToken(bike2.stackMm, bike2.reachMm, bike2.htaDeg)}`,
    ];
    const name1 = bike1.name?.trim();
    if (name1) {
      parts.push(`n1=${encodeURIComponent(name1.slice(0, MAX_BIKE_NAME_LENGTH))}`);
    }
    const name2 = bike2.name?.trim();
    if (name2) {
      parts.push(`n2=${encodeURIComponent(name2.slice(0, MAX_BIKE_NAME_LENGTH))}`);
    }
    setups.forEach((setup, index) => {
      const key = SLOT_KEYS[index];
      if (key) parts.push(`${key}=${encodeSetup(setup)}`);
    });
    const hoodOffsets = setups.map((setup) => setup.hoodOffsetMm ?? 0);
    if (hoodOffsets.some((offset) => offset > 0)) {
      parts.push(`h=${hoodOffsets.map(token).join(',')}`);
    }
    return `#${parts.join('&')}`;
  }

  const parts = [`v=1`, `hta=${token(state.htaDeg)}`];
  setups.forEach((setup, index) => {
    const key = SLOT_KEYS[index];
    if (key) parts.push(`${key}=${encodeSetup(setup)}`);
  });
  const hoodOffsets = setups.map((setup) => setup.hoodOffsetMm ?? 0);
  if (hoodOffsets.some((offset) => offset > 0)) {
    parts.push(`h=${hoodOffsets.map(token).join(',')}`);
  }
  return `#${parts.join('&')}`;
}

function parseNumber(raw: string): number | null {
  if (!NUMBER_RE.test(raw)) return null;
  const value = Number(raw);
  if (!Number.isFinite(value)) return null;
  return Object.is(value, -0) ? 0 : value;
}

function inRange(value: number, range: { min: number; max: number }): boolean {
  return value >= range.min && value <= range.max;
}

interface ParsedSetup {
  setup?: CockpitSetup;
  reason?: string;
}

function parseSetupToken(raw: string, slotIndex: number): ParsedSetup {
  const parts = raw.split(',');
  if (parts.length !== 12) {
    return { reason: `setup ${SLOT_KEYS[slotIndex]} has ${parts.length} fields instead of 12` };
  }
  const parsedFields: Array<number | null> = parts.map((part, index) =>
    index === 6 ? null : parseNumber(part),
  );
  for (let index = 0; index < parsedFields.length; index += 1) {
    if (index === 6) continue;
    if (parsedFields[index] === null) {
      return { reason: `invalid number in setup ${SLOT_KEYS[slotIndex]} field ${index}` };
    }
  }
  const fieldValues = (index: number): number => parsedFields[index] ?? Number.NaN;

  const lengthMm = fieldValues(0);
  const angleDeg = fieldValues(1);
  const spacersMm = fieldValues(2);
  const dustCapMm = fieldValues(3);
  const clampStackMm = fieldValues(4);
  const widthMm = fieldValues(5);
  const widthCode = parts[6] ?? '';
  const widthMode = WIDTH_MODE_BY_CODE[widthCode];
  const reachMm = fieldValues(7);
  const dropMm = fieldValues(8);
  const riseMm = fieldValues(9);
  const flareDeg = fieldValues(10);
  const backsweepDeg = fieldValues(11);

  if (!widthMode) {
    return { reason: `unknown width code in setup ${SLOT_KEYS[slotIndex]}` };
  }

  const checks: Array<[string, number, { min: number; max: number }]> = [
    ['lengthMm', lengthMm, RANGES.stem.lengthMm],
    ['angleDeg', angleDeg, RANGES.stem.angleDeg],
    ['spacersMm', spacersMm, RANGES.stem.spacersMm],
    ['dustCapMm', dustCapMm, RANGES.stem.dustCapMm],
    ['clampStackMm', clampStackMm, RANGES.stem.clampStackMm],
    ['widthMm', widthMm, RANGES.bar.widthMm],
    ['reachMm', reachMm, RANGES.bar.reachMm],
    ['dropMm', dropMm, RANGES.bar.dropMm],
    ['riseMm', riseMm, RANGES.bar.riseMm],
    ['flareDeg', flareDeg, RANGES.bar.flareDeg],
    ['backsweepDeg', backsweepDeg, RANGES.bar.backsweepDeg],
  ];
  for (const [name, value, range] of checks) {
    if (!inRange(value, range)) {
      return { reason: `setup ${SLOT_KEYS[slotIndex]} ${name} out of range` };
    }
  }

  const stem: StemSpec = { lengthMm, angleDeg, spacersMm, dustCapMm, clampStackMm };
  const bar: BarGeometry = {
    widthMm,
    widthMode,
    reachMm,
    dropMm,
    riseMm,
    flareDeg,
    backsweepDeg,
  };
  const id = SLOT_IDS[slotIndex];
  const label = SLOT_LABELS[slotIndex];
  if (!id || label === undefined) return { reason: 'invalid setup slot' };
  return {
    setup: {
      id,
      label,
      stem,
      bar: { ...bar },
    },
  };
}

interface ParsedFrame {
  frame?: { stackMm: number; reachMm: number; htaDeg: number };
  reason?: string;
}

function parseFrameToken(raw: string, key: 'f1' | 'f2'): ParsedFrame {
  const parts = raw.split(',');
  if (parts.length !== 3) {
    return { reason: `frame ${key} has ${parts.length} fields instead of 3` };
  }
  const stackMm = parseNumber(parts[0] ?? '');
  const reachMm = parseNumber(parts[1] ?? '');
  const htaDeg = parseNumber(parts[2] ?? '');
  if (stackMm === null || reachMm === null || htaDeg === null) {
    return { reason: `invalid number in frame ${key}` };
  }
  if (!inRange(stackMm, RANGES.frame.stackMm)) {
    return { reason: `frame ${key} stackMm out of range` };
  }
  if (!inRange(reachMm, RANGES.frame.reachMm)) {
    return { reason: `frame ${key} reachMm out of range` };
  }
  if (!inRange(htaDeg, RANGES.htaDeg)) {
    return { reason: `frame ${key} htaDeg out of range` };
  }
  return { frame: { stackMm, reachMm, htaDeg } };
}

function parseOptionalName(raw: string | undefined, key: 'n1' | 'n2'): { name?: string; reason?: string } {
  if (raw === undefined) return {};
  const trimmed = raw.trim();
  if (trimmed.length > MAX_BIKE_NAME_LENGTH) {
    return { reason: `${key} exceeds ${MAX_BIKE_NAME_LENGTH} characters` };
  }
  return trimmed.length > 0 ? { name: trimmed } : {};
}

function parseHoodOffsets(
  raw: string | undefined,
  expectedCount: number,
): { offsets?: number[]; reason?: string } {
  if (raw === undefined) return {};
  const parts = raw.split(',');
  if (parts.length !== expectedCount) {
    return { reason: `h has ${parts.length} fields instead of ${expectedCount}` };
  }
  const offsets: number[] = [];
  for (let index = 0; index < parts.length; index += 1) {
    const value = parseNumber(parts[index] ?? '');
    if (value === null) return { reason: `invalid number in h field ${index}` };
    if (!inRange(value, RANGES.hoodOffsetMm)) {
      return { reason: `h field ${index} out of range` };
    }
    offsets.push(value);
  }
  return { offsets };
}

function applyHoodOffsets(setups: CockpitSetup[], offsets: number[] | undefined): CockpitSetup[] {
  if (!offsets) return setups;
  return setups.map((setup, index) => {
    const offset = offsets[index] ?? 0;
    return offset > 0 ? { ...setup, hoodOffsetMm: offset } : setup;
  });
}

function fail(reason: string, fallback: ComparisonState): DecodeResult {
  return { ok: false, reason, state: fallback };
}

export function decodeHash(hash: string, fallback: ComparisonState): DecodeResult {
  try {
    let raw = typeof hash === 'string' ? hash.trim() : '';
    if (raw.startsWith('#')) raw = raw.slice(1);
    if (raw.startsWith('?')) raw = raw.slice(1);
    if (raw.length === 0) return fail('empty hash', fallback);

    const map = new Map<string, string>();
    for (const entry of raw.split('&')) {
      const eq = entry.indexOf('=');
      if (eq <= 0) return fail('malformed parameter', fallback);
      const key = entry.slice(0, eq);
      if (map.has(key)) return fail(`duplicate parameter: ${key}`, fallback);
      let value: string;
      try {
        value = decodeURIComponent(entry.slice(eq + 1));
      } catch {
        return fail(`malformed value for ${key}`, fallback);
      }
      map.set(key, value);
    }

    const version = map.get('v');
    if (version === undefined) return fail('missing version', fallback);
    if (version !== '1' && version !== '2') {
      return fail(`unsupported version: ${version}`, fallback);
    }

    const allowedKeys = version === '1' ? ALLOWED_KEYS_V1 : ALLOWED_KEYS_V2;
    for (const key of map.keys()) {
      if (!allowedKeys.has(key)) return fail(`unknown parameter: ${key}`, fallback);
    }

    if (version === '1') {
      const htaRaw = map.get('hta');
      if (htaRaw === undefined) return fail('missing hta', fallback);
      const htaDeg = parseNumber(htaRaw);
      if (htaDeg === null) return fail('invalid hta', fallback);
      if (!inRange(htaDeg, RANGES.htaDeg)) return fail('hta out of range', fallback);

      const setupA = map.get('a');
      const setupB = map.get('b');
      if (setupA === undefined || setupB === undefined) return fail('missing setup a or b', fallback);

      const setups: CockpitSetup[] = [];
      const keys = ['a', 'b', 'c'];
      for (let index = 0; index < keys.length; index += 1) {
        const key = keys[index];
        if (!key) continue;
        const rawSetup = map.get(key);
        if (rawSetup === undefined) continue;
        const parsed = parseSetupToken(rawSetup, index);
        if (parsed.reason || !parsed.setup) {
          return fail(parsed.reason ?? `invalid setup ${key}`, fallback);
        }
        setups.push(parsed.setup);
      }
      if (setups.length < 2) return fail('missing setup a or b', fallback);
      const parsedHoods = parseHoodOffsets(map.get('h'), setups.length);
      if (parsedHoods.reason) return fail(parsedHoods.reason, fallback);

      return {
        ok: true,
        state: { version: 1, htaDeg, setups: applyHoodOffsets(setups, parsedHoods.offsets) },
      };
    }

    const rawF1 = map.get('f1');
    const rawF2 = map.get('f2');
    if (rawF1 === undefined || rawF2 === undefined) {
      return fail('missing f1 or f2', fallback);
    }
    const parsedF1 = parseFrameToken(rawF1, 'f1');
    if (parsedF1.reason || !parsedF1.frame) {
      return fail(parsedF1.reason ?? 'invalid f1', fallback);
    }
    const parsedF2 = parseFrameToken(rawF2, 'f2');
    if (parsedF2.reason || !parsedF2.frame) {
      return fail(parsedF2.reason ?? 'invalid f2', fallback);
    }

    const parsedN1 = parseOptionalName(map.get('n1'), 'n1');
    if (parsedN1.reason) return fail(parsedN1.reason, fallback);
    const parsedN2 = parseOptionalName(map.get('n2'), 'n2');
    if (parsedN2.reason) return fail(parsedN2.reason, fallback);

    const setupA = map.get('a');
    const setupB = map.get('b');
    const setupC = map.get('c');
    if (setupA === undefined || setupB === undefined || setupC === undefined) {
      return fail('missing setup a, b, or c', fallback);
    }

    const setups: CockpitSetup[] = [];
    for (let index = 0; index < SLOT_KEYS.length; index += 1) {
      const key = SLOT_KEYS[index];
      if (!key) continue;
      const rawSetup = map.get(key);
      if (rawSetup === undefined) return fail(`missing setup ${key}`, fallback);
      const parsed = parseSetupToken(rawSetup, index);
      if (parsed.reason || !parsed.setup) {
        return fail(parsed.reason ?? `invalid setup ${key}`, fallback);
      }
      setups.push(parsed.setup);
    }

    const parsedHoods = parseHoodOffsets(map.get('h'), setups.length);
    if (parsedHoods.reason) return fail(parsedHoods.reason, fallback);

    if (setups[2]) {
      setups[2] = {
        ...setups[2],
        label: parsedN2.name ?? 'Bike 2',
      };
    }

    const frames: BikeFrames = {
      bike1: {
        ...(parsedN1.name ? { name: parsedN1.name } : {}),
        stackMm: parsedF1.frame.stackMm,
        reachMm: parsedF1.frame.reachMm,
      },
      bike2: {
        ...(parsedN2.name ? { name: parsedN2.name } : {}),
        stackMm: parsedF2.frame.stackMm,
        reachMm: parsedF2.frame.reachMm,
        htaDeg: parsedF2.frame.htaDeg,
      },
    };

    return {
      ok: true,
      state: {
        version: 1,
        htaDeg: parsedF1.frame.htaDeg,
        setups: applyHoodOffsets(setups, parsedHoods.offsets),
        frames,
      },
    };
  } catch (error) {
    return fail(error instanceof Error ? error.message : 'invalid hash', fallback);
  }
}
