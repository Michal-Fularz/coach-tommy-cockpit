import { useMemo, useReducer, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Info } from 'lucide-react';
import { formatNumber } from '../../core/format';
import { normalizeWidths } from '../../core/kinematics';
import { RANGES } from '../../core/types';
import type { ComparisonState, UserPreset } from '../../core/types';
import {
  createZippXplrBar,
  SEEDED_CLAMP_STACK_MM,
  SEEDED_DUST_CAP_MM,
  SEEDED_HTA_DEG,
  SEEDED_SPACERS_MM,
} from '../../data/defaultScenario';
import { HTA_PRESETS } from '../../data/standardStems';
import { comparisonReducer } from '../../state/comparison';
import { CollapsibleSection } from '../controls/AdvancedPanel';
import { NumericStepper } from '../controls/NumericStepper';
import { HandlebarSelector, StemSelector } from '../controls/PartPickers';

type WizardStep = 0 | 1 | 2 | 3;
type ChangeModeB = 'stem' | 'bar' | 'both';

const STEP_LABELS: readonly string[] = [
  '1. Stem A',
  '2. Handlebar A',
  '3. Setup B',
  '4. Head tube angle',
];

function createWizardInitialState(): ComparisonState {
  const stemA = {
    lengthMm: 90,
    angleDeg: -6,
    spacersMm: SEEDED_SPACERS_MM,
    dustCapMm: SEEDED_DUST_CAP_MM,
    clampStackMm: SEEDED_CLAMP_STACK_MM,
  };
  return {
    version: 1,
    htaDeg: SEEDED_HTA_DEG,
    setups: [
      { id: 'A', label: 'Current', stem: { ...stemA }, bar: createZippXplrBar() },
      { id: 'B', label: 'New', stem: { ...stemA }, bar: createZippXplrBar() },
    ],
  };
}

export interface SetupWizardProps {
  userPresets: UserPreset[];
  onComplete: (state: ComparisonState) => void;
  onCancel: () => void;
}

export function SetupWizard({ userPresets, onComplete, onCancel }: SetupWizardProps) {
  const [step, setStep] = useState<WizardStep>(0);
  const [changeModeB, setChangeModeB] = useState<ChangeModeB>('stem');
  const [hasCustomizedB, setHasCustomizedB] = useState(false);
  const [draft, dispatch] = useReducer(comparisonReducer, undefined, createWizardInitialState);

  const setupA = draft.setups[0]!;
  const setupB = draft.setups[1]!;

  const widthsA = useMemo(() => normalizeWidths(setupA.bar), [setupA.bar]);
  const widthsB = useMemo(() => normalizeWidths(setupB.bar), [setupB.bar]);

  const handleNext = () => {
    if (step === 1 && !hasCustomizedB) {
      dispatch({ type: 'COPY_A_TO_B' });
    }
    if (step < 3) {
      setStep((step + 1) as WizardStep);
    } else {
      onComplete(draft);
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep((step - 1) as WizardStep);
    } else {
      onCancel();
    }
  };

  const handleSelectChangeModeB = (mode: ChangeModeB) => {
    setChangeModeB(mode);
    if (mode === 'stem') {
      dispatch({
        type: 'APPLY_HANDLEBAR_PRESET',
        setupId: 'B',
        spec: {
          widthMm: setupA.bar.widthMm,
          widthMode: setupA.bar.widthMode,
          reachMm: setupA.bar.reachMm,
          dropMm: setupA.bar.dropMm,
          riseMm: setupA.bar.riseMm,
          flareDeg: setupA.bar.flareDeg,
          backsweepDeg: setupA.bar.backsweepDeg,
        },
        name: setupA.bar.name,
      });
    } else if (mode === 'bar') {
      dispatch({
        type: 'APPLY_STEM_PRESET',
        setupId: 'B',
        spec: {
          lengthMm: setupA.stem.lengthMm,
          angleDeg: setupA.stem.angleDeg,
          clampStackMm: setupA.stem.clampStackMm,
        },
      });
      dispatch({
        type: 'SET_STEM_FIELD',
        setupId: 'B',
        field: 'spacersMm',
        value: setupA.stem.spacersMm,
      });
      dispatch({
        type: 'SET_STEM_FIELD',
        setupId: 'B',
        field: 'dustCapMm',
        value: setupA.stem.dustCapMm,
      });
    }
  };

  const markBEdited = () => {
    if (!hasCustomizedB) setHasCustomizedB(true);
  };

  return (
    <main className="mx-auto max-w-3xl py-2 sm:py-5">
      <section
        aria-label="Guided cockpit setup wizard"
        className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div>
            <p className="eyebrow text-muted">Step {step + 1} of 4</p>
            <h2 className="text-lg font-semibold text-teal-dark">
              {step === 0 && 'Choose Setup A — Current stem'}
              {step === 1 && 'Choose Setup A — Current handlebar'}
              {step === 2 && 'Choose Setup B — What are you comparing?'}
              {step === 3 && 'Confirm your bike head tube angle'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-border-strong bg-card px-3 text-xs font-semibold text-muted hover:bg-bg hover:text-ink"
          >
            Back to start
          </button>
        </div>

        <ol className="mt-3 flex flex-wrap gap-1.5" aria-label="Wizard progress">
          {STEP_LABELS.map((label, index) => {
            const active = index === step;
            const complete = index < step;
            return (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => {
                    if (index === 2 && step < 2 && !hasCustomizedB) {
                      dispatch({ type: 'COPY_A_TO_B' });
                    }
                    setStep(index as WizardStep);
                  }}
                  aria-current={active ? 'step' : undefined}
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'border-teal bg-teal text-white'
                      : complete
                        ? 'border-teal/50 bg-[var(--setup-a-soft)] text-teal-dark'
                        : 'border-border bg-bg text-muted hover:text-ink'
                  }`}
                >
                  {complete && <Check size={12} aria-hidden="true" />}
                  {label}
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-5">
          {step === 0 && (
            <StemSelector
              stem={setupA.stem}
              userPresets={userPresets}
              onSetStemField={(field, value) =>
                dispatch({ type: 'SET_STEM_FIELD', setupId: 'A', field, value })
              }
              onApplyCatalogStem={(preset) =>
                dispatch({ type: 'APPLY_STEM_PRESET', setupId: 'A', spec: preset.spec })
              }
              onApplyUserStem={(preset) =>
                dispatch({ type: 'APPLY_STEM_PRESET', setupId: 'A', spec: preset.spec })
              }
            />
          )}

          {step === 1 && (
            <HandlebarSelector
              bar={setupA.bar}
              widths={widthsA}
              integratedPresetId={setupA.integratedPresetId}
              userPresets={userPresets}
              onApplyCatalogBar={(preset) =>
                dispatch({
                  type: 'APPLY_HANDLEBAR_PRESET',
                  setupId: 'A',
                  spec: preset.spec,
                  name: preset.meta.name,
                })
              }
              onApplyCatalogCockpit={(preset) =>
                dispatch({
                  type: 'APPLY_COCKPIT_PRESET',
                  setupId: 'A',
                  presetId: preset.meta.id,
                  stem: preset.stem,
                  bar: preset.bar,
                  name: preset.meta.name,
                })
              }
              onApplyUserBar={(preset) =>
                dispatch({
                  type: 'APPLY_HANDLEBAR_PRESET',
                  setupId: 'A',
                  spec: preset.spec,
                  name: preset.name,
                })
              }
              onSetBarField={(field, value) =>
                dispatch({ type: 'SET_BAR_FIELD', setupId: 'A', field, value })
              }
              onSetWidthMode={(mode) =>
                dispatch({ type: 'SET_WIDTH_MODE', setupId: 'A', mode })
              }
            />
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-[var(--setup-a-soft)]/50 px-3 py-2 text-xs text-teal-dark">
                <span className="font-semibold">Baseline A: </span>
                <span className="tabular">
                  {formatNumber(setupA.stem.lengthMm)} mm / {formatNumber(setupA.stem.angleDeg)}° (
                  {formatNumber(setupA.stem.spacersMm)} mm spacers)
                </span>
                {' · '}
                {setupA.bar.name ?? 'Custom bar'}
              </div>

              <div className="space-y-1.5">
                <div className="eyebrow text-muted">What are you changing for Setup B?</div>
                <div
                  role="group"
                  aria-label="Setup B change mode"
                  className="grid grid-cols-3 gap-1.5"
                >
                  {(
                    [
                      { id: 'stem', label: 'Swap stem' },
                      { id: 'bar', label: 'Swap bar' },
                      { id: 'both', label: 'Swap both' },
                    ] as const
                  ).map((option) => {
                    const active = changeModeB === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectChangeModeB(option.id)}
                        className={`min-h-[44px] rounded-xl border px-2 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-accent bg-[var(--setup-b-soft)] text-accent-hover'
                            : 'border-border-strong bg-card text-ink hover:bg-bg'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {(changeModeB === 'stem' || changeModeB === 'both') && (
                <div className="space-y-2 border-t border-border pt-3">
                  {changeModeB === 'both' && (
                    <div className="eyebrow text-accent-hover">Setup B — New stem</div>
                  )}
                  <StemSelector
                    stem={setupB.stem}
                    userPresets={userPresets}
                    onSetStemField={(field, value) => {
                      markBEdited();
                      dispatch({ type: 'SET_STEM_FIELD', setupId: 'B', field, value });
                    }}
                    onApplyCatalogStem={(preset) => {
                      markBEdited();
                      dispatch({ type: 'APPLY_STEM_PRESET', setupId: 'B', spec: preset.spec });
                    }}
                    onApplyUserStem={(preset) => {
                      markBEdited();
                      dispatch({ type: 'APPLY_STEM_PRESET', setupId: 'B', spec: preset.spec });
                    }}
                  />
                </div>
              )}

              {(changeModeB === 'bar' || changeModeB === 'both') && (
                <div className="space-y-2 border-t border-border pt-3">
                  {changeModeB === 'both' && (
                    <div className="eyebrow text-accent-hover">Setup B — New handlebar</div>
                  )}
                  <HandlebarSelector
                    bar={setupB.bar}
                    widths={widthsB}
                    integratedPresetId={setupB.integratedPresetId}
                    userPresets={userPresets}
                    onApplyCatalogBar={(preset) => {
                      markBEdited();
                      dispatch({
                        type: 'APPLY_HANDLEBAR_PRESET',
                        setupId: 'B',
                        spec: preset.spec,
                        name: preset.meta.name,
                      });
                    }}
                    onApplyCatalogCockpit={
                      changeModeB === 'both'
                        ? (preset) => {
                            markBEdited();
                            dispatch({
                              type: 'APPLY_COCKPIT_PRESET',
                              setupId: 'B',
                              presetId: preset.meta.id,
                              stem: preset.stem,
                              bar: preset.bar,
                              name: preset.meta.name,
                            });
                          }
                        : undefined
                    }
                    onApplyUserBar={(preset) => {
                      markBEdited();
                      dispatch({
                        type: 'APPLY_HANDLEBAR_PRESET',
                        setupId: 'B',
                        spec: preset.spec,
                        name: preset.name,
                      });
                    }}
                    onSetBarField={(field, value) => {
                      markBEdited();
                      dispatch({ type: 'SET_BAR_FIELD', setupId: 'B', field, value });
                    }}
                    onSetWidthMode={(mode) => {
                      markBEdited();
                      dispatch({ type: 'SET_WIDTH_MODE', setupId: 'B', mode });
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-border bg-bg p-3 text-xs leading-relaxed text-muted">
                <Info size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-teal" />
                <p>
                  <strong className="text-ink">Why head tube angle matters:</strong> your steerer
                  leans back at this angle, so spacers shift the bar both upward and backward, and
                  stem angles tilt relative to the steerer. If you are not sure, keep the{' '}
                  <strong className="text-ink">70.5° Gravel</strong> default — you can adjust it
                  anytime on the result screen.
                </p>
              </div>

              <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="Head tube angle presets">
                {HTA_PRESETS.map((preset) => {
                  const active = Math.abs(draft.htaDeg - preset.value) < 0.01;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => dispatch({ type: 'SET_HTA', value: preset.value })}
                      className={`flex flex-col justify-between rounded-xl border p-3 text-left transition-colors ${
                        active
                          ? 'border-2 border-teal bg-[var(--setup-a-soft)]'
                          : 'border-border-strong bg-card hover:bg-bg'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-base font-semibold tabular text-teal-dark">
                            {preset.label}
                          </span>
                          {active && <Check size={16} className="text-teal" aria-hidden="true" />}
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-ink">
                          {preset.category}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-muted">
                          {preset.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <CollapsibleSection
                title="Enter custom head tube angle"
                subtitle={`Current: ${formatNumber(draft.htaDeg, 1)}° (65°–76°)`}
              >
                <NumericStepper
                  label="Head tube angle"
                  unit="°"
                  value={draft.htaDeg}
                  min={RANGES.htaDeg.min}
                  max={RANGES.htaDeg.max}
                  step={RANGES.htaDeg.step}
                  onChange={(value) => dispatch({ type: 'SET_HTA', value })}
                />
              </CollapsibleSection>

              <div className="rounded-xl border border-border bg-bg/70 p-3 text-xs text-muted">
                <div className="eyebrow mb-1 text-muted">Ready to compare</div>
                <div className="space-y-1">
                  <p>
                    <strong className="text-teal-dark">A · Current:</strong>{' '}
                    <span className="tabular text-ink">
                      {formatNumber(setupA.stem.lengthMm)} mm / {formatNumber(setupA.stem.angleDeg)}°
                      ({formatNumber(setupA.stem.spacersMm)} mm spacers)
                    </span>{' '}
                    · {setupA.bar.name ?? 'Custom bar'}
                  </p>
                  <p>
                    <strong className="text-accent-hover">B · New:</strong>{' '}
                    <span className="tabular text-ink">
                      {formatNumber(setupB.stem.lengthMm)} mm / {formatNumber(setupB.stem.angleDeg)}°
                      ({formatNumber(setupB.stem.spacersMm)} mm spacers)
                    </span>{' '}
                    · {setupB.bar.name ?? 'Custom bar'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-strong bg-card px-3.5 text-xs font-semibold text-ink hover:bg-bg"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            {step === 0 ? 'Cancel' : 'Back'}
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-accent px-4 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            {step < 3 ? (
              <>
                Next
                <ArrowRight size={15} aria-hidden="true" />
              </>
            ) : (
              <>
                See comparison
                <Check size={16} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </section>
    </main>
  );
}
