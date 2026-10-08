import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import doctor from '../lens/commands/doctor';
import upload from '../lens/commands/upload';
import { LENS_MOCKUP_CONTENT_TYPES, LENS_MOCKUP_MAX_FILE_BYTES } from '../lens/mockup-types';
import {
  LensSchemaDiscoveryError,
  checkMockupSupport,
  fetchLensSchema,
  type LensSchemaBody
} from '../lens/mockup-support';

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];

function makeTempDir(): string {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-lens-support-'));
  tempDirs.push(tempDir);
  return tempDir;
}

function liveSchemaBody(): LensSchemaBody {
  const fixture = JSON.parse(
    fs.readFileSync(path.join(import.meta.dir, 'fixtures', 'lens-schema', 'live.json'), 'utf8')
  ) as { body: LensSchemaBody };
  return fixture.body;
}

function malformedMimeResponse(): Response {
  const body: LensSchemaBody = liveSchemaBody();
  return new Response(JSON.stringify({ ...body, mockupContentTypes: { ...body.mockupContentTypes, '.vtt': 42 } }));
}

function createSupportContext(overrides: Partial<IntegrationContext> = {}): IntegrationContext {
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
      profiles: { prod: { credentials: { api_key_env: 'LENS_PROJECT_API_KEY_PROD' } } },
      auth: {
        base_path: '/v1',
        exchange_path: '/auth/token',
        token_field: 'token',
        required_scopes: ['projects.read'],
        base_urls: { prod: 'https://lens.example.com' }
      },
      commands: ['doctor', 'upload'],
      settings: { project_id_env: 'LENS_PROJECT_ID_PROD' }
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

describe('checkMockupSupport', () => {
  test('recorded live schema supports the whole copy', () => {
    expect(checkMockupSupport(LENS_MOCKUP_CONTENT_TYPES, LENS_MOCKUP_MAX_FILE_BYTES, liveSchemaBody())).toEqual([]);
  });

  test('schema lacking .vtt names the type and deploy Lens first', () => {
    const body = liveSchemaBody();
    const { '.vtt': _dropped, ...rest } = body.mockupContentTypes;
    const gaps = checkMockupSupport(LENS_MOCKUP_CONTENT_TYPES, LENS_MOCKUP_MAX_FILE_BYTES, { ...body, mockupContentTypes: rest });
    expect(gaps).toHaveLength(1);
    expect(gaps[0]!.detail).toContain('.vtt');
    expect(gaps[0]!.detail).toContain('deploy Lens first');
  });

  test('short Lens limit names the shortfall and deploy Lens first', () => {
    const body = liveSchemaBody();
    const gaps = checkMockupSupport(LENS_MOCKUP_CONTENT_TYPES, LENS_MOCKUP_MAX_FILE_BYTES, {
      ...body,
      limits: { ...body.limits, mockupMaxFileBytes: 10485760 }
    });
    expect(gaps).toHaveLength(1);
    expect(gaps[0]!.detail).toContain('10485760');
    expect(gaps[0]!.detail).toContain('deploy Lens first');
  });

  test('extra Lens types and a larger limit pass without widening the copy', () => {
    const body = liveSchemaBody();
    const gaps = checkMockupSupport(LENS_MOCKUP_CONTENT_TYPES, LENS_MOCKUP_MAX_FILE_BYTES, {
      ...body,
      mockupContentTypes: { ...body.mockupContentTypes, '.avif': 'image/avif' },
      limits: { ...body.limits, mockupMaxFileBytes: 52428800 }
    });
    expect(gaps).toEqual([]);
    expect('.avif' in LENS_MOCKUP_CONTENT_TYPES).toBe(false);
  });
});

describe('fetchLensSchema discovery failures', () => {
  test('non-string MIME reports structured discovery failure', async () => {
    globalThis.fetch = mock(() => Promise.resolve(malformedMimeResponse())) as typeof fetch;
    await expect(fetchLensSchema('https://lens.example.com', '/v1')).rejects.toMatchObject({
      name: 'LensSchemaDiscoveryError',
      url: 'https://lens.example.com/v1/schema',
      status: 200,
      snippet: await malformedMimeResponse().text().then((body: string): string => body.slice(0, 200))
    });
  });

  test('denied schema reports URL, status, and response with support unknown', async () => {
    globalThis.fetch = mock(() => Promise.resolve(new Response('forbidden-body', { status: 403 }))) as typeof fetch;
    let thrown: Error | null = null;
    try {
      await fetchLensSchema('https://lens.example.com', '/v1');
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).toBeInstanceOf(LensSchemaDiscoveryError);
    expect(thrown!.message).toContain('https://lens.example.com/v1/schema');
    expect(thrown!.message).toContain('403');
    expect(thrown!.message).toContain('forbidden-body');
    expect(thrown!.message).toContain('support unknown');
  });

  test('malformed body reports URL, status, and response with support unknown', async () => {
    globalThis.fetch = mock(() => Promise.resolve(new Response('not-json{{{', { status: 200 }))) as typeof fetch;
    let thrown: Error | null = null;
    try {
      await fetchLensSchema('https://lens.example.com', '/v1');
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).toBeInstanceOf(LensSchemaDiscoveryError);
    expect(thrown!.message).toContain('https://lens.example.com/v1/schema');
    expect(thrown!.message).toContain('not-json');
    expect(thrown!.message).toContain('support unknown');
  });

  test('schema without type fields reports support unknown', async () => {
    globalThis.fetch = mock(() =>
      Promise.resolve(new Response(JSON.stringify({ name: 'tamdoma-lens-api', apiVersion: 'v1', openapi: '/v1/openapi.json' }), { status: 200 }))
    ) as typeof fetch;
    await expect(fetchLensSchema('https://lens.example.com', '/v1')).rejects.toThrow('support unknown');
  });
});

function mockDoctorFetch(schemaResponse: Response): void {
  globalThis.fetch = mock((input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url.endsWith('/v1/schema')) return Promise.resolve(schemaResponse.clone());
    if (url.endsWith('/v1/auth/token')) {
      return Promise.resolve(
        new Response(JSON.stringify({ token: 't', expiresAt: 1, kind: 'project', grantedScopes: [] }), { status: 200 })
      );
    }
    throw new Error(`Unexpected request: ${url}`);
  }) as typeof fetch;
}

describe('doctor support step', () => {
  test('non-string MIME leaves support unknown with discovery context', async () => {
    mockDoctorFetch(malformedMimeResponse());
    const result = await doctor(createSupportContext());
    const steps = result.steps as Array<{ name: string; ok: boolean; detail: string }>;
    const schema = steps.find((step) => step.name === 'schema')!;
    const support = steps.find((step) => step.name === 'support')!;
    expect(schema.ok).toBe(false);
    expect(schema.detail).toContain('https://lens.example.com/v1/schema');
    expect(schema.detail).toContain('200');
    expect(schema.detail).toContain(await malformedMimeResponse().text().then((body: string): string => body.slice(0, 200)));
    expect(support.ok).toBe(false);
    expect(support.detail.toLowerCase()).toContain('support unknown');
    expect(support.detail).toContain('repair access');
  });

  test('recorded live schema yields a passing support step', async () => {
    mockDoctorFetch(new Response(JSON.stringify(liveSchemaBody()), { status: 200 }));
    const result = await doctor(createSupportContext());
    expect(result.ok).toBe(true);
    expect((result.steps as Array<{ name: string; ok: boolean }>).find((step) => step.name === 'support')?.ok).toBe(true);
  });

  test('schema lacking .vtt fails support naming the type and deploy Lens first', async () => {
    const body = liveSchemaBody();
    const { '.vtt': _dropped, ...rest } = body.mockupContentTypes;
    mockDoctorFetch(new Response(JSON.stringify({ ...body, mockupContentTypes: rest }), { status: 200 }));
    const result = await doctor(createSupportContext());
    expect(result.ok).toBe(false);
    const support = (result.steps as Array<{ name: string; ok: boolean; detail: string }>).find((step) => step.name === 'support')!;
    expect(support.ok).toBe(false);
    expect(support.detail).toContain('.vtt');
    expect(support.detail).toContain('deploy Lens first');
  });

  test('denied schema fails support with URL, status, response, and unknown', async () => {
    mockDoctorFetch(new Response('denied', { status: 403 }));
    const result = await doctor(createSupportContext());
    const steps = result.steps as Array<{ name: string; ok: boolean; detail: string }>;
    expect(steps.find((step) => step.name === 'schema')?.ok).toBe(false);
    const support = steps.find((step) => step.name === 'support')!;
    expect(support.ok).toBe(false);
    expect(support.detail).toContain('unknown');
  });
});

describe('upload support gate', () => {
  function writeValidDir(): string {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, 'index.html'), '<html>ok</html>');
    return dir;
  }

  test('non-string MIME stops before writes with discovery context', async () => {
    const methods: string[] = [];
    globalThis.fetch = mock((_input: string | URL | Request, init?: RequestInit) => {
      methods.push(init?.method ?? 'GET');
      return Promise.resolve(malformedMimeResponse());
    }) as typeof fetch;
    await expect(upload(createSupportContext({ args: { dir: writeValidDir(), 'agent-acknowledged-write': 'true' } })))
      .rejects.toMatchObject({
        name: 'LensSchemaDiscoveryError',
        url: 'https://lens.example.com/v1/schema',
        status: 200,
        snippet: await malformedMimeResponse().text().then((body: string): string => body.slice(0, 200))
      });
    expect(methods).toEqual(['GET']);
  });

  test('missing .vtt stops before any upload or prune with zero POST/DELETE', async () => {
    const body = liveSchemaBody();
    const { '.vtt': _dropped, ...rest } = body.mockupContentTypes;
    const methods: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      methods.push(init?.method ?? 'GET');
      if (url.endsWith('/v1/schema')) {
        return Promise.resolve(new Response(JSON.stringify({ ...body, mockupContentTypes: rest }), { status: 200 }));
      }
      throw new Error(`Unexpected request past the gate: ${init?.method ?? 'GET'} ${url}`);
    }) as typeof fetch;
    let thrown: Error | null = null;
    try {
      await upload(createSupportContext({ args: { dir: writeValidDir(), 'agent-acknowledged-write': 'true' } }));
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('.vtt');
    expect(thrown!.message).toContain('deploy Lens first');
    expect(methods).toEqual(['GET']);
  });

  test('denied schema stops with URL, status, response, and unknown', async () => {
    const methods: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
      methods.push(init?.method ?? 'GET');
      return Promise.resolve(new Response('denied', { status: 403 }));
    }) as typeof fetch;
    let thrown: Error | null = null;
    try {
      await upload(createSupportContext({ args: { dir: writeValidDir(), 'agent-acknowledged-write': 'true' } }));
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).toBeInstanceOf(LensSchemaDiscoveryError);
    expect(thrown!.message).toContain('/v1/schema');
    expect(thrown!.message).toContain('403');
    expect(thrown!.message).toContain('support unknown');
    expect(methods).toEqual(['GET']);
  });
});
