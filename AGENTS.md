# AGENTS.md — coach-tommy-cockpit

Browser-first bicycle handlebar + stem comparison tool in the **Coach Tommy Random** bike tooling family.

## Coach Tommy Brand & Reference Hub

All shared brand canon lives in the central hub repo [`coach-tommy`](https://github.com/Michal-Fularz/coach-tommy) (locally at `~/p/coach-tommy/` unless moved):

- **Persona & voice:** [`PERSONA.md`](https://github.com/Michal-Fularz/coach-tommy/blob/main/PERSONA.md) (`../coach-tommy/PERSONA.md`) — single source of truth for Coach Tommy Random's appearance, wedding-suit outfit, recurring props, and public tooling voice. Do not duplicate character lore in this repo.
- **UI tokens & asset specs:** [`STYLE.md`](https://github.com/Michal-Fularz/coach-tommy/blob/main/STYLE.md) (`../coach-tommy/STYLE.md`) — CSS variables (`#f6f4f0`, `#14535c`, `#0f3f46`, `#c2571f`), typography, card/button conventions, and image sizes (`hero.jpg` `1200px` wide, `icon.jpg` `256x256`).
- **Brand workflow skill:** `.agents/skills/coach-tommy-brand/SKILL.md` in `coach-tommy` — how to generate matching artwork and copy.
- **Prompt archive:** [`prompts/cockpit-hero-and-icon.md`](https://github.com/Michal-Fularz/coach-tommy/blob/main/prompts/cockpit-hero-and-icon.md) in `coach-tommy` (originals in `gallery/originals/`).

## Scope (v1.0 shipped & verified live)

Live at <https://michal-fularz.github.io/coach-tommy-cockpit/> (deployed from `main` via GitHub Actions Pages workflow).

- Compare **up to 3 cockpit setups**: single-bike `A` vs `B` on one shared head-tube angle by default, plus optional **2nd bike comparison (`Setup C`)** aligned at the **bottom bracket** using each bike's Frame Stack, Frame Reach, and HTA on cockpit-only charts (legacy `#v=1` 3-setup same-bike URLs continue decoding cleanly).
- Pick from **22 source-linked cockpit presets** (14 handlebars, 6 stems, 2 integrated cockpits) and **3 verified bike frame presets** (Propain Terrel CF M, 2020 Fuji Jari Carbon 1.1 56, 2023 Accent Cyclone Disc L — frame geometry only) or enter custom dimensions; save custom bar/stem presets locally.
- Output a **light technical-blueprint stage** with **KPI strip, setup cards, technical delta table** (`B vs A`, expanding to `A vs B vs C` when Setup C is active) and **3 orthographic 2D planes** overlaid together (marker shapes + dash patterns + Coach Tommy tokens; `Labels` toggle, `Fit` / `Zoom to cockpit`):
  - **Side (Reach × Stack):** steerer/head-tube angle, dust cap, spacers, stem length & angle, bar reach & drop.
  - **Front (Rider POV, Width × Height):** tops/hoods/drops width, flare, rise/drop.
  - **Top (Reach × Width):** stem reach, bar reach/sweep, flare footprint.
- Seeded default: Propain Terrel CF M stem swap (70.5° HTA, 90/−6 vs 100/−17, Zipp Service Course 70 XPLR 420) plus Orbea Terra (2020) ready-made example. Full-bike silhouette (`V2-009`) and `Ground + Rear Axle` alignment stay in v2.0; dark Gemini/Lumi theme is rejected.
- No photos or freehand drawings in v1 — pure parametric geometry.

## Repo Layout

- `docs/` — founding docs: start at `docs/README.md`; product vision (`01`), roadmap (`02`), v1.0 implementation plan (`03`), kinematics & verification spec (`04`), visual direction (`05`). Source transcripts live here as raw `.docx`.
- `index.html` — Vite entry / GitHub Pages shell (title, meta/OG tags, favicon).
- `public/assets/hero.jpg` — `1200px` web hero banner (lazy-loaded in About; self-contained copy, never hotlink across repos).
- `public/assets/icon.jpg` — `256x256` square favicon/avatar (header + favicon).
- `src/core/` — pure TS types, kinematics (`kinematics.ts` owns all trig), summary, URL codec, Markdown formatter, validation; no React/DOM.
- `src/data/` — seeded default scenario + ready-made demos, standard stem matrix (`standardStems.ts`), 22 curated cockpit presets (`presets.ts`) and 3 verified bike frame presets (`bikePresets.ts`) with provenance, storage + JSON v1/v2 export/import.
- `src/state/` — pure comparison reducer and derived selectors.
- `src/components/` — onboarding (`EntryScreen`, `SetupWizard`), viewport (blueprint stage, SVG views, helpers), controls (`PartPickers`, `SelectedSetupsBar`, `SetupEditor`), readout and layout components.
- `src/hooks/` — `useUrlSync` (robust share hash) and `useMediaQuery`.
- `scripts/check-purity.mjs` — CI guard: core is React/DOM-free; no trigonometry outside `src/core/kinematics.ts`.
- `.github/workflows/ci.yml` — typecheck, purity check, tests, build on PRs/pushes.
- `.github/workflows/deploy.yml` — builds `dist/` and deploys GitHub Pages on push to `main`.
- `LICENSE` — MIT.

## Working Rules

- Read `docs/README.md` and the relevant founding docs before coding (including `docs/05-visual-direction.md` for UI work). Follow the phase gates in `docs/03-implementation-plan.md`; all geometry math belongs in `src/core/kinematics.ts` and must pass the tests in `docs/04-kinematics-and-verification-spec.md`. Do not copy generated HTML/CSS from the Gemini reference; implement the blueprint system with Coach Tommy tokens per `05`.
- Run `npm run check:purity` alongside typecheck/tests before shipping: `src/core` stays React/DOM-free and no trigonometry lives outside `src/core/kinematics.ts`.
- Never use spaces in filenames or folders (kebab-case only).
- Keep this repo self-contained: copy resized web assets into `public/assets/` rather than hotlinking from `coach-tommy`. No external fonts, scripts or runtime network calls.
- Catalog entries require provenance (`sourceUrl`, `modelYearOrSku`, `lastVerified`, plus `measureMethod` for handlebar/cockpit entries or `sourceNote` for frame-only bike presets); never invent missing specs — use an explicit nominal note or omit the candidate (Accent Cyclone integrated cockpit is omitted because its stem angle is unpublished, while its verified frame geometry is included as a frame-only preset).
- Never mention third-party individuals or clinics in public Tommy copy or prompts.
- Keep it browser-first and zero-bloat — no accounts, backends, or cloud lock-in.
