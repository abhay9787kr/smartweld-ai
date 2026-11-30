import { Link, useOutletContext } from 'react-router-dom';
import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import {
  InspectionIcon,
  OverviewIcon,
  StationIcon,
} from '../../components/common/Icons';
import { MetricPlaceholderCard } from '../../components/common/MetricPlaceholderCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { BackendHealthSnapshot } from '../../types/health';

interface OfficeOutletContext {
  snapshot: BackendHealthSnapshot;
}

export function OverviewPage() {
  const { snapshot } = useOutletContext<OfficeOutletContext>();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricPlaceholderCard
          label="Connected Welding Stations"
          value="0"
          sublabel="No physical or edge units registered"
        />
        <MetricPlaceholderCard
          label="Active Weld Jobs"
          value="0"
          sublabel="No active ship/joint jobs queued"
        />
        <MetricPlaceholderCard
          label="Incoming Telemetry Streams"
          value="0"
          sublabel="No incoming sensor data"
        />
        <MetricPlaceholderCard
          label="AI Inspection Decisions"
          value="—"
          sublabel="AI inspection service not yet implemented"
        />
      </div>

      <section
        aria-label="Central Office Server Connectivity"
        className="rounded-xl border border-industrial-700/80 bg-industrial-900 p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-industrial-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-industrial-700 bg-industrial-800 text-cyan-400">
              <OverviewIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Central Office Infrastructure Status
              </h2>
              <p className="text-xs text-slate-400">
                Live probes against FastAPI (`/api/v1/health/live` &
                `/api/v1/health/ready`)
              </p>
            </div>
          </div>
          <StatusBadge
            tone={
              snapshot.state === 'ready'
                ? 'connected'
                : snapshot.state === 'degraded'
                  ? 'degraded'
                  : snapshot.state === 'unreachable'
                    ? 'disconnected'
                    : 'neutral'
            }
            label={
              snapshot.state === 'ready'
                ? 'API & PostgreSQL Ready'
                : snapshot.state === 'degraded'
                  ? 'API Live • DB Unavailable'
                  : snapshot.state === 'unreachable'
                    ? 'Backend Unreachable'
                    : 'Checking...'
            }
          />
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div className="rounded-lg border border-industrial-800 bg-industrial-950/70 p-4">
            <dt className="text-xs uppercase tracking-wider text-slate-400">
              FastAPI Process
            </dt>
            <dd className="mt-1 font-mono text-sm text-slate-100">
              {snapshot.liveness
                ? `${snapshot.liveness.status} (${snapshot.liveness.version})`
                : 'Not reachable'}
            </dd>
          </div>
          <div className="rounded-lg border border-industrial-800 bg-industrial-950/70 p-4">
            <dt className="text-xs uppercase tracking-wider text-slate-400">
              PostgreSQL Database
            </dt>
            <dd className="mt-1 font-mono text-sm text-slate-100">
              {snapshot.readiness ? snapshot.readiness.database : 'Unknown'}
            </dd>
          </div>
          <div className="rounded-lg border border-industrial-800 bg-industrial-950/70 p-4">
            <dt className="text-xs uppercase tracking-wider text-slate-400">
              Last Checked
            </dt>
            <dd className="mt-1 font-mono text-xs text-slate-300">
              {snapshot.checkedAt
                ? new Date(snapshot.checkedAt).toLocaleTimeString()
                : 'Pending'}
            </dd>
          </div>
        </dl>

        {snapshot.errorMessage ? (
          <p className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
            {snapshot.errorMessage}
          </p>
        ) : null}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EmptyStateCard
          title="Zero Welding Stations Connected"
          description="No shop-floor welding workstations have registered with the Central Office Server yet. Station telemetry ingestion and hardware drivers will be introduced in a subsequent phase."
          icon={<StationIcon className="h-5 w-5" />}
          action={
            <Link
              to="/station/demo"
              className="inline-flex items-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
            >
              Inspect Demo Station Interface →
            </Link>
          }
        />

        <EmptyStateCard
          title="No Active Jobs or AI Decisions"
          description="No weld photographs, sensor streams, or inspection decisions are present. SmartWeld AI Phase 1 establishes the verified backend, database, and UI shell without simulated production metrics."
          icon={<InspectionIcon className="h-5 w-5" />}
        />
      </div>
    </div>
  );
}
