import type { DerivedComparison } from '../../state/comparison';

export function DeltaSummaryBar({ comparison }: { comparison?: DerivedComparison }) {
  if (!comparison) return null;
  return (
    <div className="flex items-start gap-2 rounded-xl border border-border bg-card px-3 py-2.5">
      <span className="mt-0.5 shrink-0 rounded-full border border-border-strong bg-bg px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
        {comparison.label}
      </span>
      <p className="text-sm leading-snug text-ink">{comparison.summary}</p>
    </div>
  );
}
