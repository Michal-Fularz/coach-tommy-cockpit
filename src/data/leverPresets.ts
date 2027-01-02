import { formatNumber } from '../core/format';
import type { LeverPreset } from '../core/types';

export const LEVER_PRESETS_VERIFIED_DATE = '2027-01-02';

export const LEVER_PRESETS: readonly LeverPreset[] = [
  {
    id: 'bare-tube',
    name: 'Bare tube (off)',
    shortLabel: 'Off (bare)',
    offsetMm: 0,
    lastVerified: LEVER_PRESETS_VERIFIED_DATE,
    sourceNote:
      'No lever offset applied — compares bare handlebar clamp-to-hook-apex reach (v1.0 default).',
  },
  {
    id: 'campagnolo-ergopower',
    name: 'Campagnolo (Ergopower / Ekar)',
    shortLabel: 'Campagnolo',
    offsetMm: 5,
    sourceUrl: 'https://www.campagnolo.com/us-en/ekar/',
    lastVerified: LEVER_PRESETS_VERIFIED_DATE,
    sourceNote:
      'Estimate (+5 mm): compact Ergopower / Ekar hood body. Manufacturers do not publish standardized hood reach; actual hand position varies with bar bend and lever clamp height.',
  },
  {
    id: 'shimano-mechanical',
    name: 'Shimano mechanical (105 / Ultegra / Dura-Ace)',
    shortLabel: 'Shimano mech',
    offsetMm: 8,
    sourceUrl: 'https://productinfo.shimano.com/en/product/ST-R7120-R',
    lastVerified: LEVER_PRESETS_VERIFIED_DATE,
    sourceNote:
      'Estimate (+8 mm): Shimano mechanical/hydraulic Dual Control lever hood (e.g. 105 ST-R7120). Manufacturers do not publish standardized hood reach; actual hand position varies with bar bend and lever clamp height.',
  },
  {
    id: 'shimano-di2-grx',
    name: 'Shimano Di2 / GRX',
    shortLabel: 'Shimano Di2/GRX',
    offsetMm: 12,
    sourceUrl: 'https://productinfo.shimano.com/en/product/ST-R8170-R',
    lastVerified: LEVER_PRESETS_VERIFIED_DATE,
    sourceNote:
      'Estimate (+12 mm): extended 12-speed Di2 / GRX hydraulic hood body (e.g. Ultegra ST-R8170 / GRX ST-RX825, ~4 mm longer than earlier Shimano hoods). Actual hand position varies with bar bend and lever clamp height.',
  },
  {
    id: 'sram-axs',
    name: 'SRAM AXS (Red / Force / Rival)',
    shortLabel: 'SRAM AXS',
    offsetMm: 15,
    sourceUrl: 'https://www.sram.com/en/sram/models/ed-red-e1',
    lastVerified: LEVER_PRESETS_VERIFIED_DATE,
    sourceNote:
      'Estimate (+15 mm): extended SRAM AXS hydraulic shift-brake hood body (E1 horizontal master cylinder adds ~7 mm over D1). Actual hand position varies with bar bend and lever clamp height.',
  },
];

export function findLeverPresetByOffset(offsetMm: number): LeverPreset | undefined {
  return LEVER_PRESETS.find((preset) => preset.offsetMm === offsetMm);
}

export function formatHoodOffsetLabel(offsetMm: number): string {
  if (offsetMm <= 0) return 'Off (bare tube)';
  const preset = findLeverPresetByOffset(offsetMm);
  const name = preset ? preset.shortLabel : 'Custom';
  return `+${formatNumber(offsetMm)} mm · ${name} (est.)`;
}
