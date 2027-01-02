# 04 — Kinematics & Verification Specification

> **Rule for the implementing agent:** all geometry math MUST live in `src/core/kinematics.ts`. React/SVG components are pure renderers of computed millimetre coordinates. Do not alter sign conventions, constants or projection mappings without updating this document and its ground-truth tests first.

## 1. Coordinate system & units

- Units: **millimetres** for lengths, **degrees** for inputs/angles (converted to radians inside `kinematics.ts`).
- **Origin `O = (0, 0, 0)`:** intersection of the steerer tube centreline and the top plane of the head tube.
- **+X (Reach):** horizontal forward toward the front wheel.
- **+Y (Stack):** vertical upward.
- **+Z (Width / Lateral):** rider's right. `Z = 0` is the bike centreline; left-side points mirror at `−Z`.
- Right-handed triad: `X × Y = Z` (forward × up = right).
- v1.0 has **one shared HTA** (`htaDeg`, 65°–76°) for every setup; deltas compare setups in this same head-tube-top frame.
- **Two-bike BB-aligned mode (Second Bike Comparison):** when comparing Bike 1 (`A` and `B`) against Bike 2 (`C`), each bike supplies its frame stack, frame reach, and head tube angle so all three setups are computed in a shared **Bottom Bracket** coordinate frame (`(0, 0, 0)` = BB centre). Each bike's head-tube top sits at `originOffset = (reachMm, stackMm)` relative to the BB:
  - Bike 1 (`A` and `B`): uses `state.htaDeg` and `originOffset = (frames.bike1.reachMm, frames.bike1.stackMm)`.
  - Bike 2 (`C`): uses `frames.bike2.htaDeg` and `originOffset = (frames.bike2.reachMm, frames.bike2.stackMm)`.
  - In single-bike mode (`!state.frames`), `originOffset = (0, 0)` and every setup uses `state.htaDeg`.
  - **Model assumption:** BB alignment compares hand positions relative to the rider's feet and assumes comparable saddle position relative to the bottom bracket on both bikes.

## 2. Symbols, inputs & constants

| Symbol | Meaning | Source |
|---|---|---|
| `θ` | Head tube angle (radians) | `theta = htaDeg * π / 180` |
| `h_dust` | Headset dust cap height (mm) | `stem.dustCapMm` (0–30) |
| `h_spacers` | Spacer stack height (mm) | `stem.spacersMm` (0–60) |
| `h_clamp` | Stem clamp (steerer) stack height (mm) | `stem.clampStackMm` (20–55) |
| `L` | Stem length (mm) | `stem.lengthMm` (40–150) |
| `α` | Stem angle (degrees), negative = down from steerer perpendicular | `stem.angleDeg` (−25…+35) |
| `W_in` | Handlebar width input in the selected convention (mm) | `bar.widthMm` (320–520) |
| `M` | Width input mode | `bar.widthMode` ∈ `hood-cc` / `oo` / `drop-cc` |
| `R` | Bar reach (mm) | `bar.reachMm` (50–115) |
| `D` | Bar drop (mm) | `bar.dropMm` (85–160) |
| `H` | Bar rise (mm) | `bar.riseMm` (−10…+60) |
| `γ` | Bar flare (degrees) | `bar.flareDeg` (0–30) |
| `β` | Bar top sweep (degrees; `+` = backsweep toward rider, `−` = forward sweep away from rider) | `bar.backsweepDeg` (−10…+15) |
| `δ_hood` | Optional lever / hood reach offset estimate (mm; default `0` = bare tube / off) | `setup.hoodOffsetMm` (0–20, step 1) |
| `S_frame` | Frame stack from BB to head-tube top (mm, two-bike mode) | `frame.stackMm` (450–700, step 1) |
| `R_frame` | Frame reach from BB to head-tube top (mm, two-bike mode) | `frame.reachMm` (300–520, step 1) |

Constants:

| Constant | Value | Purpose |
|---|---|---|
| `d_tube` | **23.8 mm** | Standard drop-bar grip-tube outer diameter (O-O ↔ C-C conversion) |
| `δ_dropGrip` | **30 mm** | Longitudinal offset from front hook apex to lower-drop palm centre |
| `f_tops` | **0.6** | Tops hand reference position along swept tops section |
| `z_clamp_max` | **45 mm** | Cap on half-width of the flat clamp zone |
| `z_clamp_frac` | **0.25** | Clamp-zone half-width as fraction of half-width `w` |
| `drop_tail_dx` | **120 mm** | Visual-only drop tail length behind hook apex (`X_tail = X_clamp + R − 120`) |

All trigonometric functions use degrees converted to radians; never store rounded intermediate values (round only for display).

## 3. Width normalization (3-mode normalizer)

Compute the normalized **Hood C-C** width `W_hood` from the user's input `W_in` in mode `M`, given drop `D` and flare `γ`:

```
tanγ = tan(γ * π / 180)

M = 'hood-cc':  W_hood = W_in
M = 'oo':       W_hood = W_in − d_tube                 // = W_in − 23.8
M = 'drop-cc':  W_hood = W_in − 2 * D * tanγ           // input is C-C at the drop ends
```

Derived system widths (always computed and returned in `Widths`):

```
W_hood_cc  = W_hood
W_hood_oo  = W_hood + d_tube
W_drops_cc = W_hood + 2 * D * tanγ
W_drops_oo = W_drops_cc + d_tube
```

- Self-consistency check: in `drop-cc` mode, `W_drops_cc = W_in` exactly; in `oo` mode, `W_hood_oo = W_in` exactly.
- The formula treats flare as accumulating linearly across the full drop `D` (from hood level down to the drop grip reference). This is the documented model for v1.0; the UI helper text for `drop-cc` says “Hoods inferred from drop & flare”.
- Validation: inputs outside `320..520 mm` are rejected/clamped at the input boundary (`§2` range). If derived `W_hood < 250 mm`, the UI shows a non-blocking warning (“Check drop/flare/width — derived hood width looks unrealistic”); the math still computes normally.
- Half-width at hoods: `w = W_hood / 2`.
- Optional sanity: do not let `W_hood` go ≤ 0 for valid ranges (`min = 320 − 2·160·tan30° ≈ 135.25 mm > 0`).

Mapping to URL/storage `widthMode`: `hood-cc`, `oo`, `drop-cc` (URL short codes `cc`, `oo`, `dc`).

## 4. Steerer & stem kinematics

All coordinates below are for one setup; `Z = 0` for the steerer and stem.

```
θ = htaDeg * π / 180
α_rad = angleDeg * π / 180
γ_rad = flareDeg * π / 180
β_rad = backsweepDeg * π / 180

s = h_dust + h_spacers + h_clamp / 2        // distance along steerer to stem centreline
```

**Steerer/stem intersection `P_steerer`** (moving up the steerer from `originOffset = (X_0, Y_0)` moves backward in −X and upward in +Y; in single-bike mode `X_0 = 0, Y_0 = 0`, in two-bike BB-aligned mode `X_0 = R_frame, Y_0 = S_frame`):

```
X_steerer = X_0 − s * cos(θ)
Y_steerer = Y_0 + s * sin(θ)
Z_steerer = 0
```

All downstream points (`clamp`, `clampZoneEnd`, `shoulder`, `tops`, `hoods`, `drops`, `dropTail`) and `steererSegments` (`origin`, `dustEnd`, `spacersEnd`, `clampEnd`) inherit `(X_0, Y_0)` from `P_steerer` / `originOffset`. Because Bike 1's `(X_0, Y_0)` cancels in subtraction, `B − A` deltas are mathematically identical in single-bike and two-bike modes.

`computeComparisonKinematics(state)` is the single shared derivation entry point that maps each setup to its `(htaDeg, originOffset)` and returns `SetupKinematics[]` (each carrying its own `steererSegments`), consumed by `deriveComparison`, `toMarkdown`, and the SVG viewport.

**Stem elevation angle `φ` relative to horizontal +X:**

```
φ = (90° − htaDeg) + angleDeg
```

(A `0°` stem is perpendicular to the steerer; a `−17°` stem on a 73° HTA gives `φ = 0°`, horizontal. A `−7°` stem on a 72° HTA gives `φ = +11°`, upward.)

**Handlebar clamp centre `P_clamp`:**

```
X_clamp = X_steerer + L * cos(φ)
Y_clamp = Y_steerer + L * sin(φ)
Z_clamp = 0
```

## 5. Handlebar contact points

Right side (`Z ≥ 0`), left side mirrors `Z → −Z`. Let:

```
w = W_hood / 2
z_cl = min(z_clamp_max, z_clamp_frac * w)    // = min(45, 0.25 * w)
u = w − z_cl
```

**Shoulder** — end of the swept tops before the forward bend:

```
X_shoulder = X_clamp − u * tan(β)
Y_shoulder = Y_clamp + H
Z_shoulder = w
```

**Tops reference** — at 60% along the swept tops section:

```
X_tops = X_clamp − f_tops * u * tan(β)       // f_tops = 0.6
Y_tops = Y_clamp + H
Z_tops = z_cl + f_tops * u
```

**Hoods** — forward hood/lever bend (bar reach is measured from the stem clamp centreline, independent of top sweep; optional lever hood offset `δ_hood` defaults to `0` for bare tube and is clearly labelled as an estimate):

```
X_hoods = X_clamp + R + δ_hood               // δ_hood = setup.hoodOffsetMm ?? 0 (0..20 mm, default 0)
Y_hoods = Y_clamp + H
Z_hoods = w
```

Note: `δ_hood` shifts `X_hoods` only. `Clamp`, `Tops`, `Shoulder`, `Drops`, `DropTail`, and all `Widths` are unaffected by `δ_hood`.

**Drops** — lower drop grip reference:

```
X_drops = X_clamp + R − δ_dropGrip            // δ_dropGrip = 30 mm
Y_drops = Y_clamp + H − D
Z_drops = w + D * tan(γ)
```

**Derived widths** (must match `§3`):

```
W_hoods = 2 * Z_hoods = W_hood_cc
W_drops = 2 * Z_drops = W_hood_cc + 2 * D * tan(γ) = W_drops_cc
```

**Drop tail** — visual-only SVG anchor (not in the delta table):

```
X_tail = X_clamp + R − 120
Y_tail = Y_clamp + H − D                     // = Y_drops
Z_tail = Z_drops
```

Sanity notes:

- A `+10 mm` change in reach `R` moves both `X_hoods` and `X_drops` by exactly `+10.00 mm` (with all else equal).
- A `+5°` flare increases `Z_drops` by `D * (tan(γ+5°) − tan γ)`; hood width is untouched.
- Signed top sweep (`β ∈ [−10°, +15°]`) only affects `shoulder` and `tops` X (not `hoods`/`drops` X): positive `β` sweeps tops backward (`−X`, toward the rider) and negative `β` sweeps tops forward (`+X`, away from the rider). At the widest bar (`520 mm`, `u = 215 mm`) and shortest reach (`50 mm`), `β = −10°` gives `X_shoulder − X_clamp = +37.91 mm < 50 mm`, guaranteeing `X_shoulder < X_hoods` across the entire valid domain. Rise `H` shifts shoulders, tops, hoods and drops vertically by `H`; drop `D` shifts only drops.

## 6. Deltas (Setup other minus baseline A)

For each contact point `P ∈ {clamp, tops, hoods, drops}`:

```
ΔX = X_other − X_A      (+ = longer / further forward; − = shorter / closer)
ΔY = Y_other − Y_A      (+ = higher / more stack; − = lower)
ΔW = 2 * (Z_other − Z_A) (+ = wider; − = narrower)
```

- `dw` for `clamp` is always `0` (Z = 0).
- For `tops`, `dw = 2 * (Z_tops_other − Z_tops_A)` reflects the tops reference point shift (driven by `w` and clamp-zone fraction).
- Multiple setups (A/B/C): B−A and C−A are both computed against `setups[0]`; never C−B.
- Swapping A ↔ B flips the sign of every delta (within floating tolerance).

## 7. Orthographic projection mapping & render contract

SVG screen `+y` points downward, so negate world Y (and use the mappings below):

| View | Mapping `(svgX, svgY)` | Orientation |
|---|---|---|
| **Side (Reach × Stack)** | `(X, −Y)` | Rider sits at the left (`−X`), front wheel to the right (`+X`); up is up |
| **Top (Reach × Width)** | `(Z, −X)` | Rider at the bottom (`−X`), stem points up (`+X`); left bar `−Z` maps left, right bar `+Z` maps right |
| **Front (Rider POV)** | `(Z, −Y)` | Viewed from behind the stem looking forward (“Front / Rider POV”); left/right matches Top view |

Render contract:

- **One world scale per view across all active setups:** `1 mm = 1 SVG user unit` inside a dynamic `viewBox`; compute the union bounding box of all active setups' projected points (plus label/dimension padding) so Setup A/B/C overlays never drift in scale. Same viewBox padding rules for every setup; preserve equal aspect ratio (`preserveAspectRatio="xMidYMid meet"`).
- **Steerer and stack drawing (Side view):** draw the steerer axis along unit vector `(−cos θ, sin θ)` from `O`; mark dust-cap segment `0 → h_dust`, spacer segment `h_dust → h_dust + h_spacers`, stem clamp segment `h_dust + h_spacers → h_dust + h_spacers + h_clamp`; draw stem body from `P_steerer` to `P_clamp`. (Implementation: these stack endpoints are supplied by `computeSteererSegments()` in `kinematics.ts`; the flat clamp zone end is `clampZoneEnd = (X_clamp, Y_clamp, z_cl)`.)
- **Bar schematic path:** connect projected contact points in order `clamp → shoulder → hoods → drops → dropTail` (mirrored for left side in Top/Front). Smooth curve interpolation between points in the SVG layer is allowed for readability, but markers and coordinates must come from `§4–§5` points (no hand-tuned offsets). Direct labels for Clamp, Tops, Hoods, Drops; marker per point per active setup.
- **Projections per view:**
  - Side: `clamp`, `shoulder`, `hoods`, `drops`, `dropTail` (plus steerer origin/stack segments); hides left/right duplication.
  - Top: centreline stem (`P_steerer → P_clamp`), both mirrored sides of `shoulder`, `hoods`, `drops` (`±Z`, X mapped to −svgY).
  - Front: centreline clamp/stem, both mirrored sides of `shoulder`/`hoods`/`drops` (`±Z`, Y mapped to −svgY); shows rise/drop width/height differences.
- **Grid & dimension callouts:** adaptive mm grid intervals chosen from `{10, 20, 50, 100} mm` based on view span; optional grid/dimension toggle; primary delta callouts show Hoods by default and Drops when their delta differs from Hoods, using the exact `§6` `Δ` definitions as the table (signed 0.1 mm, direction word in tooltips/cards, no green/red good-bad colouring).
- **Blueprint stage & marker encoding:** white drafting sheet, axes, scale bar, legend, shape + dash encoding and toolbar are specified in [05-visual-direction.md](05-visual-direction.md). Setup A = circle + solid, B = diamond + long dash, C = triangle + dotted; never colour-only. Direct point labels and callouts are collision-nudged and toggleable via `Labels` / `Dimensions` without altering geometry.
- **Viewport zoom, pan, Fit & Zoom to cockpit:** implemented only as an SVG `viewBox`/group transform; underlying projected coordinates, 1 mm = 1 user unit geometry, shared scale ratios and delta values never change. `Fit` derives the union bounding box of all active setups plus label/callout padding; `Zoom to cockpit` derives the union bounds of active clamp/shoulder/hoods/drops geometry plus padding. View state is local UI state (not serialized); mobile pinch/drag and toolbar controls are specified in `03 §7` / `05 §7.1`.
- **Marker readout:** pointer hover, touch tap and focus tooltips show setup, point name, view-relevant coordinates and B/C−A delta; the textual delta table/summary remain the accessible equivalent and the way to verify exact values.
- **No trigonometry in components:** SVG components may map/scale/label and draw smooth curves, but must not call `sin`/`cos`/`tan` or re-derive geometry. Any new derived coordinate belongs in `kinematics.ts` with a test.

## 8. Plain-English summary rules

Implemented in `src/core/summary.ts` (pure, deterministic). Table shows 0.1 mm precision; prose rounds to whole millimetres.

1. **Meaningful-change threshold:** a component with `Math.abs(delta) < 0.5 mm` is unchanged. Otherwise its prose value is `Math.round(Math.abs(delta))` and its direction word:
   - `ΔX`: `"mm longer"` if `ΔX > 0`, `"mm shorter"` if `ΔX < 0`
   - `ΔY`: `"mm higher"` if `ΔY > 0`, `"mm lower"` if `ΔY < 0`
   - `ΔW`: `"mm wider"` if `ΔW > 0`, `"mm narrower"` if `ΔW < 0`
2. **Component order & joining:** always `X`, `Y`, `W`. Join one item as-is; two items `A and B`; three items `A, B, and C` (Oxford comma). Each item is `"<n> mm <word>"`, e.g. `"18 mm longer"`.
3. **Hoods sentence:** always first. If hoods have ≥1 meaningful component: `"Hoods move <joined>."`; otherwise `"Hoods unchanged."`
4. **Drops:** compute the rounded signed vector for hoods and drops as `(sgn(ΔX)·round(|ΔX|), sgn(ΔY)·round(|ΔY|), sgn(ΔW)·round(|ΔW|))`, with components having `|Δ| < 0.5` mapped to `0`. Append drops only if their rounded vector differs from hoods (or if hoods are unchanged but drops are not) **and** drops have at least one meaningful component. Format: `"drops sit <joined>."` (lowercase `drops`, semicolon separator, final period). If drops have no meaningful component, they are unchanged and no drops clause is appended.
5. **Combining:** `"Hoods move ...; drops sit ...."` if drops differ; `"Hoods unchanged; drops sit ..."` if only drops change; just the hoods sentence otherwise.
6. **Fallback when hoods and drops are both unchanged:** if the clamp has meaningful components, emit `"Hoods and drops unchanged; stem clamp moves <joined>."`; otherwise `"No meaningful change — hoods and drops match."`
7. **Examples:**
   - Transcript format example: `"Hoods move 18 mm longer, 7 mm lower, and 40 mm narrower; drops sit 17 mm lower and 53 mm narrower."`
   - Seeded default scenario (`04` TC6): `"Hoods move 12 mm longer and 17 mm lower."` (drops have the same rounded vector, so the drops clause is omitted)
8. `summarizeDelta(delta)` returns the sentence only; the UI adds setup labels (`B vs A`, `C vs A`) outside the function. For 3 setups, call it once per comparison.

## 9. Mandatory ground-truth verification tests

Implement these in `src/core/kinematics.test.ts` (plus `defaultScenario.test.ts` / `summary.test.ts` for TC6 and the prose). Assert every numeric value within **±0.02 mm** (and degrees where applicable). These values were hand-verified against the formulas in `§3–§6`.

### TC1 — Horizontal stem sanity (−17° on 73° HTA)

Inputs: `hta=73`, `dustCap=0`, `spacers=0`, `clampStack=40`, `length=100`, `angle=−17`, `width=400 (hood-cc)`, `reach=80`, `drop=125`, `rise=0`, `flare=0`, `backsweep=0`.

| Output | Expected |
|---|---|
| `steerer` | (−5.8474, 19.1261) |
| `clamp` | (94.1526, 19.1261) — exactly horizontal (`φ = 0°`) |
| `shoulder` | (94.1526, 19.1261, 200.0000) |
| `tops` | (94.1526, 19.1261, 138.0000) |
| `hoods` | (174.1526, 19.1261, 200.0000) |
| `drops` | (144.1526, −105.8739, 200.0000) |
| widths | Hood C-C 400.0000, Drop C-C 400.0000, Drop O-O 423.8000 |

### TC2 — Gravel cockpit swap (A → B)

Shared: `hta=70.5`, `dustCap=10`, `clampStack=40`, `rise=0`.

- **A:** `spacers=20`, stem `90 / −6°`, bar `420 hood-cc / reach 70 / drop 115 / flare 16° / backsweep 3°`.
- **B:** `spacers=10`, stem `100 / −6°`, bar `380 hood-cc / reach 75 / drop 125 / flare 12° / backsweep 0°`.

| Output | Setup A | Setup B |
|---|---|---|
| `steerer` | (−16.6903, 47.1321) | (−13.3523, 37.7057) |
| `clamp` | (70.8229, 68.1422) | (83.8847, 61.0502) |
| `shoulder` | (62.1757, 68.1422, 210.0000) | (83.8847, 61.0502, 190.0000) |
| `tops` | (65.6346, 68.1422, 144.0000) | (83.8847, 61.0502, 132.0000) |
| `hoods` | (140.8229, 68.1422, 210.0000) | (158.8847, 61.0502, 190.0000) |
| `drops` | (110.8229, −46.8578, 242.9757) | (128.8847, −63.9498, 216.5696) |
| Hood C-C / Drop C-C | 420.0000 / 485.9514 | 380.0000 / 433.1391 |

Deltas (B − A):

| Point | ΔX | ΔY | ΔW |
|---|---:|---:|---:|
| Clamp | +13.0618 | −7.0920 | 0 |
| Tops | +18.2501 | −7.0920 | −24.0000 |
| Hoods | +18.0618 | −7.0920 | −40.0000 |
| Drops | +18.0618 | −17.0920 | −52.8123 |

Also assert `shoulderX(A) = 62.1757` (i.e. −8.65 mm backsweep shift from clamp X).

### TC3 — O-O width & riser drop bar

Inputs: `hta=73`, `dustCap=0`, `spacers=10`, `clampStack=40`, `length=100`, `angle=−17`, `width=420 (oo)`, `reach=75`, `drop=130`, `rise=15`, `flare=0`, `backsweep=0`.

| Output | Expected |
|---|---|
| normalized hood C-C | 396.2000 (`Z_hoods = 198.1000`) |
| `steerer` | (−8.7712, 28.6891) |
| `clamp` | (91.2288, 28.6891) |
| `shoulder` | (91.2288, 43.6891, 198.1000) |
| `tops` | (91.2288, 43.6891, 136.8600) |
| `hoods` | (166.2288, 43.6891, 198.1000) |
| `drops` | (136.2288, −86.3109, 198.1000) |
| Drop C-C | 396.2000 |

### TC4 — Stem clamp stack sensitivity

Shared: `hta=72`, `dustCap=0`, `spacers=15`, stem `100 / −6°`; bar values identical in both (use `400 hood-cc`, 75/125, rise 0, flare 0°, backsweep 0°). Compare **A:** `clampStack=42` vs **B:** `clampStack=36`.

| Output | Expected |
|---|---|
| A clamp | (86.6901, 55.0292) |
| B clamp | (87.6172, 52.1760) |
| ΔX clamp (B−A) | +0.9271 |
| ΔY clamp (B−A) | −2.8532 |

### TC5 — Drop-end C-C width normalization (new, v1.0 requirement)

Inputs: `hta=72`, `dustCap=0`, `spacers=0`, `clampStack=40`, stem `100 / −6°`, bar `380 (drop-cc)`, `reach=70`, `drop=120`, `flare=4°`, `rise=0`, `backsweep=0`.

| Output | Expected |
|---|---|
| normalized Hood C-C `W_hood` | 363.2176 |
| Drop C-C / Drop O-O | 380.0000 / 403.8000 |
| `steerer` | (−6.1803, 19.0211) |
| `clamp` | (91.6344, 39.8123) |
| `shoulder` | (91.6344, 39.8123, 181.6088) |
| `tops` | (91.6344, 39.8123, 126.9653) |
| `hoods` | (161.6344, 39.8123, 181.6088) |
| `drops` | (131.6344, −80.1877, 190.0000) |

### TC6 — Seeded default scenario integration (Propain Terrel CF M stem swap)

Shared: `hta=70.5`; both setups `spacers=10`, `dustCap=10`, `clampStack=40`, `rise=0`. Both use the same bar: Zipp Service Course 70 XPLR 42 cm (`420 hood-cc`, reach 70, drop 115, rise 0, flare 5°, backsweep 3°). The bar's 11° outsweep is not modelled in v1.0; this single-flare model yields Drop C-C 440.1224 and Drop O-O 463.9224 mm in both setups.

- **A (“Current”):** stem `90 / −6°`.
- **B (“New”):** stem `100 / −17°`.

| Output | Setup A | Setup B |
|---|---|---|
| `steerer` (shared) | (−13.3523, 37.7057) | same |
| `clamp` | (74.1610, 58.7157) | (86.5525, 42.0676) |
| `shoulder` | (65.5137, 58.7157, 210.0000) | (77.9053, 42.0676, 210.0000) |
| `tops` | (68.9726, 58.7157, 144.0000) | (81.3642, 42.0676, 144.0000) |
| `hoods` | (144.1610, 58.7157, 210.0000) | (156.5525, 42.0676, 210.0000) |
| `drops` | (114.1610, −56.2843, 220.0612) | (126.5525, −72.9324, 220.0612) |
| Hood C-C / Drop C-C / Drop O-O | 420.0000 / 440.1224 / 463.9224 | 420.0000 / 440.1224 / 463.9224 |

Deltas (B − A):

| Point | ΔX | ΔY | ΔW |
|---|---:|---:|---:|
| Clamp | +12.3915 | −16.6481 | 0 |
| Tops | +12.3915 | −16.6481 | 0 |
| Hoods | +12.3915 | −16.6481 | 0 |
| Drops | +12.3915 | −16.6481 | 0 |

Expected summary: `"Hoods move 12 mm longer and 17 mm lower."`

### TC7 — Two-bike BB-aligned comparison (Propain Terrel CF M vs 2020 Fuji Jari Carbon 1.1 56)

Bike 1 (`A` & `B`, Propain Terrel CF M): `Stack 583`, `Reach 405`, `HTA 70.5°`, `dustCap=10`, `spacers=10`, `clampStack=40`, Zipp Service Course 70 XPLR 420 (`420 hood-cc`, `70/115/0/5°/3°`).
- **A (“Current”):** stem `90 / −6°`.
- **B (“New”):** stem `100 / −17°`.

Bike 2 (`C`, 2020 Fuji Jari Carbon 1.1 56): `Stack 592`, `Reach 379`, `HTA 72.0°`, `dustCap=10`, `spacers=10`, `clampStack=40`, stem `100 / −6°`, PRO PLT Compact 380 (`380 hood-cc`, `75/128/0/0°/0°`).

| Output (from BB, mm) | Setup A (Bike 1) | Setup B (Bike 1) | Setup C (Bike 2) |
|---|---|---|---|
| `steerer` | (391.6477, 620.7057) | (391.6477, 620.7057) | (366.6393, 630.0423) |
| `clamp` | (479.1610, 641.7157) | (491.5525, 625.0676) | (464.4541, 650.8334) |
| `tops` | (473.9726, 641.7157, 144.0000) | (486.3642, 625.0676, 144.0000) | (464.4541, 650.8334, 132.0000) |
| `hoods` | (549.1610, 641.7157, 210.0000) | (561.5525, 625.0676, 210.0000) | (539.4541, 650.8334, 190.0000) |
| `drops` | (519.1610, 526.7157, 220.0612) | (531.5525, 510.0676, 220.0612) | (509.4541, 522.8334, 190.0000) |

Deltas (`±0.02 mm`):

| Point | `B − A` (ΔX, ΔY, ΔW) | `C − A` (ΔX, ΔY, ΔW) |
|---|---|---|
| Clamp | (+12.3915, −16.6481, 0) | (−14.7069, +9.1177, 0) |
| Tops | (+12.3915, −16.6481, 0) | (−9.5186, +9.1177, −24.0000) |
| Hoods | (+12.3915, −16.6481, 0) | (−9.7069, +9.1177, −40.0000) |
| Drops | (+12.3915, −16.6481, 0) | (−9.7069, −3.8823, −60.1224) |

Note: `B − A` is invariant vs TC6; `C vs A` summary: `"Hoods move 10 mm shorter, 9 mm higher, and 40 mm narrower; drops sit 10 mm shorter, 4 mm lower, and 60 mm narrower."`

### TC8 — Forward-swept handlebar (Orbea Terra 2020 / PRO Discover Aero Carbon 40, −4°)

Shared: `hta=71`, `dustCap=10`, `spacers=10`, `clampStack=40`, `rise=0`.
- **A (Stock):** stem `90 / −8°`, Orbea OC1 All Road 42 (`420 hood-cc`, `80/125/0/12°/0°`).
- **B (Upgraded):** stem `100 / −8°`, PRO Discover Aero Carbon 40 (`400 hood-cc`, `72/100/0/12°/−4°`, `4°` forward sweep).

| Output | Setup A | Setup B |
|---|---|---|
| `steerer` (shared) | (−13.0227, 37.8207) | same |
| `clamp` | (75.3237, 54.9936) | (85.1400, 56.9016) |
| `shoulder` | (75.3237, 54.9936, 210.0000) | (95.9786, 56.9016, 200.0000) |
| `tops` | (75.3237, 54.9936, 144.0000) | (91.6432, 56.9016, 138.0000) |
| `hoods` | (155.3237, 54.9936, 210.0000) | (157.1400, 56.9016, 200.0000) |
| `drops` | (125.3237, −70.0064, 236.5696) | (127.1400, −43.0984, 221.2557) |

Deltas (`B − A`, `±0.02 mm`):

| Point | ΔX | ΔY | ΔW |
|---|---:|---:|---:|
| Clamp | +9.8163 | +1.9081 | 0 |
| Tops | +16.3195 | +1.9081 | −12.0000 |
| Hoods | +1.8163 | +1.9081 | −20.0000 |
| Drops | +1.8163 | +26.9081 | −30.6278 |

Also assert `shoulder.x(B) − clamp.x(B) = +10.8387 mm` and `tops.x(B) − clamp.x(B) = +6.5032 mm` (forward sweep shift), and at extreme `−10°` forward sweep on `520 mm` width / `50 mm` reach assert `clamp.x < tops.x < shoulder.x < hoods.x` (`+22.7462` / `+37.9103` < `50.0000`).

### TC9 — Lever / hood reach offset (Terrel CF M stem swap, Shimano mech vs SRAM AXS)

Uses the TC6 geometry (`hta=70.5`, `dustCap=10`, `spacers=10`, `clampStack=40`, Zipp Service Course 70 XPLR 420 on both setups):
- **A (“Current”):** stem `90 / −6°`, Shimano mechanical lever offset `δ_hood = 8 mm`.
- **B (“New”):** stem `100 / −17°`, SRAM AXS lever offset `δ_hood = 15 mm`.

| Output | Setup A | Setup B |
|---|---|---|
| `clamp` | (74.1610, 58.7157, 0) | (86.5525, 42.0676, 0) |
| `tops` | (68.9726, 58.7157, 144.0000) | (81.3642, 42.0676, 144.0000) |
| `hoods` | (152.1610, 58.7157, 210.0000) | (171.5525, 42.0676, 210.0000) |
| `drops` | (114.1610, −56.2843, 220.0612) | (126.5525, −72.9324, 220.0612) |
| Hood C-C / Drop C-C / Drop O-O | 420.0000 / 440.1224 / 463.9224 | 420.0000 / 440.1224 / 463.9224 |

Deltas (`B − A`, `±0.02 mm`):

| Point | ΔX | ΔY | ΔW |
|---|---:|---:|---:|
| Clamp | +12.3915 | −16.6481 | 0 |
| Tops | +12.3915 | −16.6481 | 0 |
| Hoods | +19.3915 | −16.6481 | 0 |
| Drops | +12.3915 | −16.6481 | 0 |

Expected summary: `"Hoods move 19 mm longer and 17 mm lower; drops sit 12 mm longer and 17 mm lower."`

Also assert a pure lever-only swap on identical TC6 A parts (bare `δ_hood = 0` vs SRAM AXS `δ_hood = 15`): `hoods.x` increases by exact `+15.0000 mm` while `clamp`, `shoulder`, `tops`, `drops`, `dropTail`, and `widths` are invariant (`0.0000` delta), and `summarizeDelta` emits `"Hoods move 15 mm longer."`

### Additional required edge-case tests

- **Width normalization:** `hood-cc` 400 with flare 0 → hood 400 / drops 400; `oo` 400 → hood 376.2 / hood O-O 400; `drop-cc` with flare 0 and drop arbitrary → hood = input; `oo` + flare → both offsets applied (`W_drops_cc = W_hood + 2D tanγ`); boundary input values 320 and 520.
- **Clamp-zone cap:** `z_cl = min(45, 0.25w)` behaves on both sides of `w = 180` (e.g. `W_hood = 360` vs `W_hood = 340`), so `u = w − z_cl` and tops coordinates are correct.
- **Extreme stems:** `angleDeg = −25` and `+35`; HTA boundaries 65° and 76°; verify finite values and expected horizontal/upward behavior (e.g. −17° at 73° exactly horizontal).
- **Rise / drop / top sweep:** rise `+60` and `−10`; drop boundaries 85/160; top sweep `−10°` (forward), `0°`, and `+15°` (back); flare 30°.
- **Clamp stack / dust cap / spacers:** boundaries 20, 55, 0, 30, 0, 60; `s = dust + spacers + clampStack/2`.
- **Deltas:** identical setups → all deltas 0; swap A↔B negates all deltas; C−A computed independently of B.
- **Summary:** zero-delta sentence, clamp-only fallback, hoods-unchanged/drops-differ, width-only, reach-only (no drops clause when rounded vectors identical), three-item Oxford comma, threshold exactly `0.5 mm` (meaningful).
- **URL codec & Markdown:** round-trip default/3-setup/all width modes; malformed/partial/out-of-range hash returns `{ ok: false }` and never throws; Markdown snapshot for TC6.

## 10. Implementation & verification checklist

- [x] `src/core/kinematics.ts` exports `normalizeWidths`, `computeSetup`, `computeDelta`; constants live there (no magic numbers in components).
- [x] `kinematics.test.ts` covers TC1–TC9 and all edge cases above at ±0.02 mm.
- [x] `summary.test.ts` covers §8 rules + TC6 exact sentence.
- [x] `svgHelpers.test.ts` covers fit/cockpit viewBox bounds, marker shape mapping, label/callout collision helpers and scale bar; viewport zoom/pan transforms never alter projected coordinates or deltas.
- [x] Blueprint render contract: A circle/solid, B diamond/long-dash, C triangle/dotted; delta callouts match table values; tooltips show coordinates + delta; no colour-only encoding; visual acceptance per [`05 §11`](05-visual-direction.md#11-visual-acceptance-checklist).
- [x] No React/DOM imports and no `Math.sin/cos/tan` in `src/components/` or `src/state/` (enforced by `npm run check:purity` in CI).
- [x] Any spec change updates this file first, then tests, then code — and notes the reason in the PR/docs.

**Implementation verification (2026-12-28; live verified 2027-01-01):** 166 Vitest tests across 10 files pass, including TC1–TC6 at ±0.02 mm, all edge cases, summary rules, URL codec strict validation/fallback, Markdown snapshot, reducer invariants and 29 `svgHelpers` tests. Additive pure helpers (no formula or sign-convention changes): `SetupKinematics.clampZoneEnd` (end of flat clamp zone, right side) and `computeSteererSegments(setup, htaDeg)` (dust-cap/spacer/clamp endpoints along the steerer) are exported from `kinematics.ts` and covered in `kinematics.test.ts` so SVG renderers never re-derive trigonometry. `check:purity` passes: `src/core` has no React/DOM imports and trigonometry exists only in `src/core/kinematics.ts`. `NumericStepper.test.tsx` (jsdom) adds 5 interaction tests covering Enter/blur commit, Escape revert and boundary stepping. On 2027-01-01, [PR #1](https://github.com/Michal-Fularz/coach-tommy-cockpit/pull/1) merged to `main` (`2fa9143`), [CI run 53138022630](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022630) and [Pages deploy run 53138022696](https://github.com/Michal-Fularz/coach-tommy-cockpit/actions/runs/53138022696) passed, and TC6 values (`+12.4 / −16.6`, `"Hoods move 12 mm longer and 17 mm lower."`) were confirmed on the live URL `https://michal-fularz.github.io/coach-tommy-cockpit/`.
