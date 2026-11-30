import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import { ReportsIcon } from '../../components/common/Icons';

export function ReportsPage() {
  return (
    <EmptyStateCard
      title="No Quality Reports Generated"
      description="Compliance summaries, defect distribution charts, and exportable hull inspection dossiers require real recorded jobs and inspection decisions, which are out of scope for Phase 1."
      phaseNote="No Incoming Data"
      icon={<ReportsIcon className="h-5 w-5" />}
    />
  );
}
