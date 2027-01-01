import { describe, expect, it } from 'vitest';
import { RANGES } from '../core/types';
import {
  HTA_PRESETS,
  isStandardStem,
  STANDARD_SPACER_CHIPS,
  STANDARD_STEM_ANGLES,
  STANDARD_STEM_CLAMP_STACK_MM,
  STANDARD_STEM_LENGTHS,
} from './standardStems';

describe('standardStems', () => {
  it('defines 50-110 mm step 10 standard lengths and +/-6, +/-17 angles', () => {
    expect([...STANDARD_STEM_LENGTHS]).toEqual([50, 60, 70, 80, 90, 100, 110]);
    expect([...STANDARD_STEM_ANGLES]).toEqual([-17, -6, 6, 17]);
    expect(STANDARD_STEM_CLAMP_STACK_MM).toBe(40);
    expect(STANDARD_SPACER_CHIPS).toContain(0);
    expect(STANDARD_SPACER_CHIPS).toContain(10);
    expect(STANDARD_SPACER_CHIPS).toContain(40);
  });

  it('keeps all standard stem and HTA preset values inside core ranges', () => {
    for (const length of STANDARD_STEM_LENGTHS) {
      expect(length).toBeGreaterThanOrEqual(RANGES.stem.lengthMm.min);
      expect(length).toBeLessThanOrEqual(RANGES.stem.lengthMm.max);
    }
    for (const angle of STANDARD_STEM_ANGLES) {
      expect(angle).toBeGreaterThanOrEqual(RANGES.stem.angleDeg.min);
      expect(angle).toBeLessThanOrEqual(RANGES.stem.angleDeg.max);
    }
    const defaultHta = HTA_PRESETS.find((preset) => preset.isDefault);
    expect(defaultHta?.value).toBe(70.5);
    expect(defaultHta?.category).toMatch(/gravel/i);
    for (const preset of HTA_PRESETS) {
      expect(preset.value).toBeGreaterThanOrEqual(RANGES.htaDeg.min);
      expect(preset.value).toBeLessThanOrEqual(RANGES.htaDeg.max);
    }
  });

  it('detects standard vs non-standard stem combinations', () => {
    expect(isStandardStem(90, -6)).toBe(true);
    expect(isStandardStem(110, 17)).toBe(true);
    expect(isStandardStem(95, -6)).toBe(false);
    expect(isStandardStem(100, -10)).toBe(false);
  });
});
