import { describe, expect, it } from 'vitest';
import { RANGES } from '../core/types';
import { MAX_BIKE_NAME_LENGTH } from '../core/validation';
import { BIKE_FRAME_PRESETS } from './bikePresets';

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

describe('curated bike frame presets', () => {
  it('ships the 3 verified frame-only presets', () => {
    expect(BIKE_FRAME_PRESETS).toHaveLength(3);
    expect(BIKE_FRAME_PRESETS.map((preset) => preset.id)).toEqual([
      'propain-terrel-cf-m',
      'fuji-jari-carbon-1-1-2020-56',
      'accent-cyclone-disc-2023-l',
    ]);
  });

  it('enforces unique kebab-case ids and complete provenance metadata', () => {
    const ids = BIKE_FRAME_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const preset of BIKE_FRAME_PRESETS) {
      expect(preset.id).toMatch(KEBAB_RE);
      expect(preset.name.trim().length).toBeGreaterThan(0);
      expect(preset.name.trim().length).toBeLessThanOrEqual(MAX_BIKE_NAME_LENGTH);
      expect(preset.sourceUrl).toMatch(/^https:\/\//);
      expect(preset.sourceUrl).not.toContain('vertexaisearch.cloud.google.com');
      expect(() => new URL(preset.sourceUrl)).not.toThrow();
      expect(preset.modelYearOrSku.trim().length).toBeGreaterThan(0);
      expect(preset.lastVerified).toMatch(DATE_RE);
      expect(Number.isNaN(Date.parse(`${preset.lastVerified}T00:00:00Z`))).toBe(false);
    }
  });

  it('keeps stack, reach, and HTA inside documented ranges and matches TC7/reference geometry', () => {
    for (const preset of BIKE_FRAME_PRESETS) {
      expect(preset.stackMm).toBeGreaterThanOrEqual(RANGES.frame.stackMm.min);
      expect(preset.stackMm).toBeLessThanOrEqual(RANGES.frame.stackMm.max);
      expect(preset.reachMm).toBeGreaterThanOrEqual(RANGES.frame.reachMm.min);
      expect(preset.reachMm).toBeLessThanOrEqual(RANGES.frame.reachMm.max);
      expect(preset.htaDeg).toBeGreaterThanOrEqual(RANGES.htaDeg.min);
      expect(preset.htaDeg).toBeLessThanOrEqual(RANGES.htaDeg.max);
    }

    const terrel = BIKE_FRAME_PRESETS.find((item) => item.id === 'propain-terrel-cf-m');
    expect(terrel).toMatchObject({ stackMm: 583, reachMm: 405, htaDeg: 70.5 });

    const fuji = BIKE_FRAME_PRESETS.find((item) => item.id === 'fuji-jari-carbon-1-1-2020-56');
    expect(fuji).toMatchObject({ stackMm: 592, reachMm: 379, htaDeg: 72 });

    const accent = BIKE_FRAME_PRESETS.find((item) => item.id === 'accent-cyclone-disc-2023-l');
    expect(accent).toMatchObject({ stackMm: 572, reachMm: 393, htaDeg: 73.5 });
  });
});
