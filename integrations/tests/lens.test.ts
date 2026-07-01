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

function createContext(overrides: Partial<IntegrationContext> = {}): IntegrationContext {
  return {
    integration: 'lens',
    profile: 'local',
    baseUrl: 'https://lens.example.com',
    basePath: '/agent',
    args: {},
    artifactDir: makeTempDir(),
    requiredScopes: ['annotations.read', 'annotations.resolve'],
    apiKey: 'api-key',
    apiKeyEnv: 'LENS_PROJECT_API_KEY_LOCAL',
    envValues: { LENS_PROJECT_ID_LOCAL: 'proj_123' },
    settings: { project_id_env: { local: 'LENS_PROJECT_ID_LOCAL' } },
    missingCredentialEnv: null,
    agentToken: 'agent-token',
    grantedScopes: ['annotations.read', 'annotations.resolve'],
    config: {
      integration: 'lens',
      status: 'active',
      profiles: {
        local: {
          credentials: { api_key_env: 'LENS_PROJECT_API_KEY_LOCAL' }
        }
      },
      auth: {
        base_path: '/agent',
        required_scopes: ['annotations.read', 'annotations.resolve'],
        base_urls: { local: 'https://lens.example.com' }
      },
      commands: ['doctor', 'project', 'pull', 'resolve'],
      settings: { project_id_env: { local: 'LENS_PROJECT_ID_LOCAL' } }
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
      if (url.endsWith('/agent/schema')) {
        return Promise.resolve(new Response(JSON.stringify({ apiVersion: 'v1' }), { status: 200 }));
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
      if (url.endsWith('/agent/schema')) {
        return Promise.resolve(new Response(JSON.stringify({ apiVersion: 'v1' }), { status: 200 }));
      }
      if (url.endsWith('/agent/session/exchange')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              agentToken: 'agent-token',
              grantedScopes: ['annotations.read', 'annotations.resolve']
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
    expect(requests).toContain('https://lens.example.com/agent/session/exchange');
  });
});

describe('lens project', () => {
  test('returns project metadata', async () => {
    globalThis.fetch = mock(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            project: {
              id: 'proj_123',
              name: 'Demo Project',
              primaryHost: 'example.com',
              openCount: 4,
              annotationsUpdatedAt: 1700000000000
            }
          }),
          { status: 200 }
        )
      )
    ) as typeof fetch;

    const result = await project(createContext());
    expect(result.ok).toBe(true);
    expect((result.project as { name: string }).name).toBe('Demo Project');
  });
});

describe('lens pull', () => {
  test('paginates and writes both artifact files', async () => {
    let annotationsCalls = 0;
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith('/agent/project')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              project: {
                id: 'proj_123',
                name: 'Demo Project',
                primaryHost: 'example.com',
                openCount: 2,
                annotationsUpdatedAt: 1700000000000
              }
            }),
            { status: 200 }
          )
        );
      }
      if (url.includes('/agent/annotations?')) {
        annotationsCalls += 1;
        const body =
          annotationsCalls === 1
            ? {
                annotations: [
                  {
                    id: 'ann_1',
                    projectId: 'proj_123',
                    pageUrl: 'https://example.com/a',
                    pageTitle: 'Page A',
                    targetType: 'text',
                    target: { quote: 'First note' },
                    comment: 'Fix spacing',
                    status: 'open',
                    createdAt: 1700000000000,
                    updatedAt: 1700000000000,
                    resolvedAt: null
                  }
                ],
                pageInfo: { nextCursor: 'cursor-1', limit: 200 }
              }
            : {
                annotations: [
                  {
                    id: 'ann_2',
                    projectId: 'proj_123',
                    pageUrl: 'https://example.com/a',
                    pageTitle: 'Page A',
                    targetType: 'element',
                    target: { selector: '#hero' },
                    comment: 'Tighten heading',
                    status: 'resolved',
                    createdAt: 1700000000100,
                    updatedAt: 1700000000200,
                    resolvedAt: 1700000000300
                  }
                ],
                pageInfo: { nextCursor: null, limit: 200 }
              };
        return Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as typeof fetch;

    const ctx = createContext();
    const result = await pull(ctx);
    const output = result.output as { json: string; markdown: string };

    expect(result.ok).toBe(true);
    expect(fs.existsSync(output.json)).toBe(true);
    expect(fs.existsSync(output.markdown)).toBe(true);
    expect(fs.readFileSync(output.markdown, 'utf8')).toContain('## https://example.com/a');
    expect(fs.readFileSync(output.markdown, 'utf8')).toContain('Fix spacing');
  });
});

describe('lens resolve', () => {
  test('requires one explicit annotation id', async () => {
    await expect(resolve(createContext())).rejects.toThrow('--id');
  });

  test('posts resolve request and returns response', async () => {
    const requests: Array<{ url: string; method: string | undefined }> = [];
    globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push({
        url,
        method: init?.method
      });
      return Promise.resolve(
        new Response(
          JSON.stringify({
            ok: true,
            annotationId: 'ann_1',
            status: 'resolved'
          }),
          { status: 200 }
        )
      );
    }) as typeof fetch;

    const result = await resolve(
      createContext({
        args: { id: 'ann_1', 'confirmed-by-user': 'true' }
      })
    );

    expect(result.ok).toBe(true);
    expect((result.response as { annotationId: string }).annotationId).toBe('ann_1');
    expect(requests[0]).toEqual({
      url: 'https://lens.example.com/agent/annotations/ann_1/resolve',
      method: 'POST'
    });
  });
});
