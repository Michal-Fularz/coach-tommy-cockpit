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

function selectCatalogBar(container: HTMLElement, barName: string) {
  const titleNode = Array.from(container.querySelectorAll<HTMLElement>('div')).find(
    (node) => node.children.length === 0 && node.textContent?.includes(barName),
  );
  const card = titleNode?.parentElement?.parentElement;
  const button = card?.querySelector<HTMLButtonElement>('button[aria-pressed]');
  if (!button) throw new Error(`Catalog bar select button not found for: ${barName}`);
  act(() => {
    button.click();
  });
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

  it('lands on the clean entry screen with minimal header chrome and no sliders', () => {
    const el = mountApp();
    expect(el.textContent).toContain('Build step by step');
    expect(el.textContent).toContain('Open ready-made example');
    expect(el.querySelector('[aria-label="Blueprint stage"]')).toBeNull();
    expect(el.querySelector('[role="tabpanel"]')).toBeNull();
    expect(el.querySelector('button[aria-label="Share comparison link"]')).toBeNull();
    expect(el.querySelector('button[aria-label*="Head tube angle"]')).toBeNull();
  });

  it('opens the ready-made Terrel example in full-width quiet mode with simplified toolbar and collapsed raw coordinates', () => {
    const el = mountApp();
    act(() => {
      findButton(el, /Propain Terrel CF M stem swap/).click();
    });
    expect(el.querySelector('[aria-label="Blueprint stage"]')).not.toBeNull();
    // KPI strip shows exact TC6 deltas without duplicate summary bar sentence
    expect(el.textContent).toContain('+12.4 mm');
    expect(el.textContent).toContain('−16.6 mm');
    expect(el.textContent).not.toContain('Hoods move 12 mm longer and 17 mm lower.');
    // Toolbar drops Grid and Dimensions toggles while keeping Labels
    const toolbar = el.querySelector('[role="toolbar"]');
    expect(toolbar?.textContent).not.toContain('Grid');
    expect(toolbar?.textContent).not.toContain('Dimensions');
    expect(toolbar?.textContent).toContain('Labels');
    // Raw head-tube coordinates start collapsed and expand on click
    expect(el.textContent).toContain('Exact coordinates from head tube');
    expect(el.textContent).not.toContain('X (mm)');
    act(() => {
      findButton(el, /Exact coordinates from head tube/).click();
    });
    expect(el.textContent).toContain('X (mm)');
    expect(el.textContent).toContain('144.2');
    expect(el.textContent).toContain('156.6');

    expect(el.querySelector('aside')).toBeNull();
    expect(el.querySelector('[role="tabpanel"]')).toBeNull();

    act(() => {
      findButton(el, 'Advanced mode').click();
    });
    expect(el.querySelector('aside')).not.toBeNull();
    expect(el.querySelector('[role="tabpanel"]')).not.toBeNull();

    act(() => {
      findButton(el, 'Hide sliders').click();
    });
    expect(el.querySelector('aside')).toBeNull();
  });

  it('opens the ready-made Orbea Terra (2020) bar & stem swap example with exact verified deltas', () => {
    const el = mountApp();
    act(() => {
      findButton(el, /Orbea Terra \(2020\) bar & stem swap/).click();
    });
    expect(el.querySelector('[aria-label="Blueprint stage"]')).not.toBeNull();
    expect(el.textContent).toContain('Orbea OC1 All Road 42');
    expect(el.textContent).toContain('PRO Discover Aero Carbon 40');
    expect(el.textContent).toContain('+1.8 mm');
    expect(el.textContent).toContain('+1.9 mm');
    expect(el.textContent).toContain('−20.0 mm');
    expect(el.textContent).toContain('+26.9');
    expect(el.textContent).toContain('−30.6');
  });

  it('opens Expert mode directly from Entry with full sliders visible', () => {
    const el = mountApp();
    act(() => {
      findButton(el, /Open Expert mode/).click();
    });
    expect(el.querySelector('[aria-label="Blueprint stage"]')).not.toBeNull();
    expect(el.querySelector('aside')).not.toBeNull();
    expect(el.querySelector('[role="tabpanel"]')).not.toBeNull();
  });

  it('completes the 4-step wizard with non-default values, spacer chip, and HTA selection', () => {
    const el = mountApp();
    act(() => {
      findButton(el, /Build step by step/).click();
    });
    expect(el.textContent).toContain('Step 1 of 4');

    // Non-default Setup A: 80 mm, -6 deg, 20 mm spacers
    act(() => {
      findButton(el, '80').click();
      findButton(el, '−6°').click();
      findButton(el, '20 mm').click();
    });
    act(() => {
      findButton(el, 'Next').click();
    });

    // Step 2: pick PRO PLT Compact 38 (non-default bar)
    expect(el.textContent).toContain('Step 2 of 4');
    selectCatalogBar(el, 'PRO PLT Compact 38');
    act(() => {
      findButton(el, 'Next').click();
    });

    // Step 3: Swap stem to 110 mm, -17 deg, 10 mm spacers
    expect(el.textContent).toContain('Step 3 of 4');
    act(() => {
      findButton(el, '110').click();
      findButton(el, '−17°').click();
      findButton(el, '10 mm').click();
    });
    act(() => {
      findButton(el, 'Next').click();
    });

    // Step 4: defaults to 70.5 deg Gravel with explanation; switch to 72 deg All-Road
    expect(el.textContent).toContain('Step 4 of 4');
    expect(el.textContent).toContain('Why head tube angle matters');
    expect(el.textContent).toContain('Gravel (default)');
    act(() => {
      findButton(el, /72°/).click();
    });
    act(() => {
      findButton(el, 'See comparison').click();
    });

    expect(el.querySelector('[aria-label="Blueprint stage"]')).not.toBeNull();
    expect(el.querySelector('aside')).toBeNull();
    expect(el.textContent).toContain('80 mm · −6° · 20 mm spacers');
    expect(el.textContent).toContain('110 mm · −17° · 10 mm spacers');
    expect(el.textContent).toContain('PRO PLT Compact 38');
    expect(el.textContent).toContain('72°');
    expect(el.textContent).not.toContain('+12.4 mm');
  });

  it('keeps Setup B unchanged bar synced when Setup A bar is edited after touching Setup B', () => {
    const el = mountApp();
    act(() => {
      findButton(el, /Build step by step/).click();
    });
    act(() => findButton(el, 'Next').click()); // -> Step 2
    act(() => findButton(el, 'Next').click()); // -> Step 3 (Swap stem)

    // Edit B stem first
    act(() => {
      findButton(el, '110').click();
      findButton(el, '−17°').click();
    });

    // Go back to Step 2 and change Setup A bar
    act(() => findButton(el, 'Back').click());
    selectCatalogBar(el, 'PRO PLT Compact 38');

    // Jump straight to Step 4 and verify both A and B show PRO PLT Compact 38 while B keeps 110/-17
    act(() => findButton(el, '4. Head tube angle').click());
    expect(el.textContent).toContain('B · New: 110 mm / −17° (10 mm spacers) · PRO PLT Compact 38');
    act(() => findButton(el, 'See comparison').click());
    expect(el.textContent).toContain('+22.4 mm');
    expect(el.textContent).toContain('−16.2 mm');
    expect(el.textContent).toContain('Hood width0.0 mmunchanged');
  });

  it('keeps Setup B cloned from Setup A when jumping straight from Step 1 to Step 4 via progress pill', () => {
    const el = mountApp();
    act(() => findButton(el, /Build step by step/).click());
    act(() => {
      findButton(el, '100').click();
      findButton(el, '−17°').click();
      findButton(el, '30 mm').click();
    });
    act(() => findButton(el, '4. Head tube angle').click());
    expect(el.textContent).toContain('A · Current: 100 mm / −17° (30 mm spacers)');
    expect(el.textContent).toContain('B · New: 100 mm / −17° (30 mm spacers)');
  });

  it('supports Swap bar mode in Step 3 while keeping Setup A stem unchanged', () => {
    const el = mountApp();
    act(() => findButton(el, /Build step by step/).click());
    act(() => findButton(el, '80').click());
    act(() => findButton(el, 'Next').click()); // -> Step 2
    act(() => findButton(el, 'Next').click()); // -> Step 3
    act(() => findButton(el, 'Swap bar').click());
    selectCatalogBar(el, 'PRO PLT Compact 38');
    act(() => findButton(el, 'Next').click()); // -> Step 4
    expect(el.textContent).toContain('B · New: 80 mm / −6° (10 mm spacers) · PRO PLT Compact 38');
    act(() => findButton(el, 'See comparison').click());
    expect(el.textContent).toContain('−40.0 mm');
    expect(el.textContent).toContain('narrower');
  });

  it('returns to the active comparison when cancelling a wizard launched from Compare', () => {
    const el = mountApp();
    act(() => findButton(el, /Open ready-made example/).click());
    // Customize Setup B stem to 110 via modal so state differs from default
    act(() => findButton(el, 'Change Setup B stem').click());
    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    act(() => findButton(dialog!, '110').click());
    act(() => findButton(dialog!, 'Done').click());
    expect(el.textContent).toContain('+22.4 mm');
    expect(el.textContent).toContain('−16.2 mm');

    // Launch wizard from Compare, then cancel back to comparison
    act(() => findButton(el, 'Guided wizard').click());
    expect(el.textContent).toContain('Back to comparison');
    act(() => findButton(el, 'Back to comparison').click());

    // Active comparison is preserved without resetting
    expect(el.querySelector('[aria-label="Blueprint stage"]')).not.toBeNull();
    expect(el.textContent).toContain('+22.4 mm');
    expect(el.textContent).toContain('−16.2 mm');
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
    expect(el.textContent).toContain('+22.4 mm');
    expect(el.textContent).toContain('−16.2 mm');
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
    expect(el.textContent).toContain('+22.4 mm');
    expect(el.textContent).toContain('−16.2 mm');
    expect(el.textContent).not.toContain('Start guided wizard');
    expect(el.querySelector('aside')).toBeNull();
  });

  it('falls back to quiet compare with a toast on a malformed share hash', () => {
    window.history.replaceState(null, '', '/#v=1&hta=999&a=bad');
    const el = mountApp();
    expect(el.querySelector('[aria-label="Blueprint stage"]')).not.toBeNull();
    expect(el.textContent).toContain('+12.4 mm');
    expect(el.textContent).toContain('−16.6 mm');
    expect(el.querySelector('[role="status"]')?.textContent).toContain(
      "That shared link couldn't be read",
    );
  });
});
