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

  it('opens the ready-made Orbea Terra (2020) bar & stem swap example with exact verified deltas and forward-sweep UI', () => {
    const el = mountApp();
    act(() => {
      findButton(el, /Orbea Terra \(2020\) bar & stem swap/).click();
    });
    expect(el.querySelector('[aria-label="Blueprint stage"]')).not.toBeNull();
    expect(el.textContent).toContain('Orbea OC1 All Road 42');
    expect(el.textContent).toContain('PRO Discover Aero Carbon 40');
    expect(el.textContent).toContain('+16.3');
    expect(el.textContent).toContain('+1.8 mm');
    expect(el.textContent).toContain('+1.9 mm');
    expect(el.textContent).toContain('−20.0 mm');
    expect(el.textContent).toContain('+26.9');
    expect(el.textContent).toContain('−30.6');

    // Open Setup B handlebar picker modal and verify word-based forward sweep display, search, and TopSweepControl
    act(() => {
      findButton(el, 'Change Setup B handlebar').click();
    });
    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog!.textContent).toContain('4° forward sweep');

    const searchInput = dialog!.querySelector<HTMLInputElement>('input[placeholder*="Search handlebars"]');
    expect(searchInput).not.toBeNull();
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    act(() => {
      setter?.call(searchInput, 'forward sweep');
      searchInput!.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(dialog!.textContent).toContain('PRO Discover Aero Carbon 40');
    expect(dialog!.textContent).not.toContain('Zipp Service Course 70 XPLR 42');

    // One-word "backsweep" search also matches Coefficient RR 38 (12° back sweep)
    act(() => {
      setter?.call(searchInput, 'backsweep');
      searchInput!.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(dialog!.textContent).toContain('Coefficient RR 38');
    expect(dialog!.querySelector('button[aria-pressed="true"]')).toBeNull();

    act(() => {
      findButton(dialog!, /Customize handlebar numbers/).click();
    });
    const forwardBtn = findButton(dialog!, 'Forward');
    expect(forwardBtn.getAttribute('aria-pressed')).toBe('true');
    const sweepInput = dialog!.querySelector<HTMLInputElement>('input[aria-label="Sweep angle"]');
    expect(sweepInput?.value).toBe('4');

    // Close modal, enter Advanced mode, inspect Setup B (-4°), then switch to Setup A (0°)
    // and verify TopSweepControl does NOT leak Setup B's Forward direction onto straight Setup A.
    act(() => {
      findButton(dialog!, 'Done').click();
    });
    act(() => {
      findButton(el, 'Advanced mode').click();
    });
    const tabs = Array.from(el.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const tabA = tabs.find((tab) => tab.textContent?.includes('Current'));
    const tabB = tabs.find((tab) => tab.textContent?.includes('New'));
    if (!tabA || !tabB) throw new Error('missing setup tabs');

    act(() => tabB.click());
    const aside = el.querySelector('aside');
    if (!aside) throw new Error('missing advanced sidebar');
    act(() => {
      findButton(aside, /More bar geometry/).click();
    });
    expect(findButton(aside, 'Forward').getAttribute('aria-pressed')).toBe('true');

    act(() => tabA.click());
    expect(findButton(aside, 'Back').getAttribute('aria-pressed')).toBe('true');
    expect(findButton(aside, 'Forward').getAttribute('aria-pressed')).toBe('false');
    act(() => {
      findButton(aside, 'Increase Sweep angle').click();
    });
    expect(aside.textContent).toContain('0.5° back');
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

  it('adds a 2nd bike (TC7 Terrel vs Fuji Jari), edits frame to Accent Cyclone, and removes Bike 2 cleanly', () => {
    const el = mountApp();
    act(() => {
      findButton(el, /Propain Terrel CF M stem swap/).click();
    });

    // Single-bike mode: + Add 2nd bike present, no BB badge
    expect(el.textContent).not.toContain('Aligned at BB');
    act(() => {
      findButton(el, /Add 2nd bike/).click();
    });

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog).not.toBeNull();

    // Bike 1 pre-filled with Terrel (583/405/70.5), Bike 2 pre-filled with Fuji Jari (592/379/72).
    // Configure Bike 2 cockpit to TC7: stem 100 / -6 deg, bar PRO PLT Compact 38.
    act(() => {
      findButton(dialog!, '100').click();
      findButton(dialog!, '−6°').click();
    });
    act(() => {
      findButton(dialog!, 'Handlebar').click();
    });
    selectCatalogBar(dialog!, 'PRO PLT Compact 38');

    act(() => {
      findButton(dialog!, 'Add 2nd bike').click();
    });

    // Two-bike BB-aligned assertions
    expect(el.textContent).toContain('Aligned at BB');
    const sideSvg = el.querySelector('svg[aria-label*="Side blueprint view"]');
    expect(sideSvg?.getAttribute('aria-label')).toContain('aligned at bottom bracket');
    expect(el.textContent).toContain('A vs B vs C · 0.1 mm · setup − A (BB-aligned)');
    expect(el.textContent).toContain('B vs A');
    expect(el.textContent).toContain('C vs A');
    // TC7 exact deltas: B-A (+12.4 / -16.6) and C-A hoods (-9.7 / +9.1 / -40.0), drops (-60.1)
    expect(el.textContent).toContain('+12.4');
    expect(el.textContent).toContain('−16.6');
    expect(el.textContent).toContain('−9.7');
    expect(el.textContent).toContain('+9.1');
    expect(el.textContent).toContain('−40.0');
    expect(el.textContent).toContain('−60.1');

    // Coordinates accordion updates heading and shows BB coordinates + frame specs
    expect(el.textContent).toContain('Exact coordinates from bottom bracket');
    act(() => {
      findButton(el, /Exact coordinates from bottom bracket/).click();
    });
    expect(el.textContent).toContain('549.2');
    expect(el.textContent).toContain('539.5');
    expect(el.textContent).toContain('Stack 583 · Reach 405 mm · HTA 70.5°');
    expect(el.textContent).toContain('Stack 592 · Reach 379 mm · HTA 72°');

    // Edit Bike 2 frame to 2023 Accent Cyclone Disc (Size L) preset
    act(() => {
      findButton(el, 'Edit Bike 2 frame').click();
    });
    const frameDialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    expect(frameDialog).not.toBeNull();
    act(() => {
      findButton(frameDialog!, /2023 Accent Cyclone Disc/).click();
    });
    act(() => {
      findButton(frameDialog!, 'Save frame').click();
    });
    expect(el.textContent).toContain('2023 Accent Cyclone Disc (Size L)');
    expect(el.textContent).toContain('572 / 393 mm · 73.5°');

    // Remove Bike 2 cleanly back to single-bike mode
    act(() => {
      findButton(el, /Remove bike 2/).click();
    });
    expect(el.textContent).not.toContain('Aligned at BB');
    expect(el.textContent).toContain('Exact coordinates from head tube');
    expect(el.textContent).not.toContain('C vs A');
    expect(findButton(el, /Add 2nd bike/)).toBeDefined();
  });

  it('loads a #v=2 two-bike share URL directly into BB-aligned quiet compare', () => {
    window.history.replaceState(
      null,
      '',
      '/#v=2&f1=583,405,70.5&f2=592,379,72&n1=Terrel%20CF%20M&n2=Fuji%20Jari%2056&a=90,-6,10,10,40,420,cc,70,115,0,5,3&b=100,-17,10,10,40,420,cc,70,115,0,5,3&c=100,-6,10,10,40,380,cc,75,128,0,0,0',
    );
    const el = mountApp();
    expect(el.querySelector('[aria-label="Blueprint stage"]')).not.toBeNull();
    expect(el.textContent).toContain('Aligned at BB');
    expect(el.textContent).toContain('Terrel CF M');
    expect(el.textContent).toContain('Fuji Jari 56');
    expect(el.textContent).toContain('−9.7');
    expect(el.textContent).toContain('+9.1');
    expect(el.textContent).toContain('−60.1');
  });

  it('renders legacy 3-setup #v=1 URLs honestly as same-bike Option C and allows upgrading in-place', () => {
    window.history.replaceState(
      null,
      '',
      '/#v=1&hta=70.5&a=90,-6,10,10,40,420,cc,70,115,0,5,3&b=100,-17,10,10,40,420,cc,70,115,0,5,3&c=120,-6,10,10,40,400,cc,80,125,0,0,0',
    );
    const el = mountApp();
    expect(el.textContent).toContain('Option C');
    expect(el.textContent).not.toContain('Aligned at BB');
    expect(el.textContent).toContain('Add frames (compare as 2nd bike)');
    expect(el.textContent).toContain('Remove Option C');
    expect(el.textContent).toContain('Exact coordinates from head tube');

    // Upgrade legacy Option C in-place to Bike 2 preserving its 120 mm stem
    act(() => {
      findButton(el, /Add frames \(compare as 2nd bike\)/).click();
    });
    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog?.textContent).toContain('120 mm / −6°');
    // Pick Bike 1 preset and test Match Bike 1 frame shortcut on Bike 2
    act(() => {
      findButton(dialog!, /Propain Terrel CF/).click();
    });
    act(() => {
      findButton(dialog!, 'Match Bike 1 frame').click();
    });
    act(() => {
      findButton(dialog!, 'Apply frame alignment').click();
    });
    expect(el.textContent).toContain('Aligned at BB');
    expect(el.textContent).toContain('120 mm · −6° · 10 mm spacers');
  });

  it('leaves Bike 1 stack and reach blank for non-Terrel comparisons so wrong frame geometry is never silently applied', () => {
    const el = mountApp();
    act(() => {
      findButton(el, /Orbea Terra \(2020\) bar & stem swap/).click();
    });
    act(() => {
      findButton(el, /Add 2nd bike/).click();
    });
    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(findButton(dialog!, 'Add 2nd bike').disabled).toBe(true);
    const bike1Section = dialog!.querySelector<HTMLElement>('section[aria-label="Bike 1 frame"]');
    const inputs = bike1Section?.querySelectorAll<HTMLInputElement>('input[type="number"]');
    expect(inputs?.[0]?.value).toBe('');
    expect(inputs?.[1]?.value).toBe('');
    expect(inputs?.[2]?.value).toBe('71');
  });

  it('saves, persists across remount on EntryScreen, loads, renames, and deletes comparisons in My Garage', () => {
    const el = mountApp();
    // Fresh visit with empty garage does NOT show My Garage card on EntryScreen
    expect(el.querySelector('[aria-label="My Garage"]')).toBeNull();

    act(() => {
      findButton(el, /Propain Terrel CF M stem swap/).click();
    });

    // Open My Garage from SelectedSetupsBar and save current comparison
    act(() => {
      findButton(el, 'My Garage').click();
    });
    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog).not.toBeNull();
    const saveInput = dialog!.querySelector<HTMLInputElement>('#garage-save-name');
    expect(saveInput).not.toBeNull();
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    act(() => {
      setter?.call(saveInput, 'Terrel race build');
      saveInput!.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => {
      findButton(dialog!, 'Save current comparison').click();
    });
    expect(dialog!.textContent).toContain('Terrel race build');

    // Rename it inline
    act(() => {
      findButton(dialog!, 'Rename Terrel race build').click();
    });
    const renameInput = dialog!.querySelector<HTMLInputElement>(
      'input[aria-label="Edit name for Terrel race build"]',
    );
    expect(renameInput).not.toBeNull();
    act(() => {
      setter?.call(renameInput, 'Terrel 100/-17');
      renameInput!.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => {
      findButton(dialog!, 'Save name').click();
    });
    expect(dialog!.textContent).toContain('Terrel 100/-17');
    act(() => {
      findButton(dialog!, 'Close').click();
    });

    // Unmount and remount cleanly (simulating reload at Entry screen)
    act(() => root?.unmount());
    container?.remove();
    container = null;
    root = null;
    window.history.replaceState(null, '', '/');

    const reloaded = mountApp();
    const entryGarage = reloaded.querySelector<HTMLElement>('[aria-label="My Garage"]');
    expect(entryGarage).not.toBeNull();
    expect(entryGarage!.textContent).toContain('Terrel 100/-17');

    // One-tap load from Entry screen lands in Compare with saved deltas
    act(() => {
      findButton(entryGarage!, /Load saved comparison: Terrel 100\/-17/).click();
    });
    expect(reloaded.querySelector('[aria-label="Blueprint stage"]')).not.toBeNull();
    expect(reloaded.textContent).toContain('+12.4 mm');
    expect(reloaded.textContent).toContain('−16.6 mm');

    // Delete from My Garage modal
    act(() => {
      findButton(reloaded, /My Garage/).click();
    });
    const secondDialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    act(() => {
      findButton(secondDialog!, 'Delete Terrel 100/-17').click();
    });
    expect(secondDialog!.textContent).toContain('Your garage stand is empty.');
  });
});
