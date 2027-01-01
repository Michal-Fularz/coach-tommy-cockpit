import { useEffect, useId, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { formatNumber } from '../../core/format';
import { RANGES } from '../../core/types';
import type { BikeFramePreset } from '../../core/types';
import { MAX_BIKE_NAME_LENGTH } from '../../core/validation';
import { BIKE_FRAME_PRESETS } from '../../data/bikePresets';
import { Modal } from '../layout/Modal';

export interface FrameDraft {
  name: string;
  stackMm: string;
  reachMm: string;
  htaDeg: string;
}

export interface ValidatedFrameValues {
  name?: string;
  stackMm: number;
  reachMm: number;
  htaDeg: number;
}

export function createFrameDraft(initial: {
  name?: string;
  stackMm: number;
  reachMm: number;
  htaDeg: number;
}): FrameDraft {
  return {
    name: initial.name ?? '',
    stackMm: String(initial.stackMm),
    reachMm: String(initial.reachMm),
    htaDeg: String(initial.htaDeg),
  };
}

export function validateFrameDraft(draft: FrameDraft): {
  valid?: ValidatedFrameValues;
  errors: Partial<Record<keyof FrameDraft, string>>;
} {
  const errors: Partial<Record<keyof FrameDraft, string>> = {};
  const trimmedName = draft.name.trim();
  if (trimmedName.length > MAX_BIKE_NAME_LENGTH) {
    errors.name = `Max ${MAX_BIKE_NAME_LENGTH} characters.`;
  }

  const stack = Number(draft.stackMm);
  if (
    draft.stackMm.trim() === '' ||
    !Number.isFinite(stack) ||
    stack < RANGES.frame.stackMm.min ||
    stack > RANGES.frame.stackMm.max
  ) {
    errors.stackMm = `${RANGES.frame.stackMm.min}–${RANGES.frame.stackMm.max} mm`;
  }

  const reach = Number(draft.reachMm);
  if (
    draft.reachMm.trim() === '' ||
    !Number.isFinite(reach) ||
    reach < RANGES.frame.reachMm.min ||
    reach > RANGES.frame.reachMm.max
  ) {
    errors.reachMm = `${RANGES.frame.reachMm.min}–${RANGES.frame.reachMm.max} mm`;
  }

  const hta = Number(draft.htaDeg);
  if (
    draft.htaDeg.trim() === '' ||
    !Number.isFinite(hta) ||
    hta < RANGES.htaDeg.min ||
    hta > RANGES.htaDeg.max
  ) {
    errors.htaDeg = `${RANGES.htaDeg.min}–${RANGES.htaDeg.max}°`;
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return {
    errors,
    valid: {
      ...(trimmedName ? { name: trimmedName } : {}),
      stackMm: stack,
      reachMm: reach,
      htaDeg: hta,
    },
  };
}

function presetMatchesDraft(preset: BikeFramePreset, draft: FrameDraft): boolean {
  return (
    Number(draft.stackMm) === preset.stackMm &&
    Number(draft.reachMm) === preset.reachMm &&
    Number(draft.htaDeg) === preset.htaDeg &&
    draft.name.trim() === preset.name
  );
}

export function BikeFrameFields({
  sectionLabel,
  namePlaceholder,
  draft,
  errors,
  onChange,
}: {
  sectionLabel: string;
  namePlaceholder: string;
  draft: FrameDraft;
  errors: Partial<Record<keyof FrameDraft, string>>;
  onChange: (next: FrameDraft) => void;
}) {
  const baseId = useId();

  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
          Quick-pick verified bike frame
        </div>
        <div className="grid gap-1.5 sm:grid-cols-3" role="group" aria-label={`${sectionLabel} presets`}>
          {BIKE_FRAME_PRESETS.map((preset) => {
            const active = presetMatchesDraft(preset, draft);
            return (
              <div
                key={preset.id}
                className={`flex flex-col justify-between rounded-lg border p-2 transition-colors ${
                  active
                    ? 'border-teal bg-[var(--setup-a-soft)]'
                    : 'border-border-strong bg-card hover:bg-bg'
                }`}
              >
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChange({
                      name: preset.name,
                      stackMm: String(preset.stackMm),
                      reachMm: String(preset.reachMm),
                      htaDeg: String(preset.htaDeg),
                    })
                  }
                  className="min-h-[44px] w-full text-left"
                >
                  <div className="text-xs font-semibold leading-snug text-ink">{preset.name}</div>
                  <div className="mt-0.5 text-[11px] text-muted tabular">
                    {formatNumber(preset.stackMm)} / {formatNumber(preset.reachMm)} mm ·{' '}
                    {formatNumber(preset.htaDeg, 1)}°
                  </div>
                </button>
                <div className="mt-1 flex items-center justify-between gap-1 border-t border-border/60 pt-1 text-[10px] text-muted">
                  <span>{preset.modelYearOrSku}</span>
                  <a
                    href={preset.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${preset.name} geometry source`}
                    className="inline-flex items-center gap-0.5 text-teal hover:underline"
                  >
                    Source
                    <ExternalLink size={10} aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor={`${baseId}-name`}
            className="mb-1 block text-xs font-semibold text-ink"
          >
            Bike name <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id={`${baseId}-name`}
            type="text"
            maxLength={MAX_BIKE_NAME_LENGTH}
            value={draft.name}
            placeholder={namePlaceholder}
            onChange={(event) => onChange({ ...draft, name: event.target.value })}
            className="min-h-[44px] w-full rounded-lg border border-border-strong bg-card px-3 text-sm text-ink placeholder:text-subtle"
          />
          {errors.name && <p className="mt-1 text-xs text-accent-hover">{errors.name}</p>}
        </div>

        <div>
          <label
            htmlFor={`${baseId}-stack`}
            className="mb-1 block text-xs font-semibold text-ink"
          >
            Frame stack (mm)
          </label>
          <input
            id={`${baseId}-stack`}
            type="number"
            inputMode="decimal"
            min={RANGES.frame.stackMm.min}
            max={RANGES.frame.stackMm.max}
            step={RANGES.frame.stackMm.step}
            value={draft.stackMm}
            placeholder="e.g. 583"
            onChange={(event) => onChange({ ...draft, stackMm: event.target.value })}
            className="min-h-[44px] w-full rounded-lg border border-border-strong bg-card px-3 text-sm text-ink placeholder:text-subtle tabular"
          />
          {errors.stackMm && <p className="mt-1 text-xs text-accent-hover">{errors.stackMm}</p>}
        </div>

        <div>
          <label
            htmlFor={`${baseId}-reach`}
            className="mb-1 block text-xs font-semibold text-ink"
          >
            Frame reach (mm)
          </label>
          <input
            id={`${baseId}-reach`}
            type="number"
            inputMode="decimal"
            min={RANGES.frame.reachMm.min}
            max={RANGES.frame.reachMm.max}
            step={RANGES.frame.reachMm.step}
            value={draft.reachMm}
            placeholder="e.g. 405"
            onChange={(event) => onChange({ ...draft, reachMm: event.target.value })}
            className="min-h-[44px] w-full rounded-lg border border-border-strong bg-card px-3 text-sm text-ink placeholder:text-subtle tabular"
          />
          {errors.reachMm && <p className="mt-1 text-xs text-accent-hover">{errors.reachMm}</p>}
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`${baseId}-hta`}
            className="mb-1 block text-xs font-semibold text-ink"
          >
            Head tube angle (°)
          </label>
          <input
            id={`${baseId}-hta`}
            type="number"
            inputMode="decimal"
            min={RANGES.htaDeg.min}
            max={RANGES.htaDeg.max}
            step={RANGES.htaDeg.step}
            value={draft.htaDeg}
            onChange={(event) => onChange({ ...draft, htaDeg: event.target.value })}
            className="min-h-[44px] w-full rounded-lg border border-border-strong bg-card px-3 text-sm text-ink tabular sm:w-44"
          />
          {errors.htaDeg && <p className="mt-1 text-xs text-accent-hover">{errors.htaDeg}</p>}
        </div>
      </div>
    </div>
  );
}

export interface FrameEditorModalProps {
  open: boolean;
  target: 'bike1' | 'bike2';
  initial: {
    name?: string;
    stackMm: number;
    reachMm: number;
    htaDeg: number;
  };
  onClose: () => void;
  onSave: (values: ValidatedFrameValues) => void;
}

export function FrameEditorModal({
  open,
  target,
  initial,
  onClose,
  onSave,
}: FrameEditorModalProps) {
  const [draft, setDraft] = useState<FrameDraft>(() => createFrameDraft(initial));

  useEffect(() => {
    if (open) {
      setDraft(createFrameDraft(initial));
    }
  }, [open, initial.name, initial.stackMm, initial.reachMm, initial.htaDeg]);

  const { valid, errors } = validateFrameDraft(draft);
  const title = target === 'bike1' ? 'Edit Bike 1 frame (Setups A & B)' : 'Edit Bike 2 frame (Setup C)';

  const handleSubmit = () => {
    if (!valid) return;
    onSave(valid);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      eyebrow="Bottom-bracket alignment"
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
            disabled={!valid}
            onClick={handleSubmit}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal px-4 text-xs font-semibold text-white hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save frame
          </button>
        </>
      }
    >
      <BikeFrameFields
        sectionLabel={target === 'bike1' ? 'Bike 1 frame' : 'Bike 2 frame'}
        namePlaceholder={
          target === 'bike1'
            ? 'e.g. Propain Terrel CF (Size M)'
            : 'e.g. 2020 Fuji Jari Carbon 1.1 (Size 56)'
        }
        draft={draft}
        errors={errors}
        onChange={setDraft}
      />
    </Modal>
  );
}
