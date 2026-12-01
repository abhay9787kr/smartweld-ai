import { StatusBadge } from '../common/StatusBadge';
import type { WPS } from '../../types/registry';

interface StationWpsPanelProps {
  wps: WPS | null;
  loading: boolean;
  error: string | null;
  hasActiveJoint: boolean;
}

export function StationWpsPanel({
  wps,
  loading,
  error,
  hasActiveJoint,
}: StationWpsPanelProps) {
  return (
    <section
      aria-labelledby="wps-info-heading"
      className="rounded-lg border-2 border-graphite-800 bg-graphite p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-graphite-800 pb-4">
        <div>
          <h2
            id="wps-info-heading"
            className="text-lg font-bold uppercase tracking-wide text-white"
          >
            4. Assigned WPS Specification
          </h2>
          <p className="text-sm text-slate-300">
            Procedure target limits for operator reference (not live sensor
            readings)
          </p>
        </div>
        {wps ? (
          <StatusBadge
            tone={wps.is_approved ? 'connected' : 'degraded'}
            label={
              wps.is_approved
                ? 'Engineering Approved'
                : 'Unapproved WPS Draft'
            }
            highContrast
            darkSurface
          />
        ) : null}
      </div>

      {!hasActiveJoint ? (
        <div className="mt-4 rounded-md border border-graphite-700 bg-graphite-950 p-4 text-sm text-slate-300">
          Select a weld joint above to load its assigned Welding Procedure
          Specification (WPS).
        </div>
      ) : loading ? (
        <p className="mt-4 text-sm text-slate-300">
          Fetching assigned WPS specification from Central Office...
        </p>
      ) : error ? (
        <div
          role="alert"
          className="mt-4 rounded-md border border-red-500/60 bg-red-500/15 p-4 text-sm text-red-200"
        >
          {error}
        </div>
      ) : wps ? (
        <div className="mt-5 space-y-5">
          {!wps.is_approved ? (
            <div
              role="alert"
              className="rounded-md border border-amber-400/70 bg-amber-500/15 px-4 py-3 text-xs font-medium text-amber-200"
            >
              Warning: This WPS is marked Unapproved in Central Office. Confirm
              engineering sign-off before executing production welds.
            </div>
          ) : null}

          <dl className="grid grid-cols-1 gap-4 rounded-md border border-graphite-700 bg-graphite-950 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-[11px] font-bold uppercase text-slate-400">
                WPS Code & Revision
              </dt>
              <dd className="mt-1 font-mono text-base font-bold text-teal">
                {wps.wps_code} ({wps.revision})
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold uppercase text-slate-400">
                Welding Process
              </dt>
              <dd className="mt-1 font-mono text-base font-bold text-white">
                {wps.welding_process}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold uppercase text-slate-400">
                Base / Filler Material
              </dt>
              <dd className="mt-1 text-sm text-white">
                {wps.base_material}
                {wps.filler_material ? ` / ${wps.filler_material}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold uppercase text-slate-400">
                Thickness Range
              </dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                {wps.thickness_min_mm} – {wps.thickness_max_mm} mm
              </dd>
            </div>
          </dl>

          <div>
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-300">
              Configured WPS Parameter Targets (Reference Only)
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(wps.parameter_limits).map(([param, spec]) => (
                <div
                  key={param}
                  className="rounded-md border border-graphite-700 bg-graphite-950 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold uppercase text-slate-300">
                      {param}
                    </span>
                    <span className="rounded bg-graphite-800 px-2 py-0.5 font-mono text-xs font-bold text-teal">
                      {spec.unit}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-xl font-bold text-lime tabular-nums">
                    {spec.min} – {spec.max}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Target specification window
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
