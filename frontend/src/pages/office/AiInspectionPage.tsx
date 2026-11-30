import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import { InspectionIcon } from '../../components/common/Icons';

export function AiInspectionPage() {
  return (
    <EmptyStateCard
      title="AI Weld Inspection Not Yet Implemented"
      description="No computer-vision defect detection model, image upload storage, or automated pass/fail decision pipeline is active in Phase 1. No fabricated inspection accuracy or simulated results are displayed."
      phaseNote="Model Pipeline Pending"
      icon={<InspectionIcon className="h-5 w-5" />}
    />
  );
}
