# Initiative Summary: Second Bike Comparison (`Setup C`, BB-Aligned Cockpits)

> **Initiative:** `2027-01-01-second-bike-comparison`  
> **Status:** Closed (ready to merge in [PR #5](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/5))  
> **Branch:** `feat/second-bike-comparison`  
> **Plan:** [`plan.md`](plan.md)

---

## 1. Outcome

Turned Setup `C` into a full **second-bike cockpit comparison** aligned at the **Bottom Bracket** using each bike's **Frame Stack**, **Frame Reach**, and **Head Tube Angle** — while preserving the calm single-bike `A vs B` default, keeping all three orthographic blueprints cockpit-focused and readable on mobile (`360–390 px`), and maintaining 100% backward compatibility with `#v=1` share URLs and JSON v1 exports.

---

## 2. What Was Delivered

### Pure Core, Kinematics & Data Contracts
- **Spec & ground truth ([`docs/04-kinematics-and-verification-spec.md`](../../04-kinematics-and-verification-spec.md)):** Documented BB-aligned origin offsets, `RANGES.frame` (`450–700 mm` stack, `300–520 mm` reach), `computeComparisonKinematics`, and hand-verified **`TC7`** (Propain Terrel CF M `A`/`B` vs 2020 Fuji Jari Carbon 1.1 56 `C`).
- **Single-source-of-truth state ([`src/core/types.ts`](../../../src/core/types.ts), [`src/core/validation.ts`](../../../src/core/validation.ts), [`src/state/comparison.ts`](../../../src/state/comparison.ts)):**
  - `ComparisonState.version` stays `1` with optional `frames?: BikeFrames` (`frames !== undefined ⇒ setups.length === 3`).
  - Bike 1's HTA remains single-sourced in `state.htaDeg`; only `SecondaryBikeFrame` stores its own `htaDeg`.
  - Shared `cloneBikeFrames` helper in `src/core/validation.ts` reused by both reducer and storage; strict bike-name validation rejects whitespace-only/untrimmed strings in imported JSON.
- **Unified kinematics ([`src/core/kinematics.ts`](../../../src/core/kinematics.ts)):** `SetupKinematics` carries `steererSegments` directly; `computeComparisonKinematics(state)` feeds `deriveComparison`, `toMarkdown`, and the viewport — preventing steerer/stem angle divergence by construction while keeping all trigonometry inside `src/core/kinematics.ts`.
- **Sharing & storage ([`src/core/urlCodec.ts`](../../../src/core/urlCodec.ts), [`src/data/storage.ts`](../../../src/data/storage.ts), [`src/core/markdown.ts`](../../../src/core/markdown.ts)):**
  - `#v=2&f1=<stack>,<reach>,<hta>&f2=<stack>,<reach>,<hta>[&n1=...][&n2=...]&a=...&b=...&c=...` with version-scoped `ALLOWED_KEYS`, comma-safe bike names, explicit guard against encoding `frames` without 3 setups, and intact `#v=1` (2-setup and legacy 3-setup) decode.
  - JSON export emits `version: 2` when `frames` is active (`version: 1` otherwise); import accepts both v1 and v2 losslessly.
- **3 verified frame-only bike presets ([`src/data/bikePresets.ts`](../../../src/data/bikePresets.ts), [`src/data/bikePresets.test.ts`](../../../src/data/bikePresets.test.ts)):**
  - **Propain Terrel CF (Size M):** `583 / 405 mm`, `70.5°`
  - **2020 Fuji Jari Carbon 1.1 (Size 56):** `592 / 379 mm`, `72.0°`
  - **2023 Accent Cyclone Disc (Size L):** `572 / 393 mm`, `73.5°` *(frame-only; Accent integrated cockpit stays omitted due to unpublished stem angle)*

### Blueprint Viewport & Quiet UI
- **Cockpit-only BB-aligned rendering (`src/components/viewport/*`):** Projected purely from `kinematics.steererSegments` (no shared `htaDeg` prop); omits off-screen `(0, 0)` BB crosshair in BB mode; draws non-colour-only `HT 1` (solid) and `HT 2` (dotted) markers in Side view; shows `Aligned at BB` badge and appends `"aligned at bottom bracket"` to SVG `aria-label`s; keeps `Fit` and `Zoom to cockpit` tightly bounded to the cockpits.
- **Quiet UI modals & readouts (`src/components/controls/SecondBikeModal.tsx`, `FrameEditorModal.tsx`, `SelectedSetupsBar.tsx`, `DeltaTable.tsx`, `SetupCards.tsx`, `AboutDialog.tsx`):**
  - Quiet `+ Add 2nd bike` action in `SelectedSetupsBar` (full-width on narrow mobile), single-line Bike 1/2 frame summaries with `Edit frame`, and honest legacy `Option C` handling with in-place upgrade.
  - `SecondBikeModal` pre-fills Bike 1 only when matching the seeded Terrel default (leaving stack/reach blank for other bikes so wrong frame numbers are never silently applied), includes quick-pick bike presets, a `Match Bike 1 frame` shortcut on Bike 2, and reuses `StemSelector`/`HandlebarSelector`.
  - `DeltaTable` stays `B vs A` in single-bike mode and expands to `A vs B vs C` (`min-w-[680px]`, sticky first column, bounded scroll) when Bike 2 is active; collapsed `SetupCards` switches dynamically to *"Exact coordinates from bottom bracket"*.

---

## 3. Verification & Peer Review Record

- **Local gates:** `env -u NODE_ENV npm run typecheck`, `npm run check:purity`, `npm test` (218/218 tests across 14 files), and `npm run build` (zero warnings) all green.
- **Visual QA (`agent-browser` on `vite preview` at `360×800`, `390×844`, `1440×900`):** Verified zero horizontal overflow, cockpit-tight `viewBox` (BB `(0, 0)` excluded), exact `TC7` deltas (`−9.7 / +9.1 / −40.0 / −60.1`), `Accent Cyclone Disc (L)` preset edit, `#v=2` & legacy `#v=1` 3-setup reloads, JSON v2 import, zero console/page errors, and zero external network requests.
- **Dual delegated PR reviews on [PR #5](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/5):**
  - `vibe` (`mistral-5-0-nano`) — **APPROVED** ([comment](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/5#issuecomment-8288895401))
  - `cmd` (`deepseek/deepseek-v4.1-flash`) — **APPROVED** ([comment](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/5#issuecomment-8288920835))
- **Post-review polish addressed before closure:**
  - Extracted shared `cloneBikeFrames` into `src/core/validation.ts` (removed duplication in `comparison.ts` & `storage.ts`).
  - Tightened `isValidBikeName` to reject whitespace-only / untrimmed names in imported JSON.
  - Added explicit throw guard in `encodeState` if `frames` is ever paired with `setups.length !== 3`.
  - Updated `SecondBikeModal` so non-Terrel comparisons start with blank Bike 1 stack/reach (preventing silent wrong-frame geometry) and added a one-tap `Match Bike 1 frame` shortcut on Bike 2.
  - Added direct `validateFrameDraft` unit tests (`FrameEditorModal.test.ts`), whitespace-name import tests, `encodeState` guard test, and non-Terrel / match-frame integration coverage in `App.test.tsx`.
  - Harmonized doc wording across `docs/04` and `AGENTS.md`.

---

## 4. Explicitly Deferred (Out of Scope)

- Full-bike side silhouette (`V2-009` wheels, frame tubes, fork, saddle) and `Ground + Rear Axle` alignment remain in `docs/02-roadmap.md` (`v2.0`).
- Multi-bike Garage beyond 3 setups (`V2-002`), Reverse Fit Solver (`V11-001`), lever offsets (`V11-002`), and bar tilt/outsweep (`V2-003`) remain parked in `docs/02-roadmap.md`.
