import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Check,
  ChevronDown,
  Compass,
  Copy,
  Download,
  FileText,
  Info,
  MoreHorizontal,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import { formatNumber } from '../../core/format';

const HTA_CHOICES: Array<{ value: number; label: string }> = [
  { value: 73, label: '73° Road' },
  { value: 72, label: '72° All-Road' },
  { value: 70.5, label: '70.5° Gravel' },
];

export interface AppHeaderProps {
  mode?: 'entry' | 'wizard' | 'compare';
  advancedMode?: boolean;
  isBbAligned?: boolean;
  savedCount?: number;
  htaDeg: number;
  onSetHta: (value: number) => void;
  onShare: () => void;
  onOpenGarage?: () => void;
  onStartWizard?: () => void;
  onToggleAdvanced?: () => void;
  onCopyAToB: () => void;
  onSwapAB: () => void;
  onCopyMarkdown: () => void;
  onExportJson: () => void;
  onImportFile: (file: File) => void;
  onResetDefault: () => void;
  onOpenAbout: () => void;
}

const menuItemClass =
  'flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-ink hover:bg-bg';

export function AppHeader({
  mode = 'compare',
  advancedMode = false,
  isBbAligned = false,
  savedCount = 0,
  htaDeg,
  onSetHta,
  onShare,
  onOpenGarage,
  onStartWizard,
  onToggleAdvanced,
  onCopyAToB,
  onSwapAB,
  onCopyMarkdown,
  onExportJson,
  onImportFile,
  onResetDefault,
  onOpenAbout,
}: AppHeaderProps) {
  const [htaOpen, setHtaOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const htaRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!htaOpen && !menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (htaOpen && htaRef.current && !htaRef.current.contains(event.target)) {
        setHtaOpen(false);
      }
      if (menuOpen && menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHtaOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [htaOpen, menuOpen]);

  const runMenuAction = (action: () => void) => {
    setMenuOpen(false);
    action();
  };

  return (
    <header className="mb-2.5 flex items-center gap-1.5 sm:mb-3 sm:gap-2">
      <img
        src={`${import.meta.env.BASE_URL}assets/icon.jpg`}
        alt="Coach Tommy Random"
        width={36}
        height={36}
        className="h-8 w-8 shrink-0 rounded-full border border-border object-cover sm:h-9 sm:w-9"
      />
      <div className="min-w-0 flex-1">
        <p className="eyebrow hidden text-[10px] leading-none text-muted sm:block">
          Coach Tommy
        </p>
        <h1 className="truncate text-[15px] font-semibold leading-tight text-teal-dark sm:text-lg">
          Coach Tommy Cockpit
        </h1>
      </div>

      {mode === 'compare' ? (
        <>
          <div ref={htaRef} className="relative">
            <button
              type="button"
              aria-haspopup="true"
              aria-expanded={htaOpen}
              aria-label={`${isBbAligned ? 'Bike 1 head tube angle' : 'Head tube angle'} ${formatNumber(htaDeg, 1)} degrees — open quick presets`}
              onClick={() => {
                setHtaOpen((prev) => !prev);
                setMenuOpen(false);
              }}
              className="inline-flex min-h-[44px] items-center gap-0.5 rounded-lg border border-border-strong bg-card px-2 text-xs font-semibold text-ink hover:bg-bg sm:gap-1 sm:px-2.5"
            >
              <span className="tabular">{formatNumber(htaDeg, 1)}°</span>
              <ChevronDown size={14} aria-hidden="true" />
            </button>
            {htaOpen && (
              <div className="absolute right-0 top-full z-40 mt-1 w-52 rounded-xl border border-border-strong bg-card p-2 shadow-lg">
                <div className="eyebrow px-2 pb-1 text-muted">
                  {isBbAligned ? 'Bike 1 head tube angle' : 'Head tube angle'}
                </div>
                {HTA_CHOICES.map((choice) => {
                  const active = Math.abs(htaDeg - choice.value) < 0.01;
                  return (
                    <button
                      key={choice.value}
                      type="button"
                      onClick={() => {
                        onSetHta(choice.value);
                        setHtaOpen(false);
                      }}
                      className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-2.5 text-left text-sm hover:bg-bg ${
                        active ? 'font-semibold text-teal-dark' : 'text-ink'
                      }`}
                    >
                      {choice.label}
                      {active && <Check size={15} className="text-teal" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onShare}
            aria-label="Share comparison link"
            title="Share comparison link"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-accent px-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            <Share2 size={16} aria-hidden="true" />
            <span className="hidden md:inline">Share</span>
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-haspopup="true"
              aria-expanded={menuOpen}
              aria-label="More actions"
              title="More actions"
              onClick={() => {
                setMenuOpen((prev) => !prev);
                setHtaOpen(false);
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border-strong bg-card text-ink hover:bg-bg"
            >
              <MoreHorizontal size={18} aria-hidden="true" />
            </button>
            {menuOpen && (
              <div
                role="menu"
                aria-label="More actions"
                className="absolute right-0 top-full z-40 mt-1 w-64 rounded-xl border border-border-strong bg-card p-2 shadow-lg"
              >
                {onOpenGarage && (
                  <button
                    type="button"
                    role="menuitem"
                    className={menuItemClass}
                    onClick={() => runMenuAction(onOpenGarage)}
                  >
                    <Bookmark size={16} aria-hidden="true" />
                    <span className="flex-1">My Garage</span>
                    {savedCount > 0 && (
                      <span className="rounded-full bg-[var(--setup-a-soft)] px-1.5 py-px text-[11px] font-semibold tabular text-teal-dark">
                        {savedCount}
                      </span>
                    )}
                  </button>
                )}
                {onStartWizard && (
                  <button
                    type="button"
                    role="menuitem"
                    className={menuItemClass}
                    onClick={() => runMenuAction(onStartWizard)}
                  >
                    <Compass size={16} aria-hidden="true" /> Guided wizard
                  </button>
                )}
                {onToggleAdvanced && (
                  <button
                    type="button"
                    role="menuitem"
                    className={menuItemClass}
                    onClick={() => runMenuAction(onToggleAdvanced)}
                  >
                    <SlidersHorizontal size={16} aria-hidden="true" />{' '}
                    {advancedMode ? 'Switch to simple view' : 'Advanced mode (sliders)'}
                  </button>
                )}
                {(onOpenGarage || onStartWizard || onToggleAdvanced) && (
                  <div className="my-1 border-t border-border" />
                )}
                <button
                  type="button"
                  role="menuitem"
                  className={menuItemClass}
                  onClick={() => runMenuAction(onCopyAToB)}
                >
                  <Copy size={16} aria-hidden="true" /> Copy A → B
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={menuItemClass}
                  onClick={() => runMenuAction(onSwapAB)}
                >
                  <ArrowLeftRight size={16} aria-hidden="true" /> Swap A ↔ B
                </button>
                <div className="my-1 border-t border-border" />
                <button
                  type="button"
                  role="menuitem"
                  className={menuItemClass}
                  onClick={() => runMenuAction(onCopyMarkdown)}
                >
                  <FileText size={16} aria-hidden="true" /> Copy Markdown table
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={menuItemClass}
                  onClick={() => runMenuAction(onExportJson)}
                >
                  <Download size={16} aria-hidden="true" /> Export JSON
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={menuItemClass}
                  onClick={() => runMenuAction(() => fileInputRef.current?.click())}
                >
                  <Upload size={16} aria-hidden="true" /> Import JSON
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={menuItemClass}
                  onClick={() => runMenuAction(onResetDefault)}
                >
                  <RotateCcw size={16} aria-hidden="true" /> Reset default
                </button>
                <div className="my-1 border-t border-border" />
                <button
                  type="button"
                  role="menuitem"
                  className={menuItemClass}
                  onClick={() => runMenuAction(onOpenAbout)}
                >
                  <Info size={16} aria-hidden="true" /> About &amp; help
                </button>
              </div>
            )}
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={onOpenAbout}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 text-xs font-semibold text-ink hover:bg-bg"
        >
          <Info size={15} aria-hidden="true" />
          About
        </button>
      )}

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
    </header>
  );
}
