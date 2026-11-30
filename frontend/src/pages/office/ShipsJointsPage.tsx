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
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Ships and Joints views"
        className="inline-flex rounded-xl border border-industrial-800 bg-industrial-900 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ships'}
          onClick={() => setActiveTab('ships')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'ships'
              ? 'bg-amber-500 text-industrial-950'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          Ship Management
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'joints'}
          onClick={() => setActiveTab('joints')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'joints'
              ? 'bg-amber-500 text-industrial-950'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          Weld Joint Management
        </button>
      </div>

      {activeTab === 'ships' ? <ShipManager /> : <JointManager />}
    </div>
  );
}
