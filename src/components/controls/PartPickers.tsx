import { useMemo, useState } from 'react';
import { Check, ExternalLink, Search, SlidersHorizontal } from 'lucide-react';
import { formatNumber, formatSweep, formatSweepChip } from '../../core/format';
import { RANGES } from '../../core/types';
import type {
  BarGeometry,
  BarNumericField,
  CatalogPreset,
  HandlebarSpec,
  StemField,
  StemFitGeometry,
  StemSpec,
  UserPreset,
  WidthMode,
  Widths,
} from '../../core/types';
import { WIDTH_MODE_LABELS } from '../../data/defaultScenario';
import { formatHoodOffsetLabel } from '../../data/leverPresets';
import { CATALOG_PRESETS } from '../../data/presets';
import {
  STANDARD_SPACER_CHIPS,
  STANDARD_STEM_ANGLES,
  STANDARD_STEM_CLAMP_STACK_MM,
  STANDARD_STEM_LENGTHS,
} from '../../data/standardStems';
import { CollapsibleSection } from './AdvancedPanel';
import { LeverOffsetControl } from './LeverOffsetControl';
import { NumericStepper } from './NumericStepper';
import { TopSweepControl } from './TopSweepControl';
import { WidthModeControl } from './WidthModeControl';

type CatalogHandlebarPreset = Extract<CatalogPreset, { kind: 'handlebar' }>;
type CatalogStemPreset = Extract<CatalogPreset, { kind: 'stem' }>;
type CatalogCockpitPreset = Extract<CatalogPreset, { kind: 'cockpit' }>;
type UserHandlebarPreset = Extract<UserPreset, { kind: 'handlebar' }>;
type UserStemPreset = Extract<UserPreset, { kind: 'stem' }>;

const CATALOG_BARS = CATALOG_PRESETS.filter(
  (preset): preset is CatalogHandlebarPreset => preset.kind === 'handlebar',
);
const CATALOG_STEMS = CATALOG_PRESETS.filter(
  (preset): preset is CatalogStemPreset => preset.kind === 'stem',
);
const CATALOG_COCKPITS = CATALOG_PRESETS.filter(
  (preset): preset is CatalogCockpitPreset => preset.kind === 'cockpit',
);

const pillBase =
  'inline-flex min-h-[44px] min-w-[48px] items-center justify-center rounded-lg border px-3 text-xs font-semibold tabular transition-colors';
const pillActive = 'border-teal bg-[var(--setup-a-soft)] text-teal-dark';
const pillInactive = 'border-border-strong bg-card text-ink hover:bg-bg';

function barSpecMatches(current: HandlebarSpec, spec: BarGeometry, name?: string): boolean {
  if (name && current.name !== name) return false;
  return (
    current.widthMm === spec.widthMm &&
    current.widthMode === spec.widthMode &&
    current.reachMm === spec.reachMm &&
    current.dropMm === spec.dropMm &&
    current.riseMm === spec.riseMm &&
    current.flareDeg === spec.flareDeg &&
    current.backsweepDeg === spec.backsweepDeg
  );
}

function stemSpecMatches(
  current: StemSpec,
  spec: StemFitGeometry,
  integratedPresetId?: string,
): boolean {
  if (integratedPresetId) return false;
  return (
    current.lengthMm === spec.lengthMm &&
    current.angleDeg === spec.angleDeg &&
    current.clampStackMm === spec.clampStackMm
  );
}

export interface StemSelectorProps {
  stem: StemSpec;
  integratedPresetId?: string;
  userPresets: UserPreset[];
  onSetStemField: (field: StemField, value: number) => void;
  onApplyCatalogStem: (preset: CatalogStemPreset) => void;
  onApplyUserStem: (preset: UserStemPreset) => void;
}

export function StemSelector({
  stem,
  integratedPresetId,
  userPresets,
  onSetStemField,
  onApplyCatalogStem,
  onApplyUserStem,
}: StemSelectorProps) {
  const userStems = useMemo(
    () =>
      userPresets.filter((preset): preset is UserStemPreset => preset.kind === 'stem'),
    [userPresets],
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-bg/70 px-3 py-2 text-xs text-muted">
        Selected stem:{' '}
        <span className="font-semibold text-ink tabular">
          {formatNumber(stem.lengthMm)} mm · {formatNumber(stem.angleDeg)}° ·{' '}
          {formatNumber(stem.spacersMm)} mm spacers
        </span>
        {stem.clampStackMm !== STANDARD_STEM_CLAMP_STACK_MM && (
          <span className="tabular"> · {formatNumber(stem.clampStackMm)} mm clamp</span>
        )}
      </div>

      <div className="space-y-2">
        <div className="eyebrow text-muted">Stem length (mm)</div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Standard stem length">
          {STANDARD_STEM_LENGTHS.map((length) => {
            const active = stem.lengthMm === length;
            return (
              <button
                key={length}
                type="button"
                aria-pressed={active}
                onClick={() => onSetStemField('lengthMm', length)}
                className={`${pillBase} ${active ? pillActive : pillInactive}`}
              >
                {length}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <div className="eyebrow text-muted">Stem angle</div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Standard stem angle">
          {STANDARD_STEM_ANGLES.map((angle) => {
            const active = stem.angleDeg === angle;
            return (
              <button
                key={angle}
                type="button"
                aria-pressed={active}
                onClick={() => onSetStemField('angleDeg', angle)}
                className={`${pillBase} ${active ? pillActive : pillInactive}`}
              >
                {angle > 0 ? `+${angle}°` : `${formatNumber(angle)}°`}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] leading-snug text-muted">
          Negative angles point down from perpendicular to the steerer (−6° is standard stock; −17°
          sits nearly flat).
        </p>
      </div>

      <div className="space-y-2">
        <div className="eyebrow text-muted">Spacers under stem (mm)</div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Spacer stack quick chips">
          {STANDARD_SPACER_CHIPS.map((spacers) => {
            const active = stem.spacersMm === spacers;
            return (
              <button
                key={spacers}
                type="button"
                aria-pressed={active}
                onClick={() => onSetStemField('spacersMm', spacers)}
                className={`${pillBase} ${active ? pillActive : pillInactive}`}
              >
                {spacers} mm
              </button>
            );
          })}
        </div>
      </div>

      <CollapsibleSection
        title="Branded & saved stems"
        subtitle={`${CATALOG_STEMS.length} catalog${userStems.length > 0 ? ` · ${userStems.length} saved` : ''}`}
      >
        <div className="space-y-2">
          {CATALOG_STEMS.map((preset) => {
            const active = stemSpecMatches(stem, preset.spec, integratedPresetId);
            return (
              <div
                key={preset.meta.id}
                className={`flex flex-col gap-2 rounded-xl border p-2.5 sm:flex-row sm:items-center sm:justify-between ${
                  active ? 'border-teal bg-[var(--setup-a-soft)]/60' : 'border-border bg-card'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-semibold text-ink">{preset.meta.name}</div>
                  <div className="text-[11px] text-muted tabular">
                    {formatNumber(preset.spec.lengthMm)} mm · {formatNumber(preset.spec.angleDeg)}° ·
                    clamp {formatNumber(preset.spec.clampStackMm)} mm
                    {' · '}
                    <a
                      href={preset.meta.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 underline decoration-border-strong underline-offset-2 hover:text-teal"
                    >
                      source <ExternalLink size={10} aria-hidden="true" />
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onApplyCatalogStem(preset)}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-lg bg-teal px-3 text-xs font-semibold text-white hover:bg-teal-dark"
                >
                  {active && <Check size={14} aria-hidden="true" />}
                  {active ? 'Selected' : 'Select'}
                </button>
              </div>
            );
          })}
          {userStems.map((preset) => {
            const active = stemSpecMatches(stem, preset.spec, integratedPresetId);
            return (
              <div
                key={preset.id}
                className={`flex flex-col gap-2 rounded-xl border p-2.5 sm:flex-row sm:items-center sm:justify-between ${
                  active ? 'border-teal bg-[var(--setup-a-soft)]/60' : 'border-border bg-card'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-semibold text-ink">{preset.name}</div>
                  <div className="text-[11px] text-muted tabular">
                    Saved stem · {formatNumber(preset.spec.lengthMm)} mm ·{' '}
                    {formatNumber(preset.spec.angleDeg)}° · clamp{' '}
                    {formatNumber(preset.spec.clampStackMm)} mm
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onApplyUserStem(preset)}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-lg bg-teal px-3 text-xs font-semibold text-white hover:bg-teal-dark"
                >
                  {active && <Check size={14} aria-hidden="true" />}
                  {active ? 'Selected' : 'Select'}
                </button>
              </div>
            );
          })}
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="Customize stem numbers"
        subtitle="Exact length, angle, spacers, clamp stack, dust cap"
      >
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-[11px] text-muted">
            <SlidersHorizontal size={13} aria-hidden="true" />
            Fine-tune any stem dimension beyond the standard sizes above.
          </div>
          <NumericStepper
            label="Stem length"
            unit="mm"
            value={stem.lengthMm}
            min={RANGES.stem.lengthMm.min}
            max={RANGES.stem.lengthMm.max}
            step={RANGES.stem.lengthMm.step}
            onChange={(value) => onSetStemField('lengthMm', value)}
          />
          <NumericStepper
            label="Stem angle"
            unit="°"
            value={stem.angleDeg}
            min={RANGES.stem.angleDeg.min}
            max={RANGES.stem.angleDeg.max}
            step={RANGES.stem.angleDeg.step}
            onChange={(value) => onSetStemField('angleDeg', value)}
          />
          <NumericStepper
            label="Spacers"
            unit="mm"
            value={stem.spacersMm}
            min={RANGES.stem.spacersMm.min}
            max={RANGES.stem.spacersMm.max}
            step={RANGES.stem.spacersMm.step}
            onChange={(value) => onSetStemField('spacersMm', value)}
          />
          <NumericStepper
            label="Stem clamp stack"
            unit="mm"
            value={stem.clampStackMm}
            min={RANGES.stem.clampStackMm.min}
            max={RANGES.stem.clampStackMm.max}
            step={RANGES.stem.clampStackMm.step}
            onChange={(value) => onSetStemField('clampStackMm', value)}
          />
          <NumericStepper
            label="Headset dust cap"
            unit="mm"
            value={stem.dustCapMm}
            min={RANGES.stem.dustCapMm.min}
            max={RANGES.stem.dustCapMm.max}
            step={RANGES.stem.dustCapMm.step}
            onChange={(value) => onSetStemField('dustCapMm', value)}
          />
        </div>
      </CollapsibleSection>
    </div>
  );
}

export interface HandlebarSelectorProps {
  bar: HandlebarSpec;
  widths: Widths;
  integratedPresetId?: string;
  hoodOffsetMm?: number;
  userPresets: UserPreset[];
  onApplyCatalogBar: (preset: CatalogHandlebarPreset) => void;
  onApplyCatalogCockpit?: (preset: CatalogCockpitPreset) => void;
  onApplyUserBar: (preset: UserHandlebarPreset) => void;
  onSetBarField: (field: BarNumericField, value: number) => void;
  onSetWidthMode: (mode: WidthMode) => void;
  onSetHoodOffset?: (value: number) => void;
}

export function HandlebarSelector({
  bar,
  widths,
  integratedPresetId,
  hoodOffsetMm = 0,
  userPresets,
  onApplyCatalogBar,
  onApplyCatalogCockpit,
  onApplyUserBar,
  onSetBarField,
  onSetWidthMode,
  onSetHoodOffset,
}: HandlebarSelectorProps) {
  const [query, setQuery] = useState('');
  const normalized = query.trim().toLowerCase();

  const matches = (...parts: Array<string | undefined>): boolean => {
    if (!normalized) return true;
    return parts.filter(Boolean).join(' ').toLowerCase().includes(normalized);
  };

  const bars = useMemo(
    () =>
      CATALOG_BARS.filter((preset) =>
        matches(
          preset.meta.name,
          preset.meta.modelYearOrSku,
          preset.meta.sourceNote,
          preset.spec.backsweepDeg !== 0 ? formatSweepChip(preset.spec.backsweepDeg) : undefined,
          preset.spec.backsweepDeg !== 0 ? formatSweep(preset.spec.backsweepDeg) : undefined,
        ),
      ),
    [normalized],
  );
  const userBars = useMemo(
    () =>
      userPresets.filter(
        (preset): preset is UserHandlebarPreset =>
          preset.kind === 'handlebar' &&
          matches(
            preset.name,
            'saved',
            preset.spec.backsweepDeg !== 0 ? formatSweepChip(preset.spec.backsweepDeg) : undefined,
            preset.spec.backsweepDeg !== 0 ? formatSweep(preset.spec.backsweepDeg) : undefined,
          ),
      ),
    [userPresets, normalized],
  );
  const cockpits = useMemo(
    () =>
      onApplyCatalogCockpit
        ? CATALOG_COCKPITS.filter((preset) =>
            matches(
              preset.meta.name,
              preset.meta.modelYearOrSku,
              preset.meta.sourceNote,
              'integrated cockpit',
              preset.bar.backsweepDeg !== 0 ? formatSweepChip(preset.bar.backsweepDeg) : undefined,
              preset.bar.backsweepDeg !== 0 ? formatSweep(preset.bar.backsweepDeg) : undefined,
            ),
          )
        : [],
    [onApplyCatalogCockpit, normalized],
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-bg/70 px-3 py-2 text-xs text-muted">
        Selected handlebar:{' '}
        <span className="font-semibold text-ink">{bar.name ?? 'Custom handlebar'}</span>
        <span className="tabular">
          {' · '}
          {formatNumber(bar.widthMm)} mm {WIDTH_MODE_LABELS[bar.widthMode]} ·{' '}
          {formatNumber(bar.reachMm)}/{formatNumber(bar.dropMm)} reach/drop ·{' '}
          {formatNumber(bar.flareDeg)}° flare
          {bar.backsweepDeg !== 0 ? ` · ${formatSweepChip(bar.backsweepDeg)}` : ''}
        </span>
      </div>

      <label className="flex min-h-[44px] items-center gap-2 rounded-lg border border-border-strong bg-card px-3 focus-within:border-teal focus-within:ring-1 focus-within:ring-teal">
        <Search size={16} aria-hidden="true" className="shrink-0 text-muted" />
        <span className="sr-only">Search handlebars</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search handlebars by brand or model…"
          className="w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-subtle"
        />
      </label>

      <div className="max-h-[320px] space-y-2 overflow-y-auto pr-0.5">
        {userBars.length > 0 && (
          <div className="space-y-1.5">
            <div className="eyebrow text-muted">My saved handlebars</div>
            {userBars.map((preset) => {
              const active = !integratedPresetId && barSpecMatches(bar, preset.spec, preset.name);
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onApplyUserBar(preset)}
                  className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition-colors ${
                    active
                      ? 'border-teal bg-[var(--setup-a-soft)]'
                      : 'border-border bg-card hover:bg-bg'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-ink">{preset.name}</div>
                    <div className="text-[11px] text-muted tabular">
                      {formatNumber(preset.spec.widthMm)} {WIDTH_MODE_LABELS[preset.spec.widthMode]}{' '}
                      · {formatNumber(preset.spec.reachMm)}/{formatNumber(preset.spec.dropMm)} ·{' '}
                      {formatNumber(preset.spec.flareDeg)}° flare
                      {preset.spec.backsweepDeg !== 0
                        ? ` · ${formatSweepChip(preset.spec.backsweepDeg)}`
                        : ''}
                    </div>
                  </div>
                  {active && <Check size={16} className="shrink-0 text-teal" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}

        <div className="space-y-1.5">
          <div className="eyebrow text-muted">Catalog handlebars ({bars.length})</div>
          {bars.map((preset) => {
            const active = !integratedPresetId && barSpecMatches(bar, preset.spec, preset.meta.name);
            return (
              <div
                key={preset.meta.id}
                className={`flex flex-col gap-2 rounded-xl border p-2.5 sm:flex-row sm:items-center sm:justify-between ${
                  active ? 'border-teal bg-[var(--setup-a-soft)]' : 'border-border bg-card'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-semibold text-ink">{preset.meta.name}</div>
                  <div className="text-[11px] text-muted tabular">
                    {formatNumber(preset.spec.widthMm)} {WIDTH_MODE_LABELS[preset.spec.widthMode]} ·
                    Reach {formatNumber(preset.spec.reachMm)} · Drop{' '}
                    {formatNumber(preset.spec.dropMm)} · Flare {formatNumber(preset.spec.flareDeg)}°
                    {preset.spec.riseMm !== 0 ? ` · Rise ${formatNumber(preset.spec.riseMm)}` : ''}
                    {preset.spec.backsweepDeg !== 0
                      ? ` · ${formatSweepChip(preset.spec.backsweepDeg)}`
                      : ''}
                    {' · '}
                    <a
                      href={preset.meta.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 underline decoration-border-strong underline-offset-2 hover:text-teal"
                    >
                      source <ExternalLink size={10} aria-hidden="true" />
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onApplyCatalogBar(preset)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-lg px-3 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-teal-dark text-white'
                      : 'border border-border-strong bg-card text-ink hover:bg-bg'
                  }`}
                >
                  {active && <Check size={14} aria-hidden="true" />}
                  {active ? 'Selected' : 'Select'}
                </button>
              </div>
            );
          })}
        </div>

        {cockpits.length > 0 && onApplyCatalogCockpit && (
          <div className="space-y-1.5 pt-1">
            <div className="eyebrow text-muted">
              Integrated bar + stem cockpits ({cockpits.length})
            </div>
            {cockpits.map((preset) => {
              const active = integratedPresetId === preset.meta.id;
              return (
                <div
                  key={preset.meta.id}
                  className={`flex flex-col gap-2 rounded-xl border p-2.5 sm:flex-row sm:items-center sm:justify-between ${
                    active ? 'border-teal bg-[var(--setup-a-soft)]' : 'border-border bg-card'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-ink">{preset.meta.name}</span>
                      <span className="rounded-full border border-teal px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-teal-dark">
                        Integ
                      </span>
                    </div>
                    <div className="text-[11px] text-muted tabular">
                      Sets stem ({formatNumber(preset.stem.lengthMm)} mm /{' '}
                      {formatNumber(preset.stem.angleDeg)}°) + bar (
                      {formatNumber(preset.bar.widthMm)} {WIDTH_MODE_LABELS[preset.bar.widthMode]},{' '}
                      {formatNumber(preset.bar.reachMm)}/{formatNumber(preset.bar.dropMm)}
                      {preset.bar.backsweepDeg !== 0
                        ? `, ${formatSweepChip(preset.bar.backsweepDeg)}`
                        : ''}
                      )
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => onApplyCatalogCockpit(preset)}
                    className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-lg px-3 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-teal-dark text-white'
                        : 'border border-border-strong bg-card text-ink hover:bg-bg'
                    }`}
                  >
                    {active && <Check size={14} aria-hidden="true" />}
                    {active ? 'Selected' : 'Select'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {bars.length === 0 && userBars.length === 0 && cockpits.length === 0 && (
          <p className="rounded-xl border border-border bg-bg px-3 py-5 text-center text-xs text-muted">
            No handlebars match “{query.trim()}”. Open Custom handlebar numbers below to enter any
            bar.
          </p>
        )}
      </div>

      <CollapsibleSection
        title="Customize handlebar numbers"
        subtitle="Enter custom width, reach, drop, flare, rise, top sweep"
      >
        <div className="space-y-3">
          <NumericStepper
            label={`Width · ${WIDTH_MODE_LABELS[bar.widthMode]}`}
            unit="mm"
            value={bar.widthMm}
            min={RANGES.bar.widthMm.min}
            max={RANGES.bar.widthMm.max}
            step={RANGES.bar.widthMm.step}
            onChange={(value) => onSetBarField('widthMm', value)}
          />
          <WidthModeControl mode={bar.widthMode} widths={widths} onChangeMode={onSetWidthMode} />
          <NumericStepper
            label="Bar reach"
            unit="mm"
            value={bar.reachMm}
            min={RANGES.bar.reachMm.min}
            max={RANGES.bar.reachMm.max}
            step={RANGES.bar.reachMm.step}
            onChange={(value) => onSetBarField('reachMm', value)}
          />
          <NumericStepper
            label="Bar drop"
            unit="mm"
            value={bar.dropMm}
            min={RANGES.bar.dropMm.min}
            max={RANGES.bar.dropMm.max}
            step={RANGES.bar.dropMm.step}
            onChange={(value) => onSetBarField('dropMm', value)}
          />
          <NumericStepper
            label="Flare"
            unit="°"
            value={bar.flareDeg}
            min={RANGES.bar.flareDeg.min}
            max={RANGES.bar.flareDeg.max}
            step={RANGES.bar.flareDeg.step}
            onChange={(value) => onSetBarField('flareDeg', value)}
          />
          <NumericStepper
            label="Rise"
            unit="mm"
            value={bar.riseMm}
            min={RANGES.bar.riseMm.min}
            max={RANGES.bar.riseMm.max}
            step={RANGES.bar.riseMm.step}
            onChange={(value) => onSetBarField('riseMm', value)}
          />
          <TopSweepControl
            value={bar.backsweepDeg}
            onChange={(value) => onSetBarField('backsweepDeg', value)}
          />
        </div>
      </CollapsibleSection>

      {onSetHoodOffset && (
        <CollapsibleSection
          title="Lever / hood reach (estimate)"
          subtitle={formatHoodOffsetLabel(hoodOffsetMm)}
          defaultOpen={hoodOffsetMm > 0}
        >
          <LeverOffsetControl value={hoodOffsetMm} onChange={onSetHoodOffset} />
        </CollapsibleSection>
      )}
    </div>
  );
}
