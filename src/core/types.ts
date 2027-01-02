export type WidthMode = 'hood-cc' | 'oo' | 'drop-cc';
export type SetupId = 'A' | 'B' | 'C';

export interface StemSpec {
  lengthMm: number;
  angleDeg: number;
  spacersMm: number;
  dustCapMm: number;
  clampStackMm: number;
}

export interface HandlebarSpec {
  name?: string;
  widthMm: number;
  widthMode: WidthMode;
  reachMm: number;
  dropMm: number;
  riseMm: number;
  flareDeg: number;
  /** Top sweep in degrees (+ backsweep toward rider, − forward sweep away from rider). */
  backsweepDeg: number;
}

export interface CockpitSetup {
  id: SetupId;
  label: string;
  stem: StemSpec;
  bar: HandlebarSpec;
  integratedPresetId?: string;
  /** Optional estimated lever / hood reach offset in mm (0 or omitted = bare tube). */
  hoodOffsetMm?: number;
}

export interface LeverPreset {
  id: string;
  name: string;
  shortLabel: string;
  offsetMm: number;
  sourceUrl?: string;
  lastVerified: string;
  sourceNote: string;
}

export interface PrimaryBikeFrame {
  name?: string;
  stackMm: number;
  reachMm: number;
}

export interface SecondaryBikeFrame extends PrimaryBikeFrame {
  htaDeg: number;
}

export interface BikeFrames {
  bike1: PrimaryBikeFrame;
  bike2: SecondaryBikeFrame;
}

export interface BikeFramePreset {
  id: string;
  name: string;
  stackMm: number;
  reachMm: number;
  htaDeg: number;
  sourceUrl: string;
  modelYearOrSku: string;
  lastVerified: string;
  sourceNote?: string;
}

export interface OriginOffset {
  x: number;
  y: number;
}

export interface ComparisonState {
  version: 1;
  htaDeg: number;
  setups: CockpitSetup[];
  frames?: BikeFrames;
}

export interface Widths {
  hoodCcMm: number;
  hoodOoMm: number;
  dropsCcMm: number;
  dropsOoMm: number;
}

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface SetupKinematics {
  widths: Widths;
  htaRad: number;
  stemElevRad: number;
  stackAlongSteererMm: number;
  steerer: Point3D;
  clamp: Point3D;
  clampZoneEnd: Point3D;
  shoulder: Point3D;
  tops: Point3D;
  hoods: Point3D;
  drops: Point3D;
  dropTail: Point3D;
  steererSegments: SteererSegments;
}

export interface SteererSegments {
  origin: Point3D;
  dustEnd: Point3D;
  spacersEnd: Point3D;
  clampEnd: Point3D;
}

export interface PointDelta {
  dx: number;
  dy: number;
  dw: number;
}

export interface DeltaResult {
  clamp: PointDelta;
  tops: PointDelta;
  hoods: PointDelta;
  drops: PointDelta;
}

export interface NumericRange {
  min: number;
  max: number;
  step: number;
}

export const RANGES = {
  htaDeg: { min: 65, max: 76, step: 0.5 },
  hoodOffsetMm: { min: 0, max: 20, step: 1 },
  frame: {
    stackMm: { min: 450, max: 700, step: 1 },
    reachMm: { min: 300, max: 520, step: 1 },
  },
  stem: {
    lengthMm: { min: 40, max: 150, step: 5 },
    angleDeg: { min: -25, max: 35, step: 1 },
    spacersMm: { min: 0, max: 60, step: 2.5 },
    dustCapMm: { min: 0, max: 30, step: 1 },
    clampStackMm: { min: 20, max: 55, step: 1 },
  },
  bar: {
    widthMm: { min: 320, max: 520, step: 1 },
    reachMm: { min: 50, max: 115, step: 1 },
    dropMm: { min: 85, max: 160, step: 1 },
    riseMm: { min: -10, max: 60, step: 1 },
    flareDeg: { min: 0, max: 30, step: 0.5 },
    backsweepDeg: { min: -10, max: 15, step: 0.5 },
  },
} as const satisfies {
  htaDeg: NumericRange;
  hoodOffsetMm: NumericRange;
  frame: Record<'stackMm' | 'reachMm', NumericRange>;
  stem: Record<keyof StemSpec, NumericRange>;
  bar: Record<Exclude<keyof HandlebarSpec, 'name' | 'widthMode'>, NumericRange>;
};

export type StemField = keyof StemSpec;
export type BarNumericField = Exclude<keyof HandlebarSpec, 'name' | 'widthMode'>;

export type PresetKind = 'handlebar' | 'stem' | 'cockpit';
export type BarGeometry = Omit<HandlebarSpec, 'name'>;
export type StemFitGeometry = Pick<StemSpec, 'lengthMm' | 'angleDeg' | 'clampStackMm'>;

/** Reserved for v1.2; optional now, must be ignored by v1.0 UI. */
export interface CompatibilityMeta {
  material?: 'alloy' | 'carbon' | 'other';
  clampZoneMm?: number;
  faceplateWidthMm?: number;
  faceplateType?: 'equal-gap-4bolt' | 'zero-gap-top-first' | 'snap-on-220' | 'unknown';
  routing?: 'external-groove' | 'round-external-ok' | 'internal-only' | 'internal-and-external' | 'unknown';
  steererDiameter?: '1-1/8"' | '1-1/4"';
  barBoreMm?: 31.7 | 31.8;
}

export interface CatalogMeta extends CompatibilityMeta {
  id: string;
  name: string;
  sourceUrl: string;
  modelYearOrSku: string;
  lastVerified: string;
  measureMethod?: WidthMode;
  sourceNote?: string;
}

export type CatalogPreset =
  | { kind: 'handlebar'; meta: CatalogMeta; spec: BarGeometry }
  | { kind: 'stem'; meta: CatalogMeta; spec: StemFitGeometry }
  | { kind: 'cockpit'; meta: CatalogMeta; stem: StemFitGeometry; bar: BarGeometry };

export type UserPreset =
  | { id: string; kind: 'handlebar'; name: string; savedAt: string; spec: BarGeometry }
  | { id: string; kind: 'stem'; name: string; savedAt: string; spec: StemFitGeometry };

export interface SavedComparison {
  id: string;
  name: string;
  savedAt: string;
  state: ComparisonState;
}

export interface ExportBundleV1 {
  schema: 'coach-tommy-cockpit/export';
  version: 1;
  exportedAt: string;
  comparison: ComparisonState;
  userPresets: UserPreset[];
  savedComparisons?: SavedComparison[];
}

export interface ExportBundleV2 {
  schema: 'coach-tommy-cockpit/export';
  version: 2;
  exportedAt: string;
  comparison: ComparisonState;
  userPresets: UserPreset[];
  savedComparisons?: SavedComparison[];
}

export type ExportBundle = ExportBundleV1 | ExportBundleV2;
