import { useEffect, useState } from 'react';
import { JointManager } from '../../components/office/JointManager';
import { ShipManager } from '../../components/office/ShipManager';

interface ShipsJointsPageProps {
  initialTab?: 'ships' | 'joints';
}

export function ShipsJointsPage({ initialTab = 'ships' }: ShipsJointsPageProps) {
  const [activeTab, setActiveTab] = useState<'ships' | 'joints'>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Ships and Joints views"
        className="inline-flex rounded-lg border border-canvas-border bg-white p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ships'}
          onClick={() => setActiveTab('ships')}
          className={`rounded-md px-4 py-1.5 text-xs font-semibold transition ${
            activeTab === 'ships'
              ? 'bg-graphite text-white'
              : 'text-graphite-600 hover:text-graphite'
          }`}
        >
          Ship Management
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'joints'}
          onClick={() => setActiveTab('joints')}
          className={`rounded-md px-4 py-1.5 text-xs font-semibold transition ${
            activeTab === 'joints'
              ? 'bg-graphite text-white'
              : 'text-graphite-600 hover:text-graphite'
          }`}
        >
          Weld Joint Management
        </button>
      </div>

      {activeTab === 'ships' ? <ShipManager /> : <JointManager />}
    </div>
  );
}
