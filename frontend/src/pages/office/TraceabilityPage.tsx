import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import { TraceabilityIcon } from '../../components/common/Icons';

export function TraceabilityPage() {
  return (
    <EmptyStateCard
      title="No Traceability Records Logged"
      description="No weld execution records, operator sign-offs, parameter logs, or post-weld photograph hashes exist yet. End-to-end joint traceability begins once workstation data ingestion is enabled."
      phaseNote="Audit Ledger Empty"
      icon={<TraceabilityIcon className="h-5 w-5" />}
    />
  );
}
