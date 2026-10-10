import type { IntegrationContext } from '../_internal/types';

const MAX_GET_ATTEMPTS = 3;
const RETRYABLE_STATUSES = new Set([429]);

export class FormsparkApiError extends Error {
  readonly method: string;
  readonly path: string;
  readonly status: number;
  readonly code: string | null;
  readonly body: string;

  constructor(params: { method: string; path: string; status: number; code: string | null; body: string }) {
    super(
      `Formspark ${params.method} ${params.path} failed with ${params.status}${
        params.code ? ` (${params.code})` : ''
      }: ${params.body.slice(0, 300)}`
    );
    this.name = 'FormsparkApiError';
    this.method = params.method;
    this.path = params.path;
    this.status = params.status;
    this.code = params.code;
    this.body = params.body;
  }
}

export interface FormsparkClient {
  get(path: string): Promise<unknown>;
  post(path: string, body: Record<string, unknown>): Promise<unknown>;
  patch(path: string, body: Record<string, unknown>): Promise<unknown>;
  delete(path: string): Promise<void>;
  listAll(path: string): Promise<unknown[]>;
}

function isRetryable(status: number): boolean {
  return RETRYABLE_STATUSES.has(status) || (status >= 500 && status < 600);
}

async function readApiError(method: string, path: string, response: Response): Promise<FormsparkApiError> {
  const body = await response.text();
  let code: string | null = null;
  try {
    const payload = JSON.parse(body) as unknown;
    if (payload && typeof payload === 'object' && typeof (payload as Record<string, unknown>).code === 'string') {
      code = (payload as Record<string, unknown>).code as string;
    }
  } catch {
    // Non-JSON error body: code stays null, raw text is preserved in body.
  }
  return new FormsparkApiError({ method, path, status: response.status, code, body });
}

export function createClient(ctx: IntegrationContext): FormsparkClient {
  const baseUrl = typeof ctx.settings.base_url === 'string' ? ctx.settings.base_url : '';
  if (baseUrl.trim() === '') {
    throw new Error('formspark config is missing settings.base_url');
  }
  if (!ctx.apiKey || ctx.apiKey.trim() === '') {
    throw new Error('formspark is missing an API key (credentials.api_key_env resolved empty)');
  }
  const root = baseUrl.replace(/\/+$/, '');
  const authorization = `Bearer ${ctx.apiKey}`;

  async function request(
    method: string,
    path: string,
    body: Record<string, unknown> | undefined,
    retryable: boolean
  ): Promise<Response> {
    for (let attempt = 1; ; attempt += 1) {
      const response = await fetch(`${root}${path}`, {
        method,
        headers: {
          authorization,
          ...(body === undefined ? {} : { 'content-type': 'application/json' })
        },
        body: body === undefined ? undefined : JSON.stringify(body)
      });

      if (response.ok || !retryable || !isRetryable(response.status) || attempt >= MAX_GET_ATTEMPTS) {
        return response;
      }

      console.warn(
        `formspark ${method} ${path} returned ${response.status}; retrying (${attempt} of ${MAX_GET_ATTEMPTS})`
      );
    }
  }

  async function requestJson(method: string, path: string, body?: Record<string, unknown>): Promise<unknown> {
    const response = await request(method, path, body, false);
    if (!response.ok) {
      throw await readApiError(method, path, response);
    }
    return response.json() as Promise<unknown>;
  }

  return {
    async get(path: string): Promise<unknown> {
      const response = await request('GET', path, undefined, true);
      if (!response.ok) {
        throw await readApiError('GET', path, response);
      }
      return response.json() as Promise<unknown>;
    },

    post: (path: string, body: Record<string, unknown>): Promise<unknown> => requestJson('POST', path, body),

    patch: (path: string, body: Record<string, unknown>): Promise<unknown> => requestJson('PATCH', path, body),

    async delete(path: string): Promise<void> {
      const response = await request('DELETE', path, undefined, false);
      if (!response.ok) {
        throw await readApiError('DELETE', path, response);
      }
    },

    async listAll(path: string): Promise<unknown[]> {
      const collected: unknown[] = [];
      let cursor: string | null = null;

      for (;;) {
        const url = new URL(`${root}${path}`);
        url.searchParams.set('limit', '100');
        if (cursor !== null) {
          url.searchParams.set('startingAfter', cursor);
        }

        const pagePath = `${path.split('?')[0]}${url.search}`;
        const response = await request('GET', pagePath, undefined, true);
        if (!response.ok) {
          throw await readApiError('GET', pagePath, response);
        }

        const envelope = (await response.json()) as Record<string, unknown>;
        const data = envelope.data;
        if (!Array.isArray(data)) {
          throw new Error(`formspark list ${path} returned a non-array data field`);
        }
        collected.push(...data);

        if (envelope.hasMore !== true) {
          return collected;
        }
        if (typeof envelope.nextCursor !== 'string' || envelope.nextCursor === '') {
          throw new Error(`formspark list ${path} reported hasMore without a nextCursor`);
        }
        cursor = envelope.nextCursor;
      }
    }
  };
}
