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
import { pxToMm, VIEW_ARIA_LABELS } from './svgHelpers';
import type { Bounds, OrthoViewProps } from './svgHelpers';

export function SideViewSvg({ setups, htaDeg, viewBox, pxPerMm, display }: OrthoViewProps) {
  const model = useMemo(() => buildViewModel('side', setups, htaDeg), [setups, htaDeg]);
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
  const headTubeHalf = pxToMm(9, pxPerMm);

  return (
    <svg
      viewBox={`${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={VIEW_ARIA_LABELS.side}
      className="block h-full w-full"
    >
      <defs>
        <clipPath id="clip-side">
          <rect x={viewBox.minX} y={viewBox.minY} width={viewBox.width} height={viewBox.height} />
        </clipPath>
      </defs>
      <g clipPath="url(#clip-side)">
        {display.grid && <GridLayer viewBox={viewBox} pxPerMm={pxPerMm} />}
        <OriginCrosshair pxPerMm={pxPerMm} />
        <line
          x1={-headTubeHalf}
          y1={0}
          x2={headTubeHalf}
          y2={0}
          stroke="var(--muted)"
          strokeWidth={pxToMm(1.5, pxPerMm)}
          opacity={0.85}
          pointerEvents="none"
        />
        {model.entries.map(({ data, geometry }) => (
          <g key={data.setup.id}>
            <SegmentLine
              from={geometry.origin}
              to={geometry.clampEnd}
              color="var(--subtle)"
              strokeWidthPx={1.25}
              opacity={0.7}
              pxPerMm={pxPerMm}
            />
            <SegmentLine
              from={geometry.origin}
              to={geometry.dustEnd}
              color="var(--muted)"
              strokeWidthPx={7}
              opacity={0.55}
              pxPerMm={pxPerMm}
            />
            <SegmentLine
              from={geometry.dustEnd}
              to={geometry.spacersEnd}
              color="var(--border-strong)"
              strokeWidthPx={7}
              opacity={0.95}
              pxPerMm={pxPerMm}
            />
            <SegmentLine
              from={geometry.spacersEnd}
              to={geometry.clampEnd}
              color="var(--subtle)"
              strokeWidthPx={7}
              opacity={0.75}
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
              points={[
                geometry.clamp,
                geometry.shoulder,
                geometry.hoods,
                geometry.drops,
                geometry.dropTail,
              ]}
              color={data.visual.color}
              dash={data.visual.dash}
              pxPerMm={pxPerMm}
              strokeWidthPx={2.5}
            />
          </g>
        ))}
        {display.dimensions && (
          <DeltaArrowsLayer view="side" arrows={model.arrows} pxPerMm={pxPerMm} />
        )}
        <AnnotationsLayer
          labels={annotations.labels}
          callouts={annotations.callouts}
          pxPerMm={pxPerMm}
        />
        <MarkersLayer view="side" markers={model.markers} viewBox={viewBox} pxPerMm={pxPerMm} />
        <AxisHint view="side" viewBox={viewBox} pxPerMm={pxPerMm} />
        <ScaleBar viewBox={viewBox} pxPerMm={pxPerMm} />
      </g>
    </svg>
  );
}
