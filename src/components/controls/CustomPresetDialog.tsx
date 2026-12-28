import { useEffect, useRef, useState } from 'react';
import { Modal } from '../layout/Modal';

export interface CustomPresetDialogProps {
  open: boolean;
  kind: 'handlebar' | 'stem';
  defaultName: string;
  onClose: () => void;
  onSave: (name: string) => void;
}

export function CustomPresetDialog({
  open,
  kind,
  defaultName,
  onClose,
  onSave,
}: CustomPresetDialogProps) {
  const [name, setName] = useState(defaultName);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setName(defaultName);
      setError(null);
    }
  }, [open, defaultName]);

  const submit = () => {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      setError('Give the preset a short name first.');
      inputRef.current?.focus();
      return;
    }
    if (trimmed.length > 60) {
      setError('Keep the preset name to 60 characters or fewer.');
      inputRef.current?.focus();
      return;
    }
    onSave(trimmed);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={kind === 'handlebar' ? 'Save handlebar preset' : 'Save stem preset'}
      eyebrow="My presets"
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border-strong bg-card px-3.5 text-xs font-semibold text-ink hover:bg-bg"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal px-3.5 text-xs font-semibold text-white hover:bg-teal-dark"
          >
            Save preset
          </button>
        </>
      }
    >
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label htmlFor="custom-preset-name" className="block text-xs font-semibold text-ink">
          Preset name
        </label>
        <input
          ref={inputRef}
          id="custom-preset-name"
          data-autofocus
          value={name}
          maxLength={80}
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError(null);
          }}
          placeholder="e.g. Gravel bar 40"
          className="min-h-[44px] w-full rounded-lg border border-border-strong bg-card px-3 text-sm text-ink outline-none focus:border-teal focus:ring-1 focus:ring-teal"
        />
        <div className="flex items-center justify-between text-[11px] text-muted">
          <span>Stored on this device only · max 60 characters</span>
          <span className="tabular">{name.trim().length}/60</span>
        </div>
        {error && (
          <p role="alert" className="text-xs font-semibold text-[var(--accent-hover)]">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
