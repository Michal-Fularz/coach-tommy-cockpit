import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Focus,
  Grid3X3,
  Maximize2,
  Ruler,
  SlidersHorizontal,
  Tags,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ViewDisplayOptions, ViewKey } from './svgHelpers';

export type StageViewMode = 'fit' | 'cockpit' | 'custom';

export interface ViewportControlsProps {
  compact: boolean;
  activeView: ViewKey;
  onChangeView: (view: ViewKey) => void;
  display: ViewDisplayOptions;
  onToggleDisplay: (key: keyof ViewDisplayOptions) => void;
  mode: StageViewMode;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onCockpit: () => void;
}

const VIEW_OPTIONS: Array<{ key: ViewKey; label: string }> = [
  { key: 'side', label: 'Side' },
  { key: 'top', label: 'Top' },
  { key: 'front', label: 'Front' },
];

const DISPLAY_OPTIONS: Array<{
  key: keyof ViewDisplayOptions;
  label: string;
  Icon: typeof Grid3X3;
}> = [
  { key: 'grid', label: 'Grid', Icon: Grid3X3 },
  { key: 'dimensions', label: 'Dimensions', Icon: Ruler },
  { key: 'labels', label: 'Labels', Icon: Tags },
];

const iconButtonBase =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border px-2.5 text-xs font-semibold transition-colors';

function chipClass(active: boolean): string {
  return `${iconButtonBase} gap-1.5 ${
    active
      ? 'border-teal bg-teal text-white'
      : 'border-border-strong bg-card text-ink hover:bg-bg'
  }`;
}

function iconButtonClass(active: boolean): string {
  return `${iconButtonBase} ${
    active
      ? 'border-teal bg-[var(--setup-a-soft)] text-teal-dark'
      : 'border-border-strong bg-card text-ink hover:bg-bg'
  }`;
}

export function ViewportControls({
  compact,
  activeView,
  onChangeView,
  display,
  onToggleDisplay,
  mode,
  onZoomIn,
  onZoomOut,
  onFit,
  onCockpit,
}: ViewportControlsProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!popoverOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const container = popoverRef.current;
      if (container && event.target instanceof Node && !container.contains(event.target)) {
        setPopoverOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPopoverOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [popoverOpen]);

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <div
          role="group"
          aria-label="Blueprint view"
          className="inline-flex overflow-hidden rounded-lg border border-border-strong bg-card"
        >
          {VIEW_OPTIONS.map((option, index) => {
            const active = option.key === activeView;
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeView(option.key)}
                className={`min-h-[44px] min-w-[44px] px-2.5 text-xs font-semibold transition-colors ${
                  index > 0 ? 'border-l border-border-strong' : ''
                } ${active ? 'bg-teal text-white' : 'bg-card text-ink hover:bg-bg'}`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1" />

        <div ref={popoverRef} className="relative">
          <button
            type="button"
            aria-expanded={popoverOpen}
            aria-haspopup="true"
            aria-label="Display settings"
            title="Display settings"
            onClick={() => setPopoverOpen((prev) => !prev)}
            className={iconButtonClass(popoverOpen)}
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
          </button>
          {popoverOpen && (
            <div className="absolute right-0 top-full z-40 mt-2 w-60 rounded-xl border border-border-strong bg-card p-2 shadow-lg">
              <div className="eyebrow px-2 pb-1 text-muted">Display</div>
              {DISPLAY_OPTIONS.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={display[key]}
                  onClick={() => onToggleDisplay(key)}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-lg px-2 text-sm text-ink hover:bg-bg"
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon size={16} aria-hidden="true" />
                    {label}
                  </span>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded border ${
                      display[key]
                        ? 'border-teal bg-teal text-white'
                        : 'border-border-strong bg-card'
                    }`}
                  >
                    {display[key] && <Check size={13} strokeWidth={3} aria-hidden="true" />}
                  </span>
                </button>
              ))}
              <div className="my-1 border-t border-border" />
              <div className="flex items-center justify-between px-2 py-1">
                <span className="eyebrow text-muted">Zoom</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Zoom out"
                    title="Zoom out"
                    onClick={onZoomOut}
                    className={iconButtonClass(false)}
                  >
                    <ZoomOut size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Zoom in"
                    title="Zoom in"
                    onClick={onZoomIn}
                    className={iconButtonClass(false)}
                  >
                    <ZoomIn size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          aria-label="Fit all"
          title="Fit all"
          aria-pressed={mode === 'fit'}
          onClick={onFit}
          className={iconButtonClass(mode === 'fit')}
        >
          <Maximize2 size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Zoom to cockpit"
          title="Zoom to cockpit"
          aria-pressed={mode === 'cockpit'}
          onClick={onCockpit}
          className={iconButtonClass(mode === 'cockpit')}
        >
          <Focus size={16} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="Blueprint stage controls">
      {DISPLAY_OPTIONS.map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          aria-pressed={display[key]}
          onClick={() => onToggleDisplay(key)}
          className={chipClass(display[key])}
        >
          <Icon size={15} aria-hidden="true" />
          {label}
        </button>
      ))}
      <span className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden="true" />
      <button
        type="button"
        aria-label="Zoom out"
        title="Zoom out"
        onClick={onZoomOut}
        className={iconButtonClass(false)}
      >
        <ZoomOut size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Zoom in"
        title="Zoom in"
        onClick={onZoomIn}
        className={iconButtonClass(false)}
      >
        <ZoomIn size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Fit all"
        title="Fit all"
        aria-pressed={mode === 'fit'}
        onClick={onFit}
        className={chipClass(mode === 'fit')}
      >
        <Maximize2 size={15} aria-hidden="true" />
        Fit all
      </button>
      <button
        type="button"
        aria-label="Zoom to cockpit"
        title="Zoom to cockpit"
        aria-pressed={mode === 'cockpit'}
        onClick={onCockpit}
        className={chipClass(mode === 'cockpit')}
      >
        <Focus size={15} aria-hidden="true" />
        Cockpit
      </button>
    </div>
  );
}
