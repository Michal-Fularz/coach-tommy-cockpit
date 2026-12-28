import { describe, expect, it } from 'vitest';
import { decodeHash, encodeState } from './urlCodec';
import { createDefaultScenario, createGenericSetup } from '../data/defaultScenario';
import type { ComparisonState, WidthMode } from './types';

function stripBarNames(state: ComparisonState): ComparisonState {
  return {
    ...state,
    setups: state.setups.map((setup) => ({
      ...setup,
      bar: {
        widthMm: setup.bar.widthMm,
        widthMode: setup.bar.widthMode,
        reachMm: setup.bar.reachMm,
        dropMm: setup.bar.dropMm,
        riseMm: setup.bar.riseMm,
        flareDeg: setup.bar.flareDeg,
        backsweepDeg: setup.bar.backsweepDeg,
      },
    })),
  };
}

function roundTrip(state: ComparisonState): ComparisonState {
  const encoded = encodeState(state);
  const result = decodeHash(encoded, createDefaultScenario());
  expect(result.ok, result.ok ? '' : result.reason).toBe(true);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}

const DEFAULT_TOKEN = '90,-6,10,10,40,420,cc,70,115,0,5,3';
const DEFAULT_B_TOKEN = '100,-17,10,10,40,420,cc,70,115,0,5,3';

describe('encodeState / decodeHash', () => {
  it('encodes the seeded default scenario in the documented format', () => {
    expect(encodeState(createDefaultScenario())).toBe(
      `#v=1&hta=70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`,
    );
  });

  it('round-trips the seeded default scenario', () => {
    const state = createDefaultScenario();
    const decoded = roundTrip(state);
    expect(decoded).toEqual(stripBarNames(state));
    expect(decoded.setups.map((s) => s.id)).toEqual(['A', 'B']);
    expect(decoded.setups.map((s) => s.label)).toEqual(['Current', 'New']);
  });

  it('accepts hashes without the leading #', () => {
    const hash = encodeState(createDefaultScenario());
    const result = decodeHash(hash.slice(1), createDefaultScenario());
    expect(result.ok).toBe(true);
  });

  it('round-trips three setups and derives labels by slot', () => {
    const state: ComparisonState = {
      version: 1,
      htaDeg: 72,
      setups: [
        { ...createGenericSetup('A'), label: 'Custom A' },
        { ...createGenericSetup('B'), label: 'Custom B' },
        { ...createGenericSetup('C'), label: 'Custom C' },
      ],
    };
    const decoded = roundTrip(state);
    expect(decoded.setups).toHaveLength(3);
    expect(decoded.setups.map((s) => s.id)).toEqual(['A', 'B', 'C']);
    expect(decoded.setups.map((s) => s.label)).toEqual(['Current', 'New', 'Option C']);
  });

  it('round-trips every width mode', () => {
    const modes: WidthMode[] = ['hood-cc', 'oo', 'drop-cc'];
    modes.forEach((mode, index) => {
      const state: ComparisonState = {
        version: 1,
        htaDeg: 70.5,
        setups: [
          { ...createGenericSetup('A'), bar: { ...createGenericSetup('A').bar, widthMode: mode } },
          { ...createGenericSetup('B'), bar: { ...createGenericSetup('B').bar, widthMode: mode } },
        ],
      };
      expect(index).toBeGreaterThanOrEqual(0);
      const decoded = roundTrip(state);
      expect(decoded.setups[0]?.bar.widthMode).toBe(mode);
      expect(decoded.setups[1]?.bar.widthMode).toBe(mode);
    });
  });

  it('round-trips boundary values', () => {
    const state: ComparisonState = {
      version: 1,
      htaDeg: 65,
      setups: [
        {
          id: 'A',
          label: 'Current',
          stem: { lengthMm: 40, angleDeg: -25, spacersMm: 0, dustCapMm: 0, clampStackMm: 20 },
          bar: {
            widthMm: 320,
            widthMode: 'drop-cc',
            reachMm: 50,
            dropMm: 85,
            riseMm: -10,
            flareDeg: 0,
            backsweepDeg: 0,
          },
        },
        {
          id: 'B',
          label: 'New',
          stem: { lengthMm: 150, angleDeg: 35, spacersMm: 60, dustCapMm: 30, clampStackMm: 55 },
          bar: {
            widthMm: 520,
            widthMode: 'oo',
            reachMm: 115,
            dropMm: 160,
            riseMm: 60,
            flareDeg: 30,
            backsweepDeg: 15,
          },
        },
      ],
    };
    const decoded = roundTrip(state);
    expect(decoded).toEqual(state);
  });

  it('round-trips a C setup token independently', () => {
    const state: ComparisonState = {
      version: 1,
      htaDeg: 73,
      setups: [
        createGenericSetup('A'),
        createGenericSetup('B'),
        {
          ...createGenericSetup('C'),
          bar: { ...createGenericSetup('C').bar, widthMm: 440, widthMode: 'oo', flareDeg: 12 },
        },
      ],
    };
    const encoded = encodeState(state);
    expect(encoded).toContain('&c=');
    const decoded = roundTrip(state);
    expect(decoded.setups[2]?.bar.widthMode).toBe('oo');
    expect(decoded.setups[2]?.bar.widthMm).toBe(440);
  });
});

describe('decodeHash strict validation', () => {
  const fallback = createDefaultScenario();
  const malformed: Array<[string, string]> = [
    ['empty string', ''],
    ['hash only', '#'],
    ['missing version', `#hta=70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['unknown version', `#v=2&hta=70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['old version', `#v=0&hta=70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['missing hta', `#v=1&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['missing setup b', `#v=1&hta=70.5&a=${DEFAULT_TOKEN}`],
    ['unknown parameter', `#v=1&hta=70.5&foo=bar&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['duplicate parameter', `#v=1&hta=70.5&hta=71&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['malformed entry', `#v=1&hta=70.5&nonsense&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['wrong token count', `#v=1&hta=70.5&a=90,-6,10,10,40,420,cc,70,115,0,5&b=${DEFAULT_B_TOKEN}`],
    ['too many tokens', `#v=1&hta=70.5&a=${DEFAULT_TOKEN},3&b=${DEFAULT_B_TOKEN}`],
    ['unknown width code', `#v=1&hta=70.5&a=90,-6,10,10,40,420,xx,70,115,0,5,3&b=${DEFAULT_B_TOKEN}`],
    ['non-finite number', `#v=1&hta=70.5&a=90,-6,10,10,40,420,cc,70,NaN,0,5,3&b=${DEFAULT_B_TOKEN}`],
    ['infinity literal', `#v=1&hta=70.5&a=90,-6,10,10,40,420,cc,70,Infinity,0,5,3&b=${DEFAULT_B_TOKEN}`],
    ['scientific notation', `#v=1&hta=7e1&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['non-numeric hta', `#v=1&hta=abc&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['hta out of range low', `#v=1&hta=60&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['hta out of range high', `#v=1&hta=80&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['length out of range', `#v=1&hta=70.5&a=10,-6,10,10,40,420,cc,70,115,0,5,3&b=${DEFAULT_B_TOKEN}`],
    ['width out of range', `#v=1&hta=70.5&a=90,-6,10,10,40,999,cc,70,115,0,5,3&b=${DEFAULT_B_TOKEN}`],
    ['flare out of range', `#v=1&hta=70.5&a=90,-6,10,10,40,420,cc,70,115,0,40,3&b=${DEFAULT_B_TOKEN}`],
    ['empty field', `#v=1&hta=70.5&a=90,,10,10,40,420,cc,70,115,0,5,3&b=${DEFAULT_B_TOKEN}`],
    ['encoded dash out of range', `#v=1&hta=70.5&a=%2D6,-6,10,10,40,420,cc,70,115,0,5,3&b=${DEFAULT_B_TOKEN}`],
    ['encoded whitespace token', `#v=1&hta=70.5&a=90,%206,10,10,40,420,cc,70,115,0,5,3&b=${DEFAULT_B_TOKEN}`],
  ];

  malformed.forEach(([name, hash]) => {
    it(`rejects ${name} and falls back safely`, () => {
      let result: ReturnType<typeof decodeHash> | undefined;
      expect(() => {
        result = decodeHash(hash, fallback);
      }).not.toThrow();
      expect(result?.ok).toBe(false);
      if (result && !result.ok) {
        expect(result.reason.length).toBeGreaterThan(0);
        expect(result.state).toEqual(fallback);
        expect(result.state).toBe(fallback);
      }
    });
  });

  it('never throws on arbitrary garbage', () => {
    const inputs = ['###', '#v=1&=', '#v=1&hta=70.5&a=&b=', '#%E0%A4%A', '#v=1&hta=70.5&a\x00'];
    for (const input of inputs) {
      expect(() => decodeHash(input, fallback)).not.toThrow();
    }
  });
});
