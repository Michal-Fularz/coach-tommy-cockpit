# Initiative Plan — Lever / Hood Reach Offsets (`V11-002`)

> **Date:** 2027-01-02  
> **Roadmap item:** `V11-002` (plus partial `V11-005` spec & verification coverage for lever offsets)  
> **Status:** Implemented & verified locally

## 1. Goal

Allow riders comparing cockpits across lever/groupset families (or switching from bare bar measurements) to apply an optional, toggleable, clearly labelled **lever / hood reach offset estimate** (`δ_hood`, `0–20 mm`, off by default) per setup — without polluting bare handlebar presets, breaking `#v=1` / `#v=2` share URLs, or adding clutter when off.

## 2. Sourced Lever Presets (`src/data/leverPresets.ts`)

Manufacturers do not publish a standardized "hood reach in mm" spec because effective hand reach varies with handlebar bend, ramp curve, and lever clamp height. The 5 presets use distinct integer offsets spanning the roadmap's `~5–15 mm` range, grounded in manufacturer references and relative generational shifts:

| Preset ID | Display name | Offset (`δ_hood`) | Reference URL | Last verified |
|---|---|---:|---|---|
| `bare-tube` | Bare tube (off) | `0 mm` | *(n/a — bare bar default)* | `2027-01-02` |
| `campagnolo-ergopower` | Campagnolo (Ergopower / Ekar) | `+5 mm` | `https://www.campagnolo.com/us-en/ekar/` | `2027-01-02` |
| `shimano-mechanical` | Shimano mechanical (105 / Ultegra / Dura-Ace) | `+8 mm` | `https://productinfo.shimano.com/en/product/ST-R7120-R` | `2027-01-02` |
| `shimano-di2-grx` | Shimano Di2 / GRX | `+12 mm` | `https://productinfo.shimano.com/en/product/ST-R8170-R` | `2027-01-02` |
| `sram-axs` | SRAM AXS (Red / Force / Rival) | `+15 mm` | `https://www.sram.com/en/sram/models/ed-red-e1` | `2027-01-02` |

All 5 offsets are distinct integers (`0, 5, 8, 12, 15`), so `setup.hoodOffsetMm?: number` uniquely identifies the active preset without requiring a redundant preset-ID field. Every non-bare preset carries an explicit **estimate** note stating that actual hand position varies with handlebar bend and lever clamp height.

## 3. Spec, Kinematics & Data Contracts

- **Spec first (`docs/04-kinematics-and-verification-spec.md`):**
  - Added `δ_hood` (`setup.hoodOffsetMm`, `0..20 mm`, default `0`) to §2.
  - Updated §5 Hoods formula to `X_hoods = X_clamp + R + δ_hood` (explicitly keeping `Clamp`, `Tops`, `Shoulder`, `Drops`, `DropTail`, and all `Widths` invariant).
  - Added hand-verified **TC9** (TC6 Terrel stem swap with Shimano mech `+8 mm` on A vs SRAM AXS `+15 mm` on B: `Hoods ΔX = +19.3915 mm`, `Drops ΔX = +12.3915 mm`, summary `"Hoods move 19 mm longer and 17 mm lower; drops sit 12 mm longer and 17 mm lower."`, plus pure bare-vs-SRAM lever-only `+15.0000 mm` check).
- **Pure core (`src/core/`):**
  - `types.ts`: optional `hoodOffsetMm?: number` on `CockpitSetup` (omitted when `0`), `RANGES.hoodOffsetMm = { min: 0, max: 20, step: 1 }`, and `LeverPreset` interface.
  - `kinematics.ts`: applies `setup.hoodOffsetMm ?? 0` strictly to `hoods.x`.
  - `validation.ts`: validates optional `hoodOffsetMm` in `isValidSetup`.
  - `urlCodec.ts`: optional `h=<a[,b[,c]]>` parameter accepted in both `#v=1` and `#v=2`; omitted completely when all setups are `0` so existing share URLs stay byte-for-byte identical; rejects wrong count, non-numbers, or out-of-range values with `{ ok: false }`.
  - `markdown.ts`: appends `- Lever hood offset (estimate): +<n> mm (<preset name or Custom>)` per active setup and an estimate note under `## Deltas`; byte-for-byte unchanged when all offsets are `0`.
- **State & persistence (`src/state/comparison.ts`, `src/data/storage.ts`):**
  - Added `SET_HOOD_OFFSET` reducer action (clamps to `0..20`, omits property on `0`, preserves `integratedPresetId` and `bar.name`, avoids redundant state allocation on no-op updates).
  - Preserved `hoodOffsetMm` across `cloneSetup`, `COPY_A_TO_B`, `SWAP_A_B`, `ADD_THIRD_SETUP`, `ENABLE_SECOND_BIKE`, `APPLY_HANDLEBAR_PRESET`, `APPLY_COCKPIT_PRESET`, and `storage.ts` `cloneComparison` (JSON v1/v2 export/import and My Garage `localStorage`).

## 4. Quiet UI Integration

- `src/components/controls/LeverOffsetControl.tsx`: reusable preset pill selector (`min-h-[44px]` touch targets), custom `0–20 mm` `NumericStepper`, and estimate + manufacturer reference note.
- Placed inside a collapsed-by-default (auto-expanded when active) `CollapsibleSection` (`"Lever / hood reach (estimate)"`) in:
  1. Handlebar `Change` modal (`PartPickers.tsx` / `App.tsx`, and `SecondBikeModal.tsx` for Setup C).
  2. Advanced mode `SetupEditor.tsx` under Handlebar.
- Quiet readout indicators (rendered **only** when at least one setup has `hoodOffsetMm > 0`; zero extra chrome when off):
  - `SelectedSetupsBar.tsx`: compact `+<n> mm hood est.` pill on the active setup's Handlebar row.
  - `DeltaTable.tsx`: `Hoods estimate` badge and calm 1-line estimate disclaimer above the table.
  - `KpiStrip.tsx`: `Est.` badge on desktop `Hoods reach` tile and `(est.)` on compact mobile `ΔReach` direction line.
  - `SetupCards.tsx`: `Lever hood offset` detail line when active.
  - `AboutDialog.tsx`: concise assumption bullet explaining lever offsets.

## 5. Verification Evidence

- **Local gates:** `env -u NODE_ENV npm run typecheck`, `env -u NODE_ENV npm run check:purity`, `env -u NODE_ENV npm test` (271/271 across 20 files), and `env -u NODE_ENV npm run build` all pass with zero warnings.
- **Browser QA (`agent-browser` against `npm run preview`):** verified at `1440×900`, `390×844`, and `360×800` — default Terrel scenario unchanged (TC6 exact, zero estimate chrome, no `h=` in hash), Setup B SRAM AXS `+15 mm` shifts Hoods ΔX to `+27.4 mm` while Drops ΔX remains `+12.4 mm`, blueprint Side/Top/Front SVGs render cleanly with zero clipping or label overlap, `#v=1&...&h=0,15` URL round-trips cleanly, My Garage save/load preserves `hoodOffsetMm`, Advanced mode auto-expands active lever offset, ≥44 px touch targets, zero horizontal overflow, zero console errors, and zero external requests.
