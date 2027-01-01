import { Fragment } from 'react';
import { SETUP_VISUALS } from '../../data/defaultScenario';
import type { SetupVisual } from '../../data/defaultScenario';
import type { CockpitSetup } from '../../core/types';
import { markerPath } from './svgHelpers';

function MarkerGlyph({ visual, size = 14 }: { visual: SetupVisual; size?: number }) {
  const half = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="shrink-0">
      <path
        d={markerPath(visual.marker, half, half, size * 0.32)}
        fill={visual.color}
        stroke="#ffffff"
        strokeWidth={1.5}
      />
    </svg>
  );
}

function LineSample({ visual }: { visual: SetupVisual }) {
  const dash = visual.dash === 'solid' ? undefined : visual.dash === 'long-dash' ? '5 3' : '1.5 3';
  return (
    <svg width="26" height="10" viewBox="0 0 26 10" aria-hidden="true" className="shrink-0">
      <line
        x1="1"
        y1="5"
        x2="25"
        y2="5"
        stroke={visual.color}
        strokeWidth="2"
        strokeDasharray={dash}
        strokeLinecap={visual.dash === 'dotted' ? 'round' : 'butt'}
      />
    </svg>
  );
}

function BaselinePill() {
  return (
    <span className="rounded-full bg-[var(--setup-a-soft)] px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-teal-dark">
      Baseline
    </span>
  );
}

function BbAlignedBadge() {
  return (
    <span className="rounded-full border border-border-strong bg-bg px-2 py-px text-[10px] font-semibold uppercase tracking-wide text-muted">
      Aligned at BB
    </span>
  );
}

export function ViewportLegend({
  setups,
  compact,
  isBbAligned = false,
  className,
}: {
  setups: CockpitSetup[];
  compact: boolean;
  isBbAligned?: boolean;
  className?: string;
}) {
  if (compact) {
    return (
      <div
        className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted ${className ?? ''}`}
        aria-label="Setup legend"
      >
        {setups.map((setup, index) => {
          const visual = SETUP_VISUALS[setup.id];
          return (
            <Fragment key={setup.id}>
              {index > 0 && (
                <span aria-hidden="true" className="text-subtle">
                  ·
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <MarkerGlyph visual={visual} size={13} />
                <span className="font-semibold text-ink">{setup.id}</span>
                <span>{setup.label}</span>
                {setup.id === 'A' && <BaselinePill />}
              </span>
            </Fragment>
          );
        })}
        {isBbAligned && <BbAlignedBadge />}
      </div>
    );
  }

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-card/95 px-3 py-2 shadow-sm ${className ?? ''}`}
      aria-label="Setup legend"
    >
      <span className="eyebrow text-muted">Legend</span>
      {setups.map((setup) => {
        const visual = SETUP_VISUALS[setup.id];
        return (
          <span key={setup.id} className="inline-flex items-center gap-2 text-sm">
            <LineSample visual={visual} />
            <MarkerGlyph visual={visual} size={14} />
            <span>
              <span className="font-semibold text-ink">{setup.id}</span>{' '}
              <span className="text-muted">{setup.label}</span>
            </span>
            {setup.id === 'A' && <BaselinePill />}
          </span>
        );
      })}
      {isBbAligned && <BbAlignedBadge />}
    </div>
  );
}
