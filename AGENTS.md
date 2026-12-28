# AGENTS.md — coach-tommy-cockpit

Browser-first bicycle handlebar + stem comparison tool in the **Coach Tommy Random** bike tooling family.

## Coach Tommy Brand & Reference Hub

All shared brand canon lives in the central hub repo [`coach-tommy`](https://github.com/Michal-Fularz/coach-tommy) (locally at `~/p/coach-tommy/` unless moved):

- **Persona & voice:** [`PERSONA.md`](https://github.com/Michal-Fularz/coach-tommy/blob/main/PERSONA.md) (`../coach-tommy/PERSONA.md`) — single source of truth for Coach Tommy Random's appearance, wedding-suit outfit, recurring props, and public tooling voice. Do not duplicate character lore in this repo.
- **UI tokens & asset specs:** [`STYLE.md`](https://github.com/Michal-Fularz/coach-tommy/blob/main/STYLE.md) (`../coach-tommy/STYLE.md`) — CSS variables (`#f6f4f0`, `#14535c`, `#0f3f46`, `#c2571f`), typography, card/button conventions, and image sizes (`hero.jpg` `1200px` wide, `icon.jpg` `256x256`).
- **Brand workflow skill:** `.agents/skills/coach-tommy-brand/SKILL.md` in `coach-tommy` — how to generate matching artwork and copy.
- **Prompt archive:** [`prompts/cockpit-hero-and-icon.md`](https://github.com/Michal-Fularz/coach-tommy/blob/main/prompts/cockpit-hero-and-icon.md) in `coach-tommy` (originals in `gallery/originals/`).

## Planned Scope

- Compare **up to 3 cockpit setups** (e.g., two reference bikes + proposed change).
- Pick from built-in presets or enter custom **stem + handlebar** dimensions and target deltas.
- Output a **technical delta table** plus **3 orthographic 2D planes** overlaid together:
  - **Side (Reach × Stack):** steerer/head-tube angle, spacers, stem length & angle, bar reach & drop.
  - **Front (Width × Height):** tops/hoods/drops width, flare, rise/drop.
  - **Top (Reach × Width):** stem reach, bar reach/sweep, flare footprint.
- No photos or freehand drawings in v1 — pure parametric geometry.

## Repo Layout

- `index.html` — GitHub Pages entry point (currently a coming-soon shell styled with `STYLE.md` tokens).
- `assets/hero.jpg` — `1200px` web hero banner (self-contained copy; never hotlink across repos).
- `assets/icon.jpg` — `256x256` square favicon/avatar.
- `.github/workflows/deploy.yml` — deploys the repo root directly to GitHub Pages on push to `main`.

## Working Rules

- Never use spaces in filenames or folders (kebab-case only).
- Keep this repo self-contained: copy resized web assets into `assets/` rather than hotlinking from `coach-tommy`.
- Never mention third-party individuals or clinics in public Tommy copy or prompts.
- Keep it browser-first and zero-bloat — no accounts, backends, or cloud lock-in.
