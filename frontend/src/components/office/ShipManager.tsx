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
  statusToneForShip,
} from './RegistryPrimitives';
import {
  createShip,
  listJoints,
  listShips,
  updateShip,
} from '../../services/registryService';
import type { Ship, ShipStatus, WeldJoint } from '../../types/registry';

const PAGE_LIMIT = 10;
const SHIP_STATUSES: ShipStatus[] = ['PLANNED', 'ACTIVE', 'COMPLETED', 'ARCHIVED'];

export function ShipManager() {
  const [ships, setShips] = useState<Ship[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ShipStatus | ''>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detailShip, setDetailShip] = useState<Ship | null>(null);
  const [detailJoints, setDetailJoints] = useState<WeldJoint[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingShip, setEditingShip] = useState<Ship | null>(null);
  const [shipCode, setShipCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ShipStatus>('ACTIVE');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadShips = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await listShips({
        limit: PAGE_LIMIT,
        offset,
        status: statusFilter || undefined,
      });
      setShips(page.items);
      setTotal(page.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load ships.');
    } finally {
      setLoading(false);
    }
  }, [offset, statusFilter]);

  useEffect(() => {
    void loadShips();
  }, [loadShips]);

  const filteredShips = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return ships;
    }
    return ships.filter(
      (s) =>
        s.ship_code.toLowerCase().includes(query) ||
        s.name.toLowerCase().includes(query) ||
        (s.project_description ?? '').toLowerCase().includes(query),
    );
  }, [ships, search]);

  const openDetailModal = async (ship: Ship) => {
    setDetailShip(ship);
    setDetailJoints([]);
    setDetailLoading(true);
    try {
      const jointsPage = await listJoints({
        ship_id: ship.id,
        limit: 20,
        offset: 0,
      });
      setDetailJoints(jointsPage.items);
    } catch {
      setDetailJoints([]);
    } finally {
      setDetailLoading(false);
    }
  };

  const openCreateModal = () => {
    setModalMode('create');
    setEditingShip(null);
    setShipCode('');
    setName('');
    setDescription('');
    setStatus('ACTIVE');
    setFormError(null);
  };

  const openEditModal = (ship: Ship) => {
    setModalMode('edit');
    setEditingShip(ship);
    setShipCode(ship.ship_code);
    setName(ship.name);
    setDescription(ship.project_description ?? '');
    setStatus(ship.status);
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      if (modalMode === 'create') {
        await createShip({
          ship_code: shipCode.trim(),
          name: name.trim(),
          project_description: description.trim() || null,
          status,
        });
        setOffset(0);
      } else if (modalMode === 'edit' && editingShip) {
        await updateShip(editingShip.id, {
          name: name.trim(),
          project_description: description.trim() || null,
          status,
        });
      }
      setModalMode(null);
      await loadShips();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save ship.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {error ? (
        <ErrorStateBanner message={error} onRetry={() => void loadShips()} />
      ) : null}

      <SectionPanel
        title="Ship / Vessel Projects"
        subtitle={`${total} ship${total === 1 ? '' : 's'} matching filter`}
        actions={
          <>
            <SearchFilterInput
              value={search}
              onChange={setSearch}
              placeholder="Filter code, vessel name..."
              ariaLabel="Filter ships"
            />
            <select
              aria-label="Filter ships by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as ShipStatus | '');
                setOffset(0);
              }}
              className="rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs text-graphite focus:border-graphite focus:outline-none"
            >
              <option value="">All Statuses</option>
              {SHIP_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-md bg-graphite px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-graphite-800"
            >
              <PlusIcon className="h-3.5 w-3.5 text-lime" />
              <span>Create Ship</span>
            </button>
          </>
        }
      >
        {loading && ships.length === 0 ? (
          <LoadingStatePanel label="Loading registered ships..." />
        ) : filteredShips.length === 0 ? (
          <EmptyStateCard
            title={ships.length === 0 ? 'No Ships Registered' : 'No Matching Ships'}
            description={
              ships.length === 0
                ? 'Register a ship or hull project before adding structural weld joints.'
                : 'Adjust your search query or status filter.'
            }
            phaseNote={ships.length === 0 ? 'Empty Registry' : 'No Matches'}
            icon={<ShipJointIcon className="h-5 w-5" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-canvas-border text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="pb-3 pr-4">Ship Code</th>
                    <th className="pb-3 pr-4">Name & Description</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4">Created</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-canvas-border">
                  {filteredShips.map((ship) => (
                    <tr key={ship.id} className="hover:bg-canvas/60">
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-graphite">
                        {ship.ship_code}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-graphite">{ship.name}</p>
                        {ship.project_description ? (
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                            {ship.project_description}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge
                          tone={statusToneForShip(ship.status)}
                          label={ship.status}
                        />
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-500 tabular-nums">
                        {formatDateTime(ship.created_at)}
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => void openDetailModal(ship)}
                            className="rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs font-medium text-graphite transition hover:border-graphite-600 hover:bg-canvas"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(ship)}
                            className="rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs font-medium text-graphite transition hover:border-graphite-600 hover:bg-canvas"
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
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

      {detailShip ? (
        <ModalDialog
          title={`Ship • ${detailShip.ship_code}`}
          subtitle={detailShip.name}
          onClose={() => setDetailShip(null)}
        >
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge
                tone={statusToneForShip(detailShip.status)}
                label={detailShip.status}
              />
              <span className="font-mono text-xs text-slate-500">
                ID: {detailShip.id}
              </span>
            </div>

            <div className="rounded-md border border-canvas-border bg-canvas/50 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">
                Project Description
              </p>
              <p className="mt-1 text-graphite-700">
                {detailShip.project_description ?? 'No description provided.'}
              </p>
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-md border border-canvas-border bg-canvas/50 p-3">
                <dt className="text-[11px] font-semibold uppercase text-slate-500">
                  Created At
                </dt>
                <dd className="mt-1 font-mono text-xs text-graphite tabular-nums">
                  {formatDateTime(detailShip.created_at)}
                </dd>
              </div>
              <div className="rounded-md border border-canvas-border bg-canvas/50 p-3">
                <dt className="text-[11px] font-semibold uppercase text-slate-500">
                  Updated At
                </dt>
                <dd className="mt-1 font-mono text-xs text-graphite tabular-nums">
                  {formatDateTime(detailShip.updated_at)}
                </dd>
              </div>
            </dl>

            <div>
              <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Registered Joints for This Ship
              </h4>
              {detailLoading ? (
                <LoadingStatePanel label="Loading ship joints..." />
              ) : detailJoints.length === 0 ? (
                <p className="rounded-md border border-canvas-border bg-canvas/50 p-3 text-xs text-slate-500">
                  No weld joints registered for this ship yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-md border border-canvas-border">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-canvas-border bg-canvas text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Joint Code</th>
                        <th className="px-3 py-2">Location</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-canvas-border">
                      {detailJoints.map((joint) => (
                        <tr key={joint.id}>
                          <td className="px-3 py-2 font-mono font-medium text-teal-ink">
                            {joint.joint_code}
                          </td>
                          <td className="px-3 py-2 text-graphite-700">
                            {joint.location}
                          </td>
                          <td className="px-3 py-2">
                            <StatusBadge
                              tone={statusToneForJoint(joint.status)}
                              label={joint.status}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </ModalDialog>
      ) : null}

      {modalMode ? (
        <ModalDialog
          title={
            modalMode === 'create'
              ? 'Register New Ship'
              : `Edit Ship • ${editingShip?.ship_code ?? ''}`
          }
          subtitle="Use ARCHIVED status to retire a vessel while preserving traceability."
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {formError ? <ErrorStateBanner message={formError} /> : null}

            <FormInput
              id="ship_code"
              label="Ship Code"
              value={shipCode}
              onChange={(e) => setShipCode(e.target.value)}
              placeholder="e.g. HULL-101"
              required
              disabled={modalMode === 'edit'}
              maxLength={64}
            />
            <FormInput
              id="ship_name"
              label="Ship Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Coastal Patrol Vessel 101"
              required
              maxLength={200}
            />
            <FormTextarea
              id="ship_description"
              label="Project Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Hull blocks, classification society, or project notes..."
              rows={3}
            />
            <FormSelect
              id="ship_status"
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ShipStatus)}
            >
              {SHIP_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </FormSelect>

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
                    ? 'Create Ship'
                    : 'Save Changes'}
              </button>
            </div>
          </form>
        </ModalDialog>
      ) : null}
    </div>
  );
}
