// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function findButton(container: HTMLElement, textOrRegex: string | RegExp): HTMLButtonElement {
  const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button'));
  const found = buttons.find((button) => {
    const label = (button.textContent ?? '').trim();
    const aria = button.getAttribute('aria-label') ?? '';
    return typeof textOrRegex === 'string'
      ? label === textOrRegex || aria === textOrRegex
      : textOrRegex.test(label) || textOrRegex.test(aria);
  });
  if (!found) {
    throw new Error(`Button not found: ${String(textOrRegex)}`);
  }
  return found;
}

describe('App guided entry, 4-step wizard, and quiet compare flow', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('min-width: 1024px') || query.includes('min-width: 768px'),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    if (root) {
      act(() => root?.unmount());
    }
    container?.remove();
    container = null;
    root = null;
    window.history.replaceState(null, '', '/');
  });

  function mountApp() {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root?.render(<App />);
    });
    return container;
  }

  it('lands on the clean entry screen on a fresh visit without sliders or blueprint', () => {
    const el = mountApp();
    expect(el.textContent).toContain('Build step by step');
    expect(el.textContent).toContain('Open ready-made example');
    expect(el.querySelector('[aria-label="Blueprint stage"]')).toBeNull();
    expect(el.querySelector('[role="tabpanel"]')).toBeNull();
  });

  it('opens the ready-made Terrel example in full-width quiet mode and toggles Advanced mode', () => {
    const el = mountApp();
    act(() => {
      findButton(el, /Open ready-made example/).click();
    });
    expect(el.querySelector('[aria-label="Blueprint stage"]')).not.toBeNull();
    expect(el.textContent).toContain('Hoods move 12 mm longer and 17 mm lower.');
    // Quiet mode hides the full slider sidebar
    expect(el.querySelector('aside')).toBeNull();
    expect(el.querySelector('[role="tabpanel"]')).toBeNull();

    // Toggling Advanced mode reveals the full sidebar editor
    act(() => {
      findButton(el, 'Advanced mode').click();
    });
    expect(el.querySelector('aside')).not.toBeNull();
    expect(el.querySelector('[role="tabpanel"]')).not.toBeNull();

    // Hiding sliders restores full-width quiet mode
    act(() => {
      findButton(el, 'Hide sliders').click();
    });
    expect(el.querySelector('aside')).toBeNull();
  });

  it('completes the 4-step wizard with gravel HTA default and lands in quiet compare', () => {
    const el = mountApp();
    act(() => {
      findButton(el, /Build step by step/).click();
    });
    expect(el.textContent).toContain('Step 1 of 4');
    expect(el.textContent).toContain('Choose Setup A — Current stem');

    // Step 1: pick 90 mm, -6 deg, 10 mm spacers
    act(() => {
      findButton(el, '90').click();
      findButton(el, '−6°').click();
      findButton(el, '10 mm').click();
    });
    act(() => {
      findButton(el, 'Next').click();
    });

    // Step 2: Handlebar A (Zipp 70 XPLR 420 pre-selected by default)
    expect(el.textContent).toContain('Step 2 of 4');
    expect(el.textContent).toContain('Zipp Service Course 70 XPLR 420');
    act(() => {
      findButton(el, 'Next').click();
    });

    // Step 3: Setup B defaults to "Swap stem"; choose 100 mm, -17 deg
    expect(el.textContent).toContain('Step 3 of 4');
    act(() => {
      findButton(el, '100').click();
      findButton(el, '−17°').click();
    });
    act(() => {
      findButton(el, 'Next').click();
    });

    // Step 4: HTA defaults to 70.5 deg Gravel with explanation
    expect(el.textContent).toContain('Step 4 of 4');
    expect(el.textContent).toContain('Why head tube angle matters');
    expect(el.textContent).toContain('Gravel (default)');
    act(() => {
      findButton(el, 'See comparison').click();
    });

    // Lands in Quiet Compare with exact TC6 result and no slider sidebar
    expect(el.querySelector('[aria-label="Blueprint stage"]')).not.toBeNull();
    expect(el.textContent).toContain('Hoods move 12 mm longer and 17 mm lower.');
    expect(el.querySelector('aside')).toBeNull();
  });

  it('allows changing an individual part via modal in quiet mode without opening all sliders', () => {
    const el = mountApp();
    act(() => {
      findButton(el, /Open ready-made example/).click();
    });
    act(() => {
      findButton(el, 'Change Setup B stem').click();
    });
    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog).not.toBeNull();
    act(() => {
      findButton(dialog!, '110').click();
    });
    act(() => {
      findButton(dialog!, 'Done').click();
    });
    expect(el.textContent).toContain('Hoods move 22 mm longer and 16 mm lower.');
    expect(el.querySelector('aside')).toBeNull();
  });

  it('bypasses entry screen when loaded with a valid share URL hash', () => {
    window.history.replaceState(
      null,
      '',
      '/#v=1&hta=70.5&a=90,-6,10,10,40,420,cc,70,115,0,5,3&b=110,-17,10,10,40,420,cc,70,115,0,5,3',
    );
    const el = mountApp();
    expect(el.querySelector('[aria-label="Blueprint stage"]')).not.toBeNull();
    expect(el.textContent).toContain('Hoods move 22 mm longer and 16 mm lower.');
    expect(el.textContent).not.toContain('Start guided wizard');
    expect(el.querySelector('aside')).toBeNull();
  });

  it('falls back to quiet compare with a toast on a malformed share hash', () => {
    window.history.replaceState(null, '', '/#v=1&hta=999&a=bad');
    const el = mountApp();
    expect(el.querySelector('[aria-label="Blueprint stage"]')).not.toBeNull();
    expect(el.textContent).toContain('Hoods move 12 mm longer and 17 mm lower.');
    expect(el.querySelector('[role="status"]')?.textContent).toContain(
      "That shared link couldn't be read",
    );
  });
});
