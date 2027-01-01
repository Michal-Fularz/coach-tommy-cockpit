import { useMemo } from 'react';
import { buildAnnotationObstacles, buildViewModel, layoutViewModelAnnotations } from './blueprintModel';
import {
  AnnotationsLayer,
  AxisHint,
  DeltaArrowsLayer,
  GeometryLine,
  GeometryPath,
  GridLayer,
  MarkersLayer,
  OriginCrosshair,
  ScaleBar,
  SegmentLine,
} from './BlueprintPrimitives';
import { VIEW_ARIA_LABELS } from './svgHelpers';
import type { Bounds, OrthoViewProps, ProjectedPoint } from './svgHelpers';

export function FrontViewSvg({ setups, htaDeg, viewBox, pxPerMm, display }: OrthoViewProps) {
  const model = useMemo(() => buildViewModel('front', setups, htaDeg), [setups, htaDeg]);
  const bounds = useMemo<Bounds>(
    () => ({
      minX: viewBox.minX,
      minY: viewBox.minY,
      maxX: viewBox.minX + viewBox.width,
      maxY: viewBox.minY + viewBox.height,
    }),
    [viewBox],
  );
  const obstacles = useMemo(
    () => buildAnnotationObstacles(model, bounds, pxPerMm),
    [model, bounds, pxPerMm],
  );
  const annotations = useMemo(
    () => layoutViewModelAnnotations(model, bounds, display, pxPerMm, obstacles),
    [model, bounds, display, pxPerMm, obstacles],
  );

  return (
    <svg
      viewBox={`${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={VIEW_ARIA_LABELS.front}
      className="block h-full w-full"
    >
      <defs>
        <clipPath id="clip-front">
          <rect x={viewBox.minX} y={viewBox.minY} width={viewBox.width} height={viewBox.height} />
        </clipPath>
      </defs>
      <g clipPath="url(#clip-front)">
        {display.grid && <GridLayer viewBox={viewBox} pxPerMm={pxPerMm} />}
        <OriginCrosshair pxPerMm={pxPerMm} />
        {model.entries.map(({ data, geometry }) => {
          const mirrored = geometry.mirrored;
          const rightPath: ProjectedPoint[] = [
            geometry.clamp,
            geometry.clampZoneEnd,
            geometry.shoulder,
            geometry.hoods,
            geometry.drops,
            geometry.dropTail,
          ];
          const leftPath: ProjectedPoint[] = mirrored
            ? [
                geometry.clamp,
                mirrored.clampZoneEnd,
                mirrored.shoulder,
                mirrored.hoods,
                mirrored.drops,
                mirrored.dropTail,
              ]
            : [];
          return (
            <g key={data.setup.id}>
              <SegmentLine
                from={geometry.origin}
                to={geometry.steerer}
                color="var(--subtle)"
                strokeWidthPx={1.25}
                opacity={0.7}
                pxPerMm={pxPerMm}
              />
              <GeometryLine
                from={geometry.steerer}
                to={geometry.clamp}
                color={data.visual.color}
                dash={data.visual.dash}
                pxPerMm={pxPerMm}
                strokeWidthPx={3}
              />
              <GeometryPath
                points={rightPath}
                color={data.visual.color}
                dash={data.visual.dash}
                pxPerMm={pxPerMm}
                strokeWidthPx={2.5}
              />
              {mirrored && (
                <GeometryPath
                  points={leftPath}
                  color={data.visual.color}
                  dash={data.visual.dash}
                  pxPerMm={pxPerMm}
                  strokeWidthPx={2.5}
                />
              )}
            </g>
          );
        })}
        {display.dimensions && (
          <DeltaArrowsLayer view="front" arrows={model.arrows} pxPerMm={pxPerMm} />
        )}
        <AnnotationsLayer
          labels={annotations.labels}
          callouts={annotations.callouts}
          pxPerMm={pxPerMm}
        />
        <MarkersLayer view="front" markers={model.markers} viewBox={viewBox} pxPerMm={pxPerMm} />
        <AxisHint view="front" viewBox={viewBox} pxPerMm={pxPerMm} />
        <ScaleBar viewBox={viewBox} pxPerMm={pxPerMm} />
      </g>
    </svg>
  );
}
