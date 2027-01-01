// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TopSweepControl } from './TopSweepControl';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function setNativeValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('TopSweepControl', () => {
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
        root?.render(<TopSweepControl value={nextValue} onChange={onChange} />);
      });
    };
    rerender(initialValue);

    const getElements = () => {
      const group = container?.querySelector<HTMLElement>('[role="group"]');
      const buttons = Array.from(group?.querySelectorAll<HTMLButtonElement>('button') ?? []);
      const backBtn = buttons.find((b) => b.textContent?.trim() === 'Back');
      const forwardBtn = buttons.find((b) => b.textContent?.trim() === 'Forward');
      const input = container?.querySelector<HTMLInputElement>('input[aria-label="Sweep angle"]');
      const slider = container?.querySelector<HTMLInputElement>(
        'input[type="range"][aria-label="Sweep angle slider"]',
      );
      const plus = container?.querySelector<HTMLButtonElement>(
        'button[aria-label="Increase Sweep angle"]',
      );
      const minus = container?.querySelector<HTMLButtonElement>(
        'button[aria-label="Decrease Sweep angle"]',
      );
      if (!group || !backBtn || !forwardBtn || !input || !slider || !plus || !minus) {
        throw new Error('missing TopSweepControl elements');
      }
      return { group, backBtn, forwardBtn, input, slider, plus, minus };
    };

    return { onChange, rerender, getElements };
  }

  it('renders Top sweep toggle group with unsigned angle input and word readout', () => {
    const { rerender, getElements } = render(0);
    const first = getElements();
    const labelId = first.group.getAttribute('aria-labelledby');
    expect(labelId).toBeTruthy();
    expect(document.getElementById(labelId!)?.textContent?.trim()).toBe('Top sweep');
    expect(container?.textContent).toContain('Straight (0°)');
    expect(first.backBtn.getAttribute('aria-pressed')).toBe('true');
    expect(first.forwardBtn.getAttribute('aria-pressed')).toBe('false');
    expect(first.input.value).toBe('0');

    rerender(3);
    expect(container?.textContent).toContain('3° back');
    expect(getElements().input.value).toBe('3');

    rerender(-4);
    const fwd = getElements();
    expect(container?.textContent).toContain('4° forward');
    expect(fwd.forwardBtn.getAttribute('aria-pressed')).toBe('true');
    expect(fwd.backBtn.getAttribute('aria-pressed')).toBe('false');
    expect(fwd.input.value).toBe('4');
  });

  it('remembers Forward at 0° without emitting onChange, then steps up to -0.5°', () => {
    const { onChange, getElements } = render(0);
    const { forwardBtn, plus } = getElements();

    act(() => forwardBtn.click());
    expect(onChange).not.toHaveBeenCalled();
    expect(getElements().forwardBtn.getAttribute('aria-pressed')).toBe('true');

    act(() => plus.click());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(-0.5);
  });

  it('normalizes stepping -0.5° down to positive 0 and keeps Forward active for the next +', () => {
    const { onChange, rerender, getElements } = render(-0.5);
    act(() => getElements().minus.click());
    expect(onChange).toHaveBeenCalledTimes(1);
    const emittedZero = onChange.mock.calls[0]?.[0];
    expect(Object.is(emittedZero, 0)).toBe(true);

    rerender(0);
    expect(getElements().forwardBtn.getAttribute('aria-pressed')).toBe('true');
    act(() => getElements().plus.click());
    expect(onChange).toHaveBeenLastCalledWith(-0.5);
  });

  it('clamps Back 12° -> Forward to -10°, ignores redundant active clicks, and disables + at max', () => {
    const { onChange, rerender, getElements } = render(12);
    act(() => getElements().backBtn.click());
    expect(onChange).not.toHaveBeenCalled();

    act(() => getElements().forwardBtn.click());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(-10);

    rerender(-10);
    expect(getElements().plus.disabled).toBe(true);
    act(() => getElements().forwardBtn.click());
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('supports Forward -> Back flip, typed input, Escape revert, and slider changes', () => {
    const { onChange, getElements } = render(-4);
    const { backBtn, input, slider } = getElements();

    act(() => backBtn.click());
    expect(onChange).toHaveBeenLastCalledWith(4);

    // Still controlled at -4: typing 6 + Enter emits -6
    act(() => input.focus());
    act(() => setNativeValue(input, '6'));
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(onChange).toHaveBeenLastCalledWith(-6);

    // Escape reverts without emitting
    const callsBeforeEsc = onChange.mock.calls.length;
    act(() => input.focus());
    act(() => setNativeValue(input, '9'));
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(onChange).toHaveBeenCalledTimes(callsBeforeEsc);
    expect(getElements().input.value).toBe('4');

    // Slider change while on Forward emits negative magnitude
    act(() => {
      setNativeValue(slider, '7');
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(onChange).toHaveBeenLastCalledWith(-7);
  });

  it('syncs direction memory on external 3 -> -4 -> 0 updates so stepping up stays Forward', () => {
    const { onChange, rerender, getElements } = render(3);
    expect(getElements().backBtn.getAttribute('aria-pressed')).toBe('true');

    rerender(-4);
    expect(getElements().forwardBtn.getAttribute('aria-pressed')).toBe('true');

    rerender(0);
    expect(getElements().forwardBtn.getAttribute('aria-pressed')).toBe('true');
    act(() => getElements().plus.click());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(-0.5);
  });

  it('treats sub-0.05° imported values consistently as straight (0°) across header, toggle, and input', () => {
    const { onChange, getElements } = render(-0.04);
    const els = getElements();
    expect(container?.textContent).toContain('Straight (0°)');
    expect(els.backBtn.getAttribute('aria-pressed')).toBe('true');
    expect(els.forwardBtn.getAttribute('aria-pressed')).toBe('false');
    expect(els.input.value).toBe('0');
    act(() => els.backBtn.click());
    expect(onChange).not.toHaveBeenCalled();
  });
});
