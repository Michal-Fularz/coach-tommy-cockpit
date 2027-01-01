import { useEffect, useState, type ReactNode } from 'react';
import { ExternalLink, Search, Trash2 } from 'lucide-react';
import { formatNumber, formatSweep, formatSweepChip } from '../../core/format';
import type {
  BarGeometry,
  CatalogPreset,
  StemFitGeometry,
  UserPreset,
} from '../../core/types';
import { WIDTH_MODE_LABELS } from '../../data/defaultScenario';
import { CATALOG_PRESETS } from '../../data/presets';
import { Modal } from '../layout/Modal';

function barChips(bar: BarGeometry): string[] {
  const chips = [
    `${formatNumber(bar.widthMm)} ${WIDTH_MODE_LABELS[bar.widthMode]}`,
    `Reach ${formatNumber(bar.reachMm)}`,
    `Drop ${formatNumber(bar.dropMm)}`,
    `Flare ${formatNumber(bar.flareDeg)}°`,
  ];
  if (bar.riseMm !== 0) chips.push(`Rise ${formatNumber(bar.riseMm)} mm`);
  if (bar.backsweepDeg !== 0) chips.push(formatSweepChip(bar.backsweepDeg));
  return chips;
}

function stemChips(stem: StemFitGeometry): string[] {
  return [
    `Length ${formatNumber(stem.lengthMm)} mm`,
    `Angle ${formatNumber(stem.angleDeg)}°`,
    `Stack ${formatNumber(stem.clampStackMm)} mm`,
  ];
}

function Chip({ children }: { children: string }) {
  return (
    <span className="rounded-md border border-border bg-bg px-1.5 py-0.5 text-[11px] tabular text-muted">
      {children}
    </span>
  );
}

function PresetCard({
  name,
  integrated,
  chips,
  metaLine,
  note,
  sourceUrl,
  onApply,
  children,
}: {
  name: string;
  integrated?: boolean;
  chips: string[];
  metaLine: string;
  note?: string;
  sourceUrl?: string;
  onApply: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-semibold text-ink">{name}</span>
          {integrated && (
            <span className="rounded-full border border-teal px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-teal-dark">
              Integ
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1">
          {chips.map((chip) => (
            <Chip key={chip}>{chip}</Chip>
          ))}
        </div>
        <div className="text-[11px] leading-snug text-muted">
          {metaLine}
          {sourceUrl && (
            <>
              {' · '}
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 underline decoration-border-strong underline-offset-2 hover:text-teal"
                onClick={(event) => event.stopPropagation()}
              >
                source
                <ExternalLink size={11} aria-hidden="true" />
              </a>
            </>
          )}
        </div>
        {note && (
          <p className="line-clamp-2 text-[11px] leading-snug text-muted" title={note}>
            {note}
          </p>
        )}
      </div>
      <div className="flex shrink-0 gap-1.5 self-start">
        <button
          type="button"
          onClick={onApply}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal px-3.5 text-xs font-semibold text-white transition-colors hover:bg-teal-dark"
        >
          Apply
        </button>
        {children}
      </div>
    </div>
  );
}

function SectionHeading({ title, count }: { title: string; count: number }) {
  return (
    <div className="mb-1.5 flex items-baseline gap-2">
      <h3 className="eyebrow text-muted">{title}</h3>
      <span className="text-[11px] text-muted">{count}</span>
    </div>
  );
}

export interface PresetPickerProps {
  open: boolean;
  onClose: () => void;
  userPresets: UserPreset[];
  onApplyCatalog: (preset: CatalogPreset) => void;
  onApplyUserPreset: (preset: UserPreset) => void;
  onDeleteUserPreset: (id: string) => void;
}

export function PresetPicker({
  open,
  onClose,
  userPresets,
  onApplyCatalog,
  onApplyUserPreset,
  onDeleteUserPreset,
}: PresetPickerProps) {
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setConfirmDeleteId(null);
    }
  }, [open]);

  const normalizedQuery = query.trim().toLowerCase();
  const matches = (...parts: Array<string | undefined>): boolean => {
    if (!normalizedQuery) return true;
    return parts.filter(Boolean).join(' ').toLowerCase().includes(normalizedQuery);
  };

  const bars = CATALOG_PRESETS.filter(
    (preset) =>
      preset.kind === 'handlebar' &&
      matches(
        preset.meta.name,
        preset.meta.modelYearOrSku,
        preset.meta.sourceNote,
        'handlebar',
        preset.spec.backsweepDeg !== 0 ? formatSweepChip(preset.spec.backsweepDeg) : undefined,
        preset.spec.backsweepDeg !== 0 ? formatSweep(preset.spec.backsweepDeg) : undefined,
      ),
  );
  const stems = CATALOG_PRESETS.filter(
    (preset) =>
      preset.kind === 'stem' &&
      matches(preset.meta.name, preset.meta.modelYearOrSku, preset.meta.sourceNote, 'stem'),
  );
  const cockpits = CATALOG_PRESETS.filter(
    (preset) =>
      preset.kind === 'cockpit' &&
      matches(
        preset.meta.name,
        preset.meta.modelYearOrSku,
        preset.meta.sourceNote,
        'integrated cockpit',
        preset.bar.backsweepDeg !== 0 ? formatSweepChip(preset.bar.backsweepDeg) : undefined,
        preset.bar.backsweepDeg !== 0 ? formatSweep(preset.bar.backsweepDeg) : undefined,
      ),
  );
  const myPresets = userPresets.filter((preset) =>
    matches(
      preset.name,
      preset.kind,
      'my presets',
      preset.kind === 'handlebar' && preset.spec.backsweepDeg !== 0
        ? formatSweepChip(preset.spec.backsweepDeg)
        : undefined,
      preset.kind === 'handlebar' && preset.spec.backsweepDeg !== 0
        ? formatSweep(preset.spec.backsweepDeg)
        : undefined,
    ),
  );

  const totalResults = bars.length + stems.length + cockpits.length + myPresets.length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Load preset"
      eyebrow="Catalog & my presets"
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <p className="max-w-md text-[11px] leading-snug text-muted">
            Catalog numbers are nominal starting points — measure your own parts before ordering
            or torquing.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border-strong bg-card px-3.5 text-xs font-semibold text-ink hover:bg-bg"
          >
            Close
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <label className="flex min-h-[44px] items-center gap-2 rounded-lg border border-border-strong bg-card px-3 focus-within:border-teal focus-within:ring-1 focus-within:ring-teal">
          <Search size={16} aria-hidden="true" className="shrink-0 text-muted" />
          <span className="sr-only">Search presets</span>
          <input
            data-autofocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search handlebars, stems, cockpits…"
            className="w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-subtle"
          />
        </label>

        {totalResults === 0 && (
          <p className="rounded-xl border border-border bg-bg px-3 py-6 text-center text-sm text-muted">
            No presets match “{query.trim()}”.
          </p>
        )}

        {bars.length > 0 && (
          <section aria-label="Handlebars">
            <SectionHeading title="Handlebars" count={bars.length} />
            <div className="space-y-2">
              {bars.map((preset) => {
                if (preset.kind !== 'handlebar') return null;
                return (
                  <PresetCard
                    key={preset.meta.id}
                    name={preset.meta.name}
                    chips={barChips(preset.spec)}
                    metaLine={`${preset.meta.modelYearOrSku} · verified ${preset.meta.lastVerified}`}
                    note={preset.meta.sourceNote}
                    sourceUrl={preset.meta.sourceUrl}
                    onApply={() => {
                      onApplyCatalog(preset);
                      onClose();
                    }}
                  />
                );
              })}
            </div>
          </section>
        )}

        {stems.length > 0 && (
          <section aria-label="Stems">
            <SectionHeading title="Stems" count={stems.length} />
            <div className="space-y-2">
              {stems.map((preset) => {
                if (preset.kind !== 'stem') return null;
                return (
                  <PresetCard
                    key={preset.meta.id}
                    name={preset.meta.name}
                    chips={stemChips(preset.spec)}
                    metaLine={`${preset.meta.modelYearOrSku} · verified ${preset.meta.lastVerified}`}
                    note={preset.meta.sourceNote}
                    sourceUrl={preset.meta.sourceUrl}
                    onApply={() => {
                      onApplyCatalog(preset);
                      onClose();
                    }}
                  />
                );
              })}
            </div>
          </section>
        )}

        {cockpits.length > 0 && (
          <section aria-label="Integrated cockpits">
            <SectionHeading title="Integrated cockpits" count={cockpits.length} />
            <div className="space-y-2">
              {cockpits.map((preset) => {
                if (preset.kind !== 'cockpit') return null;
                return (
                  <PresetCard
                    key={preset.meta.id}
                    name={preset.meta.name}
                    integrated
                    chips={[...stemChips(preset.stem), ...barChips(preset.bar)]}
                    metaLine={`${preset.meta.modelYearOrSku} · verified ${preset.meta.lastVerified}`}
                    note={preset.meta.sourceNote}
                    sourceUrl={preset.meta.sourceUrl}
                    onApply={() => {
                      onApplyCatalog(preset);
                      onClose();
                    }}
                  />
                );
              })}
            </div>
          </section>
        )}

        {myPresets.length > 0 && (
          <section aria-label="My presets">
            <SectionHeading title="My presets" count={myPresets.length} />
            <div className="space-y-2">
              {myPresets.map((preset) => (
                <PresetCard
                  key={preset.id}
                  name={preset.name}
                  chips={
                    preset.kind === 'handlebar'
                      ? barChips(preset.spec)
                      : stemChips(preset.spec)
                  }
                  metaLine={`${preset.kind === 'handlebar' ? 'Handlebar' : 'Stem'} · saved ${preset.savedAt.slice(0, 10)}`}
                  onApply={() => {
                    onApplyUserPreset(preset);
                    onClose();
                  }}
                >
                  {confirmDeleteId === preset.id ? (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteUserPreset(preset.id);
                          setConfirmDeleteId(null);
                        }}
                        className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--accent)] bg-[var(--accent)] px-2.5 text-xs font-semibold text-white hover:bg-accent-hover"
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex min-h-[44px] items-center rounded-lg border border-border-strong bg-card px-2.5 text-xs font-semibold text-ink hover:bg-bg"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Delete ${preset.name}`}
                      onClick={() => setConfirmDeleteId(preset.id)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border-strong bg-card text-muted hover:bg-bg hover:text-ink"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  )}
                </PresetCard>
              ))}
            </div>
          </section>
        )}
      </div>
    </Modal>
  );
}
