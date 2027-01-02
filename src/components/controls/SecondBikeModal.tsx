import { useEffect, useMemo, useState } from 'react';
import { formatNumber } from '../../core/format';
import { normalizeWidths } from '../../core/kinematics';
import type {
  CockpitSetup,
  HandlebarSpec,
  StemSpec,
  UserPreset,
} from '../../core/types';
import { BIKE_FRAME_PRESETS } from '../../data/bikePresets';
import { WIDTH_MODE_LABELS } from '../../data/defaultScenario';
import { Modal } from '../layout/Modal';
import { BikeFrameFields, createFrameDraft, validateFrameDraft } from './FrameEditorModal';
import type { FrameDraft, ValidatedFrameValues } from './FrameEditorModal';
import { HandlebarSelector, StemSelector } from './PartPickers';

export interface SecondBikeModalProps {
  open: boolean;
  bike1HtaDeg: number;
  initialBike1BarName?: string;
  existingSetupC?: CockpitSetup;
  fallbackSetup: CockpitSetup;
  userPresets: UserPreset[];
  onClose: () => void;
  onConfirm: (payload: {
    bike1: ValidatedFrameValues;
    bike2: ValidatedFrameValues;
    setupC: {
      stem: StemSpec;
      bar: HandlebarSpec;
      integratedPresetId?: string;
      hoodOffsetMm?: number;
    };
  }) => void;
}

function defaultBike1Draft(htaDeg: number, barName?: string): FrameDraft {
  const terrel = BIKE_FRAME_PRESETS[0];
  if (
    terrel &&
    Math.abs(htaDeg - terrel.htaDeg) < 0.01 &&
    barName &&
    barName.toLowerCase().includes('zipp')
  ) {
    return createFrameDraft(terrel);
  }
  return {
    name: '',
    stackMm: '',
    reachMm: '',
    htaDeg: String(htaDeg),
  };
}

function defaultBike2Draft(): FrameDraft {
  const fuji = BIKE_FRAME_PRESETS[1];
  if (fuji) return createFrameDraft(fuji);
  return {
    name: '',
    stackMm: '',
    reachMm: '',
    htaDeg: '72',
  };
}

export function SecondBikeModal({
  open,
  bike1HtaDeg,
  initialBike1BarName,
  existingSetupC,
  fallbackSetup,
  userPresets,
  onClose,
  onConfirm,
}: SecondBikeModalProps) {
  const [bike1Draft, setBike1Draft] = useState<FrameDraft>(() =>
    defaultBike1Draft(bike1HtaDeg, initialBike1BarName),
  );
  const [bike2Draft, setBike2Draft] = useState<FrameDraft>(() => defaultBike2Draft());
  const [cockpitTab, setCockpitTab] = useState<'stem' | 'bar'>('stem');
  const [stemC, setStemC] = useState<StemSpec>(() => ({
    ...(existingSetupC ?? fallbackSetup).stem,
  }));
  const [barC, setBarC] = useState<HandlebarSpec>(() => ({
    ...(existingSetupC ?? fallbackSetup).bar,
  }));
  const [integratedIdC, setIntegratedIdC] = useState<string | undefined>(
    (existingSetupC ?? fallbackSetup).integratedPresetId,
  );
  const [hoodOffsetC, setHoodOffsetC] = useState<number>(
    (existingSetupC ?? fallbackSetup).hoodOffsetMm ?? 0,
  );

  useEffect(() => {
    if (!open) return;
    setBike1Draft(defaultBike1Draft(bike1HtaDeg, initialBike1BarName));
    setBike2Draft(defaultBike2Draft());
    const source = existingSetupC ?? fallbackSetup;
    setStemC({ ...source.stem });
    setBarC({ ...source.bar });
    setIntegratedIdC(source.integratedPresetId);
    setHoodOffsetC(source.hoodOffsetMm ?? 0);
    setCockpitTab('stem');
  }, [open, bike1HtaDeg, initialBike1BarName, existingSetupC, fallbackSetup]);

  const bike1Result = useMemo(() => validateFrameDraft(bike1Draft), [bike1Draft]);
  const bike2Result = useMemo(() => validateFrameDraft(bike2Draft), [bike2Draft]);
  const widthsC = useMemo(() => normalizeWidths(barC), [barC]);
  const canConfirm = Boolean(bike1Result.valid && bike2Result.valid);

  const handleConfirm = () => {
    if (!bike1Result.valid || !bike2Result.valid) return;
    onConfirm({
      bike1: bike1Result.valid,
      bike2: bike2Result.valid,
      setupC: {
        stem: { ...stemC },
        bar: { ...barC },
        ...(integratedIdC ? { integratedPresetId: integratedIdC } : {}),
        ...(hoodOffsetC > 0 ? { hoodOffsetMm: hoodOffsetC } : {}),
      },
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existingSetupC ? 'Add frame geometry (compare as 2nd bike)' : 'Compare against a 2nd bike'}
      eyebrow="Bottom-bracket aligned · Setup C"
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border-strong bg-card px-3.5 text-xs font-semibold text-ink hover:bg-bg"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleConfirm}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent px-4 text-xs font-semibold text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {existingSetupC ? 'Apply frame alignment' : 'Add 2nd bike'}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <p className="rounded-xl border border-border bg-bg px-3 py-2 text-xs leading-relaxed text-muted">
          Aligns Bike 1 (<strong className="text-ink">A &amp; B</strong>) and Bike 2 (
          <strong className="text-ink">C</strong>) at the bottom bracket using each frame&apos;s
          stack, reach, and head tube angle. Charts stay zoomed to the cockpits; assumes
          comparable saddle position relative to the BB.
        </p>

        <section
          aria-label="Bike 1 frame"
          className="space-y-3 rounded-xl border border-border bg-bg/40 p-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="eyebrow text-teal-dark">1. Bike 1 frame (Setups A &amp; B)</h3>
            <span className="text-[11px] text-muted">
              Current HTA: {formatNumber(bike1HtaDeg, 1)}°
            </span>
          </div>
          <BikeFrameFields
            sectionLabel="Bike 1 frame"
            namePlaceholder="e.g. Propain Terrel CF (Size M)"
            draft={bike1Draft}
            errors={bike1Result.errors}
            onChange={setBike1Draft}
          />
        </section>

        <section
          aria-label="Bike 2 frame"
          className="space-y-3 rounded-xl border border-border bg-bg/40 p-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="eyebrow text-[#6b4fa3]">2. Bike 2 frame (Setup C)</h3>
            <button
              type="button"
              disabled={!bike1Result.valid}
              onClick={() => {
                if (!bike1Result.valid) return;
                setBike2Draft({
                  name: bike1Result.valid.name ?? '',
                  stackMm: String(bike1Result.valid.stackMm),
                  reachMm: String(bike1Result.valid.reachMm),
                  htaDeg: String(bike1Result.valid.htaDeg),
                });
              }}
              className="inline-flex min-h-[36px] items-center rounded-lg border border-border-strong bg-card px-2.5 text-[11px] font-semibold text-ink hover:bg-bg disabled:cursor-not-allowed disabled:opacity-50"
            >
              Match Bike 1 frame
            </button>
          </div>
          <BikeFrameFields
            sectionLabel="Bike 2 frame"
            namePlaceholder="e.g. 2020 Fuji Jari Carbon 1.1 (Size 56)"
            draft={bike2Draft}
            errors={bike2Result.errors}
            onChange={setBike2Draft}
          />
        </section>

        <section
          aria-label="Bike 2 cockpit"
          className="space-y-3 rounded-xl border border-border bg-bg/40 p-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="eyebrow text-[#6b4fa3]">3. Bike 2 cockpit (Setup C)</h3>
              <p className="mt-0.5 text-xs text-muted tabular">
                {formatNumber(stemC.lengthMm)} mm / {formatNumber(stemC.angleDeg)}° (
                {formatNumber(stemC.spacersMm)} mm spacers) ·{' '}
                {barC.name ??
                  `Custom ${formatNumber(barC.widthMm)} ${WIDTH_MODE_LABELS[barC.widthMode]}`}
              </p>
            </div>
            <div
              role="group"
              aria-label="Bike 2 cockpit part"
              className="inline-flex overflow-hidden rounded-lg border border-border-strong bg-card"
            >
              <button
                type="button"
                aria-pressed={cockpitTab === 'stem'}
                onClick={() => setCockpitTab('stem')}
                className={`min-h-[44px] px-3 text-xs font-semibold ${
                  cockpitTab === 'stem'
                    ? 'bg-teal text-white'
                    : 'bg-card text-ink hover:bg-bg'
                }`}
              >
                Stem
              </button>
              <button
                type="button"
                aria-pressed={cockpitTab === 'bar'}
                onClick={() => setCockpitTab('bar')}
                className={`min-h-[44px] border-l border-border-strong px-3 text-xs font-semibold ${
                  cockpitTab === 'bar'
                    ? 'bg-teal text-white'
                    : 'bg-card text-ink hover:bg-bg'
                }`}
              >
                Handlebar
              </button>
            </div>
          </div>

          {cockpitTab === 'stem' ? (
            <StemSelector
              stem={stemC}
              integratedPresetId={integratedIdC}
              userPresets={userPresets}
              onSetStemField={(field, value) => {
                if (field !== 'spacersMm' && field !== 'dustCapMm') {
                  setIntegratedIdC(undefined);
                }
                setStemC((prev) => ({ ...prev, [field]: value }));
              }}
              onApplyCatalogStem={(preset) => {
                setIntegratedIdC(undefined);
                setStemC((prev) => ({
                  ...prev,
                  lengthMm: preset.spec.lengthMm,
                  angleDeg: preset.spec.angleDeg,
                  clampStackMm: preset.spec.clampStackMm,
                }));
              }}
              onApplyUserStem={(preset) => {
                setIntegratedIdC(undefined);
                setStemC((prev) => ({
                  ...prev,
                  lengthMm: preset.spec.lengthMm,
                  angleDeg: preset.spec.angleDeg,
                  clampStackMm: preset.spec.clampStackMm,
                }));
              }}
            />
          ) : (
            <HandlebarSelector
              bar={barC}
              widths={widthsC}
              integratedPresetId={integratedIdC}
              hoodOffsetMm={hoodOffsetC}
              userPresets={userPresets}
              onApplyCatalogBar={(preset) => {
                setIntegratedIdC(undefined);
                setBarC({ ...preset.spec, name: preset.meta.name });
              }}
              onApplyCatalogCockpit={(preset) => {
                setIntegratedIdC(preset.meta.id);
                setStemC((prev) => ({
                  ...prev,
                  lengthMm: preset.stem.lengthMm,
                  angleDeg: preset.stem.angleDeg,
                  clampStackMm: preset.stem.clampStackMm,
                }));
                setBarC({ ...preset.bar, name: preset.meta.name });
              }}
              onApplyUserBar={(preset) => {
                setIntegratedIdC(undefined);
                setBarC({ ...preset.spec, name: preset.name });
              }}
              onSetBarField={(field, value) => {
                setIntegratedIdC(undefined);
                setBarC((prev) => {
                  const { name: _ignored, ...rest } = prev;
                  void _ignored;
                  return { ...rest, [field]: value };
                });
              }}
              onSetWidthMode={(mode) => {
                setIntegratedIdC(undefined);
                setBarC((prev) => {
                  const { name: _ignored, ...rest } = prev;
                  void _ignored;
                  return { ...rest, widthMode: mode };
                });
              }}
              onSetHoodOffset={(value) => setHoodOffsetC(value)}
            />
          )}
        </section>
      </div>
    </Modal>
  );
}
