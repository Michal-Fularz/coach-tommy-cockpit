import { formatFixed, formatNumber } from '../../core/format';
import type { CockpitSetup, Point3D, SetupKinematics } from '../../core/types';
import { SETUP_VISUALS, WIDTH_MODE_LABELS } from '../../data/defaultScenario';
import { markerPath } from '../viewport/svgHelpers';

function SummaryCard({
  setup,
  kinematics,
}: {
  setup: CockpitSetup;
  kinematics: SetupKinematics;
}) {
  const visual = SETUP_VISUALS[setup.id];
  const { stem, bar } = setup;
  const points: Array<{ label: string; point: Point3D }> = [
    { label: 'Clamp', point: kinematics.clamp },
    { label: 'Hoods', point: kinematics.hoods },
    { label: 'Drops', point: kinematics.drops },
  ];

  return (
    <article
      className="rounded-xl border border-border bg-card p-3"
      style={{ borderLeft: `4px solid ${visual.color}` }}
    >
      <div className="flex items-start gap-2">
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 shrink-0">
          <path
            d={markerPath(visual.marker, 10, 10, 6.5)}
            fill={visual.color}
            stroke="#ffffff"
            strokeWidth={1.5}
          />
        </svg>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-sm font-semibold text-ink">
              <span style={{ color: visual.textColor }}>{setup.id}</span> · {setup.label}
            </h3>
            {setup.id === 'A' && (
              <span className="rounded-full bg-[var(--setup-a-soft)] px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-teal-dark">
                Baseline
              </span>
            )}
            {setup.integratedPresetId && (
              <span className="rounded-full border border-teal px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-teal-dark">
                Integ
              </span>
            )}
          </div>
          <p className="truncate text-[11px] text-muted">{bar.name ?? 'Custom bar'}</p>
        </div>
      </div>

      <div className="mt-2 space-y-1 text-xs leading-snug text-muted">
        <p>
          Stem:{' '}
          <span className="tabular text-ink">
            {formatNumber(stem.lengthMm)} mm · {formatNumber(stem.angleDeg)}° ·{' '}
            {formatNumber(stem.spacersMm)} mm spacers · {formatNumber(stem.clampStackMm)} mm clamp
          </span>
        </p>
        <p>
          Bar:{' '}
          <span className="tabular text-ink">
            {formatNumber(bar.widthMm)} mm {WIDTH_MODE_LABELS[bar.widthMode]} ·{' '}
            {formatNumber(bar.reachMm)}/{formatNumber(bar.dropMm)} reach/drop ·{' '}
            {formatNumber(bar.flareDeg)}° flare
          </span>
        </p>
        <p>
          Widths:{' '}
          <span className="tabular text-ink">
            Hood C-C {formatFixed(kinematics.widths.hoodCcMm)} · Drop C-C{' '}
            {formatFixed(kinematics.widths.dropsCcMm)} · Drop O-O{' '}
            {formatFixed(kinematics.widths.dropsOoMm)} mm
          </span>
        </p>
      </div>

      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-[11px] tabular">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-0.5 pr-2 font-semibold">Point</th>
              <th className="py-0.5 pr-2 text-right font-semibold">X</th>
              <th className="py-0.5 pr-2 text-right font-semibold">Y</th>
              <th className="py-0.5 text-right font-semibold">W</th>
            </tr>
          </thead>
          <tbody>
            {points.map(({ label, point }) => (
              <tr key={label} className="border-t border-border/70">
                <th scope="row" className="py-0.5 pr-2 text-left font-medium text-muted">
                  {label}
                </th>
                <td className="py-0.5 pr-2 text-right text-ink">{formatFixed(point.x)}</td>
                <td className="py-0.5 pr-2 text-right text-ink">{formatFixed(point.y)}</td>
                <td className="py-0.5 text-right text-ink">{formatFixed(2 * point.z)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

export function SetupCards({
  setups,
  kinematics,
}: {
  setups: CockpitSetup[];
  kinematics: SetupKinematics[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {setups.map((setup, index) => {
        const setupKinematics = kinematics[index];
        if (!setupKinematics) return null;
        return (
          <SummaryCard key={setup.id} setup={setup} kinematics={setupKinematics} />
        );
      })}
    </div>
  );
}
