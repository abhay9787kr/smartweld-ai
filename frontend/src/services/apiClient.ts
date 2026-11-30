const DEFAULT_API_BASE_URL = 'http://localhost:8000';
const DEFAULT_TIMEOUT_MS = 8000;

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE_URL;
}

export interface ApiErrorDetail {
  location?: string;
  message: string;
  type?: string;
}

interface StructuredApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    path?: string;
    details?: ApiErrorDetail[] | string;
  };
  detail?: string;
}

export class ApiRequestError extends Error {
  public readonly statusCode: number | null;
  public readonly errorCode: string | null;
  public readonly details: ApiErrorDetail[] | string | null;

  constructor(
    message: string,
    statusCode: number | null = null,
    errorCode: string | null = null,
    details: ApiErrorDetail[] | string | null = null,
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
  }
}

function extractApiError(
  status: number,
  body: unknown,
): ApiRequestError {
  if (body && typeof body === 'object') {
    const parsed = body as StructuredApiErrorBody;
    if (parsed.error) {
      const baseMessage =
        parsed.error.message ?? `Request failed with status ${status}`;
      const details = parsed.error.details ?? null;
      if (Array.isArray(details) && details.length > 0) {
        const detailSummary = details
          .map((item) =>
            item.location ? `${item.location}: ${item.message}` : item.message,
          )
          .join('; ');
        return new ApiRequestError(
          `${baseMessage} (${detailSummary})`,
          status,
          parsed.error.code ?? null,
          details,
        );
      }
      return new ApiRequestError(
        baseMessage,
        status,
        parsed.error.code ?? null,
        details,
      );
    }
    if (typeof parsed.detail === 'string') {
      return new ApiRequestError(parsed.detail, status);
    }
  }
  return new ApiRequestError(`Request failed with status ${status}`, status);
}

export async function requestJson<T>(
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT';
    body?: unknown;
    allowNonOk?: boolean;
    timeoutMs?: number;
  },
): Promise<{ status: number; data: T }> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(
    () => controller.abort(),
    options?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  );

  const method = options?.method ?? 'GET';
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  let serializedBody: string | undefined;

  if (options?.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    serializedBody = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(`${getApiBaseUrl()}${path}`, {
      method,
      headers,
      body: serializedBody,
      signal: controller.signal,
    });

    const rawText = await response.text();
    const parsedBody = rawText ? (JSON.parse(rawText) as unknown) : null;

    if (!response.ok && !options?.allowNonOk) {
      throw extractApiError(response.status, parsedBody);
    }

    return { status: response.status, data: parsedBody as T };
  } catch (error) {
    if (error instanceof ApiRequestError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiRequestError('Request to Central Office API timed out.');
    }
    throw new ApiRequestError(
      'Central Office API is unreachable or database service is unavailable.',
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function fetchJson<T>(
  path: string,
  options?: {
    allowNonOk?: boolean;
    timeoutMs?: number;
  },
): Promise<{ status: number; data: T }> {
  return requestJson<T>(path, {
    method: 'GET',
    allowNonOk: options?.allowNonOk,
    timeoutMs: options?.timeoutMs ?? 4000,
  });
}
