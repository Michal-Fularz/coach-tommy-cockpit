import type {
  BarGeometry,
  CockpitSetup,
  ComparisonState,
  HandlebarSpec,
  SetupId,
  StemSpec,
  WidthMode,
} from '../core/types';

export interface SetupVisual {
  id: SetupId;
  color: string;
  textColor: string;
  soft: string;
  marker: 'circle' | 'diamond' | 'triangle';
  dash: 'solid' | 'long-dash' | 'dotted';
  defaultLabel: string;
}

export const SETUP_VISUALS: Record<SetupId, SetupVisual> = {
  A: {
    id: 'A',
    color: '#14535c',
    textColor: '#14535c',
    soft: '#e7eff0',
    marker: 'circle',
    dash: 'solid',
    defaultLabel: 'Current',
  },
  B: {
    id: 'B',
    color: '#c2571f',
    textColor: '#a74717',
    soft: '#fbeee6',
    marker: 'diamond',
    dash: 'long-dash',
    defaultLabel: 'New',
  },
  C: {
    id: 'C',
    color: '#6b4fa3',
    textColor: '#6b4fa3',
    soft: '#f0ecf7',
    marker: 'triangle',
    dash: 'dotted',
    defaultLabel: 'Option C',
  },
};

export const SETUP_IDS: SetupId[] = ['A', 'B', 'C'];

export const WIDTH_MODE_LABELS: Record<WidthMode, string> = {
  'hood-cc': 'Hoods C-C',
  oo: 'O-O',
  'drop-cc': 'Drops C-C',
};

export const WIDTH_MODE_HELP: Record<WidthMode, string> = {
  'hood-cc': 'Width you enter is measured centre-to-centre at the hoods.',
  oo: 'Outside-to-outside at the lever position (Deda/ITM convention). Hood C-C = input − 23.8 mm.',
  'drop-cc': 'Width you enter is measured centre-to-centre at the drop ends. Hoods inferred from drop & flare.',
};

export const ZIPP_XPLR_BAR: BarGeometry = {
  widthMm: 420,
  widthMode: 'hood-cc',
  reachMm: 70,
  dropMm: 115,
  riseMm: 0,
  flareDeg: 5,
  backsweepDeg: 3,
};

export const GENERIC_STEM: StemSpec = {
  lengthMm: 90,
  angleDeg: -6,
  spacersMm: 20,
  dustCapMm: 10,
  clampStackMm: 40,
};

export const GENERIC_BAR: BarGeometry = {
  widthMm: 400,
  widthMode: 'hood-cc',
  reachMm: 75,
  dropMm: 125,
  riseMm: 0,
  flareDeg: 0,
  backsweepDeg: 0,
};

export const SEEDED_HTA_DEG = 70.5;
export const SEEDED_SPACERS_MM = 10;
export const SEEDED_DUST_CAP_MM = 10;
export const SEEDED_CLAMP_STACK_MM = 40;

export const ORBEA_TERRA_HTA_DEG = 71;

export const ORBEA_OC1_ALL_ROAD_BAR: BarGeometry = {
  widthMm: 420,
  widthMode: 'hood-cc',
  reachMm: 80,
  dropMm: 125,
  riseMm: 0,
  flareDeg: 12,
  backsweepDeg: 0,
};

export const PRO_DISCOVER_AERO_CARBON_BAR: BarGeometry = {
  widthMm: 400,
  widthMode: 'hood-cc',
  reachMm: 72,
  dropMm: 100,
  riseMm: 0,
  flareDeg: 12,
  backsweepDeg: -4,
};

export function createZippXplrBar(): HandlebarSpec {
  return { ...ZIPP_XPLR_BAR, name: 'Zipp Service Course 70 XPLR 420' };
}

export function createOrbeaOc1AllRoadBar(): HandlebarSpec {
  return { ...ORBEA_OC1_ALL_ROAD_BAR, name: 'Orbea OC1 All Road 42' };
}

export function createProDiscoverAeroCarbonBar(): HandlebarSpec {
  return { ...PRO_DISCOVER_AERO_CARBON_BAR, name: 'PRO Discover Aero Carbon 40' };
}

export function createGenericSetup(id: SetupId, label?: string): CockpitSetup {
  return {
    id,
    label: label ?? SETUP_VISUALS[id].defaultLabel,
    stem: { ...GENERIC_STEM },
    bar: { ...GENERIC_BAR },
  };
}

export function createDefaultScenario(): ComparisonState {
  const baseStem: StemSpec = {
    lengthMm: 90,
    angleDeg: -6,
    spacersMm: SEEDED_SPACERS_MM,
    dustCapMm: SEEDED_DUST_CAP_MM,
    clampStackMm: SEEDED_CLAMP_STACK_MM,
  };
  return {
    version: 1,
    htaDeg: SEEDED_HTA_DEG,
    setups: [
      {
        id: 'A',
        label: 'Current',
        stem: baseStem,
        bar: createZippXplrBar(),
      },
      {
        id: 'B',
        label: 'New',
        stem: { ...baseStem, lengthMm: 100, angleDeg: -17 },
        bar: createZippXplrBar(),
      },
    ],
  };
}

export function createOrbeaTerraScenario(): ComparisonState {
  const baseStem: StemSpec = {
    lengthMm: 90,
    angleDeg: -8,
    spacersMm: SEEDED_SPACERS_MM,
    dustCapMm: SEEDED_DUST_CAP_MM,
    clampStackMm: SEEDED_CLAMP_STACK_MM,
  };
  return {
    version: 1,
    htaDeg: ORBEA_TERRA_HTA_DEG,
    setups: [
      {
        id: 'A',
        label: 'Current',
        stem: baseStem,
        bar: createOrbeaOc1AllRoadBar(),
      },
      {
        id: 'B',
        label: 'New',
        stem: { ...baseStem, lengthMm: 100, angleDeg: -8 },
        bar: createProDiscoverAeroCarbonBar(),
      },
    ],
  };
}

export type ReadyMadeExampleId = 'terrel-stem-swap' | 'orbea-terra-cockpit-swap';

export interface ReadyMadeExample {
  id: ReadyMadeExampleId;
  title: string;
  subtitle: string;
  createState: () => ComparisonState;
}

export const READY_MADE_EXAMPLES: ReadyMadeExample[] = [
  {
    id: 'terrel-stem-swap',
    title: 'Propain Terrel CF M stem swap',
    subtitle: '90 mm −6° vs 100 mm −17° on Zipp Service Course 70 XPLR 420 (70.5° HTA).',
    createState: createDefaultScenario,
  },
  {
    id: 'orbea-terra-cockpit-swap',
    title: 'Orbea Terra (2020) bar & stem swap',
    subtitle:
      'Orbea OC1 All Road 420 + 90 mm −8° vs PRO Discover Aero Carbon 400 + 100 mm −8° (71° HTA).',
    createState: createOrbeaTerraScenario,
  },
];
