import { Bike, Bookmark, Compass, Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { formatNumber } from '../../core/format';
import type { BikeFrames, CockpitSetup, SetupId } from '../../core/types';
import { SETUP_VISUALS, WIDTH_MODE_LABELS } from '../../data/defaultScenario';
import { markerPath } from '../viewport/svgHelpers';

export interface SelectedSetupsBarProps {
  setups: CockpitSetup[];
  htaDeg: number;
  frames?: BikeFrames;
  advancedMode: boolean;
  savedCount: number;
  onOpenGarage: () => void;
  onToggleAdvanced: () => void;
  onStartWizard: () => void;
  onEditPart: (setupId: SetupId, part: 'stem' | 'bar') => void;
  onOpenAddSecondBike: () => void;
  onEditBike1Frame: () => void;
  onEditBike2Frame: () => void;
  onRemoveSecondBike: () => void;
  onRemoveLegacyThird: () => void;
}

export function SelectedSetupsBar({
  setups,
  htaDeg,
  frames,
  advancedMode,
  savedCount,
  onOpenGarage,
  onToggleAdvanced,
  onStartWizard,
  onEditPart,
  onOpenAddSecondBike,
  onEditBike1Frame,
  onEditBike2Frame,
  onRemoveSecondBike,
  onRemoveLegacyThird,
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
            onClick={onOpenGarage}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 text-xs font-semibold text-ink transition-colors hover:bg-bg"
          >
            <Bookmark size={14} aria-hidden="true" />
            <span>My Garage</span>
            {savedCount > 0 && (
              <span className="rounded-full bg-[var(--setup-a-soft)] px-1.5 py-px text-[11px] font-semibold tabular text-teal-dark">
                {savedCount}
              </span>
            )}
          </button>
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
                : 'border-teal bg-[var(--setup-a-soft)] text-teal-dark hover:bg-bg'
            }`}
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            {advancedMode ? 'Hide sliders' : 'Advanced mode'}
          </button>
        </div>
      </div>

      {frames && (
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-bg/60 px-3 py-1.5">
          <div className="flex min-w-0 items-center gap-1.5 text-xs text-ink">
            <Bike size={14} aria-hidden="true" className="shrink-0 text-teal" />
            <span className="truncate">
              <span className="font-semibold text-teal-dark">
                Bike 1{frames.bike1.name ? `: ${frames.bike1.name}` : ''}
              </span>{' '}
              <span className="text-muted tabular">
                · {formatNumber(frames.bike1.stackMm)} / {formatNumber(frames.bike1.reachMm)} mm ·{' '}
                {formatNumber(htaDeg, 1)}°
              </span>
            </span>
          </div>
          <button
            type="button"
            aria-label="Edit Bike 1 frame"
            onClick={onEditBike1Frame}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border border-border-strong bg-card px-2.5 text-xs font-semibold text-ink hover:bg-bg"
          >
            <Pencil size={12} aria-hidden="true" />
            Edit frame
          </button>
        </div>
      )}

      <div
        className={`grid gap-2.5 ${
          setups.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
        }`}
      >
        {setups.map((setup) => {
          const visual = SETUP_VISUALS[setup.id];
          const isSecondBikeC = setup.id === 'C' && Boolean(frames);
          const isLegacyOptionC = setup.id === 'C' && !frames;
          return (
            <div
              key={setup.id}
              className="rounded-xl border border-border bg-bg/50 p-2.5"
              style={{ borderLeft: `4px solid ${visual.color}` }}
            >
              <div className="mb-1.5 flex items-center justify-between gap-1.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
                    <path
                      d={markerPath(visual.marker, 8, 8, 5)}
                      fill={visual.color}
                      stroke="#ffffff"
                      strokeWidth={1.3}
                    />
                  </svg>
                  <span className="truncate text-xs font-semibold text-ink">
                    <span style={{ color: visual.textColor }}>{setup.id}</span> · {setup.label}
                  </span>
                  {setup.id === 'A' && (
                    <span className="shrink-0 rounded-full bg-[var(--setup-a-soft)] px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-teal-dark">
                      Baseline
                    </span>
                  )}
                  {setup.integratedPresetId && (
                    <span className="shrink-0 rounded-full border border-teal px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-teal-dark">
                      Integ
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                {isSecondBikeC && frames && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5">
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                        Bike 2 frame
                      </div>
                      <div className="truncate text-xs font-medium text-ink tabular">
                        {formatNumber(frames.bike2.stackMm)} / {formatNumber(frames.bike2.reachMm)}{' '}
                        mm · {formatNumber(frames.bike2.htaDeg, 1)}°
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Edit Bike 2 frame"
                      onClick={onEditBike2Frame}
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border border-border-strong bg-card px-2.5 text-xs font-semibold text-ink hover:bg-bg"
                    >
                      <Pencil size={12} aria-hidden="true" />
                      Edit frame
                    </button>
                  </div>
                )}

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
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                        Handlebar
                      </span>
                      {(setup.hoodOffsetMm ?? 0) > 0 && (
                        <span className="rounded-full border border-border-strong bg-bg px-1.5 py-px text-[10px] font-semibold tabular text-teal-dark">
                          +{formatNumber(setup.hoodOffsetMm ?? 0)} mm hood est.
                        </span>
                      )}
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

                {isSecondBikeC && (
                  <button
                    type="button"
                    onClick={onRemoveSecondBike}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-card px-2.5 text-xs font-semibold text-muted transition-colors hover:bg-bg hover:text-ink"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    Remove bike 2
                  </button>
                )}

                {isLegacyOptionC && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={onOpenAddSecondBike}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-teal bg-[var(--setup-a-soft)] px-2.5 text-xs font-semibold text-teal-dark transition-colors hover:bg-bg"
                    >
                      <Bike size={13} aria-hidden="true" />
                      Add frames (compare as 2nd bike)
                    </button>
                    <button
                      type="button"
                      onClick={onRemoveLegacyThird}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-border-strong bg-card px-2.5 text-xs font-semibold text-muted hover:bg-bg hover:text-ink"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      Remove Option C
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {setups.length === 2 && (
        <div className="mt-2.5 flex justify-end">
          <button
            type="button"
            onClick={onOpenAddSecondBike}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 text-xs font-semibold text-ink transition-colors hover:bg-bg sm:w-auto"
          >
            <Plus size={14} aria-hidden="true" />
            Add 2nd bike
          </button>
        </div>
      )}
    </section>
  );
}
