import { computeScaleBar, layoutLabels, projectSetup, pxToMm } from './svgHelpers';
import type {
  Bounds,
  BoxRect,
  LabelInput,
  PointName,
  PositionedLabel,
  ProjectedPoint,
  ProjectedSetupGeometry,
  RenderMarker,
  ViewBox,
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

  return { entries, markers, labels };
}

export function buildAnnotationObstacles(
  model: ViewModel,
  viewBox: ViewBox,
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
    x: viewBox.minX + pad,
    y: viewBox.minY + viewBox.height - pad - hintHeight,
    width: hintWidth,
    height: hintHeight,
  });
  const scale = computeScaleBar(viewBox, pxPerMm);
  const scaleHeight = pxToMm(24, pxPerMm);
  obstacles.push({
    x: scale.x1 - pad,
    y: scale.y - scaleHeight,
    width: scale.x2 - scale.x1 + pad * 2,
    height: scaleHeight + pad,
  });
  return obstacles;
}

export function layoutViewModelLabels(
  model: ViewModel,
  bounds: Bounds,
  display: ViewDisplayOptions,
  pxPerMm: number,
  avoid: BoxRect[] = [],
): PositionedLabel[] {
  return display.labels ? layoutLabels(model.labels, bounds, pxPerMm, avoid) : [];
}
