import { useOutletContext } from 'react-router-dom';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SectionPanel } from '../../components/office/RegistryPrimitives';
import { getApiBaseUrl } from '../../services/apiClient';
import type { BackendHealthSnapshot } from '../../types/health';

interface OfficeOutletContext {
  snapshot: BackendHealthSnapshot;
}

const CAPABILITY_MATRIX = [
  {
    module: 'Core Registry & PostgreSQL API',
    status: 'connected' as const,
    label: 'Active',
    detail: 'Ships, stations, welders, machines, WPS, and weld joints backed by Alembic & PostgreSQL.',
  },
  {
    module: 'Station Heartbeats & Sensor Drivers',
    status: 'not_implemented' as const,
    label: 'Not Implemented',
    detail: 'Hardware telemetry ingestion is pending; registered stations accurately report no heartbeat.',
  },
  {
    module: 'AI Weld Defect Inspection',
    status: 'not_implemented' as const,
    label: 'Not Implemented',
    detail: 'Computer-vision inference and photo upload storage are not yet connected.',
  },
  {
    module: 'Welding Machine Start / Stop Control',
    status: 'neutral' as const,
    label: 'Excluded by Scope',
    detail: 'Direct machine actuation is intentionally excluded for shop-floor safety.',
  },
];

export function SettingsPage() {
  const { snapshot } = useOutletContext<OfficeOutletContext>();

  return (
    <div className="space-y-6">
      <SectionPanel
        title="Central Server Configuration"
        subtitle="Runtime endpoints configured via frontend environment variables"
        actions={<StatusBadge tone="neutral" label="Read-Only Runtime View" />}
      >
        <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div className="rounded-md border border-canvas-border bg-canvas/50 p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              API Base URL
            </dt>
            <dd className="mt-1 break-all font-mono text-xs font-medium text-graphite">
              {getApiBaseUrl()}
            </dd>
          </div>
          <div className="rounded-md border border-canvas-border bg-canvas/50 p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Backend Environment
            </dt>
            <dd className="mt-1 font-mono text-xs font-medium text-graphite">
              {snapshot.liveness?.environment ?? 'Unavailable (API offline)'}
            </dd>
          </div>
          <div className="rounded-md border border-canvas-border bg-canvas/50 p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Database Readiness
            </dt>
            <dd className="mt-1 font-mono text-xs font-medium text-graphite">
              {snapshot.readiness?.database ?? 'Unknown'}
            </dd>
          </div>
        </dl>
      </SectionPanel>

      <SectionPanel
        title="Platform Capability Matrix"
        subtitle="Honest boundary status across SmartWeld AI subsystems"
      >
        <div className="divide-y divide-canvas-border">
          {CAPABILITY_MATRIX.map((row) => (
            <div
              key={row.module}
              className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
            >
              <div>
                <p className="text-sm font-medium text-graphite">{row.module}</p>
                <p className="mt-0.5 text-xs text-slate-500">{row.detail}</p>
              </div>
              <StatusBadge tone={row.status} label={row.label} />
            </div>
          ))}
        </div>
      </SectionPanel>
    </div>
  );
}
