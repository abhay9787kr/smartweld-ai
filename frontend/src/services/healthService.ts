import { fetchJson } from './apiClient';
import type {
  BackendHealthSnapshot,
  LivenessResponse,
  ReadinessResponse,
} from '../types/health';

export async function fetchBackendHealthSnapshot(): Promise<BackendHealthSnapshot> {
  const checkedAt = new Date().toISOString();

  try {
    const liveResult = await fetchJson<LivenessResponse>('/api/v1/health/live');

    try {
      const readyResult = await fetchJson<ReadinessResponse>('/api/v1/health/ready', {
        allowNonOk: true,
      });

      const isReady = readyResult.status === 200 && readyResult.data.status === 'ready';

      return {
        state: isReady ? 'ready' : 'degraded',
        liveness: liveResult.data,
        readiness: readyResult.data,
        checkedAt,
        errorMessage: isReady
          ? null
          : readyResult.data.detail ?? 'PostgreSQL database is not connected.',
      };
    } catch (readyError) {
      return {
        state: 'degraded',
        liveness: liveResult.data,
        readiness: null,
        checkedAt,
        errorMessage:
          readyError instanceof Error
            ? readyError.message
            : 'Readiness probe failed.',
      };
    }
  } catch (liveError) {
    return {
      state: 'unreachable',
      liveness: null,
      readiness: null,
      checkedAt,
      errorMessage:
        liveError instanceof Error
          ? liveError.message
          : 'Central Office API is unreachable.',
    };
  }
}
