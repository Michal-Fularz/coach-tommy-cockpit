# Initiative: Second Bike Comparison (Setup C, BB-Aligned Cockpits)

> **Date:** 2027-01-01  
> **Status:** Closed — implemented, peer-reviewed (`cmd` DeepSeek + `vibe` Mistral Nano), post-review nits resolved, and verified (see [`summary.md`](summary.md))  
> **Scope:** Cross-bike cockpit overlay (`A` before + `B` after on Bike 1, alongside Bike 2 as `C`) using Bottom Bracket alignment and cockpit-only orthographic views.

---

## 1. Intent & Why

Today, Coach Tommy Cockpit compares Setup `A` and Setup `B` (plus a hidden same-bike `Option C`) anchored at one shared head-tube top `(0, 0, 0)` with one shared head tube angle (`htaDeg`).

A core real-world use case is comparing a planned cockpit change on your current bike (`A → B`) against a **second bike** (`C`) whose fit you already know or are evaluating (for example, comparing a stem swap on a Propain Terrel CF M against a 2020 Fuji Jari Carbon 1.1 56 or a 2023 Accent Cyclone Disc L). Because two different frames place their head-tube tops at different `(Frame Reach, Frame Stack)` coordinates from the bottom bracket and use different head tube angles, overlaying their cockpits from a shared `(0, 0, 0)` head-tube top is misleading.

**Goal:** Turn Setup `C` into a full second-bike cockpit overlay that sits truthfully alongside Bike 1 (`A` and `B`) on all three orthographic charts — while keeping the default single-bike experience untouched (`A vs B`), keeping the charts cockpit-focused and readable on mobile, and expanding `DeltaTable` cleanly to `A vs B vs C` once Bike 2 is added.

---

## 2. Goals, Non-Goals & Constraints

### Goals
- **Truthful cross-bike cockpit overlays:** Align Bike 1 (`A`/`B`) and Bike 2 (`C`) at the **Bottom Bracket** using each bike's **Frame Stack**, **Frame Reach**, and **Head Tube Angle** (plus optional bike name).
- **Zero friction in single-bike mode:** Fresh visits, the 4-step wizard, and default `A vs B` comparisons continue to work with one shared HTA and zero frame stack/reach fields asked.
- **Mobile-first readability:** Keep all three orthographic views zoomed tightly to the cockpits (never shrinking the chart to show a 1,700 mm full bike).
- **Quiet UI & clean readouts:** Adding/editing Bike 2 is reachable from the quiet compare view without opening the slider wall; `DeltaTable` stays single `B vs A` in single-bike mode and expands cleanly to `A vs B vs C` (`B vs A` + `C vs A` columns and `A`/`B`/`C` derived widths) when Bike 2 is added.
- **Verified quick-pick bike frame presets + custom entry:** Ship 3 verified bike frame presets (**Propain Terrel CF M**, **2020 Fuji Jari Carbon 1.1 56**, **2023 Accent Cyclone Disc L**) with full provenance alongside custom `Name / Stack / Reach / HTA` entry.
- **100% backward compatibility:** Existing `#v=1` share URLs (including 2-setup and legacy 3-setup same-bike URLs) and `version: 1` JSON exports continue to load losslessly.

### Non-Goals (explicitly out of scope for this initiative)
- **No full-bike silhouette** (`V2-009` wheels, frame tubes, fork, saddle on the canvas) — on a 390 px phone, a full bike makes 10–15 mm cockpit deltas unreadable.
- **No `Ground + Rear Axle` alignment** and no extra frame/fork/wheel geometry inputs (BB drop, chainstay, fork A2C/offset, seat tube, tire size, saddle setback/height).
- **No 4th bike / multi-bike Garage** (`V2-002` beyond `A`/`B` + Bike 2 `C`).
- **No Reverse Fit Solver (`V11-001`), lever offsets (`V11-002`), or bar tilt/outsweep (`V2-003`).**

### Constraints (locked repo rules)
- Coach Tommy light technical-blueprint tokens (`docs/05-visual-direction.md`), no dark theme, no external fonts/scripts or runtime network calls, `hero.jpg` lazy-loaded in About only.
- `src/core/` remains React/DOM-free; all trigonometry lives strictly in `src/core/kinematics.ts` (`npm run check:purity`).
- Kebab-case filenames only; never touch `docs/*.docx` or commit `.commandcode/`.
- Explicit model assumption noted in UI/About: BB alignment compares hand positions relative to the rider's feet and assumes comparable saddle position relative to the BB on both bikes.

---

## 3. Approaches Considered

| Approach | Summary | Trade-offs | Verdict |
|---|---|---|---|
| **A. Full-bike geometry + `Ground + Rear Axle` + silhouette (`V2-001` + `V2-009`)** | Enter ~10–12 frame/fork/wheel/saddle specs per bike and draw full side-profile bikes overlaid. | Heavy data entry; tiny unreadable cockpit deltas on 390 px mobile; large rendering/maintenance scope. | **Rejected** — user explicitly wants cockpit-only charts that stay legible on mobile. |
| **B. 3-field BB-aligned Bike 2 (`Frame Stack`, `Frame Reach`, `HTA`) on cockpit-only charts** | Single-bike mode stays head-tube-anchored (`0, 0, 0`). Adding Bike 2 asks for `Name / Stack / Reach / HTA` for Bike 1 & Bike 2 plus Bike 2's cockpit, shifting all 3 orthographic views to BB alignment while keeping bounds fitted to the cockpits. | Minimal inputs (3 numbers per bike — published on every geometry chart); `B − A` deltas are mathematically invariant; crisp on mobile; assumes same saddle position relative to BB. | **Recommended & chosen** |
| **C. Keep `C` as same-bike-only Option C** | No frame fields; all 3 setups share one head-tube origin. | Simple, but cannot truthfully compare two different frames. | **Rejected** — user wants real cross-bike comparison. |

---

## 4. Locked Design & Architecture

> All user product decisions were locked on 2027-01-01; technical contracts below incorporate findings from the `cmd` (`deepseek/deepseek-v4-pro`) peer review.

### 4.1 Data Model & Single-Source-of-Truth Invariants (`src/core/types.ts`, `validation.ts`)

- **Version separation (no conflation):**
  - `ComparisonState.version` **remains `1` always** (`frames?: BikeFrames` is an optional field on v1 state).
  - Only the **URL hash** (`#v=1` vs `#v=2`) and the **JSON export envelope** (`ExportBundleV1 | ExportBundleV2`) carry version `2` when `frames` is active.
- **No duplicate Bike 1 HTA:**
  - Bike 1's head tube angle is **always** `state.htaDeg` (single source of truth; impossible to desync with `SET_HTA`, header HTA pill, or URL decode).
  - Bike 2 owns its own `htaDeg`:
    ```ts
    export interface PrimaryBikeFrame {
      name?: string;    // optional trimmed label, max 40 chars
      stackMm: number;  // 450–700 mm, step 1
      reachMm: number;  // 300–520 mm, step 1
    }

    export interface SecondaryBikeFrame extends PrimaryBikeFrame {
      htaDeg: number;   // reuses RANGES.htaDeg (65–76°, step 0.5)
    }

    export interface BikeFrames {
      bike1: PrimaryBikeFrame;   // shared by A & B; HTA = state.htaDeg
      bike2: SecondaryBikeFrame; // owned by C
    }

    export interface ComparisonState {
      version: 1;
      htaDeg: number;
      setups: CockpitSetup[];
      frames?: BikeFrames;       // present iff two-bike BB-aligned mode is active
    }
    ```
- **Ranges (`RANGES.frame`):**
  - `stackMm: { min: 450, max: 700, step: 1 }`
  - `reachMm: { min: 300, max: 520, step: 1 }`
  - HTA reuses existing `RANGES.htaDeg` (`65–76°`, step `0.5`).
- **Validation & cloning invariants:**
  - `isValidComparisonState` validates `frames` whenever `frames !== undefined` via `isValidBikeFrames` (finite numbers in range, optional `name` string trimmed length ≤ 40).
  - Invariant: if `frames !== undefined`, then `setups.length === 3` (with IDs `['A', 'B', 'C']`). If `frames === undefined`, `setups.length` may be `2` (standard single-bike) or `3` (legacy `#v=1` same-bike Option C).
  - `cloneState` (`src/state/comparison.ts`) and `cloneComparison` (`src/data/storage.ts`) deep-clone `frames` when present; `createDefaultScenario()` omits `frames`.

### 4.2 Kinematics & Single Derivation Path (`docs/04` + `src/core/kinematics.ts`)

- **Carry `origin` and `steererSegments` on `SetupKinematics`:**
  - `computeSetup(setup, htaDeg, originOffset = { x: 0, y: 0 })` computes every cockpit point (`steerer`, `clamp`, `clampZoneEnd`, `shoulder`, `tops`, `hoods`, `drops`, `dropTail`) AND `steererSegments` (`origin`, `dustEnd`, `spacersEnd`, `clampEnd`) starting from `(originOffset.x, originOffset.y, 0)` using `htaDeg`.
  - `computeSteererSegments(setup, htaDeg, originOffset = { x: 0, y: 0 })` stays exported (used internally by `computeSetup` and unit tests) so existing tests remain intact.
  - Because `SetupKinematics` now carries `steererSegments` directly, viewport renderers **never re-derive steerer geometry from a shared `htaDeg`** — eliminating the steerer/stem angle mismatch bug by construction and strengthening `check:purity`.
- **Single shared helper `computeComparisonKinematics(state: ComparisonState)`:**
  - Resolves each setup's `(htaDeg, originOffset)` in one place:
    - If `!state.frames`: all setups use `(state.htaDeg, { x: 0, y: 0 })`.
    - If `state.frames`: setups `A` and `B` use `(state.htaDeg, { x: bike1.reachMm, y: bike1.stackMm })`; setup `C` uses `(bike2.htaDeg, { x: bike2.reachMm, y: bike2.stackMm })`.
  - Used by `deriveComparison` (`src/state/comparison.ts`), `toMarkdown` (`src/core/markdown.ts`), and indirectly by `CockpitViewport` via `kinematics[]` — zero duplicated derivation logic.
- **Math invariance:**
  - `B − A` deltas are **mathematically identical** in single-bike and two-bike mode because Bike 1's `(reachMm, stackMm)` cancels out.
  - `C − A` gives exact millimetre differences in hand position from the Bottom Bracket.

#### Hand-verified Ground-Truth Test Case (`TC7` — to add to `docs/04` & `kinematics.test.ts`)

Reference case from `docs/05` Appendix B (hand-computed from the exact formulas):
- **Bike 1 (Terrel CF M):** `Stack 583`, `Reach 405`, `HTA 70.5°`, `dust 10`, `spacers 10`, `clamp 40`, Zipp Service Course 70 XPLR 420 (`420 hood-cc`, `70/115/0/5°/3°`).
  - `A`: stem `90 / −6°`
  - `B`: stem `100 / −17°`
- **Bike 2 (Fuji Jari 56):** `Stack 592`, `Reach 379`, `HTA 72.0°`, `dust 10`, `spacers 10`, `clamp 40`, stem `100 / −6°`, PRO PLT 380 (`380 hood-cc`, `75/128/0/0°/0°`).

| Output (from BB, mm) | Setup A (Bike 1) | Setup B (Bike 1) | Setup C (Bike 2) |
|---|---|---|---|
| `steerer` | `(391.6477, 620.7057)` | `(391.6477, 620.7057)` | `(366.6393, 630.0423)` |
| `clamp` | `(479.1610, 641.7157)` | `(491.5525, 625.0676)` | `(464.4541, 650.8334)` |
| `tops` | `(473.9726, 641.7157, 144.0000)` | `(486.3642, 625.0676, 144.0000)` | `(464.4541, 650.8334, 132.0000)` |
| `hoods` | `(549.1610, 641.7157, 210.0000)` | `(561.5525, 625.0676, 210.0000)` | `(539.4541, 650.8334, 190.0000)` |
| `drops` | `(519.1610, 526.7157, 220.0612)` | `(531.5525, 510.0676, 220.0612)` | `(509.4541, 522.8334, 190.0000)` |

| Delta (`±0.02 mm`) | `B − A` (invariant vs TC6) | `C − A` (Bike 2 vs Bike 1 Current) |
|---|---|---|
| Clamp | `(+12.3915, −16.6481, 0)` | `(−14.7069, +9.1177, 0)` |
| Tops | `(+12.3915, −16.6481, 0)` | `(−9.5186, +9.1177, −24.0000)` |
| Hoods | `(+12.3915, −16.6481, 0)` | `(−9.7069, +9.1177, −40.0000)` |
| Drops | `(+12.3915, −16.6481, 0)` | `(−9.7069, −3.8823, −60.1224)` |

*(Cross-check: `B` clamp `(491.6, 625.1)` and `B − C` clamp `(+27.1, −25.8)` match the Appendix A reference numbers to 0.1 mm.)*

---

### 4.3 Blueprint Viewport Behaviour (`src/components/viewport/*`)

- **Pure rendering from `SetupKinematics`:** `projectSetup`, `computeStageBounds`, `computeTransformForMode`, `CockpitViewport`, `SideViewSvg`, `TopViewSvg`, `FrontViewSvg`, and `blueprintModel.ts` consume `kinematics.steererSegments` directly and drop the shared `htaDeg` prop.
- **Cockpit-only auto-fit:** `Fit` and `Zoom to cockpit` compute bounds from all active setups' steerer/stem/handlebar points (never including `(0, 0)` BB). On mobile and desktop, both bikes' cockpits stay large and legible.
- **Coordinate origin & head-tube markers (`isBbAligned = Boolean(state.frames)`):**
  - **Single-bike mode (`!isBbAligned`):** unchanged `(0, 0)` `OriginCrosshair` in Side, Top, and Front views, plus the horizontal head-tube-top cap line at `y = 0` in Side view.
  - **Two-bike BB mode (`isBbAligned`):** omit the off-screen `(0, 0)` `OriginCrosshair` in all three views. In Side view, draw distinct head-tube-top cap ticks at Bike 1's `geometry.origin` (`A`) and Bike 2's `geometry.origin` (`C`) with non-colour-only cues (solid tick + `HT 1` vs dotted tick + `HT 2` when labels are enabled).
- **Accessible labels & coordinate badge:**
  - `ViewportLegend.tsx` displays a quiet `Aligned at BB` text badge alongside `A`, `B`, and `C` (reusing `SETUP_VISUALS.C` violet triangle/dotted).
  - SVG `aria-label`s include `"aligned at bottom bracket"` when `isBbAligned` is true.
- **Tooltip readouts:** Show exact `(X, Y, W)` coordinates (from BB in two-bike mode) plus `B vs A` / `C vs A` deltas.

---

### 4.4 Quiet UI, Bike Frame Presets & Readouts

- **Adding Bike 2 from Quiet Compare (`SelectedSetupsBar.tsx`):**
  - When `setups.length === 2`, show a quiet **`+ Add 2nd bike`** button — placed cleanly as a full-width secondary action beneath the setup cards on narrow mobile screens (`<640 px`) and inline on wider screens so the mobile header never crowds.
  - Clicking **`+ Add 2nd bike`** opens **`SecondBikeModal`** (built on the existing `Modal` component with `role="dialog"`, `aria-modal`, focus trap, Escape dismiss, and focus return):
    1. **Bike 1 frame (`A` & `B`):** Quick-pick from verified bike presets or custom `Name (optional)`, `Frame Stack (mm)`, `Frame Reach (mm)`, `HTA (°)` (pre-filled with current `state.htaDeg`; one-click preset fill available).
    2. **Bike 2 (`C`) frame & cockpit:** Quick-pick from verified bike presets or custom `Name (optional, defaults to "Bike 2")`, `Frame Stack (mm)`, `Frame Reach (mm)`, `HTA (°)`, plus Bike 2's Stem & Handlebar via the existing `StemSelector` / `HandlebarSelector` pickers.
  - Once added (`frames` present):
    - `SelectedSetupsBar` displays a single-line **Bike 1 frame strip** (`Bike 1: <name> · 583 / 405 · 70.5°` + `Edit frame`) above the cards.
    - Setup `C` card displays a single-line frame summary (`592 / 379 · 72°` + `Edit frame`), `Change` buttons for Stem and Handlebar, and `Remove bike 2`.
    - Removing Bike 2 dispatches `REMOVE_SECOND_BIKE`, clearing `frames` and Setup `C` cleanly back to single-bike mode.
- **Legacy same-bike Option C (`setups.length === 3 && !state.frames`):**
  - Key Setup `C`'s UI role strictly on `Boolean(state.frames)`:
    - If a user opens a legacy `#v=1` URL with 3 setups (no `frames`), Setup `C` renders honestly as same-bike `Option C` (no BB badge, no bogus frame numbers), with a quiet `"Add frames (compare as 2nd bike)"` action that upgrades Setup `C` in-place via `ENABLE_SECOND_BIKE` (preserving `C`'s stem and handlebar) plus `Remove Option C`.
  - In `AdvancedPanel`, adding a 3rd setup opens the `SecondBikeModal` flow (setting Bike 2's Stack/Reach/HTA equal to Bike 1 still allows a 3rd option on the same frame).
- **`DeltaTable` (`A vs B vs C` when Bike 2 is active):**
  - `DeltaTable` already iterates `comparisons` and `setups` generically! Minimal surgical changes:
    - Single-bike mode: unchanged (`B vs A`, `min-w-[520px]`).
    - Two-bike mode (`C` active): displays full **`A vs B vs C`** (`B vs A` + `C vs A` column groups and `A`/`B`/`C` in `Derived widths per setup`), raises table `min-w-[680px]` so 6 delta columns + sticky Point column stay uncrushed inside the bounded horizontal scroll container on 360–390 px phones, and updates header subtitle to `A vs B vs C · 0.1 mm · setup − A (BB-aligned)`.
  - `KpiStrip`: stays on `B vs A` by default with the existing `B vs A | C vs A` switcher pill.
  - Collapsed accordion (`SetupCards`): switches heading to *"Exact coordinates from bottom bracket"* when `frames` is active, showing each setup's frame summary (`Stack / Reach / HTA`) above its BB coordinates.
- **Verified bike frame presets (`src/data/bikePresets.ts`) + custom entry:**
  - Ship 3 curated, provenance-backed **frame-only** presets alongside custom entry:
    1. **Propain Terrel CF (Size M)** — Stack `583 mm`, Reach `405 mm`, HTA `70.5°`
    2. **2020 Fuji Jari Carbon 1.1 (Size 56)** — Stack `592 mm`, Reach `379 mm`, HTA `72.0°`
    3. **2023 Accent Cyclone Disc (Size L)** — Stack `572 mm`, Reach `393 mm`, HTA `73.5°` *(Frame geometry preset only — Accent's integrated handlebar/stem remains omitted from the cockpit catalog because its effective stem angle is unpublished, per `AGENTS.md`.)*
  - Governance: every bike frame preset carries `id` (kebab-case), `name`, `sourceUrl` (verified canonical page during Phase 1 before coding), `modelYearOrSku`, `lastVerified` (ISO date), optional `sourceNote`, validated by `src/data/bikePresets.test.ts`.

---

### 4.5 URL Sharing (`#v=2` + `#v=1`) & JSON Export (`v2` + `v1`)

- **URL codec (`src/core/urlCodec.ts`):**
  - **Single-bike state (`!state.frames`, 2 or legacy 3 setups):** emits `#v=1&hta=...&a=...&b=...[&c=...]` unchanged.
  - **Two-bike state (`state.frames` defined + 3 setups):** emits:
    `#v=2&f1=<stack>,<reach>,<hta>&f2=<stack>,<reach>,<hta>[&n1=<encoded>][&n2=<encoded>]&a=...&b=...&c=...`
  - **Why separate `n1` / `n2` params:** Keeps `f1` and `f2` strictly 3 comma-separated finite numbers so commas or punctuation in bike names can never break comma-token parsing after `decodeURIComponent`.
  - **Version-scoped key validation:**
    - `v=1` allows only `{ v, hta, a, b, c }` (rejects `f1`, `f2`, `n1`, `n2`).
    - `v=2` allows only `{ v, f1, f2, n1, n2, a, b, c }` (requires `f1`, `f2`, `a`, `b`, `c`; rejects `hta`).
  - On `v=2` decode: sets `state.version = 1`, `state.htaDeg = f1.hta`, `state.frames = { bike1: { name?, stackMm, reachMm }, bike2: { name?, stackMm, reachMm, htaDeg } }`, and sets Setup `C`'s label to `n2 || 'Bike 2'`. Strict range/length validation with safe fallback on malformed input.
- **JSON export/import (`src/data/storage.ts`):**
  - `ExportBundleV1` (`version: 1`, single-bike) and `ExportBundleV2` (`version: 2`, two-bike with `frames`; `comparison.version` stays `1`).
  - `createExportBundle` emits `version: 2` when `state.frames` is defined, `version: 1` otherwise.
  - `validateImportBundle` accepts both `version: 1` and `version: 2` bundles (rejecting `version: 1` bundles that contain `frames`? No — validating `comparison` via `isValidComparisonState` accepts both cleanly and enforces the `frames ⇔ 3 setups` invariant).
- **Markdown copy (`src/core/markdown.ts`):**
  - Uses `computeComparisonKinematics(state)`.
  - Single-bike mode: output 100% unchanged (existing snapshot stays green).
  - Two-bike mode: includes Bike 1 & Bike 2 frame header (`Stack / Reach / HTA`, `BB-aligned`) and both `B vs A` and `C vs A` tables.

---

## 5. Phased Implementation Plan & Gates

### Phase 1 — Spec, Core Types, Kinematics, Bike Presets, Codec & State
- Update `docs/04-kinematics-and-verification-spec.md` with BB-aligned multi-bike formulas, `FrameGeometry` ranges, `computeComparisonKinematics`, and `TC7`.
- Verify canonical `sourceUrl` pages for the 3 bike frame presets (`Propain Terrel CF M`, `2020 Fuji Jari Carbon 1.1 56`, `2023 Accent Cyclone Disc L`) and create `src/data/bikePresets.ts` + `src/data/bikePresets.test.ts`.
- Extend `src/core/types.ts` (`PrimaryBikeFrame`, `SecondaryBikeFrame`, `BikeFrames`, `BikeFramePreset`, `RANGES.frame`, optional `frames` on `ComparisonState`, `steererSegments` on `SetupKinematics`, `ExportBundleV2`).
- Update `src/core/kinematics.ts` (`computeSetup` returning `steererSegments` with optional `originOffset`, `computeSteererSegments` accepting `originOffset`, and unified `computeComparisonKinematics(state)`).
- Update `src/core/validation.ts` (`isValidBikeFrames`, `frames ⇒ setups.length === 3`), `src/core/urlCodec.ts` (`#v=2` with `f1/f2/n1/n2` + `#v=1`), `src/core/markdown.ts` (using `computeComparisonKinematics`), `src/data/storage.ts` (v1 + v2 bundle support, cloning `frames`).
- Extend `src/state/comparison.ts` (`ENABLE_SECOND_BIKE`, `UPDATE_BIKE1_FRAME`, `UPDATE_BIKE2_FRAME`, `REMOVE_SECOND_BIKE`, deep-cloning `frames` in `cloneState`, `deriveComparison` using `computeComparisonKinematics`).
- Add comprehensive Vitest unit tests (`TC7` within ±0.02 mm, `B − A` origin invariance, `#v=2` round-trip including commas in bike names & malformed `#v=2`, `#v=1` 2-setup & legacy 3-setup regression, JSON v1/v2 import, bike presets provenance, reducer invariants).
- **Gate 1:** `env -u NODE_ENV npm run typecheck && npm run check:purity && npm test` all green; zero trigonometry outside `src/core/kinematics.ts`.

### Phase 2 — Blueprint Viewport (Cockpit-Only BB-Aligned Overlays)
- Update `src/components/viewport/svgHelpers.ts` and `blueprintModel.ts` to project directly from `kinematics.steererSegments` (removing shared `htaDeg` prop from `CockpitViewport`, `SideViewSvg`, `TopViewSvg`, `FrontViewSvg`, `projectSetup`, `computeStageBounds`, `computeTransformForMode`).
- Update `SideViewSvg.tsx`, `TopViewSvg.tsx`, `FrontViewSvg.tsx` with `isBbAligned`:
  - Omit off-screen `(0, 0)` `OriginCrosshair` in BB mode; draw non-colour-only Bike 1 (`HT 1`) / Bike 2 (`HT 2`) head-tube-top markers in Side view.
  - Keep `Fit` and `Zoom to cockpit` tightly bounded to the cockpits; include BB-alignment context in SVG `aria-label`s.
- Update `ViewportLegend.tsx` to display Bike 2's name and a quiet `Aligned at BB` text badge when active.
- Add `svgHelpers.test.ts` coverage for two-bike bounds, per-setup HTA steerer projection, and Fit/Cockpit bounding boxes.
- **Gate 2:** `typecheck`, `check:purity`, `test` green; two-bike bounds stay tight around cockpits (not stretched to BB).

### Phase 3 — Quiet UI, Bike 2 Modals & Readouts
- Build `SecondBikeModal.tsx` and `FrameEditorModal.tsx` on top of existing `Modal.tsx` (preserving focus trap, `aria-modal`, Escape, focus return), integrating quick-pick bike frame presets + custom `Name / Stack / Reach / HTA` and reusing `PartPickers` for Bike 2's stem & handlebar.
- Update `SelectedSetupsBar.tsx` with mobile-friendly `+ Add 2nd bike`, single-line Bike 1 frame strip (`Edit frame`), Bike 2 card (`C` frame summary, stem/bar `Change`, `Remove bike 2`), and clean handling of legacy same-bike Option C (`!state.frames`).
- Update `DeltaTable.tsx` (`min-w-[680px]` when `comparisons.length > 1`, `A vs B vs C` + `BB-aligned` subtitle when active).
- Update `SetupCards.tsx` (dynamic heading + frame specs when BB-aligned), `AdvancedPanel.tsx`, `AppHeader.tsx`, `AboutDialog.tsx` (document BB alignment + saddle-position assumption), and `App.tsx`.
- Add integration tests in `src/App.test.tsx` (adding Bike 2 via presets & custom entry, editing frame, `DeltaTable` showing `A vs B vs C`, removing Bike 2 back to single-bike mode, loading `#v=2` and legacy `#v=1` 3-setup URLs).
- **Gate 3:** `env -u NODE_ENV npm run typecheck && npm run check:purity && npm test && npm run build` green with zero warnings.

### Phase 4 — Visual & Live-Style Verification + Docs Traceability
- Verify via `agent-browser` at `360×800`, `390×844`, and `1440×900`:
  - Single-bike Entry → Wizard → Quiet Compare unchanged.
  - Adding Bike 2 (TC7 Terrel vs Fuji Jari, plus testing 2023 Accent Cyclone Disc L preset) renders all 3 views cleanly with readable cockpit scale on mobile, zero horizontal overflow, exact TC7 deltas, `DeltaTable` showing `A vs B vs C` cleanly, `#v=2` share URL reload, JSON export/import round-trip, zero console errors, zero external requests.
- Update `docs/README.md`, `docs/02-roadmap.md` (annotate partial `V2-001` progress without closing full-bike `V2-009`), and this initiative plan's status/traceability.

---

## 6. Locked Decisions Log & Peer Review Traceability (2027-01-01)

### User Decisions
1. **Adding Bike 2:** Quiet `+ Add 2nd bike` action in `SelectedSetupsBar` opens paired Bike 1 + Bike 2 modal (`Name / Stack / Reach / HTA` + Bike 2 cockpit).
2. **`DeltaTable`:** Single `B vs A` in single-bike mode; expands to `A vs B vs C` (`B vs A` and `C vs A` columns + `A`/`B`/`C` derived widths) when Bike 2 is added.
3. **Bike frame presets:** Ship 3 verified frame-only presets (**Propain Terrel CF M**, **2020 Fuji Jari Carbon 1.1 56**, **2023 Accent Cyclone Disc L**) alongside custom entry.
4. **Setup `C` role:** Setup `C` represents Bike 2 in the UI while legacy `#v=1` 3-setup same-bike URLs continue decoding seamlessly.

### Peer Review (`cmd` / `deepseek/deepseek-v4-pro`, 2027-01-01) — Resolved Findings
- **Version separation:** Kept `ComparisonState.version === 1` always; bumped only URL (`#v=2`) and JSON export bundle (`version: 2`) while accepting v1 & v2 on import.
- **Validation & cloning:** Added explicit `isValidBikeFrames`, `frames ⇒ setups.length === 3`, and deep-cloning of `frames` in `cloneState` & `cloneComparison`.
- **Single HTA source for Bike 1:** Removed `htaDeg` from `PrimaryBikeFrame`; Bike 1 always uses `state.htaDeg`, while only `SecondaryBikeFrame` carries its own `htaDeg`.
- **Eliminated viewport steerer/stem mismatch:** Carried `steererSegments` on `SetupKinematics` and introduced one `computeComparisonKinematics(state)` helper shared by `deriveComparison`, `toMarkdown`, and viewport rendering.
- **Crosshair & cap line:** Made `(0, 0)` `OriginCrosshair` conditional across Side/Top/Front views and added per-bike `HT 1` / `HT 2` head-tube ticks in Side view for BB mode.
- **URL `#v=2` safety:** Separated bike names into optional `n1`/`n2` parameters so commas in names cannot break `f1`/`f2` numeric tokens; enforced version-scoped `ALLOWED_KEYS`.
- **Legacy 3-setup `#v=1` clarity:** Keyed Setup `C` UI strictly on `Boolean(state.frames)` so legacy same-bike `Option C` renders accurately and can be upgraded in-place to Bike 2.
- **Mobile & a11y polish:** Full-width `+ Add 2nd bike` on narrow mobile, single-line frame summaries, `min-w-[680px]` on 3-way `DeltaTable`, reused accessible `Modal`, and BB-alignment context in SVG `aria-label`s.

### Implementation Traceability (2027-01-01)
- **Core & Spec:** [`docs/04-kinematics-and-verification-spec.md`](../../04-kinematics-and-verification-spec.md) (BB-aligned formulas + TC7), [`src/core/types.ts`](../../../src/core/types.ts), [`src/core/kinematics.ts`](../../../src/core/kinematics.ts), [`src/core/validation.ts`](../../../src/core/validation.ts), [`src/core/urlCodec.ts`](../../../src/core/urlCodec.ts), [`src/core/markdown.ts`](../../../src/core/markdown.ts), [`src/data/bikePresets.ts`](../../../src/data/bikePresets.ts), [`src/data/storage.ts`](../../../src/data/storage.ts), [`src/state/comparison.ts`](../../../src/state/comparison.ts).
- **Viewport:** [`src/components/viewport/svgHelpers.ts`](../../../src/components/viewport/svgHelpers.ts), [`src/components/viewport/blueprintModel.ts`](../../../src/components/viewport/blueprintModel.ts), [`src/components/viewport/CockpitViewport.tsx`](../../../src/components/viewport/CockpitViewport.tsx), [`src/components/viewport/SideViewSvg.tsx`](../../../src/components/viewport/SideViewSvg.tsx), [`src/components/viewport/TopViewSvg.tsx`](../../../src/components/viewport/TopViewSvg.tsx), [`src/components/viewport/FrontViewSvg.tsx`](../../../src/components/viewport/FrontViewSvg.tsx), [`src/components/viewport/ViewportLegend.tsx`](../../../src/components/viewport/ViewportLegend.tsx).
- **Controls, Modals & Readouts:** [`src/components/controls/SecondBikeModal.tsx`](../../../src/components/controls/SecondBikeModal.tsx), [`src/components/controls/FrameEditorModal.tsx`](../../../src/components/controls/FrameEditorModal.tsx), [`src/components/controls/SelectedSetupsBar.tsx`](../../../src/components/controls/SelectedSetupsBar.tsx), [`src/components/controls/SetupEditor.tsx`](../../../src/components/controls/SetupEditor.tsx), [`src/components/controls/AdvancedPanel.tsx`](../../../src/components/controls/AdvancedPanel.tsx), [`src/components/readout/DeltaTable.tsx`](../../../src/components/readout/DeltaTable.tsx), [`src/components/readout/SetupCards.tsx`](../../../src/components/readout/SetupCards.tsx), [`src/components/layout/AppHeader.tsx`](../../../src/components/layout/AppHeader.tsx), [`src/components/layout/AboutDialog.tsx`](../../../src/components/layout/AboutDialog.tsx), [`src/App.tsx`](../../../src/App.tsx).
- **Verification:** `npm run typecheck`, `npm run check:purity`, `npm test` (210/210 across 13 files including TC7 ±0.02 mm, B−A invariance, `#v=2`/`#v=1` codec, JSON v1/v2, bike presets provenance, viewport bounds, and App integration tests), `npm run build` (zero warnings), and `agent-browser` QA at `360×800`, `390×844`, and `1440×900` (zero horizontal overflow, exact TC7 deltas, Accent Cyclone preset, fresh `#v=2` & legacy `#v=1` 3-setup reloads, JSON v2 import, zero console/page errors, zero external runtime requests).
