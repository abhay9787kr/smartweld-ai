import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import {
  OverviewIcon,
  RefreshIcon,
  ShipJointIcon,
  StationIcon,
} from '../../components/common/Icons';
import { MetricPlaceholderCard } from '../../components/common/MetricPlaceholderCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ErrorStateBanner,
  LoadingStatePanel,
  SectionPanel,
  formatDateTime,
  statusToneForJoint,
  statusToneForShip,
} from '../../components/office/RegistryPrimitives';
import {
  listJoints,
  listMachines,
  listShips,
  listStations,
  listWelders,
  listWps,
} from '../../services/registryService';
import type { BackendHealthSnapshot } from '../../types/health';
import type { JointStatus, Ship, WeldJoint } from '../../types/registry';

interface OfficeOutletContext {
  snapshot: BackendHealthSnapshot;
}

const JOINT_STATUS_ORDER: JointStatus[] = [
  'PLANNED',
  'IN_PROGRESS',
  'WELDED',
  'AWAITING_INSPECTION',
  'ACCEPTED',
  'REWORK_REQUIRED',
  'REJECTED',
];

interface OverviewSummary {
  shipsTotal: number;
  stationsTotal: number;
  enabledStationsTotal: number;
  weldersTotal: number;
  machinesTotal: number;
  wpsTotal: number;
  jointsTotal: number;
  jointStatusCounts: Record<JointStatus, number>;
  recentShips: Ship[];
  recentJoints: WeldJoint[];
}

export function OverviewPage() {
  const { snapshot } = useOutletContext<OfficeOutletContext>();
  const [summary, setSummary] = useState<OverviewSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [
        shipsPage,
        stationsPage,
        enabledStationsPage,
        weldersPage,
        machinesPage,
        wpsPage,
        jointsPage,
        ...statusPages
      ] = await Promise.all([
        listShips({ limit: 5, offset: 0 }),
        listStations({ limit: 5, offset: 0 }),
        listStations({ limit: 1, offset: 0, is_enabled: true }),
        listWelders({ limit: 1, offset: 0 }),
        listMachines({ limit: 1, offset: 0 }),
        listWps({ limit: 1, offset: 0 }),
        listJoints({ limit: 5, offset: 0 }),
        ...JOINT_STATUS_ORDER.map((status) =>
          listJoints({ limit: 1, offset: 0, status }),
        ),
      ]);

      const jointStatusCounts = JOINT_STATUS_ORDER.reduce(
        (acc, status, idx) => {
          acc[status] = statusPages[idx].total;
          return acc;
        },
        {} as Record<JointStatus, number>,
      );

      setSummary({
        shipsTotal: shipsPage.total,
        stationsTotal: stationsPage.total,
        enabledStationsTotal: enabledStationsPage.total,
        weldersTotal: weldersPage.total,
        machinesTotal: machinesPage.total,
        wpsTotal: wpsPage.total,
        jointsTotal: jointsPage.total,
        jointStatusCounts,
        recentShips: shipsPage.items,
        recentJoints: jointsPage.items,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load registry overview from backend.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  return (
    <div className="space-y-6">
      {error ? (
        <ErrorStateBanner message={error} onRetry={() => void loadOverview()} />
      ) : null}

      {loading && !summary ? (
        <LoadingStatePanel label="Fetching live registry totals from Central Office API..." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <MetricPlaceholderCard
              label="Registered Ships"
              value={String(summary?.shipsTotal ?? '—')}
              sublabel="Vessel / hull projects"
            />
            <MetricPlaceholderCard
              label="Welding Stations"
              value={String(summary?.stationsTotal ?? '—')}
              sublabel={
                summary
                  ? `${summary.enabledStationsTotal} enabled • 0 heartbeats`
                  : 'Registered units'
              }
            />
            <MetricPlaceholderCard
              label="Certified Welders"
              value={String(summary?.weldersTotal ?? '—')}
              sublabel="Operator registry"
            />
            <MetricPlaceholderCard
              label="Welding Machines"
              value={String(summary?.machinesTotal ?? '—')}
              sublabel={
                summary
                  ? `${summary.wpsTotal} WPS specifications`
                  : 'Equipment registry'
              }
            />
            <MetricPlaceholderCard
              label="Weld Joints"
              value={String(summary?.jointsTotal ?? '—')}
              sublabel="Tracked traceability joints"
            />
          </div>

          <SectionPanel
            title="Joint Lifecycle Distribution"
            subtitle="Live counts by lifecycle status from PostgreSQL via /api/v1/joints"
            actions={
              <button
                type="button"
                onClick={() => void loadOverview()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 disabled:opacity-50"
              >
                <RefreshIcon
                  className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </button>
            }
          >
            {summary && summary.jointsTotal === 0 ? (
              <EmptyStateCard
                title="No Weld Joints Registered Yet"
                description="Create a ship, an active WPS, and a weld joint under Ships & Joints to begin tracking lifecycle states."
                phaseNote="0 Joints Recorded"
                icon={<ShipJointIcon className="h-5 w-5" />}
                action={
                  <Link
                    to="/office/ships-joints"
                    className="inline-flex items-center rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
                  >
                    Open Ships & Joints →
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
                {JOINT_STATUS_ORDER.map((status) => (
                  <div
                    key={status}
                    className="rounded-lg border border-industrial-800 bg-industrial-950/70 p-3.5"
                  >
                    <StatusBadge
                      tone={statusToneForJoint(status)}
                      label={status.replace(/_/g, ' ')}
                    />
                    <p className="mt-3 font-mono text-2xl font-semibold text-white">
                      {summary?.jointStatusCounts[status] ?? 0}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </SectionPanel>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <SectionPanel
              title="Recent Ships"
              subtitle="Latest registered ship/hull projects"
              actions={
                <Link
                  to="/office/ships-joints"
                  className="text-xs font-semibold text-amber-300 hover:text-amber-200"
                >
                  Manage Ships →
                </Link>
              }
            >
              {summary && summary.recentShips.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-industrial-800 text-xs uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="pb-2.5 pr-4">Code</th>
                        <th className="pb-2.5 pr-4">Name</th>
                        <th className="pb-2.5 pr-4">Status</th>
                        <th className="pb-2.5">Created</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-industrial-800/70">
                      {summary.recentShips.map((ship) => (
                        <tr key={ship.id}>
                          <td className="py-2.5 pr-4 font-mono text-xs text-amber-300">
                            {ship.ship_code}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-100">
                            {ship.name}
                          </td>
                          <td className="py-2.5 pr-4">
                            <StatusBadge
                              tone={statusToneForShip(ship.status)}
                              label={ship.status}
                            />
                          </td>
                          <td className="py-2.5 text-xs text-slate-400">
                            {formatDateTime(ship.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-slate-400">
                  No ships registered in the database yet.
                </p>
              )}
            </SectionPanel>

            <SectionPanel
              title="Recent Weld Joints"
              subtitle="Latest weld joints registered across ships"
              actions={
                <Link
                  to="/office/joints"
                  className="text-xs font-semibold text-amber-300 hover:text-amber-200"
                >
                  Manage Joints →
                </Link>
              }
            >
              {summary && summary.recentJoints.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-industrial-800 text-xs uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="pb-2.5 pr-4">Joint Code</th>
                        <th className="pb-2.5 pr-4">Location</th>
                        <th className="pb-2.5 pr-4">Status</th>
                        <th className="pb-2.5">Inspector</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-industrial-800/70">
                      {summary.recentJoints.map((joint) => (
                        <tr key={joint.id}>
                          <td className="py-2.5 pr-4 font-mono text-xs text-cyan-300">
                            {joint.joint_code}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-200">
                            {joint.location}
                          </td>
                          <td className="py-2.5 pr-4">
                            <StatusBadge
                              tone={statusToneForJoint(joint.status)}
                              label={joint.status}
                            />
                          </td>
                          <td className="py-2.5 text-xs text-slate-400">
                            {joint.accepted_by ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-slate-400">
                  No weld joints registered in the database yet.
                </p>
              )}
            </SectionPanel>
          </div>
        </>
      )}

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
                Live probes against FastAPI health and readiness endpoints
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
              Workstation Heartbeats
            </dt>
            <dd className="mt-1 flex items-center gap-2 text-xs text-slate-300">
              <StationIcon className="h-4 w-4 text-amber-400" />
              <span>Hardware telemetry not connected</span>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
