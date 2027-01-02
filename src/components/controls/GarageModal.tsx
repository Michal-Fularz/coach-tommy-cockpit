import { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Check, FolderOpen, Pencil, Trash2, X } from 'lucide-react';
import { formatNumber } from '../../core/format';
import type { ComparisonState, SavedComparison } from '../../core/types';
import { Modal } from '../layout/Modal';

const MAX_NAME_LENGTH = 60;

function truncateName(text: string): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (clean.length <= MAX_NAME_LENGTH) return clean;
  return `${clean.slice(0, MAX_NAME_LENGTH - 1).trimEnd()}…`;
}

export function suggestComparisonName(state: ComparisonState): string {
  if (state.frames) {
    const bike1 = state.frames.bike1.name ?? 'Bike 1';
    const bike2 = state.frames.bike2.name ?? 'Bike 2';
    return truncateName(`${bike1} vs ${bike2}`);
  }
  const setupA = state.setups[0];
  const setupB = state.setups[1];
  if (setupA && setupB) {
    const barA = setupA.bar.name?.trim();
    const barB = setupB.bar.name?.trim();
    if (barA && barB && barA !== barB) {
      return truncateName(`${barA} vs ${barB}`);
    }
    const stemSwap = `${formatNumber(setupA.stem.lengthMm)}/${formatNumber(setupA.stem.angleDeg)}° vs ${formatNumber(setupB.stem.lengthMm)}/${formatNumber(setupB.stem.angleDeg)}°`;
    if (barA) {
      return truncateName(`${barA} · ${stemSwap}`);
    }
    return truncateName(`Stem ${stemSwap} (${formatNumber(state.htaDeg, 1)}°)`);
  }
  return 'My cockpit comparison';
}

export function formatComparisonMeta(state: ComparisonState): string {
  if (state.frames) {
    const bike1 = state.frames.bike1.name ?? 'Bike 1';
    const bike2 = state.frames.bike2.name ?? 'Bike 2';
    return `2 bikes · BB-aligned · ${bike1} vs ${bike2} · ${formatNumber(state.htaDeg, 1)}° / ${formatNumber(state.frames.bike2.htaDeg, 1)}°`;
  }
  const setupA = state.setups[0];
  const setupB = state.setups[1];
  const setupSummary =
    setupA && setupB
      ? `A ${formatNumber(setupA.stem.lengthMm)}/${formatNumber(setupA.stem.angleDeg)}° vs B ${formatNumber(setupB.stem.lengthMm)}/${formatNumber(setupB.stem.angleDeg)}°`
      : `${state.setups.length} setups`;
  const countPrefix = state.setups.length > 2 ? `${state.setups.length} setups · ` : '';
  return `${countPrefix}${formatNumber(state.htaDeg, 1)}° HTA · ${setupSummary}`;
}

export function sortSavedComparisons(items: SavedComparison[]): SavedComparison[] {
  return [...items].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

function validateName(raw: string): { ok: true; value: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: 'Give the comparison a short name first.' };
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `Keep the name to ${MAX_NAME_LENGTH} characters or fewer.` };
  }
  return { ok: true, value: trimmed };
}

export interface GarageModalProps {
  open: boolean;
  onClose: () => void;
  savedComparisons: SavedComparison[];
  canSave: boolean;
  currentState?: ComparisonState;
  onSaveCurrent: (name: string) => void;
  onLoad: (comparison: SavedComparison) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}

export function GarageModal({
  open,
  onClose,
  savedComparisons,
  canSave,
  currentState,
  onSaveCurrent,
  onLoad,
  onRename,
  onDelete,
}: GarageModalProps) {
  const [saveName, setSaveName] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const saveInputRef = useRef<HTMLInputElement | null>(null);
  const editInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setSaveName(currentState ? suggestComparisonName(currentState) : '');
      setSaveError(null);
      setEditingId(null);
      setEditName('');
      setEditError(null);
    }
  }, [open, currentState]);

  useEffect(() => {
    if (editingId) {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }
  }, [editingId]);

  const sorted = useMemo(
    () => sortSavedComparisons(savedComparisons),
    [savedComparisons],
  );

  const handleSaveSubmit = () => {
    const check = validateName(saveName);
    if (!check.ok) {
      setSaveError(check.error);
      saveInputRef.current?.focus();
      return;
    }
    setSaveError(null);
    onSaveCurrent(check.value);
  };

  const startRename = (item: SavedComparison) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditError(null);
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditName('');
    setEditError(null);
  };

  const submitRename = () => {
    if (!editingId) return;
    const check = validateName(editName);
    if (!check.ok) {
      setEditError(check.error);
      editInputRef.current?.focus();
      return;
    }
    onRename(editingId, check.value);
    cancelRename();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="My Garage"
      eyebrow="Saved comparisons"
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] leading-snug text-muted">
            Stored on this device · included in JSON export &amp; import.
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
        {canSave && currentState && (
          <form
            aria-label="Save current comparison"
            className="space-y-2 rounded-xl border border-border bg-bg/50 p-3"
            onSubmit={(event) => {
              event.preventDefault();
              handleSaveSubmit();
            }}
          >
            <label htmlFor="garage-save-name" className="block text-xs font-semibold text-ink">
              Save current comparison
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                ref={saveInputRef}
                id="garage-save-name"
                data-autofocus
                value={saveName}
                maxLength={80}
                onChange={(event) => {
                  setSaveName(event.target.value);
                  if (saveError) setSaveError(null);
                }}
                placeholder="e.g. Terrel 90/-6 vs 100/-17"
                className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-border-strong bg-card px-3 text-sm text-ink outline-none focus:border-teal focus:ring-1 focus:ring-teal"
              />
              <button
                type="submit"
                aria-label="Save current comparison"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-teal px-4 text-xs font-semibold text-white transition-colors hover:bg-teal-dark"
              >
                <Bookmark size={14} aria-hidden="true" />
                Save
              </button>
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted">
              <span className="truncate">{formatComparisonMeta(currentState)}</span>
              <span className="shrink-0 tabular">
                {saveName.trim().length}/{MAX_NAME_LENGTH}
              </span>
            </div>
            {saveError && (
              <p role="alert" className="text-xs font-semibold text-[var(--accent-hover)]">
                {saveError}
              </p>
            )}
          </form>
        )}

        <section aria-label="Saved comparisons">
          <div className="mb-2 flex items-baseline gap-2">
            <h3 className="eyebrow text-muted">Saved comparisons</h3>
            <span className="text-[11px] tabular text-muted">{sorted.length}</span>
          </div>

          {sorted.length === 0 ? (
            <div className="rounded-xl border border-border bg-bg/50 px-4 py-6 text-center">
              <p className="text-sm font-medium text-ink">Your garage stand is empty.</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {canSave
                  ? 'Save the comparison above to keep favorite stem swaps and bike builds one tap away on this device.'
                  : 'Open a comparison and save it to keep favorite builds handy on this device.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {sorted.map((item) => {
                const isEditing = editingId === item.id;
                return (
                  <li
                    key={item.id}
                    className="rounded-xl border border-border bg-card p-3"
                  >
                    {isEditing ? (
                      <div className="space-y-2">
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            ref={editInputRef}
                            aria-label={`Edit name for ${item.name}`}
                            value={editName}
                            maxLength={80}
                            onChange={(event) => {
                              setEditName(event.target.value);
                              if (editError) setEditError(null);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') {
                                event.preventDefault();
                                submitRename();
                              } else if (event.key === 'Escape') {
                                event.preventDefault();
                                event.stopPropagation();
                                cancelRename();
                              }
                            }}
                            className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-border-strong bg-card px-3 text-sm text-ink outline-none focus:border-teal focus:ring-1 focus:ring-teal"
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              aria-label="Save name"
                              onClick={submitRename}
                              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg bg-teal px-3 text-xs font-semibold text-white hover:bg-teal-dark sm:flex-none"
                            >
                              <Check size={14} aria-hidden="true" />
                              Save
                            </button>
                            <button
                              type="button"
                              aria-label="Cancel rename"
                              onClick={cancelRename}
                              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg border border-border-strong bg-card px-3 text-xs font-semibold text-ink hover:bg-bg sm:flex-none"
                            >
                              <X size={14} aria-hidden="true" />
                              Cancel
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-muted">
                          <span>Press Enter to save or Escape to cancel</span>
                          <span className="tabular">
                            {editName.trim().length}/{MAX_NAME_LENGTH}
                          </span>
                        </div>
                        {editError && (
                          <p role="alert" className="text-xs font-semibold text-[var(--accent-hover)]">
                            {editError}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 space-y-0.5">
                          <div className="break-words text-sm font-semibold text-ink">
                            {item.name}
                          </div>
                          <div className="text-[11px] leading-snug text-muted tabular">
                            {formatComparisonMeta(item.state)} · saved {item.savedAt.slice(0, 10)}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 sm:shrink-0">
                          <button
                            type="button"
                            aria-label={`Load ${item.name}`}
                            onClick={() => onLoad(item)}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-teal px-3 text-xs font-semibold text-white transition-colors hover:bg-teal-dark"
                          >
                            <FolderOpen size={14} aria-hidden="true" />
                            Load
                          </button>
                          <button
                            type="button"
                            aria-label={`Rename ${item.name}`}
                            onClick={() => startRename(item)}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 text-xs font-semibold text-ink transition-colors hover:bg-bg"
                          >
                            <Pencil size={13} aria-hidden="true" />
                            Rename
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${item.name}`}
                            onClick={() => onDelete(item.id)}
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-card px-2.5 text-xs font-semibold text-muted transition-colors hover:bg-bg hover:text-ink"
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            <span className="sm:sr-only">Delete</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </Modal>
  );
}
