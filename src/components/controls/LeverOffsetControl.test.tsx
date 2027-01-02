// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LeverOffsetControl } from './LeverOffsetControl';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('LeverOffsetControl', () => {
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

  function render(initialValue = 0) {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    const onChange = vi.fn();

    const rerender = (nextValue: number) => {
      act(() => {
        root?.render(<LeverOffsetControl value={nextValue} onChange={onChange} />);
      });
    };
    rerender(initialValue);

    const getPresetButtons = () =>
      Array.from(
        container?.querySelectorAll<HTMLButtonElement>(
          '[aria-label="Lever hood reach offset presets"] button',
        ) ?? [],
      );

    return { onChange, rerender, getPresetButtons };
  }

  it('renders all 5 lever presets with bare tube selected by default', () => {
    const { getPresetButtons } = render(0);
    const buttons = getPresetButtons();
    expect(buttons).toHaveLength(5);
    expect(buttons[0]?.getAttribute('aria-pressed')).toBe('true');
    expect(buttons[0]?.textContent).toContain('Off (bare)');
    expect(container?.textContent).toContain('Bare tube (off)');
    expect(container?.querySelector('a[href]')).toBeNull();
  });

  it('emits preset offsets when clicked and displays provenance + estimate text for non-bare presets', () => {
    const { onChange, rerender, getPresetButtons } = render(0);
    const sramButton = getPresetButtons().find((btn) => btn.textContent?.includes('SRAM AXS'));
    expect(sramButton).toBeDefined();

    act(() => sramButton?.click());
    expect(onChange).toHaveBeenCalledWith(15);

    rerender(15);
    const activeSram = getPresetButtons().find((btn) => btn.textContent?.includes('SRAM AXS'));
    expect(activeSram?.getAttribute('aria-pressed')).toBe('true');
    expect(container?.textContent).toContain('Estimate (+15 mm)');
    const link = container?.querySelector<HTMLAnchorElement>('a[href]');
    expect(link?.href).toBe('https://www.sram.com/en/sram/models/ed-red-e1');
    expect(container?.textContent).toContain('verified 2027-01-02');
  });

  it('supports custom non-preset offsets via the stepper and shows custom estimate note', () => {
    const { onChange, rerender, getPresetButtons } = render(10);
    for (const button of getPresetButtons()) {
      expect(button.getAttribute('aria-pressed')).toBe('false');
    }
    expect(container?.textContent).toContain('Estimate (+10 mm custom)');
    expect(container?.querySelector('a[href]')).toBeNull();

    const plus = container?.querySelector<HTMLButtonElement>(
      'button[aria-label="Increase Custom hood offset"]',
    );
    expect(plus).not.toBeNull();
    act(() => plus?.click());
    expect(onChange).toHaveBeenCalledWith(11);

    rerender(0);
    expect(getPresetButtons()[0]?.getAttribute('aria-pressed')).toBe('true');
  });
});
