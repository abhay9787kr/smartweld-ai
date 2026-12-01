import { StatusBadge, type StatusTone } from '../common/StatusBadge';
import type { BackendHealthSnapshot } from '../../types/health';
import type { Ship, WeldJoint, Welder, WeldingStation } from '../../types/registry';
import type { WorkstationStatusCode } from '../../types/station';

interface StationStatusBannerProps {
  workflowState: WorkstationStatusCode;
  snapshot: BackendHealthSnapshot;
  selectedStation: WeldingStation | null;
  selectedWelder: Welder | null;
  activeJoint: WeldJoint | null;
  activeShip: Ship | null;
}

const WORKFLOW_PRESENTATION: Record<
  WorkstationStatusCode,
  {
    tone: StatusTone;
    badge: string;
    title: string;
    detail: string;
    borderClass: string;
    bgClass: string;
  }
> = {
  SERVER_DISCONNECTED: {
    tone: 'disconnected',
    badge: 'CENTRAL SERVER DISCONNECTED',
    title: 'Central Office Server Unreachable',
    detail:
      'Cannot communicate with the FastAPI backend. Station, welder, and joint synchronization is unavailable until connectivity is restored.',
    borderClass: 'border-red-500/80',
    bgClass: 'bg-red-500/15',
  },
  NO_STATION_SELECTED: {
    tone: 'degraded',
    badge: 'NO STATION SELECTED',
    title: 'Select Registered Welding Station',
    detail:
      'Choose an enabled workstation from the Station Identification panel to load compatible welding joints.',
    borderClass: 'border-amber-400/70',
    bgClass: 'bg-amber-500/10',
  },
  NO_WELDER_SELECTED: {
    tone: 'degraded',
    badge: 'NO WELDER SELECTED',
    title: 'Select Certified Welder Operator',
    detail:
      'Select an active welder operator to verify joint assignment compatibility before starting a weld job.',
    borderClass: 'border-amber-400/70',
    bgClass: 'bg-amber-500/10',
  },
  NO_JOB_SELECTED: {
    tone: 'neutral',
    badge: 'NO JOB SELECTED',
    title: 'Select Available PLANNED or IN_PROGRESS Joint',
    detail:
      'Choose a compatible weld joint from the Job Selection list to view its WPS specification and start welding.',
    borderClass: 'border-graphite-700',
    bgClass: 'bg-graphite',
  },
  JOB_READY: {
    tone: 'info',
    badge: 'JOB READY (PLANNED)',
    title: 'Ready to Start Welding Workflow',
    detail:
      'Review the assigned WPS parameter targets below, then press Start Welding to transition the joint to IN_PROGRESS.',
    borderClass: 'border-teal/70',
    bgClass: 'bg-teal/10',
  },
  JOB_IN_PROGRESS: {
    tone: 'info',
    badge: 'JOB IN PROGRESS',
    title: 'Welding Job Active (IN_PROGRESS)',
    detail:
      'Joint is currently marked IN_PROGRESS in PostgreSQL. Press Complete Welding when finished to transition to WELDED for QA inspection.',
    borderClass: 'border-lime/70',
    bgClass: 'bg-lime/10',
  },
  JOB_COMPLETED: {
    tone: 'neutral',
    badge: 'JOB COMPLETED (WELDED)',
    title: 'Welding Completed — Awaiting QA Inspector Approval',
    detail:
      'Job status is WELDED. Final quality acceptance (ACCEPTED) is strictly controlled by a QA inspector in Central Office, not at this terminal.',
    borderClass: 'border-teal/60',
    bgClass: 'bg-graphite',
  },
};

export function StationStatusBanner({
  workflowState,
  snapshot,
  selectedStation,
  selectedWelder,
  activeJoint,
  activeShip,
}: StationStatusBannerProps) {
  const presentation = WORKFLOW_PRESENTATION[workflowState];

  return (
    <section
      aria-label="Workstation operational status"
      className={`rounded-lg border-2 p-5 transition-colors ${presentation.borderClass} ${presentation.bgClass}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge
              tone={presentation.tone}
              label={presentation.badge}
              highContrast
              darkSurface
              livePulse={workflowState === 'JOB_IN_PROGRESS'}
            />
            <StatusBadge
              tone="not_implemented"
              label="Hardware: Not Connected"
              highContrast
              darkSurface
            />
          </div>
          <h2 className="mt-3 text-lg font-bold tracking-wide text-white sm:text-xl">
            {presentation.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
            {presentation.detail}
          </p>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-graphite-700 bg-graphite-950 p-3.5">
          <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Central API
          </dt>
          <dd className="mt-1 font-mono text-sm font-semibold text-white">
            {snapshot.state === 'ready'
              ? 'Connected (API & DB Ready)'
              : snapshot.state === 'degraded'
                ? 'API Live • DB Unavailable'
                : snapshot.state === 'unreachable'
                  ? 'Disconnected'
                  : 'Checking...'}
          </dd>
        </div>

        <div className="rounded-md border border-graphite-700 bg-graphite-950 p-3.5">
          <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Selected Station
          </dt>
          <dd className="mt-1 font-mono text-sm font-semibold text-lime">
            {selectedStation
              ? `${selectedStation.station_code} • ${selectedStation.name}`
              : 'No station selected'}
          </dd>
        </div>

        <div className="rounded-md border border-graphite-700 bg-graphite-950 p-3.5">
          <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Selected Welder
          </dt>
          <dd className="mt-1 font-mono text-sm font-semibold text-teal">
            {selectedWelder
              ? `${selectedWelder.welder_code} • ${selectedWelder.name}`
              : 'No welder selected'}
          </dd>
        </div>

        <div className="rounded-md border border-graphite-700 bg-graphite-950 p-3.5">
          <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Active Joint
          </dt>
          <dd className="mt-1 font-mono text-sm font-semibold text-white">
            {activeJoint
              ? `${activeJoint.joint_code} (${activeShip?.ship_code ?? 'Ship'})`
              : 'No job selected'}
          </dd>
        </div>
      </dl>
    </section>
  );
}
