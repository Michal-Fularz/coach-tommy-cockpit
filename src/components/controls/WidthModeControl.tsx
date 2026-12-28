import { AlertTriangle } from 'lucide-react';
import { formatFixed } from '../../core/format';
import type { WidthMode, Widths } from '../../core/types';
import { WIDTH_MODE_HELP, WIDTH_MODE_LABELS } from '../../data/defaultScenario';

const MODES: WidthMode[] = ['hood-cc', 'oo', 'drop-cc'];

export function WidthModeControl({
  mode,
  widths,
  onChangeMode,
}: {
  mode: WidthMode;
  widths: Widths;
  onChangeMode: (mode: WidthMode) => void;
}) {
  const unrealistic = widths.hoodCcMm < 250;
  return (
    <div className="space-y-1.5">
      <span id="width-mode-label" className="block text-xs font-semibold text-ink">
        Width convention
      </span>
      <div
        role="group"
        aria-labelledby="width-mode-label"
        className="inline-flex w-full overflow-hidden rounded-lg border border-border-strong bg-card"
      >
        {MODES.map((option, index) => {
          const active = option === mode;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => onChangeMode(option)}
              className={`min-h-[44px] flex-1 px-2 text-xs font-semibold transition-colors ${
                index > 0 ? 'border-l border-border-strong' : ''
              } ${active ? 'bg-teal text-white' : 'bg-card text-ink hover:bg-bg'}`}
            >
              {WIDTH_MODE_LABELS[option]}
            </button>
          );
        })}
      </div>
      <p className="text-xs leading-snug text-muted">{WIDTH_MODE_HELP[mode]}</p>
      <p className="tabular text-xs font-semibold text-ink">
        Hood C-C {formatFixed(widths.hoodCcMm)} · Drop C-C {formatFixed(widths.dropsCcMm)} ·
        Drop O-O {formatFixed(widths.dropsOoMm)} mm
      </p>
      {unrealistic && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)] px-2.5 py-2 text-xs text-[var(--warning-ink)]"
        >
          <AlertTriangle size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>Check drop/flare/width — derived hood width looks unrealistic.</span>
        </div>
      )}
    </div>
  );
}
