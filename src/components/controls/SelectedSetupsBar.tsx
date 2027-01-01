import { Compass, Pencil, SlidersHorizontal } from 'lucide-react';
import { formatNumber } from '../../core/format';
import type { CockpitSetup, SetupId } from '../../core/types';
import { SETUP_VISUALS, WIDTH_MODE_LABELS } from '../../data/defaultScenario';
import { markerPath } from '../viewport/svgHelpers';

export interface SelectedSetupsBarProps {
  setups: CockpitSetup[];
  advancedMode: boolean;
  onToggleAdvanced: () => void;
  onStartWizard: () => void;
  onEditPart: (setupId: SetupId, part: 'stem' | 'bar') => void;
}

export function SelectedSetupsBar({
  setups,
  advancedMode,
  onToggleAdvanced,
  onStartWizard,
  onEditPart,
}: SelectedSetupsBarProps) {
  return (
    <section
      aria-label="Selected setups"
      className="mb-3 rounded-2xl border border-border bg-card p-3 shadow-sm"
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="eyebrow text-muted">Selected cockpit parts</div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onStartWizard}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 text-xs font-semibold text-ink transition-colors hover:bg-bg"
          >
            <Compass size={14} aria-hidden="true" />
            Guided wizard
          </button>
          <button
            type="button"
            aria-pressed={advancedMode}
            onClick={onToggleAdvanced}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              advancedMode
                ? 'border-teal bg-teal text-white hover:bg-teal-dark'
                : 'border-teal bg-[var(--setup-a-soft)] text-teal-dark hover:bg-[#dbe8ea]'
            }`}
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            {advancedMode ? 'Hide sliders' : 'Advanced mode'}
          </button>
        </div>
      </div>

      <div
        className={`grid gap-2.5 ${
          setups.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
        }`}
      >
        {setups.map((setup) => {
          const visual = SETUP_VISUALS[setup.id];
          return (
            <div
              key={setup.id}
              className="rounded-xl border border-border bg-bg/50 p-2.5"
              style={{ borderLeft: `4px solid ${visual.color}` }}
            >
              <div className="mb-1.5 flex items-center gap-1.5">
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    d={markerPath(visual.marker, 8, 8, 5)}
                    fill={visual.color}
                    stroke="#ffffff"
                    strokeWidth={1.3}
                  />
                </svg>
                <span className="text-xs font-semibold text-ink">
                  <span style={{ color: visual.textColor }}>{setup.id}</span> · {setup.label}
                </span>
                {setup.id === 'A' && (
                  <span className="rounded-full bg-[var(--setup-a-soft)] px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-teal-dark">
                    Baseline
                  </span>
                )}
                {setup.integratedPresetId && (
                  <span className="rounded-full border border-teal px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-teal-dark">
                    Integ
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5">
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                      Stem
                    </div>
                    <div className="truncate text-xs font-medium text-ink tabular">
                      {formatNumber(setup.stem.lengthMm)} mm · {formatNumber(setup.stem.angleDeg)}° ·{' '}
                      {formatNumber(setup.stem.spacersMm)} mm spacers
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Change Setup ${setup.id} stem`}
                    onClick={() => onEditPart(setup.id, 'stem')}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border border-border-strong bg-card px-2.5 text-xs font-semibold text-ink hover:bg-bg"
                  >
                    <Pencil size={12} aria-hidden="true" />
                    Change
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5">
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                      Handlebar
                    </div>
                    <div className="truncate text-xs font-medium text-ink">
                      {setup.bar.name ??
                        `Custom · ${formatNumber(setup.bar.widthMm)} ${WIDTH_MODE_LABELS[setup.bar.widthMode]} · ${formatNumber(setup.bar.reachMm)}/${formatNumber(setup.bar.dropMm)}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Change Setup ${setup.id} handlebar`}
                    onClick={() => onEditPart(setup.id, 'bar')}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border border-border-strong bg-card px-2.5 text-xs font-semibold text-ink hover:bg-bg"
                  >
                    <Pencil size={12} aria-hidden="true" />
                    Change
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
