const DEFAULT_API_BASE_URL = 'http://localhost:8000';
const DEFAULT_TIMEOUT_MS = 4000;

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE_URL;
}

export class ApiRequestError extends Error {
  public readonly statusCode: number | null;

  constructor(message: string, statusCode: number | null = null) {
    super(message);
    this.name = 'ApiRequestError';
    this.statusCode = statusCode;
  }
}

export async function fetchJson<T>(
  path: string,
  options?: {
    allowNonOk?: boolean;
    timeoutMs?: number;
  },
): Promise<{ status: number; data: T }> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(
    () => controller.abort(),
    options?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  );

  try {
    const response = await fetch(`${getApiBaseUrl()}${path}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    const data = (await response.json()) as T;
    if (!response.ok && !options?.allowNonOk) {
      throw new ApiRequestError(
        `Request failed with status ${response.status}`,
        response.status,
      );
    }

    return { status: response.status, data };
  } catch (error) {
    if (error instanceof ApiRequestError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiRequestError('Backend health check timed out.');
    }
    throw new ApiRequestError('Central Office API is unreachable.');
  } finally {
    window.clearTimeout(timeoutId);
  }
}
