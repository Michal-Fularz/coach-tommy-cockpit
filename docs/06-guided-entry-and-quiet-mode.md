# 06 — Guided Entry, 4-Step Wizard & Quiet Full-Width Compare (v1.0.1 UX)

> **Status:** approved 2027-01-01 (Approach A). Implemented on `feat/guided-wizard-and-quiet-mode` on top of shipped v1.0.
> **Scope guardrail:** UX & progressive-disclosure refinement only. Pure `src/core/` kinematics, TC1–TC6 ground-truth tests, `#v=1` share URL codec, `localStorage`/JSON bundle schema, and Coach Tommy light-blueprint visual tokens (`docs/05`) remain unchanged. No v1.1/v2.0 domain features are pulled in.

## 1. Problem & Goal

v1.0 shipped with all ~70 controls (`SetupEditor` steppers, sliders, chips, duplicated HTA) visible immediately alongside the blueprint. For new or casual visitors, landing directly on that full control wall makes it hard to know where to start.

**Goal:** keep every bit of v1.0's geometry power and precision, while making the default experience calm, guided, and focused on what the user selected:

1. **Clean Entry Screen** on a fresh visit (no `#v=1` share hash): two clear paths — **Start guided comparison** (4-step wizard) or **Open ready-made example** (Propain Terrel CF M stem swap, leaving room for named/saved setups in v1.1), plus quiet links for **Open Expert mode** and **Import JSON**.
2. **Guided 4-Step Wizard:**
   - **Step 1 — Setup A · Stem:** standard stem matrix (`50–110 mm` step 10 × `−17° / −6° / +6° / +17°`), spacer quick chips (`0 / 5 / 10 / 15 / 20 / 30 / 40 mm`, default `10 mm`), plus collapsible *Branded & saved stems* and *Custom stem numbers*.
   - **Step 2 — Setup A · Handlebar:** searchable curated handlebars + saved user bars + integrated cockpits (clearly badged `Integ`), plus collapsible *Custom handlebar numbers*.
   - **Step 3 — Setup B · What are you changing?:** starts cloned from Setup A with three quick modes (*Swap stem only*, *Swap handlebar only*, *Swap both*) so unchanged parts never need re-selecting.
   - **Step 4 — Bike Head Tube Angle:** defaults to **`70.5° Gravel`** with a plain-English explanation of why HTA affects spacer/stem geometry, quick choices (`70.5° Gravel`, `72° All-Road`, `73° Road`), and collapsible custom HTA entry.
3. **Quiet Full-Width Result View (default in Compare):**
   - Desktop uses the **full container width** (no 390 px slider sidebar by default), giving the blueprint stage maximum real estate.
   - A compact **Selected Setups bar** displays only the chosen stem and handlebar per setup (with one-click **Change** modals reusing the same part pickers + collapsible custom numbers), a **Guided wizard** trigger, and an explicit **Advanced mode** toggle.
   - Enabling **Advanced mode** reveals the full `SetupEditor` sidebar (desktop) / panel (mobile) with all sliders, steppers, chips, Copy A→B, Swap, Add Option C, dust cap, clamp stack, and custom preset saving.

## 2. Invariants & Edge Cases

- **Shared URLs (`#v=1&...`):** valid hash bypasses the Entry screen and opens directly into Quiet Compare with the decoded state. Malformed hashes fall back to the default Terrel scenario with the existing non-blocking toast and land in Quiet Compare so the user sees the notice and fallback.
- **URL sync:** `useUrlSync` only writes `#v=1&...` while in `'compare'` mode so navigating Entry/Wizard does not prematurely mutate the address bar.
- **Header chrome:** in `'entry'` and `'wizard'`, comparison-specific header controls (`HTA` pill, `Share`) are hidden; brand avatar/title and `About` remain accessible.
- **Assets & network:** zero external fonts/scripts or runtime network calls; `hero.jpg` remains lazy-loaded only in `AboutDialog`.
- **Standard stems vs. curated catalog:** the generic standard stem grid (`50–110 mm` × `±6° / ±17°`, nominal `40 mm` clamp stack) lives in `src/data/standardStems.ts`, separate from `CATALOG_PRESETS` so manufacturer provenance rules in `presets.test.ts` remain strictly enforced.
- **Accessibility & responsiveness:** all interactive targets ≥44×44 px, focus rings intact, modals trap focus and close on Escape, zero horizontal overflow at `360 px` and `390×844`.

## 3. Acceptance Checklist

- [x] Fresh visit (no hash) opens the Entry screen with zero sliders/clutter and no `hero.jpg` request.
- [x] Valid `#v=1` URL opens Quiet Compare directly with decoded setups; malformed hash falls back to TC6 default with toast.
- [x] Completing the 4-step wizard (including spacer chips, Setup B swap mode, and Step 4 HTA defaulting to `70.5° Gravel` with explanation) lands in Quiet Compare showing exact chosen parts and deltas.
- [x] Quiet Compare on desktop (`1440×900`) uses full container width (`1408 px` stage, no sidebar); clicking **Change** on a setup's Stem or Handlebar opens the focused part picker (with expandable Custom numbers).
- [x] Toggling **Advanced mode** reveals the full `SetupEditor` controls (`1002 px` stage + `390 px` sidebar); toggling off restores the full-width quiet view.
- [x] Clicking **Open ready-made example** renders exact TC6 values (`+12.4 / −16.6`, `"Hoods move 12 mm longer and 17 mm lower."`).
- [x] Mobile (`390×844`) has zero horizontal overflow across Entry, Wizard, Quiet Compare, and Advanced mode.
- [x] `npm run typecheck`, `npm run check:purity`, `npm test` (177/177 across 12 files), and `npm run build` pass with zero warnings.

## 4. Blueprint & Readout Simplification (v1.0.2 follow-up)

- **Grid always on + grid-aligned scale bar:** removed the `Grid` toggle button; `computeScaleBar` snaps the scale bar (`50 mm` or `100 mm`) onto exact grid lines matching the active major/minor grid interval, with intermediate grid ticks so 1 scale bar always spans an exact integer number of grid squares.
- **Dimensions callouts removed:** removed the `Dimensions` toolbar toggle and floating `ΔX / ΔY / ΔW` callout boxes/arrows from the SVG views so the drawings stay clean (toolbar retains `Labels`, zoom `−/+`, `Fit all`, `Cockpit`).
- **Readout deduplication:** removed the redundant desktop `DeltaSummaryBar` directly below `KpiStrip`, kept `DeltaTable` (with `Derived widths per setup`) as the single visible table card, and collapsed raw head-tube `(X, Y, W)` coordinates (`SetupCards`) into a closed **"Exact coordinates from head tube"** accordion.
