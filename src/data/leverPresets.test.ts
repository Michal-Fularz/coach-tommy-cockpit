import { describe, expect, it } from 'vitest';
import { RANGES } from '../core/types';
import {
  findLeverPresetByOffset,
  formatHoodOffsetLabel,
  LEVER_PRESETS,
} from './leverPresets';

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

describe('lever / hood reach offset presets', () => {
  it('ships the 5 expected presets with unique IDs and distinct integer offsets', () => {
    expect(LEVER_PRESETS).toHaveLength(5);
    expect(LEVER_PRESETS.map((preset) => preset.id)).toEqual([
      'bare-tube',
      'campagnolo-ergopower',
      'shimano-mechanical',
      'shimano-di2-grx',
      'sram-axs',
    ]);
    const offsets = LEVER_PRESETS.map((preset) => preset.offsetMm);
    expect(new Set(offsets).size).toBe(offsets.length);
    for (const offset of offsets) {
      expect(Number.isInteger(offset)).toBe(true);
      expect(offset).toBeGreaterThanOrEqual(RANGES.hoodOffsetMm.min);
      expect(offset).toBeLessThanOrEqual(RANGES.hoodOffsetMm.max);
    }
    expect(LEVER_PRESETS[0]?.offsetMm).toBe(0);
  });

  it('enforces complete provenance and explicit estimate notes on every non-bare preset', () => {
    for (const preset of LEVER_PRESETS) {
      expect(preset.id).toMatch(KEBAB_RE);
      expect(preset.name.trim().length).toBeGreaterThan(0);
      expect(preset.shortLabel.trim().length).toBeGreaterThan(0);
      expect(preset.lastVerified).toMatch(DATE_RE);
      expect(Number.isNaN(Date.parse(`${preset.lastVerified}T00:00:00Z`))).toBe(false);
      expect(preset.sourceNote.trim().length).toBeGreaterThan(0);

      if (preset.offsetMm > 0) {
        expect(preset.sourceUrl, `${preset.id} sourceUrl`).toBeDefined();
        expect(preset.sourceUrl).toMatch(/^https:\/\//);
        expect(preset.sourceUrl).not.toContain('vertexaisearch.cloud.google.com');
        expect(() => new URL(preset.sourceUrl!)).not.toThrow();
        expect(preset.sourceNote.toLowerCase()).toContain('estimate');
      }
    }
  });

  it('resolves presets by offset and formats labels cleanly', () => {
    expect(findLeverPresetByOffset(0)?.id).toBe('bare-tube');
    expect(findLeverPresetByOffset(5)?.id).toBe('campagnolo-ergopower');
    expect(findLeverPresetByOffset(8)?.id).toBe('shimano-mechanical');
    expect(findLeverPresetByOffset(12)?.id).toBe('shimano-di2-grx');
    expect(findLeverPresetByOffset(15)?.id).toBe('sram-axs');
    expect(findLeverPresetByOffset(10)).toBeUndefined();

    expect(formatHoodOffsetLabel(0)).toBe('Off (bare tube)');
    expect(formatHoodOffsetLabel(12)).toBe('+12 mm · Shimano Di2/GRX (est.)');
    expect(formatHoodOffsetLabel(10)).toBe('+10 mm · Custom (est.)');
  });
});
