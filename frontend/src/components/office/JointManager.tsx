import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import { PlusIcon, ShipJointIcon } from '../../components/common/Icons';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ErrorStateBanner,
  FormInput,
  FormSelect,
  FormTextarea,
  LoadingStatePanel,
  ModalDialog,
  PaginationBar,
  SearchFilterInput,
  SectionPanel,
  formatDateTime,
  statusToneForJoint,
} from './RegistryPrimitives';
import {
  createJoint,
  listJoints,
  listMachines,
  listShips,
  listStations,
  listWelders,
  listWps,
  updateJoint,
} from '../../services/registryService';
import type {
  JointStatus,
  Ship,
  WeldJoint,
  Welder,
  WeldingMachine,
  WeldingStation,
  WPS,
} from '../../types/registry';

const PAGE_LIMIT = 10;

const ALL_JOINT_STATUSES: JointStatus[] = [
  'PLANNED',
  'IN_PROGRESS',
  'WELDED',
  'AWAITING_INSPECTION',
  'ACCEPTED',
  'REWORK_REQUIRED',
  'REJECTED',
];

const NEXT_TRANSITIONS: Record<JointStatus, JointStatus[]> = {
  PLANNED: ['PLANNED', 'IN_PROGRESS'],
  IN_PROGRESS: ['IN_PROGRESS', 'WELDED', 'PLANNED'],
  WELDED: ['WELDED', 'AWAITING_INSPECTION', 'REWORK_REQUIRED'],
  AWAITING_INSPECTION: [
    'AWAITING_INSPECTION',
    'ACCEPTED',
    'REWORK_REQUIRED',
    'REJECTED',
  ],
  REWORK_REQUIRED: ['REWORK_REQUIRED', 'IN_PROGRESS'],
  ACCEPTED: ['ACCEPTED'],
  REJECTED: ['REJECTED'],
};

interface ReferenceLookups {
  ships: Ship[];
  stations: WeldingStation[];
  welders: Welder[];
  machines: WeldingMachine[];
  wpsList: WPS[];
}

export function JointManager() {
  const [joints, setJoints] = useState<WeldJoint[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState('');
  const [shipFilter, setShipFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<JointStatus | ''>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [refs, setRefs] = useState<ReferenceLookups>({
    ships: [],
    stations: [],
    welders: [],
    machines: [],
    wpsList: [],
  });

  const [detailJoint, setDetailJoint] = useState<WeldJoint | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingJoint, setEditingJoint] = useState<WeldJoint | null>(null);

  const [jointCode, setJointCode] = useState('');
  const [shipId, setShipId] = useState('');
  const [wpsId, setWpsId] = useState('');
  const [stationId, setStationId] = useState('');
  const [welderId, setWelderId] = useState('');
  const [machineId, setMachineId] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<JointStatus>('PLANNED');
  const [acceptedBy, setAcceptedBy] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadReferences = useCallback(async () => {
    const [shipsPage, stationsPage, weldersPage, machinesPage, wpsPage] =
      await Promise.all([
        listShips({ limit: 100, offset: 0 }),
        listStations({ limit: 100, offset: 0 }),
        listWelders({ limit: 100, offset: 0 }),
        listMachines({ limit: 100, offset: 0 }),
        listWps({ limit: 100, offset: 0 }),
      ]);
    setRefs({
      ships: shipsPage.items,
      stations: stationsPage.items,
      welders: weldersPage.items,
      machines: machinesPage.items,
      wpsList: wpsPage.items,
    });
  }, []);

  const loadJoints = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [jointsPage] = await Promise.all([
        listJoints({
          limit: PAGE_LIMIT,
          offset,
          ship_id: shipFilter || undefined,
          status: statusFilter || undefined,
        }),
        loadReferences(),
      ]);
      setJoints(jointsPage.items);
      setTotal(jointsPage.total);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load weld joints.',
      );
    } finally {
      setLoading(false);
    }
  }, [offset, shipFilter, statusFilter, loadReferences]);

  useEffect(() => {
    void loadJoints();
  }, [loadJoints]);

  const shipMap = useMemo(
    () => new Map(refs.ships.map((s) => [s.id, s])),
    [refs.ships],
  );
  const stationMap = useMemo(
    () => new Map(refs.stations.map((s) => [s.id, s])),
    [refs.stations],
  );
  const welderMap = useMemo(
    () => new Map(refs.welders.map((w) => [w.id, w])),
    [refs.welders],
  );
  const machineMap = useMemo(
    () => new Map(refs.machines.map((m) => [m.id, m])),
    [refs.machines],
  );
  const wpsMap = useMemo(
    () => new Map(refs.wpsList.map((w) => [w.id, w])),
    [refs.wpsList],
  );

  const filteredJoints = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return joints;
    }
    return joints.filter(
      (j) =>
        j.joint_code.toLowerCase().includes(query) ||
        j.location.toLowerCase().includes(query) ||
        (shipMap.get(j.ship_id)?.ship_code ?? '').toLowerCase().includes(query) ||
        (j.accepted_by ?? '').toLowerCase().includes(query),
    );
  }, [joints, search, shipMap]);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingJoint(null);
    setJointCode('');
    setShipId(refs.ships.find((s) => s.status !== 'ARCHIVED')?.id ?? '');
    setWpsId(refs.wpsList.find((w) => w.is_active)?.id ?? '');
    setStationId('');
    setWelderId('');
    setMachineId('');
    setLocation('');
    setNotes('');
    setStatus('PLANNED');
    setAcceptedBy('');
    setFormError(null);
  };

  const openEditModal = (joint: WeldJoint) => {
    setModalMode('edit');
    setEditingJoint(joint);
    setJointCode(joint.joint_code);
    setShipId(joint.ship_id);
    setWpsId(joint.wps_id);
    setStationId(joint.station_id ?? '');
    setWelderId(joint.welder_id ?? '');
    setMachineId(joint.machine_id ?? '');
    setLocation(joint.location);
    setNotes(joint.notes ?? '');
    setStatus(joint.status);
    setAcceptedBy(joint.accepted_by ?? '');
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      if (modalMode === 'create') {
        await createJoint({
          joint_code: jointCode.trim(),
          ship_id: shipId,
          wps_id: wpsId,
          station_id: stationId || null,
          welder_id: welderId || null,
          machine_id: machineId || null,
          location: location.trim(),
          notes: notes.trim() || null,
          status: 'PLANNED',
        });
        setOffset(0);
      } else if (modalMode === 'edit' && editingJoint) {
        await updateJoint(editingJoint.id, {
          wps_id: wpsId,
          station_id: stationId || null,
          welder_id: welderId || null,
          machine_id: machineId || null,
          location: location.trim(),
          notes: notes.trim() || null,
          status,
          accepted_by: status === 'ACCEPTED' ? acceptedBy.trim() || null : undefined,
        });
      }
      setModalMode(null);
      await loadJoints();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save weld joint.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderAcceptedDisplay = (joint: WeldJoint) => {
    if (joint.status === 'ACCEPTED' && joint.accepted_by) {
      return (
        <div className="space-y-1">
          <StatusBadge tone="connected" label="ACCEPTED" />
          <p className="text-[11px] text-slate-500">
            Inspector: {joint.accepted_by}
          </p>
        </div>
      );
    }
    return (
      <StatusBadge
        tone={statusToneForJoint(joint.status)}
        label={joint.status}
      />
    );
  };

  return (
    <div className="space-y-6">
      {error ? (
        <ErrorStateBanner message={error} onRetry={() => void loadJoints()} />
      ) : null}

      <SectionPanel
        title="Weld Joints Traceability Registry"
        subtitle={`${total} weld joint${total === 1 ? '' : 's'} • New joints start PLANNED; final acceptance is inspector-controlled`}
        actions={
          <>
            <SearchFilterInput
              value={search}
              onChange={setSearch}
              placeholder="Filter joint, ship, inspector..."
              ariaLabel="Filter weld joints"
            />

            <select
              aria-label="Filter joints by ship"
              value={shipFilter}
              onChange={(e) => {
                setShipFilter(e.target.value);
                setOffset(0);
              }}
              className="rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs text-graphite focus:border-graphite focus:outline-none"
            >
              <option value="">All Ships</option>
              {refs.ships.map((ship) => (
                <option key={ship.id} value={ship.id}>
                  {ship.ship_code} — {ship.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter joints by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as JointStatus | '');
                setOffset(0);
              }}
              className="rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs text-graphite focus:border-graphite focus:outline-none"
            >
              <option value="">All Statuses</option>
              {ALL_JOINT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-md bg-graphite px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-graphite-800"
            >
              <PlusIcon className="h-3.5 w-3.5 text-lime" />
              <span>Create Joint</span>
            </button>
          </>
        }
      >
        {loading && joints.length === 0 ? (
          <LoadingStatePanel label="Loading weld joints..." />
        ) : filteredJoints.length === 0 ? (
          <EmptyStateCard
            title={
              joints.length === 0
                ? 'No Weld Joints Registered'
                : 'No Matching Weld Joints'
            }
            description={
              joints.length === 0
                ? 'Create a weld joint by selecting an existing Ship, an active WPS, and optional Station, Welder, and Machine assignments.'
                : 'Adjust your search query, ship filter, or lifecycle filter.'
            }
            phaseNote={joints.length === 0 ? 'Empty Registry' : 'No Matches'}
            icon={<ShipJointIcon className="h-5 w-5" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-canvas-border text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="pb-3 pr-4">Joint & Ship</th>
                    <th className="pb-3 pr-4">Location</th>
                    <th className="pb-3 pr-4">WPS</th>
                    <th className="pb-3 pr-4">Assignments</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Actions</th>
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
                            {ship ? `${ship.ship_code} (${ship.name})` : joint.ship_id}
                          </p>
                        </td>
                        <td className="py-3 pr-4 text-graphite-700">
                          {joint.location}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-graphite">
                          {wps ? `${wps.wps_code} ${wps.revision}` : joint.wps_id}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-500">
                          <p>Station: {station?.station_code ?? 'Unassigned'}</p>
                          <p>Welder: {welder?.welder_code ?? 'Unassigned'}</p>
                          <p>Machine: {machine?.machine_code ?? 'Unassigned'}</p>
                        </td>
                        <td className="py-3 pr-4">
                          {renderAcceptedDisplay(joint)}
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setDetailJoint(joint)}
                              className="rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs font-medium text-graphite transition hover:border-graphite-600 hover:bg-canvas"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(joint)}
                              className="rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs font-medium text-graphite transition hover:border-graphite-600 hover:bg-canvas"
                            >
                              Update
                            </button>
                          </div>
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

      {detailJoint ? (
        <ModalDialog
          title={`Weld Joint • ${detailJoint.joint_code}`}
          subtitle={detailJoint.location}
          onClose={() => setDetailJoint(null)}
        >
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {renderAcceptedDisplay(detailJoint)}
              <span className="font-mono text-xs text-slate-500">
                ID: {detailJoint.id}
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-md border border-canvas-border bg-canvas/50 p-3">
                <dt className="text-[11px] font-semibold uppercase text-slate-500">Ship</dt>
                <dd className="mt-1 font-medium text-graphite">
                  {shipMap.get(detailJoint.ship_id)?.ship_code ?? detailJoint.ship_id}
                </dd>
              </div>
              <div className="rounded-md border border-canvas-border bg-canvas/50 p-3">
                <dt className="text-[11px] font-semibold uppercase text-slate-500">WPS</dt>
                <dd className="mt-1 font-mono text-graphite">
                  {wpsMap.get(detailJoint.wps_id)?.wps_code ?? detailJoint.wps_id}
                </dd>
              </div>
              <div className="rounded-md border border-canvas-border bg-canvas/50 p-3">
                <dt className="text-[11px] font-semibold uppercase text-slate-500">Station</dt>
                <dd className="mt-1 font-mono text-graphite">
                  {detailJoint.station_id
                    ? stationMap.get(detailJoint.station_id)?.station_code ??
                      detailJoint.station_id
                    : 'Unassigned'}
                </dd>
              </div>
              <div className="rounded-md border border-canvas-border bg-canvas/50 p-3">
                <dt className="text-[11px] font-semibold uppercase text-slate-500">Welder</dt>
                <dd className="mt-1 font-mono text-graphite">
                  {detailJoint.welder_id
                    ? welderMap.get(detailJoint.welder_id)?.welder_code ??
                      detailJoint.welder_id
                    : 'Unassigned'}
                </dd>
              </div>
              <div className="rounded-md border border-canvas-border bg-canvas/50 p-3">
                <dt className="text-[11px] font-semibold uppercase text-slate-500">Machine</dt>
                <dd className="mt-1 font-mono text-graphite">
                  {detailJoint.machine_id
                    ? machineMap.get(detailJoint.machine_id)?.machine_code ??
                      detailJoint.machine_id
                    : 'Unassigned'}
                </dd>
              </div>
              <div className="rounded-md border border-canvas-border bg-canvas/50 p-3">
                <dt className="text-[11px] font-semibold uppercase text-slate-500">
                  Inspector Acceptance
                </dt>
                <dd className="mt-1 text-xs text-graphite-700">
                  {detailJoint.accepted_by
                    ? `${detailJoint.accepted_by} at ${formatDateTime(detailJoint.accepted_at)}`
                    : 'Not accepted by inspector'}
                </dd>
              </div>
            </dl>

            <div className="rounded-md border border-canvas-border bg-canvas/50 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Notes</p>
              <p className="mt-1 text-graphite-700">
                {detailJoint.notes ?? 'No joint notes recorded.'}
              </p>
            </div>
          </div>
        </ModalDialog>
      ) : null}

      {modalMode ? (
        <ModalDialog
          title={
            modalMode === 'create'
              ? 'Create Weld Joint (PLANNED)'
              : `Update Joint • ${editingJoint?.joint_code ?? ''}`
          }
          subtitle="All foreign keys and lifecycle transitions are validated by FastAPI."
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {formError ? <ErrorStateBanner message={formError} /> : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormInput
                id="joint_code"
                label="Joint Code"
                value={jointCode}
                onChange={(e) => setJointCode(e.target.value)}
                placeholder="e.g. BLK01-J001"
                required
                disabled={modalMode === 'edit'}
                maxLength={64}
              />

              <FormInput
                id="joint_location"
                label="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Block 01 Keel Seam"
                required
                maxLength={200}
              />

              <FormSelect
                id="joint_ship_id"
                label="Ship"
                value={shipId}
                onChange={(e) => setShipId(e.target.value)}
                required
                disabled={modalMode === 'edit'}
              >
                <option value="">Select Ship...</option>
                {refs.ships.map((ship) => (
                  <option key={ship.id} value={ship.id}>
                    {ship.ship_code} — {ship.name} ({ship.status})
                  </option>
                ))}
              </FormSelect>

              <FormSelect
                id="joint_wps_id"
                label="WPS Specification"
                value={wpsId}
                onChange={(e) => setWpsId(e.target.value)}
                required
              >
                <option value="">Select WPS...</option>
                {refs.wpsList.map((wps) => (
                  <option key={wps.id} value={wps.id}>
                    {wps.wps_code} ({wps.revision}) —{' '}
                    {wps.is_approved ? 'Approved' : 'Unapproved'}
                  </option>
                ))}
              </FormSelect>

              <FormSelect
                id="joint_station_id"
                label="Welding Station (Optional)"
                value={stationId}
                onChange={(e) => setStationId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {refs.stations.map((station) => (
                  <option key={station.id} value={station.id}>
                    {station.station_code} — {station.name}
                    {station.is_enabled ? '' : ' (Disabled)'}
                  </option>
                ))}
              </FormSelect>

              <FormSelect
                id="joint_welder_id"
                label="Welder (Optional)"
                value={welderId}
                onChange={(e) => setWelderId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {refs.welders.map((welder) => (
                  <option key={welder.id} value={welder.id}>
                    {welder.welder_code} — {welder.name}
                    {welder.is_active ? '' : ' (Inactive)'}
                  </option>
                ))}
              </FormSelect>

              <FormSelect
                id="joint_machine_id"
                label="Welding Machine (Optional)"
                value={machineId}
                onChange={(e) => setMachineId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {refs.machines.map((machine) => (
                  <option key={machine.id} value={machine.id}>
                    {machine.machine_code} — {machine.make} {machine.model}
                    {machine.is_active ? '' : ' (Inactive)'}
                  </option>
                ))}
              </FormSelect>

              {modalMode === 'edit' && editingJoint ? (
                <FormSelect
                  id="joint_status"
                  label="Lifecycle Status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as JointStatus)}
                >
                  {NEXT_TRANSITIONS[editingJoint.status].map((next) => (
                    <option key={next} value={next}>
                      {next}
                    </option>
                  ))}
                </FormSelect>
              ) : null}
            </div>

            {modalMode === 'edit' && status === 'ACCEPTED' ? (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3">
                <FormInput
                  id="joint_accepted_by"
                  label="Inspector Identifier (Required for ACCEPTED)"
                  value={acceptedBy}
                  onChange={(e) => setAcceptedBy(e.target.value)}
                  placeholder="e.g. QA-Inspector-04"
                  required
                  maxLength={120}
                />
              </div>
            ) : null}

            <FormTextarea
              id="joint_notes"
              label="Joint Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />

            <div className="flex justify-end gap-2 border-t border-canvas-border pt-4">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-md border border-canvas-border px-4 py-2 text-xs font-semibold text-graphite-700 hover:bg-canvas"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-md bg-graphite px-4 py-2 text-xs font-semibold text-white transition hover:bg-graphite-800 disabled:opacity-50"
              >
                {submitting
                  ? 'Saving...'
                  : modalMode === 'create'
                    ? 'Create Joint'
                    : 'Update Joint'}
              </button>
            </div>
          </form>
        </ModalDialog>
      ) : null}
    </div>
  );
}
