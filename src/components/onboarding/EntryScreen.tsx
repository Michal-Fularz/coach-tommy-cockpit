import { useMemo, useRef } from 'react';
import { ArrowRight, Bookmark, Compass, SlidersHorizontal, Sparkles, Upload } from 'lucide-react';
import type { ComparisonState, SavedComparison } from '../../core/types';
import { READY_MADE_EXAMPLES } from '../../data/defaultScenario';
import { formatComparisonMeta, sortSavedComparisons } from '../controls/GarageModal';

export interface EntryScreenProps {
  savedComparisons: SavedComparison[];
  onLoadSaved: (comparison: SavedComparison) => void;
  onOpenGarage: () => void;
  onStartWizard: () => void;
  onOpenExample: (state: ComparisonState) => void;
  onOpenExpertMode: () => void;
  onImportFile: (file: File) => void;
}

export function EntryScreen({
  savedComparisons,
  onLoadSaved,
  onOpenGarage,
  onStartWizard,
  onOpenExample,
  onOpenExpertMode,
  onImportFile,
}: EntryScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sortedSaved = useMemo(
    () => sortSavedComparisons(savedComparisons),
    [savedComparisons],
  );

  return (
    <main className="mx-auto max-w-3xl py-4 sm:py-8">
      <section
        aria-label="Start cockpit comparison"
        className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8"
      >
        <div className="space-y-2">
          <p className="eyebrow text-muted">Step-by-step handlebar &amp; stem compare</p>
          <h2 className="text-xl font-semibold tracking-tight text-teal-dark sm:text-2xl">
            Compare two bike cockpits before you unbolt a single stem.
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted">
            Pick your current stem and handlebar, choose what you want to test, and see exact
            millimetre reach, stack, and width shifts across Side, Top, and Front blueprints.
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onStartWizard}
            className="group flex min-h-[140px] flex-col justify-between rounded-2xl border-2 border-teal bg-[var(--setup-a-soft)]/60 p-4 text-left transition-colors hover:bg-[var(--setup-a-soft)]"
          >
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal text-white">
                <Compass size={18} aria-hidden="true" />
              </div>
              <div>
                <div className="text-base font-semibold text-teal-dark">
                  Build step by step
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Guided 4-step setup: pick Stem A, Handlebar A, what you are changing for B, and
                  your bike&apos;s head tube angle.
                </p>
              </div>
            </div>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-dark">
              Start guided wizard
              <ArrowRight
                size={14}
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-0.5"
              />
            </div>
          </button>

          <div className="flex min-h-[140px] flex-col justify-between rounded-2xl border border-border-strong bg-card p-4">
            <div className="flex items-center gap-2.5">
              <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--setup-b-soft)] text-accent-hover">
                <Sparkles size={18} aria-hidden="true" />
              </div>
              <div>
                <div className="text-base font-semibold text-ink">
                  Open ready-made example
                </div>
                <p className="text-xs text-muted">Load a real-world cockpit swap in one tap.</p>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {READY_MADE_EXAMPLES.map((example) => (
                <button
                  key={example.id}
                  type="button"
                  aria-label={`Open ready-made example: ${example.title}`}
                  onClick={() => onOpenExample(example.createState())}
                  className="group flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-border bg-bg/50 px-3 py-2 text-left transition-colors hover:border-accent hover:bg-bg"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-ink group-hover:text-accent-hover">
                      {example.title}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-muted">
                      {example.subtitle}
                    </p>
                  </div>
                  <ArrowRight
                    size={14}
                    aria-hidden="true"
                    className="shrink-0 text-accent-hover transition-transform group-hover:translate-x-0.5"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {sortedSaved.length > 0 && (
          <div
            aria-label="My Garage"
            className="mt-4 rounded-2xl border border-border-strong bg-card p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--setup-a-soft)] text-teal-dark">
                  <Bookmark size={18} aria-hidden="true" />
                </div>
                <div>
                  <div className="text-base font-semibold text-ink">My Garage</div>
                  <p className="text-xs text-muted">
                    {sortedSaved.length} saved comparison{sortedSaved.length === 1 ? '' : 's'} on
                    this device
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenGarage}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border-strong bg-card px-3 text-xs font-semibold text-ink transition-colors hover:bg-bg"
              >
                Manage
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {sortedSaved.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Load saved comparison: ${item.name}`}
                  onClick={() => onLoadSaved(item)}
                  className="group flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-border bg-bg/50 px-3 py-2 text-left transition-colors hover:border-teal hover:bg-bg"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-ink group-hover:text-teal-dark">
                      {item.name}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] leading-snug text-muted tabular">
                      {formatComparisonMeta(item.state)} · saved {item.savedAt.slice(0, 10)}
                    </p>
                  </div>
                  <ArrowRight
                    size={14}
                    aria-hidden="true"
                    className="shrink-0 text-teal-dark transition-transform group-hover:translate-x-0.5"
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <p className="text-xs text-muted">
            Already know your exact numbers or have an export file?
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenExpertMode}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 text-xs font-semibold text-ink hover:bg-bg"
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              Open Expert mode
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 text-xs font-semibold text-ink hover:bg-bg"
            >
              <Upload size={14} aria-hidden="true" />
              Import JSON
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) onImportFile(file);
          }}
        />
      </section>
    </main>
  );
}
