import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export function CollapsibleSection({
  title,
  subtitle,
  defaultOpen = false,
  children,
}: {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-border bg-card">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 text-left"
      >
        <span>
          <span className="block text-xs font-semibold text-ink">{title}</span>
          {subtitle && <span className="block text-[11px] text-muted">{subtitle}</span>}
        </span>
        {open ? (
          <ChevronUp size={16} aria-hidden="true" className="shrink-0 text-muted" />
        ) : (
          <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-muted" />
        )}
      </button>
      {open && <div className="space-y-3 border-t border-border px-3 py-3">{children}</div>}
    </div>
  );
}

export function AdvancedPanel({
  children,
  defaultOpen = false,
}: {
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <CollapsibleSection
      title="Advanced"
      subtitle="Dust cap, clamp stack, third setup"
      defaultOpen={defaultOpen}
    >
      {children}
    </CollapsibleSection>
  );
}
