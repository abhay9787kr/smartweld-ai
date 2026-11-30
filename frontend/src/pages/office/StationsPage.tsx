import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import { PlusIcon, StationIcon } from '../../components/common/Icons';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ErrorStateBanner,
  FormInput,
  LoadingStatePanel,
  ModalDialog,
  PaginationBar,
  SearchFilterInput,
  SectionPanel,
  formatDateTime,
} from '../../components/office/RegistryPrimitives';
import {
  createStation,
  listStations,
  updateStation,
} from '../../services/registryService';
import type { WeldingStation } from '../../types/registry';

const PAGE_LIMIT = 10;

export function StationsPage() {
  const [stations, setStations] = useState<WeldingStation[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState('');
  const [enabledFilter, setEnabledFilter] = useState<'all' | 'enabled' | 'disabled'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingStation, setEditingStation] = useState<WeldingStation | null>(null);
  const [stationCode, setStationCode] = useState('');
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [isEnabled, setIsEnabled] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadStations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await listStations({
        limit: PAGE_LIMIT,
        offset,
        is_enabled:
          enabledFilter === 'all' ? undefined : enabledFilter === 'enabled',
      });
      setStations(page.items);
      setTotal(page.total);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load welding stations.',
      );
    } finally {
      setLoading(false);
    }
  }, [offset, enabledFilter]);

  useEffect(() => {
    void loadStations();
  }, [loadStations]);

  const filteredStations = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return stations;
    }
    return stations.filter(
      (s) =>
        s.station_code.toLowerCase().includes(query) ||
        s.name.toLowerCase().includes(query) ||
        s.location.toLowerCase().includes(query),
    );
  }, [stations, search]);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingStation(null);
    setStationCode('');
    setName('');
    setLocation('');
    setIsEnabled(true);
    setFormError(null);
  };

  const openEditModal = (station: WeldingStation) => {
    setModalMode('edit');
    setEditingStation(station);
    setStationCode(station.station_code);
    setName(station.name);
    setLocation(station.location);
    setIsEnabled(station.is_enabled);
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      if (modalMode === 'create') {
        await createStation({
          station_code: stationCode.trim(),
          name: name.trim(),
          location: location.trim(),
          is_enabled: isEnabled,
        });
        setOffset(0);
      } else if (modalMode === 'edit' && editingStation) {
        await updateStation(editingStation.id, {
          name: name.trim(),
          location: location.trim(),
          is_enabled: isEnabled,
        });
      }
      setModalMode(null);
      await loadStations();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save station.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        <p>
          Station registration stores administrative topology only. No station
          is marked connected unless an authentic heartbeat exists in{' '}
          <span className="font-mono font-semibold">last_seen_at</span>.
        </p>
        <Link
          to="/station/demo"
          className="font-semibold text-graphite underline decoration-amber-400 underline-offset-2 hover:text-teal-ink"
        >
          Open Operator Terminal →
        </Link>
      </div>

      {error ? (
        <ErrorStateBanner message={error} onRetry={() => void loadStations()} />
      ) : null}

      <SectionPanel
        title="Welding Stations Registry"
        subtitle={`${total} registered workstation${total === 1 ? '' : 's'}`}
        actions={
          <>
            <SearchFilterInput
              value={search}
              onChange={setSearch}
              placeholder="Filter code, name, bay..."
              ariaLabel="Filter stations"
            />
            <select
              aria-label="Filter stations by enabled state"
              value={enabledFilter}
              onChange={(e) => {
                setEnabledFilter(e.target.value as 'all' | 'enabled' | 'disabled');
                setOffset(0);
              }}
              className="rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs text-graphite focus:border-graphite focus:outline-none"
            >
              <option value="all">All States</option>
              <option value="enabled">Enabled Only</option>
              <option value="disabled">Disabled Only</option>
            </select>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-md bg-graphite px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-graphite-800"
            >
              <PlusIcon className="h-3.5 w-3.5 text-lime" />
              <span>Register Station</span>
            </button>
          </>
        }
      >
        {loading && stations.length === 0 ? (
          <LoadingStatePanel label="Loading registered welding stations..." />
        ) : filteredStations.length === 0 ? (
          <EmptyStateCard
            title={
              stations.length === 0
                ? '0 Welding Stations Registered'
                : 'No Matching Stations'
            }
            description={
              stations.length === 0
                ? 'Register shop-floor welding stations here so weld joints can be assigned to bays and workstations.'
                : 'Adjust your search query or enabled-state filter.'
            }
            phaseNote={stations.length === 0 ? 'Empty Registry' : 'No Matches'}
            icon={<StationIcon className="h-5 w-5" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-canvas-border text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="pb-3 pr-4">Station Code</th>
                    <th className="pb-3 pr-4">Name</th>
                    <th className="pb-3 pr-4">Location</th>
                    <th className="pb-3 pr-4">Admin State</th>
                    <th className="pb-3 pr-4">Connection / Heartbeat</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-canvas-border">
                  {filteredStations.map((station) => (
                    <tr key={station.id} className="hover:bg-canvas/60">
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-graphite">
                        {station.station_code}
                      </td>
                      <td className="py-3 pr-4 font-medium text-graphite">
                        {station.name}
                      </td>
                      <td className="py-3 pr-4 text-graphite-600">
                        {station.location}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge
                          tone={station.is_enabled ? 'info' : 'neutral'}
                          label={station.is_enabled ? 'Enabled' : 'Disabled'}
                        />
                      </td>
                      <td className="py-3 pr-4">
                        {station.last_seen_at ? (
                          <div className="space-y-1">
                            <StatusBadge
                              tone="connected"
                              label="Heartbeat Recorded"
                              livePulse
                            />
                            <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                              {formatDateTime(station.last_seen_at)}
                            </p>
                          </div>
                        ) : (
                          <StatusBadge
                            tone="not_implemented"
                            label="No Heartbeat (Offline)"
                          />
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEditModal(station)}
                          className="rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs font-medium text-graphite transition hover:border-graphite-600 hover:bg-canvas"
                        >
                          Edit
                        </button>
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

      {modalMode ? (
        <ModalDialog
          title={
            modalMode === 'create'
              ? 'Register Welding Station'
              : `Edit Station • ${editingStation?.station_code ?? ''}`
          }
          subtitle="Administrative station record (last_seen_at remains null until a real heartbeat arrives)."
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {formError ? <ErrorStateBanner message={formError} /> : null}

            <FormInput
              id="station_code"
              label="Station Code"
              value={stationCode}
              onChange={(e) => setStationCode(e.target.value)}
              placeholder="e.g. STN-BAY1-01"
              required
              disabled={modalMode === 'edit'}
              maxLength={64}
            />
            <FormInput
              id="station_name"
              label="Station Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Bay 1 Gantry Station"
              required
              maxLength={200}
            />
            <FormInput
              id="station_location"
              label="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Dry Dock Bay 1"
              required
              maxLength={200}
            />
            <label className="flex items-center gap-2.5 text-sm text-graphite-700">
              <input
                type="checkbox"
                checked={isEnabled}
                onChange={(e) => setIsEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-canvas-strong text-graphite focus:ring-teal"
              />
              <span>Station administratively enabled</span>
            </label>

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
                    ? 'Register Station'
                    : 'Save Changes'}
              </button>
            </div>
          </form>
        </ModalDialog>
      ) : null}
    </div>
  );
}
