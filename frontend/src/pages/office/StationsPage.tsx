import { Link } from 'react-router-dom';
import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import { StationIcon } from '../../components/common/Icons';

export function StationsPage() {
  return (
    <div className="space-y-6">
      <EmptyStateCard
        title="0 Connected Welding Stations"
        description="No physical welding workstations or edge gateways are currently connected to the Central Office Server. Once station registration APIs and hardware adapters are implemented in Phase 2+, live unit status, heartbeat timestamps, and assigned weld jobs will appear here."
        phaseNote="No Stations Registered"
        icon={<StationIcon className="h-5 w-5" />}
        action={
          <Link
            to="/station/demo"
            className="inline-flex items-center rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
          >
            Preview Demo Welding Unit (/station/demo) →
          </Link>
        }
      />
    </div>
  );
}
