import {
  deltaCalloutLines,
  layoutAnnotations,
  projectSetup,
  pxToMm,
  shouldShowDropsCallout,
} from './svgHelpers';
import type {
  Bounds,
  BoxRect,
  CalloutInput,
  DeltaArrow,
  LabelInput,
  PointName,
  PositionedCallout,
  PositionedLabel,
  ProjectedPoint,
  ProjectedSetupGeometry,
  RenderMarker,
  ViewDisplayOptions,
  ViewKey,
  ViewSetupData,
} from './svgHelpers';
import type { DeltaResult, Point3D, PointDelta } from '../../core/types';

export interface ViewModelEntry {
  data: ViewSetupData;
  geometry: ProjectedSetupGeometry;
}

export interface ViewModel {
  entries: ViewModelEntry[];
  markers: RenderMarker[];
  labels: LabelInput[];
  callouts: CalloutInput[];
  arrows: DeltaArrow[];
}

const POINT_NAMES: PointName[] = ['Clamp', 'Tops', 'Hoods', 'Drops'];

function deltaForPoint(delta: DeltaResult | undefined, pointName: PointName): PointDelta | undefined {
  if (!delta) return undefined;
  switch (pointName) {
    case 'Clamp':
      return delta.clamp;
    case 'Tops':
      return delta.tops;
    case 'Hoods':
      return delta.hoods;
    case 'Drops':
      return delta.drops;
  }
}

function averagePoints(points: ProjectedPoint[]): ProjectedPoint {
  if (points.length === 0) return { x: 0, y: 0 };
  let sumX = 0;
  let sumY = 0;
  for (const point of points) {
    sumX += point.x;
    sumY += point.y;
  }
  return { x: sumX / points.length, y: sumY / points.length };
}

export function buildViewModel(
  view: ViewKey,
  setups: ViewSetupData[],
  htaDeg: number,
): ViewModel {
  const entries: ViewModelEntry[] = setups.map((data) => ({
    data,
    geometry: projectSetup(view, data.setup, data.kinematics, htaDeg),
  }));

  const markers: RenderMarker[] = [];

  const pushMarker = (
    entry: ViewModelEntry,
    pointName: PointName,
    side: RenderMarker['side'],
    projected: ProjectedPoint,
    canonicalPoint: Point3D,
  ) => {
    const delta = deltaForPoint(entry.data.delta, pointName);
    markers.push({
      key: `${entry.data.setup.id}-${pointName}-${side}`,
      setupId: entry.data.setup.id,
      setupLabel: entry.data.setup.label,
      visual: entry.data.visual,
      pointName,
      side,
      x: projected.x,
      y: projected.y,
      point: canonicalPoint,
      delta,
      comparisonLabel: entry.data.comparisonLabel,
    });
  };

  for (const entry of entries) {
    const { geometry, data } = entry;
    const { kinematics } = data;
    pushMarker(entry, 'Clamp', 'center', geometry.clamp, kinematics.clamp);
    if (view === 'side') {
      pushMarker(entry, 'Tops', 'center', geometry.tops, kinematics.tops);
      pushMarker(entry, 'Hoods', 'center', geometry.hoods, kinematics.hoods);
      pushMarker(entry, 'Drops', 'center', geometry.drops, kinematics.drops);
    } else if (geometry.mirrored) {
      const mirrored = geometry.mirrored;
      pushMarker(entry, 'Tops', 'right', geometry.tops, kinematics.tops);
      pushMarker(entry, 'Tops', 'left', mirrored.tops, kinematics.tops);
      pushMarker(entry, 'Hoods', 'right', geometry.hoods, kinematics.hoods);
      pushMarker(entry, 'Hoods', 'left', mirrored.hoods, kinematics.hoods);
      pushMarker(entry, 'Drops', 'right', geometry.drops, kinematics.drops);
      pushMarker(entry, 'Drops', 'left', mirrored.drops, kinematics.drops);
    }
  }

  const baselineSetupId = entries[0]?.data.setup.id;
  const labels: LabelInput[] = POINT_NAMES.map((pointName) => {
    const allAnchors = markers.filter(
      (marker) => marker.pointName === pointName && marker.side !== 'left',
    );
    const baselineAnchor = allAnchors.find((marker) => marker.setupId === baselineSetupId);
    const anchors = (baselineAnchor ? [baselineAnchor] : allAnchors).map((marker) => ({
      x: marker.x,
      y: marker.y,
    }));
    return {
      id: `label-${pointName.toLowerCase()}`,
      text: pointName,
      anchor: averagePoints(anchors),
    };
  });

  const callouts: CalloutInput[] = [];
  for (const entry of entries) {
    const { data, geometry } = entry;
    if (!data.delta || !data.comparisonLabel) continue;
    callouts.push({
      id: `callout-${data.setup.id}-hoods`,
      lines: deltaCalloutLines(data.comparisonLabel, data.delta.hoods),
      anchor: geometry.hoods,
    });
    if (shouldShowDropsCallout(data.delta)) {
      callouts.push({
        id: `callout-${data.setup.id}-drops`,
        lines: deltaCalloutLines(data.comparisonLabel, data.delta.drops),
        anchor: geometry.drops,
      });
    }
  }

  const arrows: DeltaArrow[] = [];
  const baseline = entries[0];
  if (baseline) {
    for (const entry of entries.slice(1)) {
      const { data, geometry } = entry;
      if (!data.delta || !data.comparisonLabel) continue;
      arrows.push({
        id: `arrow-${data.setup.id}-hoods`,
        from: baseline.geometry.hoods,
        to: geometry.hoods,
      });
      if (shouldShowDropsCallout(data.delta)) {
        arrows.push({
          id: `arrow-${data.setup.id}-drops`,
          from: baseline.geometry.drops,
          to: geometry.drops,
        });
      }
    }
  }

  return { entries, markers, labels, callouts, arrows };
}

export function buildAnnotationObstacles(
  model: ViewModel,
  bounds: Bounds,
  pxPerMm: number,
): BoxRect[] {
  const obstacles: BoxRect[] = [];
  const half = pxToMm(7, pxPerMm);
  for (const marker of model.markers) {
    obstacles.push({
      x: marker.x - half,
      y: marker.y - half,
      width: half * 2,
      height: half * 2,
    });
  }
  const pad = pxToMm(6, pxPerMm);
  const hintWidth = pxToMm(112, pxPerMm);
  const hintHeight = pxToMm(18, pxPerMm);
  obstacles.push({
    x: bounds.minX + pad,
    y: bounds.maxY - pad - hintHeight,
    width: hintWidth,
    height: hintHeight,
  });
  const scaleWidth = pxToMm(116, pxPerMm);
  const scaleHeight = pxToMm(24, pxPerMm);
  obstacles.push({
    x: bounds.maxX - pad - scaleWidth,
    y: bounds.maxY - pad - scaleHeight,
    width: scaleWidth,
    height: scaleHeight,
  });
  return obstacles;
}

export function layoutViewModelAnnotations(
  model: ViewModel,
  bounds: Bounds,
  display: ViewDisplayOptions,
  pxPerMm: number,
  avoid: BoxRect[] = [],
): { labels: PositionedLabel[]; callouts: PositionedCallout[] } {
  return layoutAnnotations(
    display.labels ? model.labels : [],
    display.dimensions ? model.callouts : [],
    bounds,
    pxPerMm,
    avoid,
  );
}
