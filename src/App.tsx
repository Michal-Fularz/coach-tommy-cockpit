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
import { SelectedSetupsBar } from './components/controls/SelectedSetupsBar';
import { HandlebarSelector, StemSelector } from './components/controls/PartPickers';
import { CollapsibleSection } from './components/controls/AdvancedPanel';
import { FrameEditorModal } from './components/controls/FrameEditorModal';
import { GarageModal } from './components/controls/GarageModal';
import { SecondBikeModal } from './components/controls/SecondBikeModal';
import { EntryScreen } from './components/onboarding/EntryScreen';
import { SetupWizard } from './components/onboarding/SetupWizard';
import { KpiStrip } from './components/readout/KpiStrip';
import { SetupCards } from './components/readout/SetupCards';
import { DeltaTable } from './components/readout/DeltaTable';
import { toMarkdown } from './core/markdown';
import type {
  CatalogPreset,
  ComparisonState,
  SavedComparison,
  SetupId,
  UserPreset,
} from './core/types';
import {
  createExportBundle,
  createSavedComparisonId,
  createSavedComparisonStore,
  createUserPresetId,
  createUserPresetStore,
  exportFilename,
  mergeSavedComparisons,
  mergeUserPresets,
  parseImportText,
  serializeExportBundle,
} from './data/storage';
import type { SavedComparisonStore, UserPresetStore } from './data/storage';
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
  const [initialResolution] = useState<InitialStateResolution>(() => resolveInitialState());
  const [state, dispatch] = useReducer(comparisonReducer, initialResolution.state);

  const isDesktopWide = useMediaQuery('(min-width: 768px)');
  const isSidebarLayout = useMediaQuery('(min-width: 1024px)');

  const [viewMode, setViewMode] = useState<'entry' | 'wizard' | 'compare'>(() =>
    initialResolution.hasValidHash || initialResolution.hadMalformedHash ? 'compare' : 'entry',
  );
  const [wizardReturnTo, setWizardReturnTo] = useState<'entry' | 'compare'>('entry');
  const [advancedMode, setAdvancedMode] = useState(false);
  const [partModal, setPartModal] = useState<{ setupId: SetupId; part: 'stem' | 'bar' } | null>(
    null,
  );
  const [secondBikeModalOpen, setSecondBikeModalOpen] = useState(false);
  const [frameEditorTarget, setFrameEditorTarget] = useState<'bike1' | 'bike2' | null>(null);
  const [activeSetupId, setActiveSetupId] = useState<SetupId>('A');
  const [selectedComparisonIndex, setSelectedComparisonIndex] = useState(0);
  const [presetPickerOpen, setPresetPickerOpen] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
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
    if (initialResolution.hadMalformedHash && typeof window !== 'undefined') {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}`,
      );
    }
    if (initialResolution.notice) showToast(initialResolution.notice);
  }, [initialResolution, showToast]);

  const [presetStore] = useState<UserPresetStore>(() => createUserPresetStore());
  const [userPresets, setUserPresets] = useState<UserPreset[]>([]);
  const [savedComparisonStore] = useState<SavedComparisonStore>(() =>
    createSavedComparisonStore(),
  );
  const [savedComparisons, setSavedComparisons] = useState<SavedComparison[]>([]);

  useEffect(() => {
    const result = presetStore.read();
    setUserPresets(result.presets);
    if (result.notice) showToast(result.notice);
  }, [presetStore, showToast]);

  useEffect(() => {
    const result = savedComparisonStore.read();
    setSavedComparisons(result.comparisons);
    if (result.notice && !presetStore.isFallback()) showToast(result.notice);
  }, [savedComparisonStore, presetStore, showToast]);

  useUrlSync(state, viewMode === 'compare');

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

  const handleStartWizard = (origin: 'entry' | 'compare') => {
    setWizardReturnTo(origin);
    setViewMode('wizard');
  };

  const handleCompleteWizard = (nextState: ComparisonState) => {
    dispatch({ type: 'LOAD_STATE', state: nextState });
    setActiveSetupId('A');
    setSelectedComparisonIndex(0);
    setAdvancedMode(false);
    setViewMode('compare');
  };

  const handleOpenExample = (exampleState: ComparisonState) => {
    dispatch({ type: 'LOAD_STATE', state: exampleState });
    setActiveSetupId('A');
    setSelectedComparisonIndex(0);
    setAdvancedMode(false);
    setViewMode('compare');
  };

  const handleOpenExpertMode = () => {
    dispatch({ type: 'RESET_DEFAULT' });
    setActiveSetupId('A');
    setSelectedComparisonIndex(0);
    setAdvancedMode(true);
    setViewMode('compare');
  };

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
  const handleOpenAddSecondBike = () => {
    setSecondBikeModalOpen(true);
  };
  const handleRemoveSecondBike = () => {
    dispatch({ type: 'REMOVE_SECOND_BIKE' });
    if (activeSetupId === 'C') setActiveSetupId('B');
    if (selectedComparisonIndex > 0) setSelectedComparisonIndex(0);
    showToast('Removed 2nd bike — back to single-bike comparison.');
  };
  const handleRemoveThird = () => {
    if (state.frames) {
      handleRemoveSecondBike();
      return;
    }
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
    const result = presetStore.write(next);
    setUserPresets(result.presets);
    if (result.notice) {
      showToast(`${result.notice} Saved "${name}" for this session.`);
    } else {
      showToast(`Saved ${customPresetKind} preset "${name}".`);
    }
  };

  const handleDeleteUserPreset = (id: string) => {
    const next = userPresets.filter((preset) => preset.id !== id);
    const result = presetStore.write(next);
    setUserPresets(result.presets);
    showToast(result.notice ?? 'Deleted preset.');
  };

  const handleSaveComparison = (name: string) => {
    const entry: SavedComparison = {
      id: createSavedComparisonId(),
      name,
      savedAt: new Date().toISOString(),
      state,
    };
    const result = savedComparisonStore.write([entry, ...savedComparisons]);
    setSavedComparisons(result.comparisons);
    if (result.notice) {
      showToast(`${result.notice} Saved "${name}" for this session.`);
    } else {
      showToast(`Saved "${name}" to My Garage.`);
    }
  };

  const handleLoadSavedComparison = (item: SavedComparison) => {
    dispatch({ type: 'LOAD_STATE', state: item.state });
    setActiveSetupId('A');
    setSelectedComparisonIndex(0);
    setGarageOpen(false);
    setViewMode('compare');
    showToast(`Loaded "${item.name}" from My Garage.`);
  };

  const handleRenameSavedComparison = (id: string, name: string) => {
    const next = savedComparisons.map((item) =>
      item.id === id ? { ...item, name } : item,
    );
    const result = savedComparisonStore.write(next);
    setSavedComparisons(result.comparisons);
    showToast(result.notice ?? `Renamed comparison to "${name}".`);
  };

  const handleDeleteSavedComparison = (id: string) => {
    const target = savedComparisons.find((item) => item.id === id);
    const next = savedComparisons.filter((item) => item.id !== id);
    const result = savedComparisonStore.write(next);
    setSavedComparisons(result.comparisons);
    showToast(
      result.notice ?? `Deleted "${target?.name ?? 'comparison'}" from My Garage.`,
    );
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
    const bundle = createExportBundle(state, userPresets, now, savedComparisons);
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
    const writeResult = presetStore.write(merge.merged);
    setUserPresets(writeResult.presets);
    let garageSummary = '';
    if (result.savedComparisons.length > 0) {
      const garageMerge = mergeSavedComparisons(savedComparisons, result.savedComparisons);
      const garageWrite = savedComparisonStore.write(garageMerge.merged);
      setSavedComparisons(garageWrite.comparisons);
      const garageTotal = garageMerge.addedCount + garageMerge.updatedCount;
      if (garageTotal > 0) {
        garageSummary = ` · ${garageMerge.addedCount} new, ${garageMerge.updatedCount} updated garage comparison${garageTotal === 1 ? '' : 's'}`;
      }
    }
    setActiveSetupId('A');
    setSelectedComparisonIndex(0);
    setViewMode('compare');
    const presetSummary =
      merge.addedCount + merge.updatedCount > 0
        ? ` · ${merge.addedCount} new, ${merge.updatedCount} updated preset${merge.addedCount + merge.updatedCount === 1 ? '' : 's'}`
        : '';
    showToast(`${result.comparison.setups.length} setups imported${presetSummary}${garageSummary}.`);
  };

  const hasHoodOffset = state.setups.some((setup) => (setup.hoodOffsetMm ?? 0) > 0);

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
        hasHoodOffset={hasHoodOffset}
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
          frames={state.frames}
          isIntegrated={Boolean(activeSetup.integratedPresetId)}
          setupCount={state.setups.length}
          onSetHta={(value) => dispatch({ type: 'SET_HTA', value })}
          onSetBike2Hta={(value) => {
            if (!state.frames) return;
            dispatch({
              type: 'UPDATE_BIKE2_FRAME',
              frame: { ...state.frames.bike2, htaDeg: value },
            });
          }}
          onSetStemField={(field, value) =>
            dispatch({ type: 'SET_STEM_FIELD', setupId: activeSetupEffectiveId, field, value })
          }
          onSetBarField={(field, value) =>
            dispatch({ type: 'SET_BAR_FIELD', setupId: activeSetupEffectiveId, field, value })
          }
          onSetWidthMode={(mode) =>
            dispatch({ type: 'SET_WIDTH_MODE', setupId: activeSetupEffectiveId, mode })
          }
          onSetHoodOffset={(value) =>
            dispatch({ type: 'SET_HOOD_OFFSET', setupId: activeSetupEffectiveId, value })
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
          onAddThird={handleOpenAddSecondBike}
          onRemoveThird={handleRemoveThird}
        />
      </div>
    ) : null;

  const isBbAligned = Boolean(state.frames);
  const coordsTitle = isBbAligned
    ? 'Exact coordinates from bottom bracket'
    : 'Exact coordinates from head tube';
  const coordsSubtitle = isBbAligned
    ? 'Raw X / Y / W millimetre positions from bottom bracket (0, 0, 0)'
    : 'Raw X / Y / W millimetre positions from headset top (0, 0, 0)';

  const readoutSection = (
    <div className="mt-3 space-y-3">
      <KpiStrip
        hasHoodOffset={hasHoodOffset}
        comparisons={comparisons}
        selectedIndex={safeComparisonIndex}
        onSelect={setSelectedComparisonIndex}
      />
      <DeltaTable
        setups={state.setups}
        kinematics={kinematics}
        comparisons={comparisons}
        isBbAligned={isBbAligned}
      />
      <CollapsibleSection title={coordsTitle} subtitle={coordsSubtitle}>
        <SetupCards
          setups={state.setups}
          kinematics={kinematics}
          frames={state.frames}
          htaDeg={state.htaDeg}
        />
      </CollapsibleSection>
    </div>
  );

  const customDefaultName =
    customPresetKind === 'handlebar'
      ? activeSetup?.bar.name
        ? `${activeSetup.bar.name} custom`
        : 'My handlebar'
      : 'My stem';

  const modalSetupIndex = partModal
    ? state.setups.findIndex((setup) => setup.id === partModal.setupId)
    : -1;
  const modalSetup = modalSetupIndex >= 0 ? state.setups[modalSetupIndex] : undefined;
  const modalKinematics = modalSetupIndex >= 0 ? kinematics[modalSetupIndex] : undefined;

  const selectedSetupsBar = (
    <SelectedSetupsBar
      setups={state.setups}
      htaDeg={state.htaDeg}
      frames={state.frames}
      advancedMode={advancedMode}
      savedCount={savedComparisons.length}
      onOpenGarage={() => setGarageOpen(true)}
      onToggleAdvanced={() => setAdvancedMode((prev) => !prev)}
      onStartWizard={() => handleStartWizard('compare')}
      onEditPart={(setupId, part) => {
        setActiveSetupId(setupId);
        setPartModal({ setupId, part });
      }}
      onOpenAddSecondBike={handleOpenAddSecondBike}
      onEditBike1Frame={() => setFrameEditorTarget('bike1')}
      onEditBike2Frame={() => setFrameEditorTarget('bike2')}
      onRemoveSecondBike={handleRemoveSecondBike}
      onRemoveLegacyThird={handleRemoveThird}
    />
  );

  const setupA = state.setups[0];
  const setupB = state.setups[1];
  const setupC = state.setups.find((setup) => setup.id === 'C');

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
          mode={viewMode}
          advancedMode={advancedMode}
          isBbAligned={isBbAligned}
          savedCount={savedComparisons.length}
          htaDeg={state.htaDeg}
          onSetHta={(value) => dispatch({ type: 'SET_HTA', value })}
          onShare={handleShare}
          onOpenGarage={() => setGarageOpen(true)}
          onStartWizard={() => handleStartWizard('compare')}
          onToggleAdvanced={() => setAdvancedMode((prev) => !prev)}
          onCopyAToB={handleCopyAToB}
          onSwapAB={handleSwap}
          onCopyMarkdown={handleCopyMarkdown}
          onExportJson={handleExportJson}
          onImportFile={handleImportFile}
          onResetDefault={handleReset}
          onOpenAbout={() => setAboutOpen(true)}
        />

        {viewMode === 'entry' && (
          <EntryScreen
            savedComparisons={savedComparisons}
            onLoadSaved={handleLoadSavedComparison}
            onOpenGarage={() => setGarageOpen(true)}
            onStartWizard={() => handleStartWizard('entry')}
            onOpenExample={handleOpenExample}
            onOpenExpertMode={handleOpenExpertMode}
            onImportFile={handleImportFile}
          />
        )}

        {viewMode === 'wizard' && (
          <SetupWizard
            userPresets={userPresets}
            cancelLabel={wizardReturnTo === 'compare' ? 'Back to comparison' : 'Back to start'}
            onComplete={handleCompleteWizard}
            onCancel={() => setViewMode(wizardReturnTo)}
          />
        )}

        {viewMode === 'compare' &&
          (isSidebarLayout && advancedMode ? (
            <div className="flex items-start gap-4">
              <main className="min-w-0 flex-1">
                {selectedSetupsBar}
                <CockpitViewport
                  setups={state.setups}
                  kinematics={kinematics}
                  comparisons={comparisons}
                  isBbAligned={isBbAligned}
                />
                {readoutSection}
              </main>
              <aside className="w-[390px] shrink-0">
                <div className="sticky top-3 max-h-[calc(100vh-1.5rem)] overflow-y-auto">
                  {controlsPanel}
                </div>
              </aside>
            </div>
          ) : isSidebarLayout ? (
            <main className="min-w-0">
              {selectedSetupsBar}
              <CockpitViewport
                setups={state.setups}
                kinematics={kinematics}
                comparisons={comparisons}
                isBbAligned={isBbAligned}
              />
              {readoutSection}
            </main>
          ) : (
            <>
              <CockpitViewport
                setups={state.setups}
                kinematics={kinematics}
                comparisons={comparisons}
                isBbAligned={isBbAligned}
                compactFooter={compactFooter}
              />
              <div className="mt-3">{selectedSetupsBar}</div>
              {isDesktopWide && readoutSection}
              {advancedMode && <div className="mt-3">{controlsPanel}</div>}
            </>
          ))}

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

      <GarageModal
        open={garageOpen}
        onClose={() => setGarageOpen(false)}
        savedComparisons={savedComparisons}
        canSave={viewMode === 'compare'}
        currentState={viewMode === 'compare' ? state : undefined}
        onSaveCurrent={handleSaveComparison}
        onLoad={handleLoadSavedComparison}
        onRename={handleRenameSavedComparison}
        onDelete={handleDeleteSavedComparison}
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
          <DeltaTable
            setups={state.setups}
            kinematics={kinematics}
            comparisons={comparisons}
            isBbAligned={isBbAligned}
          />
          <CollapsibleSection title={coordsTitle} subtitle={coordsSubtitle}>
            <SetupCards
              setups={state.setups}
              kinematics={kinematics}
              frames={state.frames}
              htaDeg={state.htaDeg}
            />
          </CollapsibleSection>
        </div>
      </Modal>

      <Modal
        open={Boolean(partModal && modalSetup && modalKinematics)}
        onClose={() => setPartModal(null)}
        title={
          partModal && modalSetup
            ? `Setup ${modalSetup.id} · ${partModal.part === 'stem' ? 'Stem' : 'Handlebar'}`
            : 'Change part'
        }
        eyebrow={modalSetup ? `${modalSetup.id} · ${modalSetup.label}` : undefined}
        size="lg"
        footer={
          <button
            type="button"
            onClick={() => setPartModal(null)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal px-4 text-xs font-semibold text-white hover:bg-teal-dark"
          >
            Done
          </button>
        }
      >
        {partModal && modalSetup && modalKinematics && partModal.part === 'stem' && (
          <StemSelector
            stem={modalSetup.stem}
            integratedPresetId={modalSetup.integratedPresetId}
            userPresets={userPresets}
            onSetStemField={(field, value) =>
              dispatch({ type: 'SET_STEM_FIELD', setupId: modalSetup.id, field, value })
            }
            onApplyCatalogStem={(preset) =>
              dispatch({ type: 'APPLY_STEM_PRESET', setupId: modalSetup.id, spec: preset.spec })
            }
            onApplyUserStem={(preset) =>
              dispatch({ type: 'APPLY_STEM_PRESET', setupId: modalSetup.id, spec: preset.spec })
            }
          />
        )}
        {partModal && modalSetup && modalKinematics && partModal.part === 'bar' && (
          <HandlebarSelector
            bar={modalSetup.bar}
            widths={modalKinematics.widths}
            integratedPresetId={modalSetup.integratedPresetId}
            hoodOffsetMm={modalSetup.hoodOffsetMm ?? 0}
            userPresets={userPresets}
            onApplyCatalogBar={(preset) =>
              dispatch({
                type: 'APPLY_HANDLEBAR_PRESET',
                setupId: modalSetup.id,
                spec: preset.spec,
                name: preset.meta.name,
              })
            }
            onApplyCatalogCockpit={(preset) =>
              dispatch({
                type: 'APPLY_COCKPIT_PRESET',
                setupId: modalSetup.id,
                presetId: preset.meta.id,
                stem: preset.stem,
                bar: preset.bar,
                name: preset.meta.name,
              })
            }
            onApplyUserBar={(preset) =>
              dispatch({
                type: 'APPLY_HANDLEBAR_PRESET',
                setupId: modalSetup.id,
                spec: preset.spec,
                name: preset.name,
              })
            }
            onSetBarField={(field, value) =>
              dispatch({ type: 'SET_BAR_FIELD', setupId: modalSetup.id, field, value })
            }
            onSetWidthMode={(mode) =>
              dispatch({ type: 'SET_WIDTH_MODE', setupId: modalSetup.id, mode })
            }
            onSetHoodOffset={(value) =>
              dispatch({ type: 'SET_HOOD_OFFSET', setupId: modalSetup.id, value })
            }
          />
        )}
      </Modal>

      {setupB && (
        <SecondBikeModal
          open={secondBikeModalOpen}
          bike1HtaDeg={state.htaDeg}
          initialBike1BarName={setupA?.bar.name}
          existingSetupC={setupC}
          fallbackSetup={setupB}
          userPresets={userPresets}
          onClose={() => setSecondBikeModalOpen(false)}
          onConfirm={({ bike1, bike2, setupC: nextSetupC }) => {
            dispatch({
              type: 'ENABLE_SECOND_BIKE',
              bike1,
              bike2,
              setupC: nextSetupC,
            });
            showToast(
              `Added ${bike2.name ?? 'Bike 2'} — cockpits aligned at bottom bracket.`,
            );
          }}
        />
      )}

      {state.frames && frameEditorTarget && (
        <FrameEditorModal
          open={true}
          target={frameEditorTarget}
          initial={
            frameEditorTarget === 'bike1'
              ? {
                  name: state.frames.bike1.name,
                  stackMm: state.frames.bike1.stackMm,
                  reachMm: state.frames.bike1.reachMm,
                  htaDeg: state.htaDeg,
                }
              : {
                  name: state.frames.bike2.name,
                  stackMm: state.frames.bike2.stackMm,
                  reachMm: state.frames.bike2.reachMm,
                  htaDeg: state.frames.bike2.htaDeg,
                }
          }
          onClose={() => setFrameEditorTarget(null)}
          onSave={(values) => {
            if (frameEditorTarget === 'bike1') {
              dispatch({ type: 'UPDATE_BIKE1_FRAME', frame: values });
              showToast('Updated Bike 1 frame geometry.');
            } else {
              dispatch({ type: 'UPDATE_BIKE2_FRAME', frame: values });
              showToast('Updated Bike 2 frame geometry.');
            }
          }}
        />
      )}

      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <Toast key={toast?.id ?? 0} message={toast?.text ?? null} onDismiss={() => setToast(null)} />
    </div>
  );
}
