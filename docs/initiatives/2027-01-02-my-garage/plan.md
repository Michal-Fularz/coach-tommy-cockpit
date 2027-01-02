# Initiative Plan: My Garage — Saved Comparisons (`V11-004`)

**Date:** 2027-01-02  
**Branch:** `feat/my-garage-saved-comparisons`  
**Roadmap item:** [`V11-004`](../../02-roadmap.md)

## Goal

Let riders save named comparisons locally on their device ("My Garage"), reload/rename/delete them with minimal chrome, access them in one tap from the Entry screen once populated, and carry them seamlessly through JSON export/import — without touching kinematics, share URL schemas (`#v=1` / `#v=2`), or adding visual noise for first-time visitors.

## Data Contract & Backward Compatibility

- **Core type (`src/core/types.ts`):**
  ```ts
  export interface SavedComparison {
    id: string;
    name: string;
    savedAt: string;
    state: ComparisonState;
  }
  ```
- **Validation (`src/core/validation.ts`):**
  - `isValidSavedComparison`: `id` matches `/^comp-[a-z0-9-]+$/`, `name` is trimmed non-empty `1..60` characters matching raw value, `savedAt` passes `isIsoTimestamp`, and `state` passes `isValidComparisonState` (covering both single-bike and BB-aligned 2-bike states).
- **Local storage (`src/data/storage.ts`):**
  - Reuses `SAVED_COMPARISONS_KEY = 'cockpit-comparator:v1:saved-comparisons'`.
  - `createSavedComparisonStore` mirrors `createUserPresetStore` (localStorage probe, in-memory fallback with one-time notice, corrupt JSON recovery, deep cloning via `cloneComparison`).
  - `createSavedComparisonId()` generates `comp-<time>-<rand>` IDs; `mergeSavedComparisons(existing, incoming)` deduplicates by `id` while preserving local-only comparisons.
- **JSON export/import (`ExportBundleV1` & `ExportBundleV2`):**
  - Adds optional `savedComparisons?: SavedComparison[]` to both v1 and v2 export bundles without bumping the schema version.
  - `createExportBundle` omits `savedComparisons` when empty so legacy exports remain byte-for-byte compatible; includes deep-cloned entries when non-empty.
  - `validateImportBundle` / `parseImportText` defaults missing `savedComparisons` to `[]` and rejects malformed non-arrays or invalid entries with a friendly error.
  - Share URLs (`#v=1`, `#v=2`) remain 100% unchanged.

## Quiet UI Integration

- **`src/components/controls/GarageModal.tsx`:**
  - Uses existing `Modal` (`Escape` cancels inline rename without closing the modal).
  - Save current comparison form (pre-filled concise default name, `60`-char limit, inline validation) when in compare mode.
  - Saved comparisons list sorted newest `savedAt` first with compact metadata (`2 bikes · BB-aligned` or HTA + stem swap summary, saved date) and ≥44×44 px **Load**, **Rename** (inline with Save/Cancel + Enter/Escape), and **Delete** buttons.
- **Compare view (`SelectedSetupsBar.tsx` + `AppHeader.tsx` + `App.tsx`):**
  - Quiet `My Garage` button (with count pill when `> 0`) in `SelectedSetupsBar` header and `My Garage` item in `AppHeader` overflow menu.
  - JSON export passes `savedComparisons`; JSON import merges imported comparisons and reports counts in the toast.
- **Entry screen (`EntryScreen.tsx`):**
  - Renders a compact **My Garage** card (one-tap Load + `Manage` button) **only** when `savedComparisons.length > 0`, leaving fresh visits completely uncluttered.

## Verification Plan

1. Unit tests: `src/core/validation.test.ts`, `src/data/storage.test.ts`, `src/components/controls/GarageModal.test.tsx`, and `src/App.test.tsx`.
2. Local gates: `env -u NODE_ENV npm run typecheck`, `check:purity`, `test`, and `build`.
3. `agent-browser` QA against `npm run preview` at `1440×900` and `390×844`: fresh entry unchanged, save → reload persistence on Entry + Garage → load → rename → delete → JSON export/import round-trip, zero console errors, zero external requests, zero horizontal overflow, ≥44 px touch targets.
