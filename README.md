# Coach Tommy Cockpit

![Coach Tommy Random comparing road and gravel drop handlebars with calipers in his sunlit workshop](public/assets/hero.jpg)

A browser-first tool for comparing bicycle **handlebar + stem** setups — without bolting three stems on and off your steerer in your good wedding jacket.

**Live site:** <https://michal-fularz.github.io/coach-tommy-cockpit/>  
**Brand hub:** [Coach Tommy Random](https://github.com/Michal-Fularz/coach-tommy)

> **Status (2027-01-01):** v1.0 shipped and verified live on GitHub Pages — seeded Propain Terrel CF M stem swap, TC1–TC6 tests, three-view blueprint stage, controls, 18 source-linked presets, custom presets, JSON import/export, Markdown copy, share URL, About dialog, and automated CI/Pages deployment ([PR #1](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/1), [CI run](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022630), [deploy run](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022696)).

## What's in v1.0

- **Guided entry & quiet full-width view** — fresh visits start cleanly with a 4-step guided wizard (standard `50–110 mm` × `±6°/±17°` stems + spacer chips, searchable bars, Setup B swap mode, and Gravel `70.5°` HTA default) or a ready-made example; the result view uses full desktop width with compact selected-part cards and an on-demand **Advanced mode** toggle for full sliders. Shared `#v=1` URLs open directly to the comparison.
- **A/B by default + optional third setup** — one shared head-tube angle, anchored at the head-tube top; seeded with the Propain Terrel CF M 90/−6° vs 100/−17° stem swap and the Zipp Service Course 70 XPLR 420 bar.
- **18 verified, source-linked presets** — 12 handlebars (hood C-C, O-O and drop-end conventions), 4 stems and 2 integrated cockpits, each with source URL, year/SKU, verification date and notes for unmodelled or unpublished fields. Custom bar/stem presets save to `localStorage`.
- **Light technical-blueprint stage** — warm paper + white drafting sheet, mm grid, axes, scale bars, shape/dash-coded setup overlays, collision-nudged labels and delta callouts, marker readouts, display toggles (`Grid` / `Dimensions` / `Labels`), `Fit all`, `Zoom to cockpit`, drag/pinch pan.
- **KPI strip, setup cards & delta table** — signed 0.1 mm hood shifts with direction words (`B vs A`, optional `C vs A`), per-setup summaries, exact 0.1 mm shifts for clamp/tops/hoods/drops, derived widths and a plain-English takeaway.
- **3 orthographic 2D planes** overlaid together:
  - **Side (Reach × Stack)** — head-tube angle, dust cap, spacers, stem length/angle, bar reach & drop.
  - **Top (Reach × Width)** — stem reach, swept tops, shoulders, hoods and flared drop footprint, mirrored left/right.
  - **Front (Rider POV, Width × Height)** — rise, hoods width, drop width/height, mirrored left/right.
- **Sharing & data** — shareable URL hash, Copy A→B / Swap A↔B / Reset, Copy Markdown delta table, JSON export/import with validation, `localStorage` user presets with in-memory fallback.
- **Scope guardrails** — cockpit-only, shared HTA; full-bike silhouette, frame tab, bike library and BB alignment stay in v2.0. Dark Lumi/Gemini theme rejected; light blueprint with Coach Tommy tokens.

## Development

Requires Node 22 LTS or newer.

```bash
npm ci
npm run dev          # http://localhost:5173/coach-tommy-cockpit/
npm run typecheck
npm run check:purity # core stays React/DOM-free; trig lives only in src/core/kinematics.ts
npm test             # Vitest: TC1–TC6, edge cases, reducer, storage, helpers
npm run build
npm run preview      # http://localhost:4173/coach-tommy-cockpit/
```

CI runs typecheck, purity check, tests and build on PRs/pushes; the deploy workflow builds `dist/` and publishes it to GitHub Pages.

## Founding Docs

- [`docs/README.md`](docs/README.md) — reading order, locked decisions and traceability
- [`docs/01-product-vision.md`](docs/01-product-vision.md) — problem, wedge, v1.0 scope, non-goals, success criteria
- [`docs/02-roadmap.md`](docs/02-roadmap.md) — release-by-release checklist (v1.0 → v2.0), icebox, data governance
- [`docs/03-implementation-plan.md`](docs/03-implementation-plan.md) — stack, contracts, phased build plan and gates
- [`docs/04-kinematics-and-verification-spec.md`](docs/04-kinematics-and-verification-spec.md) — coordinate frame, formulas, 3-mode width normalization, render contract, ground-truth tests
- [`docs/05-visual-direction.md`](docs/05-visual-direction.md) — light technical-blueprint design system, tokens, stage interactions, reference analysis and visual acceptance checklist

## For Agents & Contributors

See [`AGENTS.md`](AGENTS.md) for where to find the canonical Coach Tommy persona, CSS tokens, prompt logs, and repository rules. Open-source under the [MIT License](LICENSE).
