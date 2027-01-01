# 05 — Visual Direction: Light Technical Blueprint

> **Status:** adopted 2026-12-28 from the Gemini visual-reference conversation. Applies to the v1.0 build; full-bike visuals are explicitly deferred to v2.0. **Implemented, deployed, and visually verified live on 2027-01-01 (v1.0)** ([PR #1](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/1), [deploy run 53138022696](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022696)).
> **Prerequisites:** [`01-product-vision.md`](01-product-vision.md), [`03-implementation-plan.md`](03-implementation-plan.md), [`04-kinematics-and-verification-spec.md`](04-kinematics-and-verification-spec.md), and the shared Coach Tommy tokens in `../coach-tommy/STYLE.md` (sibling brand-hub repo at `~/p/coach-tommy/`).

## 1. Reference & decision

The design reference is the shared Gemini conversation **“Bicycle Geometry and Cockpit Calculator”**:
<https://share.gemini.google/JMEo5ByWM8Ta> (resolved share page: `https://gemini.google.com/share/67c0884acab1f266398583b6dd6f4b98`; reviewed 2026-12-28).

It yielded three visual references used in this review:

1. **Full-app blueprint preview (`Bike Geometry & Cockpit Comparator`)** — a light technical-drawing application with a full-bike side silhouette, setup sidebar, quick stem pills, grouped geometry table, layer toggles, delta callouts, `Fit All` and `Zoom to Cockpit`.
2. **`Bar Clamp Position Comparator`** — a dark metric card: KPI row, scatter/line chart, colour + shape markers, sliders with numeric chips.
3. **`Handlebar Geometry Comparison`** — a dark chart card: setup pills, side-profile and front-view bar charts, summary cards and custom-bar sliders.

The conversation's generated HTML and the screenshot files are **reference only**; no generated code, fonts, or assets are copied into this repo. A separate opt-in interactive visual (“Complete Fit Progression”) failed to render in the public share and is not part of the design basis.

**Locked decision:** Coach Tommy Cockpit goes for the **light technical blueprint** register, recoloured to the Coach Tommy brand. It does **not** adopt the dark Lumi cards as the v1.0 theme, and it does **not** clone Gemini's slate/blue palette.

**Scope decision:** v1.0 remains the cockpit-only, shared-HTA, three-orthographic-view comparator. The Gemini full-bike silhouette, bike library, frame-geometry tab and `Ground + Rear Axle` / `BB` alignment switch are captured as **v2.0** direction (`02-roadmap.md`). In v1.0 we borrow the visual grammar and stage mechanics: drafting canvas, KPI strip, setup cards, shape-coded markers, delta callouts, legend, display toggles, and zoom/fit controls.

## 2. Visual concept — “a pocket drafting board”

The interface should feel like a clean sheet on a warm workshop desk, not a dark telemetry dashboard:

- **Warm paper page + white drafting sheet:** page background stays Coach Tommy `#f6f4f0`; the blueprint stage and readout cards are white sheets with `1px solid #e3ded6` borders and `14px` radius.
- **Precision without coldness:** fine millimetre graph grid, crisp origin crosshair, tabular numerals, clear axis labels; brand teal/orange/violet lines identify setups.
- **Quiet chrome:** compact toolbars, small uppercase eyebrows, pill quick-presets and thin sliders; colour always paired with shape and direct labels.
- **Plain English over dashboard noise:** KPI tiles and callouts use the same direction words as the summary (`longer`, `lower`, `wider`) and never imply that one direction is “good” or “bad”.
- **No visual bloat:** no gradients, glassmorphism, neon charts, 3D chrome, stock photography in the tool, or dashboard-style green/red “score” colouring.

## 3. Design tokens

Extend the shared Coach Tommy tokens in `src/index.css` (Tailwind v4 CSS-first theme). These are the canonical app tokens; brand values are inherited from `coach-tommy/STYLE.md`.

| Token | Value | Use |
|---|---|---|
| `--bg` | `#f6f4f0` | Page background (warm paper) |
| `--card` | `#ffffff` | Drafting sheets, cards, tooltips |
| `--ink` | `#2b2b2b` | Primary text, strong lines |
| `--muted` | `#5c574f` | Secondary text and labels |
| `--subtle` | `#8a8378` | Decorative only — not for small body text |
| `--border` | `#e3ded6` | Card borders, dividers, chart grid major |
| `--border-strong` | `#cfc8bd` | Control outlines, table rules |
| `--teal` | `#14535c` | Setup A, primary links, active accents |
| `--teal-dark` | `#0f3f46` | Headings/pressed states |
| `--accent` | `#c2571f` | Setup B, primary CTA fills, large accents |
| `--accent-hover` | `#a74717` | Small orange text on light surfaces (≥5.3:1) and CTA hover |
| `--setup-c` | `#6b4fa3` | Setup C |
| `--setup-a-soft` | `#e7eff0` | Setup A subtle tint |
| `--setup-b-soft` | `#fbeee6` | Setup B subtle tint |
| `--setup-c-soft` | `#f0ecf7` | Setup C subtle tint |
| `--grid-minor` | `#f1ede6` | 10 mm fine drafting grid (decorative) |
| `--grid-major` | `#ddd6cb` | 50 mm major grid (decorative) |
| `--warning-bg` | `#fff7e8` | Non-blocking warnings (e.g. derived hood width) |
| `--warning-border` | `#e6c992` | Warning outline |
| `--warning-ink` | `#7a4a0d` | Warning text (7.5:1 on white) |

Contrast guardrails:

- Ink on paper is ~12.9:1; muted on paper ~6.5:1; teal on white ~8.7:1; setup C on white ~6.4:1.
- `--accent` on white is ~4.49:1, so use `--accent-hover` (`#a74717`, ~5.9:1 on white / 5.4:1 on paper) for small orange text. `--accent` is fine for fills/icons/large bold numerals.
- Setup colours are never the only cue: pair with marker shape, line pattern, letter badge and direct label.

## 4. Typography, numbering & tone

- **Font stack:** existing system UI stack only (`-apple-system, "Segoe UI", Roboto, sans-serif`); no web fonts, no Google Sans, no `@font-face` requests.
- **Scale:** body `15.5px/1.55`; section eyebrows `11–12px`, uppercase, `letter-spacing: .09em`, weight 700; card titles `13–15px` semibold; KPI numeral `22–28px` semibold; diagram labels `10–12px`; table `12–13px`.
- **Numbers:** `font-variant-numeric: tabular-nums` on every metric, table cell, KPI tile, marker coordinate and stage scale readout. Always include units (`mm`, `°`); signed deltas use a true minus sign for negative values and `+` for positive values.
- **Precision:** table and setup cards to `0.1 mm`; KPI tiles to `0.1 mm` with a direction word; one-line summary rounds to whole millimetres per [04 §8](04-kinematics-and-verification-spec.md#8-plain-english-summary-rules).
- **Voice:** practical, calm, lightly cheeky Coach Tommy; labels stay short (`Reach`, `Stack`, `Hoods`, `Drops`, `Fit`, `Cockpit`). No pseudo-scores and no “good bike / bad bike” language.

## 5. Layout & responsive behaviour

### 5.1 Desktop (≥1024 px)

```
┌ Header: icon + title · HTA pill · Share · menu ────────────────────────────┐
├──────────────────────────────────────────────┬──────────────────────────────┤
│ Blueprint stage (white sheet on warm paper)  │ Controls sidebar (~380–400px) │
│  toolbar: display toggles · zoom/fit/cockpit │  A Current | B New           │
│  legend card                                 │  Setup editor                │
│  Side (primary)   ┌ Top                      │  presets · sliders · chips   │
│                    └ Front                    │                              │
├──────────────────────────────────────────────┴──────────────────────────────┤
│ KPI strip (Hoods Δ reach / stack / width) · summary line                    │
│ Setup cards (A / B / optional C)     │ Delta table (grouped by point)       │
└──────────────────────────────────────────────────────────────────────────────┘
```

- All three views stay visible at once (Side prominent left, Top/Front stacked right), inside one blueprint stage card with a shared toolbar and legend.
- Toolbar controls are visible text/icon buttons: `Grid`, `Dimensions`, `Labels` toggles; zoom `−`, `+`, `Fit all`, and `Zoom to cockpit`. `Fit all` and `Zoom to cockpit` may be icon + short text.
- KPI strip and summary line sit directly beneath the stage; Setup cards and the delta table follow without crossing the controls column. The controls sidebar remains sticky.
- At ≥1280 px, the setup cards may sit in one row beside the summary; table spans the main column.

### 5.2 Tablet (768–1023 px)

- Single-column flow: blueprint stage first (views can use a 2-column grid or the mobile view switch), then KPI/summary/table, then controls.
- No horizontal page overflow; the table scrolls horizontally inside its own card if needed.

### 5.3 Mobile (<768 px, reference 390×844)

```
┌ Compact header (~48px): icon · title · HTA pill · Share · ≡ ──────────────┐
│ Sticky blueprint dock (~42–46 vh, white sheet)                             │
│  [ Side | Top | Front ]      [ display ▾ ] [ Fit ] [ Cockpit ]             │
│  blueprint SVG (auto-fit / zoomable / pinch + drag)                       │
│  summary line (wraps max 2 lines; full text in title/aria)                │
│  compact KPI chips: Hood ΔReach · ΔStack · ΔWidth                         │
├────────────────────────────────────────────────────────────────────────────┤
│ Scrollable sheet: setup tabs A Current | B New (+ Copy A→B)              │
│ Active setup editor (presets, steppers/sliders, width normalizer, …)      │
│ Delta table drawer (setup cards + grouped table inside)                   │
└────────────────────────────────────────────────────────────────────────────┘
```

- The dock is slightly taller than originally planned (`~42–46 vh`) to fit the compact stage toolbar and KPI chips while keeping the SVG and summary visible.
- Mobile toolbar keeps touch targets ≥44×44 px: view segment, one `Display` popover (Grid / Dimensions / Labels toggles), `Fit` and `Cockpit` icon buttons with accessible labels and tooltips. `+`/`−` zoom controls live inside the same Display/Zoom popover; pinch and drag also work on the canvas.
- Legend is a collapsible one-line strip in the dock (`● A Current · ◆ B New`), with full legend in the Display popover/table drawer.
- Setup cards are displayed at the top of the delta drawer on mobile; the compact KPI chips in the dock cover the headline deltas.

## 6. Blueprint stage

### 6.1 Sheet, grid and axes

- **Surface:** white sheet on warm paper; `1px solid var(--border)`, `14px` radius (16px for the desktop stage container), subtle shadow `0 1px 2px rgba(43,43,43,.05)`.
- **Grid:** equal-aspect millimetre grid using the existing adaptive intervals `{10, 20, 50, 100} mm`; minor lines `--grid-minor` at 0.5–0.75px, major lines `--grid-major` at 0.75–1px; never compete with data lines.
- **Origin & axes:** small origin crosshair at world `(0, 0)`, plus labelled axis directions in the corner of each view:
  - Side: `Reach →` / `Stack ↑`
  - Top: `Width →` / `Reach ↑` (note screen mapping in 04 §7)
  - Front: `Width →` / `Stack ↑`
- **View header / scale:** each view carries a small uppercase eyebrow (`SIDE · REACH × STACK`, `TOP · REACH × WIDTH`, `FRONT · WIDTH × STACK`) and a small graphic scale bar (50 or 100 mm depending on span) that updates with zoom. Scale labels use tabular numerals.
- **Strokes:** data lines draw above the grid; use `vector-effect="non-scaling-stroke"` or compensate in the viewBox so 2px geometry and 1px dimension lines remain legible at all zoom levels.

### 6.2 Setups: colour + shape + line pattern

| Setup | Colour | Marker | Geometry line | Badge |
|---|---|---|---|---|
| A — Current | `#14535c` teal | Circle `●` | Solid | `A` + `Baseline` pill |
| B — New | `#c2571f` orange | Diamond `◆` | Long dash | `B` |
| C — Option C | `#6b4fa3` violet | Triangle `▲` | Dotted | `C` |

- Visual markers are 8–10 px with a 2px white/paper halo (`stroke: #ffffff`) so overlapping setups remain readable.
- Interactive hit areas are ≥32 px (mobile touches near markers also work); markers carry a `<title>` fallback. Pointer hover / touch tap shows the tooltip (§6.4); the delta table and summary remain the keyboard/screen-reader equivalent.
- Direct point labels (`Clamp`, `Tops`, `Hoods`, `Drops`) are short pills or text with a white halo; collision avoidance nudges labels inside the view. Labels can be hidden with the `Labels` toggle.

### 6.3 Dimension callouts & legend

- Dimension arrows/lines use muted ink (`--muted`) and tabular numerals, clearly distinct from setup geometry lines.
- **Primary delta callouts** sit near `Hoods` (by default) and near `Drops` when the drops delta differs from the hoods delta; each box reads e.g. `B vs A · ΔX +12.4 · ΔY −16.6 · ΔW 0.0 mm` (short form `ΔX +12.4 / ΔY −16.6` if space is tight; full values in table/tooltips). Callouts use the exact `§6` delta definitions in [04](04-kinematics-and-verification-spec.md#6-deltas-setup-other-minus-baseline-a), are collision-nudged, and can be turned off with `Dimensions`.
- **Legend card:** top-left of the stage, near-opaque white card (`rgba(255,255,255,.96)`), showing marker + line sample + `A Current` / `B New` (+ `C Option C`), colour swatch, and a `Baseline` tag on A. On mobile it collapses to the one-line strip described in §5.3.
- Callout/value chips use neutral ink; neither green/red nor positive/negative sign implies a better fit.

### 6.4 Marker tooltip / readout

- Trigger: pointer hover, touch tap, and marker focus if markers are focusable; dismiss on pointer leave/tap elsewhere/Escape.
- Content: setup marker + `A · Current`, point name (`Hoods`), coordinates relevant to that view plus full `X / Y / W` values, and for B/C the delta vs A (`ΔX / ΔY / ΔW`) with direction words.
- Style: white card, `10–12px` radius, `1px solid var(--border)`, subtle shadow, small sans text with tabular numerals; never obscures the marker's own point permanently; reposition/clamp inside the stage.
- Keyboard: the table is the canonical accessible readout; tooltip is an enhancement.

## 7. Controls & readouts in blueprint style

### 7.1 Stage toolbar

- **Mobile view switch:** segmented `Side | Top | Front`, white with border; active segment teal fill/teal text or teal underline; `aria-pressed`/tab semantics; 44px height.
- **Display toggles:** `Grid`, `Dimensions`, `Labels` (grid and dimensions were already planned; labels is new). Desktop uses compact toggle chips with check/icons; mobile puts them in a `Display` popover with check states. Default: all three on.
- **Zoom controls:** icon buttons 44×44 px:
  - `−` / `+`: zoom out/in around the viewport centre with sensible min/max (e.g. 0.5×–4× auto-fit; never invert or collapse the geometry).
  - `Fit`: `Fit all` resets every view to the auto-fit bounding box of all active setups (plus label/callout padding).
  - `Cockpit`: `Zoom to cockpit` centres each view on the union bounds of active setups' clamp/hoods/drops (and shoulders/steerer within the cockpit span) with breathing room so the hand-contact deltas dominate.
  - Pan by dragging the SVG; pinch-zoom on touch; double-click/double-tap the canvas resets to `Fit`; the `Fit` button is always one click away.
- Viewport zoom/pan is local UI state only (not in URL/export); it only transforms the SVG `viewBox`/group transform and never changes stored coordinates, deltas, or shared scale ratios between setups. `Fit`/`Cockpit` should feel instant, with 120–160ms transitions unless reduced motion is enabled.

### 7.2 KPI strip (`KpiStrip`)

Always derived from the computed deltas, never from UI geometry. Primary comparison is B vs A; when Setup C is present, a small `B vs A | C vs A` text toggle appears.

Three tiles, each with an uppercase eyebrow, large signed value (0.1 mm, tabular) and direction word:

1. **Hoods reach** — `ΔX` → `12.4 mm longer` (or `shorter`, `unchanged` when `|Δ| < 0.5 mm`).
2. **Hoods stack** — `ΔY` → `−16.6 mm lower` (or `higher`, `unchanged`). Show signed convention clearly (negative lower) without relying on colour.
3. **Hood width** — `ΔW` → `0.0 mm` / `unchanged` (or `wider` / `narrower`).

- On mobile each tile is a compact chip in the dock (eyebrow short form `ΔReach`, `ΔStack`, `ΔWidth` under a `B vs A` label); full tiles appear below the stage on desktop/tablet.
- Tiles are white cards with `1px solid var(--border)`, `12–14px` radius, left or top 3px setup-tinted accent bar (B orange) rather than semantic green/red.

### 7.3 Setup cards (`SetupCards`)

- One card per active setup, in a 2–3 column grid on desktop/tablet (mobile: inside delta drawer).
- Header: marker shape + setup letter + label (`A · Current`), optional preset name, and a `Baseline` pill on A.
- Body: two compact spec lines (stem: `100 mm · −17° · 10 mm spacers`; bar: name or `Custom bar` + `420 Hood C-C · 440.1 Drop C-C`) and a small figure grid for `Clamp`, `Hoods`, `Drops` `X / Y / W` values to 0.1 mm.
- Tint: white card with a 4px left border in setup colour; setup letter badge uses setup colour; keep body text ink/muted for contrast.

### 7.4 Delta table (`DeltaTable`)

- White sheet card with the same border/radius; header row with setup columns (coloured letter badges + short labels), sticky first column on horizontal scroll.
- Rows: `Clamp`, `Tops`, `Hoods`, `Drops`; columns: point, ΔX, ΔY, ΔW for B−A and C−A when present, plus widths summary (`Hood C-C`, `Drop C-C`, `Drop O-O`) per setup.
- Deltas use signed tabular numerals and short direction words; avoid green/red good-bad colouring. Table is always available in text and is the accessible equivalent of the SVG stage.
- Mobile: inside a bottom drawer/dialog with a clear trigger in the dock; trap focus and close on Escape.

### 7.5 Controls styling (existing components)

- **`NumericStepper`:** `−` / value / `+` buttons 44×44 px; value input right-aligned with unit; thin range slider beneath/adjacent (track `#e3ded6`, fill `--teal`, thumb white with teal border / accent focus); quick chips as pill buttons (`80 / −6°`, `90 / −6°`, `100 / −17°`, `110 / −17°`, etc.) with active state teal tint; exact entry on tap/focus; errors shown inline but non-blocking.
- **Segmented controls (`WidthModeControl`, view switch):** 1px border, white background, selected segment teal text/fill with clear focus ring; always-visible derived widths in tabular numerals (`Hood C-C 420.0 · Drop C-C 440.1 · Drop O-O 463.9 mm`) with a small tooltip/help icon explaining each convention.
- **`PresetPicker` / `CustomPresetDialog`:** white sheet/dialog, section headers uppercase eyebrows, rows with name + key geometry chips + source/provenance link + `Integ` badge; hover border accent; integrated badge uses teal outline, not orange.
- **Header:** icon + title; HTA pill opens quick chips (`73° Road`, `72° All-Road`, `70.5° Gravel`); `Share` primary button in brand accent with white text; overflow menu white popover. No hero image in the main chrome.
- **Warnings/badges:** derived hood width `<250 mm` uses warning soft background/border/ink; `Integrated cockpit` badge and `Baseline` tag remain legible without colour.

## 8. Interaction & accessibility rules

1. **Colour is never alone:** marker shape + line dash + letter badge + direct label/legend everywhere.
2. **Contrast:** body/muted text and controls meet ≥4.5:1; graphical lines ≥3:1; do not put small orange text on paper — use `--accent-hover` or ink.
3. **Touch & keyboard:** all toolbar buttons, chips, steppers and dialog actions ≥44×44 px; visible `:focus-visible` ring (`2px solid #14535c`, 2px offset); logical DOM/tab order; dialogs trap focus and close on Escape; tooltips dismiss on Escape/blur.
4. **Reduced motion:** disable zoom/view transitions and hover lifts under `prefers-reduced-motion: reduce`.
5. **No overflow:** at 360 px wide there is no horizontal page scroll; table and control strips may scroll only inside their own bounded containers.
6. **No runtime network calls:** system fonts and inline SVG only; `lucide-react` icons bundled.
7. **Mobile-first gate:** at 390×844 the blueprint dock stays visible with the active SVG, compact toolbar, summary and KPI chips; primary controls remain thumb-reachable below.

## 9. What we borrow from Gemini and what we defer

| Gemini reference element | v1.0 decision | Where |
|---|---|---|
| Light technical-blueprint sheet, grid, axes, scale bar | **Adopt**, recoloured to Coach Tommy tokens | §3–§6, `01` §6.6 |
| Shape + colour setup encoding, legend card, delta callout boxes | **Adopt** | §6.2–§6.3, `04` §7 |
| KPI metric tiles and setup summary cards | **Adopt** | §7.2–§7.3 |
| Zoom `−/+`, `Fit All`, `Zoom to Cockpit`, drag/pinch pan | **Adopt** for the cockpit stage | §7.1, `03` §7 |
| Quick-preset pills, sliders with numeric chips, grouped metrics table | **Adopt styling** (controls already in scope) | §7.4–§7.5 |
| Dark Lumi cards / near-black theme / Google Sans / pastel chart colours | **Reject** as v1.0 theme; keep only chart clarity ideas (tile layout, shape markers) mapped onto light blueprint | §1–§2 |
| Full-bike silhouette (wheels, frame, fork, saddle), layer toggles (`Wheels`, `Frame`, `Cockpit`, `Saddle`) | **Defer to v2.0** as a read-only side blueprint; v1 stage has cockpit-only layers/toggles (`Grid`, `Dimensions`, `Labels`) | `02` `V2-009` |
| `Frame Geometry` tab, frame stack/reach, seat tube, chainstay, BB drop, fork A2C/offset, wheel/tire fields | **Defer to v2.0** (cross-frame model) | `02` `V2-001`–`V2-002`, Appendix B |
| Alignment switch `Ground + Rear Axle` vs `Bottom Bracket` | **Defer to v2.0**; v1 origin stays head-tube top | `02` `V2-001`, `04` §1 |
| Export JSON / Import JSON | Already in v1.0 (project bundle) | `03` §5.3 |
| Export SVG (and possibly PNG snapshot) | **Defer to v1.1** as a blueprint snapshot export | `02` `V11-006` |
| Full-bike hover metrics (saddle-to-bar drop, trail, wheelbase) | **Defer to v2.0** | `02` `V2-001` / `V2-009` |
| Single-file HTML recommendation | **Not adopted** — locked stack remains Vite + React 19 + TS + Tailwind v4 | `03` §1 |
| Separate drop outsweep metric (Zipp 11° outsweep → ~480 mm drops) | **Defer to v2.0**; v1 models single flare angle and records the quirk in catalog notes | `01` §6.3, `02` `V2-003` |

## 10. Implementation mapping (planned files)

- **Tokens/theme:** `src/index.css` (Tailwind v4 `@theme` variables + base typography, focus ring, reduced-motion rules); no new dependencies beyond planned stack; icons via `lucide-react`.
- **Viewport:** `src/components/viewport/CockpitViewport.tsx` (sheet, layout, local zoom/pan state), `ViewportControls.tsx` (toolbar, display toggles, zoom/fit/cockpit), `ViewportLegend.tsx`, `SideViewSvg.tsx`, `TopViewSvg.tsx`, `FrontViewSvg.tsx` (pure renderers + tooltip title/readout), `svgHelpers.ts` (bounds/zoom/fit/cockpit/label collision helpers with unit tests).
- **Readout:** `KpiStrip.tsx`, `SetupCards.tsx`, `DeltaSummaryBar.tsx`, `DeltaTable.tsx` under `src/components/readout/`.
- **Controls:** existing planned components (`NumericStepper`, `WidthModeControl`, `PresetPicker`, etc.) restyled to §7.5.
- **State:** viewport zoom/pan, active mobile view, display toggles and drawer visibility live in local React state only; never serialized in URL/JSON.
- **Pure core unchanged:** blueprint visuals consume `SetupKinematics`/`DeltaResult`; no geometry formulas in components.

## 11. Visual acceptance checklist

- [x] At 390×844: right after load the sticky blueprint dock shows the active SVG, compact toolbar, summary, and KPI chips; no horizontal page scroll; all toolbar/step targets are ≥44 px.
- [x] At 1440×900: all three blueprint views visible in one stage sheet with axes, grid, scale bar, legend, shape-coded markers, and delta callouts; summary/KPI strip and delta table visible without scrolling past the controls.
- [x] `Fit` / `Zoom to cockpit` / `+` / `−` / drag + pinch work; Fit resets all views; zoom does not alter the table, summary, or delta numbers (TC6 values remain exact).
- [x] A/B(/C) markers are distinguishable in grayscale by shape/dash/label; direct labels do not overlap or clip in seeded Terrel scenario at 390×844 and 1440×900.
- [x] Display toggles (Grid, Dimensions, Labels) work on mobile (popover) and desktop; reduced-motion disables transitions; focus rings visible on all controls; dialogs trap focus.
- [x] No dark/Google-blue theme leakage; all colour values come from §3 tokens; no external fonts or network requests after load.
- [x] Seed scenario renders Propain Terrel M (70.5°, 10 mm spacers, 10 mm cap, 40 mm clamp; A 90/−6 vs B 100/−17, both Zipp XPLR 420) with the exact TC6 values.

**Verification note (2026-12-28; live verified 2027-01-01):** checked with `agent-browser` at 360×800, 390×844, 768×1024, 1024×768 and 1440×900. At 390×844 the dock is `height 371 px` and stays `top: 8 px` while scrolling; `scrollWidth == clientWidth` at 360/390/768/1024. Display popover toggles Labels (SVG labels 1→0) and Grid; Fit/Cockpit change only the SVG viewBox; drag pan updates viewBox while summary numbers stay `+12.4 / −16.6`; synthetic touch pinch changed viewBox width 479.2→399.3 (1.2× clamp per step) and double-click reset to Fit restored 479.2; marker tap shows `A · Current / Baseline — no delta` and dismisses with Escape; Modal Tab cycling stays inside the dialog; focus-visible computes a 2px solid teal ring; `prefers-reduced-motion: reduce` collapses transition duration to `1e-05s`; preview loads same-origin requests only with no `hero.jpg` until About opens and no console errors/warnings. Live GitHub Pages deployment ([run 53138022696](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022696)) re-verified on 2027-01-01 at `https://michal-fularz.github.io/coach-tommy-cockpit/` (390×844 and 1440×900: zero overflow, zero console errors, zero external requests, lazy `hero.jpg` 1200×675 only on About open, exact TC6 values and summary).

## Appendix A — Reference visual inventory (as reviewed 2026-12-28)

- **Blueprint app preview:** sticky header with brand + subtitle `2D Millimeter Kinematics • Technical Blueprint Overlay`, align control (`Ground + Rear Axle` / `BB`), export/import/reset actions; left sidebar of setup cards + `+ Add Bike`; `Cockpit & Fit` / `Frame Geometry` tabs; quick stem preset pills; sliders with numeric fields; central mm-grid full-bike overlay stage with legend, layer checkboxes, zoom controls (`Fit All`, `Zoom to Cockpit`, `+`, `−`), boxed delta callouts and hover tooltips; grouped comparison table with coloured setup columns and `Base` badge; approximate palette `#2563eb` blue accent / slate greys / blue-orange-emerald setup lines. In our translation: keep the layout grammar, drop the palette/full-bike pieces per scope, map setup lines to Coach Tommy teal/orange/violet.
- **Bar Clamp Position Comparator card:** dark (`#0f0f0f`/`#141414`) Lumi card with KPI row (`Bar Clamp Reach 491.6 mm`, `Stack 625.1 mm`, `Δ vs Current Terrel +12.4 / −16.6`, `Δ vs Fuji Jari 56 +27.1 / −25.7`), scatter/line plot with shape markers and dashed delta arrows, legend, and stem sliders. Used as evidence for KPI tile design + shape markers; dark theme not adopted.
- **Handlebar Geometry Comparison card:** dark card with setup pill selector, side-profile (Reach × Drop) and front-view (Width × Flare) charts, custom-bar sliders, and three summary cards (`Reach`, `Drop`, `Hoods/Drops`). Confirms that our Side/Front/Top views should read like charts/schematics with direct legends and structured summary cards; our existing three orthographic views supersede the need for a separate bar-only chart widget.
- **Bar/preloaded data in the share:** PRO PLT Compact 380 mm (reach 75, drop 128, hoods 380, drops 380, flare 0°); Zipp Service Course 70 XPLR 420 mm (reach 70, drop 115, hoods 420, drops 480, flare 5°, outsweep 11°, backsweep 3°); Accent Cyclone 420 mm integrated (reach 100, drop 127, hoods 420, drops 420, flare 0°; stem 110 mm with approximate −7° to −8° angle unconfirmed).

## Appendix B — Reference fleet data for v2.0 fixtures (not shipped v1.0 catalog)

Transcribed from the Gemini share on 2026-12-28 for traceability; **these are research notes, not verified catalog entries**. Re-verify against manufacturer/datasheet sources before adding to `src/data/presets.ts` or v2.0 fixtures.

| Bike | Size / config | Frame & fork notes | Cockpit notes |
|---|---|---|---|
| **Propain Terrel CF** | M | Stack 583, Reach 405, HTA 70.5°, STA 73.5°, HT length 130, ST length 525, BB drop 72, chainstay 435, fork A2C 425, fork offset 45, 700c × 50 mm | Headset cap 10, spacers 10, clamp 40; stock/current 90 mm −6° or proposed 100 mm −17° (also considered 110 mm −17°); Zipp Service Course 70 XPLR 420 mm (reach 70, drop 115, rise 0, 5° flare, 3° backsweep; 11° outsweep unmodelled in v1). **v1.0 seeded default uses the 90/−6 vs 100/−17 stem swap.** |
| **2020 Fuji Jari Carbon 1.1** | 56 | Stack 592, Reach 379, HTA 72.0°, STA 72.5°, HT length 170, ST length 560, BB drop 70, chainstay 435, fork A2C 395, fork offset 45, 700c × 42 mm | Headset cap 10, spacers 10, clamp 40; stem 100 mm −6°; PRO PLT Compact 380 mm (reach 75, drop 128, rise 0, flare 0°, backsweep 0°). Former v1 seed; retained as catalog bar preset and v2 fixture. |
| **Accent Cyclone Disc** | L | Stack 572, Reach 393, HTA 73.5°, STA 73.5°, HT length 155, ST length 540, BB drop 72, chainstay 405 | Stock integrated cockpit 420 × 110 mm: bar reach 100, drop 127, hood width 420 (0° flare); effective stem angle/geometry not manufacturer-published (~−7° to −8° typical, **verify before use**). **Omitted from v1.0 catalog** — the Accent dimension chart lists width/stem length only and no published stem angle; replaced in the catalog by Syncros Creston iC SL X 420×100 and Deda Alanera DCR 420×100 (O-O). |

Source conversation also notes cross-bike context: Terrel M wheelbase 1063 mm vs Fuji (longer) and Accent L 987 mm; expected reference fixture deltas should be hand-calculated against BB/ground coordinates in v2.0, not copied from the share.

## Changelog

- 2026-12-28 — created from Gemini share visual review; adopted light technical blueprint with Coach Tommy tokens; scoped full-bike visuals to v2.0; recorded reference fleet data and deferred items.
- 2026-12-28 — v1.0 implementation completed and visually verified locally (Phase 1–4 local gates; §11 checklist ticked; Accent Cyclone noted as omitted from the catalog).
- 2027-01-01 — v1.0 deployed to GitHub Pages ([PR #1](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/1), [deploy run 53138022696](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022696)) and visually verified live at `https://michal-fularz.github.io/coach-tommy-cockpit/` (390×844 and 1440×900).
