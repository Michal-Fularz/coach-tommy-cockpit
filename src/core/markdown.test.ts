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
});
