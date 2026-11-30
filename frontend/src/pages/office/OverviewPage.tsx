import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import {
  ArrowRightIcon,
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

const JOINT_STATUS_META: Array<{
  status: JointStatus;
  label: string;
  barClass: string;
}> = [
  { status: 'PLANNED', label: 'Planned', barClass: 'bg-slate-400' },
  { status: 'IN_PROGRESS', label: 'In Progress', barClass: 'bg-teal' },
  { status: 'WELDED', label: 'Welded', barClass: 'bg-graphite-600' },
  { status: 'AWAITING_INSPECTION', label: 'Awaiting Inspection', barClass: 'bg-teal-ink' },
  { status: 'ACCEPTED', label: 'Accepted', barClass: 'bg-emerald-600' },
  { status: 'REWORK_REQUIRED', label: 'Rework Required', barClass: 'bg-amber-500' },
  { status: 'REJECTED', label: 'Rejected', barClass: 'bg-red-600' },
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
        ...JOINT_STATUS_META.map((item) =>
          listJoints({ limit: 1, offset: 0, status: item.status }),
        ),
      ]);

      const jointStatusCounts = JOINT_STATUS_META.reduce(
        (acc, item, idx) => {
          acc[item.status] = statusPages[idx].total;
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
          <div className="sw-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <MetricPlaceholderCard
              label="Registered Ships"
              value={String(summary?.shipsTotal ?? '—')}
              sublabel="Vessel & hull projects"
              accent="lime"
            />
            <MetricPlaceholderCard
              label="Welding Stations"
              value={String(summary?.stationsTotal ?? '—')}
              sublabel={
                summary
                  ? `${summary.enabledStationsTotal} enabled • 0 heartbeats`
                  : 'Registered workstations'
              }
              accent="teal"
            />
            <MetricPlaceholderCard
              label="Certified Welders"
              value={String(summary?.weldersTotal ?? '—')}
              sublabel="Qualification registry"
            />
            <MetricPlaceholderCard
              label="Welding Machines"
              value={String(summary?.machinesTotal ?? '—')}
              sublabel={
                summary
                  ? `${summary.wpsTotal} WPS procedures`
                  : 'Power source assets'
              }
            />
            <MetricPlaceholderCard
              label="Weld Joints"
              value={String(summary?.jointsTotal ?? '—')}
              sublabel="Tracked traceability joints"
              accent="lime"
            />
          </div>

          <SectionPanel
            title="Joint Lifecycle Distribution"
            subtitle="Live breakdown across PostgreSQL joint states"
            actions={
              <button
                type="button"
                onClick={() => void loadOverview()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs font-medium text-graphite transition hover:bg-canvas disabled:opacity-50"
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
                description="Register a ship, an active WPS, and a weld joint under Ships & Joints to begin tracking lifecycle states."
                phaseNote="0 Joints Recorded"
                icon={<ShipJointIcon className="h-5 w-5" />}
                action={
                  <Link
                    to="/office/ships-joints"
                    className="inline-flex items-center gap-2 rounded-md bg-graphite px-4 py-2 text-xs font-semibold text-white transition hover:bg-graphite-800"
                  >
                    <span>Open Ships & Joints</span>
                    <ArrowRightIcon className="h-3.5 w-3.5 text-lime" />
                  </Link>
                }
              />
            ) : (
              <div className="space-y-5">
                {/* Segmented distribution bar */}
                <div
                  className="flex h-3 w-full overflow-hidden rounded-full bg-canvas-subtle"
                  role="img"
                  aria-label="Proportional weld joint status bar"
                >
                  {JOINT_STATUS_META.map((item) => {
                    const count = summary?.jointStatusCounts[item.status] ?? 0;
                    const pct =
                      summary && summary.jointsTotal > 0
                        ? (count / summary.jointsTotal) * 100
                        : 0;
                    if (pct <= 0) {
                      return null;
                    }
                    return (
                      <div
                        key={item.status}
                        style={{ width: `${pct}%` }}
                        className={`${item.barClass} transition-all duration-300`}
                        title={`${item.label}: ${count}`}
                      />
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
                  {JOINT_STATUS_META.map((item) => {
                    const count = summary?.jointStatusCounts[item.status] ?? 0;
                    return (
                      <div
                        key={item.status}
                        className="rounded-md border border-canvas-border bg-canvas/50 p-3.5"
                      >
                        <StatusBadge
                          tone={statusToneForJoint(item.status)}
                          label={item.label}
                        />
                        <p className="mt-3 font-mono text-2xl font-semibold text-graphite tabular-nums">
                          {count}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </SectionPanel>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <SectionPanel
              title="Recent Ships"
              subtitle="Latest registered vessel projects"
              actions={
                <Link
                  to="/office/ships-joints"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-graphite hover:text-teal-ink"
                >
                  <span>Manage Ships</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {summary && summary.recentShips.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-canvas-border text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="pb-2.5 pr-4">Code</th>
                        <th className="pb-2.5 pr-4">Name</th>
                        <th className="pb-2.5 pr-4">Status</th>
                        <th className="pb-2.5">Created</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-canvas-border">
                      {summary.recentShips.map((ship) => (
                        <tr key={ship.id} className="hover:bg-canvas/60">
                          <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-graphite">
                            {ship.ship_code}
                          </td>
                          <td className="py-2.5 pr-4 text-graphite-700">
                            {ship.name}
                          </td>
                          <td className="py-2.5 pr-4">
                            <StatusBadge
                              tone={statusToneForShip(ship.status)}
                              label={ship.status}
                            />
                          </td>
                          <td className="py-2.5 font-mono text-xs text-slate-500 tabular-nums">
                            {formatDateTime(ship.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-slate-500">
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
                  className="inline-flex items-center gap-1 text-xs font-semibold text-graphite hover:text-teal-ink"
                >
                  <span>Manage Joints</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {summary && summary.recentJoints.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-canvas-border text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="pb-2.5 pr-4">Joint Code</th>
                        <th className="pb-2.5 pr-4">Location</th>
                        <th className="pb-2.5 pr-4">Status</th>
                        <th className="pb-2.5">Inspector</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-canvas-border">
                      {summary.recentJoints.map((joint) => (
                        <tr key={joint.id} className="hover:bg-canvas/60">
                          <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-teal-ink">
                            {joint.joint_code}
                          </td>
                          <td className="py-2.5 pr-4 text-graphite-700">
                            {joint.location}
                          </td>
                          <td className="py-2.5 pr-4">
                            <StatusBadge
                              tone={statusToneForJoint(joint.status)}
                              label={joint.status}
                            />
                          </td>
                          <td className="py-2.5 text-xs text-slate-500">
                            {joint.accepted_by ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  No weld joints registered in the database yet.
                </p>
              )}
            </SectionPanel>
          </div>
        </>
      )}

      <section
        aria-label="Central Office Server Connectivity"
        className="rounded-lg border border-canvas-border bg-white p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-canvas-border pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-canvas-border bg-canvas text-graphite">
              <OverviewIcon className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-graphite">
                Central Office Infrastructure Status
              </h2>
              <p className="text-xs text-slate-500">
                Live probes against FastAPI liveness and PostgreSQL readiness endpoints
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
            livePulse={snapshot.state === 'ready'}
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
          <div className="rounded-md border border-canvas-border bg-canvas/50 p-3.5">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              FastAPI Process
            </dt>
            <dd className="mt-1 font-mono text-sm font-medium text-graphite">
              {snapshot.liveness
                ? `${snapshot.liveness.status} (${snapshot.liveness.version})`
                : 'Not reachable'}
            </dd>
          </div>
          <div className="rounded-md border border-canvas-border bg-canvas/50 p-3.5">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              PostgreSQL Database
            </dt>
            <dd className="mt-1 font-mono text-sm font-medium text-graphite">
              {snapshot.readiness ? snapshot.readiness.database : 'Unknown'}
            </dd>
          </div>
          <div className="rounded-md border border-canvas-border bg-canvas/50 p-3.5">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Hardware Telemetry
            </dt>
            <dd className="mt-1 flex items-center gap-2 text-xs font-medium text-amber-800">
              <StationIcon className="h-4 w-4 text-amber-600" />
              <span>Not yet connected</span>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
