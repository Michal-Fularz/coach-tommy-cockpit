import { describe, expect, it } from 'vitest';
import { createFrameDraft, validateFrameDraft } from './FrameEditorModal';

describe('validateFrameDraft', () => {
  it('accepts valid frame values and trims bike name', () => {
    const result = validateFrameDraft({
      name: '  Propain Terrel CF (M)  ',
      stackMm: '583',
      reachMm: '405',
      htaDeg: '70.5',
    });
    expect(result.errors).toEqual({});
    expect(result.valid).toEqual({
      name: 'Propain Terrel CF (M)',
      stackMm: 583,
      reachMm: 405,
      htaDeg: 70.5,
    });
  });

  it('omits name when blank or whitespace-only', () => {
    const result = validateFrameDraft({
      name: '   ',
      stackMm: '592',
      reachMm: '379',
      htaDeg: '72',
    });
    expect(result.errors).toEqual({});
    expect(result.valid).toEqual({
      stackMm: 592,
      reachMm: 379,
      htaDeg: 72,
    });
    expect(result.valid?.name).toBeUndefined();
  });

  it('rejects empty stack, reach, and HTA fields', () => {
    const result = validateFrameDraft({
      name: '',
      stackMm: '',
      reachMm: '   ',
      htaDeg: '',
    });
    expect(result.valid).toBeUndefined();
    expect(result.errors.stackMm).toContain('450–700');
    expect(result.errors.reachMm).toContain('300–520');
    expect(result.errors.htaDeg).toContain('65–76');
  });

  it('rejects out-of-range numeric values and non-numeric strings', () => {
    const low = validateFrameDraft({
      name: 'Bike',
      stackMm: '449',
      reachMm: '299',
      htaDeg: '64.5',
    });
    expect(low.valid).toBeUndefined();
    expect(low.errors.stackMm).toBeDefined();
    expect(low.errors.reachMm).toBeDefined();
    expect(low.errors.htaDeg).toBeDefined();

    const high = validateFrameDraft({
      name: 'Bike',
      stackMm: '701',
      reachMm: '521',
      htaDeg: '76.5',
    });
    expect(high.valid).toBeUndefined();
    expect(high.errors.stackMm).toBeDefined();
    expect(high.errors.reachMm).toBeDefined();
    expect(high.errors.htaDeg).toBeDefined();

    const nonNumeric = validateFrameDraft({
      name: 'Bike',
      stackMm: 'abc',
      reachMm: 'NaN',
      htaDeg: 'Infinity',
    });
    expect(nonNumeric.valid).toBeUndefined();
    expect(nonNumeric.errors.stackMm).toBeDefined();
    expect(nonNumeric.errors.reachMm).toBeDefined();
    expect(nonNumeric.errors.htaDeg).toBeDefined();
  });

  it('rejects trimmed bike names longer than 40 characters', () => {
    const result = validateFrameDraft({
      name: 'x'.repeat(41),
      stackMm: '583',
      reachMm: '405',
      htaDeg: '70.5',
    });
    expect(result.valid).toBeUndefined();
    expect(result.errors.name).toContain('40');
  });

  it('round-trips createFrameDraft cleanly', () => {
    const draft = createFrameDraft({
      name: 'Fuji Jari 56',
      stackMm: 592,
      reachMm: 379,
      htaDeg: 72,
    });
    expect(validateFrameDraft(draft).valid).toEqual({
      name: 'Fuji Jari 56',
      stackMm: 592,
      reachMm: 379,
      htaDeg: 72,
    });
  });
});
