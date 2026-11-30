import { useOutletContext } from 'react-router-dom';
import { StatusBadge } from '../../components/common/StatusBadge';
import { getApiBaseUrl } from '../../services/apiClient';
import type { BackendHealthSnapshot } from '../../types/health';

interface OfficeOutletContext {
  snapshot: BackendHealthSnapshot;
}

export function SettingsPage() {
  const { snapshot } = useOutletContext<OfficeOutletContext>();

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-industrial-700/80 bg-industrial-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-industrial-800 pb-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Central Server Configuration
            </h2>
            <p className="text-xs text-slate-400">
              Runtime endpoints configured via frontend environment variables
            </p>
          </div>
          <StatusBadge tone="neutral" label="Phase 1 Read-Only" />
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-lg border border-industrial-800 bg-industrial-950/70 p-4">
            <dt className="text-xs uppercase tracking-wider text-slate-400">
              API Base URL
            </dt>
            <dd className="mt-1 break-all font-mono text-slate-100">
              {getApiBaseUrl()}
            </dd>
          </div>
          <div className="rounded-lg border border-industrial-800 bg-industrial-950/70 p-4">
            <dt className="text-xs uppercase tracking-wider text-slate-400">
              Environment Mode
            </dt>
            <dd className="mt-1 font-mono text-slate-100">
              {snapshot.liveness?.environment ?? 'Unavailable (API offline)'}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-industrial-700/80 bg-industrial-900 p-6">
        <h2 className="text-base font-semibold text-white">
          Phase 1 Scope & Architectural Boundaries
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-300">
          <li>
            Centralized FastAPI office server with PostgreSQL readiness probes
            and OpenAPI documentation.
          </li>
          <li>
            Hardware drivers, PLC/sensor acquisition, and machine control are
            not implemented in Phase 1.
          </li>
          <li>
            AI weld defect classification and image upload storage are not
            implemented in Phase 1.
          </li>
        </ul>
      </section>
    </div>
  );
}
