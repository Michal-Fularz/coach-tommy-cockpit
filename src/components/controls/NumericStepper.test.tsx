// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NumericStepper } from './NumericStepper';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function setNativeValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('NumericStepper', () => {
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

  function render(value = 90) {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    const onChange = vi.fn();
    const renderStepper = (nextValue: number) => {
      act(() => {
        root?.render(
          <NumericStepper
            label="Stem length"
            unit="mm"
            value={nextValue}
            min={40}
            max={150}
            step={5}
            onChange={onChange}
          />,
        );
      });
    };
    renderStepper(value);
    const input = container.querySelector<HTMLInputElement>('input[aria-label="Stem length"]');
    if (!input) throw new Error('missing numeric input');
    return { input, onChange, renderStepper };
  }

  it('commits typed value once on Enter', () => {
    const { input, onChange } = render(90);
    act(() => input.focus());
    act(() => setNativeValue(input, '120'));
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(120);
    expect(input.value).toBe('120');
  });

  it('reverts typed value on Escape without committing or calling onChange', () => {
    const { input, onChange } = render(90);
    act(() => input.focus());
    act(() => setNativeValue(input, '120'));
    expect(input.value).toBe('120');
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe('90');
  });

  it('commits clamped value on blur', () => {
    const { input, onChange } = render(90);
    act(() => input.focus());
    act(() => setNativeValue(input, '999'));
    act(() => input.blur());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(150);
    expect(input.value).toBe('150');
  });

  it('reverts invalid text silently on blur', () => {
    const { input, onChange } = render(90);
    act(() => input.focus());
    act(() => setNativeValue(input, 'abc'));
    act(() => input.blur());
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe('90');
  });

  it('steps with the plus button and clamps at the boundary', () => {
    const { onChange, renderStepper } = render(90);
    const plus = container?.querySelector<HTMLButtonElement>('button[aria-label="Increase Stem length"]');
    act(() => plus?.click());
    expect(onChange).toHaveBeenLastCalledWith(95);
    renderStepper(150);
    const plusAtMax = container?.querySelector<HTMLButtonElement>(
      'button[aria-label="Increase Stem length"]',
    );
    expect(plusAtMax?.disabled).toBe(true);
  });
});
