import { findLeverPresetByOffset } from '../data/leverPresets';
import { computeComparisonKinematics, computeDelta } from './kinematics';
import { formatFixed, formatNumber, formatSigned, formatSweep } from './format';
import { summarizeDelta } from './summary';
import type { CockpitSetup, ComparisonState, DeltaResult, PointDelta, SetupKinematics } from './types';
import type { WidthMode } from './types';

const WIDTH_MODE_LABEL: Record<WidthMode, string> = {
  'hood-cc': 'Hood C-C',
  oo: 'O-O',
  'drop-cc': 'Drops C-C',
};

function formatSignedValue(value: number): string {
  return formatSigned(value, 1);
}

function formatDeltaRow(label: string, point: PointDelta): string {
  return `| ${label} | ${formatSignedValue(point.dx)} | ${formatSignedValue(point.dy)} | ${formatSignedValue(point.dw)} |`;
}

function describeSetup(setup: CockpitSetup, kinematics: SetupKinematics): string[] {
  const stem = setup.stem;
  const bar = setup.bar;
  const barName = bar.name ?? 'Custom bar';
  const lines = [
    `### ${setup.id} — ${setup.label}`,
    `- Stem: ${formatNumber(stem.lengthMm)} mm · ${formatNumber(stem.angleDeg)}° · ${formatNumber(stem.spacersMm)} mm spacers · ${formatNumber(stem.dustCapMm)} mm dust cap · ${formatNumber(stem.clampStackMm)} mm clamp stack`,
    `- Handlebar: ${barName} — ${formatNumber(bar.widthMm)} mm ${WIDTH_MODE_LABEL[bar.widthMode]} · ${formatNumber(bar.reachMm)} mm reach · ${formatNumber(bar.dropMm)} mm drop · ${formatNumber(bar.riseMm)} mm rise · ${formatNumber(bar.flareDeg)}° flare · ${formatSweep(bar.backsweepDeg)}`,
    `- Widths: Hood C-C ${formatFixed(kinematics.widths.hoodCcMm)} mm · Drop C-C ${formatFixed(kinematics.widths.dropsCcMm)} mm · Drop O-O ${formatFixed(kinematics.widths.dropsOoMm)} mm`,
  ];
  const hoodOffsetMm = setup.hoodOffsetMm ?? 0;
  if (hoodOffsetMm > 0) {
    const preset = findLeverPresetByOffset(hoodOffsetMm);
    const label = preset ? preset.name : 'Custom';
    lines.push(`- Lever hood offset (estimate): +${formatNumber(hoodOffsetMm)} mm (${label})`);
  }
  return lines;
}

function deltaTable(deltas: Array<{ label: string; delta: DeltaResult }>): string[] {
  if (deltas.length === 1) {
    const only = deltas[0];
    if (!only) return [];
    const rows = [
      `### ${only.label}`,
      '| Point | ΔX (mm) | ΔY (mm) | ΔW (mm) |',
      '| --- | ---: | ---: | ---: |',
      formatDeltaRow('Clamp', only.delta.clamp),
      formatDeltaRow('Tops', only.delta.tops),
      formatDeltaRow('Hoods', only.delta.hoods),
      formatDeltaRow('Drops', only.delta.drops),
    ];
    return rows;
  }
  const headers = deltas.flatMap(({ label }) => [
    `${label} ΔX`,
    `${label} ΔY`,
    `${label} ΔW`,
  ]);
  const separator = deltas.flatMap(() => ['---:', '---:', '---:']);
  const rows: string[] = [
    '| Point | ' + headers.join(' | ') + ' |',
    '| --- | ' + separator.join(' | ') + ' |',
  ];
  const points: Array<[string, keyof DeltaResult]> = [
    ['Clamp', 'clamp'],
    ['Tops', 'tops'],
    ['Hoods', 'hoods'],
    ['Drops', 'drops'],
  ];
  for (const [label, key] of points) {
    const cells = deltas.flatMap(({ delta }) => {
      const point = delta[key];
      return [
        formatSignedValue(point.dx),
        formatSignedValue(point.dy),
        formatSignedValue(point.dw),
      ];
    });
    rows.push(`| ${label} | ${cells.join(' | ')} |`);
  }
  return rows;
}

export function toMarkdown(state: ComparisonState): string {
  const kinematics = computeComparisonKinematics(state);
  const lines: string[] = [
    '# Coach Tommy Cockpit — Handlebar & stem comparison',
    '',
  ];

  if (state.frames) {
    const bike1Title = state.frames.bike1.name?.trim() || 'Bike 1';
    const bike2Title = state.frames.bike2.name?.trim() || 'Bike 2';
    lines.push('**Alignment:** Bottom bracket (BB-aligned)');
    lines.push(
      `**Bike 1 (${bike1Title}):** Stack ${formatNumber(state.frames.bike1.stackMm)} mm · Reach ${formatNumber(state.frames.bike1.reachMm)} mm · HTA ${formatNumber(state.htaDeg)}°`,
    );
    lines.push(
      `**Bike 2 (${bike2Title}):** Stack ${formatNumber(state.frames.bike2.stackMm)} mm · Reach ${formatNumber(state.frames.bike2.reachMm)} mm · HTA ${formatNumber(state.frames.bike2.htaDeg)}°`,
    );
    lines.push('');
  } else {
    lines.push(`**Head tube angle:** ${formatNumber(state.htaDeg)}°`);
    lines.push('');
  }

  state.setups.forEach((setup, index) => {
    const setupKinematics = kinematics[index];
    if (!setupKinematics) return;
    lines.push(...describeSetup(setup, setupKinematics));
    lines.push('');
  });

  const baseline = kinematics[0];
  const comparisons: Array<{ label: string; delta: DeltaResult; setupIndex: number }> = [];
  if (baseline) {
    for (let index = 1; index < state.setups.length; index += 1) {
      const otherKinematics = kinematics[index];
      const otherSetup = state.setups[index];
      if (!otherKinematics || !otherSetup) continue;
      comparisons.push({
        label: `${otherSetup.id} vs A`,
        delta: computeDelta(baseline, otherKinematics),
        setupIndex: index,
      });
    }
  }

  lines.push('## Summary');
  lines.push('');
  for (const comparison of comparisons) {
    lines.push(`- **${comparison.label}:** ${summarizeDelta(comparison.delta)}`);
  }
  lines.push('');

  lines.push('## Deltas');
  lines.push('');
  if (state.setups.some((setup) => (setup.hoodOffsetMm ?? 0) > 0)) {
    lines.push(
      '*Note: Hoods ΔX includes estimated lever hood reach offsets; actual hand position varies with bar bend and lever clamp height.*',
    );
    lines.push('');
  }
  const deltaRows = deltaTable(
    comparisons.map(({ label, delta }) => ({ label, delta })),
  );
  lines.push(...deltaRows);
  lines.push('');

  lines.push('## Widths');
  lines.push('');
  lines.push('| Setup | Hood C-C | Drop C-C | Drop O-O |');
  lines.push('| --- | ---: | ---: | ---: |');
  state.setups.forEach((setup, index) => {
    const setupKinematics = kinematics[index];
    if (!setupKinematics) return;
    lines.push(
      `| ${setup.id} — ${setup.label} | ${formatFixed(setupKinematics.widths.hoodCcMm)} mm | ${formatFixed(setupKinematics.widths.dropsCcMm)} mm | ${formatFixed(setupKinematics.widths.dropsOoMm)} mm |`,
    );
  });

  return lines.join('\n');
}
