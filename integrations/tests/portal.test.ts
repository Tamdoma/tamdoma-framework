import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import portal from '../portal/index';
import doctor from '../portal/commands/doctor';
import pullRequestResponses from '../portal/commands/pull-request-responses';
import {
  PortalCommandNotImplementedError,
  PortalKeyKindError,
  assertKeyKind,
  buildPortalExchangePayload,
  exchangePartnerSession
} from '../portal/shared';
import type { PortalExchangeResponse } from '../portal/shared';

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];

function makeTempDir(): string {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-test-'));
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
    token: 'scoped-token',
    kind: 'partner',
    partnerId: 'partner-1',
    clientId: null,
    grantedScopes: ['info-requests.write'],
    expiresAt: '2026-09-12T00:00:00.000Z',
    ...overrides
  };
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

describe('portal module', () => {
  test('registers all eight commands with the right guards', () => {
    expect(Object.keys(portal.commands).sort()).toEqual([
      'create-info-request',
      'doctor',
      'list-modules',
      'pull-client-credentials',
      'pull-request-responses',
      'push-report',
      'push-resource',
      'push-update'
    ]);
    expect(portal.writeCommands).toEqual(['push-report', 'push-update', 'push-resource', 'create-info-request']);
    expect(portal.credentialTolerantCommands).toEqual(['create-info-request', 'list-modules']);
    expect(portal.buildExchangePayload).toBe(buildPortalExchangePayload);
  });
});

describe('buildPortalExchangePayload', () => {
  test('returns exactly apiKey and requestedScopes', () => {
    const ctx = createContext();
    expect(
      buildPortalExchangePayload({
        apiKey: 'client-key',
        scopes: ['reports.write'],
        settings: ctx.settings,
        profile: ctx.profile,
        envValues: ctx.envValues,
        config: ctx.config
      })
    ).toEqual({ apiKey: 'client-key', requestedScopes: ['reports.write'] });
  });
});

describe('exchangePartnerSession', () => {
  test('reads partner_api_key_env and POSTs the exchange payload to /v1/auth/token', async () => {
    const requests: Array<{ url: string; method: string | undefined; body: string | undefined }> = [];
    globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push({ url, method: init?.method, body: typeof init?.body === 'string' ? init.body : undefined });
      return Promise.resolve(new Response(JSON.stringify(exchangeFixture()), { status: 200 }));
    }) as typeof fetch;

    const exchange = await exchangePartnerSession(createContext(), ['info-requests.write']);

    expect(requests).toEqual([
      {
        url: 'https://portal.example.com/v1/auth/token',
        method: 'POST',
        body: JSON.stringify({ apiKey: 'partner-key', requestedScopes: ['info-requests.write'] })
      }
    ]);
    expect(exchange).toEqual({
      token: 'scoped-token',
      kind: 'partner',
      partnerId: 'partner-1',
      clientId: null,
      grantedScopes: ['info-requests.write'],
      expiresAt: '2026-09-12T00:00:00.000Z'
    });
  });

  test('throws naming the env var when the partner key is absent', async () => {
    await expect(
      exchangePartnerSession(createContext({ envValues: {} }), ['info-requests.write'])
    ).rejects.toThrow('PORTAL_PARTNER_API_KEY_PROD');
  });

  test('rejects a non-partner exchange kind', async () => {
    globalThis.fetch = mock(() =>
      Promise.resolve(new Response(JSON.stringify(exchangeFixture({ kind: 'client' })), { status: 200 }))
    ) as typeof fetch;

    await expect(exchangePartnerSession(createContext(), ['info-requests.write'])).rejects.toThrow(
      PortalKeyKindError
    );
  });
});

describe('assertKeyKind', () => {
  const exchange: PortalExchangeResponse = {
    token: 'scoped-token',
    kind: 'client',
    partnerId: null,
    clientId: 'client-1',
    grantedScopes: [],
    expiresAt: null
  };

  test('passes when the kind matches', () => {
    expect(() => assertKeyKind(exchange, 'client')).not.toThrow();
  });

  test('throws PortalKeyKindError naming expected and received kind', () => {
    let thrown: unknown = null;
    try {
      assertKeyKind(exchange, 'partner');
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalKeyKindError);
    const error = thrown as PortalKeyKindError;
    expect(error.code).toBe('PORTAL_KEY_KIND_MISMATCH');
    expect(error.expected).toBe('partner');
    expect(error.received).toBe('client');
    expect(error.message).toContain('partner');
    expect(error.message).toContain('client');
  });
});

describe('portal stubs', () => {
  test('reject with PORTAL_COMMAND_NOT_IMPLEMENTED', async () => {
    let thrown: unknown = null;
    try {
      await pullRequestResponses(createContext());
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PortalCommandNotImplementedError);
    expect((thrown as PortalCommandNotImplementedError).code).toBe('PORTAL_COMMAND_NOT_IMPLEMENTED');
  });
});

describe('portal doctor', () => {
  test('reports both env vars missing and both sessions skipped when envValues is empty', async () => {
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith('/v1/schema')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ name: 'portal-api', apiVersion: 'v1', openapi: '/v1/openapi.json' }),
            { status: 200 }
          )
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as typeof fetch;

    const result = await doctor(
      createContext({ apiKey: null, envValues: {}, missingCredentialEnv: 'PORTAL_CLIENT_API_KEY_PROD' })
    );

    const steps = result.steps as Array<{ name: string; ok: boolean; detail: string }>;
    const step = (name: string) => steps.find((entry) => entry.name === name);

    expect(result.ok).toBe(false);
    expect(step('config')?.ok).toBe(true);
    expect(step('env')?.ok).toBe(false);
    expect(step('env')?.detail).toContain('PORTAL_CLIENT_API_KEY_PROD');
    expect(step('env')?.detail).toContain('PORTAL_PARTNER_API_KEY_PROD');
    expect(step('schema')?.ok).toBe(true);
    expect(step('client-session')?.ok).toBe(false);
    expect(step('client-session')?.detail).toContain('skipped');
    expect(step('partner-session')?.ok).toBe(false);
    expect(step('partner-session')?.detail).toContain('skipped');
  });

  test('probes both session kinds when credentials exist', async () => {
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push(url);
      if (url.endsWith('/v1/schema')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ name: 'portal-api', apiVersion: 'v1', openapi: '/v1/openapi.json' }),
            { status: 200 }
          )
        );
      }
      if (url.endsWith('/v1/auth/token')) {
        const body = JSON.parse(typeof init?.body === 'string' ? init.body : '{}') as { apiKey?: string };
        const kind = body.apiKey === 'partner-key' ? 'partner' : 'client';
        return Promise.resolve(
          new Response(
            JSON.stringify(exchangeFixture({ kind, clientId: kind === 'client' ? 'client-1' : null })),
            { status: 200 }
          )
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as typeof fetch;

    const result = await doctor(createContext());

    const steps = result.steps as Array<{ name: string; ok: boolean; detail: string }>;
    expect(result.ok).toBe(true);
    expect(steps.every((step) => step.ok)).toBe(true);
    expect(requests.filter((url) => url.endsWith('/v1/auth/token'))).toHaveLength(2);
  });
});

describe('portal source hygiene', () => {
  test('no product-name strings outside the base_urls host line', () => {
    const portalRoot = path.join(process.cwd(), 'integrations', 'portal');
    const files: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const absPath = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(absPath);
        else if (entry.isFile()) files.push(absPath);
      }
    };
    walk(portalRoot);
    expect(files.length).toBeGreaterThan(0);

    const productPattern = /tamdoma|kadmeon/i;
    const allowedHost = 'portal-api.tamdoma.ai';
    for (const file of files) {
      const relative = path.relative(portalRoot, file).replace(/\\/g, '/');
      const lines = fs.readFileSync(file, 'utf8').split('\n');
      for (const [index, line] of lines.entries()) {
        if (!productPattern.test(line)) continue;
        expect(
          { file: relative, line: index + 1, allowed: relative === 'config.yaml' && line.includes(allowedHost) },
          `${relative}:${index + 1} contains a product-name string outside the base_urls host line`
        ).toEqual({ file: relative, line: index + 1, allowed: true });
      }
    }
  });
});
