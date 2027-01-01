import { useEffect, useId, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { formatNumber } from '../../core/format';

export interface QuickChip {
  value: number;
  label: string;
}

export interface NumericStepperProps {
  label: string;
  unit?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  quickValues?: number[];
  quickChips?: QuickChip[];
  quickLabel?: (value: number) => string;
  onChange: (value: number) => void;
  helpText?: string;
}

function roundValue(value: number, decimals = 3): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function NumericStepper({
  label,
  unit = '',
  value,
  min,
  max,
  step,
  quickValues,
  quickChips,
  quickLabel,
  onChange,
  helpText,
}: NumericStepperProps) {
  const inputId = useId();
  const [text, setText] = useState(() => formatNumber(value, 2));
  const skipNextBlurCommitRef = useRef(false);

  useEffect(() => {
    setText(formatNumber(value, 2));
  }, [value]);

  const clamp = (next: number): number => Math.min(max, Math.max(min, roundValue(next, 3)));

  const stepBy = (direction: 1 | -1) => {
    const next = clamp(value + direction * step);
    if (next !== value) onChange(next);
  };

  const commitText = (raw: string) => {
    const normalized = raw.trim().replace(/−/g, '-').replace(',', '.');
    if (normalized.length === 0) {
      setText(formatNumber(value, 2));
      return;
    }
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed)) {
      setText(formatNumber(value, 2));
      return;
    }
    const next = clamp(parsed);
    setText(formatNumber(next, 2));
    if (next !== value) onChange(next);
  };

  const chips: QuickChip[] =
    quickChips ??
    (quickValues ?? []).map((quick) => ({
      value: quick,
      label: quickLabel ? quickLabel(quick) : `${formatNumber(quick, 2)}${unit}`,
    }));

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-xs font-semibold text-ink">
        {label}
      </label>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          title={`Decrease ${label}`}
          disabled={value <= min}
          onClick={() => stepBy(-1)}
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-border-strong bg-card text-ink transition-colors hover:bg-bg disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus size={16} aria-hidden="true" />
        </button>
        <div className="flex min-h-[44px] min-w-0 flex-1 items-center rounded-lg border border-border-strong bg-card px-2 focus-within:border-teal focus-within:ring-1 focus-within:ring-teal">
          <input
            id={inputId}
            value={text}
            inputMode="decimal"
            autoComplete="off"
            aria-label={label}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setText(event.target.value)}
            onBlur={(event) => {
              if (skipNextBlurCommitRef.current) {
                skipNextBlurCommitRef.current = false;
                return;
              }
              commitText(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.blur();
              } else if (event.key === 'Escape') {
                event.preventDefault();
                skipNextBlurCommitRef.current = true;
                setText(formatNumber(value, 2));
                event.currentTarget.blur();
              }
            }}
            className="w-full min-w-0 bg-transparent text-right text-sm font-semibold tabular text-ink outline-none"
          />
          {unit && <span className="ml-1 shrink-0 text-xs text-muted">{unit}</span>}
        </div>
        <button
          type="button"
          aria-label={`Increase ${label}`}
          title={`Increase ${label}`}
          disabled={value >= max}
          onClick={() => stepBy(1)}
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-border-strong bg-card text-ink transition-colors hover:bg-bg disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus size={16} aria-hidden="true" />
        </button>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        aria-label={`${label} slider`}
        onChange={(event) => {
          const next = clamp(Number(event.target.value));
          if (next !== value) onChange(next);
        }}
        className="h-8 w-full cursor-pointer accent-[var(--teal)]"
      />
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {chips.map((chip) => {
            const active = Math.abs(value - chip.value) < 1e-6;
            return (
              <button
                key={chip.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  const next = clamp(chip.value);
                  if (next !== value) onChange(next);
                }}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border px-3 text-xs font-semibold tabular transition-colors ${
                  active
                    ? 'border-teal bg-[var(--setup-a-soft)] text-teal-dark'
                    : 'border-border-strong bg-card text-ink hover:bg-bg'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      )}
      {helpText && <p className="text-xs leading-snug text-muted">{helpText}</p>}
    </div>
  );
}
