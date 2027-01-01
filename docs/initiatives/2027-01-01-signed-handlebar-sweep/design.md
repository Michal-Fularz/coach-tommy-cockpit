# Design: Signed Handlebar Top Sweep (Back & Forward Sweep)

> **Date:** 2027-01-01  
> **Status:** Implemented & locally verified (after dual plan review: `cmd` DeepSeek V4.1 Flash + `codex` GPT-6 Luna `xhigh`)  
> **Size:** Small change  
> **Scope:** Model forward-swept handlebar tops alongside backsweep (`10° forward` to `15° back`), with word-based controls/readouts, updated PRO Discover Aero Carbon 40 preset & Orbea Terra (2020) demo, and ground-truth kinematics verification.

---

## 1. Intent & Why

Today, Coach Tommy Cockpit restricts handlebar top sweep (`bar.backsweepDeg`) to `0°…15°` backsweep only. Drop handlebars with **forward-swept tops**—such as the **PRO Discover Aero Carbon 40** (`PRHA0584`, `4°` forward sweep) used in the built-in Orbea Terra (2020) demo—had to be approximated as `0°` with a caveat note.

Modelling signed top sweep lets riders see where the **tops** and **shoulders** actually land in Top and Side blueprint views and in the Delta table (for example, on the Orbea Terra swap, `Tops` moves `+16.3 mm` forward even though `Hoods` moves only `+1.8 mm`), while presenting sweep purely in **plain words** (`back` / `forward`) so riders never have to decode `+/−` signs.

---

## 2. Goals, Non-Goals & Constraints

### Goals
- Support signed top sweep from **`10°` forward to `15°` back** (`bar.backsweepDeg ∈ [−10, +15]`; `0.5°` UI increment, bounds-checked on URL/JSON import consistent with all other numeric fields in `src/core/validation.ts`).
- Never ask riders to interpret `+/−` signs for sweep: use a `Back` / `Forward` toggle + unsigned magnitude input, and format all chips, spec summaries, and Markdown readouts with words (`4° forward sweep`, `3° backsweep`, `0° sweep`).
- Preserve **100% backward compatibility** with existing `#v=1` / `#v=2` share URLs and JSON v1/v2 export bundles (no schema version bump).
- Update **PRO Discover Aero Carbon 40** (`−4°`) and the **Orbea Terra (2020)** demo + hand-verified `Tops` deltas, and audit all remaining catalog presets against official sources.
- Update `docs/04-kinematics-and-verification-spec.md` with signed sweep rules and ground-truth test **TC8** (historical v1.0 founding docs `01`/`03` remain untouched as v1.0 archive; `docs/04`, `docs/demos/orbea-terra-2020.md`, `docs/README.md`, and root `README.md` are kept current).

### Non-Goals
- No change to `Hoods` or `Drops` reach formulas (manufacturers including PRO measure handlebar reach from stem clamp centreline to hood apex).
- No change to plain-English `summarizeDelta()` rules (`summary.ts` reports `Hoods`, `Drops`, and clamp fallback).
- No modelling of aero top downslope, bar tilt, or separate drop outsweep (`V2-003`).
- No new catalog presets added in this change (audit existing 22 presets only).

### Constraints
- Keep Coach Tommy light technical-blueprint tokens (`docs/05-visual-direction.md`), ≥44 px touch targets, zero external fonts/scripts/runtime network calls, `hero.jpg` lazy-loaded in About only.
- Keep `src/core/` React/DOM-free and all trigonometry strictly inside `src/core/kinematics.ts` (`npm run check:purity`).
- Kebab-case filenames only; never touch `docs/*.docx` or commit `.commandcode/`.

---

## 3. Approaches Considered

| Approach | Summary | Trade-offs | Verdict |
|---|---|---|---|
| **A. Dedicated `TopSweepControl` (`Back` / `Forward` toggle + unsigned stepper)** | Keep `bar.backsweepDeg` signed internally (`+` back, `−` forward, `−10°…+15°`), and render a 2-button toggle group (`Back` \| `Forward`) paired with an unsigned `NumericStepper` (`0°–15°` back, `0°–10°` forward) plus word-formatted readouts everywhere. | Zero `+/−` ambiguity; `+` always increases angle in the chosen direction; mirrors existing `WidthModeControl` pattern; adds one small shared control (~90 lines). | **Chosen** |
| **B. Single signed `NumericStepper` (`−10°…+15°`) with word labels** | Reuse `NumericStepper` directly with a continuous signed slider and live word readout/chips. | Smallest diff and drags smoothly across zero, but the numeric input still shows `−4` and `+` shrinks a forward sweep—conflicting with avoiding `+/−` confusion. | **Rejected** |

---

## 4. Locked Design Details

### 4.1 Internal Sign Convention, Range & Kinematics
- **Field name stays `bar.backsweepDeg`** so `#v=1` / `#v=2` URLs (`urlCodec.ts` `NUMBER_RE` already accepts leading `-`) and JSON v1/v2 bundles stay lossless with zero migration. Normalize `-0` to `0` on decode (`urlCodec.ts` `parseNumber`) and reducer clamp (`comparison.ts` `clampValue`) so stored state stays canonical.
- **Sign convention:** `+` = backsweep (toward rider, shifts `shoulder` and `tops` in `−X`); `−` = forward sweep (away from rider, shifts `shoulder` and `tops` in `+X`); `0` = straight.
- **Range:** `RANGES.bar.backsweepDeg = { min: -10, max: 15, step: 0.5 }`.
  - **Step semantics:** `0.5°` is the UI stepper/slider increment; URL/JSON validation checks `[−10, +15]` finite bounds (matching `RANGES` behavior across all fields such as `4.6°` on Ritchey WCS VentureMax).
  - **Geometric safety invariant:** at the widest bar (`520 mm`, `u = 215 mm`) and shortest reach (`50 mm`), `215 · tan(10°) = 37.91 mm < 50 mm`, guaranteeing `X_shoulder < X_hoods` everywhere in the valid input domain (no backward-folding SVG bar path). Covers real-world forward-swept bars up to PRO Vibe Aero Carbon's `10°` forward sweep.
- **Formulas (`src/core/kinematics.ts`):** unchanged (`X_shoulder = X_clamp − u·tan(β)`, `X_tops = X_clamp − 0.6·u·tan(β)`, `X_hoods = X_clamp + R`). `TopViewSvg` traces `clamp → clampZoneEnd → shoulder → hoods → drops → dropTail`, `SideViewSvg` traces `clamp → shoulder → hoods → drops → dropTail`, and `FrontViewSvg` projects `(Z, −Y)` (unaffected by sweep); all three views render negative `β` cleanly without path changes.

### 4.2 Word-First UI & Formatters
- **`src/core/format.ts`:** round `backsweepDeg` to display precision (`0.1°`, matching `formatNumber`) before deciding sign so tiny off-grid values (`|deg| < 0.05`, e.g. `±0.04°`) format cleanly as zero rather than `"0° forward sweep"`:
  - `formatSweep(deg: number): string` → `3° backsweep`, `4° forward sweep`, `0° sweep`.
  - `formatSweepChip(deg: number): string` → `3° back sweep`, `4° forward sweep`, `0° straight`.
  - `formatSweepShort(deg: number): string` → `3° back`, `4° forward`, `Straight (0°)`.
- **`src/components/controls/TopSweepControl.tsx`:**
  - Header row: `Top sweep` label on the left and `formatSweepShort(value)` readout (`Straight (0°)` / `3° back` / `4° forward`) on the right.
  - `Back` | `Forward` toggle group (`role="group"`, `aria-labelledby` via `useId()`, `aria-pressed`, ≥44 px targets, teal active styling matching `WidthModeControl.tsx`).
  - Unsigned `NumericStepper` (`label="Sweep angle"`, `min={0}`, `max={direction === 'back' ? 15 : 10}`, `step={0.5}`, `unit="°"`).
  - **Direction-memory rules:** local `zeroDirection` state defaults to `'back'` (resets to `'back'` if the parent `CollapsibleSection` unmounts when collapsed at `0°`). Whenever a non-zero `value` arrives (from user input, preset apply, URL/import load, copy/swap, or reset), sync `zeroDirection` to that value's direction so stepping a forward-swept bar down to `0°` preserves `Forward` and the next `+` steps to `0.5° forward` (`-0.5`).
  - Switching `Back` → `Forward` on a value `> 10°` clamps cleanly to `10° forward` (`-10`). Clicking the already-active direction does not call `onChange`. Zero always emits positive `0` (never `-0`).
  - Used in both `SetupEditor.tsx` (*More bar geometry · Rise and top sweep*) and `PartPickers.tsx` (*Customize handlebar numbers*).
- **Readouts, Search & Copy:**
  - `PresetPicker.tsx`: show `formatSweepChip(bar.backsweepDeg)` when non-zero (e.g. `4° forward sweep`, `3° back sweep`) and include it in searchable text for catalog bars, integrated cockpits, and saved bars.
  - `PartPickers.tsx`: show non-zero sweep (`formatSweepChip`) in the selected-bar summary line, catalog handlebar rows, and saved user handlebar rows, and include it in search matching.
  - `markdown.ts`: use `formatSweep(bar.backsweepDeg)` (`3° backsweep` keeps the TC6 snapshot identical; `-4` emits `4° forward sweep`; `0` emits `0° sweep`).
  - `AboutDialog.tsx`: update both model assumption bullet (`top sweep (back or forward) shifts shoulders and tops only`) and catalog provenance note (`top sweep` instead of `backsweep`).

### 4.3 Catalog Audit & Orbea Terra (2020) Demo Update

All 16 handlebar and integrated-cockpit presets in `src/data/presets.ts` were audited against their published manufacturer/dealer specifications:

- **Updated (1 preset):**
  - `pro-discover-aero-carbon-40` (`PRHA0584`): `backsweepDeg: 0` → **`-4`** (`4°` forward sweep confirmed on PRO's official spec). Update `sourceNote` to reflect `4° forward sweep` is now modelled and only aero top downslope remains unmodelled.
- **Confirmed accurate, no change (15 presets):**
  - Non-zero backsweep already verified: `coefficient-rr-38` (`12°`), `zipp-service-course-70-xplr-42` (`3°`), `ritchey-wcs-venturemax-42` (`4.6°`).
  - Straight / `0°` or unpublished horizontal sweep: `deda-zero2-rhm-42` (`0°` sweep published), `acid-road-omne-5-120-36` (`0°` frontsweep published), `pro-discover-12-38` (`3°` is *outsweep*, tops are `0°`), `zipp-sl-80-race-38` (`0°` horizontal backsweep; slight aero down-sweep and `8°` outsweep unmodelled), `pro-plt-compact-38-2021`, `syncros-hb-r502-al2-360`, `deda-superzero-rs-alloy-38`, `fsa-energy-super-compact-38`, `specialized-hover-alloy-40`, `orbea-oc1-all-road-42`, `syncros-creston-ic-sl-x-420-100`, `deda-alanera-dcr-420-100`.

**Updated Orbea Terra (2020) hand-verified kinematics (`Setup B` with `−4°` forward sweep):**
- `shoulder(B)`: `(95.9786, 56.9016, 200.0000)` (`+10.8387 mm` forward of `clamp`; `B − A`: `ΔX +20.6549`, `ΔY +1.9081`, `ΔW −20.0000`)
- `tops(B)`: `(91.6432, 56.9016, 138.0000)` (`+6.5032 mm` forward of `clamp`)
- `Tops` delta (`B − A`): **`ΔX +16.3195`**, `ΔY +1.9081`, `ΔW −12.0000` *(previously `ΔX +9.8163`)*
- `Clamp`, `Hoods`, `Drops`, derived widths, and the plain-English summary are unchanged.

These values also become **TC8** in `docs/04-kinematics-and-verification-spec.md` and `src/core/kinematics.test.ts` (alongside a `−10°` forward boundary test verifying `X_shoulder < X_hoods` at `520 mm` width / `50 mm` reach).

---

## 5. Left to the Implementation Plan

- Exact test assertions across `kinematics.test.ts`, `format.test.ts`, `markdown.test.ts`, `urlCodec.test.ts`, `storage.test.ts`, `comparison.test.ts`, `svgHelpers.test.ts`, `presets.test.ts`, `defaultScenario.test.ts`, `TopSweepControl.test.tsx`, and `App.test.tsx`.
- Visual QA via `agent-browser` on the Orbea Terra (2020) demo at desktop (`1440×900`) and mobile (`390×844`) covering Top/Side/Front views, Fit/Cockpit bounds, `Tops` marker tooltip, and `TopSweepControl` in both `SetupEditor` and `PartPickers`.
