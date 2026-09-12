import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import { runIntegrationCli } from '../_runner';
import pushReport from '../portal/commands/push-report';
import pushResource from '../portal/commands/push-resource';
import pushUpdate from '../portal/commands/push-update';
import { PortalPushInputError } from '../portal/commands/push-input';
import { PortalApiError, PortalKeyKindError } from '../portal/shared';

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];
const worktreeRoot = path.resolve(import.meta.dir, '../..');

function makeTempDir(): string {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-push-test-'));
  tempDirs.push(tempDir);
  return tempDir;
}

function writeInputFile(payload: unknown): string {
  const inputPath = path.join(makeTempDir(), 'input.json');
  fs.writeFileSync(inputPath, JSON.stringify(payload));
  return inputPath;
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
    clientId: 'client-1',
    grantedScopes: ['reports.write', 'updates.write', 'resources.write'],
    expiresAt: '2026-09-12T00:00:00.000Z',
    ...overrides
  };
}

interface RecordedRequest {
  url: string;
  method: string | undefined;
  authorization: string | undefined;
  body: string | undefined;
}

function requestRecorder(): { requests: RecordedRequest[]; handler: typeof fetch } {
  const requests: RecordedRequest[] = [];
  const handler = mock((input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const headers = (init?.headers ?? {}) as Record<string, string>;
    requests.push({
      url,
      method: init?.method,
      authorization: headers.authorization,
      body: typeof init?.body === 'string' ? init.body : undefined
    });
    if (url.endsWith('/v1/auth/token')) {
      return Promise.resolve(new Response(JSON.stringify(exchangeFixture()), { status: 200 }));
    }
    throw new Error(`Unexpected request: ${url}`);
  }) as typeof fetch;
  return { requests, handler };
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

describe('portal push write guard', () => {
  for (const command of ['push-report', 'push-update', 'push-resource']) {
    test(`${command} refuses dispatch without --agent-acknowledged-write true`, async () => {
      const inputPath = writeInputFile({ title: 'x' });
      globalThis.fetch = mock(() => {
        throw new Error('no request should be made without the write acknowledgement');
      }) as typeof fetch;

      await expect(
        runIntegrationCli(['portal', command, '--input', inputPath], {
          cwd: worktreeRoot,
          ambientEnv: { PORTAL_CLIENT_API_KEY_PROD: 'client-key' }
        })
      ).rejects.toThrow('--agent-acknowledged-write true');
    });
  }
});

describe('portal push commands', () => {
  const cases: Array<{
    command: string;
    route: string;
    handler: (ctx: IntegrationContext) => Promise<Record<string, unknown>>;
    payload: Record<string, unknown>;
    responseBody: Record<string, unknown>;
  }> = [
    {
      command: 'push-report',
      route: '/v1/reports',
      handler: pushReport,
      payload: { $schema: 'report-v1', title: 'Sprint report', workspace: 'acme', blocks: [] },
      responseBody: { id: 'rep_1', status: 'accepted' }
    },
    {
      command: 'push-update',
      route: '/v1/updates',
      handler: pushUpdate,
      payload: { workspace: 'acme', kind: 'progress', title: 'Shipped', occurred_at: '2026-09-12T00:00:00.000Z' },
      responseBody: { id: 'upd_1', status: 'accepted' }
    },
    {
      command: 'push-resource',
      route: '/v1/resources',
      handler: pushResource,
      payload: { kind: 'link', workspace: 'acme', title: 'Docs', url: 'https://example.com/docs' },
      responseBody: { id: 'res_1', status: 'accepted' }
    }
  ];

  for (const { command, route, handler, payload, responseBody } of cases) {
    test(`${command} POSTs the parsed --input payload to ${route} and returns the 201 body verbatim`, async () => {
      const inputPath = writeInputFile(payload);
      const { requests, handler: fetchMock } = requestRecorder();
      globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        if (url.endsWith(route)) {
          const headers = (init?.headers ?? {}) as Record<string, string>;
          requests.push({
            url,
            method: init?.method,
            authorization: headers.authorization,
            body: typeof init?.body === 'string' ? init.body : undefined
          });
          return Promise.resolve(new Response(JSON.stringify(responseBody), { status: 201 }));
        }
        return fetchMock(input, init);
      }) as typeof fetch;

      const result = await handler(createContext({ args: { input: inputPath } }));

      expect(requests).toEqual([
        {
          url: 'https://portal.example.com/v1/auth/token',
          method: 'POST',
          authorization: undefined,
          body: JSON.stringify({
            apiKey: 'client-key',
            requestedScopes: ['reports.write', 'updates.write', 'resources.write', 'info-requests.read', 'vault.read']
          })
        },
        {
          url: `https://portal.example.com${route}`,
          method: 'POST',
          authorization: 'Bearer client-session-token',
          body: JSON.stringify(payload)
        }
      ]);
      expect(result).toEqual(responseBody);
    });
  }

  test('push-report surfaces a portal 400 envelope as PortalApiError through the runner', async () => {
    const inputPath = writeInputFile({ title: 'bad report' });
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push(url);
      if (url.endsWith('/v1/auth/token')) {
        return Promise.resolve(new Response(JSON.stringify(exchangeFixture()), { status: 200 }));
      }
      if (url.endsWith('/v1/reports')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ error: { code: 'REPORT_INVALID', message: 'workspace is required' } }),
            { status: 400 }
          )
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as typeof fetch;

    let thrown: unknown = null;
    try {
      await runIntegrationCli(
        ['portal', 'push-report', '--input', inputPath, '--agent-acknowledged-write', 'true'],
        { cwd: worktreeRoot, ambientEnv: { PORTAL_CLIENT_API_KEY_PROD: 'client-key' } }
      );
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(PortalApiError);
    const error = thrown as PortalApiError;
    expect(error.code).toBe('REPORT_INVALID');
    expect(error.status).toBe(400);
    expect(error.message).toContain('workspace is required');
    expect(requests.filter((url) => url.endsWith('/v1/auth/token'))).toHaveLength(2);
    expect(requests.filter((url) => url.endsWith('/v1/reports'))).toHaveLength(1);
  });

  test('push-resource rejects a non-link kind before any request', async () => {
    const inputPath = writeInputFile({ kind: 'file', workspace: 'acme', title: 'Deck' });
    globalThis.fetch = mock(() => {
      throw new Error('no request should be made for a non-link resource');
    }) as typeof fetch;

    let thrown: unknown = null;
    try {
      await pushResource(createContext({ args: { input: inputPath } }));
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(PortalPushInputError);
    const error = thrown as PortalPushInputError;
    expect(error.code).toBe('PORTAL_RESOURCE_KIND_UNSUPPORTED');
    expect(error.message).toContain('file');
  });

  test('push-resource rejects a JSON null payload with the same typed error', async () => {
    const inputPath = path.join(makeTempDir(), 'input.json');
    fs.writeFileSync(inputPath, 'null');
    globalThis.fetch = mock(() => {
      throw new Error('no request should be made for a null resource payload');
    }) as typeof fetch;

    let thrown: unknown = null;
    try {
      await pushResource(createContext({ args: { input: inputPath } }));
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(PortalPushInputError);
    expect((thrown as PortalPushInputError).code).toBe('PORTAL_RESOURCE_KIND_UNSUPPORTED');
  });

  test('push-report rejects a partner-kind exchange before the POST', async () => {
    const inputPath = writeInputFile({ title: 'report' });
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push(url);
      if (url.endsWith('/v1/auth/token')) {
        return Promise.resolve(
          new Response(JSON.stringify(exchangeFixture({ kind: 'partner', partnerId: 'partner-1', clientId: null })), { status: 200 })
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as typeof fetch;

    let thrown: unknown = null;
    try {
      await pushReport(createContext({ args: { input: inputPath } }));
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(PortalKeyKindError);
    expect(requests).toEqual(['https://portal.example.com/v1/auth/token']);
  });
});

describe('portal push --input handling', () => {
  test('rejects a missing --input flag', async () => {
    let thrown: unknown = null;
    try {
      await pushReport(createContext());
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalPushInputError);
    expect((thrown as PortalPushInputError).code).toBe('PORTAL_INPUT_REQUIRED');
  });

  test('rejects an unreadable --input file', async () => {
    const missingPath = path.join(makeTempDir(), 'does-not-exist.json');
    let thrown: unknown = null;
    try {
      await pushReport(createContext({ args: { input: missingPath } }));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalPushInputError);
    expect((thrown as PortalPushInputError).code).toBe('PORTAL_INPUT_UNREADABLE');
  });

  test('rejects an --input file that is not valid JSON', async () => {
    const inputPath = path.join(makeTempDir(), 'input.json');
    fs.writeFileSync(inputPath, '{ not json');
    let thrown: unknown = null;
    try {
      await pushReport(createContext({ args: { input: inputPath } }));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalPushInputError);
    expect((thrown as PortalPushInputError).code).toBe('PORTAL_INPUT_INVALID_JSON');
  });
});
