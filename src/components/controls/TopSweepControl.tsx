import { useEffect, useId, useState } from 'react';
import { formatSweepShort } from '../../core/format';
import { RANGES } from '../../core/types';
import { NumericStepper } from './NumericStepper';

type SweepDirection = 'back' | 'forward';

const DIRECTIONS: Array<{ id: SweepDirection; label: string }> = [
  { id: 'back', label: 'Back' },
  { id: 'forward', label: 'Forward' },
];

const MAX_BACK_DEG = RANGES.bar.backsweepDeg.max;
const MAX_FORWARD_DEG = Math.abs(RANGES.bar.backsweepDeg.min);

function toSignedSweep(direction: SweepDirection, magnitude: number): number {
  if (!Number.isFinite(magnitude) || Math.abs(magnitude) < 1e-6) return 0;
  const clamped = Math.min(direction === 'forward' ? MAX_FORWARD_DEG : MAX_BACK_DEG, Math.abs(magnitude));
  if (clamped === 0) return 0;
  return direction === 'forward' ? -clamped : clamped;
}

export interface TopSweepControlProps {
  value: number;
  onChange: (backsweepDeg: number) => void;
}

export function TopSweepControl({ value, onChange }: TopSweepControlProps) {
  const labelId = useId();
  const effectiveValue = Math.abs(value) < 0.05 ? 0 : value;
  const [zeroDirection, setZeroDirection] = useState<SweepDirection>(() =>
    effectiveValue < 0 ? 'forward' : 'back',
  );

  useEffect(() => {
    if (effectiveValue < 0) setZeroDirection('forward');
    else if (effectiveValue > 0) setZeroDirection('back');
  }, [effectiveValue]);

  const direction: SweepDirection =
    effectiveValue < 0 ? 'forward' : effectiveValue > 0 ? 'back' : zeroDirection;
  const magnitude = Math.abs(effectiveValue);
  const maxDeg = direction === 'forward' ? MAX_FORWARD_DEG : MAX_BACK_DEG;

  const handleDirectionClick = (nextDirection: SweepDirection) => {
    setZeroDirection(nextDirection);
    if (magnitude === 0) return;
    const nextValue = toSignedSweep(nextDirection, magnitude);
    if (nextValue !== effectiveValue) {
      onChange(nextValue);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span id={labelId} className="block text-xs font-semibold text-ink">
          Top sweep
        </span>
        <span className="text-[11px] font-semibold tabular text-muted">
          {formatSweepShort(value)}
        </span>
      </div>

      <div
        role="group"
        aria-labelledby={labelId}
        className="inline-flex w-full overflow-hidden rounded-lg border border-border-strong bg-card"
      >
        {DIRECTIONS.map((option, index) => {
          const active = option.id === direction;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => handleDirectionClick(option.id)}
              className={`min-h-[44px] flex-1 px-2 text-xs font-semibold transition-colors ${
                index > 0 ? 'border-l border-border-strong' : ''
              } ${active ? 'bg-teal text-white' : 'bg-card text-ink hover:bg-bg'}`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <NumericStepper
        label="Sweep angle"
        unit="°"
        value={magnitude}
        min={0}
        max={maxDeg}
        step={RANGES.bar.backsweepDeg.step}
        onChange={(nextMag) => onChange(toSignedSweep(direction, nextMag))}
        helpText="Back sweeps tops toward the rider; forward sweeps tops away from the rider (hood reach stays measured from the clamp)."
      />
    </div>
  );
}
