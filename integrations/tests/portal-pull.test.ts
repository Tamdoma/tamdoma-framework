import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import { runIntegrationCli } from '../_runner';
import createInfoRequest from '../portal/commands/create-info-request';
import { PortalInputError } from '../portal/commands/input';
import listModules from '../portal/commands/list-modules';
import pullClientCredentials, { PortalClientIdMissingError } from '../portal/commands/pull-client-credentials';
import pullRequestResponses from '../portal/commands/pull-request-responses';
import { PortalApiError, PortalKeyKindError } from '../portal/shared';

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];

function makeTempDir(): string {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-pull-test-'));
  tempDirs.push(tempDir);
  return tempDir;
}

function createContext(overrides: Partial<IntegrationContext> = {}): IntegrationContext {
  return {
    integration: 'portal',
    profile: 'prod',
    baseUrl: 'https://portal.example.com',
    basePath: '/v1',
    args: {},
    artifactDir: makeTempDir(),
    requiredScopes: ['reports.write', 'updates.write', 'resources.write', 'info-requests.read', 'vault.read'],
    apiKey: 'client-key',
    apiKeyEnv: 'PORTAL_CLIENT_API_KEY_PROD',
    envValues: {
      PORTAL_CLIENT_API_KEY_PROD: 'client-key',
      PORTAL_PARTNER_API_KEY_PROD: 'partner-key'
    },
    settings: {},
    missingCredentialEnv: null,
    config: {
      integration: 'portal',
      status: 'planned',
      profiles: {
        prod: {
          env_file: '.env',
          credentials: {
            api_key_env: 'PORTAL_CLIENT_API_KEY_PROD',
            partner_api_key_env: 'PORTAL_PARTNER_API_KEY_PROD'
          }
        }
      },
      auth: {
        base_path: '/v1',
        exchange_path: '/auth/token',
        token_field: 'token',
        required_scopes: ['reports.write', 'updates.write', 'resources.write', 'info-requests.read', 'vault.read'],
        base_urls: { prod: 'https://portal.example.com' }
      },
      commands: [
        'doctor',
        'push-report',
        'push-update',
        'push-resource',
        'create-info-request',
        'pull-request-responses',
        'pull-client-credentials',
        'list-modules'
      ]
    },
    ...overrides
  };
}

function exchangeFixture(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    token: 'client-session-token',
    kind: 'client',
    partnerId: null,
    clientId: 'client-7',
    grantedScopes: ['info-requests.read', 'vault.read'],
    expiresAt: '2026-09-12T00:00:00.000Z',
    ...overrides
  };
}

interface RecordedRequest {
  url: string;
  method: string | undefined;
  authorization: string | null;
}

function mockFetch(handler: (url: string, init?: RequestInit) => Response): RecordedRequest[] {
  const requests: RecordedRequest[] = [];
  globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const headers = (init?.headers ?? {}) as Record<string, string>;
    requests.push({ url, method: init?.method, authorization: headers.authorization ?? null });
    return Promise.resolve(handler(url, init));
  }) as typeof fetch;
  return requests;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

beforeEach(() => {
  globalThis.fetch = originalFetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const tempDir of tempDirs.splice(0)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('pull-request-responses', () => {
  test('GETs the info-request with the exchanged client bearer token and returns the body verbatim', async () => {
    const detail = {
      id: 'req-9',
      status: 'answered',
      responses: [
        { id: 'resp-1', fields: { hostname: 'web-1' }, upload: { uploadId: 'upl-1', name: 'evidence.zip' } }
      ]
    };
    const requests = mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) return jsonResponse(exchangeFixture());
      if (url.endsWith('/v1/info-requests/req-9')) return jsonResponse(detail);
      throw new Error(`Unexpected request: ${url}`);
    });

    const result = await pullRequestResponses(createContext({ args: { 'request-id': 'req-9' } }));

    expect(requests).toEqual([
      {
        url: 'https://portal.example.com/v1/auth/token',
        method: 'POST',
        authorization: null
      },
      {
        url: 'https://portal.example.com/v1/info-requests/req-9',
        method: 'GET',
        authorization: 'Bearer client-session-token'
      }
    ]);
    expect(result).toEqual(detail);
  });

  test('rejects a partner-kind exchange before any info-request request', async () => {
    const requests = mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) {
        return jsonResponse(exchangeFixture({ kind: 'partner', partnerId: 'partner-1', clientId: null }));
      }
      throw new Error(`Unexpected request: ${url}`);
    });

    await expect(
      pullRequestResponses(createContext({ args: { 'request-id': 'req-9' } }))
    ).rejects.toThrow(PortalKeyKindError);
    expect(requests).toHaveLength(1);
  });

  test('surfaces the portal error envelope code as PortalApiError', async () => {
    mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) return jsonResponse(exchangeFixture());
      return jsonResponse({ error: { code: 'INFO_REQUEST_NOT_FOUND', message: 'no such request' } }, 404);
    });

    let thrown: unknown = null;
    try {
      await pullRequestResponses(createContext({ args: { 'request-id': 'req-9' } }));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalApiError);
    expect((thrown as PortalApiError).code).toBe('INFO_REQUEST_NOT_FOUND');
    expect((thrown as PortalApiError).status).toBe(404);
  });

  test('requires --request-id', async () => {
    const requests = mockFetch(() => jsonResponse({}));

    let thrown: unknown = null;
    try {
      await pullRequestResponses(createContext());
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalInputError);
    expect((thrown as PortalInputError).code).toBe('PORTAL_ARG_REQUIRED');
    expect((thrown as PortalInputError).message).toContain('request-id');
    expect(requests).toHaveLength(0);
  });
});

describe('pull-client-credentials', () => {
  const vaultList = {
    credentials: [
      { id: 'cred-1', name: 'ssh-key', type: 'ssh' },
      { id: 'cred-2', name: 'api-token', type: 'token' }
    ]
  };

  test('GETs the vault at the session clientId path with the exchanged bearer token', async () => {
    const requests = mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) return jsonResponse(exchangeFixture());
      if (url.endsWith('/v1/clients/client-7/vault')) return jsonResponse(vaultList);
      throw new Error(`Unexpected request: ${url}`);
    });

    const result = await pullClientCredentials(createContext());

    expect(requests).toEqual([
      {
        url: 'https://portal.example.com/v1/auth/token',
        method: 'POST',
        authorization: null
      },
      {
        url: 'https://portal.example.com/v1/clients/client-7/vault',
        method: 'GET',
        authorization: 'Bearer client-session-token'
      }
    ]);
    expect(result).toEqual(vaultList);
  });

  test('throws PortalClientIdMissingError before any vault request when clientId is null', async () => {
    const requests = mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) return jsonResponse(exchangeFixture({ clientId: null }));
      throw new Error(`Unexpected request: ${url}`);
    });

    let thrown: unknown = null;
    try {
      await pullClientCredentials(createContext());
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalClientIdMissingError);
    expect((thrown as PortalClientIdMissingError).code).toBe('PORTAL_CLIENT_ID_MISSING');
    expect(requests).toHaveLength(1);
  });

  test('reveals each --credential-id and merges value onto the matching listed entry only', async () => {
    const ctx = createContext({ args: { 'credential-id': 'cred-1,cred-2' } });
    const requests = mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) return jsonResponse(exchangeFixture());
      if (url.endsWith('/v1/clients/client-7/vault')) return jsonResponse(vaultList);
      if (url.endsWith('/v1/clients/client-7/vault/cred-1/reveal')) {
        return jsonResponse({ credential: { id: 'cred-1', value: 'secret-1' } });
      }
      if (url.endsWith('/v1/clients/client-7/vault/cred-2/reveal')) {
        return jsonResponse({ credential: { id: 'cred-2', value: 'secret-2' } });
      }
      throw new Error(`Unexpected request: ${url}`);
    });

    const result = await pullClientCredentials(ctx);

    expect(requests.slice(2)).toEqual([
      {
        url: 'https://portal.example.com/v1/clients/client-7/vault/cred-1/reveal',
        method: 'POST',
        authorization: 'Bearer client-session-token'
      },
      {
        url: 'https://portal.example.com/v1/clients/client-7/vault/cred-2/reveal',
        method: 'POST',
        authorization: 'Bearer client-session-token'
      }
    ]);
    expect(result).toEqual({
      credentials: [
        { id: 'cred-1', name: 'ssh-key', type: 'ssh', value: 'secret-1' },
        { id: 'cred-2', name: 'api-token', type: 'token', value: 'secret-2' }
      ]
    });
    expect(fs.readdirSync(ctx.artifactDir)).toEqual([]);
  });

  test('ignores empty --credential-id tokens', async () => {
    const requests = mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) return jsonResponse(exchangeFixture());
      if (url.endsWith('/v1/clients/client-7/vault')) return jsonResponse(vaultList);
      throw new Error(`Unexpected request: ${url}`);
    });

    const result = await pullClientCredentials(createContext({ args: { 'credential-id': ' , , ' } }));

    expect(requests).toHaveLength(2);
    expect(result).toEqual(vaultList);
  });

  test('surfaces the portal error envelope code as PortalApiError', async () => {
    mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) return jsonResponse(exchangeFixture());
      return jsonResponse({ error: { code: 'VAULT_READ_DENIED', message: 'forbidden' } }, 403);
    });

    let thrown: unknown = null;
    try {
      await pullClientCredentials(createContext());
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalApiError);
    expect((thrown as PortalApiError).code).toBe('VAULT_READ_DENIED');
    expect((thrown as PortalApiError).status).toBe(403);
  });
});

describe('create-info-request', () => {
  const repoRoot = path.resolve(import.meta.dir, '..', '..');

  function writeInputFile(body: unknown): string {
    const filePath = path.join(makeTempDir(), 'info-request.json');
    fs.writeFileSync(filePath, typeof body === 'string' ? body : JSON.stringify(body));
    return filePath;
  }

  test('POSTs the input file body verbatim with the exchanged partner bearer token', async () => {
    const inputBody = { 'template-id': 'tpl-4', fields: { hostname: 'web-1' } };
    const inputPath = writeInputFile(inputBody);
    const created = { id: 'req-42', status: 'open' };
    const bodies: unknown[] = [];
    const requests = mockFetch((url, init) => {
      if (init?.body) bodies.push(JSON.parse(String(init.body)));
      if (url.endsWith('/v1/auth/token')) {
        return jsonResponse(exchangeFixture({
          token: 'partner-session-token',
          kind: 'partner',
          partnerId: 'partner-1',
          clientId: null,
          grantedScopes: ['info-requests.write']
        }));
      }
      if (url.endsWith('/v1/info-requests')) return jsonResponse(created);
      throw new Error(`Unexpected request: ${url}`);
    });

    const result = await createInfoRequest(createContext({ args: { input: inputPath } }));

    expect(requests).toEqual([
      {
        url: 'https://portal.example.com/v1/auth/token',
        method: 'POST',
        authorization: null
      },
      {
        url: 'https://portal.example.com/v1/info-requests',
        method: 'POST',
        authorization: 'Bearer partner-session-token'
      }
    ]);
    expect(bodies[0]).toEqual({ apiKey: 'partner-key', requestedScopes: ['info-requests.write'] });
    expect(bodies[1]).toEqual(inputBody);
    expect(result).toEqual(created);
  });

  test('refuses without --agent-acknowledged-write true before any request', async () => {
    const inputPath = writeInputFile({ 'template-id': 'tpl-4' });
    globalThis.fetch = mock(() => {
      throw new Error('fetch should not run');
    }) as typeof fetch;

    await expect(
      runIntegrationCli(['portal', 'create-info-request', '--input', inputPath], {
        cwd: repoRoot,
        ambientEnv: { PORTAL_PARTNER_API_KEY_PROD: 'k', PORTAL_CLIENT_API_KEY_PROD: 'c' }
      })
    ).rejects.toThrow('--agent-acknowledged-write');
  });

  test('surfaces the portal error envelope code as PortalApiError', async () => {
    const inputPath = writeInputFile({ 'template-id': 'tpl-4' });
    mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) {
        return jsonResponse(exchangeFixture({ kind: 'partner', partnerId: 'partner-1', clientId: null }));
      }
      return jsonResponse({ error: { code: 'INFO_REQUEST_INVALID', message: 'bad template' } }, 400);
    });

    let thrown: unknown = null;
    try {
      await createInfoRequest(createContext({ args: { input: inputPath } }));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalApiError);
    expect((thrown as PortalApiError).code).toBe('INFO_REQUEST_INVALID');
    expect((thrown as PortalApiError).status).toBe(400);
  });

  test('requires --input before any request', async () => {
    const requests = mockFetch(() => jsonResponse({}));

    let thrown: unknown = null;
    try {
      await createInfoRequest(createContext());
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalInputError);
    expect((thrown as PortalInputError).code).toBe('PORTAL_INPUT_REQUIRED');
    expect(requests).toHaveLength(0);
  });

  test('rejects an invalid JSON --input file before any request', async () => {
    const inputPath = writeInputFile('{ not json');
    const requests = mockFetch(() => jsonResponse({}));

    let thrown: unknown = null;
    try {
      await createInfoRequest(createContext({ args: { input: inputPath } }));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalInputError);
    expect((thrown as PortalInputError).code).toBe('PORTAL_INPUT_INVALID_JSON');
    expect(requests).toHaveLength(0);
  });

  test('names the missing partner env var before any request', async () => {
    const inputPath = writeInputFile({ 'template-id': 'tpl-4' });
    const requests = mockFetch(() => jsonResponse({}));
    const ctx = createContext({ args: { input: inputPath } });
    delete ctx.envValues.PORTAL_PARTNER_API_KEY_PROD;

    await expect(createInfoRequest(ctx)).rejects.toThrow('PORTAL_PARTNER_API_KEY_PROD');
    expect(requests).toHaveLength(0);
  });

  test('rejects a client-kind exchange before the info-request POST', async () => {
    const inputPath = writeInputFile({ 'template-id': 'tpl-4' });
    const requests = mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) return jsonResponse(exchangeFixture());
      throw new Error(`Unexpected request: ${url}`);
    });

    await expect(
      createInfoRequest(createContext({ args: { input: inputPath } }))
    ).rejects.toThrow(PortalKeyKindError);
    expect(requests).toHaveLength(1);
  });
});

describe('list-modules', () => {
  const moduleList = {
    modules: [
      { externalRef: 'mod-alpha', name: 'Alpha' },
      { externalRef: 'mod-beta', name: 'Beta' }
    ]
  };

  function partnerExchange(): Record<string, unknown> {
    return exchangeFixture({
      token: 'partner-session-token',
      kind: 'partner',
      partnerId: 'partner-1',
      clientId: null,
      grantedScopes: ['catalog.read']
    });
  }

  test('GETs the module catalog with the exchanged partner bearer token and omits findings', async () => {
    const requests = mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) return jsonResponse(partnerExchange());
      if (url.endsWith('/v1/modules')) return jsonResponse(moduleList);
      throw new Error(`Unexpected request: ${url}`);
    });

    const result = await listModules(createContext());

    expect(requests).toEqual([
      {
        url: 'https://portal.example.com/v1/auth/token',
        method: 'POST',
        authorization: null
      },
      {
        url: 'https://portal.example.com/v1/modules',
        method: 'GET',
        authorization: 'Bearer partner-session-token'
      }
    ]);
    expect(result).toEqual({ ok: true, modules: moduleList.modules });
    expect(result).not.toHaveProperty('findings');
  });

  test('reports each unmatched --expected-refs entry as a WARN finding with ok true', async () => {
    const refsPath = path.join(makeTempDir(), 'expected-refs.json');
    fs.writeFileSync(refsPath, JSON.stringify(['mod-alpha', 'mod-missing']));
    mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) return jsonResponse(partnerExchange());
      if (url.endsWith('/v1/modules')) return jsonResponse(moduleList);
      throw new Error(`Unexpected request: ${url}`);
    });

    const result = await listModules(createContext({ args: { 'expected-refs': refsPath } }));

    expect(result.ok).toBe(true);
    expect(result.modules).toEqual(moduleList.modules);
    expect(result.findings).toEqual([
      {
        severity: 'WARN',
        code: 'MODULE_REF_UNMATCHED',
        externalRef: 'mod-missing',
        message: expect.any(String)
      }
    ]);
  });

  test('surfaces the portal error envelope code as PortalApiError', async () => {
    mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) return jsonResponse(partnerExchange());
      return jsonResponse({ error: { code: 'CATALOG_READ_DENIED', message: 'forbidden' } }, 403);
    });

    let thrown: unknown = null;
    try {
      await listModules(createContext());
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalApiError);
    expect((thrown as PortalApiError).code).toBe('CATALOG_READ_DENIED');
    expect((thrown as PortalApiError).status).toBe(403);
  });

  test('rejects a non-string-array --expected-refs file', async () => {
    const refsPath = path.join(makeTempDir(), 'expected-refs.json');
    fs.writeFileSync(refsPath, JSON.stringify({ ref: 'mod-alpha' }));
    const requests = mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) return jsonResponse(partnerExchange());
      if (url.endsWith('/v1/modules')) return jsonResponse(moduleList);
      throw new Error(`Unexpected request: ${url}`);
    });

    let thrown: unknown = null;
    try {
      await listModules(createContext({ args: { 'expected-refs': refsPath } }));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalInputError);
    expect((thrown as PortalInputError).code).toBe('PORTAL_INPUT_INVALID_JSON');
    expect(requests).toHaveLength(2);
  });

  test('names the missing partner env var before any request', async () => {
    const requests = mockFetch(() => jsonResponse({}));
    const ctx = createContext();
    delete ctx.envValues.PORTAL_PARTNER_API_KEY_PROD;

    await expect(listModules(ctx)).rejects.toThrow('PORTAL_PARTNER_API_KEY_PROD');
    expect(requests).toHaveLength(0);
  });

  test('rejects a client-kind exchange before the modules GET', async () => {
    const requests = mockFetch((url) => {
      if (url.endsWith('/v1/auth/token')) return jsonResponse(exchangeFixture());
      throw new Error(`Unexpected request: ${url}`);
    });

    await expect(listModules(createContext())).rejects.toThrow(PortalKeyKindError);
    expect(requests).toHaveLength(1);
  });
});
