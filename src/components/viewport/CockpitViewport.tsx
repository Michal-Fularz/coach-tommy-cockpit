import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { FrontViewSvg } from './FrontViewSvg';
import { SideViewSvg } from './SideViewSvg';
import { TopViewSvg } from './TopViewSvg';
import { ViewportControls } from './ViewportControls';
import type { StageViewMode } from './ViewportControls';
import { ViewportLegend } from './ViewportLegend';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { SETUP_VISUALS } from '../../data/defaultScenario';
import {
  clampTransformZoom,
  computeTransformForMode,
  DEFAULT_VIEW_ASPECTS,
  panViewTransform,
  VIEW_EYEBROWS,
  viewBoxFromTransform,
  zoomViewTransform,
} from './svgHelpers';
import type {
  SetupInput,
  ViewBox,
  ViewDisplayOptions,
  ViewKey,
  ViewSetupData,
  ViewTransform,
} from './svgHelpers';
import type { CockpitSetup, DeltaResult, SetupKinematics } from '../../core/types';

export interface StageComparison {
  label: string;
  setupIndex: number;
  delta: DeltaResult;
}

export interface CockpitViewportProps {
  htaDeg: number;
  setups: CockpitSetup[];
  kinematics: SetupKinematics[];
  comparisons: StageComparison[];
  compactFooter?: ReactNode;
  className?: string;
}

interface Size {
  width: number;
  height: number;
}

interface DragState {
  pointerId: number;
  lastX: number;
  lastY: number;
}

interface TouchStart {
  pointerId: number;
  x: number;
  y: number;
  time: number;
  moved: boolean;
}

const INITIAL_SIZES: Record<ViewKey, Size> = {
  side: { width: 480, height: 480 / DEFAULT_VIEW_ASPECTS.side },
  top: { width: 480, height: 480 / DEFAULT_VIEW_ASPECTS.top },
  front: { width: 480, height: 480 / DEFAULT_VIEW_ASPECTS.front },
};

export function CockpitViewport({
  htaDeg,
  setups,
  kinematics,
  comparisons,
  compactFooter,
  className,
}: CockpitViewportProps) {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const compact = !isDesktop;

  const [activeView, setActiveView] = useState<ViewKey>('side');
  const [display, setDisplay] = useState<ViewDisplayOptions>({
    grid: true,
    dimensions: true,
    labels: true,
  });
  const [mode, setMode] = useState<StageViewMode>('fit');
  const [customTransforms, setCustomTransforms] = useState<Record<ViewKey, ViewTransform> | null>(
    null,
  );
  const [sizes, setSizes] = useState<Record<ViewKey, Size>>(INITIAL_SIZES);

  const viewSetups = useMemo<ViewSetupData[]>(() => {
    const result: ViewSetupData[] = [];
    setups.forEach((setup, index) => {
      const setupKinematics = kinematics[index];
      if (!setupKinematics) return;
      const comparison = comparisons.find((item) => item.setupIndex === index);
      result.push({
        setup,
        kinematics: setupKinematics,
        visual: SETUP_VISUALS[setup.id],
        delta: comparison?.delta,
        comparisonLabel: comparison?.label,
      });
    });
    return result;
  }, [setups, kinematics, comparisons]);

  const setupInputs = useMemo<SetupInput[]>(() => {
    const result: SetupInput[] = [];
    setups.forEach((setup, index) => {
      const setupKinematics = kinematics[index];
      if (setupKinematics) result.push({ setup, kinematics: setupKinematics });
    });
    return result;
  }, [setups, kinematics]);

  const aspectSide = sizes.side.width / sizes.side.height;
  const aspectTop = sizes.top.width / sizes.top.height;
  const aspectFront = sizes.front.width / sizes.front.height;

  const fitTransforms = useMemo<Record<ViewKey, ViewTransform>>(
    () => ({
      side: computeTransformForMode('side', setupInputs, htaDeg, 'fit', aspectSide),
      top: computeTransformForMode('top', setupInputs, htaDeg, 'fit', aspectTop),
      front: computeTransformForMode('front', setupInputs, htaDeg, 'fit', aspectFront),
    }),
    [setupInputs, htaDeg, aspectSide, aspectTop, aspectFront],
  );

  const cockpitTransforms = useMemo<Record<ViewKey, ViewTransform>>(
    () => ({
      side: computeTransformForMode('side', setupInputs, htaDeg, 'cockpit', aspectSide),
      top: computeTransformForMode('top', setupInputs, htaDeg, 'cockpit', aspectTop),
      front: computeTransformForMode('front', setupInputs, htaDeg, 'cockpit', aspectFront),
    }),
    [setupInputs, htaDeg, aspectSide, aspectTop, aspectFront],
  );

  const baseTransforms = mode === 'cockpit' ? cockpitTransforms : fitTransforms;
  const transforms =
    mode === 'custom' && customTransforms ? customTransforms : baseTransforms;
  const transformsRef = useRef<Record<ViewKey, ViewTransform>>(transforms);
  const fitTransformsRef = useRef<Record<ViewKey, ViewTransform>>(fitTransforms);

  useEffect(() => {
    transformsRef.current = transforms;
  }, [transforms]);

  useEffect(() => {
    fitTransformsRef.current = fitTransforms;
  }, [fitTransforms]);

  const observersRef = useRef<Partial<Record<ViewKey, ResizeObserver>>>({});
  const setViewNode = useCallback((view: ViewKey, node: HTMLDivElement | null) => {
    const existing = observersRef.current[view];
    if (existing) {
      existing.disconnect();
      delete observersRef.current[view];
    }
    if (!node) return;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      setSizes((prev) => {
        const current = prev[view];
        if (
          Math.abs(current.width - rect.width) < 0.5 &&
          Math.abs(current.height - rect.height) < 0.5
        ) {
          return prev;
        }
        return { ...prev, [view]: { width: rect.width, height: rect.height } };
      });
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      observersRef.current[view] = observer;
    }
  }, []);

  useEffect(() => {
    const observers = observersRef.current;
    return () => {
      for (const observer of Object.values(observers)) observer?.disconnect();
      observersRef.current = {};
    };
  }, []);

  const viewRefs = useMemo<Record<ViewKey, (node: HTMLDivElement | null) => void>>(
    () => ({
      side: (node) => setViewNode('side', node),
      top: (node) => setViewNode('top', node),
      front: (node) => setViewNode('front', node),
    }),
    [setViewNode],
  );

  const commitCustom = (next: Record<ViewKey, ViewTransform>) => {
    transformsRef.current = next;
    setCustomTransforms(next);
    setMode('custom');
  };

  const resetTo = (nextMode: 'fit' | 'cockpit') => {
    setCustomTransforms(null);
    setMode(nextMode);
  };

  const applyZoom = (factor: number) => {
    const current = transformsRef.current;
    const fit = fitTransformsRef.current;
    const next: Record<ViewKey, ViewTransform> = {
      side: clampTransformZoom(zoomViewTransform(current.side, factor), fit.side),
      top: clampTransformZoom(zoomViewTransform(current.top, factor), fit.top),
      front: clampTransformZoom(zoomViewTransform(current.front, factor), fit.front),
    };
    commitCustom(next);
  };

  const panView = (view: ViewKey, dxMm: number, dyMm: number) => {
    const current = transformsRef.current;
    const next: Record<ViewKey, ViewTransform> = {
      ...current,
      [view]: panViewTransform(current[view], dxMm, dyMm),
    };
    commitCustom(next);
  };

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragRef = useRef<DragState | null>(null);
  const pinchRef = useRef<number | null>(null);
  const touchStartRef = useRef<TouchStart | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
    }
    if (pointersRef.current.size === 1) {
      dragRef.current = {
        pointerId: event.pointerId,
        lastX: event.clientX,
        lastY: event.clientY,
      };
      if (event.pointerType === 'touch') {
        touchStartRef.current = {
          pointerId: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          time: Date.now(),
          moved: false,
        };
      }
    } else if (pointersRef.current.size === 2) {
      dragRef.current = null;
      touchStartRef.current = null;
      const points = [...pointersRef.current.values()];
      const first = points[0];
      const second = points[1];
      if (first && second) {
        pinchRef.current = Math.hypot(first.x - second.x, first.y - second.y);
      }
    }
  };

  const handlePointerMove = (view: ViewKey) => (event: ReactPointerEvent<HTMLDivElement>) => {
    const pointer = pointersRef.current.get(event.pointerId);
    if (!pointer) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;

    const touchStart = touchStartRef.current;
    if (touchStart && touchStart.pointerId === event.pointerId && !touchStart.moved) {
      if (Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y) > 10) {
        touchStart.moved = true;
      }
    }

    if (pointersRef.current.size === 2) {
      const points = [...pointersRef.current.values()];
      const first = points[0];
      const second = points[1];
      if (!first || !second) return;
      const distance = Math.hypot(first.x - second.x, first.y - second.y);
      const previous = pinchRef.current;
      pinchRef.current = distance;
      if (previous && distance > 0) {
        const rawFactor = previous / distance;
        const factor = Math.min(1.2, Math.max(1 / 1.2, rawFactor));
        applyZoom(factor);
      }
      return;
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dxPx = event.clientX - drag.lastX;
    const dyPx = event.clientY - drag.lastY;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    if (dxPx === 0 && dyPx === 0) return;
    const current = transformsRef.current[view];
    const size = sizes[view];
    const pxPerMm = size.width / current.width;
    if (!(pxPerMm > 0)) return;
    panView(view, dxPx / pxPerMm, dyPx / pxPerMm);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
    }
    if (pointersRef.current.size < 2) pinchRef.current = null;
    const remaining = [...pointersRef.current.entries()][0];
    if (remaining && pointersRef.current.size === 1) {
      dragRef.current = {
        pointerId: remaining[0],
        lastX: remaining[1].x,
        lastY: remaining[1].y,
      };
    } else {
      dragRef.current = null;
    }

    if (event.type === 'pointerup' && event.pointerType === 'touch') {
      const touchStart = touchStartRef.current;
      if (touchStart && touchStart.pointerId === event.pointerId) {
        if (!touchStart.moved && Date.now() - touchStart.time < 350) {
          const now = Date.now();
          const previousTap = lastTapRef.current;
          if (
            previousTap &&
            now - previousTap.time < 320 &&
            Math.hypot(event.clientX - previousTap.x, event.clientY - previousTap.y) < 28
          ) {
            resetTo('fit');
            lastTapRef.current = null;
          } else {
            lastTapRef.current = { time: now, x: event.clientX, y: event.clientY };
          }
        }
        touchStartRef.current = null;
      }
    }
  };

  const renderView = (view: ViewKey, withEyebrow: boolean, outerClass: string) => {
    const transform = transforms[view];
    const aspect =
      view === 'side' ? aspectSide : view === 'top' ? aspectTop : aspectFront;
    const viewBox: ViewBox = viewBoxFromTransform(transform, aspect);
    const pxPerMm = sizes[view].width / viewBox.width;
    const ViewComponent =
      view === 'side' ? SideViewSvg : view === 'top' ? TopViewSvg : FrontViewSvg;

    return (
      <div
        className={`flex min-h-0 min-w-0 flex-col ${outerClass} ${
          withEyebrow ? 'rounded-lg border border-border bg-card' : ''
        }`}
      >
        {withEyebrow && (
          <div className="flex items-center justify-between px-2.5 pt-1.5">
            <span className="eyebrow text-[10px] text-muted">{VIEW_EYEBROWS[view]}</span>
          </div>
        )}
        <div
          ref={viewRefs[view]}
          className="relative min-h-0 flex-1 touch-none select-none overflow-hidden"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove(view)}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={() => resetTo('fit')}
        >
          <ViewComponent
            setups={viewSetups}
            htaDeg={htaDeg}
            viewBox={viewBox}
            pxPerMm={pxPerMm}
            display={display}
          />
        </div>
      </div>
    );
  };

  const controls = (
    <ViewportControls
      compact={compact}
      activeView={activeView}
      onChangeView={setActiveView}
      display={display}
      onToggleDisplay={(key) =>
        setDisplay((prev) => ({ ...prev, [key]: !prev[key] }))
      }
      mode={mode}
      onZoomIn={() => applyZoom(0.8)}
      onZoomOut={() => applyZoom(1.25)}
      onFit={() => resetTo('fit')}
      onCockpit={() => resetTo('cockpit')}
    />
  );

  if (compact) {
    return (
      <section
        aria-label="Blueprint stage"
        className={`sticky top-2 z-20 mx-2 flex h-[44vh] min-h-[320px] flex-col rounded-2xl border border-border bg-card shadow-sm ${
          className ?? ''
        }`}
      >
        <div className="px-2 pt-2">{controls}</div>
        <div className="px-3 py-1">
          <ViewportLegend compact setups={setups} />
        </div>
        {renderView(activeView, false, 'min-h-0 flex-1 px-2 pb-1')}
        {compactFooter ? (
          <div className="shrink-0 border-t border-border px-3 py-1.5">{compactFooter}</div>
        ) : null}
      </section>
    );
  }

  return (
    <section
      aria-label="Blueprint stage"
      className={`rounded-2xl border border-border bg-card shadow-sm ${className ?? ''}`}
    >
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-3 py-2">
        {controls}
      </div>
      <div className="px-3 py-2">
        <div className="mb-2 flex justify-start">
          <ViewportLegend compact={false} setups={setups} />
        </div>
        <div className="grid h-[480px] grid-cols-[1.08fr_1fr] gap-3">
          <div className="min-h-0">{renderView('side', true, 'h-full')}</div>
          <div className="grid min-h-0 grid-rows-2 gap-3">
            <div className="min-h-0">{renderView('top', true, 'h-full')}</div>
            <div className="min-h-0">{renderView('front', true, 'h-full')}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
