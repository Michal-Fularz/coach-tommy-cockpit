import { formatFixed, formatSigned } from '../../core/format';
import { directionLabel } from '../../core/summary';
import type { CockpitSetup, PointDelta, SetupKinematics } from '../../core/types';
import { SETUP_VISUALS } from '../../data/defaultScenario';
import type { DerivedComparison } from '../../state/comparison';
import { markerPath } from '../viewport/svgHelpers';

const ROWS: Array<{
  label: string;
  key: 'clamp' | 'tops' | 'hoods' | 'drops';
}> = [
  { label: 'Clamp', key: 'clamp' },
  { label: 'Tops', key: 'tops' },
  { label: 'Hoods', key: 'hoods' },
  { label: 'Drops', key: 'drops' },
];

export function DeltaTable({
  setups,
  kinematics,
  comparisons,
  isBbAligned = false,
}: {
  setups: CockpitSetup[];
  kinematics: SetupKinematics[];
  comparisons: DerivedComparison[];
  isBbAligned?: boolean;
}) {
  if (comparisons.length === 0) return null;
  const isThreeWay = comparisons.length > 1;
  const hasHoodOffset = setups.some((setup) => (setup.hoodOffsetMm ?? 0) > 0);
  const subtitle = isThreeWay
    ? isBbAligned
      ? 'A vs B vs C · 0.1 mm · setup − A (BB-aligned)'
      : 'A vs B vs C · 0.1 mm · setup − A'
    : '0.1 mm · setup − A';

  return (
    <section
      aria-label="Delta table"
      className="overflow-hidden rounded-xl border border-border bg-card"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="eyebrow text-muted">Delta table</h3>
          {hasHoodOffset && (
            <span className="rounded-full border border-border-strong bg-bg px-2 py-px text-[10px] font-semibold uppercase tracking-wide text-teal-dark">
              Hoods estimate
            </span>
          )}
        </div>
        <span className="text-[11px] text-muted">{subtitle}</span>
      </div>
      {hasHoodOffset && (
        <p className="border-b border-border bg-bg/60 px-3 py-1.5 text-[11px] leading-snug text-muted">
          Hoods ΔX includes lever hood reach estimate (actual hand position varies with bar bend
          and lever clamp height).
        </p>
      )}

      <div className="overflow-x-auto">
        <table
          className={`w-full border-collapse text-xs tabular ${
            isThreeWay ? 'min-w-[680px]' : 'min-w-[520px]'
          }`}
        >
          <thead>
            <tr>
              <th
                rowSpan={2}
                scope="col"
                className="sticky left-0 z-[1] border-b border-r border-border bg-card px-3 py-2 text-left text-[11px] font-semibold text-muted"
              >
                Point
              </th>
              {comparisons.map((comparison) => {
                const visual = SETUP_VISUALS[comparison.setupId];
                return (
                  <th
                    key={comparison.label}
                    colSpan={3}
                    scope="colgroup"
                    className="border-b border-l border-border px-2 py-2 text-center text-[11px] font-semibold text-ink"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true">
                        <path
                          d={markerPath(visual.marker, 6.5, 6.5, 4)}
                          fill={visual.color}
                          stroke="#ffffff"
                          strokeWidth={1.3}
                        />
                      </svg>
                      {comparison.label}
                    </span>
                  </th>
                );
              })}
            </tr>
            <tr>
              {comparisons.map((comparison) => (
                <ComparisonSubHeader key={comparison.label} />
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.key} className="border-t border-border">
                <th
                  scope="row"
                  className="sticky left-0 z-[1] border-r border-border bg-card px-3 py-1.5 text-left font-semibold text-ink"
                >
                  {row.label}
                </th>
                {comparisons.map((comparison) => {
                  const point = comparison.delta[row.key];
                  return (
                    <ComparisonCells
                      key={`${comparison.label}-${row.key}`}
                      point={point}
                    />
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t border-border px-3 py-2">
        <div className="eyebrow pb-1 text-muted">Derived widths per setup</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[380px] text-xs tabular">
            <thead>
              <tr className="text-muted">
                <th scope="col" className="py-1 pr-2 text-left font-semibold">
                  Setup
                </th>
                <th scope="col" className="px-2 py-1 text-right font-semibold">
                  Hood C-C
                </th>
                <th scope="col" className="px-2 py-1 text-right font-semibold">
                  Drop C-C
                </th>
                <th scope="col" className="py-1 text-right font-semibold">
                  Drop O-O
                </th>
              </tr>
            </thead>
            <tbody>
              {setups.map((setup, index) => {
                const setupKinematics = kinematics[index];
                if (!setupKinematics) return null;
                const visual = SETUP_VISUALS[setup.id];
                return (
                  <tr key={setup.id} className="border-t border-border">
                    <th scope="row" className="py-1 pr-2 text-left font-semibold text-ink">
                      <span style={{ color: visual.textColor }}>{setup.id}</span>{' '}
                      <span className="font-normal text-muted">{setup.label}</span>
                    </th>
                    <td className="px-2 py-1 text-right text-ink">
                      {formatFixed(setupKinematics.widths.hoodCcMm)} mm
                    </td>
                    <td className="px-2 py-1 text-right text-ink">
                      {formatFixed(setupKinematics.widths.dropsCcMm)} mm
                    </td>
                    <td className="py-1 text-right text-ink">
                      {formatFixed(setupKinematics.widths.dropsOoMm)} mm
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function ComparisonSubHeader() {
  return (
    <>
      <th scope="col" className="border-l border-border px-2 py-1 text-right text-[10px] font-semibold text-muted">
        ΔX
      </th>
      <th scope="col" className="px-2 py-1 text-right text-[10px] font-semibold text-muted">
        ΔY
      </th>
      <th scope="col" className="px-2 py-1 text-right text-[10px] font-semibold text-muted">
        ΔW
      </th>
    </>
  );
}

function ComparisonCells({ point }: { point: PointDelta }) {
  return (
    <>
      <td className="border-l border-border px-2 py-1.5 text-right align-top">
        <div className="font-semibold tabular text-ink">{formatSigned(point.dx, 1)}</div>
        <div className="text-[10px] leading-tight text-muted">
          {directionLabel('x', point.dx)}
        </div>
      </td>
      <td className="px-2 py-1.5 text-right align-top">
        <div className="font-semibold tabular text-ink">{formatSigned(point.dy, 1)}</div>
        <div className="text-[10px] leading-tight text-muted">
          {directionLabel('y', point.dy)}
        </div>
      </td>
      <td className="px-2 py-1.5 text-right align-top">
        <div className="font-semibold tabular text-ink">{formatSigned(point.dw, 1)}</div>
        <div className="text-[10px] leading-tight text-muted">
          {directionLabel('w', point.dw)}
        </div>
      </td>
    </>
  );
}
