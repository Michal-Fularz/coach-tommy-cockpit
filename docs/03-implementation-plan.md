# 03 — Implementation Plan: v1.0 (Publishable MVP)

> **Prerequisites:** read [`01-product-vision.md`](01-product-vision.md), [`04-kinematics-and-verification-spec.md`](04-kinematics-and-verification-spec.md) and [`05-visual-direction.md`](05-visual-direction.md) first.
> **Rule:** execute phases in order. Do not start Phase N+1 until Phase N's gate passes. Build only v1.0 scope; if something belongs to v1.1+, leave it in [`02-roadmap.md`](02-roadmap.md).

## 1. Deliverable & constraints

- **Deliverable:** a static single-page app built by Vite from the repo root, replacing the coming-soon `index.html` at the GitHub Pages root:
  `https://michal-fularz.github.io/coach-tommy-cockpit/` (Vite `base: '/coach-tommy-cockpit/'`).
- **No backend, accounts, tracking, or runtime network calls** after static assets load. All state lives in the URL hash and `localStorage`.
- **Mobile-first** (390×844 reference, supports down to 360 px) with a desktop analytical layout at ≥1024 px.
- **Stack (locked from the spec session):**
  - Vite 8+ (current stable at implementation time), React 19, TypeScript strict (`strict`, `noUncheckedIndexedAccess`) — no `any`.
  - Tailwind CSS v4 via `@tailwindcss/vite` with CSS-first `@import "tailwindcss";` (no PostCSS boilerplate).
  - `lucide-react` for UI icons only; all geometry is declarative SVG.
  - Vitest 4.1+ (`vitest run`), jsdom only where a test truly touches storage/events.
  - npm with committed `package-lock.json`; Node LTS (>=22). No router, no state library, no chart/3D library, no component kit.
- **Brand & visual direction:** tokens from `../coach-tommy/STYLE.md` — `#f6f4f0` background, `#14535c` teal, `#0f3f46` teal-dark, `#c2571f` accent, `#2b2b2b` ink, `#5c574f` muted, `#e3ded6` border; system UI font stack. App-specific blueprint tokens, layout, components and visual acceptance live in [`05-visual-direction.md`](05-visual-direction.md): **light technical blueprint, Coach Tommy edition** (warm paper, white drafting sheet, teal/orange/violet setups with shape + dash encoding, KPI strip, setup cards, zoom/fit). Voice follows `PERSONA.md` (cheeky, practical, no third-party individuals/clinics).
- **Repository rules:** no spaces in filenames (kebab-case), repo stays self-contained (assets copied into `public/assets/`, no hotlinking). Do not delete or modify the `.docx` source transcripts in `docs/`.

## 2. Target repository structure after v1.0

```
coach-tommy-cockpit/
├── index.html                        # Vite entry; replaces coming-soon shell (title/meta/OG/favicon kept)
├── public/
│   └── assets/
│       ├── hero.jpg                  # moved from /assets; used lazily (About/README) not in critical path
│       └── icon.jpg                  # favicon + header avatar
├── scripts/
│   └── check-purity.mjs              # CI guard: core React/DOM-free; trig only in kinematics.ts
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css                     # Tailwind v4 import + brand theme tokens
│   ├── core/                         # pure TS — zero React/DOM imports
│   │   ├── types.ts
│   │   ├── format.ts                 # fixed/signed/number formatting helpers
│   │   ├── validation.ts             # shared setup/preset/import validators
│   │   ├── kinematics.ts             # ALL geometry math + 3-mode width normalization
│   │   ├── kinematics.test.ts        # TC1–TC6 + edge cases
│   │   ├── summary.ts
│   │   ├── summary.test.ts
│   │   ├── urlCodec.ts
│   │   ├── urlCodec.test.ts
│   │   ├── markdown.ts
│   │   ├── markdown.test.ts
│   │   └── __snapshots__/markdown.test.ts.snap
│   ├── data/
│   │   ├── defaultScenario.ts        # seeded Propain Terrel CF M case, generic setup template, labels/colours/markers
│   │   ├── defaultScenario.test.ts   # TC6 integration
│   │   ├── presets.ts                # curated catalog (18 entries) + reserved compatibility fields
│   │   ├── presets.test.ts           # metadata completeness, unique ids, measurement-method validity
│   │   ├── storage.ts                # localStorage user presets + JSON bundle import/export
│   │   └── storage.test.ts
│   ├── state/
│   │   ├── comparison.ts             # pure reducer, actions, selectors
│   │   └── comparison.test.ts
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppHeader.tsx
│   │   │   ├── Modal.tsx             # shared accessible modal/drawer shell (focus trap)
│   │   │   ├── Toast.tsx
│   │   │   └── AboutDialog.tsx
│   │   ├── viewport/
│   │   │   ├── CockpitViewport.tsx   # blueprint stage, mobile dock + desktop 3-view sheet, local zoom/pan
│   │   │   ├── ViewportControls.tsx  # Grid/Dimensions/Labels toggles, −/+/Fit/Zoom to cockpit
│   │   │   ├── ViewportLegend.tsx
│   │   │   ├── BlueprintPrimitives.tsx # grid/axes/scale/markers/annotations/arrows/glyphs
│   │   │   ├── blueprintModel.ts     # pure per-view marker/label/callout/arrow model + obstacles
│   │   │   ├── SideViewSvg.tsx
│   │   │   ├── TopViewSvg.tsx
│   │   │   ├── FrontViewSvg.tsx
│   │   │   ├── svgHelpers.ts         # fit/cockpit bounds, marker shapes, scale bar, collision
│   │   │   └── svgHelpers.test.ts
│   │   ├── controls/
│   │   │   ├── SetupTabs.tsx
│   │   │   ├── SetupEditor.tsx
│   │   │   ├── NumericStepper.tsx
│   │   │   ├── WidthModeControl.tsx
│   │   │   ├── AdvancedPanel.tsx     # CollapsibleSection + Advanced accordion
│   │   │   ├── PresetPicker.tsx
│   │   │   └── CustomPresetDialog.tsx
│   │   └── readout/
│   │       ├── KpiStrip.tsx
│   │       ├── SetupCards.tsx
│   │       ├── DeltaSummaryBar.tsx
│   │       └── DeltaTable.tsx
│   └── hooks/
│       ├── useMediaQuery.ts
│       └── useUrlSync.ts
├── .github/workflows/
│   ├── ci.yml                        # PR/push: typecheck, purity check, test, build
│   └── deploy.yml                    # main: build dist/ + deploy Pages
├── docs/                             # this folder
├── LICENSE
├── README.md
└── AGENTS.md
```

Naming may be adjusted slightly during implementation, but keep `src/core/*` pure and the responsibility boundaries intact.

## 3. Data contracts

### 3.1 Core domain (`src/core/types.ts`)

```ts
export type WidthMode = 'hood-cc' | 'oo' | 'drop-cc';
export type SetupId = 'A' | 'B' | 'C';

export interface StemSpec {
  lengthMm: number;      // 40..150
  angleDeg: number;      // -25..35 (negative = down from steerer perpendicular)
  spacersMm: number;     // 0..60
  dustCapMm: number;     // 0..30  (default 10)
  clampStackMm: number;  // 20..55  (default 40)
}

export interface HandlebarSpec {
  name?: string;
  widthMm: number;       // entered in widthMode convention, 320..520
  widthMode: WidthMode;
  reachMm: number;       // 50..115
  dropMm: number;        // 85..160
  riseMm: number;        // -10..60
  flareDeg: number;      // 0..30
  backsweepDeg: number;  // 0..15
}

export interface CockpitSetup {
  id: SetupId;
  label: string;                   // 'Current' | 'New' | 'Option C'
  stem: StemSpec;
  bar: HandlebarSpec;
  integratedPresetId?: string;     // present only while a fixed integrated preset is unchanged
}

export interface ComparisonState {
  version: 1;
  htaDeg: number;                  // shared, 65..76
  setups: CockpitSetup[];          // 2 or 3; setups[0] is always A (baseline)
}

export interface Widths {
  hoodCcMm: number;
  hoodOoMm: number;
  dropsCcMm: number;
  dropsOoMm: number;
}

export interface Point3D { x: number; y: number; z: number; } // millimetres; right side (z >= 0)

export interface SetupKinematics {
  widths: Widths;
  htaRad: number;
  stemElevRad: number;
  stackAlongSteererMm: number;
  steerer: Point3D;
  clamp: Point3D;
  shoulder: Point3D;   // end of swept tops (right side; mirror z for left)
  tops: Point3D;       // tops hand reference at 60% sweep (right side)
  hoods: Point3D;      // right side
  drops: Point3D;      // right side
  dropTail: Point3D;   // visual-only tail (right side)
}

export interface PointDelta { dx: number; dy: number; dw: number; } // B - A; dw = 2*(zB - zA); clamp dw = 0
export interface DeltaResult { clamp: PointDelta; tops: PointDelta; hoods: PointDelta; drops: PointDelta; }
```

### 3.2 Catalog, compatibility and export types

```ts
export type PresetKind = 'handlebar' | 'stem' | 'cockpit';
export type BarGeometry = Omit<HandlebarSpec, 'name'>;
export type StemFitGeometry = Pick<StemSpec, 'lengthMm' | 'angleDeg' | 'clampStackMm'>;

/** Reserved for v1.2; optional now, must be ignored by v1.0 UI. */
export interface CompatibilityMeta {
  material?: 'alloy' | 'carbon' | 'other';
  clampZoneMm?: number;
  faceplateWidthMm?: number;
  faceplateType?: 'equal-gap-4bolt' | 'zero-gap-top-first' | 'snap-on-220' | 'unknown';
  routing?: 'external-groove' | 'round-external-ok' | 'internal-only' | 'internal-and-external' | 'unknown';
  steererDiameter?: '1-1/8"' | '1-1/4"';
  barBoreMm?: 31.7 | 31.8;
}

export interface CatalogMeta extends CompatibilityMeta {
  id: string;                 // kebab-case, unique
  name: string;
  sourceUrl: string;
  modelYearOrSku: string;
  lastVerified: string;       // YYYY-MM-DD
  measureMethod?: WidthMode;  // required for handlebar & cockpit bar geometry
  sourceNote?: string;
}

export type CatalogPreset =
  | { kind: 'handlebar'; meta: CatalogMeta; spec: BarGeometry }
  | { kind: 'stem'; meta: CatalogMeta; spec: StemFitGeometry }
  | { kind: 'cockpit'; meta: CatalogMeta; stem: StemFitGeometry; bar: BarGeometry };

export type UserPreset =
  | { id: string; kind: 'handlebar'; name: string; savedAt: string; spec: BarGeometry }
  | { id: string; kind: 'stem'; name: string; savedAt: string; spec: StemFitGeometry };

export interface ExportBundleV1 {
  schema: 'coach-tommy-cockpit/export';
  version: 1;
  exportedAt: string;         // ISO timestamp
  comparison: ComparisonState;
  userPresets: UserPreset[];
}
```

Rules:

- Ranges are enforced at input boundaries and in `decodeHash`/import validation. Core functions never emit `NaN`/`Infinity` for valid inputs.
- `widthMode` is the user's input convention; `widthMm` stays unchanged when the mode changes (only its interpretation and the derived widths change). Presets carry their `measureMethod` as `widthMode` so selecting a Deda O-O bar or FSA drop-end bar does the conversion automatically.
- `integratedPresetId` is set only by applying a catalog `cockpit` preset. Editing stem `lengthMm`/`angleDeg`/`clampStackMm` or any bar field clears it (detaches to custom). Editing `spacersMm`, `dustCapMm` or `htaDeg` keeps it (those are bike/rider parameters, not the cockpit).

### 3.3 Core function contracts

```ts
// src/core/kinematics.ts
export function normalizeWidths(bar: HandlebarSpec): Widths;
export function computeSetup(setup: CockpitSetup, htaDeg: number): SetupKinematics;
export function computeDelta(a: SetupKinematics, b: SetupKinematics): DeltaResult;

// src/core/summary.ts
export function summarizeDelta(delta: DeltaResult, setupLabel?: string): string;

// src/core/urlCodec.ts
export type DecodeResult =
  | { ok: true; state: ComparisonState }
  | { ok: false; reason: string; state: ComparisonState }; // state = fallback default
export function encodeState(state: ComparisonState): string; // leading '#'
export function decodeHash(hash: string, fallback: ComparisonState): DecodeResult;

// src/core/markdown.ts
export function toMarkdown(state: ComparisonState): string;
```

All formulas, constants and expected numeric values are defined in [`04-kinematics-and-verification-spec.md`](04-kinematics-and-verification-spec.md). Do not duplicate trigonometry into components or helpers outside `kinematics.ts`.

## 4. State & data flow

- `useReducer(comparisonReducer, initialState)` in `App.tsx`. `ComparisonState` is the single source of truth for geometry; UI-only state (active setup tab, active mobile view, display toggles `grid`/`dimensions`/`labels`, stage zoom/pan, drawer/dialogs/toasts) stays in local React state and is not serialized. Viewport zoom/pan may only transform the SVG viewBox/group; it must never mutate coordinates, deltas or state.
- **Initial state resolution:** valid URL hash → decoded state; otherwise → `defaultScenario`. Invalid hash → `defaultScenario` + one-time non-blocking toast (see §5).
- **Derived data:** `useMemo` over `[state]` computes `SetupsKinematics[]`, `DeltaResult` for B−A (and C−A when 3 setups), `summaries`, width summary rows. Views and readouts receive only computed millimetres — zero trig in components.
- **Reducer actions:** `SET_HTA`, `SET_WIDTH_MODE`, `SET_STEM_FIELD`, `SET_BAR_FIELD`, `APPLY_HANDLEBAR_PRESET`, `APPLY_STEM_PRESET`, `APPLY_COCKPIT_PRESET`, `COPY_A_TO_B`, `SWAP_A_B`, `ADD_THIRD_SETUP`, `REMOVE_THIRD_SETUP`, `RESET_DEFAULT`, `LOAD_STATE` (JSON import / hash load).
  - `SET_*_FIELD` and `SET_WIDTH_MODE` clear `integratedPresetId` only for the fields/edits listed in §3.2 (spacers, dust cap and HTA never detach).
  - `COPY_A_TO_B`: deep-copies A's stem, bar and `integratedPresetId` into B; keeps IDs, labels and colours; leaves C untouched.
  - `SWAP_A_B`: swaps stem, bar and `integratedPresetId` between slots A and B; slot IDs/labels/colours stay fixed; delta signs flip naturally.
  - `ADD_THIRD_SETUP`: clones current B into C (`id: 'C'`, `label: 'Option C'`); only allowed when `setups.length === 2`. `REMOVE_THIRD_SETUP` pops C.
  - `RESET_DEFAULT`: returns the seeded Propain Terrel CF M scenario with 2 setups (A 90/−6 Zipp XPLR, B 100/−17 Zipp XPLR; 70.5° HTA, 10 mm spacers, 10 mm dust cap, 40 mm clamp).
- Pure reducer tests cover copy/swap invariants, integrated detach rules, third-setup add/remove, reset, HTA/field boundaries.

## 5. URL codec, persistence & exports

### 5.1 Share URL hash

Compact, versioned, readable hash updated with `history.replaceState` (no history spam) after a ~250 ms debounce; initial load reads `window.location.hash`:

```
#v=1&hta=70.5&a=90,-6,10,10,40,420,cc,70,115,0,5,3&b=100,-17,10,10,40,420,cc,70,115,0,5,3
```

- Shared keys: `v=1` (required), `hta=<deg>`.
- Setup token `a=`, `b=`, optional `c=`, fixed field order (12 comma-separated values):
  `lengthMm,angleDeg,spacersMm,dustCapMm,clampStackMm,widthMm,widthCode,reachMm,dropMm,riseMm,flareDeg,backsweepDeg`
- Width codes: `cc` → `hood-cc`, `oo` → `oo`, `dc` → `drop-cc`.
- Labels are not encoded; labels are derived from slot (`Current`, `New`, `Option C`). Applying a catalog preset does not need to survive in the URL — geometry does.
- **Validation is strict:** unknown/missing `v`, missing `a`/`b`, wrong token count, non-finite number, out-of-range value, or unknown width code ⇒ `ok: false`, fallback to `defaultScenario`, UI toast: “That shared link couldn't be read — loaded the default comparison.” Never throw.
- Default seeded state with no hash on first load stays clean (hash written on first state change). “Copy share link” always builds the full encoded absolute URL (Web Share API when available, otherwise clipboard copy), with toast confirmation.
- Unit tests: round-trip equality for default, 3-setup, all width modes, boundary values; malformed/partial/out-of-range examples fall back safely; old/unknown versions reject cleanly.

### 5.2 Local storage

- `cockpit-comparator:v1:user-presets` → JSON `UserPreset[]` (validated on read; corrupted entries ignored; corrupt whole blob → `[]` + one-time notice).
- `cockpit-comparator:v1:saved-comparisons` → reserved for v1.1 “My Garage”; not written in v1.0.
- If `localStorage` is unavailable/quota-blocked, fall back to in-memory storage for the session and show a small notice; never crash.

### 5.3 JSON export / import

- Export downloads `coach-tommy-cockpit-<YYYY-MM-DD>.json` containing `ExportBundleV1` (`schema`, `version`, `exportedAt`, `comparison`, `userPresets`).
- Import (file picker `.json`) validates schema string, version, `comparison` (2–3 setups, all fields/ranges), and `userPresets`. On success: imported comparison replaces current state; imported user presets are merged by `id` (existing local presets not present in the bundle are kept); toast reports counts. On failure: friendly error toast/dialog, state unchanged. Never use `eval`; only `JSON.parse` + explicit validators.

### 5.4 Markdown delta export

`toMarkdown(state)` returns a deterministic GFM block for pasting into forum posts: title, frame HTA, setup summary (stem + bar + derived widths), plain-English summary line, and delta table (B−A, plus C−A when present) with 0.1 mm precision. Unit-test a snapshot of the seeded Propain Terrel default scenario.

## 6. Catalog curation and seed candidates

Requirements:

- **12–20 curated entries total** (target 18: ≈12 handlebars, 4–5 stems, 2–3 integrated cockpits). Minimum 12 entries required for v1.0 acceptance.
- Every entry passes `presets.test.ts`: unique kebab-case id, non-empty name, absolute `sourceUrl`, `modelYearOrSku`, `lastVerified` matching `YYYY-MM-DD`, `measureMethod` present for handlebar/cockpit, geometry values within ranges, `spec.widthMode === meta.measureMethod` for bars.
- Coverage must include: hood-c-c, O-O, drop-end, flare > 0, rise ≠ 0, backsweep > 0, a stem with clampStack ≠ 40 mm, at least one integrated cockpit, the seeded default bar (Zipp Service Course 70 XPLR 42 cm) and the legacy reference bars (PRO PLT Compact 38, Accent Cyclone integrated candidate).
- Candidate values below are working notes from the transcripts and Gemini visual-reference conversation — **re-verify every number against the manufacturer page/datasheet before committing and record the exact source URL + year/SKU**. Never invent missing spec values; drop or replace a candidate instead.

| Kind | Candidate model | Working geometry from transcripts | Review note |
|---|---|---|---|
| handlebar | PRO PLT Compact 38 (2021, PRHA0341) | 380 `hood-cc`, 75 / 128, rise 0, flare 0°, backsweep 0° | 2021 gen is 75/128; MY2025 is 70/125 — keep them distinct. Legacy Fuji-scenario bar; keep as catalog preset + v2 fixture |
| handlebar | Coefficient RR (38 cm) | 380 `hood-cc`, 77 / 127, rise 0, flare 7°, backsweep 12° | 15° downslope and 56 mm clamp zone go in `sourceNote` / compatibility field; downslope not modelled. Legacy Fuji-scenario bar; keep as catalog preset + v2 fixture |
| handlebar | Zipp SL 80 Race (38 cm) | 380 `hood-cc`, 80 / 125, rise 0, flare 5°, backsweep 0° | 8° outsweep not modelled (note); external grooves |
| handlebar | PRO Discover 12 (38 cm, PRHA0662) | 380 `hood-cc`, 70 / 110, rise 0, flare 12°, backsweep 0° | 3° outsweep not modelled (note); external groove; 100 mm round centre |
| handlebar | Syncros HB-R502-AL2 (360 mm) | 360 `hood-cc`, 67 / 115, rise 0, flare 12°, backsweep 0° | Verify top profile/backsweep from Syncros/Scott manual |
| handlebar | Deda Superzero RS Alloy (38 cm O-O) | 380 `oo`, 75 / 120, rise 0, flare 6°, backsweep 0° | O-O at lever position ⇒ hood C-C 356.2; verify routing/external grooves |
| handlebar | FSA Energy Super Compact (38 cm) | 380 `drop-cc`, 70 / 120, rise 0, flare 4°, backsweep 0° | Drop-end C-C ⇒ hood C-C ≈ 363.2; verify exact version |
| handlebar | Deda Zero2 RHM (42 cm O-O) | 420 `oo`, 75 / 130, rise 0, flare 0°, backsweep 0° | Tests O-O normalization |
| handlebar | Zipp Service Course 70 XPLR (42 cm) | 420 `hood-cc`, 70 / 115, rise 0, flare 5°, backsweep 3° | 11° outsweep / ~480 mm drops not modelled (note; single-flare model gives 440.1 Drop C-C). **Seeded default bar in both setups A and B** |
| handlebar | Specialized Hover Alloy (40 cm) | 400 `hood-cc`, 75 / 123, rise +15 mm, flare 0°, backsweep 0° | Riser-bar coverage |
| handlebar | Ritchey VentureMax (42 cm) | 420 `hood-cc`, 76 / 102, rise 0, flare 24°, backsweep 4.6° | High flare + sweep coverage |
| handlebar | ACID Road OMNE 5° 120 (36 cm) | 360 `hood-cc`, 70 / 120, rise 0, flare 5°, backsweep 0° | Budget 360 mm + mild flare |
| stem | Profile Design 1/Seventeen | 100 mm, −17°, clampStack 40; faceplate 40 mm, equal-gap 4-bolt; alloy | Faceplate/torque data optional (v1.2); from transcript |
| stem | Zipp Service Course SL B2 | 100 mm, −17°, clampStack 41; faceplate 47 mm, equal-gap 4-bolt; alloy | From transcript |
| stem | Zipp Service Course B2 | 100 mm, −6°, clampStack 41; faceplate 47 mm, equal-gap 4-bolt; alloy | From transcript |
| stem | Ritchey Comp 4-Axis-44 | 100 mm, −6°, clampStack 44; faceplate 44 mm, equal-gap 4-bolt; alloy | ClampStack ≠ 40 coverage |
| stem | FSA Energy | 100 mm, −6°, clampStack 40; alloy | Verify faceplate width if populating compatibility |
| cockpit | Accent Cyclone Disc Carbon 420 × 110 (610-11-283_ACC) | Integrated: 110 mm effective stem (angle unverified; −7° to −8° typical, **verify before committing**), bar 420 `hood-cc`, reach 100, drop 127, rise 0, flare 0°, backsweep 0° | Candidate from Gemini share; fixed preset only; never guess the stem angle — omit or replace until verified. |
| cockpit | 1–2 more integrated entries (e.g. Deda Alanera / PRO Vibe Evo / Syncros / Canyon families) | TBD — not numerically specified in transcripts | Must verify effective stem length/angle + bar geometry from manufacturer docs; fixed preset only. |

Reference fleet frame data from the Gemini share (Propain Terrel CF M, 2020 Fuji Jari Carbon 1.1 56, Accent Cyclone Disc L) is recorded in [05 Appendix B](05-visual-direction.md) for v2.0 fixtures. Do not add frame-level parameters to v1.0 or ship unverified frame data.

**Verified catalog outcome (2026-12-28, `src/data/presets.ts`):** 18 entries total — 12 handlebars, 4 stems, 2 integrated cockpits. Re-verification against manufacturer/authorised-dealer pages changed these working notes:

- **Accent Cyclone:** omitted — its effective stem angle is still unpublished (chart lists width and stem length only). Replaced by two verified integrated cockpits: **Syncros Creston iC SL X 420 × 100** (official page; -6°, 16° flare, 60/115 reach/drop, 420 mm; clamp stack 40 mm and backsweep 0° explicitly noted as nominal) and **Deda Alanera DCR 420 × 100 (O-O)** (authorised dealer: 75/130 reach/drop, −8° stem angle, O-O width convention; flare/backsweep/rise/clamp stack noted nominal 0°/40 mm).
- **Specialized Hover Alloy 40:** official page currently lists **70 mm reach / 103 mm drop / 12° flare / 15 mm rise**; catalog uses those verified values instead of the working note (75/123, 0° flare).
- **Ritchey Comp 4-Axis-44:** official page lists **42 mm steerer height** (clamp stack) and 44 mm faceplate; working note 44 mm was bar clamp width and is corrected to 42 mm.
- **Ritchey WCS VentureMax 42:** official page lists **75 mm reach / 102 mm drop / 24° flare / 4.6° backsweep / 6° flare-out** (flare-out not modelled); width measured at initial bend is mapped to Hood C-C with note.
- **PRO PLT Compact 38:** PRO archive confirms **PRHA0341 = 380 mm, 75/128**; current PRO page lists newer PRHA0644–0649 generation.
- **Zipp Service Course 70 XPLR / SL 80 Race:** SRAM pages confirm the seeded 70/115/5°/11° outsweep/3° backsweep values and 80/125/5° flare/8° outsweep for SL 80 Race; unmodelled outsweeps are noted per preset.
- **PRO PLT stem:** 40 mm stack height confirmed via authorised dealer listings; official PRO page lists AL2014, ±6°/±17°, 31.8 mm.

## 7. UI / UX specification

### 7.1 Mobile (<768 px) — thumb-first

- **Compact header (~48 px):** Coach Tommy icon + “Coach Tommy Cockpit” title; HTA quick pill (shows current value, e.g. `70.5°`; opens quick chips); Share button; overflow menu (Copy A→B, Swap A↔B, Copy Markdown, Export JSON, Import JSON, Reset default, About).
- **Sticky blueprint dock (~42–46 vh):** white drafting sheet on warm paper (`05 §5.3`, `§6`):
  - **Stage toolbar:** segmented `Side | Top | Front` switch; `Display` popover with `Grid` / `Dimensions` / `Labels` toggles plus zoom `−`/`+`; visible `Fit` and `Cockpit` (`Zoom to cockpit`) icon buttons with accessible labels/tooltips; one-line legend (`● A Current · ◆ B New`, `Baseline` tag on A). All targets ≥44 px.
  - One crisp SVG canvas, equal aspect ratio, same equal-aspect scale for all active setups; mm grid, axes + scale bar, shape/dash-coded markers, direct labels, collision-nudged delta callouts and hover/tap readouts; drag/pinch pan and zoom.
  - **Plain-English summary** pinned directly beneath the canvas (up to 2 lines; full text in title/aria), followed by compact **KPI chips** (`B vs A`: Hood ΔReach, ΔStack, ΔWidth; signed 0.1 mm + direction word).
  - A compact **“Delta table”** trigger/drawer reachable here (one tap): opens a bottom sheet containing the setup cards, grouped delta table (Clamp/Tops/Hoods/Drops; ΔX, ΔY, ΔW for B−A and C−A) and derived widths per setup.
- **Scrollable control sheet (remaining viewport):**
  - Setup tabs `A Current | B New` (+ `C Option C` when present) + Copy A→B button.
  - Active setup editor: preset strip (Load preset, Save current bar, Save current stem; integrated badge when active); primary groups:
    - **Stem:** Length, Angle, Spacers (quick stem pills, e.g. `90 / −6°`, `100 / −17°`, `110 / −17°`).
    - **Handlebar:** Width + width-mode control + derived widths readout, Reach, Drop, Flare; collapsible “More bar geometry” (Rise, Backsweep).
    - **Advanced accordion:** Dust cap, Clamp stack, Add third setup / Remove third setup.
  - All primary controls reachable with one thumb; no horizontal overflow at 360 px; touch targets ≥44×44 px.

### 7.2 Desktop (≥1024 px) — analytical workspace

- **Blueprint stage sheet:** all three views visible simultaneously (no switch needed) inside one white drafting sheet on `#f6f4f0`: Side panel prominent on the left spanning the height of the stage; Top and Front stacked in the right column. One shared toolbar above the stage with `Grid` / `Dimensions` / `Labels` toggle chips and zoom `−` / `+` / `Fit all` / `Zoom to cockpit`; legend card top-left of the stage; per-view uppercase eyebrow + graphic scale bar. Drag to pan when zoomed.
- **Readout directly beneath the stage:** KPI strip (B vs A; small `B vs A | C vs A` switch when C present) + summary line, then Setup cards (2–3 columns) and the grouped delta table. These stay visible without scrolling past the controls.
- **Controls panel** on the right (sticky sidebar ~380–400 px) with Setup tabs and the full setup editor; Copy A→B / Swap / Reset accessible.
- Medium widths (768–1023 px): single-column layout reusing the setup tabs; views can use a 2-column grid (Side + one of Top/Front) or the mobile dock switch, but nothing may overflow horizontally; KPI strip/setup cards/delta table follow the stage.
- At ≥1280 px, optional expanded Side panel; keep labels readable (no overlapping callouts; collision avoidance in `svgHelpers`).

### 7.3 Controls behaviour

- **`NumericStepper`:** `−` / value / `+` step buttons (press-and-drag/hold optional), thin range slider for continuous parameters (`05 §7.5`), quick chips/pills where defined (`01 §6.3`, including e.g. `90 / −6°`, `100 / −17°`, `110 / −17°`), and tap-to-type exact entry. Clamp on commit (blur/Enter); Escape reverts; invalid text reverts silently with no state change. Show unit suffix (`mm`, `°`). Label every control with `<label>`/`aria-label`.
- **`WidthModeControl`:** 3-option segmented control (`Hoods C-C`, `O-O`, `Drops C-C`) with helper text for the active mode; always-visible derived line: `Hood C-C 363.2 · Drop C-C 380.0 · Drop O-O 403.8 mm`; warning if inferred Hood C-C < 250 mm (“Check drop/flare/width — derived hood width looks unrealistic”); never blocks editing.
- **`ViewportControls`:** `Grid` / `Dimensions` / `Labels` toggles; zoom `−` / `+`; `Fit all` resets every view to the auto-fit bounding box of all active setups (+ label/callout padding); `Zoom to cockpit` centres each view on the union bounds of active clamp/shoulder/hoods/drops geometry (+ padding). Keyboard accessible buttons with aria-labels/tooltips; `+`/`−` and Fit/Cockpit update local viewBox state only; drag/pinch pan; double-click/double-tap the canvas returns to `Fit`; `Fit` can be triggered from the keyboard. On mobile (<768 px) grid/dims/labels and +/− live in the `Display` popover, while `Fit` and `Cockpit` stay visible; at ≥1024 px all are visible in the stage toolbar.
- **`KpiStrip` + `SetupCards`:** purely derived from `DeltaResult`/`SetupKinematics`; KPI labels/words follow `04 §8` rounded/meaningful-change rules (`longer`/`shorter`, `higher`/`lower`, `wider`/`narrower`, `unchanged`), no good/bad green-red colouring; B−A by default with a small `B vs A | C vs A` toggle only when C is present. Setup cards show per-setup stem/bar summary + Clamp/Hoods/Drops `X / Y / W` values and widths; mobile shows them in the delta drawer (`05 §7.2–§7.3`).
- **`PresetPicker`:** searchable sheet/dialog with sections: Handlebars, Stems, Integrated cockpits, My presets. Each row shows key geometry chips and a source link/provenance line. Apply:
  - handlebar preset → sets `bar` geometry (including `widthMode` & `name`) and clears `integratedPresetId`;
  - stem preset → sets `lengthMm`, `angleDeg`, `clampStackMm` and clears `integratedPresetId`; leaves `spacersMm` and `dustCapMm` untouched;
  - cockpit preset → sets stem fit geometry + bar geometry, sets `integratedPresetId`, shows badge; leaves `spacersMm`, `dustCapMm`, `htaDeg` untouched;
  - my preset → applies saved geometry for its kind, clears `integratedPresetId`.
- **`CustomPresetDialog`:** name field (trimmed, non-empty, max 60 chars), saves current bar or stem to `localStorage` with `user-<timestamp/random>` id; duplicate names allowed but ids unique; delete requires confirmation.
- **Toasts:** accessible `role="status"` live region; used for copy success, import/export result, malformed hash notice, storage unavailable.

### 7.4 Visual & accessibility rules

The full visual system, tokens, layout sketches and acceptance checklist are in [`05-visual-direction.md`](05-visual-direction.md); this is the implementation summary.

- **Direction:** light technical blueprint — warm paper page `#f6f4f0`, white drafting sheets `#ffffff` with `1px solid #e3ded6` + `14px` radius, fine mm grid, axis labels, scale bars, pill quick presets, tabular numerals, quiet chrome. Do not copy Gemini's dark Lumi cards, Google Sans, gradients, or slate/blue theme.
- **Setup encoding:** A `#14535c` teal + circle + solid line; B `#c2571f` orange + diamond + long-dash; C `#6b4fa3` violet + triangle + dotted. Never colour-only encoding: legend card (Baseline tag on A), direct labels, shape markers and dash patterns always present. Use `--accent-hover` `#a74717` for small orange text on light surfaces; setup lines ≥3:1, body/muted text ≥4.5:1.
- **Blueprint interactions:** marker tooltips/readouts show setup, point, view-relevant coordinates + B/C−A delta; primary delta callouts near Hoods (and Drops when different) use exact `04 §6` values; `Grid` / `Dimensions` / `Labels` toggles and `Fit all` / `Zoom to cockpit` / `−` / `+` affect local view state only. No green/red “good/bad” delta colouring.
- **Accessibility:** SVG has `role="img"` + descriptive `aria-label`; textual delta table/summary is the accessible equivalent; all toolbar/chip/stepper targets ≥44×44 px; visible focus rings; dialogs/drawers trap focus and close on Escape; `prefers-reduced-motion` disables zoom/view transitions; tooltips dismiss on Escape/blur.
- **Responsive:** no horizontal page overflow at 360 px; table/drawer may scroll only inside its bounded card; at 390×844 dock stays ~42–46 vh with active SVG + toolbar + summary + KPI chips.
- **Performance/assets:** no external fonts/scripts or runtime network calls; avoid loading `hero.jpg` in the critical path (405 KB) — header uses `icon.jpg` (37 KB); hero art appears only in the About dialog/README.

## 8. Phased execution

### Phase 1 — Scaffold & pure core (`V1-001` … `V1-009`)

1. Initialize Vite + React + TS at the repo root; add Tailwind v4 + `@tailwindcss/vite`; add Vitest; configure `vite.config.ts` (`base: '/coach-tommy-cockpit/'`, react + tailwind plugins); set `tsconfig` strict + `noUncheckedIndexedAccess`; add npm scripts (`dev`, `typecheck`, `test`, `build`, `preview`).
2. Move `assets/` → `public/assets/`; replace `index.html` with the Vite entry using the same title, description, favicon and brand meta (coming-soon markup lives in git history); create minimal `src/main.tsx`, `App.tsx`, `index.css` placeholder.
3. Implement `core/types.ts`, `core/kinematics.ts` (including `normalizeWidths`), `core/summary.ts`, `core/urlCodec.ts`, `core/markdown.ts`, `data/defaultScenario.ts`.
4. Write `kinematics.test.ts` with mandatory TC1–TC6 at ±0.02 mm plus edge cases from `04 §9`; tests for summary, url codec, markdown, default scenario; keep `core/` free of React/DOM imports.
  5. **Gate:** `npm run typecheck`, `npm test`, `npm run build` all pass; TC1–TC6 ±0.02 mm; no trigonometry outside `core/kinematics.ts`; no `any`. `npm run check:purity` also passes.

### Phase 2 — Orthographic SVG rendering engine (`V1-010` … `V1-015`)

1. Implement `svgHelpers.ts`: multi-setup bounding boxes across Side/Top/Front (with room for labels/dimensions), 1 mm = 1 SVG unit viewBox, equal aspect ratio, adaptive grid intervals (`100/50/20/10 mm`), blueprint axes/scale-bar geometry, dimension arrows + delta callouts, shape/dash marker mapping, label/callout collision nudge, `Fit` / `Zoom to cockpit` bounds + zoom/pan viewBox helpers, with unit tests.
2. Implement `SideViewSvg.tsx`, `TopViewSvg.tsx`, `FrontViewSvg.tsx` as pure renderers from `SetupKinematics`/deltas: steerer axis, dust cap, spacers, stem clamp/body, bar/swept tops/hoods/drops/tail geometry per `04 §7`; markers Clamp/Tops/Hoods/Drops with setup shape + dash encoding; both left/right mirror in Top/Front; delta callouts, direct labels and marker hover/tap/focus readout; no trig in components.
3. Implement `CockpitViewport.tsx`, `ViewportControls.tsx`, `ViewportLegend.tsx`: white blueprint stage sheet on warm paper; mobile sticky dock (~42–46 vh) with Side | Top | Front switch, `Display` popover (Grid/Dimensions/Labels + −/+), visible Fit/Cockpit buttons, one-line legend; desktop 3-view stage (Side primary + Top/Front stacked) with shared toolbar and legend card; local zoom/pan/fit/cockpit state only. Wire the seeded Propain Terrel default scenario into `App` temporarily so views can be verified.
4. **Gate:** seeded Terrel scenario renders correctly in all three views at desktop ≥1024 px and 390×844; same scale across setups; side view shows 70.5° steering geometry and A 90/−6 vs B 100/−17; top/front show shared 420 mm hood width and flared drops; Δ values match +12.4 / −16.6 (TC6); Fit/Zoom to cockpit/pan do not alter numbers; altering state updates all three views smoothly (~60 fps); `05 §11` blueprint checks pass (no clipping/overlap, shape encoding); Phase 1 tests stay green.

### Phase 3 — State, controls, presets & readouts (`V1-016` … `V1-027`)

1. Implement `state/comparison.ts` reducer + tests (`§4`).
2. Build controls: `NumericStepper`, `WidthModeControl`, `SetupTabs`, `SetupEditor`, `AdvancedPanel`, `PresetPicker`, `CustomPresetDialog`; `AppHeader` + overflow menu; `Toast`; style all per `05 §7.5`.
3. Curate `data/presets.ts` to 12–20 verified entries with complete metadata (`§6`); implement metadata completeness test; ensure seeded default Zipp Service Course 70 XPLR 420 and legacy reference bars (PRO PLT Compact 38, Accent Cyclone candidate if verified) are present and correct.
4. Implement `data/storage.ts` + tests: custom presets, JSON bundle export/import, corrupted storage handling; wire in-memory fallback.
5. Implement `KpiStrip`, `SetupCards`, `DeltaSummaryBar` + `DeltaTable` (setup cards + table in mobile drawer, KPI strip + all readouts visible on desktop) with 0.1 mm formatting, direction words, width summary per setup.
6. Compose mobile layout (`§7.1`) and desktop layout (`§7.2`); implement Copy A→B, Swap A↔B, Add/remove 3rd setup, Reset, integrated detach; persist custom presets.
7. **Gate:** full 390×844 single-thumb walkthrough (every primary parameter reachable/adjustable, no horizontal overflow, blueprint dock stays visible, view switching/display toggles/zoom-fit work); seeded Terrel delta table, KPI values, setup cards and summary match TC6; `05 §11` visual acceptance checklist passes; custom preset survives reload; copy/swap/add-third behaviour verified by tests + manual; catalog test passes; keyboard/focus/contrast/touch-target checks pass; `typecheck` + `test` + `build` green.

### Phase 4 — Sharing, export, deploy & polish (`V1-028` … `V1-033`)

1. Implement `useUrlSync`: debounced `history.replaceState` hash writes; read hash on mount; invalid hash fallback + toast; Copy share link (Web Share API → clipboard fallback + toast).
2. Wire Copy Markdown (uses `toMarkdown`) and JSON export/import actions in header/menu; About/help dialog with view legend, assumptions, provenance disclaimer and lazy hero art if desired.
3. Add `.github/workflows/ci.yml` (pull_request + push: Node LTS, npm ci, typecheck, test, build) and update `deploy.yml` to build and upload `dist/` (keep Pages permissions/concurrency; set GitHub Pages source to GitHub Actions). Verify deployed URL works under `/coach-tommy-cockpit/`.
4. Polish: no console errors/warnings, no runtime network requests after load, responsive edge checks (360 px, 390×844, 768 px, 1024 px, 1440 px), empty/error states, `05 §11` visual acceptance checklist, no dark-theme/Google-blue leakage, README/AGENTS updates including `docs/05-visual-direction.md`, tick v1.0 roadmap boxes with evidence.
5. **Gate (v1.0 exit):** all items in `02-roadmap.md` v1.0 checked; `npm ci && npm run typecheck && npm test && npm run build` passes with zero warnings; share URL opens identical comparison in fresh incognito tab; malformed URL falls back with notice; JSON export → import round-trip restores comparison + custom presets; live GitHub Pages URL serves the app (coming-soon page gone); manual mobile + desktop verification passes including `05 §11`.

## 9. CI/CD and deployment

- **`ci.yml`:** triggers `pull_request` and `push` (all branches except maybe main duplicates deploy; acceptable). Steps: `actions/checkout@v4`, `actions/setup-node@v4` with Node 22 LTS + npm cache, `npm ci`, `npm run typecheck`, `npm test`, `npm run build`. Upload build artifact optional for debugging.
- **`deploy.yml`:** triggers `push` to `main` + `workflow_dispatch`; permissions `pages: write`, `id-token: write`; concurrency `pages`; steps: checkout, setup-node, `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, `actions/upload-pages-artifact@v3` with `path: dist`, `actions/deploy-pages@v4`. (Current workflow uploads `path: .` — it must be changed to `dist`.)
- **GitHub Pages settings:** source = “GitHub Actions”. Vite `base` must match the repo path; assets referenced through the bundler/Vite base helper so the app works at the subpath.
- `.nojekyll` can be kept in the repo root for compatibility; the artifact uploader does not require it.
- No environment secrets; no server. Rollbacks via git revert/redeploy from main.

## 10. Verification recipe (for the implementing agent)

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run preview   # manual check at http://localhost:4173/coach-tommy-cockpit/
```

- Use browser automation (`agent-browser`) or browser devtools at **390×844** and **1440×900**:
  - Page loads without console errors; zero network requests after initial load (block/disable cache or inspect network log).
  - Blueprint stage renders: Side/Top/Front views display; switching mobile tabs responds; Grid/Dimensions/Labels toggles work; markers use A circle/solid, B diamond/long-dash, C triangle/dotted; zoom `−/+`, Fit and Zoom to cockpit work without changing any table/number values; labels/callouts do not clip or overlap in default scenario.
  - Default scenario text and numbers match `01 §6.7` / `04` TC6 (see `05 §11` full checklist, including KPI strip and setup cards).
  - Copy share link → new incognito window → identical state.
  - Save custom bar → reload → still in picker; export JSON → reset/clean storage → import → state + presets restored.
  - Keyboard tab order, focus rings, dialog/drawer close via Escape, no horizontal scrollbar at 360 px; `prefers-reduced-motion` disables stage transitions.
- Do not weaken or delete a failing ground-truth test to make a gate pass; fix the implementation (or, if the spec itself is wrong, update `04` + tests deliberately with a note in docs).

## 11. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Trig / sign-convention bugs hide in SVG output | Pure `core/kinematics.ts`, TC1–TC6 ±0.02 mm mandatory, extra edge tests, no trig in components |
| Catalog specs drift or are misread across generations/brands | Provenance metadata required, verify every value + source URL, `measureMethod` per bar, `sourceNote` for unmodelled quirks, conservative omissions |
| Mobile UI becomes cluttered with 11+ inputs | Sticky dock + primary/advanced separation + collapsible “More bar geometry”; enforce single-thumb gate at 390×844 |
| Scope creep from the richer transcripts / Gemini visual reference | 01 non-goals + 02 roadmap gating + 05 visual direction; v1.1+ and full-bike v2.0 items stay parked |
| Visual clutter / overlapping SVG labels or callouts on small screens | `svgHelpers` collision nudge + toggleable Labels/Dimensions + blueprint acceptance checklist (`05 §11`); textual table/summary always available |
| URL format breaks over time | Versioned `v=1`, strict decoder, round-trip/malformed tests, fallback default |
| Tailwind v4 config drift | CSS-first `@import "tailwindcss";` with `@tailwindcss/vite`, brand tokens in `index.css` theme; no PostCSS boilerplate |
| Hero art bloats load | Header uses `icon.jpg`; `hero.jpg` only lazy in About/README; no external fonts/scripts |
| Data or localStorage unavailable | Try/catch wrappers, in-memory fallback, user-facing notice; URL remains the primary state |
| Accessibility regressions on custom SVG | Direct labels + textual table/summary, contrast checks, 44 px targets, focus management, aria-labels |

## 12. Definition of done (v1.0)

- All v1.0 roadmap items (`V1-001` … `V1-033`) checked with links/evidence.
- Every phase gate satisfied; CI and deploy workflows green on `main`; live URL serves the tool at the project subpath.
- `docs/` matches implementation (any deviation recorded here, in `04`, or in `05`); README and AGENTS pointers updated; `LICENSE` present.
- `05-visual-direction.md §11` visual acceptance checklist passes at 390×844 and 1440×900; no dark Lumi/Google-blue leakage; full-bike silhouette/frame-tab/alignment features remain in v2.0.
- No leftover debug UI, no TODOs in shipped code that block the wedge, no out-of-scope features merged.

## 13. Implementation notes & documented deviations (2026-12-28)

- **Executed phases:** Phase 1 → Phase 4 in order; local gates verified with `npm run typecheck`, `npm run check:purity`, `npm test` (166 tests across 10 files), `npm run build` (zero warnings; 345 kB JS / 104 kB gzip, 25 kB CSS) and `npm run preview` at `http://127.0.0.1:4173/coach-tommy-cockpit/`. Preview load: 5 same-origin requests (`index.html`, bundled JS/CSS, `icon.jpg`), zero external/network calls after load, `hero.jpg` not requested until the About dialog opens, no console errors/warnings.
- **Additive pure helpers (no formula changes):** `SetupKinematics.clampZoneEnd` (end of the flat clamp zone, right side) and `computeSteererSegments(setup, htaDeg)` were added in `src/core/kinematics.ts` + tests so SVG views receive precomputed stack endpoints instead of re-deriving trigonometry. Shared formatting (`src/core/format.ts`) and validators (`src/core/validation.ts`) keep components/state free of duplicated logic.
- **Viewport/UI:** `BlueprintPrimitives.tsx` and `blueprintModel.ts` factor shared SVG primitives and pure marker/label/callout/arrow layout so `SideViewSvg`/`TopViewSvg`/`FrontViewSvg` stay declarative renderers. Annotation placement includes marker/axis/scale obstacles and extra callout candidates to avoid overlaps on tight mobile views. `Modal.tsx` provides the shared focus-trapped dialog/drawer used by PresetPicker, CustomPresetDialog, the mobile delta drawer and AboutDialog.
- **Share API fallback:** `shareComparisonLink` uses `navigator.share` only when available and awaits the native sheet to completion (returning on success or AbortError), falling back to clipboard copy only when Web Share is unavailable or rejects with a non-abort error. No timeout race is applied, so slow native share sheets are respected.
- **Catalog deviations:** see "Verified catalog outcome" in §6 above and `src/data/presets.ts` source notes. Accent Cyclone is intentionally absent until its stem angle is published; entries with unpublished backsweep/clamp-stack/flare values carry explicit nominal notes.
- **Local verification tooling:** browser checks at 360×800, 390×844, 768×1024, 1024×768 and 1440×900 via `agent-browser`; sticky dock stays at `top: 8px` while scrolling; zero horizontal overflow; display toggles, Fit/Cockpit, drag pan, marker tap tooltips, Escape dismissal, modal Tab trapping, focus-visible rings and reduced-motion transitions verified. Copy A→B/Swap/Add-C/Reset, integrated apply/detach, width warning (<250 mm), clamping/invalid entry, custom preset save/reload/delete, share hash encode/load, malformed-hash fallback notice, Markdown copy, JSON export/import via file upload all exercised.
- **Release & live deployment verified (2027-01-01):** [PR #1](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/1) merged into `main` (`2fa9143`), [CI run 53138022630](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022630) and [Pages deploy run 53138022696](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022696) green (`build_type: "workflow"`), live site at `https://michal-fularz.github.io/coach-tommy-cockpit/` verified via `agent-browser` at 390×844 and 1440×900 (coming-soon replaced, TC6 values/summary exact, share hash + malformed fallback, custom preset reload, JSON export/import round-trip, lazy About `hero.jpg`, zero console errors, zero external requests). `V1-032` and the v1.0 exit gate are closed.
