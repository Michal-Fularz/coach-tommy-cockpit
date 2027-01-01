# Signed Handlebar Top Sweep Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Support signed handlebar top sweep (`10°` forward to `15°` back) with word-first UI controls and readouts, updating the PRO Discover Aero Carbon 40 preset, Orbea Terra (2020) demo, kinematics spec, and ground-truth tests without breaking `#v=1`/`#v=2` URLs or JSON v1/v2 exports.

**Architecture:** Keep `HandlebarSpec.backsweepDeg` signed internally (`+` = backsweep toward rider, `−` = forward sweep away from rider, clamped to `[−10, +15]`) so existing kinematics (`X_shoulder = X_clamp − u·tan(β)`), SVG orthographic renderers, URL codec, and JSON bundles remain lossless with zero schema bump. Add shared word-based formatters (`formatSweep`, `formatSweepChip`, `formatSweepShort`) in `src/core/format.ts` and a dedicated `TopSweepControl` (`Back` | `Forward` toggle group + unsigned `NumericStepper`) wired into both `SetupEditor` and `PartPickers`.

**Tech Stack:** Vite, React 19, TypeScript (strict), Tailwind v4, Vitest + jsdom, Lucide React.

**Spec:** [`docs/initiatives/2027-01-01-signed-handlebar-sweep/design.md`](design.md)

## Global Constraints

- Range for `bar.backsweepDeg`: `{ min: -10, max: 15, step: 0.5 }` (`10° forward` to `15° back`; `0.5°` is the UI increment while URL/JSON validation enforces finite `[−10, +15]` bounds).
- Word-first UI: never require riders to enter or decode `+/−` signs for sweep in controls, chips, or Markdown readouts.
- 100% backward compatibility with existing `#v=1`/`#v=2` URLs and JSON v1/v2 export bundles (no version bump).
- Coach Tommy light technical-blueprint tokens (`docs/05-visual-direction.md`), ≥44×44 px touch targets, zero external fonts/scripts or runtime network calls, `hero.jpg` lazy-loaded in About only.
- `src/core/` remains React/DOM-free; all trigonometry lives strictly in `src/core/kinematics.ts` (`env -u NODE_ENV npm run check:purity`).
- Never touch `docs/*.docx` or commit `.commandcode/`. Always run npm scripts with `env -u NODE_ENV npm ...`.

## Review Focus

1. **Direction memory across `0°` and external updates:** Choosing `Forward` at `0°` then tapping `+` must emit `-0.5`, AND stepping an externally loaded `-4` (`Forward`) bar down to `0°` must preserve `Forward` so the next `+` still emits `-0.5` — pinned in Task 3 (`TopSweepControl.test.tsx`).
2. **Switching `Back` → `Forward` above `10°` & redundant click guard:** Tapping `Forward` at `12° back` must clamp cleanly to `-10`, and clicking the already-active direction must not fire a redundant `onChange` — pinned in Task 3 (`TopSweepControl.test.tsx`).
3. **`-0` normalization & display-precision zero threshold:** Stepping `-0.5` down to `0`, decoding `#...=-0`, clamping `-0`, or formatting off-grid tiny angles (`±0.04°`) must normalize cleanly to zero (`0`, `"0° sweep"`, `"0° straight"`, `"Straight (0°)"`) — pinned in Task 1 (`format.test.ts`, `urlCodec.test.ts`, `comparison.test.ts`) and Task 3 (`TopSweepControl.test.tsx`).
4. **Full `#v=1` / `#v=2` URL & JSON v1/v2 signed-sweep compatibility:** Valid signed values (`-4`, `-10`, `15`) round-trip cleanly in `#v=1`, `#v=2`, JSON v1, and JSON v2; out-of-range values (`-10.5`, `-11`, `-15`) are rejected in `#v=1`, `#v=2`, and JSON imports and clamped to `-10` in `comparisonReducer` — pinned in Task 1 (`urlCodec.test.ts`, `storage.test.ts`, `comparison.test.ts`).
5. **Extreme forward sweep (`−10°`) on widest/shortest bar (`520 mm`, `50 mm` reach) in kinematics & SVG projections:** `X_shoulder < X_hoods` (`+37.91 mm < 50 mm`) holds in world coordinates and Top/Side SVG projections (`Top`: `clamp.y > tops.y > shoulder.y > hoods.y`; `Side`: `clamp.x < tops.x < shoulder.x < hoods.x`; `Front` unchanged; `Fit`/`Cockpit` bounds include `shoulder`/`tops`) — pinned in Task 1 (`kinematics.test.ts`, `svgHelpers.test.ts`).

---

### Task 1: Core range, word formatters, Markdown, TC8 kinematics & SVG projection tests

**Files:**
- Modify: `docs/04-kinematics-and-verification-spec.md:20-50,130-190,360-407`
- Modify: `src/core/types.ts:127-136`
- Modify: `src/core/format.ts:1-33`
- Modify: `src/core/markdown.ts:20-35`
- Modify: `src/core/urlCodec.ts:95-105` (normalize `-0` → `0` in `parseNumber`)
- Modify: `src/state/comparison.ts:100-110` (normalize `-0` → `0` in `clampValue`)
- Create: `src/core/format.test.ts`
- Modify: `src/core/kinematics.test.ts:355-395,460-490,600-634`
- Modify: `src/core/markdown.test.ts:1-67`
- Modify: `src/core/urlCodec.test.ts:80-175,220-285`
- Modify: `src/data/storage.test.ts:65-95,215-260,300-385`
- Modify: `src/state/comparison.test.ts`
- Modify: `src/components/viewport/svgHelpers.test.ts`

**Interfaces:**
- Consumes: `formatNumber` from `src/core/format.ts`, `RANGES` from `src/core/types.ts`.
- Produces:
  - `RANGES.bar.backsweepDeg = { min: -10, max: 15, step: 0.5 }` in `src/core/types.ts`.
  - `formatSweep(backsweepDeg: number): string` in `src/core/format.ts` (`> 0` → `"3° backsweep"`, `< 0` → `"4° forward sweep"`, `|deg| < 0.05` → `"0° sweep"`).
  - `formatSweepChip(backsweepDeg: number): string` in `src/core/format.ts` (`> 0` → `"3° back sweep"`, `< 0` → `"4° forward sweep"`, `|deg| < 0.05` → `"0° straight"`).
  - `formatSweepShort(backsweepDeg: number): string` in `src/core/format.ts` (`> 0` → `"3° back"`, `< 0` → `"4° forward"`, `|deg| < 0.05` → `"Straight (0°)"`).

- [x] **Step 1: Update `docs/04-kinematics-and-verification-spec.md` first (spec-first rule)**

Update `§2` symbol table (`β`: signed handlebar top sweep in degrees, `bar.backsweepDeg` `−10…+15`, `+` = backsweep toward rider, `−` = forward sweep away from rider), `§5` wording and sanity note (signed sweep shifts `shoulder`/`tops` in `−X` for backsweep and `+X` for forward sweep while `hoods`/`drops` stay anchored at `X_clamp + R`; at `−10°` on `520 mm` width / `50 mm` reach, `X_shoulder − X_clamp = +37.91 mm < 50 mm` so `X_shoulder < X_hoods` always holds), add **TC8 — Forward-swept handlebar (Orbea Terra / PRO Discover Aero Carbon 40, `−4°`)** in `§9` with full `A`/`B` coordinates and `B − A` deltas:
- Shared: `hta=71`, `dustCap=10`, `spacers=10`, `clampStack=40`, `rise=0`.
- A: stem `90 / −8°`, bar `420 hood-cc`, `80/125/0/12°/0°`.
- B: stem `100 / −8°`, bar `400 hood-cc`, `72/100/0/12°/−4°`.
- Expected B points: `clamp (85.1400, 56.9016)`, `shoulder (95.9786, 56.9016, 200.0000)` (`+10.8387 mm` forward of clamp), `tops (91.6432, 56.9016, 138.0000)` (`+6.5032 mm` forward of clamp), `hoods (157.1400, 56.9016, 200.0000)`, `drops (127.1400, −43.0984, 221.2557)`.
- Expected `B − A` `Tops` delta: `ΔX +16.3195`, `ΔY +1.9081`, `ΔW −12.0000`.
- Update `§9` edge-case bullet (`−10°` forward to `+15°` back) and `§10` checklist (`TC1–TC8`).

- [x] **Step 2: Write tests for formatters, TC8/boundary kinematics, SVG forward-sweep projections, Markdown, `#v=1`/`#v=2` URLs, JSON v1/v2 bundles, and reducer clamping**

1. Create `src/core/format.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { formatSweep, formatSweepChip, formatSweepShort } from './format';

describe('sweep formatters', () => {
  it('formats backsweep, forward sweep, zero, -0, and sub-precision values with plain words', () => {
    expect(formatSweep(3)).toBe('3° backsweep');
    expect(formatSweep(4.6)).toBe('4.6° backsweep');
    expect(formatSweep(-4)).toBe('4° forward sweep');
    expect(formatSweep(-10)).toBe('10° forward sweep');
    expect(formatSweep(0)).toBe('0° sweep');
    expect(formatSweep(-0)).toBe('0° sweep');
    expect(formatSweep(0.04)).toBe('0° sweep');
    expect(formatSweep(-0.04)).toBe('0° sweep');

    expect(formatSweepChip(3)).toBe('3° back sweep');
    expect(formatSweepChip(-4)).toBe('4° forward sweep');
    expect(formatSweepChip(0)).toBe('0° straight');
    expect(formatSweepChip(-0.04)).toBe('0° straight');

    expect(formatSweepShort(3)).toBe('3° back');
    expect(formatSweepShort(-4)).toBe('4° forward');
    expect(formatSweepShort(0)).toBe('Straight (0°)');
    expect(formatSweepShort(-0.04)).toBe('Straight (0°)');
  });
});
```
2. In `src/core/kinematics.test.ts`:
   - Add `describe('TC8 — forward-swept handlebar (Orbea Terra / PRO Discover Aero Carbon 40, −4°)', ...)` asserting `B.clamp (85.1400, 56.9016)`, `B.shoulder (95.9786, 56.9016, 200.0000)`, `B.tops (91.6432, 56.9016, 138.0000)`, `B.hoods (157.1400, 56.9016, 200.0000)`, `B.drops (127.1400, -43.0984, 221.2557)`, `B.shoulder.x - B.clamp.x = +10.8387`, `B.tops.x - B.clamp.x = +6.5032`, and `B - A` `tops` delta `(+16.3195, +1.9081, -12.0000)` within `±0.02 mm`.
   - Add `-10` to the extreme-input boundary loop and add explicit extreme forward-sweep test (`widthMm: 520`, `reachMm: 50`, `backsweepDeg: -10`): assert `shoulder.x - clamp.x ≈ +37.9103`, `tops.x - clamp.x ≈ +22.7462`, `clamp.x < tops.x < shoulder.x < hoods.x`, and `hoods.x === clamp.x + 50`.
3. In `src/components/viewport/svgHelpers.test.ts`:
   - Add test for a forward-swept bar (`widthMm: 520`, `reachMm: 50`, `backsweepDeg: -10`) verifying:
     - Top projection (`svgY = -X`): `clamp.y > tops.y > shoulder.y > hoods.y` (monotonically forward, no backward fold).
     - Side projection (`svgX = X`): `clamp.x < tops.x < shoulder.x < hoods.x`.
     - Front projection (`svgX = Z, svgY = -Y`): `shoulder`, `tops`, `hoods`, `drops` match an identical `backsweepDeg: 0` bar.
     - `computeStageBounds` (`fit` and `cockpit`) contains both `shoulder` and `tops` in Top and Side views.
4. In `src/core/markdown.test.ts`:
   - Add test verifying `backsweepDeg: -4` emits `4° forward sweep`, `backsweepDeg: 0` emits `0° sweep`, and `backsweepDeg: 3` keeps `3° backsweep`.
5. In `src/core/urlCodec.test.ts`:
   - Update boundary round-trip test to use `backsweepDeg: -10` on Setup A (and `15` on Setup B).
   - Add `#v=2` round-trip test with negative sweep (`-4` on B, `-10` on C) and `-0` decode normalization check (`Object.is(decoded.setups[0].bar.backsweepDeg, 0) === true`).
   - Add malformed cases for both `#v=1` (`-10.5`, `-15`) and `#v=2` (`-10.5` on setup C).
6. In `src/data/storage.test.ts`:
   - Verify `isValidUserPreset` accepts `{ ...BAR_SPEC, backsweepDeg: -4 }` and `-10`, and rejects `-11`.
   - Verify `createExportBundle` + `parseImportText` round-trips valid signed sweep (`-4`, `-10`) in **both JSON v1 (single-bike) and JSON v2 (two-bike)** bundles, and `validateImportBundle` rejects `backsweepDeg: -11`.
7. In `src/state/comparison.test.ts`:
   - Add test verifying `SET_BAR_FIELD` (`backsweepDeg`) accepts `-4`, normalizes `-0` to positive `0`, and clamps `-15` to `-10` and `20` to `15`.

- [x] **Step 3: Run targeted tests to verify the new range/formatter/Markdown/URL/storage/reducer tests fail**

Run: `env -u NODE_ENV npx vitest run src/core/format.test.ts src/core/kinematics.test.ts src/core/markdown.test.ts src/core/urlCodec.test.ts src/data/storage.test.ts src/state/comparison.test.ts src/components/viewport/svgHelpers.test.ts`
Expected: FAIL on formatter, range, Markdown, URL codec, storage, and reducer assertions (kinematics and `svgHelpers` tests already pass because `kinematics.ts` is sign-agnostic).

- [x] **Step 4: Implement range update, `-0` normalization, sweep formatters, and Markdown formatting**

1. In `src/core/types.ts`: set `RANGES.bar.backsweepDeg` to `{ min: -10, max: 15, step: 0.5 }`.
2. In `src/core/format.ts`: export `formatSweep(backsweepDeg: number): string`, `formatSweepChip(backsweepDeg: number): string`, and `formatSweepShort(backsweepDeg: number): string`. Round to 1 decimal (`const rounded = Math.round(backsweepDeg * 10) / 10;`); if `rounded === 0`, return `"0° sweep"` / `"0° straight"` / `"Straight (0°)"`; if `rounded > 0`, use `formatNumber(rounded)`; if `rounded < 0`, use `formatNumber(Math.abs(rounded))`.
3. In `src/core/markdown.ts`: import `formatSweep` and replace `${formatNumber(bar.backsweepDeg)}° backsweep` with `${formatSweep(bar.backsweepDeg)}`.
4. In `src/core/urlCodec.ts` (`parseNumber`) and `src/state/comparison.ts` (`clampValue`): normalize `-0` to `0` (`Object.is(value, -0) ? 0 : value`).

- [x] **Step 5: Run tests and purity check to verify Task 1 passes**

Run: `env -u NODE_ENV npx vitest run src/core/format.test.ts src/core/kinematics.test.ts src/core/markdown.test.ts src/core/urlCodec.test.ts src/data/storage.test.ts src/state/comparison.test.ts src/components/viewport/svgHelpers.test.ts && env -u NODE_ENV npm run check:purity`
Expected: All tests PASS (including TC6 Markdown snapshot unchanged) and `check:purity` PASS.

- [x] **Step 6: Commit Task 1**

```bash
git add docs/04-kinematics-and-verification-spec.md src/core/types.ts src/core/format.ts src/core/format.test.ts src/core/markdown.ts src/core/markdown.test.ts src/core/kinematics.test.ts src/core/urlCodec.ts src/core/urlCodec.test.ts src/data/storage.test.ts src/state/comparison.ts src/state/comparison.test.ts src/components/viewport/svgHelpers.test.ts
git commit -m "feat(core): support signed top sweep (-10 to +15 deg) with word formatters and TC8"
```

---

### Task 2: Catalog preset & Orbea Terra (2020) demo update

**Files:**
- Modify: `src/data/presets.ts:347-368`
- Modify: `src/data/defaultScenario.ts:105-115`
- Modify: `docs/demos/orbea-terra-2020.md:1-104`
- Modify: `src/data/presets.test.ts:95-190`
- Modify: `src/data/defaultScenario.test.ts:175-232`

**Interfaces:**
- Consumes: `RANGES.bar.backsweepDeg` (`min: -10`) from Task 1.
- Produces: `pro-discover-aero-carbon-40` preset and `PRO_DISCOVER_AERO_CARBON_BAR` with `backsweepDeg: -4`.

- [x] **Step 1: Update & add failing tests for PRO Discover Aero Carbon 40 preset and Orbea Terra demo**

1. In `src/data/presets.test.ts`:
   - In `'covers every width mode, flare, rise, backsweep, clamp-stack and integrated cockpit'`, also assert `expect(barSpecs.some((spec) => spec && spec.backsweepDeg < 0)).toBe(true)`.
   - In `'includes the Orbea Terra (2020) demo parts with verified provenance'` (`:160-168`), update the existing `proAero.spec` `toEqual` fixture from `backsweepDeg: 0` to `backsweepDeg: -4`, and assert `expect(proAero.meta.sourceNote).toContain('4° forward sweep')` and `expect(proAero.meta.sourceNote).not.toMatch(/forward sweep[^.]*not modelled/i)`.
2. In `src/data/defaultScenario.test.ts`:
   - In `'matches documented Orbea Terra specs and hand-verified deltas'`, assert `setupB.bar.backsweepDeg === -4`, `b.shoulder.x ≈ 95.9786`, `b.tops.x ≈ 91.6432`, `delta.tops.dx ≈ 16.3195`, `delta.tops.dy ≈ 1.9081`, `delta.tops.dw ≈ -12.0` (while `clamp`, `hoods`, `drops`, widths, and `summarizeDelta(delta)` stay unchanged).

- [x] **Step 2: Run targeted tests to verify they fail**

Run: `env -u NODE_ENV npx vitest run src/data/presets.test.ts src/data/defaultScenario.test.ts`
Expected: FAIL (`backsweepDeg` is still `0`, `delta.tops.dx` is `9.8163` instead of `16.3195`).

- [x] **Step 3: Update catalog preset, Orbea Terra scenario, and demo documentation**

1. In `src/data/presets.ts`: update `pro-discover-aero-carbon-40` to `backsweepDeg: -4` and update `sourceNote` to: `'Official PRO page: 400 mm Hood C-C, 72 mm reach, 100 mm compact drop, 12° flare, 4° forward sweep, UD T700 carbon with Dyneema, 31.8 mm clamp. Aero top downslope not modelled (nominal 0 mm rise).'`.
2. In `src/data/defaultScenario.ts`: update `PRO_DISCOVER_AERO_CARBON_BAR.backsweepDeg` to `-4`.
3. In `docs/demos/orbea-terra-2020.md`:
   - Add the tops takeaway bullet in §1 (`Tops` moves **`+16.3 mm` forward** from `+9.8 mm` longer stem plus `+6.5 mm` forward sweep, even though `Hoods` moves only `+1.8 mm`).
   - Update §3 table row to **`Top sweep`**: `0° (not published — nominal)` vs `4° forward (official PRO spec)`.
   - Update §4 hand-verified table with `shoulder` row (`(75.3237, 54.9936, 210.0000)` vs `(95.9786, 56.9016, 200.0000)`, `ΔX +20.6549`, `ΔY +1.9081`, `ΔW −20.0000`) and updated `tops` row (`(91.6432, 56.9016, 138.0000)`, `ΔX +16.3195`, `ΔY +1.9081`, `ΔW −12.0000`).

- [x] **Step 4: Run tests to verify Task 2 passes**

Run: `env -u NODE_ENV npx vitest run src/data/presets.test.ts src/data/defaultScenario.test.ts`
Expected: PASS.

- [x] **Step 5: Commit Task 2**

```bash
git add src/data/presets.ts src/data/defaultScenario.ts docs/demos/orbea-terra-2020.md src/data/presets.test.ts src/data/defaultScenario.test.ts
git commit -m "feat(data): model 4-deg forward sweep on PRO Discover Aero Carbon 40 and Orbea Terra demo"
```

---

### Task 3: Dedicated `TopSweepControl` component & unit tests

**Files:**
- Create: `src/components/controls/TopSweepControl.tsx`
- Create: `src/components/controls/TopSweepControl.test.tsx`

**Interfaces:**
- Consumes: `RANGES.bar.backsweepDeg` from `src/core/types.ts`, `formatSweepShort` from `src/core/format.ts`, `NumericStepper` from `src/components/controls/NumericStepper.tsx`.
- Produces:
  - `export interface TopSweepControlProps { value: number; onChange: (backsweepDeg: number) => void; }`
  - `export function TopSweepControl({ value, onChange }: TopSweepControlProps): JSX.Element`

- [x] **Step 1: Write failing tests in `src/components/controls/TopSweepControl.test.tsx`**

Follow the `jsdom` + `createRoot` + `act` pattern from `NumericStepper.test.tsx` and pin every interaction including Review Focus items 1–3:
1. Renders `Top sweep` group (`role="group"` with accessible name `Top sweep`), inline readout (`Straight (0°)` / `3° back` / `4° forward`), `Back` and `Forward` buttons (`aria-pressed`), and unsigned `Sweep angle` input (`4` when `value === -4`, never `−4`).
2. **At `0°`, clicking `Forward` does not call `onChange`, then clicking `+` emits `-0.5`.**
3. **At `-0.5`, clicking `−` emits positive `0` (`Object.is(arg, 0) === true`), and re-rendering with `0` preserves `Forward` active so the next `+` still emits `-0.5`.**
4. **At `12` (`12° back`), clicking `Forward` clamps and emits `-10` (`10° forward` max); clicking `Forward` again when already at `-10` does NOT call `onChange`, and `+` is disabled at `-10`.**
5. **At `-4` (`4° forward`), clicking `Back` emits `4`; typing `6` + Enter while on `Forward` emits `-6`; pressing Escape reverts typed input without calling `onChange`; slider change to `7` while on `Forward` emits `-7`.**
6. **External sync across zero:** re-rendering `3` → `-4` → `0` syncs `Forward` `aria-pressed="true"` at `-4`, preserves `Forward` at `0`, and clicking `+` at `0` emits `-0.5`.

- [x] **Step 2: Run test to verify it fails**

Run: `env -u NODE_ENV npx vitest run src/components/controls/TopSweepControl.test.tsx`
Expected: FAIL (`TopSweepControl.tsx` does not exist).

- [x] **Step 3: Implement `TopSweepControl` in `src/components/controls/TopSweepControl.tsx`**

Implementation details:
- Generate `labelId = useId()` for the group heading (`<span id={labelId}>Top sweep</span>`) and pass `role="group" aria-labelledby={labelId}` on the 2-button container (matching `WidthModeControl.tsx`).
- Maintain `const [zeroDirection, setZeroDirection] = useState<'back' | 'forward'>(() => (value < 0 ? 'forward' : 'back'));`.
- Sync `zeroDirection` whenever a non-zero `value` arrives:
  ```ts
  useEffect(() => {
    if (value < 0) setZeroDirection('forward');
    else if (value > 0) setZeroDirection('back');
  }, [value]);
  ```
- Derive `direction = value < 0 ? 'forward' : value > 0 ? 'back' : zeroDirection;` and `magnitude = Math.abs(value) < 1e-6 ? 0 : Math.abs(value);`.
- `maxDeg = direction === 'forward' ? Math.abs(RANGES.bar.backsweepDeg.min) : RANGES.bar.backsweepDeg.max;`.
- `toSigned(dir, mag)`: if `mag === 0`, return `0` (positive zero); if `dir === 'forward'`, return `-Math.min(Math.abs(RANGES.bar.backsweepDeg.min), mag)`; else return `Math.min(RANGES.bar.backsweepDeg.max, mag)`.
- Direction click handler `handleDirection(nextDir)`: call `setZeroDirection(nextDir)`; compute `const nextValue = toSigned(nextDir, magnitude);`; only call `onChange(nextValue)` when `magnitude > 0 && nextValue !== value` (prevents redundant state updates on clicking the active direction or at `0°`).
- Render `NumericStepper` with `label="Sweep angle"`, `unit="°"`, `value={magnitude}`, `min={0}`, `max={maxDeg}`, `step={RANGES.bar.backsweepDeg.step}`, `onChange={(nextMag) => onChange(toSigned(direction, nextMag))}`, and help text: `"Back sweeps tops toward the rider; forward sweeps tops away from the rider (hood reach stays measured from the clamp)."`.

- [x] **Step 4: Run test to verify Task 3 passes**

Run: `env -u NODE_ENV npx vitest run src/components/controls/TopSweepControl.test.tsx`
Expected: PASS (all 6 interaction tests pass).

- [x] **Step 5: Commit Task 3**

```bash
git add src/components/controls/TopSweepControl.tsx src/components/controls/TopSweepControl.test.tsx
git commit -m "feat(controls): add word-based TopSweepControl (Back/Forward + unsigned stepper)"
```

---

### Task 4: Wire `TopSweepControl` & word-based sweep labels across UI + full verification & visual QA

**Files:**
- Modify: `src/components/controls/SetupEditor.tsx:230-255`
- Modify: `src/components/controls/PartPickers.tsx:330-470,525-592`
- Modify: `src/components/controls/PresetPicker.tsx:10-30,150-190`
- Modify: `src/components/layout/AboutDialog.tsx:60-90`
- Modify: `src/App.test.tsx`
- Modify: `docs/README.md`
- Modify: `README.md`
- Modify: `docs/initiatives/2027-01-01-signed-handlebar-sweep/design.md` (mark status Implemented)

**Interfaces:**
- Consumes: `TopSweepControl` from Task 3, `formatSweepChip` from Task 1.
- Produces: Word-based sweep controls, search, and readouts across the entire app.

- [x] **Step 1: Wire `TopSweepControl` and `formatSweepChip` into controls and About dialog**

1. `src/components/controls/SetupEditor.tsx`:
   - Change `CollapsibleSection` subtitle from `"Rise and backsweep"` to `"Rise and top sweep"`.
   - Replace the `Backsweep` `NumericStepper` with `<TopSweepControl value={bar.backsweepDeg} onChange={(value) => onSetBarField('backsweepDeg', value)} />`.
2. `src/components/controls/PartPickers.tsx`:
   - Import `formatSweepChip` from `../../core/format` and `TopSweepControl` from `./TopSweepControl`.
   - Include `preset.spec.backsweepDeg !== 0 ? formatSweepChip(preset.spec.backsweepDeg) : undefined` (and `preset.bar.backsweepDeg` for cockpits) in search `matches(...)` calls for `bars`, `userBars`, and `cockpits`.
   - Show non-zero `formatSweepChip(...)` in the selected handlebar summary bar (`bar.backsweepDeg !== 0`), saved user bar rows (`userBars`), and catalog handlebar rows (`bars`).
   - Change `"Customize handlebar numbers"` subtitle from `"Enter custom width, reach, drop, flare, rise, backsweep"` to `"Enter custom width, reach, drop, flare, rise, top sweep"`.
   - Replace the `Backsweep` `NumericStepper` with `<TopSweepControl value={bar.backsweepDeg} onChange={(value) => onSetBarField('backsweepDeg', value)} />`.
3. `src/components/controls/PresetPicker.tsx`:
   - Import `formatSweepChip` from `../../core/format`.
   - Replace ``if (bar.backsweepDeg !== 0) chips.push(`Sweep ${formatNumber(bar.backsweepDeg)}°`);`` with `if (bar.backsweepDeg !== 0) chips.push(formatSweepChip(bar.backsweepDeg));`.
   - Include `formatSweepChip(...)` when non-zero in search `matches(...)` for `bars`, `cockpits`, and `myPresets` (handlebars).
4. `src/components/layout/AboutDialog.tsx`:
   - Update model assumption bullet (`:66-69`): `"Flare accumulates linearly over the full drop; top sweep (back or forward) shifts shoulders and tops only; rise lifts tops, hoods and drops together. Bar tilt and separate drop outsweep are not modelled."`
   - Update catalog provenance note (`:85`): change `(e.g. backsweep, integrated clamp stack)` to `(e.g. top sweep, integrated clamp stack)`.

- [x] **Step 2: Add App integration assertions in `src/App.test.tsx`**

Update the Orbea Terra (2020) demo test in `src/App.test.tsx` to assert:
- `DeltaTable` renders `+16.3` in the `Tops` row.
- Opening `Change Setup B handlebar` shows `4° forward sweep` in the handlebar picker, and expanding `"Customize handlebar numbers"` renders `TopSweepControl` with `Forward` pressed (`aria-pressed="true"`) and `Sweep angle` input value `"4"`.
- Typing `"forward sweep"` in the handlebar picker search matches `PRO Discover Aero Carbon 40`.

- [x] **Step 3: Run all local gates**

Run:
```bash
env -u NODE_ENV npm run typecheck && env -u NODE_ENV npm run check:purity && env -u NODE_ENV npm test && env -u NODE_ENV npm run build
```
Expected: zero TypeScript errors, purity check green, all Vitest suites passing, Vite build green with zero warnings.

- [x] **Step 4: Visual QA via `agent-browser` on `npm run preview`**

Start Vite preview (`npx vite preview --port 4173`), inspect via `agent-browser` at `1440×900` and `390×844`:
- Open the **Orbea Terra (2020) bar & stem swap** demo from `EntryScreen`.
- Verify Top view shows Setup B (orange diamond / long-dash) sweeping forward from clamp zone to shoulder (`+10.8 mm`), Side view shows Setup B `Tops` ahead of `Clamp`, Front view stays symmetrical and unaffected by sweep, and `Fit`/`Zoom to cockpit` frame both setups cleanly without clipping.
- Tap/hover Setup B's `Tops` marker to confirm the tooltip displays the updated reach coordinate (`91.6 mm`) and `ΔX +16.3 mm longer`.
- Verify `DeltaTable` shows `Tops ΔX +16.3` (`longer`) while `Hoods ΔX +1.8` and summary stay intact.
- Open `Change Setup B handlebar` → `Customize handlebar numbers` AND Advanced mode → Setup B → `More bar geometry`: verify `TopSweepControl` shows `Forward` active, `4` in the input (no minus sign), `4° forward` readout, and toggling `Back` flips live to `4° back`.
- Check zero console errors, zero external network requests, zero horizontal overflow at `390×844`.
- Stop preview server after QA.

- [x] **Step 5: Update traceability docs and commit Task 4**

Update `docs/README.md` (add `2027-01-01-signed-handlebar-sweep` to Initiatives and Traceability log), root `README.md` (`TC1–TC8`, signed top sweep note), and mark `docs/initiatives/2027-01-01-signed-handlebar-sweep/design.md` status as Implemented.

```bash
git add src/components/controls/SetupEditor.tsx src/components/controls/PartPickers.tsx src/components/controls/PresetPicker.tsx src/components/layout/AboutDialog.tsx src/App.test.tsx docs/README.md README.md docs/initiatives/2027-01-01-signed-handlebar-sweep/design.md docs/initiatives/2027-01-01-signed-handlebar-sweep/plan.md
git commit -m "feat(ui): wire TopSweepControl and word-based sweep labels across app"
```
