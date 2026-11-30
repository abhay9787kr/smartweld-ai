export interface LivenessResponse {
  status: 'alive';
  service: string;
  version: string;
  environment: string;
  timestamp: string;
}

export interface ReadinessResponse {
  status: 'ready' | 'not_ready';
  service: string;
  version: string;
  database: 'connected' | 'disconnected';
  timestamp: string;
  detail?: string | null;
}

export type ServerConnectionState =
  | 'checking'
  | 'ready'
  | 'degraded'
  | 'unreachable';

export interface BackendHealthSnapshot {
  state: ServerConnectionState;
  liveness: LivenessResponse | null;
  readiness: ReadinessResponse | null;
  checkedAt: string | null;
  errorMessage: string | null;
}
