import { formatFixed } from '../../core/format';
import type { CockpitSetup, Point3D, SetupKinematics } from '../../core/types';
import { SETUP_VISUALS } from '../../data/defaultScenario';
import { markerPath } from '../viewport/svgHelpers';

function CoordinateCard({
  setup,
  kinematics,
}: {
  setup: CockpitSetup;
  kinematics: SetupKinematics;
}) {
  const visual = SETUP_VISUALS[setup.id];
  const points: Array<{ label: string; point: Point3D }> = [
    { label: 'Clamp', point: kinematics.clamp },
    { label: 'Tops', point: kinematics.tops },
    { label: 'Hoods', point: kinematics.hoods },
    { label: 'Drops', point: kinematics.drops },
  ];

  return (
    <article
      className="rounded-xl border border-border bg-card p-3"
      style={{ borderLeft: `4px solid ${visual.color}` }}
    >
      <div className="flex items-center gap-2">
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
          <path
            d={markerPath(visual.marker, 10, 10, 6.5)}
            fill={visual.color}
            stroke="#ffffff"
            strokeWidth={1.5}
          />
        </svg>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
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
      </div>

      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-xs tabular">
          <thead>
            <tr className="text-left text-muted">
              <th scope="col" className="py-1 pr-2 font-semibold">
                Point
              </th>
              <th scope="col" className="py-1 pr-2 text-right font-semibold">
                X (mm)
              </th>
              <th scope="col" className="py-1 pr-2 text-right font-semibold">
                Y (mm)
              </th>
              <th scope="col" className="py-1 text-right font-semibold">
                W (mm)
              </th>
            </tr>
          </thead>
          <tbody>
            {points.map(({ label, point }) => (
              <tr key={label} className="border-t border-border/70">
                <th scope="row" className="py-1 pr-2 text-left font-medium text-muted">
                  {label}
                </th>
                <td className="py-1 pr-2 text-right text-ink">{formatFixed(point.x)}</td>
                <td className="py-1 pr-2 text-right text-ink">{formatFixed(point.y)}</td>
                <td className="py-1 text-right text-ink">{formatFixed(2 * point.z)}</td>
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
          <CoordinateCard key={setup.id} setup={setup} kinematics={setupKinematics} />
        );
      })}
    </div>
  );
}
