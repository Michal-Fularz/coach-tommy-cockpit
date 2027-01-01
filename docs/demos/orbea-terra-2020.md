# Demo Scenario: Orbea Terra (2020) Bar & Stem Swap

> **Created:** 2027-01-01  
> **Type:** Ready-made single-bike cockpit comparison demo (`EntryScreen` → *Orbea Terra (2020) bar & stem swap*)  
> **Scope:** Real-world gravel cockpit upgrade swapping both the handlebar and stem on a ~2020 Orbea Terra.

---

## 1. Story & Fit Takeaway

A gravel rider on a ~2020 **Orbea Terra** swaps from the stock **420 mm alloy handlebar + 90 mm stem** to a narrower **400 mm PRO Discover Aero Carbon** gravel bar paired with a **100 mm −8° Orbea OC Stem RP10**.

At first glance, going `+10 mm` longer on the stem sounds like a noticeably more stretched-out riding position. Plotting the exact geometry reveals what actually happens:

- **Hoods reach is nearly unchanged (`+1.8 mm`):** the `+10 mm` longer stem (`+9.8 mm` horizontal reach at the clamp) is almost completely offset by the PRO Discover Aero Carbon's shorter reach (`72 mm` vs `80 mm`, `−8.0 mm`).
- **Tops move noticeably further forward (`+16.3 mm`):** even though hoods stay almost put, the `+10 mm` longer stem (`+9.8 mm`) combines with the PRO Discover Aero Carbon's **`4°` forward sweep** (`+6.5 mm` at the tops reference, `+10.8 mm` at the shoulders) to shift where your hands rest on the tops.
- **Hoods stack rises slightly (`+1.9 mm`):** a `−8°` stem on a `71.0°` head tube tilts upward at `+11°` relative to horizontal, so extending it by `10 mm` nudges the clamp slightly up.
- **Hoods narrow by `20.0 mm`** (`420 → 400 mm` C-C).
- **Drops change dramatically (`+26.9 mm` higher, `−30.6 mm` narrower):** switching from a `125 mm` drop to a shallow `100 mm` compact drop raises the lower grip by ~27 mm and reduces accumulated flare width (`12°` over `100 mm` vs `125 mm`) from `473.1 mm` to `442.5 mm` C-C.

**Plain-English summary:**  
`"Hoods move 2 mm longer, 2 mm higher, and 20 mm narrower; drops sit 2 mm longer, 27 mm higher, and 31 mm narrower."`

---

## 2. Reference Frame Geometry (~2020 Orbea Terra)

In single-bike mode (`v1.0`), only the **Head Tube Angle (`71.0°`)** enters the head-tube-top kinematics. The full frame stack/reach table for the 2020 Orbea Terra carbon generation (M30-D / M20-D) is recorded here for traceability and future cross-bike (`BB-aligned`) comparison:

| Size | Frame Stack (mm) | Frame Reach (mm) | Head Tube Angle | Notes |
|---|---:|---:|---:|---|
| **XS** | 545 | 370 | 70.5° | Compact size |
| **S** | 560 | 378 | 70.5° | — |
| **M** | 575 | 385 | 71.0° *(70.5° on select OMP charts)* | Common mid-size reference |
| **L** | 600 | 392 | 71.0° | — |
| **XL** | 625 | 400 | 71.0° | — |

- **Demo HTA used:** **`71.0°`** (representative M/L geometry; users can adjust HTA in one tap if their frame size is `70.5°`).
- **Sources:** [Geometry Geeks — 2020 Orbea Terra](https://geometrygeeks.bike/) & [Gravel Cyclist — 2020 Orbea Terra launch specs](https://www.gravelcyclist.com/bicycle-tech/orbea-releases-the-2020-terra-gravel-bike-with-shimano-grx-new-paint-and-more/).

---

## 3. Setup Specifications & Provenance

Shared headset assumptions (nominal, identical in Setup A and Setup B so headset height cancels out in `B − A`):
- **Head Tube Angle:** `71.0°`
- **Dust cap:** `10 mm`
- **Spacers:** `10 mm`
- **Stem clamp stack:** `40 mm` *(nominal; Orbea does not publish rear steerer-clamp stack height for OC RP10)*

### Handlebar Parameters (Side-by-Side)

| Parameter | Setup A — Orbea OC1 All Road 42 | Setup B — PRO Discover Aero Carbon 40 |
|---|---|---|
| **Preset ID** | `orbea-oc1-all-road-42` | `pro-discover-aero-carbon-40` |
| **Model / SKU** | 2020 Orbea Terra stock (420 mm) | `PRHA0584` (400 mm) |
| **Width** | `420 mm` | `400 mm` |
| **Width convention** | `hood-cc` (centre-to-centre at hoods) | `hood-cc` (centre-to-centre at hoods) |
| **Reach** | `80 mm` | `72 mm` |
| **Drop** | `125 mm` | `100 mm` (compact) |
| **Flare** | `12°` | `12°` |
| **Rise** | `0 mm` *(not published — nominal)* | `0 mm` *(aero top downslope not modelled — nominal)* |
| **Top sweep** | `0°` *(not published — nominal)* | `4°` forward *(official PRO spec)* |
| **Clamp / Material** | `31.8 mm` · 6061 alloy | `31.8 mm` · UD T700 carbon + Dyneema |
| **Last verified** | `2027-01-01` | `2027-01-01` |
| **Source** | [Gravel Cyclist — 2020 Orbea Terra specs](https://www.gravelcyclist.com/bicycle-tech/orbea-releases-the-2020-terra-gravel-bike-with-shimano-grx-new-paint-and-more/) | [PRO Bikegear — Discover Aero Carbon](https://www.pro-bikegear.com/products/pro-discover-aero-carbon-handlebar) |

### Stem Parameters (Side-by-Side)

| Parameter | Setup A — Orbea OC Stem RP10 90 | Setup B — Orbea OC Stem RP10 100 |
|---|---|---|
| **Preset ID** | `orbea-oc-stem-rp10-90` | `orbea-oc-stem-rp10-100` |
| **Model / SKU** | `ST-RP10 −8° × 90 mm` | `ST-RP10 −8° × 100 mm` |
| **Length** | `90 mm` | `100 mm` |
| **Angle** | `−8°` | `−8°` |
| **Clamp stack** | `40 mm` *(unpublished — nominal)* | `40 mm` *(unpublished — nominal)* |
| **Clamp / Steerer / Material** | `31.8 mm` · `1-1/8"` · alloy (ICR-ready) | `31.8 mm` · `1-1/8"` · alloy (ICR-ready) |
| **Last verified** | `2027-01-01` | `2027-01-01` |
| **Source** | [Orbea — OC Stem RP10](https://www.orbea.com/en-pl/oc-stem-rp10) | [Orbea — OC Stem RP10](https://www.orbea.com/en-pl/oc-stem-rp10) |

---

## 4. Hand-Verified Kinematics & Deltas (Head-Tube Origin)

Computed from `docs/04-kinematics-and-verification-spec.md` formulas (all values in `mm`, `±0.02 mm` test tolerance):

| Point / Metric | Setup A (Stock) | Setup B (Upgraded) | Delta (`B − A`) |
|---|---|---|---|
| `steerer` | `(−13.0227, 37.8207)` | `(−13.0227, 37.8207)` | — |
| `clamp` | `(75.3237, 54.9936)` | `(85.1400, 56.9016)` | `ΔX +9.8163`, `ΔY +1.9081`, `ΔW 0` |
| `shoulder` | `(75.3237, 54.9936, 210.0000)` | `(95.9786, 56.9016, 200.0000)` | `ΔX +20.6549`, `ΔY +1.9081`, `ΔW −20.0000` |
| `tops` | `(75.3237, 54.9936, 144.0000)` | `(91.6432, 56.9016, 138.0000)` | `ΔX +16.3195`, `ΔY +1.9081`, `ΔW −12.0000` |
| `hoods` | `(155.3237, 54.9936, 210.0000)` | `(157.1400, 56.9016, 200.0000)` | `ΔX +1.8163`, `ΔY +1.9081`, `ΔW −20.0000` |
| `drops` | `(125.3237, −70.0064, 236.5696)` | `(127.1400, −43.0984, 221.2557)` | `ΔX +1.8163`, `ΔY +26.9081`, `ΔW −30.6278` |
| Hood C-C | `420.0000` | `400.0000` | `−20.0000` |
| Drop C-C | `473.1391` | `442.5113` | `−30.6278` |
| Drop O-O | `496.9391` | `466.3113` | `−30.6278` |

---

## 5. Code & Test Mapping

- Catalog presets: `src/data/presets.ts` (`orbea-oc1-all-road-42`, `pro-discover-aero-carbon-40`, `orbea-oc-stem-rp10-90`, `orbea-oc-stem-rp10-100`).
- Scenario factory & example registry: `src/data/defaultScenario.ts` (`createOrbeaTerraScenario`, `READY_MADE_EXAMPLES`).
- Entry UI: `src/components/onboarding/EntryScreen.tsx` + `src/App.tsx`.
- Verification tests: `src/data/presets.test.ts`, `src/data/defaultScenario.test.ts`, `src/App.test.tsx`.
