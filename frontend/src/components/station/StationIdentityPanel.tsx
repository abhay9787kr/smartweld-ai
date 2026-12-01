import { StatusBadge } from '../common/StatusBadge';
import type { Welder, WeldingStation } from '../../types/registry';

interface StationIdentityPanelProps {
  stations: WeldingStation[];
  welders: Welder[];
  selectedStationId: string;
  selectedWelderId: string;
  onSelectStation: (stationId: string) => void;
  onSelectWelder: (welderId: string) => void;
  loading: boolean;
  disabledSelection: boolean;
}

export function StationIdentityPanel({
  stations,
  welders,
  selectedStationId,
  selectedWelderId,
  onSelectStation,
  onSelectWelder,
  loading,
  disabledSelection,
}: StationIdentityPanelProps) {
  const selectedStation =
    stations.find((s) => s.id === selectedStationId) ?? null;
  const activeWelders = welders.filter((w) => w.is_active);
  const inactiveCount = welders.length - activeWelders.length;
  const selectedWelder =
    welders.find((w) => w.id === selectedWelderId) ?? null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. Station Identification */}
      <section
        aria-labelledby="station-ident-heading"
        className="rounded-lg border-2 border-graphite-800 bg-graphite p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-graphite-800 pb-4">
          <div>
            <h2
              id="station-ident-heading"
              className="text-base font-bold uppercase tracking-wide text-white sm:text-lg"
            >
              1. Station Identification
            </h2>
            <p className="text-xs text-slate-300">
              Select a registered workstation (no physical hardware connected)
            </p>
          </div>
          <StatusBadge
            tone="not_implemented"
            label="Hardware Not Connected"
            darkSurface
          />
        </div>

        {loading && stations.length === 0 ? (
          <p className="mt-4 text-sm text-slate-300">
            Loading registered stations...
          </p>
        ) : stations.length === 0 ? (
          <div className="mt-4 rounded-md border border-graphite-700 bg-graphite-950 p-4 text-sm text-slate-300">
            No welding stations are registered in PostgreSQL yet. Register a
            station in Central Office first.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="station-select"
                className="block text-xs font-bold uppercase tracking-wider text-slate-300"
              >
                Workstation
              </label>
              <select
                id="station-select"
                value={selectedStationId}
                disabled={disabledSelection}
                onChange={(e) => onSelectStation(e.target.value)}
                className="mt-2 min-h-[52px] w-full rounded-md border-2 border-graphite-700 bg-graphite-950 px-3.5 font-mono text-base font-semibold text-white focus:border-lime focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">-- Select Station --</option>
                {stations.map((station) => (
                  <option key={station.id} value={station.id}>
                    {station.station_code} — {station.name} (
                    {station.is_enabled ? 'Enabled' : 'Disabled'})
                  </option>
                ))}
              </select>
            </div>

            {selectedStation ? (
              <dl className="grid grid-cols-1 gap-3 rounded-md border border-graphite-700 bg-graphite-950 p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] font-bold uppercase text-slate-400">
                    Code & Name
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-lime">
                    {selectedStation.station_code} • {selectedStation.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase text-slate-400">
                    Location
                  </dt>
                  <dd className="mt-1 text-sm text-white">
                    {selectedStation.location}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase text-slate-400">
                    Admin Status
                  </dt>
                  <dd className="mt-1">
                    <StatusBadge
                      tone={selectedStation.is_enabled ? 'info' : 'disconnected'}
                      label={selectedStation.is_enabled ? 'Enabled' : 'Disabled'}
                      darkSurface
                    />
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase text-slate-400">
                    Heartbeat
                  </dt>
                  <dd className="mt-1 text-xs text-amber-200">
                    {selectedStation.last_seen_at
                      ? new Date(selectedStation.last_seen_at).toLocaleString()
                      : 'No heartbeat (Hardware not connected)'}
                  </dd>
                </div>
              </dl>
            ) : null}

            {selectedStation && !selectedStation.is_enabled ? (
              <p
                role="alert"
                className="rounded-md border border-red-500/60 bg-red-500/15 px-3.5 py-2.5 text-xs font-medium text-red-200"
              >
                This station is administratively disabled and cannot start
                welding jobs.
              </p>
            ) : null}
          </div>
        )}
      </section>

      {/* 2. Welder Identification */}
      <section
        aria-labelledby="welder-ident-heading"
        className="rounded-lg border-2 border-graphite-800 bg-graphite p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-graphite-800 pb-4">
          <div>
            <h2
              id="welder-ident-heading"
              className="text-base font-bold uppercase tracking-wide text-white sm:text-lg"
            >
              2. Welder Identification
            </h2>
            <p className="text-xs text-slate-300">
              Operator selection only (not authenticated identity verification)
            </p>
          </div>
          {inactiveCount > 0 ? (
            <span className="font-mono text-[11px] text-slate-400">
              {inactiveCount} inactive hidden
            </span>
          ) : null}
        </div>

        {loading && welders.length === 0 ? (
          <p className="mt-4 text-sm text-slate-300">
            Loading active welders...
          </p>
        ) : activeWelders.length === 0 ? (
          <div className="mt-4 rounded-md border border-graphite-700 bg-graphite-950 p-4 text-sm text-slate-300">
            No active certified welders available in PostgreSQL. Register or
            activate a welder in Central Office first.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="welder-select"
                className="block text-xs font-bold uppercase tracking-wider text-slate-300"
              >
                Welder Operator
              </label>
              <select
                id="welder-select"
                value={selectedWelderId}
                disabled={disabledSelection}
                onChange={(e) => onSelectWelder(e.target.value)}
                className="mt-2 min-h-[52px] w-full rounded-md border-2 border-graphite-700 bg-graphite-950 px-3.5 font-mono text-base font-semibold text-white focus:border-teal focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">-- Select Welder --</option>
                {activeWelders.map((welder) => (
                  <option key={welder.id} value={welder.id}>
                    {welder.welder_code} — {welder.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedWelder ? (
              <dl className="grid grid-cols-1 gap-3 rounded-md border border-graphite-700 bg-graphite-950 p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] font-bold uppercase text-slate-400">
                    Operator
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-teal">
                    {selectedWelder.welder_code} • {selectedWelder.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase text-slate-400">
                    Qualification Ref
                  </dt>
                  <dd className="mt-1 font-mono text-sm text-white">
                    {selectedWelder.qualification_reference ?? 'Not specified'}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-bold uppercase text-slate-400">
                    Qualification Details
                  </dt>
                  <dd className="mt-1 text-xs text-slate-300">
                    {selectedWelder.qualification_details ??
                      'No qualification notes recorded.'}
                  </dd>
                </div>
              </dl>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
