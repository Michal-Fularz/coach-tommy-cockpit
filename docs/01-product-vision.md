# 01 — Product Vision: Coach Tommy Cockpit

> **Status:** v1.0 scope locked (2026-12-28); default seed + visual direction updated 2026-12-28 after Gemini visual reference; v1.0 implemented and verified locally (2026-12-28).
> **Companion docs:** [Roadmap](02-roadmap.md) · [Implementation Plan](03-implementation-plan.md) · [Kinematics & Verification Spec](04-kinematics-and-verification-spec.md) · [Visual Direction](05-visual-direction.md)

## 1. One-liner

**Coach Tommy Cockpit answers one question before you turn a single hex bolt: “If I swap this stem, handlebar, or spacer stack on my bike, where do my hands actually move?”**

It is a browser-first, zero-backend, mobile-first cockpit geometry comparator: pick a head-tube angle, describe up to three cockpit setups, and see millimetre-accurate contact-point deltas across overlaid Side, Top and Front orthographic diagrams — plus a plain-English takeaway you can paste into a forum thread.

## 2. Problem

Cyclists evaluating a stem swap, a narrower/flared bar, or a spacer change have to stitch the answer together across five websites:

- **Stem calculators** (yojimg.net, XY Bike Calc) stop at the handlebar clamp — no bar reach, drop, rise, backsweep, flare or width.
- **Full-bike geometry tools** (BikeGeoCalc, BikeViewer, VelogicFit) are frame-first, desktop-heavy, and often exclude the drop curve, flare, or width normalization entirely.
- **Bar-shape viewers** (THE INSTANT — 3D Bars, WhatBars, Backsweep) compare bars visually but know nothing about stems, spacers or head-tube angle.
- **RaceFeed's Cockpit Calculator** is the closest tool, but it has coarse button grids (misses 7°/15° stem angles, 76/77 mm bar reach, 127/128 mm drop, 2.5 mm spacers), an undisclosed heuristic for drops reach (`stem_X + 0.1 × bar_reach`), a single global HTA, side view only, no width/flare/backsweep, no C-C/O-O normalization, and no mechanical warnings.

The real-world case in the source transcripts shows why this matters: on a 72° head-tube angle, a 100 mm −7° stem sits **+11° above horizontal**, while a 100 mm −17° stem sits at **+1°** — the angle change buys only **~1.8 mm more reach** but **17.3 mm less height**. Meanwhile, switching to a shallower-drop bar and a flared 36 cm bar changes hood reach, drop height and drop width differently at each contact point. A stem number alone cannot tell you where your hands end up.

## 3. Core wedge and jobs-to-be-done

**Primary job (v1 wedge):** *“I'm swapping a stem, handlebar, or spacers on my current bike — show me exactly where the clamp, tops, hoods and drops move.”*

The same model naturally answers adjacent questions without extra features:

- “Is a 100 mm −17° stem + 77 mm-reach bar equivalent to a 110 mm −7° stem + 75 mm-reach bar?”
- “How wide are the drops on a 360 mm hood-width bar with 12° flare?”
- “Which bar actually measures 36 cm: a Deda O-O bar, an FSA drop-end bar, or a Zipp hood-width bar?”
- “My hands are 17 mm lower at the hoods but only 16 mm lower at the drops — why?” (system interaction, not a single number.)

Out of the box the tool must make this system behavior obvious instead of asking the user to do trigonometry in their head.

## 4. Target user

- **Road, gravel, all-road and endurance riders** evaluating stems, compact/shallow-drop bars, flared gravel bars, riser bars, or one-piece cockpits.
- **Bike fitters and mechanics** sanity-checking a component swap before ordering parts, cutting a steerer, or torquing a carbon bar.
- **Forum regulars** (r/Velo, r/gravelcycling, r/bikefit, Weight Weenies, Polish bike forums) who want a single link that shows the comparison for someone else.

The v1 experience is **mobile-first**: a rider standing in a workshop or bike shop with a phone in one hand, using a thumb on steppers and switching views above the fold.

## 5. Product principles

1. **One job, zero clutter.** Anchor everything to the top-centre of one head tube using a single frame parameter (HTA). Do not ask for frame stack/reach, bottom-bracket drop, wheel size, or saddle setback in v1.
2. **Honest geometry, bounded inputs.** Model the parameters that meaningfully move hands (stem length/angle/spacers/clamp stack/dust cap + bar width/reach/drop/rise/flare/backsweep). Explicitly omit noisy variables (bar tilt, lever brand) until later. Never ship opaque heuristics or pseudo-scores.
3. **Mobile-first thumb ergonomics.** Every primary control is scrubbable with a thumb (`− / value / +`, quick chips, range slider) with direct tap-to-type entry. The live SVG diagram stays visible above the controls.
4. **Normalize manufacturer quirks.** Handle Hood C-C, Italian O-O (`−23.8 mm`) and Drop-end C-C width conventions automatically, displaying all derived widths so users can type what is printed on the box without mental math.
5. **Show provenance.** Every catalog entry records its source URL, model year/SKU, measurement method and last-verified date. Nominal specs are starting points, not gospel.
6. **Stateless sharing, zero backend.** Every comparison encodes into a shareable URL hash. User-created presets stay in `localStorage`; JSON export/import moves data in and out. No accounts, no server, no tracking.
7. **Open source, no lock-in.** MIT licence, contributions welcome, no monetization. The tool is a community/portfolio asset, not a SaaS product.

## 6. v1.0 locked scope

### 6.1 Frame model

- **Single shared Head Tube Angle (`htaDeg`)** for all setups, range 65°–76°, default 72.0°, 0.5° steps, quick chips: Road 73°, All-Road 72°, Gravel 70.5°.
- **Origin (0,0,0):** intersection of the steerer tube centreline and the top plane of the head tube (head-tube top centre).
- No Frame Stack/Reach, no Bottom Bracket alignment, no per-setup HTA in v1.0 (all deferred to v2.0; see [Roadmap](02-roadmap.md)).

### 6.2 Setups

- **Two setups by default: Setup A (“Current”) and Setup B (“New”).** Deltas are always B minus A.
- **Optional third setup (Setup C, “Option C”)** behind the Advanced accordion; deltas shown for both B−A and C−A. Adding C clones Setup B so it starts from a meaningful baseline.
- **Copy A → B** (most common workflow: clone current setup, then tweak), **Swap A ↔ B** (keeps A/B slot colours; delta signs flip), **Reset to default scenario**.
- **Colour + shape + direct labels:** Setup A = brand teal `#14535c`, circle marker, solid line; Setup B = brand orange `#c2571f`, diamond marker, long-dash line; Setup C = violet `#6b4fa3`, triangle marker, dotted line. Do not rely on colour alone: every marker/legend carries its setup letter/shape and point name; A carries a `Baseline` tag. See [05-visual-direction.md](05-visual-direction.md).

### 6.3 Parameter scope matrix

“Default” is the generic default for a fresh custom setup. The seeded Propain Terrel scenario overrides these in §6.7.

| Group | Parameter | Visibility | Default | Range / step | Notes |
|---|---|---|---|---|---|
| Frame | Head Tube Angle (`htaDeg`) | Primary (shared) | 72.0° | 65°–76°, 0.5° | Quick chips: 73° Road / 72° All-Road / 70.5° Gravel |
| Stem | Length (`lengthMm`) | Primary | 90 mm | 40–150 mm, step 5 / exact entry | Quick chips: 70, 80, 90, 100, 110, 120, 130 mm |
| Stem | Angle (`angleDeg`) | Primary | −6° | −25° to +35°, step 1° / exact entry | Negative = downward relative to steerer perpendicular. A 0° stem is perpendicular to the steerer; a −17° stem on a 73° HTA is horizontal. Quick chips: −25, −17, −12, −10, −7, −6, 0, +6, +17 |
| Stem | Spacers (`spacersMm`) | Primary | 20 mm | 0–60 mm, step 2.5 mm / 5 mm | Quick chips: 0, 5, 10, 15, 20, 30, 40 mm |
| Stem | Headset Dust Cap (`dustCapMm`) | Advanced | 10 mm | 0–30 mm | Full height below stem bottom; kept constant across setups unless the rider changes the headset cover |
| Stem | Stem Clamp Stack (`clampStackMm`) | Advanced | 40 mm | 20–55 mm | Height of the stem's steerer clamp; its midpoint is where the stem centreline meets the steerer |
| Bar | Width (`widthMm`) + `widthMode` | Primary | 400 mm, `hood-cc` | 320–520 mm, exact 1 mm entry | Mode: `hood-cc` / `oo` / `drop-cc` (see §6.4). Quick chips: 360, 380, 400, 420, 440 mm |
| Bar | Reach (`reachMm`) | Primary | 75 mm | 50–115 mm, exact 1 mm entry | Clamp centre to forward hood bend |
| Bar | Drop (`dropMm`) | Primary | 125 mm | 85–160 mm, exact 1 mm entry | Vertical distance from hoods level to lower drop palm centre |
| Bar | Flare (`flareDeg`) | Primary | 0° | 0°–30°, step 0.5° / 1° | Outward drop rotation |
| Bar | Rise (`riseMm`) | Collapsible “More bar geometry” | 0 mm | −10 to +60 mm, step 1 mm | Vertical shift of tops/hoods/drops above clamp (e.g. Hover +15 mm) |
| Bar | Backsweep (`backsweepDeg`) | Collapsible “More bar geometry” | 0° | 0°–15°, step 0.5° | Rearward sweep of the swept tops toward the rider |

**Explicitly not parameters in v1.0:** bar rotation/tilt, separate drop outsweep angle, lever/hood body reach, cant-adjusted hood-tip width, stem faceplate width/type, routing, steerer diameter, frame stack/reach.

**Derived read-only outputs** (always visible under the width control): normalized Hood C-C, Drop C-C, Drop O-O. Validation: if inferred Hood C-C falls below 250 mm (possible in `drop-cc` mode with extreme drop/flare), show a non-blocking warning and keep the inputs editable.

### 6.4 Width input model — 3-mode normalizer

The width control accepts the number a rider reads off a box or spec sheet, in the convention the brand prints:

| Mode | What the user enters | Normalization to Hood C-C (`W_hood`) |
|---|---|---|
| `hood-cc` (default) | Hood / lever-bend centre-to-centre | `W_hood = W_input` |
| `oo` | Outside-to-outside at the lever position (Deda, ITM, 3T traditional) | `W_hood = W_input − 23.8 mm` (ISO 23.8 mm grip-tube OD) |
| `drop-cc` | Centre-to-centre at the drop ends (e.g. FSA compact/energy) | `W_hood = W_input − 2 × drop × tan(flare)` |

Always display the derived system widths next to the control:

- **Hood C-C** = `W_hood`
- **Drop C-C** = `W_hood + 2 × drop × tan(flare)`
- **Drop O-O** = Drop C-C `+ 23.8 mm`

This is a core differentiator versus every tool audited (see §2), so the formulas and the derived readout are part of v1.0 acceptance, not a nice-to-have. Full math is in [04-kinematics-and-verification-spec.md §3](04-kinematics-and-verification-spec.md#3-width-normalization-3-mode-normalizer).

### 6.5 Presets, custom data and integrated cockpits

- **Curated catalog: ~12–20 verified presets** (target split ≈ 12 handlebars, 4–5 stems, 2–3 integrated cockpits). Every entry must carry `sourceUrl`, `modelYearOrSku`, measurement method (for bars/cockpits) and `lastVerified`.
- Coverage must exercise every parameter class: hood-cc, O-O, drop-end, flare, rise (riser bar), backsweep, compact road, gravel, shallow drop. Seed candidates drawn from the transcripts are in [03-implementation-plan.md §6](03-implementation-plan.md#6-catalog-curation-and-seed-candidates).
- **Integrated cockpits in v1.0 are fixed presets only:** selecting one fills stem + bar fields together and shows an “Integrated cockpit preset” badge. There is no special integrated math; values are the brand's effective stem length/angle and bar geometry, with a source note. Editing any stem/bar field detaches it to a custom setup (clears `integratedPresetId`). Spacers and dust cap remain the rider's bike values.
- **Custom presets:** riders can save the current handlebar and/or stem to `localStorage` with a name, re-apply it from the picker, delete it, and carry it in JSON export/import.
- **JSON export/import:** schema-versioned bundle containing the current comparison and the user's custom presets; validated on import with friendly errors.
- **No accounts, no cloud sync, no backend database.**

### 6.6 Outputs

1. **Technical-blueprint stage** — a white drafting sheet on the warm paper page, containing three synchronized orthographic SVG diagrams overlaid for A / B (/ C), styled per [05-visual-direction.md](05-visual-direction.md):
   - **Side (Reach × Stack):** steerer axis, dust cap, spacers, stem clamp + stem, bar profile clamp → hoods → drops → tail, contact-point markers.
   - **Top (Reach × Width):** steerer/stem, swept tops, shoulders, hoods width, flared drops width.
   - **Front / Rider POV (Width × Height):** rise, hoods width, drops width/height, steerer/stem centreline, left/right symmetric.
   - Shared equal-aspect scale: **1 mm = 1 SVG user unit** inside an auto-fit viewBox that contains all active setups (so overlays never drift in scale), adaptive millimetre grid, axis labels + graphic scale bar, shape/dash-coded markers, direct labels, collision-nudged dimension/delta callouts, legend card, and marker hover/tap readouts (coordinates + delta).
   - Stage toolbar: `Grid` / `Dimensions` / `Labels` display toggles and zoom `−` / `+` / `Fit all` / `Zoom to cockpit` with pan/pinch (local viewBox transform only; never changes stored coordinates or deltas). Mobile keeps `Fit` / `Cockpit` visible, moves display toggles + `−`/`+` into a `Display` popover, and keeps the stage in the sticky dock.
2. **Headline KPI strip + setup cards:** three KPI tiles for Hoods `ΔReach`, `ΔStack`, `ΔWidth` (signed 0.1 mm + direction word / `unchanged`, B−A with optional `C vs A` switch) and one compact setup card per active setup (marker/letter/baseline tag, stem + bar summary, Clamp/Hoods/Drops `X / Y / W` values, derived widths).
3. **Compact delta table** (B−A, plus C−A when present): ΔReach (X), ΔStack (Y), ΔWidth (W) for Clamp, Tops, Hoods and Drops to 0.1 mm, plus derived width summary per setup (Hood C-C, Drop C-C, Drop O-O). Styled blueprint sheet/grouped table; remains the keyboard/screen-reader equivalent of the diagrams.
4. **One-line plain-English summary** deterministic from the deltas (rounded to 1 mm, always leading with Hoods, then Drops only if they differ; e.g. “Hoods move 18 mm longer, 7 mm lower, and 40 mm narrower; drops sit 17 mm lower and 53 mm narrower.”). Exact algorithm in [04 §8](04-kinematics-and-verification-spec.md#8-plain-english-summary-rules).
5. **Sharing and persistence:** shareable URL hash encoding the full state; “Copy share link” (Web Share API when available, clipboard fallback); “Copy delta table as Markdown” for forum posts; JSON export/import. (SVG/PNG blueprint snapshot export is v1.1.)

### 6.7 Seeded default scenario — the Propain Terrel M stem swap

First-time visitors see the stem-only case from the Gemini visual-reference conversation: a **Propain Terrel CF (Size M)** with a Zipp Service Course 70 XPLR 420 mm bar, comparing the current 90 mm −6° stem with a 100 mm −17° stem.

| | Setup A — “Current” | Setup B — “New” |
|---|---|---|
| Bike / origin | Propain Terrel CF (Size M), **70.5° shared HTA**, head-tube-top origin | same frame/HTA |
| Stem | 90 mm, −6°, spacers 10 mm, dust cap 10 mm, clamp stack 40 mm | 100 mm, −17°, spacers 10 mm, dust cap 10 mm, clamp stack 40 mm |
| Handlebar | Zipp Service Course 70 XPLR 42 cm: 420 mm hood-cc, reach 70 mm, drop 115 mm, rise 0, flare 5°, backsweep 3° | same bar |
| Catalog note | 11° outsweep is not modelled in v1.0 (single-flare model); both setups share the bar and the 20 mm stack above the head-tube top | same |

Expected deltas (B−A): clamp ΔX **+12.4 mm**, ΔY **−16.6 mm**; hoods **+12.4 mm** longer, **−16.6 mm** lower, width unchanged; drops have the same **+12.4 mm / −16.6 mm** shift and width unchanged. Derived widths are identical in A and B: Hood C-C **420.0 mm**, Drop C-C **440.1 mm**, Drop O-O **463.9 mm**. The one-line summary reads: “Hoods move 12 mm longer and 17 mm lower.” (The rounded drops vector equals the hoods vector, so the drops clause is omitted; the Gemini preview quotes the same +12.4 / −16.6 stem delta.)

**Shared HTA:** 70.5°. Exact seeded values and projected coordinates are ground-truth test TC6 in [04 TC6](04-kinematics-and-verification-spec.md). The previous Fuji Jari all-road case, the 2020 Fuji Jari 56 and the Accent Cyclone Disc L (420×110 integrated cockpit) are retained as catalog/reference presets and v2.0 cross-frame fixture candidates in [05 Appendix B](05-visual-direction.md); they are not the v1.0 default because v1.0 shares one HTA.

## 7. Explicit non-goals for v1.0

| Not in v1.0 | Where it lands instead |
|---|---|
| Frame Stack/Reach, **full-bike silhouette / frame-geometry tab**, BB-anchored mode, **Ground + Rear Axle alignment**, per-setup HTA, cross-bike fit transfer | v2.0 |
| Lever/hood body reach offsets (Shimano/SRAM/Campagnolo), cant-adjusted hood-tip width | v1.1 |
| Reverse Fit Solver (“match Setup A hoods on any bar/frame”) | v1.1 |
| SVG/PNG blueprint snapshot export | v1.1 |
| Mechanical compatibility warnings (faceplate type vs carbon, clamp-band margin, routing, steerer diameter) | v1.2 (schema fields reserved now) |
| Full first-class integrated cockpit mode (brand-specific measurement quirks) | v2.0 (v1.0 ships fixed presets only) |
| Bar tilt/rotation, separate drop outsweep angle | v2.0 |
| In-browser saved comparisons (“My Garage”), 3+ stored bikes | v1.1/v2.0 |
| Community catalog submission flow / live database | v1.2 (PR-friendly JSON + validation script) |
| Dark Lumi telemetry theme / Gemini slate-blue palette | Not adopted — light technical blueprint locked in [05](05-visual-direction.md) |
| 3D WebGL orbit viewer, rider body model, aero/fit “scores” | Never / icebox (no evidence they beat the wedge) |
| Accounts, backend, cloud sync, analytics, ads, affiliate links, monetization | Rejected permanently |

## 8. Success criteria for v1.0

- **Correctness:** every test in `04` (TC1–TC6, ±0.02 mm) plus width-mode, summary and URL round-trip tests pass; `tsc --noEmit` clean under strict + `noUncheckedIndexedAccess`; zero trigonometry in React/SVG components.
- **Mobile:** at 390×844 the sticky blueprint dock (~42–46 vh) shows the active SVG, compact stage toolbar, summary and KPI chips; Side / Top / Front switch, display toggles, Fit / Zoom to cockpit, and pinch/drag pan work; all primary parameters are adjustable with one thumb without typing and with no horizontal page overflow; touch targets ≥44 px.
- **Desktop:** all three views visible simultaneously at ≥1024 px inside one blueprint stage sheet with grid/axes, legend, shape-coded markers, callouts and readable labels; zoom/fit controls work; summary, KPI strip and delta table visible without scrolling past the controls.
- **Visual direction:** implementation matches [05-visual-direction.md](05-visual-direction.md) §11 (light technical blueprint recoloured to Coach Tommy tokens; no dark/Google-blue theme leakage; colour + shape + labels; no label collisions or clipping in the seeded scenario).
- **Output:** seeded default scenario matches the expected deltas and summary in §6.7 / TC6; plain-English summary matches the specified format; Markdown copy produces a usable forum table.
- **Sharing:** a copied URL opens the identical comparison in a fresh incognito tab; malformed or partial URLs fall back safely to defaults with a non-blocking notice and never crash.
- **Persistence:** custom presets survive reload; JSON export → import round-trips comparison and presets; invalid JSON shows a friendly error.
- **Catalog:** 12–20 entries, all passing the metadata completeness test; no entry without a source URL and verification date; includes the seeded Terrel bar (Zipp Service Course 70 XPLR 42 cm) and re-verified legacy PRO PLT Compact / Accent Cyclone candidates.
- **Ship:** static `dist/` build deployed to `https://michal-fularz.github.io/coach-tommy-cockpit/` by GitHub Actions with zero build warnings; no network calls after initial asset load; no backend.

## 9. Brand, publishing and distribution

- **Name:** Coach Tommy Cockpit — “Handlebar & stem geometry compare”.
- **Brand canon:** persona, voice and visual language live in the brand hub `../coach-tommy/PERSONA.md` and `STYLE.md`. Use the existing tokens: `#f6f4f0` background, `#14535c` teal, `#0f3f46` teal-dark, `#c2571f` accent, `#2b2b2b` ink, system UI font stack. Voice: cheeky, hands-on, humble, browser-first, zero-bloat, anti-cloud-lock-in; never mention third-party individuals or clinics.
- **Visual direction:** **light technical blueprint, Coach Tommy edition** — warm paper page, white drafting sheets, teal/orange/violet setup overlays with distinct marker shapes and dash patterns, tabular numerals, pill quick presets and quiet toolbars. Full palette, layout and component rules live in [05-visual-direction.md](05-visual-direction.md). Do not copy Gemini's dark Lumi cards, Google Sans or slate/blue palette.
- **Site:** the Vite app replaces the coming-soon page at the GitHub Pages root (`https://michal-fularz.github.io/coach-tommy-cockpit/`). The header carries the Coach Tommy icon + title; the footer links to the GitHub repo and the Coach Tommy hub. The hero illustration (`public/assets/hero.jpg`) is used sparingly (README / lazy-loaded About dialog), not eagerly loaded in the main tool.
- **Publishing stance:** publish as a tight **open-source MIT tool** (see root `LICENSE`). Success is measured by usefulness and sharing, not revenue. The natural distribution loop is a forum/Reddit reply containing a single share link plus a Markdown delta table.
- **Known maintenance risk:** data drift killed WhatBars and haunts every geometry database (PRO PLT 75/128 vs 70/125; Deda O-O; FSA drop-end; Accent's 6061/7050 mismatch). Mitigate with mandatory provenance metadata, conservative verification, community correction PRs, and transparent “nominal specs” notices. See [Roadmap §Maintenance](02-roadmap.md).

## 10. Glossary

| Term | Meaning |
|---|---|
| **HTA** | Head tube angle, degrees from horizontal |
| **Stack / Reach** (here) | Vertical (+Y) and horizontal forward (+X) displacement from the head-tube top origin |
| **Clamp** | Stem/bar clamp centre where the handlebar is clamped |
| **Tops** | Swept top section of the drop bar; reference point at 60% along the swept section |
| **Shoulder** | End of the swept tops before the forward bend |
| **Hoods** | Forward hood/lever bend where hands rest on the brake hoods |
| **Drops** | Lower drop grip reference point |
| **Rise** | Vertical bar offset above the clamp |
| **Flare** | Outward angle of the drops relative to the hoods, in the front/top plane |
| **Backsweep** | Rearward sweep of the tops toward the rider |
| **C-C / O-O** | Centre-to-centre / outside-to-outside handlebar width conventions (`23.8 mm` grip-tube OD difference) |
| **Dust cap** | Headset top cover height below the stem/spacers |
| **Clamp stack** | Steerer clamp height of the stem; its midpoint anchors the stem axis |
| **Blueprint stage** | White drafting sheet on warm paper with mm grid, axes, scale bar, legend, shape-coded markers, callouts and the three synchronized orthographic viewports ([05 §6](05-visual-direction.md#6-blueprint-stage)) |
| **Fit / Zoom to cockpit** | Local stage viewBox controls: Fit frames all active setups; Zoom to cockpit frames the stem/clamp/hoods/drops cluster. Neither changes stored coordinates or deltas |
| **KPI strip / Setup cards** | Headline Hoods delta tiles (B−A, optional C−A) and per-setup geometry summary cards ([05 §7.2–§7.3](05-visual-direction.md#72-kpi-strip-kpistrip)) |
