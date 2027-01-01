import { describe, expect, it } from 'vitest';
import { computeComparisonKinematics, computeDelta, computeSetup } from '../../core/kinematics';
import type { ComparisonState } from '../../core/types';
import { createDefaultScenario } from '../../data/defaultScenario';
import {
  boxCandidates,
  clampTransformZoom,
  computeScaleBar,
  computeStageBounds,
  computeTransformForMode,
  COCKPIT_PADDING_MM,
  dashArray,
  deltaReadoutLines,
  fitViewTransform,
  FIT_PADDING_MM,
  fullCoordinatesText,
  gridIntervals,
  markerPath,
  overlapArea,
  panViewTransform,
  placeBoxes,
  placeTooltipBox,
  projectPoint,
  projectSetup,
  textBoxSize,
  viewAriaLabel,
  viewBoxFromTransform,
  viewRelevantText,
  zoomViewTransform,
} from './svgHelpers';
import type { BoxRect, Bounds, SetupInput, ViewBox } from './svgHelpers';

function defaultInputs(): SetupInput[] {
  const scenario = createDefaultScenario();
  const setups: SetupInput[] = [];
  scenario.setups.forEach((setup) => {
    setups.push({ setup, kinematics: computeSetup(setup, scenario.htaDeg) });
  });
  return setups;
}

function expectClose(actual: number, expected: number, label = 'value'): void {
  expect(Math.abs(actual - expected), `${label}: ${actual} vs ${expected}`).toBeLessThanOrEqual(
    0.02,
  );
}

describe('orthographic projections', () => {
  const point = { x: 10, y: 20, z: 5 };

  it('maps Side, Top and Front consistently with 04 §7', () => {
    expect(projectPoint('side', point)).toEqual({ x: 10, y: -20 });
    expect(projectPoint('top', point)).toEqual({ x: 5, y: -10 });
    expect(projectPoint('front', point)).toEqual({ x: 5, y: -20 });
  });

  it('projects default setup geometry and mirrors Top/Front left side', () => {
    const scenario = createDefaultScenario();
    const setupB = scenario.setups[1];
    if (!setupB) throw new Error('missing setup B');
    const kinematics = computeSetup(setupB, scenario.htaDeg);

    const side = projectSetup('side', kinematics);
    expect(side.mirrored).toBeNull();
    expectClose(side.hoods.x, 156.5525, 'side hoods x');
    expectClose(side.hoods.y, -42.0676, 'side hoods y');

    const top = projectSetup('top', kinematics);
    expectClose(top.hoods.x, 210, 'top hoods x');
    expectClose(top.hoods.y, -156.5525, 'top hoods y');
    expect(top.mirrored).not.toBeNull();
    expectClose(top.mirrored?.hoods.x ?? 0, -210, 'top mirrored hoods x');
    expectClose(top.mirrored?.hoods.y ?? 0, -156.5525, 'top mirrored hoods y');

    const front = projectSetup('front', kinematics);
    expectClose(front.hoods.x, 210, 'front hoods x');
    expectClose(front.hoods.y, -42.0676, 'front hoods y');
    expectClose(front.mirrored?.hoods.x ?? 0, -210, 'front mirrored hoods x');
  });

  it('projects steerer stack segment endpoints', () => {
    const scenario = createDefaultScenario();
    const setupA = scenario.setups[0];
    if (!setupA) throw new Error('missing setup A');
    const kinematics = computeSetup(setupA, scenario.htaDeg);
    const side = projectSetup('side', kinematics);
    expect(side.origin).toEqual({ x: 0, y: 0 });
    expectClose(side.dustEnd.x, -3.3381, 'dustEnd x');
    expectClose(side.spacersEnd.x, -6.6761, 'spacersEnd x');
    expectClose(side.clampEnd.x, -20.0284, 'clampEnd x');
    expectClose(side.clampEnd.y, -56.5585, 'clampEnd svg y');
  });
});

describe('bounds and Fit / Zoom to cockpit transforms', () => {
  const inputs = defaultInputs();

  it('pads fit bounds by FIT_PADDING_MM around projected points', () => {
    const sideFit = computeStageBounds('side', inputs, 'fit');
    const geoms = inputs.map(({ kinematics }) => projectSetup('side', kinematics));
    const allPoints = geoms.flatMap((g) =>
      [
        g.origin,
        g.dustEnd,
        g.spacersEnd,
        g.clampEnd,
        g.steerer,
        g.clamp,
        g.clampZoneEnd,
        g.shoulder,
        g.tops,
        g.hoods,
        g.drops,
        g.dropTail,
      ].map((p) => p),
    );
    const rawMinX = Math.min(...allPoints.map((p) => p.x));
    const rawMaxX = Math.max(...allPoints.map((p) => p.x));
    const rawMinY = Math.min(...allPoints.map((p) => p.y));
    const rawMaxY = Math.max(...allPoints.map((p) => p.y));
    expectClose(sideFit.minX, rawMinX - FIT_PADDING_MM, 'minX padding');
    expectClose(sideFit.maxX, rawMaxX + FIT_PADDING_MM, 'maxX padding');
    expectClose(sideFit.minY, rawMinY - FIT_PADDING_MM, 'minY padding');
    expectClose(sideFit.maxY, rawMaxY + FIT_PADDING_MM, 'maxY padding');
  });

  it('zooms to cockpit with smaller bounds than fit', () => {
    const fit = computeStageBounds('side', inputs, 'fit');
    const cockpit = computeStageBounds('side', inputs, 'cockpit');
    expect(cockpit.minX).toBeGreaterThanOrEqual(fit.minX);
    expect(cockpit.maxX).toBeLessThanOrEqual(fit.maxX);
    expect(cockpit.minY).toBeGreaterThanOrEqual(fit.minY);
    expect(cockpit.maxY).toBeLessThanOrEqual(fit.maxY);
    expect(cockpit.maxX - cockpit.minX).toBeLessThanOrEqual(fit.maxX - fit.minX);
    expect(COCKPIT_PADDING_MM).toBeLessThan(FIT_PADDING_MM);
  });

  it('produces equal-aspect viewBoxes that contain the padded bounds', () => {
    for (const view of ['side', 'top', 'front'] as const) {
      for (const aspect of [0.8, 1.05, 1.55, 2.1]) {
        const bounds = computeStageBounds(view, inputs, 'fit');
        const transform = fitViewTransform(bounds, aspect);
        expect(transform.width).toBeGreaterThanOrEqual(bounds.maxX - bounds.minX - 1e-6);
        expect(transform.width).toBeGreaterThanOrEqual(
          (bounds.maxY - bounds.minY) * aspect - 1e-6,
        );
        const box = viewBoxFromTransform(transform, aspect);
        expectClose(box.width / box.height, aspect, 'aspect');
        expect(box.minX).toBeLessThanOrEqual(bounds.minX + 1e-6);
        expect(box.minX + box.width).toBeGreaterThanOrEqual(bounds.maxX - 1e-6);
        expect(box.minY).toBeLessThanOrEqual(bounds.minY + 1e-6);
        expect(box.minY + box.height).toBeGreaterThanOrEqual(bounds.maxY - 1e-6);
      }
    }
  });

  it('computeTransformForMode matches fit and cockpit bounds', () => {
    const cockpit = computeTransformForMode('front', inputs, 'cockpit', 1.55);
    const bounds = computeStageBounds('front', inputs, 'cockpit');
    const box = viewBoxFromTransform(cockpit, 1.55);
    expect(box.minX).toBeLessThanOrEqual(bounds.minX + 1e-6);
    expect(box.minY + box.height).toBeGreaterThanOrEqual(bounds.maxY - 1e-6);
  });

  it('handles empty setups without NaN', () => {
    const transform = computeTransformForMode('side', [], 'fit', 1.2);
    expect(Number.isFinite(transform.centerX)).toBe(true);
    expect(Number.isFinite(transform.width)).toBe(true);
    expect(transform.width).toBeGreaterThan(0);
  });

  it('keeps two-bike BB-aligned bounds tight around cockpits (never stretched to BB 0,0)', () => {
    const base = createDefaultScenario();
    const state: ComparisonState = {
      version: 1,
      htaDeg: 70.5,
      setups: [
        base.setups[0]!,
        base.setups[1]!,
        {
          id: 'C',
          label: 'Fuji Jari 56',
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
        bike1: { name: 'Terrel CF M', stackMm: 583, reachMm: 405 },
        bike2: { name: 'Fuji Jari 56', stackMm: 592, reachMm: 379, htaDeg: 72 },
      },
    };

    const kinematics = computeComparisonKinematics(state);
    const twoBikeInputs: SetupInput[] = state.setups.map((setup, index) => ({
      setup,
      kinematics: kinematics[index]!,
    }));

    const sideA = projectSetup('side', kinematics[0]!);
    const sideC = projectSetup('side', kinematics[2]!);
    expectClose(sideA.origin.x, 405, 'Bike 1 origin x');
    expectClose(sideA.origin.y, -583, 'Bike 1 origin y');
    expectClose(sideC.origin.x, 379, 'Bike 2 origin x');
    expectClose(sideC.origin.y, -592, 'Bike 2 origin y');
    expectClose(sideC.steerer.x, 366.6393, 'Bike 2 72deg steerer x');
    expectClose(sideC.steerer.y, -630.0423, 'Bike 2 72deg steerer y');

    const fit = computeStageBounds('side', twoBikeInputs, 'fit');
    const cockpit = computeStageBounds('side', twoBikeInputs, 'cockpit');
    expect(fit.minX).toBeGreaterThan(250);
    expect(fit.maxY).toBeLessThan(-400);
    expect(fit.maxX - fit.minX).toBeLessThan(400);
    expect(cockpit.minX).toBeGreaterThan(fit.minX);
    expect(cockpit.maxX - cockpit.minX).toBeLessThan(fit.maxX - fit.minX);
  });

  it('projects forward-swept tops monotonically forward in Top/Side views, leaves Front unchanged, and keeps bounds enclosing shoulder/tops', () => {
    const base = createDefaultScenario();
    const straightSetup = {
      ...base.setups[0]!,
      bar: {
        widthMm: 520,
        widthMode: 'hood-cc' as const,
        reachMm: 50,
        dropMm: 120,
        riseMm: 0,
        flareDeg: 0,
        backsweepDeg: 0,
      },
    };
    const forwardSetup = {
      ...base.setups[1]!,
      bar: {
        ...straightSetup.bar,
        backsweepDeg: -10,
      },
    };

    const kStraight = computeSetup(straightSetup, 72);
    const kForward = computeSetup(forwardSetup, 72);

    const topFwd = projectSetup('top', kForward);
    expect(topFwd.clamp.y).toBeGreaterThan(topFwd.tops.y);
    expect(topFwd.tops.y).toBeGreaterThan(topFwd.shoulder.y);
    expect(topFwd.shoulder.y).toBeGreaterThan(topFwd.hoods.y);

    const sideFwd = projectSetup('side', kForward);
    expect(sideFwd.clamp.x).toBeLessThan(sideFwd.tops.x);
    expect(sideFwd.tops.x).toBeLessThan(sideFwd.shoulder.x);
    expect(sideFwd.shoulder.x).toBeLessThan(sideFwd.hoods.x);

    const frontStraight = projectSetup('front', kStraight);
    const frontFwd = projectSetup('front', kForward);
    expectClose(frontFwd.shoulder.x, frontStraight.shoulder.x, 'front shoulder x unchanged');
    expectClose(frontFwd.tops.x, frontStraight.tops.x, 'front tops x unchanged');
    expectClose(frontFwd.hoods.x, frontStraight.hoods.x, 'front hoods x unchanged');

    const inputs: SetupInput[] = [{ setup: forwardSetup, kinematics: kForward }];
    for (const mode of ['fit', 'cockpit'] as const) {
      const topBounds = computeStageBounds('top', inputs, mode);
      expect(topFwd.shoulder.y).toBeGreaterThanOrEqual(topBounds.minY);
      expect(topFwd.shoulder.y).toBeLessThanOrEqual(topBounds.maxY);
      expect(topFwd.tops.y).toBeGreaterThanOrEqual(topBounds.minY);
      expect(topFwd.tops.y).toBeLessThanOrEqual(topBounds.maxY);

      const sideBounds = computeStageBounds('side', inputs, mode);
      expect(sideFwd.shoulder.x).toBeGreaterThanOrEqual(sideBounds.minX);
      expect(sideFwd.shoulder.x).toBeLessThanOrEqual(sideBounds.maxX);
      expect(sideFwd.tops.x).toBeGreaterThanOrEqual(sideBounds.minX);
      expect(sideFwd.tops.x).toBeLessThanOrEqual(sideBounds.maxX);
    }
  });
});

describe('zoom, pan and clamping', () => {
  const base = { centerX: 100, centerY: 50, width: 200 };

  it('zooms around the centre', () => {
    const next = zoomViewTransform(base, 0.5);
    expect(next.width).toBe(100);
    expect(next.centerX).toBe(100);
    expect(next.centerY).toBe(50);
  });

  it('zooms around an anchor keeping the anchor relative position', () => {
    const anchor = { x: 120, y: 60 };
    const next = zoomViewTransform(base, 0.5, anchor);
    expect(next.width).toBe(100);
    expectClose(next.centerX, anchor.x + (base.centerX - anchor.x) * 0.5, 'centerX');
    expectClose(next.centerY, anchor.y + (base.centerY - anchor.y) * 0.5, 'centerY');
    const before = viewBoxFromTransform(base, 2);
    const after = viewBoxFromTransform(next, 2);
    const relBefore = (anchor.x - before.minX) / before.width;
    const relAfter = (anchor.x - after.minX) / after.width;
    expectClose(relAfter, relBefore, 'anchor relative');
  });

  it('clamps zoom between 0.5× and 4× auto-fit', () => {
    const fit = { centerX: 0, centerY: 0, width: 400 };
    const tooClose = clampTransformZoom({ centerX: 10, centerY: 5, width: 50 }, fit);
    expect(tooClose.width).toBe(100);
    expect(tooClose.centerX).toBe(10);
    const tooFar = clampTransformZoom({ centerX: 0, centerY: 0, width: 2000 }, fit);
    expect(tooFar.width).toBe(800);
    const inside = clampTransformZoom({ centerX: 0, centerY: 0, width: 200 }, fit);
    expect(inside.width).toBe(200);
  });

  it('pans viewBox opposite the drag direction', () => {
    const panned = panViewTransform(base, 20, -10);
    expect(panned.centerX).toBe(80);
    expect(panned.centerY).toBe(60);
    expect(panned.width).toBe(200);
  });

  it('view transforms never alter kinematics or deltas', () => {
    const scenario = createDefaultScenario();
    const setupA = scenario.setups[0];
    const setupB = scenario.setups[1];
    if (!setupA || !setupB) throw new Error('missing default setups');
    const beforeA = computeSetup(setupA, scenario.htaDeg);
    const beforeB = computeSetup(setupB, scenario.htaDeg);
    const beforeDelta = computeDelta(beforeA, beforeB);

    const inputs = defaultInputs();
    const transform = computeTransformForMode('side', inputs, 'fit', 1.2);
    const zoomed = clampTransformZoom(zoomViewTransform(transform, 0.4, { x: 10, y: 10 }), transform);
    const panned = panViewTransform(zoomed, 35, -18);
    viewBoxFromTransform(panned, 1.2);

    const afterA = computeSetup(setupA, scenario.htaDeg);
    const afterB = computeSetup(setupB, scenario.htaDeg);
    const afterDelta = computeDelta(afterA, afterB);
    expect(afterA).toEqual(beforeA);
    expect(afterB).toEqual(beforeB);
    expect(afterDelta).toEqual(beforeDelta);
  });
});

describe('markers, dashes, grid and scale bar', () => {
  it('maps marker shapes deterministically', () => {
    expect(markerPath('circle', 0, 0, 5)).toBe('M -5 0 a 5 5 0 1 0 10 0 a 5 5 0 1 0 -10 0 Z');
    expect(markerPath('diamond', 0, 0, 5)).toBe('M 0 -5 L 5 0 L 0 5 L -5 0 Z');
    const triangle = markerPath('triangle', 0, 0, 5);
    expect(triangle).toContain('L');
    expect(triangle).not.toBe(markerPath('diamond', 0, 0, 5));
    expect(triangle).not.toBe(markerPath('circle', 0, 0, 5));
  });

  it('maps dash patterns at screen-stable scale', () => {
    expect(dashArray('solid', 1)).toBeUndefined();
    expect(dashArray('long-dash', 1)).toBe('9 6');
    expect(dashArray('long-dash', 2)).toBe('4.5 3');
    expect(dashArray('dotted', 1)).toBe('1.5 4.5');
    expect(dashArray('dotted', 2)).toBe('0.75 2.25');
  });

  it('chooses adaptive grid intervals from the allowed set', () => {
    const allowed = new Set([10, 20, 50, 100]);
    const cases: Array<[number, number, number]> = [
      [200, 10, 50],
      [380, 10, 50],
      [381, 20, 100],
      [900, 20, 100],
      [1200, 50, 100],
      [1800, 50, 100],
      [2000, 100, 100],
    ];
    for (const [span, minor, major] of cases) {
      const result = gridIntervals(span);
      expect(result.minorMm).toBe(minor);
      expect(result.majorMm).toBe(major);
      expect(allowed.has(result.minorMm)).toBe(true);
      expect(allowed.has(result.majorMm)).toBe(true);
      expect(result.minorMm).toBeLessThanOrEqual(result.majorMm);
    }
  });

  it('aligns scale bar to full grid steps on exact grid lines across views and zooms', () => {
    const cases: Array<{ name: string; viewBox: ViewBox; pxPerMm: number; expectedMm: number }> = [
      {
        name: 'zoomed side (10/50 grid)',
        viewBox: { minX: -50, minY: -120, width: 320, height: 220 },
        pxPerMm: 2,
        expectedMm: 50,
      },
      {
        name: 'default side (20/100 grid)',
        viewBox: { minX: -80, minY: -150, width: 480, height: 320 },
        pxPerMm: 1.4,
        expectedMm: 100,
      },
      {
        name: 'wide top/front (20/100 grid)',
        viewBox: { minX: -350, minY: -250, width: 700, height: 420 },
        pxPerMm: 0.9,
        expectedMm: 100,
      },
      {
        name: 'mobile narrow side (20/100 grid)',
        viewBox: { minX: -75, minY: -140, width: 430, height: 260 },
        pxPerMm: 0.85,
        expectedMm: 100,
      },
    ];
    for (const testCase of cases) {
      const bar = computeScaleBar(testCase.viewBox, testCase.pxPerMm);
      expect(bar.lengthMm, testCase.name).toBe(testCase.expectedMm);
      expect(bar.lengthMm % bar.stepMm, `${testCase.name} whole grid steps`).toBe(0);
      expectClose(bar.x2 - bar.x1, bar.lengthMm, `${testCase.name} span`);
      expectClose(Math.abs(bar.x1 % bar.stepMm), 0, `${testCase.name} x1 grid-aligned`);
      expectClose(Math.abs(bar.x2 % bar.stepMm), 0, `${testCase.name} x2 grid-aligned`);
      expect(bar.x1).toBeGreaterThanOrEqual(testCase.viewBox.minX);
      expect(bar.x2).toBeLessThanOrEqual(testCase.viewBox.minX + testCase.viewBox.width);
    }
  });
});

describe('label, callout and tooltip collision placement', () => {
  const bounds: Bounds = { minX: -100, minY: -100, maxX: 100, maxY: 100 };

  it('places two boxes at the same anchor without overlap', () => {
    const widthMm = 30;
    const heightMm = 10;
    const candidates = boxCandidates(widthMm, heightMm, 4);
    const placements = placeBoxes(
      [
        { id: 'a', anchor: { x: 0, y: 0 }, widthMm, heightMm, candidates },
        { id: 'b', anchor: { x: 0, y: 0 }, widthMm, heightMm, candidates },
      ],
      bounds,
      2,
    );
    expect(placements).toHaveLength(2);
    const [first, second] = placements;
    if (!first || !second) throw new Error('missing placements');
    expect(overlapArea(first, second)).toBe(0);
  });

  it('avoids obstacle boxes when a free candidate exists', () => {
    const widthMm = 20;
    const heightMm = 10;
    const obstacle: BoxRect = { x: 10, y: -8, width: 20, height: 16 };
    const placements = placeBoxes(
      [
        {
          id: 'label',
          anchor: { x: 0, y: 0 },
          widthMm,
          heightMm,
          candidates: boxCandidates(widthMm, heightMm, 6),
        },
      ],
      bounds,
      2,
      [obstacle],
    );
    const first = placements[0];
    if (!first) throw new Error('missing placement');
    expect(overlapArea(first, obstacle)).toBe(0);
  });

  it('clamps boxes inside the view bounds', () => {
    const placements = placeBoxes(
      [
        {
          id: 'edge',
          anchor: { x: 99, y: 99 },
          widthMm: 40,
          heightMm: 12,
          candidates: boxCandidates(40, 12, 2),
        },
      ],
      bounds,
      3,
    );
    const first = placements[0];
    if (!first) throw new Error('missing placement');
    expect(first.x).toBeGreaterThanOrEqual(bounds.minX + 3 - 1e-9);
    expect(first.x + first.width).toBeLessThanOrEqual(bounds.maxX - 3 + 1e-9);
    expect(first.y).toBeGreaterThanOrEqual(bounds.minY + 3 - 1e-9);
    expect(first.y + first.height).toBeLessThanOrEqual(bounds.maxY - 3 + 1e-9);
  });

  it('handles crowded tiny bounds without throwing', () => {
    const tiny: Bounds = { minX: -5, minY: -5, maxX: 5, maxY: 5 };
    const placements = placeBoxes(
      [
        { id: 'a', anchor: { x: 0, y: 0 }, widthMm: 30, heightMm: 10, candidates: [] },
        { id: 'b', anchor: { x: 0, y: 0 }, widthMm: 30, heightMm: 10, candidates: [] },
      ],
      tiny,
      0,
    );
    expect(placements).toHaveLength(2);
    for (const placement of placements) {
      expect(Number.isFinite(placement.x)).toBe(true);
      expect(Number.isFinite(placement.y)).toBe(true);
    }
  });

  it('computes overlap area correctly', () => {
    const a: BoxRect = { x: 0, y: 0, width: 10, height: 10 };
    expect(overlapArea(a, { x: 5, y: 5, width: 10, height: 10 })).toBe(25);
    expect(overlapArea(a, { x: 10, y: 10, width: 5, height: 5 })).toBe(0);
    expect(overlapArea(a, { x: -20, y: 0, width: 10, height: 10 })).toBe(0);
  });

  it('generates symmetric candidate offsets around the box', () => {
    const candidates = boxCandidates(20, 8, 4);
    expect(candidates).toHaveLength(8);
    expect(candidates[0]).toEqual({ dx: 14, dy: 0 });
    expect(candidates[1]).toEqual({ dx: -14, dy: 0 });
    expect(candidates[2]).toEqual({ dx: 0, dy: -8 });
    expect(candidates[3]).toEqual({ dx: 0, dy: 8 });
  });

  it('sizes text boxes from lines and scale', () => {
    const one = textBoxSize(['Hoods'], 10, 1, 6);
    const two = textBoxSize(['Hoods', 'Drops'], 10, 1, 6);
    const long = textBoxSize(['B vs A · ΔX +12.4 · ΔY −16.6'], 10, 1, 6);
    const doubledScale = textBoxSize(['Hoods'], 10, 2, 6);
    expect(two.heightMm).toBeGreaterThan(one.heightMm);
    expect(long.widthMm).toBeGreaterThan(one.widthMm);
    expectClose(doubledScale.widthMm, one.widthMm / 2, 'scale halves box');
  });

  it('flips and clamps the tooltip box inside the viewBox', () => {
    const viewBox: ViewBox = { minX: 0, minY: 0, width: 300, height: 200 };
    const size = { widthMm: 120, heightMm: 40 };
    const right = placeTooltipBox({ x: 280, y: 100 }, size, viewBox, 1);
    expect(right.x + right.width).toBeLessThanOrEqual(viewBox.width);
    expect(right.x).toBeLessThan(280);
    const bottom = placeTooltipBox({ x: 150, y: 195 }, size, viewBox, 1);
    expect(bottom.y + bottom.height).toBeLessThanOrEqual(viewBox.height);
    expect(bottom.y).toBeGreaterThanOrEqual(0);
    const normal = placeTooltipBox({ x: 80, y: 100 }, size, viewBox, 1);
    expect(normal.x).toBe(92);
  });
});

describe('readout text', () => {
  it('formats view-relevant and full coordinates with true minus signs', () => {
    const point = { x: 144.161, y: 58.7157, z: 210 };
    expect(viewRelevantText('side', point)).toBe('Reach 144.2 · Stack 58.7 mm');
    expect(viewRelevantText('top', point)).toBe('Width 420.0 · Reach 144.2 mm');
    expect(viewRelevantText('front', point)).toBe('Width 420.0 · Stack 58.7 mm');
    expect(fullCoordinatesText({ x: -13.3523, y: 37.7057, z: 0 })).toBe(
      'X −13.4 · Y 37.7 · W 0.0 mm',
    );
  });

  it('formats delta readout with direction words', () => {
    const lines = deltaReadoutLines({ dx: 12.3915, dy: -16.6481, dw: 0 }, 'B vs A');
    expect(lines[0]).toBe('B vs A: ΔX +12.4 longer · ΔY −16.6 lower');
    expect(lines[1]).toBe('ΔW 0.0 unchanged');
  });

  it('adds bottom-bracket context to SVG aria labels only in BB-aligned mode', () => {
    expect(viewAriaLabel('side', false)).not.toContain('bottom bracket');
    expect(viewAriaLabel('side', true)).toContain('aligned at bottom bracket');
    expect(viewAriaLabel('top', true)).toContain('aligned at bottom bracket');
    expect(viewAriaLabel('front', true)).toContain('aligned at bottom bracket');
  });
});
