# Coach Tommy Cockpit — Founding Docs

**Status:** founding docs locked on 2026-12-28; visual direction (light technical blueprint) and seeded default scenario (Propain Terrel CF M) updated 2026-12-28 after reviewing the Gemini visual reference. **v1.0 shipped and verified live on 2027-01-01** ([PR #1](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/1) merged to `main` at `2fa9143`, CI + Pages deploy green, live URL verified at `https://michal-fularz.github.io/coach-tommy-cockpit/`).

This folder is the single source of truth for what we are building, why, in what order, how the v1.0 geometry is calculated, and how it should look.

## Reading order

1. [`01-product-vision.md`](01-product-vision.md) — problem, wedge, target user, principles, locked v1.0 scope, seeded Terrel scenario, explicit non-goals, success criteria, brand and publishing stance.
2. [`02-roadmap.md`](02-roadmap.md) — checklist of everything to build, grouped by release (v1.0 → v1.1 → v1.2 → v2.0), plus the icebox and data-governance rules.
3. [`03-implementation-plan.md`](03-implementation-plan.md) — concrete v1.0 build plan: stack, repo layout, data contracts, UI/UX, catalog curation, phased tasks with hard gates, deployment and risks.
4. [`04-kinematics-and-verification-spec.md`](04-kinematics-and-verification-spec.md) — canonical coordinate system, width normalization, formulas, projection mappings, render contract, summary rules and mandatory ground-truth tests.
5. [`05-visual-direction.md`](05-visual-direction.md) — light technical-blueprint design system: tokens, layout, blueprint stage, shape-coded markers, KPI strip, setup cards, controls, accessibility, Gemini adoption map, reference fleet notes and visual acceptance checklist.
6. [`06-guided-entry-and-quiet-mode.md`](06-guided-entry-and-quiet-mode.md) — v1.0.1 UX refinement: clean entry screen, 4-step guided wizard (standard stems `50–110 mm` × `±6°/±17°`, spacer chips, Setup B swap modes, Gravel `70.5°` HTA default), full-width quiet compare view, and on-demand Advanced mode.

## Demos & Initiatives

Ready-made comparison scenarios documented with frame geometry, part provenance, and hand-verified deltas live under `docs/demos/`:

- [`orbea-terra-2020.md`](demos/orbea-terra-2020.md) — ~2020 Orbea Terra (`71.0°` HTA, M/L frame table): stock Orbea OC1 All Road 420 + OC Stem RP10 90 mm `−8°` vs PRO Discover Aero Carbon 400 (`PRHA0584`) + OC Stem RP10 100 mm `−8°`.

Feature initiatives live under `docs/initiatives/`:

- [`2027-01-01-second-bike-comparison/plan.md`](initiatives/2027-01-01-second-bike-comparison/plan.md) — Second Bike Comparison (`Setup C`, BB-aligned cockpits): 3-field frame alignment (`Stack / Reach / HTA`), 3 verified frame-only bike presets (`src/data/bikePresets.ts`), cockpit-only BB-aligned viewport (`HT 1` / `HT 2`, `Aligned at BB`), `#v=2` share URLs & JSON export v2, and `A vs B vs C` `DeltaTable`.

**Rule for implementing agents:** read `01`, `04` and `05` before touching code. All geometry math lives in `src/core/kinematics.ts`; React/SVG components are pure renderers of computed millimetre coordinates. Do not start Phase N+1 until the Phase N gate passes. Do not pull anything from `02-roadmap.md` beyond v1.0 into the v1.0 build.

## Source transcripts

Raw inputs, left untouched:

- `Bike Cockpit Comparator.docx` — product spec session (wedge, scope, stack, phased plan, kinematics, roadmap drafts).
- `Gravel Bike Geometry Comparison.docx` — real-world Gen 1 Fuji Jari 56 fit case and competitor audit (RaceFeed, THE INSTANT, BikeGeoCalc, WhatBars, etc.).

External visual reference (reviewed 2026-12-28, not vendored): Gemini share **“Bicycle Geometry and Cockpit Calculator”** at <https://share.gemini.google/JMEo5ByWM8Ta> (resolved share page `https://gemini.google.com/share/67c0884acab1f266398583b6dd6f4b98`). It contains a light blueprint full-bike app preview and two dark mini chart cards; findings and adopted tokens are recorded in [`05-visual-direction.md`](05-visual-direction.md). The generated HTML was used as design reference only and is not copied into the repo.

> Note on filenames: these two `.docx` files predate the repo's "no spaces in filenames" rule in `AGENTS.md` and were kept as supplied. All new files use kebab-case.

## Locked decisions (2026-12-28)

These resolve the conflicts between the two transcripts and were confirmed in the founding Q&A.

| # | Decision | Choice | Recorded in |
|---|---|---|---|
| 1 | Frame scope in v1.0 | **Shared HTA only**, origin at top-centre of head tube. Per-setup HTA and Frame Stack/Reach deferred to v2.0. | `01` §6.1, `02` v2.0, `04` §1 |
| 2 | Setups exposed | **A/B by default + optional 3rd setup** behind Advanced. Data model is always an array. | `01` §6.2, `03` §3 |
| 3 | Width input model | **3-mode normalizer**: Hood C-C, O-O (`−23.8 mm`), Drop-end C-C (infer hoods from drop + flare). Always show derived Hood C-C, Drop C-C, Drop O-O. | `01` §6.4, `04` §3 |
| 4 | Mechanical compatibility layer | Deferred to **v1.2**; shape catalog schema with optional compatibility fields now, ignore them in v1.0 UI. | `02` v1.2, `03` §3.2 |
| 5 | Reverse Fit Solver + Lever/Hood offsets | **v1.1** after MVP. | `02` v1.1 |
| 6 | Integrated cockpits | **Integrated as fixed presets** (curated catalog entries supplying stem + bar together, flagged integrated, no special math). | `01` §6.5, `03` §3.2 |
| 7 | Curated catalog | **~12–20 verified presets**, each with `sourceUrl`, model year/SKU, measurement method, `lastVerified`. | `01` §6.5, `03` §6 |
| 8 | Seeded default scenario | **Propain Terrel CF M stem swap** (from Gemini share): 70.5° shared HTA, spacers 10 mm, dust cap 10 mm, clamp stack 40 mm; A = 90 mm −6° + Zipp Service Course 70 XPLR 420; B = 100 mm −17° + same bar. Expected Δ hoods/clamp/drops +12.4 mm reach / −16.6 mm stack, widths unchanged; summary “Hoods move 12 mm longer and 17 mm lower.” See `01` §6.7, `04` TC6. Legacy Fuji case retained as catalog/reference presets + v2 fixture. | `01` §6.7, `04` TC6, `05` App. B |
| 9 | Site / landing | **Tool replaces the coming-soon page at `/`**; branded Coach Tommy header/footer; Vite base `/coach-tommy-cockpit/`; GitHub Actions builds `dist/`. | `01` §9, `03` §1, §8 |
| 10 | Founding docs | **5 docs + this index**: vision, roadmap, implementation plan, kinematics & verification spec, visual direction. | this folder |
| 11 | Publishing stance | **Open source, MIT, zero backend, no accounts, no monetization.** | `01` §9, `LICENSE` |
| 12 | Visual direction | **Light technical blueprint, Coach Tommy edition** — warm paper + white drafting sheets, teal/orange/violet setups with circle/solid, diamond/long-dash, triangle/dotted encoding; KPI strip; setup cards; blueprint stage with Grid/Dimensions/Labels toggles and zoom −/+/Fit all/Zoom to cockpit; marker readouts. Dark Lumi cards and Gemini slate/blue palette rejected; no generated code copied. | `05`, `01` §6.6/§9, `03` §7, `04` §7 |
| 13 | Full-bike visuals in Gemini app | **v1.0 keeps cockpit-only scope**, borrows visual grammar + stage mechanics only. Full-bike read-only silhouette, layer toggles, `Frame Geometry` tab, multi-bike Garage and `Ground + Rear Axle` vs `BB` alignment modes go to **v2.0** (`V2-001`, `V2-002`, `V2-009`, `V2-010`). SVG/PNG blueprint snapshot export deferred to **v1.1** (`V11-006`). | `02`, `05` §9, `01` §7 |
| 14 | Reference fleet / presets | Propain Terrel M becomes the v1.0 default. Zipp Service Course 70 XPLR 42 cm is the seeded default bar; PRO PLT Compact 38 and Coefficient RR remain catalog/legacy presets; Accent Cyclone integrated 420×110 is omitted from the v1.0 catalog because its effective stem angle is still unpublished (replaced by Syncros Creston iC SL X 420×100 and Deda Alanera DCR 420×100). Terrel/Fuji/Accent frame values are recorded in `05` App. B as unverified research notes for v2.0 fixtures. | `01` §6.7, `03` §6, `05` App. B, `src/data/presets.ts` |

## Traceability

- 2026-12-28 — read and synthesized both transcripts; ran founding Q&A; created [`01-product-vision.md`](01-product-vision.md), [`02-roadmap.md`](02-roadmap.md), [`03-implementation-plan.md`](03-implementation-plan.md), [`04-kinematics-and-verification-spec.md`](04-kinematics-and-verification-spec.md), [`README.md`](README.md), `LICENSE`; updated root `README.md` and `AGENTS.md` to point here.
- 2026-12-28 — reviewed Gemini share “Bicycle Geometry and Cockpit Calculator” (light blueprint full-bike app preview + two dark mini visual cards); user chose light technical blueprint, cockpit-only v1 (full-bike visuals v2), and Propain Terrel M as v1 default with reference bikes kept as presets/fixtures. Created [`05-visual-direction.md`](05-visual-direction.md); updated [`01-product-vision.md`](01-product-vision.md) (§6.6–§6.7, non-goals, success criteria, brand, glossary), [`02-roadmap.md`](02-roadmap.md) (v1 blueprint items, V11-006, v2.0 full-bike items, icebox, changelog), [`03-implementation-plan.md`](03-implementation-plan.md) (tree, default seed, catalog, §7 UI/UX, phase gates, checks, risks, DoD), [`04-kinematics-and-verification-spec.md`](04-kinematics-and-verification-spec.md) (§7 render contract, §8 example, new Terrel TC6, §10 checks), root `README.md` and `AGENTS.md`. No Gemini HTML copied.
- 2026-12-28 — implemented v1.0 end-to-end per `docs/03`: Vite + React 19 + TS strict + Tailwind v4 + Vitest scaffold (`package.json`, `vite.config.ts`, `tsconfig.json`, `scripts/check-purity.mjs`), pure core (`src/core/*`, TC1–TC6 in `kinematics.test.ts`), blueprint viewport (`src/components/viewport/*`), controls/readouts/layout (`src/components/controls/*`, `readout/*`, `layout/*`), reducer (`src/state/comparison.ts`), default scenario + 18-preset verified catalog (`src/data/defaultScenario.ts`, `presets.ts`, `storage.ts`), share/export hooks (`src/hooks/*`), CI + Pages workflows, OG metadata, and visual/a11y verification at 360/390×844, 768, 1024 and 1440×900. Catalog verification notes/deviations recorded in `03 §6` and `src/data/presets.ts` (Accent Cyclone omitted — unpublished stem angle; Specialized Hover Alloy uses current official 70/103/12°/15 mm rise; Ritchey Comp 4-Axis-44 stack corrected to published 42 mm; Ritchey WCS VentureMax 75 mm reach; PRO PLT PRHA0341 confirmed 380 mm/75/128; Syncros/Deda integrated cockpits with nominal notes). Additive render helpers (`clampZoneEnd`, `computeSteererSegments`, `src/core/validation.ts`, `format.ts`) documented in `04 §10`; optional checks in CI include `npm run check:purity`. All local gates passed (`npm run typecheck`, `check:purity`, `test` 166 tests, `build` zero warnings).
- 2027-01-01 — merged [PR #1](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/1) into `main` (`2fa9143`, preserving `950a0cb` + `08758cb` and independent approvals from `agy`/`gemini-helium-high` and `vibe`/`mistral-5-0-nano`); verified [CI run 53138022630](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022630) and [Pages deploy run 53138022696](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022696) (`build_type: "workflow"`); verified live site `https://michal-fularz.github.io/coach-tommy-cockpit/` via `agent-browser` at 390×844 and 1440×900 (coming-soon gone, TC6 values/summary exact, share hash + malformed fallback, custom preset reload, JSON export/import round-trip, lazy About `hero.jpg`, zero console errors, zero external requests); closed `V1-032` and the v1.0 exit gate.
- 2027-01-01 — implemented v1.0.1 UX refinement ([`06-guided-entry-and-quiet-mode.md`](06-guided-entry-and-quiet-mode.md)) via PR #2 (`8e9d23c`, deployed live): clean entry screen, 4-step guided wizard, standard stem matrix, reusable part pickers, full-width quiet compare mode, and on-demand Advanced mode.
- 2027-01-01 — simplified blueprint stage and readouts ([`06 §4`](06-guided-entry-and-quiet-mode.md#4-blueprint--readout-simplification-v102-follow-up)): grid always on with grid-snapped `50/100 mm` scale bar, removed `Grid` and `Dimensions` toggles + floating callout boxes/arrows, removed duplicate desktop `DeltaSummaryBar`, and collapsed raw head-tube coordinates below the single Delta table.
- 2027-01-01 — added Orbea Terra (2020) bar & stem swap demo ([`docs/demos/orbea-terra-2020.md`](demos/orbea-terra-2020.md)) plus 4 verified catalog presets (`PRO Discover Aero Carbon 40`, `Orbea OC1 All Road 42`, `Orbea OC Stem RP10 90` / `100`) and a second ready-made example on `EntryScreen`.
- 2027-01-01 — implemented Second Bike Comparison (`Setup C`, BB-aligned cockpits) per [`docs/initiatives/2027-01-01-second-bike-comparison/plan.md`](initiatives/2027-01-01-second-bike-comparison/plan.md): extended `docs/04` with BB-aligned formulas & hand-verified `TC7`, added 3 verified bike frame presets (`src/data/bikePresets.ts`: Propain Terrel CF M, 2020 Fuji Jari Carbon 1.1 56, 2023 Accent Cyclone Disc L), unified `computeComparisonKinematics` + `steererSegments` on `SetupKinematics`, added `#v=2` URL codec (`f1`/`f2`/`n1`/`n2`) & JSON bundle v2, updated viewport for cockpit-only BB-aligned overlays (`HT 1`/`HT 2`, `Aligned at BB`), added `SecondBikeModal` & `FrameEditorModal`, expanded `DeltaTable` to `A vs B vs C`, and verified all gates (`typecheck`, `check:purity`, 210/210 Vitest tests, `build`) plus `agent-browser` QA at `360×800`, `390×844`, and `1440×900`.
- Current state: v1.0 shipped & live with guided entry, quiet compare, blueprint/readout cleanup, two ready-made demos (Propain Terrel CF M + Orbea Terra 2020), and optional BB-aligned 2nd bike comparison (`Setup C`); remaining v1.1+ and full-bike v2.0 items (`V2-009`, `Ground + Rear Axle`, etc.) remain parked in [`02-roadmap.md`](02-roadmap.md).
