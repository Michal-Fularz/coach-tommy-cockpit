import type { BikeFramePreset } from '../core/types';

export const BIKE_PRESETS_VERIFIED_DATE = '2027-01-01';

export const BIKE_FRAME_PRESETS: BikeFramePreset[] = [
  {
    id: 'propain-terrel-cf-m',
    name: 'Propain Terrel CF (Size M)',
    stackMm: 583,
    reachMm: 405,
    htaDeg: 70.5,
    sourceUrl: 'https://geometrygeeks.bike/bike/propain-terrel-cf-2024/',
    modelYearOrSku: '2024 · Size M',
    lastVerified: BIKE_PRESETS_VERIFIED_DATE,
    sourceNote:
      'Carbon gravel frameset geometry (Size M): 583 mm stack, 405 mm reach, 70.5° head tube angle.',
  },
  {
    id: 'fuji-jari-carbon-1-1-2020-56',
    name: '2020 Fuji Jari Carbon 1.1 (Size 56)',
    stackMm: 592,
    reachMm: 379,
    htaDeg: 72,
    sourceUrl: 'https://geometrygeeks.bike/bike/fuji-jari-carbon-1-1-2020/',
    modelYearOrSku: '2020 · Size 56 (L)',
    lastVerified: BIKE_PRESETS_VERIFIED_DATE,
    sourceNote:
      'Carbon gravel frameset geometry (Size 56): 592 mm stack, 379 mm reach, 72.0° head tube angle.',
  },
  {
    id: 'accent-cyclone-disc-2023-l',
    name: '2023 Accent Cyclone Disc (Size L)',
    stackMm: 572,
    reachMm: 393,
    htaDeg: 73.5,
    sourceUrl: 'https://accent-bikes.com/en/products/parts/frames/road-frames/cyclone-disc-carbon-0',
    modelYearOrSku: '2023 · Size L',
    lastVerified: BIKE_PRESETS_VERIFIED_DATE,
    sourceNote:
      'Frame geometry only (Size L: 572 mm stack, 393 mm reach, 73.5° HTA). Accent integrated handlebar/stem remains omitted from the cockpit catalog because its effective stem angle is unpublished.',
  },
];
