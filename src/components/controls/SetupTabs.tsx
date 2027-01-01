import type { CockpitSetup, SetupId } from '../../core/types';
import { SETUP_VISUALS } from '../../data/defaultScenario';
import { markerPath } from '../viewport/svgHelpers';

export function SetupTabs({
  setups,
  activeId,
  onSelect,
}: {
  setups: CockpitSetup[];
  activeId: SetupId;
  onSelect: (id: SetupId) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Cockpit setups"
      className="flex w-full overflow-hidden rounded-xl border border-border-strong bg-card"
    >
      {setups.map((setup) => {
        const visual = SETUP_VISUALS[setup.id];
        const active = setup.id === activeId;
        return (
          <button
            key={setup.id}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={active ? `setup-panel-${setup.id}` : undefined}
            onClick={() => onSelect(setup.id)}
            className={`flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 border-l border-border-strong px-2 text-xs font-semibold transition-colors first:border-l-0 ${
              active ? '' : 'bg-card text-ink hover:bg-bg'
            }`}
            style={
              active
                ? {
                    background: visual.soft,
                    color: visual.textColor,
                    boxShadow: `inset 0 -3px 0 ${visual.color}`,
                  }
                : undefined
            }
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
              <path
                d={markerPath(visual.marker, 7, 7, 4.5)}
                fill={visual.color}
                stroke="#ffffff"
                strokeWidth={1.4}
              />
            </svg>
            <span className="truncate">
              {setup.id} <span className="font-normal">{setup.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
