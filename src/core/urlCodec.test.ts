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
            backsweepDeg: -10,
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

  it('encodes and round-trips two-bike #v=2 URLs including commas in bike names', () => {
    const base = createDefaultScenario();
    const state: ComparisonState = {
      version: 1,
      htaDeg: 70.5,
      setups: [
        base.setups[0]!,
        base.setups[1]!,
        {
          id: 'C',
          label: 'Fuji, Jari 56',
          stem: { lengthMm: 100, angleDeg: -6, spacersMm: 10, dustCapMm: 10, clampStackMm: 40 },
          bar: {
            widthMm: 380,
            widthMode: 'hood-cc',
            reachMm: 75,
            dropMm: 128,
            riseMm: 0,
            flareDeg: 0,
            backsweepDeg: 0,
          },
        },
      ],
      frames: {
        bike1: { name: 'Terrel CF, Size M', stackMm: 583, reachMm: 405 },
        bike2: { name: 'Fuji, Jari 56', stackMm: 592, reachMm: 379, htaDeg: 72 },
      },
    };

    const encoded = encodeState(state);
    expect(encoded.startsWith('#v=2&f1=583,405,70.5&f2=592,379,72&')).toBe(true);
    expect(encoded).toContain('n1=Terrel%20CF%2C%20Size%20M');
    expect(encoded).toContain('n2=Fuji%2C%20Jari%2056');
    expect(encoded).not.toContain('&hta=');

    const decoded = roundTrip(state);
    expect(decoded).toEqual(stripBarNames(state));
    expect(decoded.version).toBe(1);
    expect(decoded.htaDeg).toBe(70.5);
    expect(decoded.frames).toEqual(state.frames);
    expect(decoded.setups[2]?.label).toBe('Fuji, Jari 56');
  });

  it('round-trips negative forward sweep in #v=2 URLs and normalizes -0 to 0 on decode', () => {
    const base = createDefaultScenario();
    const state: ComparisonState = {
      version: 1,
      htaDeg: 71,
      setups: [
        { ...base.setups[0]!, bar: { ...base.setups[0]!.bar, backsweepDeg: 0 } },
        { ...base.setups[1]!, bar: { ...base.setups[1]!.bar, backsweepDeg: -4 } },
        {
          ...createGenericSetup('C'),
          label: 'Bike 2',
          bar: { ...createGenericSetup('C').bar, backsweepDeg: -10 },
        },
      ],
      frames: {
        bike1: { stackMm: 575, reachMm: 385 },
        bike2: { stackMm: 592, reachMm: 379, htaDeg: 72 },
      },
    };
    const decoded = roundTrip(state);
    expect(decoded.setups[1]?.bar.backsweepDeg).toBe(-4);
    expect(decoded.setups[2]?.bar.backsweepDeg).toBe(-10);

    const negZeroResult = decodeHash(
      `#v=1&hta=70.5&a=90,-6,10,10,40,420,cc,70,115,0,5,-0&b=${DEFAULT_B_TOKEN}`,
      createDefaultScenario(),
    );
    expect(negZeroResult.ok).toBe(true);
    if (negZeroResult.ok) {
      expect(Object.is(negZeroResult.state.setups[0]?.bar.backsweepDeg, 0)).toBe(true);
    }
  });

  it('defaults Setup C label to Bike 2 when #v=2 omits n2', () => {
    const base = createDefaultScenario();
    const state: ComparisonState = {
      version: 1,
      htaDeg: 70.5,
      setups: [base.setups[0]!, base.setups[1]!, { ...createGenericSetup('C'), label: 'Bike 2' }],
      frames: {
        bike1: { stackMm: 583, reachMm: 405 },
        bike2: { stackMm: 592, reachMm: 379, htaDeg: 72 },
      },
    };
    const encoded = encodeState(state);
    expect(encoded).not.toContain('n1=');
    expect(encoded).not.toContain('n2=');
    const decoded = roundTrip(state);
    expect(decoded.frames?.bike1.name).toBeUndefined();
    expect(decoded.frames?.bike2.name).toBeUndefined();
    expect(decoded.setups[2]?.label).toBe('Bike 2');
  });

  it('throws if encodeState receives frames without 3 setups', () => {
    const base = createDefaultScenario();
    const invalid: ComparisonState = {
      ...base,
      frames: {
        bike1: { stackMm: 583, reachMm: 405 },
        bike2: { stackMm: 592, reachMm: 379, htaDeg: 72 },
      },
    };
    expect(() => encodeState(invalid)).toThrow(/frames without 3 setups/i);
  });

  it('omits h= when all hood offsets are 0 and round-trips non-zero hood offsets in v1 and v2 URLs', () => {
    const base = createDefaultScenario();
    expect(encodeState(base)).not.toContain('h=');

    const v1WithHoods: ComparisonState = {
      ...base,
      setups: [
        base.setups[0]!,
        { ...base.setups[1]!, hoodOffsetMm: 15 },
      ],
    };
    const encodedV1 = encodeState(v1WithHoods);
    expect(encodedV1).toBe(
      `#v=1&hta=70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&h=0,15`,
    );
    const decodedV1 = roundTrip(v1WithHoods);
    expect(decodedV1.setups[0]?.hoodOffsetMm).toBeUndefined();
    expect('hoodOffsetMm' in (decodedV1.setups[0] ?? {})).toBe(false);
    expect(decodedV1.setups[1]?.hoodOffsetMm).toBe(15);

    const v2WithHoods: ComparisonState = {
      ...base,
      setups: [
        { ...base.setups[0]!, hoodOffsetMm: 8 },
        base.setups[1]!,
        { ...createGenericSetup('C'), label: 'Fuji', hoodOffsetMm: 12 },
      ],
      frames: {
        bike1: { name: 'Terrel', stackMm: 583, reachMm: 405 },
        bike2: { name: 'Fuji', stackMm: 592, reachMm: 379, htaDeg: 72 },
      },
    };
    const encodedV2 = encodeState(v2WithHoods);
    expect(encodedV2).toContain('&h=8,0,12');
    const decodedV2 = roundTrip(v2WithHoods);
    expect(decodedV2.setups[0]?.hoodOffsetMm).toBe(8);
    expect(decodedV2.setups[1]?.hoodOffsetMm).toBeUndefined();
    expect(decodedV2.setups[2]?.hoodOffsetMm).toBe(12);
  });
});

describe('decodeHash strict validation', () => {
  const fallback = createDefaultScenario();
  const malformed: Array<[string, string]> = [
    ['empty string', ''],
    ['hash only', '#'],
    ['missing version', `#hta=70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['unknown version', `#v=3&hta=70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['v2 with disallowed hta key', `#v=2&hta=70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['v1 with disallowed f1 key', `#v=1&hta=70.5&f1=583,405,70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['v2 missing f2', `#v=2&f1=583,405,70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&c=${DEFAULT_TOKEN}`],
    ['v2 missing setup c', `#v=2&f1=583,405,70.5&f2=592,379,72&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}`],
    ['v2 frame wrong token count', `#v=2&f1=583,405&f2=592,379,72&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&c=${DEFAULT_TOKEN}`],
    ['v2 frame stack out of range', `#v=2&f1=900,405,70.5&f2=592,379,72&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&c=${DEFAULT_TOKEN}`],
    ['v2 frame reach out of range', `#v=2&f1=583,100,70.5&f2=592,379,72&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&c=${DEFAULT_TOKEN}`],
    ['v2 frame hta out of range', `#v=2&f1=583,405,70.5&f2=592,379,82&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&c=${DEFAULT_TOKEN}`],
    ['v2 name over 40 chars', `#v=2&f1=583,405,70.5&f2=592,379,72&n1=${'x'.repeat(41)}&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&c=${DEFAULT_TOKEN}`],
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
    ['backsweep out of range low (-10.5)', `#v=1&hta=70.5&a=90,-6,10,10,40,420,cc,70,115,0,5,-10.5&b=${DEFAULT_B_TOKEN}`],
    ['backsweep out of range low (-15)', `#v=1&hta=70.5&a=90,-6,10,10,40,420,cc,70,115,0,5,-15&b=${DEFAULT_B_TOKEN}`],
    ['v2 backsweep out of range low (-10.5)', `#v=2&f1=583,405,70.5&f2=592,379,72&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&c=90,-6,10,10,40,420,cc,70,115,0,5,-10.5`],
    ['empty field', `#v=1&hta=70.5&a=90,,10,10,40,420,cc,70,115,0,5,3&b=${DEFAULT_B_TOKEN}`],
    ['encoded dash out of range', `#v=1&hta=70.5&a=%2D6,-6,10,10,40,420,cc,70,115,0,5,3&b=${DEFAULT_B_TOKEN}`],
    ['encoded whitespace token', `#v=1&hta=70.5&a=90,%206,10,10,40,420,cc,70,115,0,5,3&b=${DEFAULT_B_TOKEN}`],
    ['h wrong count (1 for 2 setups)', `#v=1&hta=70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&h=15`],
    ['h wrong count (3 for 2 setups)', `#v=1&hta=70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&h=0,12,15`],
    ['h non-numeric value', `#v=1&hta=70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&h=0,abc`],
    ['h negative value', `#v=1&hta=70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&h=-1,12`],
    ['h above max (>20)', `#v=1&hta=70.5&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&h=0,25`],
    ['v2 h wrong count', `#v=2&f1=583,405,70.5&f2=592,379,72&a=${DEFAULT_TOKEN}&b=${DEFAULT_B_TOKEN}&c=${DEFAULT_TOKEN}&h=0,15`],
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
