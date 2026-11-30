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
        darkSurface={highContrast}
        livePulse={snapshot.state === 'ready'}
      />
      <button
        type="button"
        onClick={onRefresh}
        disabled={isRefreshing}
        aria-label="Refresh backend connection status"
        className={`inline-flex items-center justify-center rounded-md border transition disabled:opacity-50 ${
          highContrast
            ? 'min-h-[44px] min-w-[44px] border-2 border-graphite-700 bg-graphite-800 px-3 text-white hover:border-teal'
            : 'h-8 w-8 border-canvas-border bg-white text-graphite-700 hover:border-graphite-600 hover:bg-canvas-subtle'
        }`}
      >
        <RefreshIcon
          className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
        />
      </button>
    </div>
  );
}
