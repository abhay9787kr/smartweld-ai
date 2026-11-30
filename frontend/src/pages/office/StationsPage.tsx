import { useCallback, useEffect, useState, type FormEvent } from 'react';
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
      const page = await listStations({ limit: PAGE_LIMIT, offset });
      setStations(page.items);
      setTotal(page.total);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load welding stations.',
      );
    } finally {
      setLoading(false);
    }
  }, [offset]);

  useEffect(() => {
    void loadStations();
  }, [loadStations]);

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
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
        Workstation registration records administrative configuration only. A
        station is never marked connected unless a genuine heartbeat timestamp
        exists in <span className="font-mono">last_seen_at</span>.
      </div>

      {error ? (
        <ErrorStateBanner message={error} onRetry={() => void loadStations()} />
      ) : null}

      <SectionPanel
        title="Welding Stations Registry"
        subtitle={`${total} registered workstation${total === 1 ? '' : 's'}`}
        actions={
          <>
            <Link
              to="/station/demo"
              className="inline-flex items-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
            >
              Demo Terminal →
            </Link>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-industrial-950 transition hover:bg-amber-400"
            >
              <PlusIcon className="h-4 w-4" />
              <span>Register Station</span>
            </button>
          </>
        }
      >
        {loading && stations.length === 0 ? (
          <LoadingStatePanel label="Loading registered welding stations..." />
        ) : stations.length === 0 ? (
          <EmptyStateCard
            title="0 Welding Stations Registered"
            description="Register shop-floor welding stations here so weld joints can be assigned to bays and workstations. Registered units start without a heartbeat until edge telemetry is connected."
            phaseNote="Empty Registry"
            icon={<StationIcon className="h-5 w-5" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-industrial-800 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="pb-3 pr-4">Station Code</th>
                    <th className="pb-3 pr-4">Name</th>
                    <th className="pb-3 pr-4">Location</th>
                    <th className="pb-3 pr-4">Admin State</th>
                    <th className="pb-3 pr-4">Connection / Heartbeat</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-industrial-800/70">
                  {stations.map((station) => (
                    <tr key={station.id}>
                      <td className="py-3 pr-4 font-mono text-xs text-amber-300">
                        {station.station_code}
                      </td>
                      <td className="py-3 pr-4 font-medium text-white">
                        {station.name}
                      </td>
                      <td className="py-3 pr-4 text-slate-300">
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
                            <StatusBadge tone="connected" label="Heartbeat Recorded" />
                            <p className="font-mono text-[11px] text-slate-400">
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
                          className="rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500"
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
            <label className="flex items-center gap-2.5 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={isEnabled}
                onChange={(e) => setIsEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-industrial-700 bg-industrial-950 text-amber-500 focus:ring-amber-400"
              />
              <span>Station administratively enabled</span>
            </label>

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
