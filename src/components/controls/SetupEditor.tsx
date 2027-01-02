import { PackageSearch, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { formatNumber } from '../../core/format';
import { RANGES } from '../../core/types';
import type {
  BarNumericField,
  BikeFrames,
  CockpitSetup,
  StemField,
  WidthMode,
  Widths,
} from '../../core/types';
import { WIDTH_MODE_LABELS } from '../../data/defaultScenario';
import { formatHoodOffsetLabel } from '../../data/leverPresets';
import { AdvancedPanel, CollapsibleSection } from './AdvancedPanel';
import { LeverOffsetControl } from './LeverOffsetControl';
import { NumericStepper } from './NumericStepper';
import { TopSweepControl } from './TopSweepControl';
import { WidthModeControl } from './WidthModeControl';

const STEM_COMBOS: Array<{ lengthMm: number; angleDeg: number }> = [
  { lengthMm: 90, angleDeg: -6 },
  { lengthMm: 100, angleDeg: -17 },
  { lengthMm: 110, angleDeg: -17 },
];

const secondaryButton =
  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 text-xs font-semibold text-ink transition-colors hover:bg-bg';

export interface SetupEditorProps {
  setup: CockpitSetup;
  widths: Widths;
  htaDeg: number;
  frames?: BikeFrames;
  isIntegrated: boolean;
  setupCount: number;
  onSetHta: (value: number) => void;
  onSetBike2Hta?: (value: number) => void;
  onSetStemField: (field: StemField, value: number) => void;
  onSetBarField: (field: BarNumericField, value: number) => void;
  onSetWidthMode: (mode: WidthMode) => void;
  onSetHoodOffset: (value: number) => void;
  onApplyStemCombo: (lengthMm: number, angleDeg: number) => void;
  onOpenPresetPicker: () => void;
  onSaveBarPreset: () => void;
  onSaveStemPreset: () => void;
  onAddThird: () => void;
  onRemoveThird: () => void;
}

export function SetupEditor({
  setup,
  widths,
  htaDeg,
  frames,
  isIntegrated,
  setupCount,
  onSetHta,
  onSetBike2Hta,
  onSetStemField,
  onSetBarField,
  onSetWidthMode,
  onSetHoodOffset,
  onApplyStemCombo,
  onOpenPresetPicker,
  onSaveBarPreset,
  onSaveStemPreset,
  onAddThird,
  onRemoveThird,
}: SetupEditorProps) {
  const { stem, bar } = setup;
  const isBike2Setup = setup.id === 'C' && Boolean(frames);
  const effectiveHta = isBike2Setup && frames ? frames.bike2.htaDeg : htaDeg;
  const handleHtaChange = isBike2Setup && onSetBike2Hta ? onSetBike2Hta : onSetHta;

  return (
    <section
      id={`setup-panel-${setup.id}`}
      role="tabpanel"
      aria-label={`${setup.id} ${setup.label} setup editor`}
      className="space-y-4"
    >
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={onOpenPresetPicker}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-teal bg-[var(--setup-a-soft)] px-3 text-xs font-semibold text-teal-dark transition-colors hover:bg-[#dbe8ea]"
          >
            <PackageSearch size={16} aria-hidden="true" />
            Load preset
          </button>
          <button type="button" onClick={onSaveBarPreset} className={secondaryButton}>
            <Save size={15} aria-hidden="true" />
            Save bar
          </button>
          <button type="button" onClick={onSaveStemPreset} className={secondaryButton}>
            <Save size={15} aria-hidden="true" />
            Save stem
          </button>
        </div>
        {isIntegrated && (
          <div className="flex items-start gap-2 rounded-lg border border-teal bg-[var(--setup-a-soft)] px-2.5 py-2 text-xs text-teal-dark">
            <ShieldCheck size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span>
              <strong>Integrated cockpit preset</strong>
              {bar.name ? ` · ${bar.name}` : ''}. Editing stem or bar detaches to a custom
              setup.
            </span>
          </div>
        )}
      </div>

      <div className="space-y-2 border-t border-border pt-3">
        <div className="eyebrow text-muted">
          {frames ? (isBike2Setup ? 'Frame · Bike 2' : 'Frame · Bike 1 (A & B)') : 'Frame · shared'}
        </div>
        <NumericStepper
          label="Head tube angle"
          unit="°"
          value={effectiveHta}
          min={RANGES.htaDeg.min}
          max={RANGES.htaDeg.max}
          step={RANGES.htaDeg.step}
          quickChips={[
            { value: 73, label: '73° Road' },
            { value: 72, label: '72° All-Road' },
            { value: 70.5, label: '70.5° Gravel' },
          ]}
          onChange={handleHtaChange}
        />
      </div>

      <div className="space-y-3 border-t border-border pt-3">
        <div className="eyebrow text-muted">Stem</div>
        <div className="flex flex-wrap gap-1.5">
          {STEM_COMBOS.map((combo) => {
            const active =
              stem.lengthMm === combo.lengthMm && stem.angleDeg === combo.angleDeg;
            return (
              <button
                key={`${combo.lengthMm}-${combo.angleDeg}`}
                type="button"
                aria-pressed={active}
                onClick={() => onApplyStemCombo(combo.lengthMm, combo.angleDeg)}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border px-3 text-xs font-semibold tabular transition-colors ${
                  active
                    ? 'border-teal bg-[var(--setup-a-soft)] text-teal-dark'
                    : 'border-border-strong bg-card text-ink hover:bg-bg'
                }`}
              >
                {combo.lengthMm} / {formatNumber(combo.angleDeg)}°
              </button>
            );
          })}
        </div>
        <NumericStepper
          label="Stem length"
          unit="mm"
          value={stem.lengthMm}
          min={RANGES.stem.lengthMm.min}
          max={RANGES.stem.lengthMm.max}
          step={RANGES.stem.lengthMm.step}
          quickValues={[70, 80, 90, 100, 110, 120, 130]}
          quickLabel={(value) => `${value}`}
          onChange={(value) => onSetStemField('lengthMm', value)}
        />
        <NumericStepper
          label="Stem angle"
          unit="°"
          value={stem.angleDeg}
          min={RANGES.stem.angleDeg.min}
          max={RANGES.stem.angleDeg.max}
          step={RANGES.stem.angleDeg.step}
          quickValues={[-25, -17, -12, -10, -7, -6, 0, 6, 17]}
          quickLabel={(value) => `${formatNumber(value)}°`}
          onChange={(value) => onSetStemField('angleDeg', value)}
          helpText="Negative = down from steerer perpendicular (a −17° stem is horizontal on a 73° HTA)."
        />
        <NumericStepper
          label="Spacers"
          unit="mm"
          value={stem.spacersMm}
          min={RANGES.stem.spacersMm.min}
          max={RANGES.stem.spacersMm.max}
          step={RANGES.stem.spacersMm.step}
          quickValues={[0, 5, 10, 15, 20, 30, 40]}
          quickLabel={(value) => `${value}`}
          onChange={(value) => onSetStemField('spacersMm', value)}
        />
      </div>

      <div className="space-y-3 border-t border-border pt-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="eyebrow text-muted">Handlebar</span>
          <span className="truncate text-[11px] text-muted">{bar.name ?? 'Custom bar'}</span>
        </div>
        <NumericStepper
          label={`Width · ${WIDTH_MODE_LABELS[bar.widthMode]}`}
          unit="mm"
          value={bar.widthMm}
          min={RANGES.bar.widthMm.min}
          max={RANGES.bar.widthMm.max}
          step={RANGES.bar.widthMm.step}
          quickValues={[360, 380, 400, 420, 440]}
          quickLabel={(value) => `${value}`}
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
        <CollapsibleSection title="More bar geometry" subtitle="Rise and top sweep">
          <NumericStepper
            label="Rise"
            unit="mm"
            value={bar.riseMm}
            min={RANGES.bar.riseMm.min}
            max={RANGES.bar.riseMm.max}
            step={RANGES.bar.riseMm.step}
            onChange={(value) => onSetBarField('riseMm', value)}
            helpText="Vertical offset above the clamp (+15 mm on riser bars)."
          />
          <TopSweepControl
            key={setup.id}
            value={bar.backsweepDeg}
            onChange={(value) => onSetBarField('backsweepDeg', value)}
          />
        </CollapsibleSection>
        <CollapsibleSection
          key={`hood-offset-${setup.id}`}
          title="Lever / hood reach (estimate)"
          subtitle={formatHoodOffsetLabel(setup.hoodOffsetMm ?? 0)}
          defaultOpen={(setup.hoodOffsetMm ?? 0) > 0}
        >
          <LeverOffsetControl value={setup.hoodOffsetMm ?? 0} onChange={onSetHoodOffset} />
        </CollapsibleSection>
      </div>

      <div className="border-t border-border pt-3">
        <AdvancedPanel>
          <NumericStepper
            label="Headset dust cap"
            unit="mm"
            value={stem.dustCapMm}
            min={RANGES.stem.dustCapMm.min}
            max={RANGES.stem.dustCapMm.max}
            step={RANGES.stem.dustCapMm.step}
            onChange={(value) => onSetStemField('dustCapMm', value)}
            helpText="Height below the stem bottom; part of the bike's headset."
          />
          <NumericStepper
            label="Stem clamp stack"
            unit="mm"
            value={stem.clampStackMm}
            min={RANGES.stem.clampStackMm.min}
            max={RANGES.stem.clampStackMm.max}
            step={RANGES.stem.clampStackMm.step}
            onChange={(value) => onSetStemField('clampStackMm', value)}
            helpText="Steerer clamp height of the stem; its midpoint anchors the stem axis."
          />
          {setupCount === 2 ? (
            <button
              type="button"
              onClick={onAddThird}
              className={`${secondaryButton} w-full`}
            >
              <Plus size={15} aria-hidden="true" />
              Compare against 2nd bike (Setup C)
            </button>
          ) : (
            <button
              type="button"
              onClick={onRemoveThird}
              className={`${secondaryButton} w-full`}
            >
              <Trash2 size={15} aria-hidden="true" />
              {frames ? 'Remove 2nd bike' : 'Remove Option C'}
            </button>
          )}
        </AdvancedPanel>
      </div>
    </section>
  );
}
