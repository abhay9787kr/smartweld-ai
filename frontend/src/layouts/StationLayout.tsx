import { Link, Outlet, useParams } from 'react-router-dom';
import {
  BackendStatusIndicator,
  useBackendHealth,
} from '../components/common/BackendStatusIndicator';
import { ArrowRightIcon } from '../components/common/Icons';

export function StationLayout() {
  const { stationId } = useParams<{ stationId?: string }>();
  const resolvedStationId = (stationId ?? 'demo').toUpperCase();
  const { snapshot, isRefreshing, refresh } = useBackendHealth();

  return (
    <div className="min-h-screen bg-graphite-950 text-white">
      <header className="border-b-2 border-graphite-800 bg-graphite px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-lime font-mono text-base font-bold text-graphite">
              SW
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-mono text-lg font-bold tracking-wide text-white sm:text-xl">
                  UNIT • {resolvedStationId}
                </h1>
                <span className="rounded border border-teal/50 bg-teal/15 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-teal">
                  Operator Terminal
                </span>
              </div>
              <p className="text-xs text-slate-300 sm:text-sm">
                SmartWeld AI Shop-Floor Interface • Team Vaidyax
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
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border-2 border-graphite-700 bg-graphite-800 px-4 text-sm font-semibold text-white transition hover:border-teal hover:text-teal"
            >
              <span>Central Office</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="sw-page-enter mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <Outlet context={{ snapshot, resolvedStationId }} />
      </main>
    </div>
  );
}
