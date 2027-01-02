import { ExternalLink } from 'lucide-react';
import { formatNumber } from '../../core/format';
import { RANGES } from '../../core/types';
import { findLeverPresetByOffset, LEVER_PRESETS } from '../../data/leverPresets';
import { NumericStepper } from './NumericStepper';

export interface LeverOffsetControlProps {
  value: number;
  onChange: (offsetMm: number) => void;
}

const pillBase =
  'inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold tabular transition-colors';
const pillActive = 'border-teal bg-[var(--setup-a-soft)] text-teal-dark';
const pillInactive = 'border-border-strong bg-card text-ink hover:bg-bg';

export function LeverOffsetControl({ value, onChange }: LeverOffsetControlProps) {
  const effectiveValue = Math.max(
    RANGES.hoodOffsetMm.min,
    Math.min(RANGES.hoodOffsetMm.max, Number.isFinite(value) ? value : 0),
  );
  const matchedPreset = findLeverPresetByOffset(effectiveValue);

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label="Lever hood reach offset presets"
        className="flex flex-wrap gap-1.5"
      >
        {LEVER_PRESETS.map((preset) => {
          const active = preset.offsetMm === effectiveValue;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(preset.offsetMm)}
              className={`${pillBase} ${active ? pillActive : pillInactive}`}
            >
              <span>{preset.shortLabel}</span>
              <span className="text-[11px] font-medium opacity-80">
                {preset.offsetMm === 0 ? '0 mm' : `+${preset.offsetMm} mm`}
              </span>
            </button>
          );
        })}
      </div>

      <NumericStepper
        label="Custom hood offset"
        unit="mm"
        value={effectiveValue}
        min={RANGES.hoodOffsetMm.min}
        max={RANGES.hoodOffsetMm.max}
        step={RANGES.hoodOffsetMm.step}
        onChange={onChange}
      />

      <div className="rounded-lg border border-border bg-bg/70 px-2.5 py-2 text-[11px] leading-relaxed text-muted">
        {matchedPreset ? (
          <>
            <p>
              <strong className="text-ink">{matchedPreset.name}:</strong>{' '}
              {matchedPreset.sourceNote}
            </p>
            {matchedPreset.sourceUrl && (
              <p className="mt-1 tabular">
                <a
                  href={matchedPreset.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-medium text-teal-dark underline decoration-border-strong underline-offset-2 hover:text-teal"
                >
                  Manufacturer reference <ExternalLink size={10} aria-hidden="true" />
                </a>
                {' · '}verified {matchedPreset.lastVerified}
              </p>
            )}
          </>
        ) : (
          <p>
            <strong className="text-ink">
              Estimate (+{formatNumber(effectiveValue)} mm custom):
            </strong>{' '}
            shifts Hoods reach forward relative to bare bar reach; Drops, Tops, Clamp, and widths
            stay unchanged. Actual hand position varies with bar bend and lever clamp height.
          </p>
        )}
      </div>
    </div>
  );
}
