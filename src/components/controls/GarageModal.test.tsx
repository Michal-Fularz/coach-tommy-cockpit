// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ComparisonState, SavedComparison } from '../../core/types';
import { createDefaultScenario, createGenericSetup } from '../../data/defaultScenario';
import { GarageModal, suggestComparisonName } from './GarageModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function setNativeValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function findButton(root: HTMLElement, textOrRegex: string | RegExp): HTMLButtonElement {
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button'));
  const found = buttons.find((button) => {
    const text = (button.textContent ?? '').trim();
    const aria = button.getAttribute('aria-label') ?? '';
    return typeof textOrRegex === 'string'
      ? text === textOrRegex || aria === textOrRegex
      : textOrRegex.test(text) || textOrRegex.test(aria);
  });
  if (!found) {
    throw new Error(`Button not found: ${String(textOrRegex)}`);
  }
  return found;
}

function makeTwoBikeState(): ComparisonState {
  const base = createDefaultScenario();
  return {
    ...base,
    setups: [...base.setups, { ...createGenericSetup('C'), label: 'Fuji Jari 56' }],
    frames: {
      bike1: { name: 'Terrel CF M', stackMm: 583, reachMm: 405 },
      bike2: { name: 'Fuji Jari 56', stackMm: 592, reachMm: 379, htaDeg: 72 },
    },
  };
}

describe('GarageModal', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  afterEach(() => {
    if (root) {
      act(() => root?.unmount());
    }
    container?.remove();
    container = null;
    root = null;
  });

  function mountModal(props?: Partial<Parameters<typeof GarageModal>[0]>) {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    const onClose = vi.fn();
    const onSaveCurrent = vi.fn();
    const onLoad = vi.fn();
    const onRename = vi.fn();
    const onDelete = vi.fn();

    const defaultProps: Parameters<typeof GarageModal>[0] = {
      open: true,
      onClose,
      savedComparisons: [],
      canSave: true,
      currentState: createDefaultScenario(),
      onSaveCurrent,
      onLoad,
      onRename,
      onDelete,
      ...props,
    };

    act(() => {
      root?.render(<GarageModal {...defaultProps} />);
    });

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    if (!dialog) throw new Error('GarageModal dialog not mounted');
    return { dialog, onClose, onSaveCurrent, onLoad, onRename, onDelete };
  }

  it('suggests concise names for single-bike and two-bike states', () => {
    expect(suggestComparisonName(createDefaultScenario())).toContain('90/−6° vs 100/−17°');
    expect(suggestComparisonName(makeTwoBikeState())).toBe('Terrel CF M vs Fuji Jari 56');
  });

  it('renders empty state copy and validates + saves the current comparison', () => {
    const { dialog, onSaveCurrent } = mountModal();
    expect(dialog.textContent).toContain('Your garage stand is empty.');

    const input = dialog.querySelector<HTMLInputElement>('#garage-save-name');
    expect(input).not.toBeNull();
    expect(input!.value.length).toBeGreaterThan(0);

    // Reject blank name
    act(() => setNativeValue(input!, '   '));
    act(() => findButton(dialog, 'Save').click());
    expect(dialog.querySelector('[role="alert"]')?.textContent).toContain('short name');
    expect(onSaveCurrent).not.toHaveBeenCalled();

    // Reject name over 60 chars
    act(() => setNativeValue(input!, 'x'.repeat(61)));
    act(() => findButton(dialog, 'Save').click());
    expect(dialog.querySelector('[role="alert"]')?.textContent).toContain('60 characters');
    expect(onSaveCurrent).not.toHaveBeenCalled();

    // Save trimmed valid name
    act(() => setNativeValue(input!, '  My Terrel setup  '));
    act(() => findButton(dialog, 'Save').click());
    expect(onSaveCurrent).toHaveBeenCalledTimes(1);
    expect(onSaveCurrent).toHaveBeenCalledWith('My Terrel setup');
  });

  it('sorts saved items newest first, displays metadata, and supports load, rename, cancel, and delete', () => {
    const older: SavedComparison = {
      id: 'comp-older',
      name: 'Older stem test',
      savedAt: '2027-01-01T08:00:00.000Z',
      state: createDefaultScenario(),
    };
    const newer: SavedComparison = {
      id: 'comp-newer',
      name: 'Two-bike shootout',
      savedAt: '2027-01-02T09:00:00.000Z',
      state: makeTwoBikeState(),
    };

    const { dialog, onClose, onLoad, onRename, onDelete } = mountModal({
      savedComparisons: [older, newer],
      canSave: false,
      currentState: undefined,
    });

    // Save form hidden when canSave is false
    expect(dialog.querySelector('#garage-save-name')).toBeNull();

    // Sorted newest first
    const items = Array.from(dialog.querySelectorAll('li'));
    expect(items).toHaveLength(2);
    expect(items[0]?.textContent).toContain('Two-bike shootout');
    expect(items[0]?.textContent).toContain('2 bikes · BB-aligned');
    expect(items[0]?.textContent).toContain('saved 2027-01-02');
    expect(items[1]?.textContent).toContain('Older stem test');
    expect(items[1]?.textContent).toContain('70.5° HTA');

    // Load
    act(() => findButton(dialog, 'Load Two-bike shootout').click());
    expect(onLoad).toHaveBeenCalledWith(newer);

    // Rename -> Escape cancels inline edit WITHOUT closing the modal
    act(() => findButton(dialog, 'Rename Older stem test').click());
    const editInput = dialog.querySelector<HTMLInputElement>(
      'input[aria-label="Edit name for Older stem test"]',
    );
    expect(editInput).not.toBeNull();
    act(() => {
      editInput!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(onRename).not.toHaveBeenCalled();
    expect(dialog.querySelector('input[aria-label="Edit name for Older stem test"]')).toBeNull();

    // Rename -> Cancel button cancels inline edit
    act(() => findButton(dialog, 'Rename Older stem test').click());
    act(() => findButton(dialog, 'Cancel').click());
    expect(onRename).not.toHaveBeenCalled();

    // Rename -> validation + Enter saves trimmed name
    act(() => findButton(dialog, 'Rename Older stem test').click());
    const renameInput = dialog.querySelector<HTMLInputElement>(
      'input[aria-label="Edit name for Older stem test"]',
    );
    act(() => setNativeValue(renameInput!, '   '));
    act(() => findButton(dialog, 'Save').click());
    expect(dialog.querySelector('[role="alert"]')?.textContent).toContain('short name');
    expect(onRename).not.toHaveBeenCalled();

    act(() => setNativeValue(renameInput!, '  Gravel race cockpit  '));
    act(() => {
      renameInput!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(onRename).toHaveBeenCalledWith('comp-older', 'Gravel race cockpit');

    // Delete
    act(() => findButton(dialog, 'Delete Two-bike shootout').click());
    expect(onDelete).toHaveBeenCalledWith('comp-newer');
  });
});
