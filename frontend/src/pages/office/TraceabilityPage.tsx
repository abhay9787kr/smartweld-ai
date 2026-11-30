import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import {
  ArrowRightIcon,
  RefreshIcon,
  TraceabilityIcon,
} from '../../components/common/Icons';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ErrorStateBanner,
  LoadingStatePanel,
  PaginationBar,
  SearchFilterInput,
  SectionPanel,
  formatDateTime,
  statusToneForJoint,
} from '../../components/office/RegistryPrimitives';
import {
  listJoints,
  listMachines,
  listShips,
  listStations,
  listWelders,
  listWps,
} from '../../services/registryService';
import type {
  Ship,
  WeldJoint,
  Welder,
  WeldingMachine,
  WeldingStation,
  WPS,
} from '../../types/registry';

const PAGE_LIMIT = 10;

export function TraceabilityPage() {
  const [joints, setJoints] = useState<WeldJoint[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [ships, setShips] = useState<Ship[]>([]);
  const [wpsList, setWpsList] = useState<WPS[]>([]);
  const [stations, setStations] = useState<WeldingStation[]>([]);
  const [welders, setWelders] = useState<Welder[]>([]);
  const [machines, setMachines] = useState<WeldingMachine[]>([]);

  const loadLedger = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [
        jointsPage,
        shipsPage,
        wpsPage,
        stationsPage,
        weldersPage,
        machinesPage,
      ] = await Promise.all([
        listJoints({ limit: PAGE_LIMIT, offset }),
        listShips({ limit: 100, offset: 0 }),
        listWps({ limit: 100, offset: 0 }),
        listStations({ limit: 100, offset: 0 }),
        listWelders({ limit: 100, offset: 0 }),
        listMachines({ limit: 100, offset: 0 }),
      ]);
      setJoints(jointsPage.items);
      setTotal(jointsPage.total);
      setShips(shipsPage.items);
      setWpsList(wpsPage.items);
      setStations(stationsPage.items);
      setWelders(weldersPage.items);
      setMachines(machinesPage.items);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load traceability ledger.',
      );
    } finally {
      setLoading(false);
    }
  }, [offset]);

  useEffect(() => {
    void loadLedger();
  }, [loadLedger]);

  const shipMap = useMemo(() => new Map(ships.map((s) => [s.id, s])), [ships]);
  const wpsMap = useMemo(() => new Map(wpsList.map((w) => [w.id, w])), [wpsList]);
  const stationMap = useMemo(
    () => new Map(stations.map((s) => [s.id, s])),
    [stations],
  );
  const welderMap = useMemo(
    () => new Map(welders.map((w) => [w.id, w])),
    [welders],
  );
  const machineMap = useMemo(
    () => new Map(machines.map((m) => [m.id, m])),
    [machines],
  );

  const filteredJoints = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return joints;
    }
    return joints.filter(
      (j) =>
        j.joint_code.toLowerCase().includes(query) ||
        (shipMap.get(j.ship_id)?.ship_code ?? '').toLowerCase().includes(query) ||
        (j.accepted_by ?? '').toLowerCase().includes(query),
    );
  }, [joints, search, shipMap]);

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-canvas-border bg-white px-4 py-3 text-xs text-graphite-600">
        Shows recorded PostgreSQL traceability chains (Ship → Joint → WPS →
        Station / Welder / Machine → Inspector Sign-Off). Sensor stream logs and
        post-weld photograph hashes will attach to these records once hardware
        ingestion is implemented.
      </div>

      {error ? (
        <ErrorStateBanner message={error} onRetry={() => void loadLedger()} />
      ) : null}

      <SectionPanel
        title="Joint Traceability Ledger"
        subtitle={`${total} traceability chain${total === 1 ? '' : 's'} recorded`}
        actions={
          <>
            <SearchFilterInput
              value={search}
              onChange={setSearch}
              placeholder="Filter joint, ship, inspector..."
              ariaLabel="Filter traceability ledger"
            />
            <button
              type="button"
              onClick={() => void loadLedger()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs font-medium text-graphite transition hover:bg-canvas disabled:opacity-50"
            >
              <RefreshIcon
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>
          </>
        }
      >
        {loading && joints.length === 0 ? (
          <LoadingStatePanel label="Loading traceability chains..." />
        ) : filteredJoints.length === 0 ? (
          <EmptyStateCard
            title="No Traceability Records Logged"
            description="Create ships, WPS specifications, and weld joints to establish auditable traceability chains."
            phaseNote="Audit Ledger Empty"
            icon={<TraceabilityIcon className="h-5 w-5" />}
            action={
              <Link
                to="/office/joints"
                className="inline-flex items-center gap-2 rounded-md bg-graphite px-4 py-2 text-xs font-semibold text-white transition hover:bg-graphite-800"
              >
                <span>Open Weld Joint Management</span>
                <ArrowRightIcon className="h-3.5 w-3.5 text-lime" />
              </Link>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-canvas-border text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="pb-3 pr-4">Ship / Joint</th>
                    <th className="pb-3 pr-4">Procedure (WPS)</th>
                    <th className="pb-3 pr-4">Assigned Assets</th>
                    <th className="pb-3 pr-4">Lifecycle & Sign-Off</th>
                    <th className="pb-3">Telemetry / Photo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-canvas-border">
                  {filteredJoints.map((joint) => {
                    const ship = shipMap.get(joint.ship_id);
                    const wps = wpsMap.get(joint.wps_id);
                    const station = joint.station_id
                      ? stationMap.get(joint.station_id)
                      : undefined;
                    const welder = joint.welder_id
                      ? welderMap.get(joint.welder_id)
                      : undefined;
                    const machine = joint.machine_id
                      ? machineMap.get(joint.machine_id)
                      : undefined;

                    return (
                      <tr key={joint.id} className="hover:bg-canvas/60">
                        <td className="py-3 pr-4">
                          <p className="font-mono text-xs font-semibold text-teal-ink">
                            {joint.joint_code}
                          </p>
                          <p className="text-xs text-graphite-600">
                            {ship?.ship_code ?? joint.ship_id} • {joint.location}
                          </p>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-graphite">
                          {wps ? `${wps.wps_code} (${wps.revision})` : joint.wps_id}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-500">
                          <p>STN: {station?.station_code ?? '—'}</p>
                          <p>WLD: {welder?.welder_code ?? '—'}</p>
                          <p>MCH: {machine?.machine_code ?? '—'}</p>
                        </td>
                        <td className="py-3 pr-4">
                          <StatusBadge
                            tone={statusToneForJoint(joint.status)}
                            label={joint.status}
                          />
                          {joint.accepted_by ? (
                            <p className="mt-1 text-[11px] text-slate-500">
                              {joint.accepted_by} • {formatDateTime(joint.accepted_at)}
                            </p>
                          ) : null}
                        </td>
                        <td className="py-3">
                          <StatusBadge
                            tone="not_implemented"
                            label="Sensors & Photo: Pending"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <PaginationBar
              total={total}
              limit={PAGE_LIMIT}
              offset={offset}
              onOffsetChange={setOffset}
            />
          </>
        )}
      </SectionPanel>
    </div>
  );
}
