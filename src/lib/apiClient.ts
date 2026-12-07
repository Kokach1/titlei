import type {
  ApiErrorPayload,
  ApiSuccessPayload,
  GenerateRequest,
  GeneratedContent,
  RegenerateRequest,
} from '../../shared/schemas';

export class ApiClientError extends Error {
  code: string;
  status: number;
  retryable: boolean;

  constructor(message: string, code: string, status: number, retryable: boolean) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

async function postJson<TRequest, TResponse>(
  url: string,
  body: TRequest,
  signal?: AbortSignal,
): Promise<ApiSuccessPayload<TResponse>> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiClientError('Request was cancelled.', 'ABORTED', 0, false);
    }
    throw new ApiClientError(
      'Unable to reach the generation service. Check your connection and try again.',
      'NETWORK_ERROR',
      0,
      true,
    );
  }

  let parsed: ApiSuccessPayload<TResponse> | ApiErrorPayload | null = null;
  try {
    parsed = (await response.json()) as ApiSuccessPayload<TResponse> | ApiErrorPayload;
  } catch {
    throw new ApiClientError(
      'Received an unexpected response from the server.',
      'INVALID_RESPONSE',
      response.status,
      response.status >= 500,
    );
  }

  if (!response.ok || !parsed || !('success' in parsed) || !parsed.success) {
    const errPayload = (parsed as ApiErrorPayload | null)?.error;
    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      const waitMsg = retryAfter ? ` Please wait ${retryAfter} seconds and try again.` : '';
      throw new ApiClientError(
        (errPayload?.message || 'Rate limit reached.') + waitMsg,
        errPayload?.code || 'RATE_LIMITED',
        429,
        true,
      );
    }
    throw new ApiClientError(
      errPayload?.message || 'Content generation failed. Please try again.',
      errPayload?.code || 'GENERATION_FAILED',
      response.status,
      errPayload?.retryable ?? response.status >= 500,
    );
  }

  return parsed;
}

export async function generateContentPackage(
  payload: GenerateRequest,
  signal?: AbortSignal,
) {
  return postJson<GenerateRequest, GeneratedContent>('/api/generate', payload, signal);
}

export async function regenerateSection(
  payload: RegenerateRequest,
  signal?: AbortSignal,
) {
  return postJson<RegenerateRequest, Partial<GeneratedContent>>(
    '/api/regenerate',
    payload,
    signal,
  );
}

export async function checkApiHealth(): Promise<{ status: string } | null> {
  try {
    const res = await fetch('/api/health', { method: 'GET' });
    if (!res.ok) return null;
    return (await res.json()) as { status: string };
  } catch {
    return null;
  }
}
