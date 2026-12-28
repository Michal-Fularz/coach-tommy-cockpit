import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { ArrowLeftRight, Copy, RotateCcw, Table2 } from 'lucide-react';
import { AppHeader } from './components/layout/AppHeader';
import { AboutDialog } from './components/layout/AboutDialog';
import { Modal } from './components/layout/Modal';
import { Toast } from './components/layout/Toast';
import { CockpitViewport } from './components/viewport/CockpitViewport';
import { SetupTabs } from './components/controls/SetupTabs';
import { SetupEditor } from './components/controls/SetupEditor';
import { PresetPicker } from './components/controls/PresetPicker';
import { CustomPresetDialog } from './components/controls/CustomPresetDialog';
import { KpiStrip } from './components/readout/KpiStrip';
import { SetupCards } from './components/readout/SetupCards';
import { DeltaSummaryBar } from './components/readout/DeltaSummaryBar';
import { DeltaTable } from './components/readout/DeltaTable';
import { toMarkdown } from './core/markdown';
import type { CatalogPreset, SetupId, UserPreset } from './core/types';
import {
  createExportBundle,
  createUserPresetId,
  createUserPresetStore,
  exportFilename,
  mergeUserPresets,
  parseImportText,
  serializeExportBundle,
} from './data/storage';
import type { UserPresetStore } from './data/storage';
import { comparisonReducer, deriveComparison } from './state/comparison';
import { useMediaQuery } from './hooks/useMediaQuery';
import {
  copyTextToClipboard,
  resolveInitialState,
  shareComparisonLink,
  useUrlSync,
} from './hooks/useUrlSync';
import type { InitialStateResolution } from './hooks/useUrlSync';

const actionButtonClass =
  'inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-card px-2.5 text-xs font-semibold text-ink transition-colors hover:bg-bg';

export default function App() {
  const initialResolutionRef = useRef<InitialStateResolution | null>(null);
  const [state, dispatch] = useReducer(comparisonReducer, undefined, () => {
    const resolution = resolveInitialState();
    initialResolutionRef.current = resolution;
    return resolution.state;
  });

  const isDesktopWide = useMediaQuery('(min-width: 768px)');
  const isSidebarLayout = useMediaQuery('(min-width: 1024px)');

  const [activeSetupId, setActiveSetupId] = useState<SetupId>('A');
  const [selectedComparisonIndex, setSelectedComparisonIndex] = useState(0);
  const [presetPickerOpen, setPresetPickerOpen] = useState(false);
  const [customPresetKind, setCustomPresetKind] = useState<'handlebar' | 'stem' | null>(null);
  const [deltaDrawerOpen, setDeltaDrawerOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const toastCounterRef = useRef(0);

  const showToast = useCallback((text: string) => {
    toastCounterRef.current += 1;
    setToast({ id: toastCounterRef.current, text });
  }, []);

  useEffect(() => {
    const resolution = initialResolutionRef.current;
    if (!resolution) return;
    if (resolution.hadMalformedHash && typeof window !== 'undefined') {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
    if (resolution.notice) showToast(resolution.notice);
  }, [showToast]);

  const presetStoreRef = useRef<UserPresetStore | null>(null);
  if (!presetStoreRef.current) {
    presetStoreRef.current = createUserPresetStore();
  }
  const [userPresets, setUserPresets] = useState<UserPreset[]>([]);

  useEffect(() => {
    const store = presetStoreRef.current;
    if (!store) return;
    const result = store.read();
    setUserPresets(result.presets);
    if (result.notice) {
      toastCounterRef.current += 1;
      setToast({ id: toastCounterRef.current, text: result.notice });
    }
  }, []);

  useUrlSync(state);

  const { kinematics, comparisons } = useMemo(() => deriveComparison(state), [state]);

  const activeIndexRaw = state.setups.findIndex((setup) => setup.id === activeSetupId);
  const activeIndex = activeIndexRaw >= 0 ? activeIndexRaw : 0;
  const activeSetup = state.setups[activeIndex] ?? state.setups[0];
  const activeKinematics = kinematics[activeIndex] ?? kinematics[0];
  const activeSetupEffectiveId: SetupId = activeSetup?.id ?? 'A';

  useEffect(() => {
    if (!state.setups.some((setup) => setup.id === activeSetupId)) {
      setActiveSetupId(state.setups[0]?.id ?? 'A');
    }
  }, [state.setups, activeSetupId]);

  const safeComparisonIndex = Math.min(
    selectedComparisonIndex,
    Math.max(comparisons.length - 1, 0),
  );
  const selectedComparison = comparisons[safeComparisonIndex] ?? comparisons[0];

  useEffect(() => {
    if (selectedComparisonIndex >= comparisons.length) {
      setSelectedComparisonIndex(0);
    }
  }, [comparisons.length, selectedComparisonIndex]);

  const handleCopyAToB = () => {
    dispatch({ type: 'COPY_A_TO_B' });
    showToast('Copied Setup A into Setup B.');
  };
  const handleSwap = () => {
    dispatch({ type: 'SWAP_A_B' });
    showToast('Swapped Setup A and Setup B.');
  };
  const handleReset = () => {
    dispatch({ type: 'RESET_DEFAULT' });
    setActiveSetupId('A');
    setSelectedComparisonIndex(0);
    showToast('Reset to the Propain Terrel default scenario.');
  };
  const handleAddThird = () => {
    dispatch({ type: 'ADD_THIRD_SETUP' });
    setActiveSetupId('C');
  };
  const handleRemoveThird = () => {
    dispatch({ type: 'REMOVE_THIRD_SETUP' });
    if (activeSetupId === 'C') setActiveSetupId('B');
    if (selectedComparisonIndex > 0) setSelectedComparisonIndex(0);
  };

  const handleApplyCatalog = (preset: CatalogPreset) => {
    const setupId = activeSetupEffectiveId;
    if (preset.kind === 'handlebar') {
      dispatch({
        type: 'APPLY_HANDLEBAR_PRESET',
        setupId,
        spec: preset.spec,
        name: preset.meta.name,
      });
    } else if (preset.kind === 'stem') {
      dispatch({ type: 'APPLY_STEM_PRESET', setupId, spec: preset.spec });
    } else {
      dispatch({
        type: 'APPLY_COCKPIT_PRESET',
        setupId,
        presetId: preset.meta.id,
        stem: preset.stem,
        bar: preset.bar,
        name: preset.meta.name,
      });
    }
    showToast(`Applied ${preset.meta.name} to Setup ${setupId}.`);
  };

  const handleApplyUserPreset = (preset: UserPreset) => {
    const setupId = activeSetupEffectiveId;
    if (preset.kind === 'handlebar') {
      dispatch({
        type: 'APPLY_HANDLEBAR_PRESET',
        setupId,
        spec: preset.spec,
        name: preset.name,
      });
    } else {
      dispatch({ type: 'APPLY_STEM_PRESET', setupId, spec: preset.spec });
    }
    showToast(`Applied "${preset.name}" to Setup ${setupId}.`);
  };

  const handleSaveCustomPreset = (name: string) => {
    if (!customPresetKind || !activeSetup) return;
    const savedAt = new Date().toISOString();
    let preset: UserPreset;
    if (customPresetKind === 'handlebar') {
      const { name: _ignored, ...spec } = activeSetup.bar;
      void _ignored;
      preset = {
        id: createUserPresetId(),
        kind: 'handlebar',
        name,
        savedAt,
        spec: { ...spec },
      };
    } else {
      preset = {
        id: createUserPresetId(),
        kind: 'stem',
        name,
        savedAt,
        spec: {
          lengthMm: activeSetup.stem.lengthMm,
          angleDeg: activeSetup.stem.angleDeg,
          clampStackMm: activeSetup.stem.clampStackMm,
        },
      };
    }
    const next = [...userPresets, preset];
    const result = presetStoreRef.current?.write(next);
    setUserPresets(result?.presets ?? next);
    if (result?.notice) {
      showToast(`${result.notice} Saved "${name}" for this session.`);
    } else {
      showToast(`Saved ${customPresetKind} preset "${name}".`);
    }
  };

  const handleDeleteUserPreset = (id: string) => {
    const next = userPresets.filter((preset) => preset.id !== id);
    const result = presetStoreRef.current?.write(next);
    setUserPresets(result?.presets ?? next);
    showToast(result?.notice ?? 'Deleted preset.');
  };

  const handleShare = async () => {
    const result = await shareComparisonLink(state);
    if (result === 'shared') showToast('Share link sent.');
    else if (result === 'copied') showToast('Share link copied to clipboard.');
    else if (result === 'failed') {
      showToast("Couldn't copy the share link — copy it from the address bar.");
    }
  };

  const handleCopyMarkdown = async () => {
    const ok = await copyTextToClipboard(toMarkdown(state));
    showToast(ok ? 'Markdown delta table copied.' : "Couldn't copy Markdown — clipboard unavailable.");
  };

  const handleExportJson = () => {
    const now = new Date();
    const bundle = createExportBundle(state, userPresets, now);
    const text = serializeExportBundle(bundle);
    try {
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = exportFilename(now);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('JSON export downloaded.');
    } catch {
      showToast("Couldn't create the JSON export in this browser.");
    }
  };

  const handleImportFile = async (file: File) => {
    let text: string;
    try {
      text = await file.text();
    } catch {
      showToast("Couldn't read that file.");
      return;
    }
    const result = parseImportText(text);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    dispatch({ type: 'LOAD_STATE', state: result.comparison });
    const merge = mergeUserPresets(userPresets, result.userPresets);
    const writeResult = presetStoreRef.current?.write(merge.merged);
    setUserPresets(writeResult?.presets ?? merge.merged);
    setActiveSetupId('A');
    setSelectedComparisonIndex(0);
    const presetSummary =
      merge.addedCount + merge.updatedCount > 0
        ? ` · ${merge.addedCount} new, ${merge.updatedCount} updated preset${merge.addedCount + merge.updatedCount === 1 ? '' : 's'}`
        : '';
    showToast(`${result.comparison.setups.length} setups imported${presetSummary}.`);
  };

  const compactFooter = !isDesktopWide ? (
    <div className="space-y-1.5">
      <div className="flex items-start gap-2">
        <p
          className="line-clamp-2 flex-1 text-xs leading-snug text-ink"
          title={selectedComparison?.summary}
        >
          {selectedComparison ? (
            <>
              <span className="font-semibold">{selectedComparison.label}: </span>
              {selectedComparison.summary}
            </>
          ) : (
            'Adjust a setup to see the summary.'
          )}
        </p>
        <button
          type="button"
          onClick={() => setDeltaDrawerOpen(true)}
          aria-label="Open setup cards and delta table"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border border-border-strong bg-card px-2 text-[11px] font-semibold text-ink hover:bg-bg"
        >
          <Table2 size={14} aria-hidden="true" />
          Table
        </button>
      </div>
      <KpiStrip
        compact
        comparisons={comparisons}
        selectedIndex={safeComparisonIndex}
        onSelect={setSelectedComparisonIndex}
      />
    </div>
  ) : undefined;

  const controlsPanel =
    activeSetup && activeKinematics ? (
      <div className="space-y-3 rounded-2xl border border-border bg-card p-3 shadow-sm">
        <SetupTabs
          setups={state.setups}
          activeId={activeSetupEffectiveId}
          onSelect={setActiveSetupId}
        />
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={handleCopyAToB} className={actionButtonClass}>
            <Copy size={14} aria-hidden="true" /> Copy A→B
          </button>
          <button type="button" onClick={handleSwap} className={actionButtonClass}>
            <ArrowLeftRight size={14} aria-hidden="true" /> Swap A↔B
          </button>
          <button type="button" onClick={handleReset} className={actionButtonClass}>
            <RotateCcw size={14} aria-hidden="true" /> Reset
          </button>
        </div>
        <SetupEditor
          setup={activeSetup}
          widths={activeKinematics.widths}
          htaDeg={state.htaDeg}
          isIntegrated={Boolean(activeSetup.integratedPresetId)}
          setupCount={state.setups.length}
          onSetHta={(value) => dispatch({ type: 'SET_HTA', value })}
          onSetStemField={(field, value) =>
            dispatch({ type: 'SET_STEM_FIELD', setupId: activeSetupEffectiveId, field, value })
          }
          onSetBarField={(field, value) =>
            dispatch({ type: 'SET_BAR_FIELD', setupId: activeSetupEffectiveId, field, value })
          }
          onSetWidthMode={(mode) =>
            dispatch({ type: 'SET_WIDTH_MODE', setupId: activeSetupEffectiveId, mode })
          }
          onApplyStemCombo={(lengthMm, angleDeg) => {
            dispatch({
              type: 'SET_STEM_FIELD',
              setupId: activeSetupEffectiveId,
              field: 'lengthMm',
              value: lengthMm,
            });
            dispatch({
              type: 'SET_STEM_FIELD',
              setupId: activeSetupEffectiveId,
              field: 'angleDeg',
              value: angleDeg,
            });
          }}
          onOpenPresetPicker={() => setPresetPickerOpen(true)}
          onSaveBarPreset={() => setCustomPresetKind('handlebar')}
          onSaveStemPreset={() => setCustomPresetKind('stem')}
          onAddThird={handleAddThird}
          onRemoveThird={handleRemoveThird}
        />
      </div>
    ) : null;

  const readoutSection = (
    <div className="mt-3 space-y-3">
      <KpiStrip
        comparisons={comparisons}
        selectedIndex={safeComparisonIndex}
        onSelect={setSelectedComparisonIndex}
      />
      <DeltaSummaryBar comparison={selectedComparison} />
      <SetupCards setups={state.setups} kinematics={kinematics} />
      <DeltaTable setups={state.setups} kinematics={kinematics} comparisons={comparisons} />
    </div>
  );

  const customDefaultName =
    customPresetKind === 'handlebar'
      ? activeSetup?.bar.name
        ? `${activeSetup.bar.name} custom`
        : 'My handlebar'
      : 'My stem';

  return (
    <div className="min-h-screen bg-bg text-ink">
      <div
        className={
          isSidebarLayout
            ? 'mx-auto max-w-[1440px] px-4 pb-8 pt-3'
            : 'mx-auto max-w-[1440px] px-3 pb-8 pt-2 sm:px-4 sm:pt-3'
        }
      >
        <AppHeader
          htaDeg={state.htaDeg}
          onSetHta={(value) => dispatch({ type: 'SET_HTA', value })}
          onShare={handleShare}
          onCopyAToB={handleCopyAToB}
          onSwapAB={handleSwap}
          onCopyMarkdown={handleCopyMarkdown}
          onExportJson={handleExportJson}
          onImportFile={handleImportFile}
          onResetDefault={handleReset}
          onOpenAbout={() => setAboutOpen(true)}
        />

        {isSidebarLayout ? (
          <div className="flex items-start gap-4">
            <main className="min-w-0 flex-1">
              <CockpitViewport
                htaDeg={state.htaDeg}
                setups={state.setups}
                kinematics={kinematics}
                comparisons={comparisons}
              />
              {readoutSection}
            </main>
            <aside className="w-[390px] shrink-0">
              <div className="sticky top-3 max-h-[calc(100vh-1.5rem)] overflow-y-auto">
                {controlsPanel}
              </div>
            </aside>
          </div>
        ) : (
          <>
            <CockpitViewport
              htaDeg={state.htaDeg}
              setups={state.setups}
              kinematics={kinematics}
              comparisons={comparisons}
              compactFooter={compactFooter}
            />
            {isDesktopWide && readoutSection}
            <div className="mt-3">{controlsPanel}</div>
          </>
        )}

        <footer className="mt-6 border-t border-border pt-4 text-center text-xs text-muted">
          <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span>
              Built by{' '}
              <a
                href="https://github.com/Michal-Fularz"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-border-strong underline-offset-2"
              >
                Michał Fularz
              </a>
            </span>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/Michal-Fularz/coach-tommy-cockpit"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-border-strong underline-offset-2"
            >
              GitHub repo
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://michal-fularz.github.io/coach-tommy/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-border-strong underline-offset-2"
            >
              Coach Tommy hub
            </a>
          </span>
        </footer>
      </div>

      <PresetPicker
        open={presetPickerOpen}
        onClose={() => setPresetPickerOpen(false)}
        userPresets={userPresets}
        onApplyCatalog={handleApplyCatalog}
        onApplyUserPreset={handleApplyUserPreset}
        onDeleteUserPreset={handleDeleteUserPreset}
      />

      <CustomPresetDialog
        open={customPresetKind !== null}
        kind={customPresetKind ?? 'handlebar'}
        defaultName={customDefaultName}
        onClose={() => setCustomPresetKind(null)}
        onSave={handleSaveCustomPreset}
      />

      <Modal
        open={deltaDrawerOpen}
        onClose={() => setDeltaDrawerOpen(false)}
        title="Deltas & widths"
        eyebrow={selectedComparison ? selectedComparison.label : 'Setup comparison'}
        size="lg"
      >
        <div className="space-y-3">
          {selectedComparison && (
            <p className="rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink">
              <span className="font-semibold">{selectedComparison.label}: </span>
              {selectedComparison.summary}
            </p>
          )}
          {comparisons.length > 1 && (
            <div
              role="group"
              aria-label="Comparison"
              className="inline-flex overflow-hidden rounded-lg border border-border-strong bg-card"
            >
              {comparisons.map((comparison, index) => {
                const active = index === safeComparisonIndex;
                return (
                  <button
                    key={comparison.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedComparisonIndex(index)}
                    className={`min-h-[44px] px-3 text-xs font-semibold ${
                      index > 0 ? 'border-l border-border-strong' : ''
                    } ${active ? 'bg-teal text-white' : 'bg-card text-ink hover:bg-bg'}`}
                  >
                    {comparison.label}
                  </button>
                );
              })}
            </div>
          )}
          <SetupCards setups={state.setups} kinematics={kinematics} />
          <DeltaTable setups={state.setups} kinematics={kinematics} comparisons={comparisons} />
        </div>
      </Modal>

      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <Toast key={toast?.id ?? 0} message={toast?.text ?? null} onDismiss={() => setToast(null)} />
    </div>
  );
}
