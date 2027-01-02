import { describe, expect, it } from 'vitest';
import { toMarkdown } from './markdown';
import { createDefaultScenario, createGenericSetup } from '../data/defaultScenario';
import type { ComparisonState } from './types';

describe('toMarkdown', () => {
  it('matches the seeded Propain Terrel default scenario snapshot', () => {
    expect(toMarkdown(createDefaultScenario())).toMatchSnapshot();
  });

  it('includes C vs A columns when a third setup exists', () => {
    const state: ComparisonState = {
      version: 1,
      htaDeg: 70.5,
      setups: [createGenericSetup('A'), createGenericSetup('B'), createGenericSetup('C')],
    };
    const markdown = toMarkdown(state);
    expect(markdown).toContain('B vs A ΔX');
    expect(markdown).toContain('C vs A ΔX');
    expect(markdown).toContain('| Clamp |');
    expect(markdown).toContain('## Widths');
  });

  it('is deterministic', () => {
    const state = createDefaultScenario();
    expect(toMarkdown(state)).toBe(toMarkdown(state));
  });

  it('includes BB-aligned frame headers and C vs A deltas in two-bike mode', () => {
    const base = createDefaultScenario();
    const state: ComparisonState = {
      version: 1,
      htaDeg: 70.5,
      setups: [
        base.setups[0]!,
        base.setups[1]!,
        {
          id: 'C',
          label: '2020 Fuji Jari Carbon 1.1 (Size 56)',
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
      ],
      frames: {
        bike1: { name: 'Propain Terrel CF (Size M)', stackMm: 583, reachMm: 405 },
        bike2: { name: '2020 Fuji Jari Carbon 1.1 (Size 56)', stackMm: 592, reachMm: 379, htaDeg: 72 },
      },
    };

    const markdown = toMarkdown(state);
    expect(markdown).toContain('**Alignment:** Bottom bracket (BB-aligned)');
    expect(markdown).toContain('**Bike 1 (Propain Terrel CF (Size M)):** Stack 583 mm · Reach 405 mm · HTA 70.5°');
    expect(markdown).toContain('**Bike 2 (2020 Fuji Jari Carbon 1.1 (Size 56)):** Stack 592 mm · Reach 379 mm · HTA 72°');
    expect(markdown).toContain('B vs A ΔX');
    expect(markdown).toContain('C vs A ΔX');
    expect(markdown).toContain('−9.7');
  });

  it('formats backsweep, forward sweep, and zero sweep with plain words', () => {
    const base = createDefaultScenario();
    const state: ComparisonState = {
      version: 1,
      htaDeg: 71,
      setups: [
        { ...base.setups[0]!, bar: { ...base.setups[0]!.bar, backsweepDeg: 0 } },
        { ...base.setups[1]!, bar: { ...base.setups[1]!.bar, backsweepDeg: -4 } },
        { ...createGenericSetup('C'), bar: { ...createGenericSetup('C').bar, backsweepDeg: 3 } },
      ],
    };
    const markdown = toMarkdown(state);
    expect(markdown).toContain('0° sweep');
    expect(markdown).toContain('4° forward sweep');
    expect(markdown).toContain('3° backsweep');
    expect(markdown).not.toContain('−4° backsweep');
  });

  it('includes lever hood offset lines and Deltas estimate note only when active', () => {
    const base = createDefaultScenario();
    expect(toMarkdown(base)).not.toContain('Lever hood offset');
    expect(toMarkdown(base)).not.toContain('estimated lever hood reach offsets');

    const withHoods: ComparisonState = {
      ...base,
      setups: [
        { ...base.setups[0]!, hoodOffsetMm: 8 },
        { ...base.setups[1]!, hoodOffsetMm: 15 },
        { ...createGenericSetup('C'), hoodOffsetMm: 10 },
      ],
    };
    const markdown = toMarkdown(withHoods);
    expect(markdown).toContain(
      '- Lever hood offset (estimate): +8 mm (Shimano mechanical (105 / Ultegra / Dura-Ace))',
    );
    expect(markdown).toContain(
      '- Lever hood offset (estimate): +15 mm (SRAM AXS (Red / Force / Rival))',
    );
    expect(markdown).toContain('- Lever hood offset (estimate): +10 mm (Custom)');
    expect(markdown).toContain('Hoods ΔX includes estimated lever hood reach offsets');
    expect(markdown).toContain('+19.4');
  });
});
