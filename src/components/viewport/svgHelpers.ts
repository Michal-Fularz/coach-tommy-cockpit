import { computeSteererSegments } from '../../core/kinematics';
import { formatFixed, formatSigned } from '../../core/format';
import { directionLabel, roundedDeltaVector } from '../../core/summary';
import type { CockpitSetup, DeltaResult, Point3D, PointDelta, SetupKinematics } from '../../core/types';
import type { SetupVisual } from '../../data/defaultScenario';

export type ViewKey = 'side' | 'top' | 'front';
export type BoundsMode = 'fit' | 'cockpit';

export interface ProjectedPoint {
  x: number;
  y: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface ViewBox {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

export interface ViewTransform {
  centerX: number;
  centerY: number;
  width: number;
}

export interface BoxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BoxPlacement extends BoxRect {
  id: string;
}

export interface BoxRequest {
  id: string;
  anchor: ProjectedPoint;
  widthMm: number;
  heightMm: number;
  candidates: Array<{ dx: number; dy: number }>;
}

export interface SetupInput {
  setup: CockpitSetup;
  kinematics: SetupKinematics;
}

export interface MirroredProjectedPoints {
  clampZoneEnd: ProjectedPoint;
  shoulder: ProjectedPoint;
  tops: ProjectedPoint;
  hoods: ProjectedPoint;
  drops: ProjectedPoint;
  dropTail: ProjectedPoint;
}

export interface ProjectedSetupGeometry {
  origin: ProjectedPoint;
  dustEnd: ProjectedPoint;
  spacersEnd: ProjectedPoint;
  clampEnd: ProjectedPoint;
  steerer: ProjectedPoint;
  clamp: ProjectedPoint;
  clampZoneEnd: ProjectedPoint;
  shoulder: ProjectedPoint;
  tops: ProjectedPoint;
  hoods: ProjectedPoint;
  drops: ProjectedPoint;
  dropTail: ProjectedPoint;
  mirrored: MirroredProjectedPoints | null;
}

export type MarkerShape = 'circle' | 'diamond' | 'triangle';
export type DashStyle = 'solid' | 'long-dash' | 'dotted';

export interface ViewDisplayOptions {
  grid: boolean;
  dimensions: boolean;
  labels: boolean;
}

export interface ViewSetupData {
  setup: CockpitSetup;
  kinematics: SetupKinematics;
  visual: SetupVisual;
  comparisonLabel?: string;
  delta?: DeltaResult;
}

export interface OrthoViewProps {
  setups: ViewSetupData[];
  htaDeg: number;
  viewBox: ViewBox;
  pxPerMm: number;
  display: ViewDisplayOptions;
}

export type PointName = 'Clamp' | 'Tops' | 'Hoods' | 'Drops';

export interface RenderMarker {
  key: string;
  setupId: string;
  setupLabel: string;
  visual: SetupVisual;
  pointName: PointName;
  side: 'center' | 'right' | 'left';
  x: number;
  y: number;
  point: Point3D;
  comparisonLabel?: string;
  delta?: PointDelta;
}

export interface DeltaArrow {
  id: string;
  from: ProjectedPoint;
  to: ProjectedPoint;
}

export interface LabelInput {
  id: string;
  text: string;
  anchor: ProjectedPoint;
}

export interface CalloutInput {
  id: string;
  lines: string[];
  anchor: ProjectedPoint;
}

export interface PositionedLabel extends BoxPlacement {
  text: string;
}

export interface PositionedCallout extends BoxPlacement {
  lines: string[];
}

export const LABEL_FONT_PX = 10.5;
export const CALLOUT_FONT_PX = 10;
export const CALLOUT_LINE_HEIGHT = 1.45;
export const CALLOUT_PADDING_PX = 7;
export const LABEL_PADDING_PX = 4;

export const DEFAULT_VIEW_ASPECTS: Record<ViewKey, number> = {
  side: 1.05,
  top: 1.55,
  front: 1.55,
};

export const FIT_PADDING_MM = 60;
export const COCKPIT_PADDING_MM = 28;

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 4;

export const VIEW_EYEBROWS: Record<ViewKey, string> = {
  side: 'SIDE · REACH × STACK',
  top: 'TOP · REACH × WIDTH',
  front: 'FRONT · WIDTH × STACK',
};

export const VIEW_AXIS_HINTS: Record<ViewKey, string> = {
  side: 'Reach → · Stack ↑',
  top: 'Width → · Reach ↑',
  front: 'Width → · Stack ↑',
};

export const VIEW_ARIA_LABELS: Record<ViewKey, string> = {
  side: 'Side blueprint view: reach versus stack for all active setups',
  top: 'Top blueprint view: reach versus width for all active setups',
  front: 'Front rider point-of-view blueprint view: width versus stack for all active setups',
};

export function projectPoint(view: ViewKey, point: Point3D): ProjectedPoint {
  switch (view) {
    case 'side':
      return { x: point.x, y: Object.is(-point.y, -0) ? 0 : -point.y };
    case 'top':
      return { x: point.z, y: Object.is(-point.x, -0) ? 0 : -point.x };
    case 'front':
      return { x: point.z, y: Object.is(-point.y, -0) ? 0 : -point.y };
  }
}

function mirrorPoint(point: Point3D): Point3D {
  return { x: point.x, y: point.y, z: -point.z };
}

export function projectSetup(
  view: ViewKey,
  setup: CockpitSetup,
  kinematics: SetupKinematics,
  htaDeg: number,
): ProjectedSetupGeometry {
  const segments = computeSteererSegments(setup, htaDeg);
  const geometry: ProjectedSetupGeometry = {
    origin: projectPoint(view, segments.origin),
    dustEnd: projectPoint(view, segments.dustEnd),
    spacersEnd: projectPoint(view, segments.spacersEnd),
    clampEnd: projectPoint(view, segments.clampEnd),
    steerer: projectPoint(view, kinematics.steerer),
    clamp: projectPoint(view, kinematics.clamp),
    clampZoneEnd: projectPoint(view, kinematics.clampZoneEnd),
    shoulder: projectPoint(view, kinematics.shoulder),
    tops: projectPoint(view, kinematics.tops),
    hoods: projectPoint(view, kinematics.hoods),
    drops: projectPoint(view, kinematics.drops),
    dropTail: projectPoint(view, kinematics.dropTail),
    mirrored: null,
  };

  if (view !== 'side') {
    geometry.mirrored = {
      clampZoneEnd: projectPoint(view, mirrorPoint(kinematics.clampZoneEnd)),
      shoulder: projectPoint(view, mirrorPoint(kinematics.shoulder)),
      tops: projectPoint(view, mirrorPoint(kinematics.tops)),
      hoods: projectPoint(view, mirrorPoint(kinematics.hoods)),
      drops: projectPoint(view, mirrorPoint(kinematics.drops)),
      dropTail: projectPoint(view, mirrorPoint(kinematics.dropTail)),
    };
  }
  return geometry;
}

export function boundsFromPoints(points: ProjectedPoint[]): Bounds {
  if (points.length === 0) {
    return { minX: -100, minY: -100, maxX: 100, maxY: 100 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    if (point.x < minX) minX = point.x;
    if (point.y < minY) minY = point.y;
    if (point.x > maxX) maxX = point.x;
    if (point.y > maxY) maxY = point.y;
  }
  return { minX, minY, maxX, maxY };
}

export function unionBounds(list: Bounds[]): Bounds {
  if (list.length === 0) return { minX: -100, minY: -100, maxX: 100, maxY: 100 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const b of list) {
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }
  return { minX, minY, maxX, maxY };
}

export function padBounds(bounds: Bounds, paddingMm: number): Bounds {
  return {
    minX: bounds.minX - paddingMm,
    minY: bounds.minY - paddingMm,
    maxX: bounds.maxX + paddingMm,
    maxY: bounds.maxY + paddingMm,
  };
}

export function boundsWidth(bounds: Bounds): number {
  return bounds.maxX - bounds.minX;
}

export function boundsHeight(bounds: Bounds): number {
  return bounds.maxY - bounds.minY;
}

function fitGeometryPoints(geom: ProjectedSetupGeometry): ProjectedPoint[] {
  const points: ProjectedPoint[] = [
    geom.origin,
    geom.dustEnd,
    geom.spacersEnd,
    geom.clampEnd,
    geom.steerer,
    geom.clamp,
    geom.clampZoneEnd,
    geom.shoulder,
    geom.tops,
    geom.hoods,
    geom.drops,
    geom.dropTail,
  ];
  if (geom.mirrored) {
    const m = geom.mirrored;
    points.push(m.clampZoneEnd, m.shoulder, m.tops, m.hoods, m.drops, m.dropTail);
  }
  return points;
}

function cockpitGeometryPoints(geom: ProjectedSetupGeometry): ProjectedPoint[] {
  const points: ProjectedPoint[] = [
    geom.origin,
    geom.steerer,
    geom.clamp,
    geom.clampZoneEnd,
    geom.shoulder,
    geom.tops,
    geom.hoods,
    geom.drops,
  ];
  if (geom.mirrored) {
    const m = geom.mirrored;
    points.push(m.clampZoneEnd, m.shoulder, m.tops, m.hoods, m.drops);
  }
  return points;
}

export function computeStageBounds(
  view: ViewKey,
  setups: SetupInput[],
  htaDeg: number,
  mode: BoundsMode,
): Bounds {
  const points: ProjectedPoint[] = [];
  for (const { setup, kinematics } of setups) {
    const geom = projectSetup(view, setup, kinematics, htaDeg);
    points.push(...(mode === 'fit' ? fitGeometryPoints(geom) : cockpitGeometryPoints(geom)));
  }
  const raw = boundsFromPoints(points);
  return padBounds(raw, mode === 'fit' ? FIT_PADDING_MM : COCKPIT_PADDING_MM);
}

export function fitViewTransform(bounds: Bounds, aspect: number): ViewTransform {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const width = Math.max(boundsWidth(bounds), boundsHeight(bounds) * safeAspect, 40);
  return {
    centerX: (bounds.minX + bounds.maxX) / 2,
    centerY: (bounds.minY + bounds.maxY) / 2,
    width,
  };
}

export function computeTransformForMode(
  view: ViewKey,
  setups: SetupInput[],
  htaDeg: number,
  mode: BoundsMode,
  aspect: number,
): ViewTransform {
  return fitViewTransform(computeStageBounds(view, setups, htaDeg, mode), aspect);
}

export function viewBoxFromTransform(transform: ViewTransform, aspect: number): ViewBox {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const height = transform.width / safeAspect;
  return {
    minX: transform.centerX - transform.width / 2,
    minY: transform.centerY - height / 2,
    width: transform.width,
    height,
  };
}

export function zoomViewTransform(
  transform: ViewTransform,
  factor: number,
  anchor?: ProjectedPoint,
): ViewTransform {
  const width = transform.width * factor;
  if (!anchor) {
    return { ...transform, width };
  }
  return {
    centerX: anchor.x + (transform.centerX - anchor.x) * factor,
    centerY: anchor.y + (transform.centerY - anchor.y) * factor,
    width,
  };
}

export function clampTransformZoom(
  transform: ViewTransform,
  fitTransform: ViewTransform,
  minZoom = MIN_ZOOM,
  maxZoom = MAX_ZOOM,
): ViewTransform {
  if (transform.width <= 0 || fitTransform.width <= 0) return transform;
  const zoom = fitTransform.width / transform.width;
  const clampedZoom = Math.min(maxZoom, Math.max(minZoom, zoom));
  if (Math.abs(clampedZoom - zoom) < 1e-9) return transform;
  return { ...transform, width: fitTransform.width / clampedZoom };
}

export function panViewTransform(
  transform: ViewTransform,
  dxMm: number,
  dyMm: number,
): ViewTransform {
  return {
    ...transform,
    centerX: transform.centerX - dxMm,
    centerY: transform.centerY - dyMm,
  };
}

export function markerPath(shape: MarkerShape, cx: number, cy: number, r: number): string {
  switch (shape) {
    case 'circle':
      return `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
    case 'diamond':
      return `M ${cx} ${cy - r} L ${cx + r} ${cy} L ${cx} ${cy + r} L ${cx - r} ${cy} Z`;
    case 'triangle': {
      const half = r * 1.05;
      const top = cy - r * 1.15;
      const bottom = cy + r * 0.9;
      return `M ${cx} ${top} L ${cx + half} ${bottom} L ${cx - half} ${bottom} Z`;
    }
  }
}

export function dashArray(dash: DashStyle, pxPerMm: number): string | undefined {
  const scale = pxPerMm > 0 ? pxPerMm : 1;
  switch (dash) {
    case 'solid':
      return undefined;
    case 'long-dash':
      return `${9 / scale} ${6 / scale}`;
    case 'dotted':
      return `${1.5 / scale} ${4.5 / scale}`;
  }
}

export function gridIntervals(spanMm: number): { minorMm: number; majorMm: number } {
  if (spanMm <= 380) return { minorMm: 10, majorMm: 50 };
  if (spanMm <= 900) return { minorMm: 20, majorMm: 100 };
  if (spanMm <= 1800) return { minorMm: 50, majorMm: 100 };
  return { minorMm: 100, majorMm: 100 };
}

export function scaleBarLength(pxPerMm: number): number {
  const choices = [10, 20, 50, 100];
  let chosen = 10;
  for (const mm of choices) {
    if (mm * pxPerMm <= 110) chosen = mm;
  }
  return chosen;
}

export function textBoxSize(
  lines: string[],
  fontPx: number,
  pxPerMm: number,
  paddingPx = 6,
  lineHeight = 1.35,
): { widthMm: number; heightMm: number } {
  const scale = pxPerMm > 0 ? pxPerMm : 1;
  const maxChars = Math.max(...lines.map((line) => line.length), 1);
  const widthPx = maxChars * fontPx * 0.62 + paddingPx * 2;
  const heightPx = lines.length * fontPx * lineHeight + paddingPx * 2;
  return { widthMm: widthPx / scale, heightMm: heightPx / scale };
}

export function boxCandidates(
  widthMm: number,
  heightMm: number,
  gapMm: number,
): Array<{ dx: number; dy: number }> {
  const halfW = widthMm / 2;
  const halfH = heightMm / 2;
  return [
    { dx: halfW + gapMm, dy: 0 },
    { dx: -halfW - gapMm, dy: 0 },
    { dx: 0, dy: -halfH - gapMm },
    { dx: 0, dy: halfH + gapMm },
    { dx: halfW + gapMm, dy: -halfH - gapMm },
    { dx: halfW + gapMm, dy: halfH + gapMm },
    { dx: -halfW - gapMm, dy: -halfH - gapMm },
    { dx: -halfW - gapMm, dy: halfH + gapMm },
  ];
}

export function overlapArea(a: BoxRect, b: BoxRect): number {
  const overlapWidth = Math.max(
    0,
    Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x),
  );
  const overlapHeight = Math.max(
    0,
    Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y),
  );
  return overlapWidth * overlapHeight;
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

export function placeBoxes(
  requests: BoxRequest[],
  bounds: Bounds,
  marginMm = 0,
  avoid: BoxRect[] = [],
): BoxPlacement[] {
  const placed: BoxPlacement[] = [];
  const minX = bounds.minX + marginMm;
  const minY = bounds.minY + marginMm;
  const maxXBound = bounds.maxX - marginMm;
  const maxYBound = bounds.maxY - marginMm;

  for (const request of requests) {
    const candidates =
      request.candidates.length > 0
        ? request.candidates
        : boxCandidates(request.widthMm, request.heightMm, 0);
    let best: BoxPlacement | null = null;
    let bestScore = Infinity;

    const maxX = Math.max(minX, maxXBound - request.widthMm);
    const maxY = Math.max(minY, maxYBound - request.heightMm);

    for (const candidate of candidates) {
      const rawX = request.anchor.x + candidate.dx - request.widthMm / 2;
      const rawY = request.anchor.y + candidate.dy - request.heightMm / 2;
      const x = clamp(rawX, minX, maxX);
      const y = clamp(rawY, minY, maxY);
      const candidateRect: BoxPlacement = {
        id: request.id,
        x,
        y,
        width: request.widthMm,
        height: request.heightMm,
      };
      let score = 0;
      for (const existing of placed) {
        score += overlapArea(candidateRect, existing);
      }
      for (const obstacle of avoid) {
        score += overlapArea(candidateRect, obstacle);
      }
      if (score < bestScore) {
        best = candidateRect;
        bestScore = score;
        if (score === 0) break;
      }
    }

    placed.push(
      best ?? {
        id: request.id,
        x: clamp(request.anchor.x - request.widthMm / 2, minX, maxX),
        y: clamp(request.anchor.y - request.heightMm / 2, minY, maxY),
        width: request.widthMm,
        height: request.heightMm,
      },
    );
  }

  return placed;
}

export function placeTooltipBox(
  anchor: ProjectedPoint,
  size: { widthMm: number; heightMm: number },
  viewBox: ViewBox,
  pxPerMm: number,
): BoxRect {
  const scale = pxPerMm > 0 ? pxPerMm : 1;
  const pad = 6 / scale;
  const gap = 12 / scale;
  const maxX = Math.max(
    viewBox.minX + pad,
    viewBox.minX + viewBox.width - pad - size.widthMm,
  );
  const maxY = Math.max(
    viewBox.minY + pad,
    viewBox.minY + viewBox.height - pad - size.heightMm,
  );
  let x = anchor.x + gap;
  if (x + size.widthMm > viewBox.minX + viewBox.width - pad) {
    x = anchor.x - gap - size.widthMm;
  }
  const y = anchor.y - size.heightMm / 2;
  return {
    x: clamp(x, viewBox.minX + pad, maxX),
    y: clamp(y, viewBox.minY + pad, maxY),
    width: size.widthMm,
    height: size.heightMm,
  };
}

export function viewRelevantText(view: ViewKey, point: Point3D): string {
  const width = formatFixed(2 * Math.abs(point.z));
  switch (view) {
    case 'side':
      return `Reach ${formatFixed(point.x)} · Stack ${formatFixed(point.y)} mm`;
    case 'top':
      return `Width ${width} · Reach ${formatFixed(point.x)} mm`;
    case 'front':
      return `Width ${width} · Stack ${formatFixed(point.y)} mm`;
  }
}

export function fullCoordinatesText(point: Point3D): string {
  return `X ${formatFixed(point.x)} · Y ${formatFixed(point.y)} · W ${formatFixed(2 * Math.abs(point.z))} mm`;
}

export function deltaReadoutLines(delta: PointDelta, comparisonLabel: string): string[] {
  return [
    `${comparisonLabel}: ΔX ${formatSigned(delta.dx)} ${directionLabel('x', delta.dx)} · ΔY ${formatSigned(delta.dy)} ${directionLabel('y', delta.dy)}`,
    `ΔW ${formatSigned(delta.dw)} ${directionLabel('w', delta.dw)}`,
  ];
}

export function shouldShowDropsCallout(delta: DeltaResult): boolean {
  const hoods = roundedDeltaVector(delta.hoods);
  const drops = roundedDeltaVector(delta.drops);
  const dropsMeaningful = drops.x !== 0 || drops.y !== 0 || drops.w !== 0;
  if (!dropsMeaningful) return false;
  return hoods.x !== drops.x || hoods.y !== drops.y || hoods.w !== drops.w;
}

export function deltaCalloutLines(label: string, delta: PointDelta): string[] {
  return [
    label,
    `ΔX ${formatSigned(delta.dx)} · ΔY ${formatSigned(delta.dy)} · ΔW ${formatSigned(delta.dw)} mm`,
  ];
}

export function pxToMm(px: number, pxPerMm: number): number {
  return px / (pxPerMm > 0 ? pxPerMm : 1);
}

export function buildPolylinePath(points: ProjectedPoint[]): string {
  if (points.length === 0) return '';
  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');
}

export function layoutAnnotations(
  labels: LabelInput[],
  callouts: CalloutInput[],
  bounds: Bounds,
  pxPerMm: number,
  avoid: BoxRect[] = [],
): { labels: PositionedLabel[]; callouts: PositionedCallout[] } {
  const requests: BoxRequest[] = [];
  const labelMeta = new Map<string, string>();
  const calloutMeta = new Map<string, string[]>();

  for (const label of labels) {
    const size = textBoxSize(
      [label.text],
      LABEL_FONT_PX,
      pxPerMm,
      LABEL_PADDING_PX,
    );
    labelMeta.set(label.id, label.text);
    requests.push({
      id: label.id,
      anchor: label.anchor,
      widthMm: size.widthMm,
      heightMm: size.heightMm,
      candidates: boxCandidates(size.widthMm, size.heightMm, pxToMm(10, pxPerMm)),
    });
  }

  for (const callout of callouts) {
    const size = textBoxSize(
      callout.lines,
      CALLOUT_FONT_PX,
      pxPerMm,
      CALLOUT_PADDING_PX,
      CALLOUT_LINE_HEIGHT,
    );
    calloutMeta.set(callout.id, callout.lines);
    const gap = pxToMm(12, pxPerMm);
    const farGap = pxToMm(30, pxPerMm);
    const halfW = size.widthMm / 2;
    const halfH = size.heightMm / 2;
    requests.push({
      id: callout.id,
      anchor: callout.anchor,
      widthMm: size.widthMm,
      heightMm: size.heightMm,
      candidates: [
        ...boxCandidates(size.widthMm, size.heightMm, gap),
        { dx: 0, dy: halfH + farGap },
        { dx: 0, dy: -halfH - farGap },
        { dx: halfW + farGap, dy: halfH + farGap },
        { dx: -halfW - farGap, dy: halfH + farGap },
        { dx: halfW + farGap, dy: -halfH - farGap },
        { dx: -halfW - farGap, dy: -halfH - farGap },
      ],
    });
  }

  const placements = placeBoxes(requests, bounds, pxToMm(4, pxPerMm), avoid);
  const positionedLabels: PositionedLabel[] = [];
  const positionedCallouts: PositionedCallout[] = [];

  for (const placement of placements) {
    const labelText = labelMeta.get(placement.id);
    if (labelText !== undefined) {
      positionedLabels.push({ ...placement, text: labelText });
      continue;
    }
    const lines = calloutMeta.get(placement.id);
    if (lines) {
      positionedCallouts.push({ ...placement, lines });
    }
  }

  return { labels: positionedLabels, callouts: positionedCallouts };
}
