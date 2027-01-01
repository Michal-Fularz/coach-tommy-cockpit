export const STANDARD_STEM_LENGTHS = [50, 60, 70, 80, 90, 100, 110] as const;

export const STANDARD_STEM_ANGLES = [-17, -6, 6, 17] as const;

export const STANDARD_SPACER_CHIPS = [0, 5, 10, 15, 20, 30, 40] as const;

export const STANDARD_STEM_CLAMP_STACK_MM = 40;

export interface HtaPreset {
  value: number;
  label: string;
  category: string;
  description: string;
  isDefault?: boolean;
}

export const HTA_PRESETS: readonly HtaPreset[] = [
  {
    value: 70.5,
    label: '70.5°',
    category: 'Gravel (default)',
    description:
      'Typical modern gravel head tube angle. Spacers move the bar further back as well as up, and a −17° stem tilts slightly upward.',
    isDefault: true,
  },
  {
    value: 72,
    label: '72°',
    category: 'All-Road / Endurance',
    description:
      'Balanced endurance road and fast all-road geometry between gravel and race road.',
  },
  {
    value: 73,
    label: '73°',
    category: 'Road',
    description:
      'Classic race road head tube angle. A −17° stem sits exactly horizontal relative to the ground.',
  },
] as const;

export function isStandardStem(lengthMm: number, angleDeg: number): boolean {
  return (
    (STANDARD_STEM_LENGTHS as readonly number[]).includes(lengthMm) &&
    (STANDARD_STEM_ANGLES as readonly number[]).includes(angleDeg)
  );
}
