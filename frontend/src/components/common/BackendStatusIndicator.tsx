import { useCallback, useEffect, useState } from 'react';
import { fetchBackendHealthSnapshot } from '../../services/healthService';
import type { BackendHealthSnapshot } from '../../types/health';
import { RefreshIcon } from './Icons';
import { StatusBadge, type StatusTone } from './StatusBadge';

export function useBackendHealth(pollIntervalMs = 15000) {
  const [snapshot, setSnapshot] = useState<BackendHealthSnapshot>({
    state: 'checking',
    liveness: null,
    readiness: null,
    checkedAt: null,
    errorMessage: null,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    const next = await fetchBackendHealthSnapshot();
    setSnapshot(next);
    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    void refresh();
    const intervalId = window.setInterval(() => {
      void refresh();
    }, pollIntervalMs);

    return () => window.clearInterval(intervalId);
  }, [pollIntervalMs, refresh]);

  return { snapshot, isRefreshing, refresh };
}

interface BackendStatusIndicatorProps {
  snapshot: BackendHealthSnapshot;
  isRefreshing: boolean;
  onRefresh: () => void;
  highContrast?: boolean;
}

const STATE_CONFIG: Record<
  BackendHealthSnapshot['state'],
  { tone: StatusTone; label: string }
> = {
  checking: { tone: 'neutral', label: 'Checking Central API...' },
  ready: { tone: 'connected', label: 'Central API & DB Ready' },
  degraded: { tone: 'degraded', label: 'API Live • DB Disconnected' },
  unreachable: { tone: 'disconnected', label: 'Central API Unreachable' },
};

export function BackendStatusIndicator({
  snapshot,
  isRefreshing,
  onRefresh,
  highContrast = false,
}: BackendStatusIndicatorProps) {
  const config = STATE_CONFIG[snapshot.state];

  return (
    <div className="flex items-center gap-2">
      <StatusBadge
        tone={config.tone}
        label={config.label}
        highContrast={highContrast}
      />
      <button
        type="button"
        onClick={onRefresh}
        disabled={isRefreshing}
        aria-label="Refresh backend connection status"
        className={`inline-flex items-center justify-center rounded-lg border border-industrial-700 bg-industrial-800 text-slate-200 transition hover:border-slate-500 hover:bg-industrial-700 disabled:opacity-50 ${
          highContrast ? 'min-h-[44px] min-w-[44px] px-3' : 'h-8 w-8'
        }`}
      >
        <RefreshIcon
          className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
        />
      </button>
    </div>
  );
}
