import { describe, expect, it } from 'vitest';
import { RANGES } from '../core/types';
import type { BarGeometry, StemFitGeometry } from '../core/types';
import { CATALOG_PRESETS, getCatalogPresetsByKind } from './presets';

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function checkStemGeometry(spec: StemFitGeometry): void {
  expect(spec.lengthMm).toBeGreaterThanOrEqual(RANGES.stem.lengthMm.min);
  expect(spec.lengthMm).toBeLessThanOrEqual(RANGES.stem.lengthMm.max);
  expect(spec.angleDeg).toBeGreaterThanOrEqual(RANGES.stem.angleDeg.min);
  expect(spec.angleDeg).toBeLessThanOrEqual(RANGES.stem.angleDeg.max);
  expect(spec.clampStackMm).toBeGreaterThanOrEqual(RANGES.stem.clampStackMm.min);
  expect(spec.clampStackMm).toBeLessThanOrEqual(RANGES.stem.clampStackMm.max);
}

function checkBarGeometry(spec: BarGeometry): void {
  const ranges = RANGES.bar;
  const checks: Array<[number, { min: number; max: number }]> = [
    [spec.widthMm, ranges.widthMm],
    [spec.reachMm, ranges.reachMm],
    [spec.dropMm, ranges.dropMm],
    [spec.riseMm, ranges.riseMm],
    [spec.flareDeg, ranges.flareDeg],
    [spec.backsweepDeg, ranges.backsweepDeg],
  ];
  for (const [value, range] of checks) {
    expect(Number.isFinite(value)).toBe(true);
    expect(value).toBeGreaterThanOrEqual(range.min);
    expect(value).toBeLessThanOrEqual(range.max);
  }
  expect(['hood-cc', 'oo', 'drop-cc']).toContain(spec.widthMode);
}

describe('curated catalog metadata', () => {
  it('contains at least 12 curated entries', () => {
    expect(CATALOG_PRESETS.length).toBeGreaterThanOrEqual(12);
  });

  it('has unique kebab-case ids', () => {
    const ids = CATALOG_PRESETS.map((preset) => preset.meta.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(KEBAB_RE);
  });

  it('has complete provenance metadata on every entry', () => {
    for (const preset of CATALOG_PRESETS) {
      const meta = preset.meta;
      expect(meta.name.trim().length).toBeGreaterThan(0);
      expect(meta.sourceUrl).toMatch(/^https:\/\//);
      expect(() => new URL(meta.sourceUrl)).not.toThrow();
      expect(meta.modelYearOrSku.trim().length).toBeGreaterThan(0);
      expect(meta.lastVerified).toMatch(DATE_RE);
      expect(Number.isNaN(Date.parse(`${meta.lastVerified}T00:00:00Z`))).toBe(false);
    }
  });

  it('requires measureMethod for handlebar and cockpit entries and matches widthMode', () => {
    for (const preset of CATALOG_PRESETS) {
      if (preset.kind === 'handlebar') {
        expect(preset.meta.measureMethod).toBeDefined();
        expect(preset.spec.widthMode).toBe(preset.meta.measureMethod);
      } else if (preset.kind === 'cockpit') {
        expect(preset.meta.measureMethod).toBeDefined();
        expect(preset.bar.widthMode).toBe(preset.meta.measureMethod);
      }
    }
  });

  it('keeps every geometry value inside the documented input ranges', () => {
    for (const preset of CATALOG_PRESETS) {
      if (preset.kind === 'handlebar') {
        checkBarGeometry(preset.spec);
      } else if (preset.kind === 'stem') {
        checkStemGeometry(preset.spec);
      } else {
        checkStemGeometry(preset.stem);
        checkBarGeometry(preset.bar);
      }
    }
  });

  it('excludes the unverified Accent Cyclone integrated cockpit', () => {
    expect(CATALOG_PRESETS.some((preset) => /accent|cyclone/i.test(preset.meta.id))).toBe(false);
    expect(CATALOG_PRESETS.some((preset) => /accent|cyclone/i.test(preset.meta.name))).toBe(false);
  });
});

describe('curated catalog coverage', () => {
  const bars = getCatalogPresetsByKind('handlebar');
  const stems = getCatalogPresetsByKind('stem');
  const cockpits = getCatalogPresetsByKind('cockpit');

  it('covers every width mode, flare, rise, backsweep, clamp-stack and integrated cockpit', () => {
    const barSpecs = bars.map((preset) => preset.kind === 'handlebar' && preset.spec).filter(Boolean);
    const modes = new Set(barSpecs.map((spec) => (spec ? spec.widthMode : '')));
    expect(modes.has('hood-cc')).toBe(true);
    expect(modes.has('oo')).toBe(true);
    expect(modes.has('drop-cc')).toBe(true);
    expect(barSpecs.some((spec) => spec && spec.flareDeg > 0)).toBe(true);
    expect(barSpecs.some((spec) => spec && spec.riseMm !== 0)).toBe(true);
    expect(barSpecs.some((spec) => spec && spec.backsweepDeg > 0)).toBe(true);
    expect(barSpecs.some((spec) => spec && spec.backsweepDeg < 0)).toBe(true);
    const stemSpecs = stems.map((preset) => (preset.kind === 'stem' ? preset.spec : null));
    expect(stemSpecs.some((spec) => spec && spec.clampStackMm !== 40)).toBe(true);
    expect(cockpits.length).toBeGreaterThanOrEqual(1);
  });

  it('includes the seeded Zipp Service Course 70 XPLR bar with exact TC6 geometry', () => {
    const preset = bars.find((item) => item.meta.id === 'zipp-service-course-70-xplr-42');
    expect(preset).toBeDefined();
    if (!preset || preset.kind !== 'handlebar') throw new Error('missing Zipp XPLR preset');
    expect(preset.spec).toEqual({
      widthMm: 420,
      widthMode: 'hood-cc',
      reachMm: 70,
      dropMm: 115,
      riseMm: 0,
      flareDeg: 5,
      backsweepDeg: 3,
    });
    expect(preset.meta.sourceUrl).toBe('https://www.sram.com/en/zipp/models/hb-dbsc-70x-a2');
  });

  it('includes the legacy PRO PLT Compact 38 reference bar', () => {
    const preset = bars.find((item) => item.meta.id === 'pro-plt-compact-38-2021');
    expect(preset).toBeDefined();
    if (!preset || preset.kind !== 'handlebar') throw new Error('missing PRO PLT preset');
    expect(preset.spec.widthMm).toBe(380);
    expect(preset.spec.reachMm).toBe(75);
    expect(preset.spec.dropMm).toBe(128);
    expect(preset.spec.widthMode).toBe('hood-cc');
  });

  it('includes a stem with a non-default clamp stack (verified Ritchey 42 mm)', () => {
    const preset = stems.find((item) => item.meta.id === 'ritchey-comp-4-axis-44-100');
    expect(preset).toBeDefined();
    if (!preset || preset.kind !== 'stem') throw new Error('missing Ritchey stem');
    expect(preset.spec.clampStackMm).toBe(42);
    expect(preset.meta.faceplateWidthMm).toBe(44);
  });

  it('includes the Orbea Terra (2020) demo parts with verified provenance', () => {
    const oc1 = bars.find((item) => item.meta.id === 'orbea-oc1-all-road-42');
    expect(oc1).toBeDefined();
    if (!oc1 || oc1.kind !== 'handlebar') throw new Error('missing Orbea OC1 All Road bar');
    expect(oc1.spec).toEqual({
      widthMm: 420,
      widthMode: 'hood-cc',
      reachMm: 80,
      dropMm: 125,
      riseMm: 0,
      flareDeg: 12,
      backsweepDeg: 0,
    });

    const proAero = bars.find((item) => item.meta.id === 'pro-discover-aero-carbon-40');
    expect(proAero).toBeDefined();
    if (!proAero || proAero.kind !== 'handlebar') throw new Error('missing PRO Discover Aero Carbon');
    expect(proAero.spec).toEqual({
      widthMm: 400,
      widthMode: 'hood-cc',
      reachMm: 72,
      dropMm: 100,
      riseMm: 0,
      flareDeg: 12,
      backsweepDeg: -4,
    });
    expect(proAero.meta.sourceNote).toContain('4° forward sweep');
    expect(proAero.meta.sourceNote).not.toMatch(/forward sweep[^.]*not modelled/i);
    expect(proAero.meta.sourceUrl).toBe(
      'https://www.pro-bikegear.com/products/pro-discover-aero-carbon-handlebar',
    );

    const rp10_90 = stems.find((item) => item.meta.id === 'orbea-oc-stem-rp10-90');
    const rp10_100 = stems.find((item) => item.meta.id === 'orbea-oc-stem-rp10-100');
    expect(rp10_90?.kind === 'stem' ? rp10_90.spec : null).toEqual({
      lengthMm: 90,
      angleDeg: -8,
      clampStackMm: 40,
    });
    expect(rp10_100?.kind === 'stem' ? rp10_100.spec : null).toEqual({
      lengthMm: 100,
      angleDeg: -8,
      clampStackMm: 40,
    });
    expect(rp10_90?.meta.sourceUrl).toBe('https://www.orbea.com/en-pl/oc-stem-rp10');
  });

  it('has a healthy mix of handlebars, stems and integrated cockpits', () => {
    expect(bars.length).toBe(14);
    expect(stems.length).toBe(6);
    expect(cockpits.length).toBe(2);
    expect(CATALOG_PRESETS.length).toBe(22);
  });
});
