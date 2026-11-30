import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import { ShipJointIcon } from '../../components/common/Icons';

export function ShipsJointsPage() {
  return (
    <EmptyStateCard
      title="No Ships or Weld Joints Registered"
      description="Ship hulls, structural blocks, and individual weld joint specifications have not been persisted yet. Relational schema tables and joint assignment workflows will be added in the next phase."
      phaseNote="Empty Joint Registry"
      icon={<ShipJointIcon className="h-5 w-5" />}
    />
  );
}
