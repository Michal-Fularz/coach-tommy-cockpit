# 02 — Roadmap: Coach Tommy Cockpit

> **Status:** roadmap locked 2026-12-28; v1.0 visual direction/default seed and v2.0 full-bike direction updated 2026-12-28 after the Gemini visual reference. **v1.0 shipped and verified live on 2027-01-01** — all v1.0 items (`V1-001`–`V1-033`) and the v1.0 exit gate pass ([PR #1](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/1) merged to `main` at `2fa9143`, [CI run 53138022630](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022630) and [deploy run 53138022696](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022696) green, live GitHub Pages URL verified). v1.1+ remain parked.
> Tick an item only when its acceptance check passes and its change is recorded in the docs/commit trail.

## How to use this file

- Releases are ordered: **v1.0** (publishable MVP) → **v1.1** (fit intelligence) → **v1.2** (trust & compatibility) → **v2.0** (cross-frame & full fidelity).
- IDs (`V1-…`, `V11-…`, `V12-…`, `V2-…`) are for reference in commits and PRs.
- v1.0 details live in [03-implementation-plan.md](03-implementation-plan.md); visual direction and tokens live in [05-visual-direction.md](05-visual-direction.md); exact math and mandatory tests live in [04-kinematics-and-verification-spec.md](04-kinematics-and-verification-spec.md).
- **Do not pull later-release items into v1.0.** New ideas go to the Icebox until a release is explicitly opened.

## v1.0 — Publishable MVP (scope locked)

**Goal:** one fast, zero-login, mobile-first page that compares A vs B (optional C) cockpit setups on a shared-HTA frame with accurate 3D kinematics, three blueprint orthographic SVG overlays (light technical-blueprint style per `05`), KPI strip + setup cards, delta table, plain-English summary, source-linked presets and shareable URLs.

### Foundation & correctness

- [x] `V1-001` Scaffold Vite + React 19 + TypeScript (strict, `noUncheckedIndexedAccess`) + Tailwind CSS v4 + Vitest at the repo root; base `/coach-tommy-cockpit/`; npm scripts for `dev`, `typecheck`, `check:purity`, `test`, `build`, `preview`. — `package.json`, `vite.config.ts`, `tsconfig.json`, `package-lock.json`
- [x] `V1-002` Move brand assets to `public/assets/`; replace the coming-soon `index.html` with the Vite entry keeping title/meta/OG/favicon and Coach Tommy tokens. — `public/assets/{hero,icon}.jpg`, `index.html`, `src/index.css`
- [x] `V1-003` Implement `src/core/types.ts` (WidthMode 3-mode, StemSpec, HandlebarSpec, CockpitSetup, ComparisonState, catalog types, export bundle). — `src/core/types.ts`
- [x] `V1-004` Implement pure `src/core/kinematics.ts`: coordinate system, 3-mode width normalization, steerer/stem/handlebar points, deltas, projection constants. — `src/core/kinematics.ts` (additive `clampZoneEnd` + `computeSteererSegments` documented in `04 §7/§10`)
- [x] `V1-005` Implement `src/core/summary.ts` plain-English delta generator per `04 §8`. — `src/core/summary.ts`, `summary.test.ts`
- [x] `V1-006` Implement versioned `src/core/urlCodec.ts` (`#v=1&hta=...&a=...&b=...[&c=...]`) with strict validation and safe fallback. — `src/core/urlCodec.ts`, `urlCodec.test.ts`
- [x] `V1-007` Implement `src/core/markdown.ts` delta-table Markdown formatter. — `src/core/markdown.ts`, `markdown.test.ts` + snapshot
- [x] `V1-008` Vitest suite: mandatory TC1–TC6 (±0.02 mm), edge cases (all width modes, zero/max flare, rise, backsweep, extreme stem angles, boundary HTA, clamp-stack sensitivity), summary rules, URL round-trip + malformed inputs, Markdown snapshot. — `src/core/*.test.ts` (166 tests total across 10 files pass)
- [x] `V1-009` Gate: `npm run typecheck` and `npm test` green; `core/` has zero React/DOM imports and zero trigonometry outside `kinematics.ts`. — `npm run check:purity`, `scripts/check-purity.mjs`, CI step

### Rendering

- [x] `V1-010` `svgHelpers.ts`: unified multi-setup auto-fit bounding boxes across Side/Top/Front, 1 mm = 1 SVG unit viewBox, equal aspect, adaptive mm grid, blueprint axes/graphic scale bar, dimension arrows/Δ callouts, shape + dash marker mapping, label/callout collision nudge, Fit/Zoom-to-cockpit bounds helpers; unit tests. — `src/components/viewport/svgHelpers.ts`, `svgHelpers.test.ts` (29 tests), `blueprintModel.ts`
- [x] `V1-011` `SideViewSvg.tsx`: steerer axis, dust cap, spacers, stem clamp + stem body, bar profile clamp → hoods → drops → tail, shape/dash-coded contact markers (Clamp, Tops, Hoods, Drops), grid/axes/callouts and hover/tap readout. — `src/components/viewport/SideViewSvg.tsx`, `BlueprintPrimitives.tsx`
- [x] `V1-012` `TopViewSvg.tsx`: stem, swept tops, shoulders, hoods width, flared drop width, mirrored left/right, shape/dash markers + readouts. — `src/components/viewport/TopViewSvg.tsx`
- [x] `V1-013` `FrontViewSvg.tsx`: “Front / Rider POV” (`svgX = Z`, `svgY = −Y`), rise, hoods width, drop width/height, steerer/stem centreline, mirrored left/right, shape/dash markers + readouts. — `src/components/viewport/FrontViewSvg.tsx`
- [x] `V1-014` `CockpitViewport.tsx` + `ViewportControls.tsx` + `ViewportLegend.tsx`: white blueprint sheet on warm paper; mobile sticky dock (~42–46 vh) with Side | Top | Front switch, Display popover (Grid/Dimensions/Labels + zoom −/+), visible Fit/Cockpit buttons and one-line legend; desktop 3-view stage with shared toolbar, legend card and axes/scale bars; local viewBox zoom/pan/fit/cockpit state only. — `src/components/viewport/CockpitViewport.tsx`, `ViewportControls.tsx`, `ViewportLegend.tsx`, `useMediaQuery.ts`
- [x] `V1-015` Gate: seeded Propain Terrel default renders consistently in all three views at ≥1024 px and 390×844; TC6 Δ values unchanged by Fit/Zoom to cockpit; shape/dash encoding and delta callouts verified; `05 §11` blueprint checks pass (no clipping/overlap); parameter changes refresh all views smoothly (~60 fps); no component contains geometry formulas. — verified via preview + `agent-browser`; `check:purity` passes; `05 §11` ticked with evidence

### Controls, presets & readouts

- [x] `V1-016` `src/data/defaultScenario.ts`: seeded Propain Terrel CF M stem-swap case exactly as `01 §6.7` / `04` TC6 (70.5° HTA, 10/10/40 stack, A 90/−6 vs B 100/−17, both Zipp Service Course 70 XPLR 420), plus generic setup template + reset; legacy Fuji/Accent reference scenarios parked for v2.0. — `src/data/defaultScenario.ts`, `defaultScenario.test.ts`
- [x] `V1-017` `src/state/comparison.ts`: pure reducer/actions — set field, apply bar/stem/cockpit preset, copy A→B, swap A↔B, add/remove 3rd setup, reset, integrated detach; unit tests. — `src/state/comparison.ts`, `comparison.test.ts` (17 tests)
- [x] `V1-018` `NumericStepper.tsx`: thumb-friendly `− / value / +` with quick chips, direct tap-to-type, clamp/validation, ≥44 px targets; blueprint styling per `05 §7.5`. — `src/components/controls/NumericStepper.tsx`
- [x] `V1-019` `WidthModeControl.tsx`: 3-mode selector + derived Hood C-C / Drop C-C / Drop O-O readout + <250 mm hood-width warning. — `src/components/controls/WidthModeControl.tsx` (warning verified with 320 drop-cc / drop 160 / flare 30 → Hood C-C 135.2)
- [x] `V1-020` `SetupEditor.tsx` + setup tabs + Advanced accordion (dust cap, clamp stack, Add 3rd setup) + quick stem pills + Copy A→B / Swap / Reset actions. — `src/components/controls/SetupEditor.tsx`, `SetupTabs.tsx`, `AdvancedPanel.tsx`, `App.tsx`
- [x] `V1-021` `PresetPicker.tsx` + `CustomPresetDialog.tsx`: Curated bars/stems/integrated cockpits + My presets; Save current bar/stem; delete; integrated badge and detach-on-edit behaviour. — `src/components/controls/PresetPicker.tsx`, `CustomPresetDialog.tsx`, `src/components/layout/Modal.tsx` (save/reload/delete and integrated apply/detach verified in browser)
- [x] `V1-022` `KpiStrip.tsx`, `SetupCards.tsx`, `DeltaSummaryBar.tsx`, `DeltaTable.tsx`: Hoods ΔReach/ΔStack/ΔWidth tiles with direction words (B−A, optional C−A switch), per-setup summary cards, 0.1 mm grouped delta table, width summary row, 1-line summary per spec; setup cards + table in mobile drawer. — `src/components/readout/*`
- [x] `V1-023` `src/data/presets.ts`: 12–20 verified presets with complete metadata (`sourceUrl`, `modelYearOrSku`, `measureMethod`, `lastVerified`) and reserved optional compatibility fields; metadata completeness tests; seeded Zipp XPLR bar + legacy PRO PLT/Accent candidates re-verified. — 18 entries (12 bars / 4 stems / 2 cockpits), `src/data/presets.ts`, `presets.test.ts` (11 tests); re-verification corrections and Accent omission recorded in `03 §6` and `docs/README` traceability
- [x] `V1-024` `src/data/storage.ts`: `localStorage` user presets (`cockpit-comparator:v1:user-presets`), versioned JSON export/import bundle with validation and friendly errors; unavailable-storage fallback. — `src/data/storage.ts`, `storage.test.ts` (19 tests), `src/core/validation.ts`
- [x] `V1-025` Mobile layout: blueprint sticky dock (~42–46 vh) with stage toolbar, summary + KPI chips; scrollable control sheet, delta drawer with setup cards; one-thumb 390×844 check; no horizontal overflow at 360 px. — `src/App.tsx`, `CockpitViewport.tsx`; verified 390×844 & 360×800 (`scrollWidth == clientWidth`), dock height 371 px / sticky top 8 px
- [x] `V1-026` Desktop layout: blueprint stage sheet with Side primary + Top/Front stacked, shared toolbar/legend, KPI strip + summary, Setup cards + delta table visible, sidebar controls. — `src/App.tsx`; verified 1440×900 and 1024×768
- [x] `V1-027` Gate: full 390×844 single-thumb walkthrough; seeded Terrel delta table, KPI tiles, setup cards and summary match `04` TC6; `05 §11` visual acceptance checklist passes; custom preset survives reload; Copy A→B / Swap A↔B tests pass; keyboard/focus/contrast/touch-target accessibility pass. — browser walkthrough + 166 tests + `05 §11` verification note

### Sharing, export & release

- [x] `V1-028` URL hash sync (debounced `history.replaceState`) + Copy share link (Web Share API → clipboard fallback) + malformed-hash notice. — `src/hooks/useUrlSync.ts`, `App.tsx`; initial clean hash, change→hash, hash load, malformed fallback + toast, Share fallback toast verified in browser
- [x] `V1-029` Copy delta table as Markdown action (uses `markdown.ts`) + toast confirmation. — `AppHeader.tsx`, `App.tsx`, `src/core/markdown.ts` (toast verified)
- [x] `V1-030` About/help panel: quick legend of the three views, model assumptions (shared HTA, headset anchor, flare accumulates over drop), provenance disclaimer, keyboard shortcuts/help, lazy-loaded hero art if used. — `src/components/layout/AboutDialog.tsx`, `Modal.tsx` (hero lazy verified: not requested until About opens)
- [x] `V1-031` CI workflow (pull requests + pushes): `npm ci`, typecheck, test, build. — `.github/workflows/ci.yml` (also runs `check:purity`; green on [PR #1](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/1) and `main` [run 53138022630](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022630))
- [x] `V1-032` Update Pages deploy workflow: build and upload `dist/` instead of repo root; verify live URL serves the app at `/coach-tommy-cockpit/`. — `.github/workflows/deploy.yml` builds and uploads `dist/` to GitHub Pages (`build_type: "workflow"`), [deploy run 53138022696](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022696) green on `main` (`2fa9143`); live URL `https://michal-fularz.github.io/coach-tommy-cockpit/` verified via `agent-browser` at 390×844 and 1440×900 (coming-soon gone, TC6 values/summary exact, share hash + malformed fallback, custom preset reload, JSON export/import round-trip, lazy About `hero.jpg`, zero console errors, zero external requests)
- [x] `V1-033` Production polish: no console errors, no unused JS bloat, no runtime network calls after load, metadata/OG tags, `05 §11` visual acceptance checklist, README + AGENTS + `docs/05-visual-direction.md` status updated, roadmap boxes ticked with link to evidence. — live Pages serves same-origin assets only (zero external requests, zero console errors/warnings, 345 kB JS / 104 kB gzip, zero build warnings, OG meta in `index.html`, lazy `hero.jpg` in About); docs/README/AGENTS updated and live deploy verified under `V1-032`

### v1.0 exit gate

All items above checked and:

1. `npm ci && npm run typecheck && npm test && npm run build` succeeds with zero warnings/errors.
2. Share URL opens identical state in a fresh incognito tab; malformed URL falls back safely.
3. Exported JSON re-imports on a clean profile and restores comparison + custom presets.
4. Live GitHub Pages URL shows the tool (coming-soon page gone) and works on a 390×844 phone plus desktop.
5. `docs/03-implementation-plan.md`, `docs/04-kinematics-and-verification-spec.md` and `docs/05-visual-direction.md` match what was built (or document any approved deviation); `05 §11` visual checklist passes; seeded Terrel TC6 values verified in the live UI.

**Release status (2027-01-01): PASS** — all five v1.0 exit-gate criteria verified. [PR #1](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/1) merged to `main` at `2fa9143` (following independent approvals from `agy`/`gemini-helium-high` and `vibe`/`mistral-5-0-nano` at `08758cb`); [CI run 53138022630](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022630) and [Pages deploy run 53138022696](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022696) succeeded; live site at `https://michal-fularz.github.io/coach-tommy-cockpit/` verified at 390×844 and 1440×900 (TC6 values/summary, share hash + malformed fallback, JSON export/import round-trip, custom preset reload, lazy About `hero.jpg`, zero console errors, zero external requests). All `V1-001`–`V1-033` items are closed.

## v1.1 — Fit intelligence

**Goal:** turn “show me the delta” into “tell me what to buy/install to hit my target” — the killer hook from the competitive audit.

- [ ] `V11-001` **Reverse Fit Solver:** lock Setup A's target Hoods (X, Y) (and optionally Drops), pick a candidate bar/integrated cockpit, solve and rank stem length (70–130 mm, continuous within commercial set), angle (−17°, −12°, −10°, −7°, −6°, +6°, etc.) and spacer stack (0–40 mm) combos within ±3 mm; show closest standard commercial combos with residual error; preserve manual override.
- [x] `V11-002` **Lever / hood reach offsets:** optional hood body offset presets (bare tube / Shimano mechanical / Shimano Di2/GRX / SRAM AXS / Campagnolo) shifting effective hood reference by ~5–15 mm; sourced, toggleable, off by default; clearly labelled as estimate. — `src/data/leverPresets.ts`, `src/core/{types,kinematics,validation,urlCodec,markdown}.ts`, `src/state/comparison.ts`, `src/components/controls/LeverOffsetControl.tsx`, [`docs/initiatives/2027-01-02-lever-hood-reach-offsets/plan.md`](initiatives/2027-01-02-lever-hood-reach-offsets/plan.md)
- [ ] `V11-003` **Cant-adjusted hood-tip width:** estimate hood-tip C-C from flared drops (brake levers canted inward), shown as a separate read-only estimate, not a replacement for Hood C-C.
- [x] `V11-004` **Saved comparisons (“My Garage”):** named local comparisons in `localStorage` (`cockpit-comparator:v1:saved-comparisons`), load/delete/rename, included in JSON export/import. — `src/core/types.ts`, `src/core/validation.ts`, `src/data/storage.ts`, `src/components/controls/GarageModal.tsx`, [`docs/initiatives/2027-01-02-my-garage/plan.md`](initiatives/2027-01-02-my-garage/plan.md)
- [ ] `V11-005` Update kinematics/verification spec + tests for solver, lever offsets, cant estimate; update README/roadmap. *(Partial progress 2027-01-02: `docs/04` spec + TC9 ground-truth tests & unit/component tests completed for `V11-002` lever offsets; solver and cant estimate remain open.)*
- [ ] `V11-006` **Blueprint snapshot export:** download the active or combined blueprint stage as SVG (and optionally PNG) with a footer block (scenario name, HTA, stems/bars, date/URL); visual system per `05`; filename sanitised; no server. Borrowed from the Gemini app preview’s Export SVG action; kept out of v1.0 to protect scope.

**Exit gate:** solver returns the expected combos on the transcript scenarios (e.g. 100 mm −17° + Coefficient RR vs 100 mm −7° + 2021 PRO PLT 38) with residual ≤ ±3 mm; all new calculations unit-tested; only blueprints rendered by the real stage export cleanly; parked or refine after feedback.

## v1.2 — Trust & compatibility moat

**Goal:** make Coach Tommy Cockpit the tool that stops you from damaging a carbon bar or ordering the wrong steerer/routing — powered by a PR-friendly, verifiable catalog.

- [ ] `V12-001` **Compatibility metadata in catalog:** populate optional fields already reserved in v1.0 (`material`, `clampZoneMm`, `faceplateWidthMm`, `faceplateType`, `routing`, `steererDiameter`, `barBoreMm`, torque notes) with source references.
- [ ] `V12-002` **Compatibility warning layer** below diagrams: clamp-band margin (stem faceplate width vs bar round clamp zone), carbon bar + zero-gap/top-first faceplate warning (Oval Concepts, Kalloy Uno, Blendr, Easton Top-Lock, etc.), routing note (internal-only bar vs mechanical 4-cable setups), steerer/bar-bore mismatch, torque guidance. Conservative: unknown metadata → no warning; every warning cites a source.
- [ ] `V12-003` **PR-friendly JSON catalog schema + validation script** in CI (metadata completeness, unique ids, measurement-method validity, source URL presence); contribution guide and correction template in `docs/`; render provenance (`sourceUrl`, `modelYearOrSku`, `lastVerified`) in the picker/details.
- [ ] `V12-004` **Reverification workflow:** annual or on-report re-check; stale-date flag; changelog for catalog edits.
- [ ] `V12-005` Update spec/docs/tests for warnings; ensure no false-positive cliffs (e.g. unknown faceplate type never blocks).

**Exit gate:** validation script fails CI on incomplete entries; seeded warning cases pass (e.g. 40 mm faceplate inside 56 mm RR clamp zone = OK; known zero-gap stem + Carbon RR = warning); all warnings have source links and “verify before install” disclaimer.

## v2.0 — Cross-frame & full fidelity

**Goal:** lift the single-bike, shared-HTA boundary only after the core wedge is proven.

- [ ] `V2-001` **Frame geometry model + Frame Geometry tab + alignment modes:** per-setup frame data (Stack, Reach, HTA, STA, HT length, ST length, BB drop, chainstay, fork A2C/offset, wheel/tire) in a `Frame Geometry` tab; switch drawing/comparison origin between head-tube top (default), bottom bracket, and `Ground + Rear Axle`; enable cross-bike fit transfer (road → gravel); v1.0 single-bike shared-HTA flow remains the default. *(Partial progress 2027-01-01: 3-field BB-aligned 2nd bike comparison via Setup C — Frame Stack, Frame Reach, HTA, 3 verified bike frame presets, `#v=2` URLs, JSON v2, cockpit-only BB-aligned overlays — shipped per [`docs/initiatives/2027-01-01-second-bike-comparison/plan.md`](initiatives/2027-01-01-second-bike-comparison/plan.md). Full fork/wheel/saddle frame fields, `Frame Geometry` tab, `Ground + Rear Axle` alignment, and full-bike silhouette `V2-009` remain open.)*
- [ ] `V2-002` **Multi-bike Garage + verified reference fleet:** store and compare 3–4 named bikes simultaneously; promote `setups[]` into full overlay/legend (beyond optional single C); ship verified fixtures from the Gemini share: Propain Terrel CF M, 2020 Fuji Jari Carbon 1.1 56, Accent Cyclone Disc L (data notes in `05` Appendix B; re-verify sources before shipping).
- [ ] `V2-003` **Bar tilt / rotation (±10°)** around clamp axis and **separate drop outsweep angle** (e.g. Zipp XPLR / ENVE) so Top/Front views distinguish vertical flare from horizontal outsweep; consider downslope (e.g. Coefficient RR 15°) if model stays honest.
- [ ] `V2-004` **First-class integrated cockpit mode:** brand-specific effective length/angle handling, no separate clamp-stack assumption, steerer/routing constraints (Canyon, Deda Alanera, PRO Vibe Evo, Syncros, Accent Cyclone, etc.); keep fixed-preset path as fallback.
- [ ] `V2-005` **3D effective arm-reach indicator:** optional secondary metric estimating shoulder-to-hood hypotenuse change when narrowing a bar (e.g. 420 → 360 mm); clearly labelled estimate.
- [ ] `V2-006` **Steerer cut warning:** optional current uncut steerer height; warn when stem clamp stack + spacers + dust cap exceeds available steerer.
- [ ] `V2-007` **External data import/export** (e.g. GeometryGeeks / BikeInsights frame exports) if stable formats exist; otherwise JSON mapping docs only.
- [ ] `V2-008` Rethink layout/legend for 3–4 overlays with accessible palette and view filters.
- [ ] `V2-009` **Full-bike technical blueprint silhouette:** read-only parametric side-profile drawing of wheels/tires, frame/fork, saddle/seatpost and cockpit on the mm-grid blueprint stage; ordered layer toggles (`Wheels`, `Frame`, `Cockpit`, `Saddle`, `Bar Clamp Δ`, `Hoods & Drops Markers`), delta callouts, `Fit All` / `Zoom to Cockpit`; adopts the Gemini app preview grammar recoloured to Coach Tommy per `05`; no photos/freehand drawings and no frame-design editing.
- [ ] `V2-010` **Expanded geometry readout:** grouped metrics table + setup cards refreshed for cross-frame data — cockpit contact points from BB, rider fit / stem orientation, frame & steering geometry (wheelbase, front centre, trail, saddle-to-bar drop/reach); provenance in picker/details; reuse v1.0 KPI/card/table components.

**Exit gate:** cross-bike reference fleet (Propain Terrel CF M, 2020 Fuji Jari Carbon 1.1 56, Accent Cyclone Disc L) reproduces expected BB/ground-to-hood and bar-clamp deltas against hand-calculated ground truth; full-bike blueprint renders with working layer toggles and zoom-to-cockpit on 390×844 and desktop without performance regressions; existing single-bike v1.0 flow unchanged by default; all tests and accessibility gates pass.

## Icebox / explicitly rejected

Not planned; revisit only with strong evidence and an explicit scope decision:

- Accounts, backend database, cloud sync, user profiles.
- Monetization, affiliate links, ads, paid tiers.
- Fake “fit score”, “aero watts saved”, opaque heuristic outputs.
- BikeCAD-style frame design/authoring (we only draw read-only comparison geometry — full-bike silhouette with wheels/tires/saddle moves to v2.0 read-only `V2-009`) and rider body/aero model.
- 3D WebGL orbit viewer (THE INSTANT already owns 3D bar spinning; our edge is millimetre-accurate orthographic reads).
- Live unvalidated crowdsourced catalog or vendor sponsorship of rankings.
- Native mobile apps (PWA polish may be considered later, not a separate app).

## Maintenance & data governance

- Every bar/stem/integrated entry needs: `id` (kebab-case), `name`, `kind`, `sourceUrl`, `modelYearOrSku`, `measureMethod` (bars/cockpits), `lastVerified` (ISO date), optional `sourceNote`.
- Record manufacturer measurement conventions verbatim (e.g. “Deda: O-O at lever position”; “FSA: C-C at drop ends”; “PRO PLT 2021 PRHA0341 = 75/128, MY2025 = 70/125”). If a spec is ambiguous or contested, note it in `sourceNote` or omit the entry until verified.
- Display provenance in the preset picker/details (`sourceUrl` link, year/SKU, “verified YYYY-MM-DD”) and a standing disclaimer that catalog numbers are nominal starting points — measure your own parts before torquing/ordering.
- Corrections arrive as PRs/issue reports with a source; never silently overwrite conflicting specs; bump `lastVerified`.
- Optional compatibility fields in v1.0 schema are inert until v1.2; do not show warnings from them in v1.0.

## Conventions

- Checkbox syntax only (`- [ ]` / `- [x]`); when ticking, add the PR/commit or evidence path in the same line or an adjacent note.
- One release gate at a time; v1.0 items are the only active work until the exit gate passes.
- Keep docs in kebab-case filenames; update `docs/README.md` decision log when a locked decision changes.

## Changelog

- 2026-12-28 — roadmap created from founded scope + Q&A decisions; v1.0/v1.1/v1.2/v2.0 split, icebox, governance added.
- 2026-12-28 — after Gemini visual reference review: v1.0 adopts light technical-blueprint stage, KPI strip, setup cards, shape/dash markers, zoom/fit controls; seeded default changed to Propain Terrel CF M (TC6); SVG snapshot export added to v1.1; full-bike silhouette/layers, frame-geometry tab, alignment modes and expanded readout added to v2.0; icebox narrowed to BikeCAD-style editing + rider model.
- 2026-12-28 — v1.0 implemented and locally verified: `V1-001`–`V1-031` and `V1-033` checked with evidence; docs/README/AGENTS/03/04/05 updated with catalog re-verification notes and additive implementation helpers.
- 2027-01-01 — v1.0 merged, deployed, and verified live: [PR #1](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/1) merged to `main` (`2fa9143`), [CI run 53138022630](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022630) and [Pages deploy run 53138022696](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022696) green, live URL `https://michal-fularz.github.io/coach-tommy-cockpit/` verified at 390×844 and 1440×900; `V1-032` checked and v1.0 exit gate closed.
- 2027-01-01 — annotated partial `V2-001` progress for BB-aligned Second Bike Comparison (`Setup C`, cockpit-only overlays, `#v=2` URLs, 3 verified bike frame presets); full-bike `V2-009` and `Ground + Rear Axle` alignment remain unchecked.
- 2027-01-02 — implemented `V11-004` Saved comparisons (“My Garage”) per [`docs/initiatives/2027-01-02-my-garage/plan.md`](initiatives/2027-01-02-my-garage/plan.md): `SavedComparison` type & validation, `createSavedComparisonStore` (`cockpit-comparator:v1:saved-comparisons`), backward-compatible `savedComparisons` in JSON v1/v2 export/import, `GarageModal` (save/load/rename/delete), and quiet Entry/Compare integration.
- 2027-01-02 — implemented `V11-002` Lever / hood reach offsets per [`docs/initiatives/2027-01-02-lever-hood-reach-offsets/plan.md`](initiatives/2027-01-02-lever-hood-reach-offsets/plan.md): updated `docs/04` spec + TC9 ground-truth tests (partial `V11-005`), added 5 sourced lever presets (`src/data/leverPresets.ts`: Bare `0`, Campagnolo `+5`, Shimano mech `+8`, Shimano Di2/GRX `+12`, SRAM AXS `+15 mm`), optional `hoodOffsetMm` on `CockpitSetup`, backward-compatible `h=` URL codec param (`#v=1`/`#v=2`), Markdown/JSON/Garage support, `LeverOffsetControl`, and quiet estimate indicators on active readouts.
