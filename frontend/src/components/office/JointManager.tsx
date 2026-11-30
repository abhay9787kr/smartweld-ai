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
    // Only display ACCEPTED when inspector-controlled acceptance is recorded.
    if (joint.status === 'ACCEPTED' && joint.accepted_by) {
      return (
        <div className="space-y-1">
          <StatusBadge tone="connected" label="ACCEPTED" />
          <p className="text-[11px] text-slate-400">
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
        subtitle={`${total} weld joint${total === 1 ? '' : 's'} • New joints start in PLANNED; final acceptance is inspector-controlled`}
        actions={
          <>
            <select
              aria-label="Filter joints by ship"
              value={shipFilter}
              onChange={(e) => {
                setShipFilter(e.target.value);
                setOffset(0);
              }}
              className="rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-2 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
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
              className="rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-2 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-industrial-950 transition hover:bg-amber-400"
            >
              <PlusIcon className="h-4 w-4" />
              <span>Create Joint</span>
            </button>
          </>
        }
      >
        {loading && joints.length === 0 ? (
          <LoadingStatePanel label="Loading weld joints..." />
        ) : joints.length === 0 ? (
          <EmptyStateCard
            title="No Weld Joints Registered"
            description="Create a weld joint by selecting an existing Ship, an active WPS, and optional Station, Welder, and Machine assignments."
            phaseNote="Empty Registry"
            icon={<ShipJointIcon className="h-5 w-5" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-industrial-800 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="pb-3 pr-4">Joint & Ship</th>
                    <th className="pb-3 pr-4">Location</th>
                    <th className="pb-3 pr-4">WPS</th>
                    <th className="pb-3 pr-4">Assignments</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-industrial-800/70">
                  {joints.map((joint) => {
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
                      <tr key={joint.id}>
                        <td className="py-3 pr-4">
                          <p className="font-mono text-xs text-cyan-300">
                            {joint.joint_code}
                          </p>
                          <p className="text-xs text-amber-300">
                            {ship ? `${ship.ship_code} (${ship.name})` : joint.ship_id}
                          </p>
                        </td>
                        <td className="py-3 pr-4 text-slate-200">
                          {joint.location}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate-200">
                          {wps ? `${wps.wps_code} ${wps.revision}` : joint.wps_id}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-300">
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
                              className="rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(joint)}
                              className="rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500"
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
              <span className="font-mono text-xs text-slate-400">
                ID: {detailJoint.id}
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-industrial-800 bg-industrial-950 p-3">
                <dt className="text-xs uppercase text-slate-400">Ship</dt>
                <dd className="mt-1 text-slate-100">
                  {shipMap.get(detailJoint.ship_id)?.ship_code ?? detailJoint.ship_id}
                </dd>
              </div>
              <div className="rounded-lg border border-industrial-800 bg-industrial-950 p-3">
                <dt className="text-xs uppercase text-slate-400">WPS</dt>
                <dd className="mt-1 font-mono text-slate-100">
                  {wpsMap.get(detailJoint.wps_id)?.wps_code ?? detailJoint.wps_id}
                </dd>
              </div>
              <div className="rounded-lg border border-industrial-800 bg-industrial-950 p-3">
                <dt className="text-xs uppercase text-slate-400">Station</dt>
                <dd className="mt-1 font-mono text-slate-100">
                  {detailJoint.station_id
                    ? stationMap.get(detailJoint.station_id)?.station_code ??
                      detailJoint.station_id
                    : 'Unassigned'}
                </dd>
              </div>
              <div className="rounded-lg border border-industrial-800 bg-industrial-950 p-3">
                <dt className="text-xs uppercase text-slate-400">Welder</dt>
                <dd className="mt-1 font-mono text-slate-100">
                  {detailJoint.welder_id
                    ? welderMap.get(detailJoint.welder_id)?.welder_code ??
                      detailJoint.welder_id
                    : 'Unassigned'}
                </dd>
              </div>
              <div className="rounded-lg border border-industrial-800 bg-industrial-950 p-3">
                <dt className="text-xs uppercase text-slate-400">Machine</dt>
                <dd className="mt-1 font-mono text-slate-100">
                  {detailJoint.machine_id
                    ? machineMap.get(detailJoint.machine_id)?.machine_code ??
                      detailJoint.machine_id
                    : 'Unassigned'}
                </dd>
              </div>
              <div className="rounded-lg border border-industrial-800 bg-industrial-950 p-3">
                <dt className="text-xs uppercase text-slate-400">
                  Inspector Acceptance
                </dt>
                <dd className="mt-1 text-xs text-slate-200">
                  {detailJoint.accepted_by
                    ? `${detailJoint.accepted_by} at ${formatDateTime(detailJoint.accepted_at)}`
                    : 'Not accepted by inspector'}
                </dd>
              </div>
            </dl>

            <div className="rounded-lg border border-industrial-800 bg-industrial-950 p-3">
              <p className="text-xs uppercase text-slate-400">Notes</p>
              <p className="mt-1 text-slate-200">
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
          subtitle="All foreign keys are validated by the Central Office Server."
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
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3">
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

            <div className="flex justify-end gap-2 border-t border-industrial-800 pt-4">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg border border-industrial-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-industrial-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-industrial-950 transition hover:bg-amber-400 disabled:opacity-50"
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
