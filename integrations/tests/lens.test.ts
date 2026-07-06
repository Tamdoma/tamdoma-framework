import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import { runIntegrationCli } from '../_runner';
import lens from '../lens/index';
import doctor from '../lens/commands/doctor';
import ensureDomain from '../lens/commands/ensure-domain';
import ensureMockupHost from '../lens/commands/ensure-mockup-host';
import ensureProject from '../lens/commands/ensure-project';
import ensureReviewLink from '../lens/commands/ensure-review-link';
import mintKey from '../lens/commands/mint-key';
import partner from '../lens/commands/partner';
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
  test('module registers all commands with the right guards', () => {
    expect(Object.keys(lens.commands).sort()).toEqual([
      'doctor',
      'ensure-domain',
      'ensure-mockup-host',
      'ensure-project',
      'ensure-review-link',
      'mint-key',
      'partner',
      'project',
      'pull',
      'resolve',
      'rotate-key'
    ]);
    expect(lens.writeCommands).toEqual([
      'resolve',
      'rotate-key',
      'ensure-project',
      'ensure-domain',
      'ensure-mockup-host',
      'ensure-review-link'
    ]);
    expect(lens.credentialTolerantCommands).toEqual([
      'mint-key',
      'rotate-key',
      'ensure-project',
      'ensure-domain',
      'ensure-mockup-host',
      'ensure-review-link',
      'partner'
    ]);
    expect(lens.artifactScopedCommands).toEqual(['pull']);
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

function mockLensFetch(
  handler: (url: string, init?: RequestInit) => Response
): Array<{ url: string; method: string; body: string | undefined }> {
  const requests: Array<{ url: string; method: string; body: string | undefined }> = [];
  globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    requests.push({
      url,
      method: init?.method ?? 'GET',
      body: typeof init?.body === 'string' ? init.body : undefined
    });
    if (url.endsWith('/v1/auth/token')) {
      return Promise.resolve(
        new Response(
          JSON.stringify({ token: 'partner-scoped-token', expiresAt: 1700000900000, kind: 'partner', grantedScopes: [] }),
          { status: 200 }
        )
      );
    }
    return Promise.resolve(handler(url, init));
  }) as typeof fetch;
  return requests;
}

function lensErrorResponse(status: number, code: string, message: string): Response {
  return new Response(JSON.stringify({ error: { code, message } }), { status });
}

const provisionedProjectFixture = {
  id: 'proj_new_1',
  name: 'Acme Site',
  partner_id: 'demo-partner',
  client_slug: 'acme-site'
};

describe('lens ensure-project', () => {
  test('requires --name', async () => {
    await expect(ensureProject(createBootstrapContext())).rejects.toThrow('--name');
  });

  test('runner refuses all four ensure commands without explicit confirmation', async () => {
    for (const command of ['ensure-project', 'ensure-domain', 'ensure-mockup-host', 'ensure-review-link']) {
      await expect(runIntegrationCli(['lens', command], { cwd: process.cwd(), ambientEnv: {} })).rejects.toThrow(
        `Command "${command}" requires --confirmed-by-user true`
      );
    }
  });

  test('existing project is a no-op with no key material and no create call', async () => {
    const requests = mockLensFetch((url) => {
      if (url.endsWith('/v1/projects')) {
        return new Response(JSON.stringify({ projects: [provisionedProjectFixture] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const ctx = createBootstrapContext({ args: { name: 'Acme Site', 'confirmed-by-user': 'true' } });
      const result = await ensureProject(ctx);

      expect(result).toMatchObject({
        ok: true,
        action: 'ensure-project',
        created: false,
        projectId: 'proj_new_1',
        clientSlug: 'acme-site'
      });
      expect(result.keyPrefix).toBeUndefined();
      expect(requests.filter((request) => request.method === 'POST' && request.url.endsWith('/v1/projects'))).toHaveLength(0);
      expect(spy.lines.join('\n')).not.toContain('SHOWN ONCE');

      const artifactPath = path.join(ctx.artifactDir, 'proj_new_1', 'ensure-project.latest.json');
      expect(result.artifact).toBe(artifactPath);
      expect(JSON.parse(fs.readFileSync(artifactPath, 'utf8'))).toMatchObject({ created: false, projectId: 'proj_new_1' });
    } finally {
      spy.restore();
    }
  });

  test('absent project creates once, reveals the key on stdout only, and scopes the exchange minimally', async () => {
    const requests = mockLensFetch((url, init) => {
      if (url.endsWith('/v1/projects') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            project: provisionedProjectFixture,
            apiKey: { oneTimeApiKey: PLAINTEXT_KEY, keyPrefix: 'lens_pk_', keyLast4: 'ALUE', createdAt: 1700000000000 }
          }),
          { status: 201 }
        );
      }
      if (url.endsWith('/v1/projects')) {
        return new Response(JSON.stringify({ projects: [] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const ctx = createBootstrapContext({ args: { name: 'Acme Site', 'confirmed-by-user': 'true' } });
      const result = await ensureProject(ctx);

      expect(result).toMatchObject({
        ok: true,
        action: 'ensure-project',
        created: true,
        projectId: 'proj_new_1',
        clientSlug: 'acme-site',
        keyPrefix: 'lens_pk_',
        keyLast4: 'ALUE'
      });
      expect(JSON.stringify(result)).not.toContain(PLAINTEXT_KEY);

      const exchange = requests.find((request) => request.url.endsWith('/v1/auth/token'));
      expect(JSON.parse(exchange!.body!)).toEqual({
        apiKey: 'partner-key',
        requestedScopes: ['projects.read', 'projects.write'],
        ttlSec: 900
      });
      const create = requests.find((request) => request.method === 'POST' && request.url.endsWith('/v1/projects'));
      expect(JSON.parse(create!.body!)).toEqual({ name: 'Acme Site' });

      const output = spy.lines.join('\n');
      expect(output).toContain('SHOWN ONCE');
      expect(output).toContain(PLAINTEXT_KEY);
      expect(output).toContain('Store the project id proj_new_1 as LENS_PROJECT_ID_PROD in the root .env now.');

      const artifact = fs.readFileSync(result.artifact as string, 'utf8');
      expect(artifact).not.toContain(PLAINTEXT_KEY);
      expect(result.artifact).toBe(path.join(ctx.artifactDir, 'proj_new_1', 'ensure-project.latest.json'));
    } finally {
      spy.restore();
    }
  });
});

const partnerFixture = { id: 'demo-partner', name: 'Demo Partner', mockup_host: 'mockups.example.com' };
const domainFixture = { id: 'dom_1', host: 'mockups.example.com', mode: 'exact', created_at: 1700000000000 };

describe('lens ensure-domain', () => {
  test('fails naming ensure-mockup-host when the partner has no mockup_host', async () => {
    mockLensFetch((url) => {
      if (url.endsWith('/v1/partner')) {
        return new Response(JSON.stringify({ partner: { ...partnerFixture, mockup_host: null } }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    await expect(
      ensureDomain(createBootstrapContext({ args: { 'confirmed-by-user': 'true' } }))
    ).rejects.toThrow('ensure-mockup-host');
  });

  test('registers the partner mockup host with mode exact and the minimal scope set', async () => {
    const requests = mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner')) {
        return new Response(JSON.stringify({ partner: partnerFixture }), { status: 200 });
      }
      if (url.endsWith('/v1/projects/proj_123/domains') && init?.method === 'POST') {
        return new Response(JSON.stringify({ domain: domainFixture }), { status: 201 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const result = await ensureDomain(createBootstrapContext({ args: { 'confirmed-by-user': 'true' } }));

      expect(result).toMatchObject({
        ok: true,
        action: 'ensure-domain',
        created: true,
        projectId: 'proj_123',
        domainId: 'dom_1',
        host: 'mockups.example.com',
        mode: 'exact'
      });
      const exchange = requests.find((request) => request.url.endsWith('/v1/auth/token'));
      expect(JSON.parse(exchange!.body!).requestedScopes).toEqual(['partner.read', 'domains.read', 'domains.write']);
      const create = requests.find((request) => request.method === 'POST' && request.url.endsWith('/domains'));
      expect(JSON.parse(create!.body!)).toEqual({ host: 'mockups.example.com', mode: 'exact' });
    } finally {
      spy.restore();
    }
  });

  test('treats a code-checked 409 DOMAIN_EXISTS as idempotent success', async () => {
    mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner')) {
        return new Response(JSON.stringify({ partner: partnerFixture }), { status: 200 });
      }
      if (url.endsWith('/v1/projects/proj_123/domains') && init?.method === 'POST') {
        return lensErrorResponse(409, 'DOMAIN_EXISTS', 'host already registered');
      }
      if (url.endsWith('/v1/projects/proj_123/domains')) {
        return new Response(JSON.stringify({ domains: [domainFixture] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const result = await ensureDomain(createBootstrapContext({ args: { 'confirmed-by-user': 'true' } }));
      expect(result).toMatchObject({ ok: true, created: false, domainId: 'dom_1' });
    } finally {
      spy.restore();
    }
  });

  test('propagates every other error with full typed context', async () => {
    mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner')) {
        return new Response(JSON.stringify({ partner: partnerFixture }), { status: 200 });
      }
      if (url.endsWith('/v1/projects/proj_123/domains') && init?.method === 'POST') {
        return lensErrorResponse(403, 'SCOPE_FORBIDDEN', 'missing domains.write');
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    let thrown: Error | null = null;
    try {
      await ensureDomain(createBootstrapContext({ args: { 'confirmed-by-user': 'true' } }));
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('SCOPE_FORBIDDEN');
    expect(thrown!.message).toContain('POST');
    expect(thrown!.message).toContain('/projects/proj_123/domains');
  });
});

describe('lens partner', () => {
  test('reads the partner record with only partner.read and never mutates', async () => {
    const requests = mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner') && (init?.method ?? 'GET') === 'GET') {
        return new Response(JSON.stringify({ partner: partnerFixture }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });

    const ctx = createBootstrapContext();
    const result = await partner(ctx);

    expect(result).toMatchObject({
      ok: true,
      action: 'partner',
      partner: { id: 'demo-partner', name: 'Demo Partner', mockupHost: 'mockups.example.com' }
    });

    const exchange = requests.find((request) => request.url.endsWith('/v1/auth/token'));
    expect(JSON.parse(exchange!.body!).requestedScopes).toEqual(['partner.read']);
    const partnerRequests = requests.filter((request) => request.url.endsWith('/v1/partner'));
    expect(partnerRequests).toEqual([{ url: 'https://lens.example.com/v1/partner', method: 'GET', body: undefined }]);
    expect(requests.filter((request) => request.method !== 'GET' && !request.url.endsWith('/v1/auth/token'))).toHaveLength(0);

    const artifactPath = path.join(ctx.artifactDir, 'partner.latest.json');
    expect(result.artifact).toBe(artifactPath);
    expect(JSON.parse(fs.readFileSync(artifactPath, 'utf8'))).toMatchObject({
      action: 'partner',
      partner: { mockupHost: 'mockups.example.com' }
    });
  });

  test('dispatches through the runner without LENS_PROJECT_API_KEY_PROD or a write guard', async () => {
    globalThis.fetch = mock(() => {
      throw new Error('Unexpected request');
    }) as typeof fetch;

    await expect(runIntegrationCli(['lens', 'partner'], { cwd: process.cwd(), ambientEnv: {} })).rejects.toThrow(
      'Missing required Lens partner key env var: LENS_PARTNER_API_KEY_PROD'
    );
  });

  test('propagates typed LensHttpError context on failure', async () => {
    mockLensFetch((url) => {
      if (url.endsWith('/v1/partner')) {
        return lensErrorResponse(403, 'SCOPE_FORBIDDEN', 'missing partner.read');
      }
      throw new Error(`Unexpected request: ${url}`);
    });

    let thrown: Error | null = null;
    try {
      await partner(createBootstrapContext());
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.name).toBe('LensHttpError');
    expect(thrown!.message).toContain('SCOPE_FORBIDDEN');
    expect(thrown!.message).toContain('GET');
    expect(thrown!.message).toContain('/partner');
  });
});

describe('lens ensure-mockup-host', () => {
  test('requires --host', async () => {
    await expect(ensureMockupHost(createBootstrapContext())).rejects.toThrow('--host');
  });

  test('sets mockup_host when it is currently null', async () => {
    const requests = mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner') && init?.method === 'PATCH') {
        return new Response(JSON.stringify({ partner: partnerFixture }), { status: 200 });
      }
      if (url.endsWith('/v1/partner')) {
        return new Response(JSON.stringify({ partner: { ...partnerFixture, mockup_host: null } }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const ctx = createBootstrapContext({ args: { host: 'mockups.example.com', 'confirmed-by-user': 'true' } });
      const result = await ensureMockupHost(ctx);

      expect(result).toMatchObject({ ok: true, action: 'ensure-mockup-host', updated: true, mockupHost: 'mockups.example.com' });
      const exchange = requests.find((request) => request.url.endsWith('/v1/auth/token'));
      expect(JSON.parse(exchange!.body!).requestedScopes).toEqual(['partner.read', 'partner.write']);
      const patch = requests.find((request) => request.method === 'PATCH');
      expect(JSON.parse(patch!.body!)).toEqual({ mockup_host: 'mockups.example.com' });
      expect(result.artifact).toBe(path.join(ctx.artifactDir, 'ensure-mockup-host.latest.json'));
    } finally {
      spy.restore();
    }
  });

  test('never overwrites an existing mockup_host and reports the current value', async () => {
    const requests = mockLensFetch((url) => {
      if (url.endsWith('/v1/partner')) {
        return new Response(JSON.stringify({ partner: partnerFixture }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const result = await ensureMockupHost(
        createBootstrapContext({ args: { host: 'other.example.com', 'confirmed-by-user': 'true' } })
      );

      expect(result).toMatchObject({ ok: true, updated: false, mockupHost: 'mockups.example.com' });
      expect(requests.filter((request) => request.method === 'PATCH')).toHaveLength(0);
      expect(spy.lines.join('\n')).toContain('already set to "mockups.example.com"');
    } finally {
      spy.restore();
    }
  });
});

const reviewLinkFixture = {
  id: 'rl_1',
  label: 'Client review',
  createdAt: 1700000000000,
  revokedAt: null,
  status: 'active',
  startUrl: 'https://mockups.example.com/acme-site/',
  url: 'https://lens.example.com/review/rl_token_1'
};

describe('lens ensure-review-link', () => {
  test('requires --start-url', async () => {
    await expect(ensureReviewLink(createBootstrapContext())).rejects.toThrow('--start-url');
  });

  test('reuses an active link whose normalized startUrl matches', async () => {
    const requests = mockLensFetch((url) => {
      if (url.endsWith('/v1/projects/proj_123/review-links')) {
        return new Response(JSON.stringify({ reviewLinks: [reviewLinkFixture] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const result = await ensureReviewLink(
        createBootstrapContext({
          args: { 'start-url': 'https://mockups.example.com/acme-site', 'confirmed-by-user': 'true' }
        })
      );

      expect(result).toMatchObject({
        ok: true,
        action: 'ensure-review-link',
        created: false,
        projectId: 'proj_123',
        reviewLinkId: 'rl_1',
        url: 'https://lens.example.com/review/rl_token_1'
      });
      expect(requests.filter((request) => request.method === 'POST' && request.url.endsWith('/review-links'))).toHaveLength(0);
      const exchange = requests.find((request) => request.url.endsWith('/v1/auth/token'));
      expect(JSON.parse(exchange!.body!).requestedScopes).toEqual(['review-links.read', 'review-links.write']);
    } finally {
      spy.restore();
    }
  });

  test('creates a link when no active one matches', async () => {
    const requests = mockLensFetch((url, init) => {
      if (url.endsWith('/v1/projects/proj_123/review-links') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({ reviewLinkId: 'rl_2', reviewToken: 'rl_token_2', url: 'https://lens.example.com/review/rl_token_2' }),
          { status: 201 }
        );
      }
      if (url.endsWith('/v1/projects/proj_123/review-links')) {
        return new Response(JSON.stringify({ reviewLinks: [{ ...reviewLinkFixture, status: 'revoked' }] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const result = await ensureReviewLink(
        createBootstrapContext({
          args: { 'start-url': 'https://mockups.example.com/acme-site/', label: 'Client review', 'confirmed-by-user': 'true' }
        })
      );

      expect(result).toMatchObject({
        ok: true,
        created: true,
        reviewLinkId: 'rl_2',
        url: 'https://lens.example.com/review/rl_token_2',
        startUrl: 'https://mockups.example.com/acme-site/',
        label: 'Client review'
      });
      expect(result.reviewToken).toBeUndefined();
      const create = requests.find((request) => request.method === 'POST' && request.url.endsWith('/review-links'));
      expect(JSON.parse(create!.body!)).toEqual({ startUrl: 'https://mockups.example.com/acme-site/', label: 'Client review' });
    } finally {
      spy.restore();
    }
  });

  test('START_URL_NOT_ALLOWED propagates naming the prerequisite commands', async () => {
    mockLensFetch((url, init) => {
      if (url.endsWith('/v1/projects/proj_123/review-links') && init?.method === 'POST') {
        return lensErrorResponse(400, 'START_URL_NOT_ALLOWED', 'start URL is outside the allowed hosts');
      }
      if (url.endsWith('/v1/projects/proj_123/review-links')) {
        return new Response(JSON.stringify({ reviewLinks: [] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    let thrown: Error | null = null;
    try {
      await ensureReviewLink(
        createBootstrapContext({ args: { 'start-url': 'https://elsewhere.example.com/x', 'confirmed-by-user': 'true' } })
      );
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('START_URL_NOT_ALLOWED');
    expect(thrown!.message).toContain('ensure-mockup-host');
    expect(thrown!.message).toContain('ensure-domain');
  });
});
