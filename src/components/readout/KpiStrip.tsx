import { ArrowLeftRight } from 'lucide-react';
import { formatSigned } from '../../core/format';
import { directionLabel } from '../../core/summary';
import type { DeltaAxis } from '../../core/summary';
import type { PointDelta } from '../../core/types';
import { SETUP_VISUALS } from '../../data/defaultScenario';
import type { DerivedComparison } from '../../state/comparison';

function tileValue(axis: DeltaAxis, point: PointDelta): string {
  const value = axis === 'x' ? point.dx : axis === 'y' ? point.dy : point.dw;
  return `${formatSigned(value, 1)} mm`;
}

function tileDirection(axis: DeltaAxis, point: PointDelta): string {
  const value = axis === 'x' ? point.dx : axis === 'y' ? point.dy : point.dw;
  return directionLabel(axis, value);
}

const TILES: Array<{ axis: DeltaAxis; eyebrow: string; short: string }> = [
  { axis: 'x', eyebrow: 'Hoods reach', short: 'ΔReach' },
  { axis: 'y', eyebrow: 'Hoods stack', short: 'ΔStack' },
  { axis: 'w', eyebrow: 'Hood width', short: 'ΔWidth' },
];

export interface KpiStripProps {
  comparisons: DerivedComparison[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  compact?: boolean;
  hasHoodOffset?: boolean;
}

export function KpiStrip({
  comparisons,
  selectedIndex,
  onSelect,
  compact = false,
  hasHoodOffset = false,
}: KpiStripProps) {
  const selected = comparisons[selectedIndex] ?? comparisons[0];
  if (!selected) return null;
  const color = SETUP_VISUALS[selected.setupId].color;
  const hoods = selected.delta.hoods;

  if (compact) {
    const nextComparison = comparisons[(selectedIndex + 1) % Math.max(comparisons.length, 1)];
    return (
      <div className="flex items-stretch gap-1.5">
        {comparisons.length > 1 ? (
          <button
            type="button"
            onClick={() => onSelect((selectedIndex + 1) % comparisons.length)}
            aria-label={`Showing ${selected.label}; switch to ${nextComparison?.label ?? 'next comparison'}`}
            title="Switch comparison"
            className="inline-flex min-h-[44px] shrink-0 flex-col items-center justify-center rounded-lg border border-border-strong bg-card px-2 text-[10px] font-semibold leading-tight text-ink hover:bg-bg"
          >
            <span className="eyebrow text-[9px] text-muted">{selected.label}</span>
            <ArrowLeftRight size={12} aria-hidden="true" className="text-muted" />
          </button>
        ) : (
          <span className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg border border-border bg-card px-2">
            <span className="eyebrow text-[10px] text-muted">{selected.label}</span>
          </span>
        )}
        <div className="flex min-w-0 flex-1 gap-1.5">
          {TILES.map((tile) => (
            <div
              key={tile.axis}
              className="min-w-0 flex-1 rounded-lg border border-border bg-card px-1.5 py-1"
            >
              <div className="eyebrow text-[9px] leading-tight text-muted">{tile.short}</div>
              <div className="tabular text-[11px] font-semibold leading-tight text-ink">
                {tileValue(tile.axis, hoods)}
              </div>
              <div className="text-[10px] leading-tight text-muted">
                {tileDirection(tile.axis, hoods)}
                {hasHoodOffset && tile.axis === 'x' ? ' (est.)' : ''}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow text-muted">Hoods vs baseline</span>
        {comparisons.length > 1 ? (
          <div
            role="group"
            aria-label="Comparison"
            className="inline-flex overflow-hidden rounded-lg border border-border-strong bg-card"
          >
            {comparisons.map((comparison, index) => {
              const active = index === selectedIndex;
              return (
                <button
                  key={comparison.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelect(index)}
                  className={`min-h-[44px] px-3 text-xs font-semibold transition-colors ${
                    index > 0 ? 'border-l border-border-strong' : ''
                  } ${active ? 'bg-teal text-white' : 'bg-card text-ink hover:bg-bg'}`}
                >
                  {comparison.label}
                </button>
              );
            })}
          </div>
        ) : (
          <span className="text-xs text-muted">{selected.label}</span>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {TILES.map((tile) => (
          <div
            key={tile.axis}
            className="relative overflow-hidden rounded-xl border border-border bg-card py-3 pl-4 pr-3"
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-[3px]"
              style={{ background: color }}
            />
            <div className="flex items-center justify-between gap-1.5">
              <div className="eyebrow text-muted">{tile.eyebrow}</div>
              {hasHoodOffset && tile.axis === 'x' && (
                <span className="rounded-full border border-border-strong bg-bg px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-teal-dark">
                  Est.
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
              <span className="text-2xl font-semibold leading-none tabular text-ink">
                {tileValue(tile.axis, hoods)}
              </span>
              <span className="text-xs text-muted">{tileDirection(tile.axis, hoods)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
