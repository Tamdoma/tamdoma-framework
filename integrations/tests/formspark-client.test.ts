import { describe, expect, mock, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import { FormsparkApiError, createClient } from '../formspark/client';

const originalFetch = globalThis.fetch;

function createContext(overrides: Partial<IntegrationContext> = {}): IntegrationContext {
  return {
    integration: 'formspark',
    profile: 'prod',
    args: {},
    artifactDir: '/tmp/formspark-test',
    apiKey: 'test-token',
    apiKeyEnv: 'FORMSPARK_TOKEN',
    envValues: { FORMSPARK_TOKEN: 'test-token' },
    settings: { base_url: 'https://api.formspark.io/public/v1' },
    missingCredentialEnv: null,
    config: { integration: 'formspark', status: 'planned' },
    ...overrides
  };
}

function stubFetch(
  handler: (call: { url: string; method: string | undefined; body: string | undefined }, attempt: number) => Response
): Array<{ url: string; method: string | undefined; body: string | undefined; authorization: string | null }> {
  const calls: Array<{ url: string; method: string | undefined; body: string | undefined; authorization: string | null }> = [];
  globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const headers = init?.headers as Record<string, string> | undefined;
    const call = {
      url,
      method: init?.method,
      body: typeof init?.body === 'string' ? init.body : undefined,
      authorization: headers?.authorization ?? null
    };
    calls.push(call);
    return Promise.resolve(handler(call, calls.length));
  }) as typeof fetch;
  return calls;
}

function jsonResponse(status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}

describe('createClient', () => {
  test('throws when settings.base_url is missing', () => {
    expect(() => createClient(createContext({ settings: {} }))).toThrow(/base_url/);
  });

  test('throws when apiKey is missing', () => {
    expect(() => createClient(createContext({ apiKey: null }))).toThrow(/api.?key/i);
  });
});

describe('client.get', () => {
  test('returns parsed JSON and sends bearer auth', async () => {
    const calls = stubFetch(() => jsonResponse(200, { name: 'Test', scopes: ['forms:read'] }));
    const client = createClient(createContext());

    const result = await client.get('/me');

    expect(result).toEqual({ name: 'Test', scopes: ['forms:read'] });
    expect(calls).toEqual([
      {
        url: 'https://api.formspark.io/public/v1/me',
        method: 'GET',
        body: undefined,
        authorization: 'Bearer test-token'
      }
    ]);
  });

  test('retries once on 429 with a warning and returns the 200 body', async () => {
    const warnings: string[] = [];
    const originalWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      warnings.push(args.join(' '));
    };
    try {
      const calls = stubFetch((_call, attempt) =>
        attempt === 1 ? jsonResponse(429, { code: 'rate_limited' }) : jsonResponse(200, { data: [] })
      );
      const client = createClient(createContext());

      const result = await client.get('/workspaces');

      expect(result).toEqual({ data: [] });
      expect(calls).toHaveLength(2);
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toContain('GET');
      expect(warnings[0]).toContain('/workspaces');
      expect(warnings[0]).toContain('429');
    } finally {
      console.warn = originalWarn;
      globalThis.fetch = originalFetch;
    }
  });

  test('raises FormsparkApiError with all fields after three 500 responses', async () => {
    const warnings: string[] = [];
    const originalWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      warnings.push(args.join(' '));
    };
    let thrown: unknown = null;
    try {
      const calls = stubFetch(() => jsonResponse(500, { type: 'about:blank', title: 'Server Error', status: 500, detail: 'boom', code: 'internal_error' }));
      const client = createClient(createContext());

      try {
        await client.get('/forms');
      } catch (error) {
        thrown = error;
      }

      expect(calls).toHaveLength(3);
      expect(warnings).toHaveLength(2);
    } finally {
      console.warn = originalWarn;
      globalThis.fetch = originalFetch;
    }

    expect(thrown).toBeInstanceOf(FormsparkApiError);
    const error = thrown as FormsparkApiError;
    expect(error.method).toBe('GET');
    expect(error.path).toBe('/forms');
    expect(error.status).toBe(500);
    expect(error.code).toBe('internal_error');
    expect(error.body).toContain('internal_error');
  });

  test('parses the provider problem code from a 400 body', async () => {
    const body = { type: 'about:blank', title: 'Bad Request', status: 400, detail: 'spamProtection: BOTPOISON requires its secret key', code: 'validation_error' };
    const calls = stubFetch(() => jsonResponse(400, body));
    const client = createClient(createContext());

    let thrown: unknown = null;
    try {
      await client.get('/forms/x');
    } catch (error) {
      thrown = error;
    }

    expect(calls).toHaveLength(1);
    expect(thrown).toBeInstanceOf(FormsparkApiError);
    const error = thrown as FormsparkApiError;
    expect(error.status).toBe(400);
    expect(error.code).toBe('validation_error');
    expect(error.body).toBe(JSON.stringify(body));
  });

  test('keeps code null and raw body when the error payload is not JSON', async () => {
    stubFetch(() => new Response('upstream exploded', { status: 502 }));
    const client = createClient(createContext());

    let thrown: unknown = null;
    try {
      await client.get('/me');
    } catch (error) {
      thrown = error;
    }

    const error = thrown as FormsparkApiError;
    expect(error.status).toBe(502);
    expect(error.code).toBeNull();
    expect(error.body).toBe('upstream exploded');
  });
});

describe('client writes', () => {
  test('post is never retried and raises on the first 500', async () => {
    const calls = stubFetch(() => jsonResponse(500, { code: 'internal_error' }));
    const client = createClient(createContext());

    let thrown: unknown = null;
    try {
      await client.post('/forms', { name: 'x' });
    } catch (error) {
      thrown = error;
    }

    expect(calls).toHaveLength(1);
    expect(thrown).toBeInstanceOf(FormsparkApiError);
    const error = thrown as FormsparkApiError;
    expect(error.method).toBe('POST');
    expect(error.path).toBe('/forms');
    expect(error.status).toBe(500);
  });

  test('post sends a JSON body and returns parsed JSON', async () => {
    const calls = stubFetch(() => jsonResponse(201, { id: 'form-1' }));
    const client = createClient(createContext());

    const result = await client.post('/forms', { name: 'x', workspaceId: 'w-1' });

    expect(result).toEqual({ id: 'form-1' });
    expect(calls[0]?.method).toBe('POST');
    expect(calls[0]?.body).toBe(JSON.stringify({ name: 'x', workspaceId: 'w-1' }));
  });

  test('patch is never retried', async () => {
    const calls = stubFetch(() => jsonResponse(503, { code: 'unavailable' }));
    const client = createClient(createContext());

    await expect(client.patch('/forms/x', { name: 'y' })).rejects.toBeInstanceOf(FormsparkApiError);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.method).toBe('PATCH');
  });

  test('delete resolves void on 204 and is never retried', async () => {
    const calls = stubFetch(() => new Response(null, { status: 204 }));
    const client = createClient(createContext());

    await expect(client.delete('/forms/x')).resolves.toBeUndefined();
    expect(calls).toHaveLength(1);
    expect(calls[0]?.method).toBe('DELETE');
  });
});

describe('client.listAll', () => {
  test('follows nextCursor across pages and concatenates data', async () => {
    const calls = stubFetch((call, attempt) => {
      const url = new URL(call.url);
      const cursor = url.searchParams.get('startingAfter');
      expect(cursor).toBe(attempt === 1 ? null : 'cur-2');
      if (cursor === null) {
        return jsonResponse(200, { data: [{ id: 'a' }, { id: 'b' }], hasMore: true, nextCursor: 'cur-2' });
      }
      return jsonResponse(200, { data: [{ id: 'c' }], hasMore: false, nextCursor: null });
    });
    const client = createClient(createContext());

    const result = await client.listAll('/forms?workspaceId=w-1');

    expect(result).toEqual([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
    expect(calls).toHaveLength(2);

    const first = new URL(calls[0]!.url);
    expect(first.pathname).toBe('/public/v1/forms');
    expect(first.searchParams.get('limit')).toBe('100');
    expect(first.searchParams.get('workspaceId')).toBe('w-1');
    expect(first.searchParams.get('startingAfter')).toBeNull();

    const second = new URL(calls[1]!.url);
    expect(second.searchParams.get('limit')).toBe('100');
    expect(second.searchParams.get('workspaceId')).toBe('w-1');
    expect(second.searchParams.get('startingAfter')).toBe('cur-2');
  });

  test('throws when hasMore is true but nextCursor is absent', async () => {
    stubFetch(() => jsonResponse(200, { data: [{ id: 'a' }], hasMore: true, nextCursor: null }));
    const client = createClient(createContext());

    await expect(client.listAll('/forms')).rejects.toThrow(/cursor/i);
  });
});
