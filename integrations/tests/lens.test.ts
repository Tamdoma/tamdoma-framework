import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import { runIntegrationCli } from '../_runner';
import lens from '../lens/index';
import doctor from '../lens/commands/doctor';
import mintKey from '../lens/commands/mint-key';
import project from '../lens/commands/project';
import pull from '../lens/commands/pull';
import resolve from '../lens/commands/resolve';
import rotateKey from '../lens/commands/rotate-key';

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];

function makeTempDir(): string {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-lens-'));
  tempDirs.push(tempDir);
  return tempDir;
}

const projectFixture = {
  id: 'proj_123',
  name: 'Demo Project',
  primary_host: 'example.com',
  open_count: 4,
  annotations_updated_at: 1700000000000
};

function createContext(overrides: Partial<IntegrationContext> = {}): IntegrationContext {
  return {
    integration: 'lens',
    profile: 'prod',
    baseUrl: 'https://lens.example.com',
    basePath: '/v1',
    args: {},
    artifactDir: makeTempDir(),
    requiredScopes: ['projects.read', 'annotations.read', 'annotations.resolve'],
    apiKey: 'api-key',
    apiKeyEnv: 'LENS_PROJECT_API_KEY_PROD',
    envValues: { LENS_PROJECT_ID_PROD: 'proj_123' },
    settings: { project_id_env: 'LENS_PROJECT_ID_PROD' },
    missingCredentialEnv: null,
    agentToken: 'agent-token',
    grantedScopes: ['projects.read', 'annotations.read', 'annotations.resolve'],
    config: {
      integration: 'lens',
      status: 'active',
      profiles: {
        prod: {
          credentials: {
            api_key_env: 'LENS_PROJECT_API_KEY_PROD',
            partner_api_key_env: 'LENS_PARTNER_API_KEY_PROD'
          }
        }
      },
      auth: {
        base_path: '/v1',
        exchange_path: '/auth/token',
        token_field: 'token',
        required_scopes: ['projects.read', 'annotations.read', 'annotations.resolve'],
        base_urls: { prod: 'https://lens.example.com' }
      },
      commands: ['doctor', 'mint-key', 'project', 'pull', 'resolve', 'rotate-key'],
      settings: {
        project_id_env: 'LENS_PROJECT_ID_PROD'
      }
    },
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

describe('lens doctor', () => {
  test('reports partial failure instead of throwing on env problems', async () => {
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith('/v1/schema')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ name: 'tamdoma-lens-api', apiVersion: 'v1', openapi: '/v1/openapi.json' }),
            { status: 200 }
          )
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as typeof fetch;

    const result = await doctor(
      createContext({
        apiKey: null
      })
    );

    expect(result.ok).toBe(false);
    expect((result.steps as Array<{ name: string; ok: boolean }>).find((step) => step.name === 'schema')?.ok).toBe(true);
    expect((result.steps as Array<{ name: string; ok: boolean }>).find((step) => step.name === 'session')?.ok).toBe(false);
  });

  test('still performs its own diagnostic session probe when credentials exist', async () => {
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push(url);
      if (url.endsWith('/v1/schema')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ name: 'tamdoma-lens-api', apiVersion: 'v1', openapi: '/v1/openapi.json' }),
            { status: 200 }
          )
        );
      }
      if (url.endsWith('/v1/auth/token')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              token: 'scoped-token',
              expiresAt: 1700000900000,
              kind: 'project',
              grantedScopes: ['projects.read', 'annotations.read', 'annotations.resolve']
            }),
            { status: 200 }
          )
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as typeof fetch;

    const result = await doctor(createContext());

    expect(result.ok).toBe(true);
    expect((result.steps as Array<{ name: string; ok: boolean }>).find((step) => step.name === 'session')?.ok).toBe(true);
    expect(requests).toContain('https://lens.example.com/v1/auth/token');
  });
});

describe('lens project', () => {
  test('returns project metadata mapped to the artifact shape', async () => {
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push(url);
      return Promise.resolve(new Response(JSON.stringify({ project: projectFixture }), { status: 200 }));
    }) as typeof fetch;

    const result = await project(createContext());
    expect(result.ok).toBe(true);
    expect(result.project).toEqual({
      id: 'proj_123',
      name: 'Demo Project',
      primaryHost: 'example.com',
      openCount: 4,
      annotationsUpdatedAt: 1700000000000
    });
    expect(requests).toEqual(['https://lens.example.com/v1/projects/proj_123']);
  });
});

describe('lens pull', () => {
  test('pulls the bounded annotation list and writes both artifact files', async () => {
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push(url);
      if (url.endsWith('/v1/projects/proj_123')) {
        return Promise.resolve(new Response(JSON.stringify({ project: projectFixture }), { status: 200 }));
      }
      if (url.includes('/v1/projects/proj_123/annotations?')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              annotations: [
                {
                  id: 'ann_1',
                  page_url: 'https://example.com/a',
                  page_title: 'Page A',
                  target_type: 'text',
                  target_json: JSON.stringify({ quote: 'First note' }),
                  comment: 'Fix spacing',
                  status: 'open',
                  created_at: 1700000000000,
                  updated_at: 1700000000000,
                  resolved_at: null
                },
                {
                  id: 'ann_2',
                  page_url: 'https://example.com/a',
                  page_title: 'Page A',
                  target_type: 'element',
                  target_json: JSON.stringify({ selector: '#hero' }),
                  comment: 'Tighten heading',
                  status: 'resolved',
                  created_at: 1700000000100,
                  updated_at: 1700000000200,
                  resolved_at: 1700000000300
                },
                {
                  id: 'ann_3',
                  page_url: 'https://example.com/b',
                  page_title: 'Page B',
                  target_type: 'page',
                  target_json: JSON.stringify({}),
                  comment: 'Rework this page',
                  status: 'open',
                  created_at: 1700000000400,
                  updated_at: 1700000000400,
                  resolved_at: null
                },
                {
                  id: 'ann_4',
                  page_url: 'https://example.com/c',
                  page_title: 'Page C',
                  target_type: 'element',
                  target_json: JSON.stringify({ kind: 'css', css_selector: '.cta-button' }),
                  comment: 'Adjust button contrast',
                  status: 'open',
                  created_at: 1700000000500,
                  updated_at: 1700000000500,
                  resolved_at: null
                },
                {
                  id: 'ann_5',
                  page_url: 'https://example.com/c',
                  page_title: 'Page C',
                  target_type: 'element',
                  target_json: JSON.stringify({ kind: 'css' }),
                  comment: 'Check this element',
                  status: 'open',
                  created_at: 1700000000600,
                  updated_at: 1700000000600,
                  resolved_at: null
                }
              ]
            }),
            { status: 200 }
          )
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as typeof fetch;

    const ctx = createContext();
    const result = await pull(ctx);
    const output = result.output as { json: string; markdown: string };

    expect(result.ok).toBe(true);
    expect(result.count).toBe(5);
    expect(requests).toEqual([
      'https://lens.example.com/v1/projects/proj_123',
      'https://lens.example.com/v1/projects/proj_123/annotations?status=open'
    ]);

    const snapshot = JSON.parse(fs.readFileSync(output.json, 'utf8')) as {
      annotations: Array<Record<string, unknown>>;
    };
    expect(snapshot.annotations[0]).toMatchObject({
      id: 'ann_1',
      pageUrl: 'https://example.com/a',
      targetType: 'text',
      target: { quote: 'First note' },
      createdAt: 1700000000000
    });
    expect(snapshot.annotations[2]).toMatchObject({
      id: 'ann_3',
      targetType: 'page',
      target: {}
    });
    expect(snapshot.annotations[3].target).toEqual({ kind: 'css', css_selector: '.cta-button' });

    const markdown = fs.readFileSync(output.markdown, 'utf8');
    expect(markdown).toContain('## https://example.com/a');
    expect(markdown).toContain('Fix spacing');
    const markdownLines = markdown.split('\n');
    expect(markdownLines).toContain('- Target: First note');
    expect(markdownLines).toContain('- Target: #hero');
    expect(markdownLines).toContain('- Target: .cta-button');
    expect(markdownLines).toContain('- Target: Whole page');
    expect(markdownLines).toContain('- Target: No target summary available');
  });

  test('fails loudly on invalid target_json instead of writing artifacts', async () => {
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith('/v1/projects/proj_123')) {
        return Promise.resolve(new Response(JSON.stringify({ project: projectFixture }), { status: 200 }));
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            annotations: [
              {
                id: 'ann_bad',
                page_url: 'https://example.com/a',
                page_title: null,
                target_type: 'element',
                target_json: 'not-json',
                comment: 'Broken target',
                status: 'open',
                created_at: 1700000000000,
                updated_at: 1700000000000,
                resolved_at: null
              }
            ]
          }),
          { status: 200 }
        )
      );
    }) as typeof fetch;

    await expect(pull(createContext())).rejects.toThrow('Lens annotation "ann_bad" carries invalid target_json');
  });
});

describe('lens resolve', () => {
  test('requires one explicit annotation id', async () => {
    await expect(resolve(createContext())).rejects.toThrow('--id');
  });

  test('patches the annotation status and returns the generic Ok response', async () => {
    const requests: Array<{ url: string; method: string | undefined; body: string | undefined }> = [];
    globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push({
        url,
        method: init?.method,
        body: typeof init?.body === 'string' ? init.body : undefined
      });
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    }) as typeof fetch;

    const result = await resolve(
      createContext({
        args: { id: 'ann_1', 'confirmed-by-user': 'true' }
      })
    );

    expect(result.ok).toBe(true);
    expect(result.annotationId).toBe('ann_1');
    expect(result.response).toEqual({ ok: true });
    expect(requests[0]).toEqual({
      url: 'https://lens.example.com/v1/projects/proj_123/annotations/ann_1',
      method: 'PATCH',
      body: JSON.stringify({ status: 'resolved' })
    });
  });
});

const PLAINTEXT_KEY = 'lens_pk_live_PLAINTEXT_ONE_TIME_VALUE';

function createBootstrapContext(overrides: Partial<IntegrationContext> = {}): IntegrationContext {
  return createContext({
    apiKey: null,
    agentToken: undefined,
    grantedScopes: undefined,
    missingCredentialEnv: 'LENS_PROJECT_API_KEY_PROD',
    envValues: {
      LENS_PROJECT_ID_PROD: 'proj_123',
      LENS_PARTNER_API_KEY_PROD: 'partner-key'
    },
    ...overrides
  });
}

function mockKeyRoutes(params: {
  reveal: Record<string, unknown>;
  keyRouteStatus?: number;
  keyRouteBody?: string;
}): {
  exchangeBodies: string[];
  keyRequests: Array<{ url: string; method: string | undefined; authorization: string | null }>;
} {
  const exchangeBodies: string[] = [];
  const keyRequests: Array<{ url: string; method: string | undefined; authorization: string | null }> = [];
  globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url.endsWith('/v1/auth/token')) {
      exchangeBodies.push(typeof init?.body === 'string' ? init.body : '');
      return Promise.resolve(
        new Response(
          JSON.stringify({ token: 'partner-scoped-token', expiresAt: 1700000900000, kind: 'partner', grantedScopes: [] }),
          { status: 200 }
        )
      );
    }
    if (url.includes('/v1/projects/proj_123/api-key')) {
      keyRequests.push({
        url,
        method: init?.method,
        authorization: new Headers(init?.headers).get('authorization')
      });
      if (params.keyRouteStatus && params.keyRouteStatus !== 200) {
        return Promise.resolve(new Response(params.keyRouteBody ?? 'forbidden', { status: params.keyRouteStatus }));
      }
      return Promise.resolve(new Response(JSON.stringify(params.reveal), { status: 200 }));
    }
    throw new Error(`Unexpected request: ${url}`);
  }) as typeof fetch;
  return { exchangeBodies, keyRequests };
}

function spyConsoleLog(): { lines: string[]; restore: () => void } {
  const original = console.log;
  const lines: string[] = [];
  console.log = (...args: unknown[]) => {
    lines.push(args.map(String).join(' '));
  };
  return { lines, restore: () => { console.log = original; } };
}

describe('lens mint-key', () => {
  test('module registers mint-key and rotate-key with the right guards', () => {
    expect(Object.keys(lens.commands).sort()).toEqual(['doctor', 'mint-key', 'project', 'pull', 'resolve', 'rotate-key']);
    expect(lens.writeCommands).toEqual(['resolve', 'rotate-key']);
    expect(lens.credentialTolerantCommands).toEqual(['mint-key', 'rotate-key']);
  });

  test('runner refuses rotate-key without explicit confirmation', async () => {
    await expect(runIntegrationCli(['lens', 'rotate-key'], { cwd: process.cwd(), ambientEnv: {} })).rejects.toThrow(
      'Command "rotate-key" requires --confirmed-by-user true'
    );
  });

  test('fresh mint reveals once on stdout and returns a plaintext-free result', async () => {
    const { exchangeBodies, keyRequests } = mockKeyRoutes({
      reveal: { hasActiveKey: true, keyPrefix: 'lens_pk_', keyLast4: 'ALUE', createdAt: 1700000000000, oneTimeApiKey: PLAINTEXT_KEY }
    });
    const spy = spyConsoleLog();
    try {
      const result = await mintKey(createBootstrapContext());

      expect(result).toEqual({
        ok: true,
        action: 'mint-key',
        hasActiveKey: true,
        keyPrefix: 'lens_pk_',
        keyLast4: 'ALUE',
        minted: true,
        revealed: true,
        storeAsEnvVar: 'LENS_PROJECT_API_KEY_PROD'
      });
      expect(JSON.stringify(result)).not.toContain(PLAINTEXT_KEY);

      expect(exchangeBodies).toHaveLength(1);
      expect(JSON.parse(exchangeBodies[0])).toEqual({
        apiKey: 'partner-key',
        requestedScopes: ['projects.read', 'keys.read'],
        ttlSec: 900
      });
      expect(keyRequests).toEqual([
        { url: 'https://lens.example.com/v1/projects/proj_123/api-key', method: 'GET', authorization: 'Bearer partner-scoped-token' }
      ]);

      const output = spy.lines.join('\n');
      expect(output).toContain('SHOWN ONCE');
      expect(output).toContain(PLAINTEXT_KEY);
      expect(output).toContain('Store this value as LENS_PROJECT_API_KEY_PROD in the root .env now.');
    } finally {
      spy.restore();
    }
  });

  test('existing active key yields masked metadata, no reveal, and no rotate call', async () => {
    const { keyRequests } = mockKeyRoutes({
      reveal: { hasActiveKey: true, keyPrefix: 'lens_pk_', keyLast4: 'X9Q2', createdAt: 1700000000000, oneTimeApiKey: null }
    });
    const spy = spyConsoleLog();
    try {
      const result = await mintKey(createBootstrapContext());

      expect(result).toMatchObject({ ok: true, hasActiveKey: true, minted: false, revealed: false });
      expect(keyRequests).toEqual([
        { url: 'https://lens.example.com/v1/projects/proj_123/api-key', method: 'GET', authorization: 'Bearer partner-scoped-token' }
      ]);
      const output = spy.lines.join('\n');
      expect(output).not.toContain('SHOWN ONCE');
      expect(output).toContain('rotate-key');
    } finally {
      spy.restore();
    }
  });

  test('missing partner key env var throws its specific error', async () => {
    await expect(
      mintKey(createBootstrapContext({ envValues: { LENS_PROJECT_ID_PROD: 'proj_123' } }))
    ).rejects.toThrow('Missing required Lens partner key env var: LENS_PARTNER_API_KEY_PROD');
  });

  test('missing partner_api_key_env declaration throws its specific error', async () => {
    const ctx = createBootstrapContext();
    ctx.config = {
      ...ctx.config,
      profiles: { prod: { credentials: { api_key_env: 'LENS_PROJECT_API_KEY_PROD' } } }
    };
    await expect(mintKey(ctx)).rejects.toThrow('Lens config is missing profiles.prod.credentials.partner_api_key_env');
  });

  test('failure-path error text stays plaintext-free', async () => {
    mockKeyRoutes({
      reveal: {},
      keyRouteStatus: 403,
      keyRouteBody: JSON.stringify({ error: { code: 'SCOPE_FORBIDDEN', message: 'missing keys.read' } })
    });
    let thrown: Error | null = null;
    try {
      await mintKey(createBootstrapContext());
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('SCOPE_FORBIDDEN');
    expect(thrown!.message).not.toContain(PLAINTEXT_KEY);
    expect(thrown!.message).not.toContain('partner-key');
  });

  test('malformed success body error text stays plaintext-free', async () => {
    mockKeyRoutes({
      reveal: {
        hasActiveKey: true,
        keyPrefix: 'lens_pk_',
        keyLast4: 'ALUE',
        createdAt: 'bad-created-at',
        oneTimeApiKey: PLAINTEXT_KEY
      }
    });
    let thrown: Error | null = null;
    try {
      await mintKey(createBootstrapContext());
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('expected number createdAt');
    expect(thrown!.message).toContain('/projects/proj_123/api-key');
    expect(thrown!.message).not.toContain(PLAINTEXT_KEY);
    expect(thrown!.message).not.toContain('partner-key');
  });
});

describe('lens rotate-key', () => {
  test('rotates with the full scope set and reveals the new key once', async () => {
    const { exchangeBodies, keyRequests } = mockKeyRoutes({
      reveal: { hasActiveKey: true, keyPrefix: 'lens_pk_', keyLast4: 'NEW1', createdAt: 1700000001000, oneTimeApiKey: PLAINTEXT_KEY }
    });
    const spy = spyConsoleLog();
    try {
      const result = await rotateKey(createBootstrapContext());

      expect(result).toEqual({
        ok: true,
        action: 'rotate-key',
        hasActiveKey: true,
        keyPrefix: 'lens_pk_',
        keyLast4: 'NEW1',
        minted: true,
        revealed: true,
        storeAsEnvVar: 'LENS_PROJECT_API_KEY_PROD'
      });
      expect(JSON.stringify(result)).not.toContain(PLAINTEXT_KEY);

      expect(JSON.parse(exchangeBodies[0])).toEqual({
        apiKey: 'partner-key',
        requestedScopes: ['projects.read', 'keys.read', 'keys.manage'],
        ttlSec: 900
      });
      expect(keyRequests).toEqual([
        {
          url: 'https://lens.example.com/v1/projects/proj_123/api-key/rotate',
          method: 'POST',
          authorization: 'Bearer partner-scoped-token'
        }
      ]);

      const output = spy.lines.join('\n');
      expect(output).toContain('SHOWN ONCE');
      expect(output).toContain(PLAINTEXT_KEY);
    } finally {
      spy.restore();
    }
  });

  test('malformed success body error text stays plaintext-free', async () => {
    mockKeyRoutes({
      reveal: {
        hasActiveKey: true,
        keyPrefix: 'lens_pk_',
        keyLast4: 'NEW1',
        createdAt: 1700000001000,
        oneTimeApiKey: 123
      }
    });
    let thrown: Error | null = null;
    try {
      await rotateKey(createBootstrapContext());
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('expected string or null oneTimeApiKey');
    expect(thrown!.message).toContain('/projects/proj_123/api-key/rotate');
    expect(thrown!.message).not.toContain(PLAINTEXT_KEY);
    expect(thrown!.message).not.toContain('partner-key');
  });
});
