import { useMemo } from 'react';
import { buildAnnotationObstacles, buildViewModel, layoutViewModelLabels } from './blueprintModel';
import {
  AxisHint,
  GeometryLine,
  GeometryPath,
  GridLayer,
  LabelsLayer,
  MarkersLayer,
  OriginCrosshair,
  ScaleBar,
  SegmentLine,
} from './BlueprintPrimitives';
import { dashArray, pxToMm, viewAriaLabel } from './svgHelpers';
import type { Bounds, OrthoViewProps } from './svgHelpers';

export function SideViewSvg({
  setups,
  viewBox,
  pxPerMm,
  display,
  isBbAligned = false,
}: OrthoViewProps) {
  const model = useMemo(() => buildViewModel('side', setups), [setups]);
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
    () => buildAnnotationObstacles(model, viewBox, pxPerMm),
    [model, viewBox, pxPerMm],
  );
  const labels = useMemo(
    () => layoutViewModelLabels(model, bounds, display, pxPerMm, obstacles),
    [model, bounds, display, pxPerMm, obstacles],
  );
  const headTubeHalf = pxToMm(9, pxPerMm);
  const bike1Entry = model.entries[0];
  const bike2Entry = model.entries.find((entry) => entry.data.setup.id === 'C');

  return (
    <svg
      viewBox={`${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={viewAriaLabel('side', isBbAligned)}
      className="block h-full w-full"
    >
      <defs>
        <clipPath id="clip-side">
          <rect x={viewBox.minX} y={viewBox.minY} width={viewBox.width} height={viewBox.height} />
        </clipPath>
      </defs>
      <g clipPath="url(#clip-side)">
        <GridLayer viewBox={viewBox} pxPerMm={pxPerMm} />
        {!isBbAligned ? (
          <>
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
          </>
        ) : (
          <g aria-hidden="true" pointerEvents="none">
            {bike1Entry && (
              <>
                <line
                  x1={bike1Entry.geometry.origin.x - headTubeHalf}
                  y1={bike1Entry.geometry.origin.y}
                  x2={bike1Entry.geometry.origin.x + headTubeHalf}
                  y2={bike1Entry.geometry.origin.y}
                  stroke={bike1Entry.data.visual.color}
                  strokeWidth={pxToMm(1.75, pxPerMm)}
                  opacity={0.9}
                />
                {display.labels && (
                  <text
                    x={bike1Entry.geometry.origin.x}
                    y={bike1Entry.geometry.origin.y + pxToMm(11, pxPerMm)}
                    textAnchor="middle"
                    fontSize={pxToMm(9.5, pxPerMm)}
                    fontWeight={700}
                    fill={bike1Entry.data.visual.textColor}
                    stroke="#ffffff"
                    strokeWidth={pxToMm(3, pxPerMm)}
                    paintOrder="stroke"
                    strokeLinejoin="round"
                  >
                    HT 1
                  </text>
                )}
              </>
            )}
            {bike2Entry && (
              <>
                <line
                  x1={bike2Entry.geometry.origin.x - headTubeHalf}
                  y1={bike2Entry.geometry.origin.y}
                  x2={bike2Entry.geometry.origin.x + headTubeHalf}
                  y2={bike2Entry.geometry.origin.y}
                  stroke={bike2Entry.data.visual.color}
                  strokeWidth={pxToMm(2, pxPerMm)}
                  strokeDasharray={dashArray('dotted', pxPerMm)}
                  strokeLinecap="round"
                  opacity={0.95}
                />
                {display.labels && (
                  <text
                    x={bike2Entry.geometry.origin.x}
                    y={bike2Entry.geometry.origin.y + pxToMm(11, pxPerMm)}
                    textAnchor="middle"
                    fontSize={pxToMm(9.5, pxPerMm)}
                    fontWeight={700}
                    fill={bike2Entry.data.visual.textColor}
                    stroke="#ffffff"
                    strokeWidth={pxToMm(3, pxPerMm)}
                    paintOrder="stroke"
                    strokeLinejoin="round"
                  >
                    HT 2
                  </text>
                )}
              </>
            )}
          </g>
        )}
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
        <LabelsLayer labels={labels} pxPerMm={pxPerMm} />
        <MarkersLayer view="side" markers={model.markers} viewBox={viewBox} pxPerMm={pxPerMm} />
        <AxisHint view="side" viewBox={viewBox} pxPerMm={pxPerMm} />
        <ScaleBar viewBox={viewBox} pxPerMm={pxPerMm} />
      </g>
    </svg>
  );
}
