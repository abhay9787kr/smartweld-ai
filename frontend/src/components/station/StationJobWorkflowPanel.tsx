import { StatusBadge } from '../common/StatusBadge';
import type {
  Ship,
  WeldJoint,
  Welder,
  WeldingStation,
  WPS,
} from '../../types/registry';

interface StationJobWorkflowPanelProps {
  selectedStation: WeldingStation | null;
  selectedWelder: Welder | null;
  eligibleJoints: WeldJoint[];
  activeJoint: WeldJoint | null;
  shipMap: Map<string, Ship>;
  wpsMap: Map<string, WPS>;
  onSelectJoint: (jointId: string) => void;
  onStartWelding: () => void;
  onCompleteWelding: () => void;
  onClearCompletedJob: () => void;
  isSubmitting: boolean;
  actionError: string | null;
  loading: boolean;
}

export function StationJobWorkflowPanel({
  selectedStation,
  selectedWelder,
  eligibleJoints,
  activeJoint,
  shipMap,
  wpsMap,
  onSelectJoint,
  onStartWelding,
  onCompleteWelding,
  onClearCompletedJob,
  isSubmitting,
  actionError,
  loading,
}: StationJobWorkflowPanelProps) {
  const readyForJobSelection =
    selectedStation !== null &&
    selectedStation.is_enabled &&
    selectedWelder !== null &&
    selectedWelder.is_active;

  const isLockedInProgress = activeJoint?.status === 'IN_PROGRESS';
  const isCompletedWelded = activeJoint?.status === 'WELDED';
  const canStart =
    readyForJobSelection &&
    activeJoint?.status === 'PLANNED' &&
    !isSubmitting;
  const canComplete =
    readyForJobSelection &&
    activeJoint?.status === 'IN_PROGRESS' &&
    !isSubmitting;

  const activeShip = activeJoint ? shipMap.get(activeJoint.ship_id) : undefined;
  const activeWps = activeJoint ? wpsMap.get(activeJoint.wps_id) : undefined;

  return (
    <section
      aria-labelledby="job-workflow-heading"
      className="rounded-lg border-2 border-graphite-800 bg-graphite p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-graphite-800 pb-4">
        <div>
          <h2
            id="job-workflow-heading"
            className="text-lg font-bold uppercase tracking-wide text-white"
          >
            3. Job Selection & Welding Workflow
          </h2>
          <p className="text-sm text-slate-300">
            Select a compatible PLANNED or IN_PROGRESS joint (ACCEPTED and
            REJECTED joints are excluded)
          </p>
        </div>
        {activeJoint ? (
          <StatusBadge
            tone={
              activeJoint.status === 'IN_PROGRESS'
                ? 'info'
                : activeJoint.status === 'WELDED'
                  ? 'neutral'
                  : 'degraded'
            }
            label={`Joint Status: ${activeJoint.status}`}
            highContrast
            darkSurface
            livePulse={activeJoint.status === 'IN_PROGRESS'}
          />
        ) : null}
      </div>

      {actionError ? (
        <div
          role="alert"
          className="mt-4 rounded-md border-2 border-red-500/70 bg-red-500/15 px-4 py-3 text-sm font-medium text-red-200"
        >
          {actionError}
        </div>
      ) : null}

      {!readyForJobSelection ? (
        <div className="mt-4 rounded-md border border-graphite-700 bg-graphite-950 p-4 text-sm text-slate-300">
          Select an enabled Welding Station and an active Welder above to view
          compatible welding joints.
        </div>
      ) : loading && eligibleJoints.length === 0 && !activeJoint ? (
        <p className="mt-4 text-sm text-slate-300">
          Loading compatible welding joints...
        </p>
      ) : (
        <div className="mt-5 space-y-5">
          {!isCompletedWelded ? (
            <div>
              <label
                htmlFor="joint-select"
                className="block text-xs font-bold uppercase tracking-wider text-slate-300"
              >
                Compatible Weld Joint
              </label>
              <select
                id="joint-select"
                value={activeJoint?.id ?? ''}
                disabled={isLockedInProgress || isSubmitting}
                onChange={(e) => onSelectJoint(e.target.value)}
                className="mt-2 min-h-[52px] w-full rounded-md border-2 border-graphite-700 bg-graphite-950 px-3.5 font-mono text-base font-semibold text-white focus:border-lime focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">
                  {eligibleJoints.length === 0
                    ? '-- No Compatible PLANNED / IN_PROGRESS Joints --'
                    : '-- Select Weld Joint --'}
                </option>
                {eligibleJoints.map((joint) => {
                  const ship = shipMap.get(joint.ship_id);
                  return (
                    <option key={joint.id} value={joint.id}>
                      {joint.joint_code} • {ship?.ship_code ?? 'Ship'} •{' '}
                      {joint.location} [{joint.status}]
                    </option>
                  );
                })}
              </select>
              {isLockedInProgress ? (
                <p className="mt-1.5 text-xs text-teal">
                  Job is IN_PROGRESS — complete welding before switching joints.
                </p>
              ) : null}
            </div>
          ) : null}

          {activeJoint ? (
            <div className="space-y-4">
              <dl className="grid grid-cols-1 gap-4 rounded-md border border-graphite-700 bg-graphite-950 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-[11px] font-bold uppercase text-slate-400">
                    Joint Code
                  </dt>
                  <dd className="mt-1 font-mono text-lg font-bold text-lime">
                    {activeJoint.joint_code}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase text-slate-400">
                    Ship / Hull
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-white">
                    {activeShip
                      ? `${activeShip.ship_code} — ${activeShip.name}`
                      : activeJoint.ship_id}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase text-slate-400">
                    Structural Location
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-white">
                    {activeJoint.location}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase text-slate-400">
                    Assigned WPS
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-teal">
                    {activeWps
                      ? `${activeWps.wps_code} (${activeWps.revision})`
                      : activeJoint.wps_id}
                  </dd>
                </div>
              </dl>

              {/* Workflow Action Controls */}
              <div className="flex flex-wrap items-center gap-3">
                {activeJoint.status === 'PLANNED' ? (
                  <button
                    type="button"
                    disabled={!canStart}
                    onClick={onStartWelding}
                    className="inline-flex min-h-[54px] items-center justify-center rounded-md bg-lime px-6 text-sm font-extrabold uppercase tracking-wide text-graphite transition hover:bg-lime/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSubmitting ? 'Updating Joint...' : 'Start Welding'}
                  </button>
                ) : null}

                {activeJoint.status === 'IN_PROGRESS' ? (
                  <button
                    type="button"
                    disabled={!canComplete}
                    onClick={onCompleteWelding}
                    className="inline-flex min-h-[54px] items-center justify-center rounded-md bg-teal px-6 text-sm font-extrabold uppercase tracking-wide text-graphite transition hover:bg-teal/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSubmitting ? 'Completing Joint...' : 'Complete Welding'}
                  </button>
                ) : null}

                {activeJoint.status === 'WELDED' ? (
                  <div className="flex w-full flex-wrap items-center justify-between gap-4 rounded-md border border-teal/50 bg-teal/10 p-4">
                    <div>
                      <p className="text-sm font-bold text-white">
                        Weld Execution Recorded (Status: WELDED)
                      </p>
                      <p className="mt-1 text-xs text-slate-300">
                        This joint is complete and awaiting QA inspection. Final
                        acceptance (ACCEPTED) can only be issued by an inspector
                        in Central Office.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onClearCompletedJob}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-md border-2 border-graphite-700 bg-graphite px-4 text-xs font-bold uppercase tracking-wide text-white hover:border-lime"
                    >
                      Select Next Joint
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
