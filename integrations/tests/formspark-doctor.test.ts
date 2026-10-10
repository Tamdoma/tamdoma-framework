import { describe, expect, mock, test, afterEach } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import doctor from '../formspark/commands/doctor';

const originalFetch = globalThis.fetch;
const TOKEN = 'secret-token-literal-001';

const ALL_SCOPES = ['workspaces:read', 'forms:read', 'forms:write'];

function createContext(overrides: Partial<IntegrationContext> = {}): IntegrationContext {
  return {
    integration: 'formspark',
    profile: 'prod',
    args: {},
    artifactDir: '/tmp/formspark-doctor-test',
    apiKey: TOKEN,
    apiKeyEnv: 'FORMSPARK_TOKEN',
    envValues: {
      FORMSPARK_TOKEN: TOKEN,
      FORMSPARK_WORKSPACE_ID: 'ws-paid',
      BOTPOISON_PUBLIC_KEY: 'pk-visible-1'
    },
    settings: {
      base_url: 'https://api.formspark.io/public/v1',
      workspace_id_env: 'FORMSPARK_WORKSPACE_ID',
      botpoison_public_key_env: 'BOTPOISON_PUBLIC_KEY'
    },
    missingCredentialEnv: null,
    config: { integration: 'formspark', status: 'active' },
    ...overrides
  };
}

function jsonResponse(status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}

interface ApiStub {
  me?: { status?: number; payload?: unknown };
  workspaces?: unknown[];
  forms?: Record<string, unknown[]>;
}

const DEFAULT_STUB: Required<ApiStub> = {
  me: {
    status: 200,
    payload: { name: 'agency-token', scopes: ALL_SCOPES, expiresAt: '2030-01-01T00:00:00.000Z' }
  },
  workspaces: [
    { id: 'ws-paid', name: 'Client workspace', plan: 'BUNDLE_50000', submissionsQuota: 50000 },
    { id: 'ws-free', name: 'Legacy workspace', plan: 'FREE', submissionsQuota: 100 }
  ],
  forms: { 'ws-paid': [{ id: 'form-1' }, { id: 'form-2' }] }
};

function stubApi(stub: ApiStub = {}): Array<{ url: string; authorization: string | null }> {
  const resolved = { ...DEFAULT_STUB, ...stub };
  const calls: Array<{ url: string; authorization: string | null }> = [];
  globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const headers = init?.headers as Record<string, string> | undefined;
    calls.push({ url, authorization: headers?.authorization ?? null });
    const parsed = new URL(url);
    // ponytail: client.listAll currently emits base_url + full pathname (path doubled); match on
    // the trailing segment so the stub works whether or not that is fixed upstream.
    if (parsed.pathname.endsWith('/me')) {
      const me = resolved.me;
      return Promise.resolve(jsonResponse(me.status ?? 200, me.payload ?? {}));
    }
    if (parsed.pathname.endsWith('/workspaces')) {
      return Promise.resolve(jsonResponse(200, { data: resolved.workspaces, hasMore: false, nextCursor: null }));
    }
    if (parsed.pathname.endsWith('/forms')) {
      const workspaceId = parsed.searchParams.get('workspaceId') ?? '';
      return Promise.resolve(
        jsonResponse(200, { data: resolved.forms[workspaceId] ?? [], hasMore: false, nextCursor: null })
      );
    }
    return Promise.resolve(jsonResponse(404, { status: 404, code: 'not_found', detail: 'unknown path' }));
  }) as typeof fetch;
  return calls;
}

afterEach(() => {
  globalThis.fetch = originalFetch;
});

interface DoctorStep {
  name: string;
  ok: boolean;
  detail: string;
}

interface DoctorResult {
  ok: boolean;
  status: string;
  steps: DoctorStep[];
  problems: Array<{ type: string; detail?: string }>;
  token?: { scopes: string[]; expiresAt: string | null };
  workspace?: { id: string; plan: string; submissionsQuota: number; formCount: number | null } | null;
  workspaces?: Array<{ id: string; plan: string; submissionsQuota: number; free: boolean }>;
}

async function runDoctor(ctx: IntegrationContext): Promise<DoctorResult> {
  return (await doctor(ctx)) as unknown as DoctorResult;
}

function step(result: DoctorResult, name: string): DoctorStep {
  const found = result.steps.find((s) => s.name === name);
  if (!found) throw new Error('step missing: ' + name);
  return found;
}

function problemTypes(result: DoctorResult): string[] {
  return result.problems.map((problem) => problem.type);
}

describe('formspark doctor', () => {
  test('reports ready with structured token, workspace and workspace list on a healthy setup', async () => {
    const calls = stubApi();
    const result = await runDoctor(createContext());

    expect(result.ok).toBe(true);
    expect(result.status).toBe('ready');
    expect(result.problems).toEqual([]);
    expect(result.steps.map((s) => s.name)).toEqual(['config', 'env', 'token', 'workspaces', 'workspace']);
    expect(result.steps.every((s) => s.ok)).toBe(true);

    expect(result.token).toEqual({ scopes: ALL_SCOPES, expiresAt: '2030-01-01T00:00:00.000Z' });
    expect(result.workspace).toEqual({ id: 'ws-paid', plan: 'BUNDLE_50000', submissionsQuota: 50000, formCount: 2 });
    expect(result.workspaces).toEqual([
      { id: 'ws-paid', plan: 'BUNDLE_50000', submissionsQuota: 50000, free: false },
      { id: 'ws-free', plan: 'FREE', submissionsQuota: 100, free: true }
    ]);

    const calledPaths = calls.map((c) => new URL(c.url).pathname);
    expect(calledPaths.some((p) => p.endsWith('/me'))).toBe(true);
    expect(calledPaths.some((p) => p.endsWith('/workspaces'))).toBe(true);
    expect(calledPaths.some((p) => p.endsWith('/forms'))).toBe(true);
    expect(calls).toHaveLength(3);
  });

  test('flags action-needed with missing-env names when the token env is absent and skips API calls', async () => {
    const calls = stubApi();
    const ctx = createContext({
      apiKey: null,
      missingCredentialEnv: 'FORMSPARK_TOKEN',
      envValues: { FORMSPARK_WORKSPACE_ID: 'ws-paid', BOTPOISON_PUBLIC_KEY: 'pk-visible-1' }
    });
    const result = await runDoctor(ctx);

    expect(result.ok).toBe(false);
    expect(result.status).toBe('action-needed');
    expect(step(result, 'env').ok).toBe(false);
    expect(step(result, 'env').detail).toContain('FORMSPARK_TOKEN');
    expect(step(result, 'token').ok).toBe(false);
    expect(step(result, 'workspace').ok).toBe(false);
    expect(problemTypes(result)).toEqual(['missing-env']);
    expect(result.problems[0]?.detail).toContain('FORMSPARK_TOKEN');
    expect(calls).toHaveLength(0);
  });

  test('names FORMSPARK_WORKSPACE_ID when it is absent and skips the workspace check', async () => {
    stubApi();
    const ctx = createContext({
      envValues: { FORMSPARK_TOKEN: TOKEN, BOTPOISON_PUBLIC_KEY: 'pk-visible-1' }
    });
    const result = await runDoctor(ctx);

    expect(result.ok).toBe(false);
    expect(step(result, 'env').ok).toBe(false);
    expect(step(result, 'env').detail).toContain('FORMSPARK_WORKSPACE_ID');
    expect(step(result, 'workspace').ok).toBe(false);
    const missing = result.problems.find((p) => p.type === 'missing-env');
    expect(missing?.detail).toContain('FORMSPARK_WORKSPACE_ID');
    // workspaces list is still fetched; only the per-workspace check is skipped
    expect(result.workspaces).toHaveLength(2);
  });

  test('flags a FREE plan on the configured workspace', async () => {
    stubApi({ workspaces: [{ id: 'ws-paid', name: 'W', plan: 'FREE', submissionsQuota: 100 }], forms: {} });
    const result = await runDoctor(createContext());

    expect(result.ok).toBe(false);
    expect(step(result, 'workspace').ok).toBe(false);
    expect(problemTypes(result)).toContain('workspace-free');
    expect(result.workspace?.plan).toBe('FREE');
  });

  test('names the missing scope when the token lacks forms:write', async () => {
    stubApi({ me: { payload: { name: 't', scopes: ['workspaces:read', 'forms:read'], expiresAt: null } } });
    const result = await runDoctor(createContext());

    expect(result.ok).toBe(false);
    expect(step(result, 'token').ok).toBe(false);
    expect(problemTypes(result)).toEqual(['missing-scope']);
    expect(result.problems[0]?.detail).toContain('forms:write');
    expect(result.token?.expiresAt).toBeNull();
    // workspaces still listed for visibility even though the token check failed
    expect(result.workspaces).toHaveLength(2);
  });

  test('flags zero submissions quota on the configured workspace', async () => {
    stubApi({ workspaces: [{ id: 'ws-paid', name: 'W', plan: 'BUNDLE_50000', submissionsQuota: 0 }], forms: {} });
    const result = await runDoctor(createContext());

    expect(result.ok).toBe(false);
    expect(problemTypes(result)).toContain('workspace-no-quota');
  });

  test('reports workspace-not-found when the configured id is not in the list', async () => {
    stubApi({ workspaces: [{ id: 'ws-other', name: 'W', plan: 'BUNDLE_50000', submissionsQuota: 10 }] });
    const result = await runDoctor(createContext());

    expect(result.ok).toBe(false);
    expect(step(result, 'workspace').ok).toBe(false);
    expect(problemTypes(result)).toContain('workspace-not-found');
    expect(result.workspace).toBeNull();
  });

  test('reports an expired token', async () => {
    stubApi({ me: { payload: { name: 't', scopes: ALL_SCOPES, expiresAt: '2020-01-01T00:00:00.000Z' } } });
    const result = await runDoctor(createContext());

    expect(result.ok).toBe(false);
    expect(problemTypes(result)).toContain('token-expired');
  });

  test('reports an unavailable count and action-needed after form-list retries fail', async () => {
    stubApi();
    const healthyFetch: typeof fetch = globalThis.fetch;
    let formListAttempts: number = 0;
    globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit): Promise<Response> => {
      if (new URL(input as string).pathname === '/public/v1/forms') {
        formListAttempts += 1;
        return Promise.resolve(jsonResponse(500, { status: 500, code: 'internal_error', detail: 'provider unavailable' }));
      }
      return healthyFetch(input, init);
    }) as typeof fetch;

    const result: DoctorResult = await runDoctor(createContext());

    expect(result.ok).toBe(false);
    expect(result.status).toBe('action-needed');
    expect(step(result, 'workspace').ok).toBe(false);
    expect(problemTypes(result)).toEqual(['forms-check-failed']);
    expect(result.workspace).toEqual({ id: 'ws-paid', plan: 'BUNDLE_50000', submissionsQuota: 50000, formCount: null });
    expect(formListAttempts).toBe(3);
  });

  test('the serialized result never contains the token value', async () => {
    stubApi();
    const result = await runDoctor(createContext());

    expect(JSON.stringify(result)).not.toContain(TOKEN);
  });
});
