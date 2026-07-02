import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import doctor from '../lens/commands/doctor';
import project from '../lens/commands/project';
import pull from '../lens/commands/pull';
import resolve from '../lens/commands/resolve';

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
          credentials: { api_key_env: 'LENS_PROJECT_API_KEY_PROD' }
        }
      },
      auth: {
        base_path: '/v1',
        exchange_path: '/auth/token',
        token_field: 'token',
        required_scopes: ['projects.read', 'annotations.read', 'annotations.resolve'],
        base_urls: { prod: 'https://lens.example.com' }
      },
      commands: ['doctor', 'project', 'pull', 'resolve'],
      settings: {
        project_id_env: 'LENS_PROJECT_ID_PROD',
        documented_credential_envs: ['LENS_PARTNER_API_KEY_PROD']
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
