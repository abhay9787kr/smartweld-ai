import { Link, Outlet, useParams } from 'react-router-dom';
import {
  BackendStatusIndicator,
  useBackendHealth,
} from '../components/common/BackendStatusIndicator';

export function StationLayout() {
  const { stationId } = useParams<{ stationId?: string }>();
  const resolvedStationId = (stationId ?? 'demo').toUpperCase();
  const { snapshot, isRefreshing, refresh } = useBackendHealth();

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="border-b-2 border-amber-400/70 bg-zinc-950 px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg border-2 border-amber-400 bg-amber-400 font-mono text-base font-extrabold text-black">
              SW
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-wide text-white sm:text-xl">
                  SMARTWELD UNIT • {resolvedStationId}
                </h1>
                <span className="rounded border border-amber-400/80 bg-amber-400/15 px-2 py-0.5 font-mono text-xs font-bold uppercase text-amber-300">
                  Phase 1 Shell
                </span>
              </div>
              <p className="text-sm text-zinc-300">
                Welder Shop-Floor Terminal • Team Vaidyax
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <BackendStatusIndicator
              snapshot={snapshot}
              isRefreshing={isRefreshing}
              onRefresh={() => void refresh()}
              highContrast
            />
            <Link
              to="/office"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border-2 border-zinc-600 bg-zinc-900 px-4 text-sm font-bold text-white transition hover:border-white hover:bg-zinc-800"
            >
              Central Office →
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <Outlet context={{ snapshot, resolvedStationId }} />
      </main>
    </div>
  );
}
