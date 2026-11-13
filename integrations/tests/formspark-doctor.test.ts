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
  workspacesError?: { status: number; payload: unknown } | null;
  forms?: Record<string, unknown[]>;
  formsFailures?: Record<string, number>;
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
  workspacesError: null,
  forms: { 'ws-paid': [{ id: 'form-1' }, { id: 'form-2' }] },
  formsFailures: {}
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
      if (resolved.workspacesError !== null) {
        return Promise.resolve(jsonResponse(resolved.workspacesError.status, resolved.workspacesError.payload));
      }
      return Promise.resolve(jsonResponse(200, { data: resolved.workspaces, hasMore: false, nextCursor: null }));
    }
    if (parsed.pathname.endsWith('/forms')) {
      const workspaceId = parsed.searchParams.get('workspaceId') ?? '';
      const failure = resolved.formsFailures[workspaceId];
      if (failure !== undefined) {
        return Promise.resolve(
          jsonResponse(failure, { status: failure, code: 'internal_error', detail: 'provider unavailable' })
        );
      }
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
  info: Array<{ type: string; key?: string; detail?: string }>;
  token?: { scopes: string[]; expiresAt: string | null };
  workspace?: { id: string; plan: string; submissionsQuota: number; formCount: number | null } | null;
  workspaces?: Array<{ id: string; plan: string; submissionsQuota: number; free: boolean; formCount: number | null }>;
}

function formsWorkspaceIds(calls: Array<{ url: string; authorization: string | null }>): Array<string | null> {
  return calls
    .filter((call) => new URL(call.url).pathname.endsWith('/forms'))
    .map((call) => new URL(call.url).searchParams.get('workspaceId'));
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
      { id: 'ws-paid', plan: 'BUNDLE_50000', submissionsQuota: 50000, free: false, formCount: 2 },
      { id: 'ws-free', plan: 'FREE', submissionsQuota: 100, free: true, formCount: null }
    ]);
    expect(result.info).toEqual([]);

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
    expect(result.info).toEqual([]);
    expect(calls).toHaveLength(0);
  });

  test('names FORMSPARK_WORKSPACE_ID when it is absent and skips the workspace check', async () => {
    const calls = stubApi();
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
    // form counts are still read per non-FREE workspace without a configured id
    expect(formsWorkspaceIds(calls)).toEqual(['ws-paid']);
    expect(result.workspaces?.find((w) => w.id === 'ws-paid')?.formCount).toBe(2);
    expect(result.workspaces?.find((w) => w.id === 'ws-free')?.formCount).toBeNull();
  });

  test('flags a FREE plan on the configured workspace', async () => {
    const calls = stubApi({ workspaces: [{ id: 'ws-paid', name: 'W', plan: 'FREE', submissionsQuota: 100 }], forms: {} });
    const result = await runDoctor(createContext());

    expect(result.ok).toBe(false);
    expect(step(result, 'workspace').ok).toBe(false);
    expect(problemTypes(result)).toEqual(['workspace-free']);
    expect(result.workspace?.plan).toBe('FREE');
    expect(result.workspace?.formCount).toBeNull();
    expect(result.workspaces).toEqual([
      { id: 'ws-paid', plan: 'FREE', submissionsQuota: 100, free: true, formCount: null }
    ]);
    expect(result.info).toEqual([]);
    expect(formsWorkspaceIds(calls)).toHaveLength(0);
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
    expect(result.workspaces).toEqual([
      { id: 'ws-paid', plan: 'BUNDLE_50000', submissionsQuota: 50000, free: false, formCount: null },
      { id: 'ws-free', plan: 'FREE', submissionsQuota: 100, free: true, formCount: null }
    ]);
    expect(result.info).toEqual([]);
    expect(formListAttempts).toBe(3);
  });

  test('the serialized result never contains the token value', async () => {
    stubApi();
    const result = await runDoctor(createContext());

    expect(JSON.stringify(result)).not.toContain(TOKEN);
  });

  test('reads a form count for every non-FREE workspace, never for FREE ones', async () => {
    const calls = stubApi({
      workspaces: [
        { id: 'ws-paid', name: 'A', plan: 'BUNDLE_50000', submissionsQuota: 50000 },
        { id: 'ws-other', name: 'B', plan: 'PRO', submissionsQuota: 12000 },
        { id: 'ws-free', name: 'C', plan: 'FREE', submissionsQuota: 100 }
      ],
      forms: { 'ws-paid': [{ id: 'f1' }, { id: 'f2' }], 'ws-other': [{ id: 'g1' }] }
    });
    const result = await runDoctor(createContext());

    expect(result.ok).toBe(true);
    expect(result.workspaces).toEqual([
      { id: 'ws-paid', plan: 'BUNDLE_50000', submissionsQuota: 50000, free: false, formCount: 2 },
      { id: 'ws-other', plan: 'PRO', submissionsQuota: 12000, free: false, formCount: 1 },
      { id: 'ws-free', plan: 'FREE', submissionsQuota: 100, free: true, formCount: null }
    ]);
    // one forms read per non-FREE workspace; the configured one is never fetched twice
    expect(formsWorkspaceIds(calls)).toEqual(['ws-paid', 'ws-other']);
    expect(result.info).toEqual([]);
  });

  test('info notes every non-FREE workspace below the 5000-submission floor, configured or not', async () => {
    stubApi({
      workspaces: [
        { id: 'ws-paid', name: 'A', plan: 'BUNDLE_50000', submissionsQuota: 4999 },
        { id: 'ws-low', name: 'B', plan: 'BUNDLE_50000', submissionsQuota: 42 }
      ],
      forms: { 'ws-paid': [{ id: 'f1' }], 'ws-low': [] }
    });
    const result = await runDoctor(createContext());

    expect(result.ok).toBe(true);
    expect(result.status).toBe('ready');
    expect(result.problems).toEqual([]);
    const low = result.info.filter((entry) => entry.type === 'workspace-low-quota');
    expect(low.map((entry) => entry.key)).toEqual(['ws-paid', 'ws-low']);
    expect(low[0]?.detail).toContain('ws-paid');
    expect(low[0]?.detail).toContain('BUNDLE_50000');
    expect(low[0]?.detail).toContain('4999');
    expect(low[1]?.detail).toContain('42');
  });

  test('exactly 5000 remaining, a zero balance and a FREE plan produce no low-quota info', async () => {
    stubApi({
      workspaces: [
        { id: 'ws-paid', name: 'A', plan: 'BUNDLE_50000', submissionsQuota: 5000 },
        { id: 'ws-zero', name: 'B', plan: 'BUNDLE_50000', submissionsQuota: 0 },
        { id: 'ws-free', name: 'C', plan: 'FREE', submissionsQuota: 3000 }
      ],
      forms: { 'ws-paid': [], 'ws-zero': [] }
    });
    const result = await runDoctor(createContext());

    // a non-configured workspace at zero stays silent: zero-quota is a problem only when configured
    expect(result.info.filter((entry) => entry.type === 'workspace-low-quota')).toEqual([]);
    expect(result.problems).toEqual([]);
    expect(result.ok).toBe(true);
  });

  test('info notes a non-FREE workspace holding 90 forms or more', async () => {
    stubApi({
      workspaces: [
        { id: 'ws-paid', name: 'A', plan: 'BUNDLE_50000', submissionsQuota: 50000 },
        { id: 'ws-full', name: 'B', plan: 'PRO', submissionsQuota: 8000 }
      ],
      forms: {
        'ws-paid': [],
        'ws-full': Array.from({ length: 90 }, (_v, i) => ({ id: `of-${i}` }))
      }
    });
    const result = await runDoctor(createContext());

    expect(result.ok).toBe(true);
    const nearCap = result.info.filter((entry) => entry.type === 'workspace-near-form-cap');
    expect(nearCap).toHaveLength(1);
    expect(nearCap[0]?.key).toBe('ws-full');
    expect(nearCap[0]?.detail).toContain('ws-full');
    expect(nearCap[0]?.detail).toContain('90');
  });

  test('89 forms produce no near-cap note; more than 100 is still noted', async () => {
    stubApi({
      workspaces: [
        { id: 'ws-paid', name: 'A', plan: 'BUNDLE_50000', submissionsQuota: 50000 },
        { id: 'ws-89', name: 'B', plan: 'PRO', submissionsQuota: 8000 },
        { id: 'ws-over', name: 'C', plan: 'PRO', submissionsQuota: 8000 }
      ],
      forms: {
        'ws-paid': [],
        'ws-89': Array.from({ length: 89 }, (_v, i) => ({ id: `a-${i}` })),
        'ws-over': Array.from({ length: 101 }, (_v, i) => ({ id: `b-${i}` }))
      }
    });
    const result = await runDoctor(createContext());

    expect(result.ok).toBe(true);
    expect(result.info.filter((entry) => entry.type === 'workspace-near-form-cap').map((entry) => entry.key)).toEqual(
      ['ws-over']
    );
  });

  test('a failed forms read on a non-configured workspace becomes an info entry with formCount null', async () => {
    const calls = stubApi({
      workspaces: [
        { id: 'ws-paid', name: 'A', plan: 'BUNDLE_50000', submissionsQuota: 50000 },
        { id: 'ws-fail', name: 'B', plan: 'PRO', submissionsQuota: 8000 }
      ],
      forms: { 'ws-paid': [{ id: 'f1' }] },
      formsFailures: { 'ws-fail': 500 }
    });
    const result = await runDoctor(createContext());

    expect(result.ok).toBe(true);
    expect(result.problems).toEqual([]);
    const unread = result.info.filter((entry) => entry.type === 'workspace-forms-unread');
    expect(unread).toHaveLength(1);
    expect(unread[0]?.key).toBe('ws-fail');
    expect(unread[0]?.detail).toContain('ws-fail');
    expect(result.workspaces?.find((w) => w.id === 'ws-fail')?.formCount).toBeNull();
    // the configured workspace still read its count; the failing one exhausted its GET retries
    expect(formsWorkspaceIds(calls)).toEqual(['ws-paid', 'ws-fail', 'ws-fail', 'ws-fail']);
  });

  test('a failed workspaces list read runs no forms reads and leaves info empty', async () => {
    const calls = stubApi({
      workspacesError: { status: 500, payload: { status: 500, code: 'internal_error', detail: 'boom' } }
    });
    const result = await runDoctor(createContext());

    expect(result.ok).toBe(false);
    expect(problemTypes(result)).toContain('workspaces-check-failed');
    expect(result.info).toEqual([]);
    expect(formsWorkspaceIds(calls)).toHaveLength(0);
  });
});
