import { useEffect, useState, type ReactNode } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  buildPolylinePath,
  CALLOUT_FONT_PX,
  CALLOUT_LINE_HEIGHT,
  CALLOUT_PADDING_PX,
  dashArray,
  deltaReadoutLines,
  fullCoordinatesText,
  gridIntervals,
  LABEL_FONT_PX,
  markerPath,
  placeTooltipBox,
  pxToMm,
  scaleBarLength,
  textBoxSize,
  VIEW_AXIS_HINTS,
  viewRelevantText,
} from './svgHelpers';
import type {
  DashStyle,
  DeltaArrow,
  PositionedCallout,
  PositionedLabel,
  ProjectedPoint,
  RenderMarker,
  ViewBox,
  ViewKey,
} from './svgHelpers';

export function GridLayer({
  viewBox,
  pxPerMm,
}: {
  viewBox: ViewBox;
  pxPerMm: number;
}) {
  const span = Math.max(viewBox.width, viewBox.height);
  const { minorMm, majorMm } = gridIntervals(span);
  const xMinor: number[] = [];
  const xMajor: number[] = [];
  const yMinor: number[] = [];
  const yMajor: number[] = [];

  const collect = (min: number, size: number, minorOut: number[], majorOut: number[]) => {
    let value = Math.ceil(min / minorMm) * minorMm;
    for (let guard = 0; guard < 800 && value <= min + size + 1e-6; guard += 1) {
      const rounded = Math.round(value / minorMm) * minorMm;
      const major =
        majorMm === minorMm ||
        Math.abs(rounded / majorMm - Math.round(rounded / majorMm)) < 1e-6;
      (major ? majorOut : minorOut).push(rounded);
      value += minorMm;
    }
  };
  collect(viewBox.minX, viewBox.width, xMinor, xMajor);
  collect(viewBox.minY, viewBox.height, yMinor, yMajor);

  const minorStroke = pxToMm(1, pxPerMm);
  const majorStroke = pxToMm(1.1, pxPerMm);
  const maxX = viewBox.minX + viewBox.width;
  const maxY = viewBox.minY + viewBox.height;

  return (
    <g aria-hidden="true">
      {xMinor.map((value, index) => (
        <line
          key={`min-x-${index}`}
          x1={value}
          y1={viewBox.minY}
          x2={value}
          y2={maxY}
          stroke="var(--grid-minor)"
          strokeWidth={minorStroke}
        />
      ))}
      {yMinor.map((value, index) => (
        <line
          key={`min-y-${index}`}
          x1={viewBox.minX}
          y1={value}
          x2={maxX}
          y2={value}
          stroke="var(--grid-minor)"
          strokeWidth={minorStroke}
        />
      ))}
      {xMajor.map((value, index) => (
        <line
          key={`maj-x-${index}`}
          x1={value}
          y1={viewBox.minY}
          x2={value}
          y2={maxY}
          stroke="var(--grid-major)"
          strokeWidth={majorStroke}
        />
      ))}
      {yMajor.map((value, index) => (
        <line
          key={`maj-y-${index}`}
          x1={viewBox.minX}
          y1={value}
          x2={maxX}
          y2={value}
          stroke="var(--grid-major)"
          strokeWidth={majorStroke}
        />
      ))}
    </g>
  );
}

function normalizeZero(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

export function OriginCrosshair({ pxPerMm }: { pxPerMm: number }) {
  const r = pxToMm(6, pxPerMm);
  const sw = pxToMm(1, pxPerMm);
  return (
    <g aria-hidden="true">
      <line x1={-r} y1={0} x2={r} y2={0} stroke="var(--muted)" strokeWidth={sw} opacity={0.65} />
      <line x1={0} y1={-r} x2={0} y2={r} stroke="var(--muted)" strokeWidth={sw} opacity={0.65} />
      <circle
        cx={0}
        cy={0}
        r={pxToMm(2.4, pxPerMm)}
        fill="none"
        stroke="var(--muted)"
        strokeWidth={sw}
        opacity={0.65}
      />
    </g>
  );
}

export function AxisHint({
  view,
  viewBox,
  pxPerMm,
}: {
  view: ViewKey;
  viewBox: ViewBox;
  pxPerMm: number;
}) {
  const pad = pxToMm(10, pxPerMm);
  const x = normalizeZero(viewBox.minX + pad);
  const y = normalizeZero(viewBox.minY + viewBox.height - pad);
  return (
    <text
      x={x}
      y={y}
      fontSize={pxToMm(10, pxPerMm)}
      fontWeight={600}
      fill="var(--muted)"
      stroke="#ffffff"
      strokeWidth={pxToMm(3, pxPerMm)}
      paintOrder="stroke"
      strokeLinejoin="round"
      style={{ fontVariantNumeric: 'tabular-nums' }}
      pointerEvents="none"
    >
      {VIEW_AXIS_HINTS[view]}
    </text>
  );
}

export function ScaleBar({ viewBox, pxPerMm }: { viewBox: ViewBox; pxPerMm: number }) {
  const mm = scaleBarLength(pxPerMm);
  const pad = pxToMm(10, pxPerMm);
  const right = normalizeZero(viewBox.minX + viewBox.width - pad);
  const baseline = normalizeZero(viewBox.minY + viewBox.height - pad);
  const tick = pxToMm(5, pxPerMm);
  const sw = pxToMm(1.4, pxPerMm);
  return (
    <g aria-hidden="true">
      <line
        x1={right - mm}
        y1={baseline}
        x2={right}
        y2={baseline}
        stroke="var(--muted)"
        strokeWidth={sw}
      />
      <line
        x1={right - mm}
        y1={baseline - tick}
        x2={right - mm}
        y2={baseline}
        stroke="var(--muted)"
        strokeWidth={sw}
      />
      <line
        x1={right}
        y1={baseline - tick}
        x2={right}
        y2={baseline}
        stroke="var(--muted)"
        strokeWidth={sw}
      />
      <text
        x={right}
        y={baseline - tick - pxToMm(3, pxPerMm)}
        textAnchor="end"
        fontSize={pxToMm(10, pxPerMm)}
        fontWeight={600}
        fill="var(--muted)"
        stroke="#ffffff"
        strokeWidth={pxToMm(3, pxPerMm)}
        paintOrder="stroke"
        strokeLinejoin="round"
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {`${mm} mm`}
      </text>
    </g>
  );
}

interface TooltipLine {
  text: string;
  bold?: boolean;
}

function tooltipLines(marker: RenderMarker, view: ViewKey): TooltipLine[] {
  const sideText = marker.side === 'left' ? ' · left' : '';
  const lines: TooltipLine[] = [
    { text: `${marker.setupId} · ${marker.setupLabel}${sideText}`, bold: true },
    { text: marker.pointName, bold: true },
    { text: viewRelevantText(view, marker.point) },
    { text: fullCoordinatesText(marker.point) },
  ];
  if (marker.delta && marker.comparisonLabel) {
    deltaReadoutLines(marker.delta, marker.comparisonLabel).forEach((text) =>
      lines.push({ text }),
    );
  } else {
    lines.push({ text: 'Baseline — no delta' });
  }
  return lines;
}

function markerTitle(marker: RenderMarker, view: ViewKey): string {
  return `${marker.setupId} ${marker.setupLabel} — ${marker.pointName} — ${viewRelevantText(view, marker.point)}`;
}

export function MarkersLayer({
  view,
  markers,
  viewBox,
  pxPerMm,
}: {
  view: ViewKey;
  markers: RenderMarker[];
  viewBox: ViewBox;
  pxPerMm: number;
}) {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  useEffect(() => {
    if (!activeKey) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveKey(null);
    };
    const onPointerDown = () => setActiveKey(null);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [activeKey]);

  const activeMarker = activeKey
    ? markers.find((marker) => marker.key === activeKey) ?? null
    : null;
  const markerRadius = pxToMm(4.5, pxPerMm);
  const haloRadius = pxToMm(6.5, pxPerMm);
  const hitRadius = pxToMm(16, pxPerMm);

  let tooltip: ReactNode = null;
  if (activeMarker) {
    const lines = tooltipLines(activeMarker, view);
    const pad = pxToMm(CALLOUT_PADDING_PX, pxPerMm);
    const fontSize = pxToMm(10, pxPerMm);
    const lineHeight = pxToMm(10 * CALLOUT_LINE_HEIGHT, pxPerMm);
    const size = textBoxSize(
      lines.map((line) => line.text),
      10,
      pxPerMm,
      CALLOUT_PADDING_PX,
      CALLOUT_LINE_HEIGHT,
    );
    const box = placeTooltipBox(
      { x: activeMarker.x, y: activeMarker.y },
      { widthMm: size.widthMm, heightMm: size.heightMm },
      viewBox,
      pxPerMm,
    );

    tooltip = (
      <g pointerEvents="none">
        <rect
          x={box.x}
          y={box.y}
          width={box.width}
          height={box.height}
          rx={pxToMm(8, pxPerMm)}
          fill="#ffffff"
          fillOpacity={0.97}
          stroke="var(--border)"
          strokeWidth={pxToMm(1, pxPerMm)}
        />
        {lines.map((line, index) => (
          <text
            key={index}
            x={box.x + pad}
            y={box.y + pad + pxToMm(10 * 0.85, pxPerMm) + index * lineHeight}
            fontSize={fontSize}
            fontWeight={line.bold ? 700 : 400}
            fill={line.bold ? 'var(--ink)' : 'var(--muted)'}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {line.text}
          </text>
        ))}
      </g>
    );
  }

  return (
    <g>
      {markers.map((marker) => {
        const isActive = activeKey === marker.key;
        return (
          <g key={marker.key}>
            <title>{markerTitle(marker, view)}</title>
            <path
              d={markerPath(
                marker.visual.marker,
                marker.x,
                marker.y,
                isActive ? haloRadius * 1.1 : haloRadius,
              )}
              fill="#ffffff"
              pointerEvents="none"
            />
            <path
              d={markerPath(
                marker.visual.marker,
                marker.x,
                marker.y,
                isActive ? markerRadius * 1.15 : markerRadius,
              )}
              fill={marker.visual.color}
              stroke={marker.visual.color}
              strokeWidth={pxToMm(0.5, pxPerMm)}
              pointerEvents="none"
            />
            <circle
              cx={marker.x}
              cy={marker.y}
              r={hitRadius}
              fill="transparent"
              pointerEvents="all"
              aria-hidden="true"
              onPointerDown={(event: ReactPointerEvent<SVGCircleElement>) => {
                event.stopPropagation();
              }}
              onPointerEnter={(event: ReactPointerEvent<SVGCircleElement>) => {
                if (event.pointerType !== 'touch') setActiveKey(marker.key);
              }}
              onPointerLeave={(event: ReactPointerEvent<SVGCircleElement>) => {
                if (event.pointerType !== 'touch') {
                  setActiveKey((prev) => (prev === marker.key ? null : prev));
                }
              }}
              onClick={(event) => {
                event.stopPropagation();
                setActiveKey((prev) => (prev === marker.key ? null : marker.key));
              }}
            />
          </g>
        );
      })}
      {tooltip}
    </g>
  );
}

export function AnnotationsLayer({
  labels,
  callouts,
  pxPerMm,
}: {
  labels: PositionedLabel[];
  callouts: PositionedCallout[];
  pxPerMm: number;
}) {
  const labelFont = pxToMm(LABEL_FONT_PX, pxPerMm);
  const calloutFont = pxToMm(CALLOUT_FONT_PX, pxPerMm);
  const calloutPad = pxToMm(CALLOUT_PADDING_PX, pxPerMm);
  const lineHeight = pxToMm(CALLOUT_FONT_PX * CALLOUT_LINE_HEIGHT, pxPerMm);
  return (
    <g pointerEvents="none">
      {labels.map((label) => (
        <text
          key={label.id}
          x={label.x + label.width / 2}
          y={label.y + label.height / 2}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={labelFont}
          fontWeight={600}
          fill="var(--muted)"
          stroke="#ffffff"
          strokeWidth={pxToMm(3, pxPerMm)}
          paintOrder="stroke"
          strokeLinejoin="round"
        >
          {label.text}
        </text>
      ))}
      {callouts.map((callout) => (
        <g key={callout.id}>
          <rect
            x={callout.x}
            y={callout.y}
            width={callout.width}
            height={callout.height}
            rx={pxToMm(7, pxPerMm)}
            fill="#ffffff"
            fillOpacity={0.96}
            stroke="var(--border-strong)"
            strokeWidth={pxToMm(1, pxPerMm)}
          />
          {callout.lines.map((line, index) => (
            <text
              key={index}
              x={callout.x + calloutPad}
              y={
                callout.y +
                calloutPad +
                pxToMm(CALLOUT_FONT_PX * 0.85, pxPerMm) +
                index * lineHeight
              }
              fontSize={calloutFont}
              fontWeight={index === 0 ? 700 : 400}
              fill={index === 0 ? 'var(--ink)' : 'var(--muted)'}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {line}
            </text>
          ))}
        </g>
      ))}
    </g>
  );
}

export function DeltaArrowsLayer({
  view,
  arrows,
  pxPerMm,
}: {
  view: ViewKey;
  arrows: DeltaArrow[];
  pxPerMm: number;
}) {
  const markerId = `arrowhead-${view}`;
  const minDistance = pxToMm(2, pxPerMm);
  const minDistanceSq = minDistance * minDistance;
  const visibleArrows = arrows.filter((arrow) => {
    const dx = arrow.to.x - arrow.from.x;
    const dy = arrow.to.y - arrow.from.y;
    return dx * dx + dy * dy > minDistanceSq;
  });
  if (visibleArrows.length === 0) return null;
  return (
    <g pointerEvents="none">
      <defs>
        <marker
          id={markerId}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
          markerUnits="strokeWidth"
        >
          <path d="M 0 0 L 10 5 L 0 10 Z" fill="var(--muted)" />
        </marker>
      </defs>
      {visibleArrows.map((arrow) => (
        <line
          key={arrow.id}
          x1={arrow.from.x}
          y1={arrow.from.y}
          x2={arrow.to.x}
          y2={arrow.to.y}
          stroke="var(--muted)"
          strokeWidth={pxToMm(1.25, pxPerMm)}
          strokeDasharray={`${pxToMm(4, pxPerMm)} ${pxToMm(3, pxPerMm)}`}
          opacity={0.8}
          markerEnd={`url(#${markerId})`}
        />
      ))}
    </g>
  );
}

export function SegmentLine({
  from,
  to,
  color,
  strokeWidthPx = 2,
  opacity = 1,
  pxPerMm,
}: {
  from: ProjectedPoint;
  to: ProjectedPoint;
  color: string;
  strokeWidthPx?: number;
  opacity?: number;
  pxPerMm: number;
}) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx * dx + dy * dy < 1e-12) return null;
  return (
    <line
      x1={from.x}
      y1={from.y}
      x2={to.x}
      y2={to.y}
      stroke={color}
      strokeWidth={pxToMm(strokeWidthPx, pxPerMm)}
      opacity={opacity}
      strokeLinecap="butt"
      pointerEvents="none"
    />
  );
}

export function GeometryPath({
  points,
  color,
  dash,
  pxPerMm,
  strokeWidthPx = 2.5,
}: {
  points: ProjectedPoint[];
  color: string;
  dash: DashStyle;
  pxPerMm: number;
  strokeWidthPx?: number;
}) {
  return (
    <path
      d={buildPolylinePath(points)}
      fill="none"
      stroke={color}
      strokeWidth={pxToMm(strokeWidthPx, pxPerMm)}
      strokeDasharray={dashArray(dash, pxPerMm)}
      strokeLinecap={dash === 'dotted' ? 'round' : 'butt'}
      strokeLinejoin="round"
      pointerEvents="none"
    />
  );
}

export function GeometryLine({
  from,
  to,
  color,
  dash,
  pxPerMm,
  strokeWidthPx = 3,
}: {
  from: ProjectedPoint;
  to: ProjectedPoint;
  color: string;
  dash: DashStyle;
  pxPerMm: number;
  strokeWidthPx?: number;
}) {
  return (
    <path
      d={buildPolylinePath([from, to])}
      fill="none"
      stroke={color}
      strokeWidth={pxToMm(strokeWidthPx, pxPerMm)}
      strokeDasharray={dashArray(dash, pxPerMm)}
      strokeLinecap={dash === 'dotted' ? 'round' : 'butt'}
      strokeLinejoin="round"
      pointerEvents="none"
    />
  );
}
