import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterEach, describe, expect, mock, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import { runIntegrationCli } from '../_runner';
import {
  LensClosureProofError,
  authorizeClosure,
  buildAuditClosureProofIndex,
  parseAppliedAnnotationsManifest
} from '../lens/closure-proof';
import resolve from '../lens/commands/resolve';

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];
const runnerEnvironment = {
  LENS_PROJECT_API_KEY_PROD: 'api-key',
  LENS_PROJECT_ID_PROD: 'proj_123'
};

interface RecordedRunnerRequest {
  url: string;
  method: string;
  body: string | undefined;
}

function makeTempDir(): string {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-lens-proof-'));
  tempDirs.push(tempDir);
  return tempDir;
}

function makeRepoTempDir(): string {
  const tempRoot = path.join(process.cwd(), '.temp');
  fs.mkdirSync(tempRoot, { recursive: true });
  const tempDir = fs.mkdtempSync(path.join(tempRoot, 'tamdoma-lens-proof-'));
  tempDirs.push(tempDir);
  return tempDir;
}

function repoRelative(filePath: string): string {
  return path.relative(process.cwd(), filePath).replace(/\\/g, '/');
}

function manifestValue(): Record<string, object | string> {
  return {
    $schema: 'applied-annotations-v1',
    rounds: [
      {
        round: 1,
        base_file: 'variant.html',
        snapshot_pulled_at: '2026-07-01T10:00:00.000Z',
        page_scope: 'home',
        entries: [
          { id: 'ann_old', fingerprint: 'old-1', disposition: 'applied_design' },
          { id: 'ann_audit', fingerprint: 'audit-1', disposition: 'applied_design' }
        ],
        touched_files: ['final.html']
      },
      {
        round: 2,
        base_file: 'final.html',
        snapshot_pulled_at: '2026-07-02T10:00:00.000Z',
        page_scope: 'home',
        entries: [
          { id: 'ann_valid', fingerprint: 'valid-2', disposition: 'applied_content', applied_text: 'Updated' },
          { id: 'ann_old', fingerprint: 'old-2', disposition: 'needs_operator', reason: 'Changed request' }
        ],
        touched_files: ['final.html']
      }
    ]
  };
}

function manifestText(value: object = manifestValue()): string {
  return JSON.stringify(value);
}

function writeManifest(value: object = manifestValue(), directory: string = makeTempDir()): string {
  const manifestPath = path.join(directory, '_applied-annotations.json');
  fs.writeFileSync(manifestPath, manifestText(value));
  return manifestPath;
}

function createContext(args: Record<string, string | boolean>): IntegrationContext {
  return {
    integration: 'lens',
    profile: 'prod',
    baseUrl: 'https://lens.example.com',
    basePath: '/v1',
    args,
    artifactDir: makeTempDir(),
    requiredScopes: ['projects.read', 'annotations.read', 'annotations.resolve'],
    apiKey: 'api-key',
    apiKeyEnv: 'LENS_PROJECT_API_KEY_PROD',
    envValues: { LENS_PROJECT_ID_PROD: 'proj_123' },
    settings: { project_id_env: 'LENS_PROJECT_API_KEY_PROD'.replace('API_KEY', 'ID') },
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
        required_scopes: ['projects.read', 'annotations.read', 'annotations.resolve'],
        base_urls: { prod: 'https://lens.example.com' }
      },
      commands: ['doctor', 'resolve'],
      settings: { project_id_env: 'LENS_PROJECT_ID_PROD' }
    }
  };
}

async function captureClosureProofError(action: () => Promise<object>): Promise<LensClosureProofError> {
  let thrown: LensClosureProofError | null = null;
  try {
    await action();
  } catch (error) {
    expect(error).toBeInstanceOf(LensClosureProofError);
    thrown = error as LensClosureProofError;
  }
  expect(thrown).not.toBeNull();
  return thrown!;
}

function mockResolveRunnerFetch(): RecordedRunnerRequest[] {
  const requests: RecordedRunnerRequest[] = [];
  globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    requests.push({ url, method: init?.method ?? 'GET', body: init?.body as string | undefined });
    if (url.endsWith('/v1/auth/token')) {
      return Promise.resolve(new Response(JSON.stringify({
        token: 'agent-token',
        grantedScopes: ['projects.read', 'annotations.read', 'annotations.resolve', 'mockups.read', 'mockups.write']
      }), { status: 200 }));
    }
    if (url.endsWith('/v1/projects/proj_123/annotations/ann_valid') && init?.method === 'PATCH') {
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    }
    throw new Error(`Unexpected request: ${init?.method ?? 'GET'} ${url}`);
  }) as typeof fetch;
  return requests;
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const tempDir of tempDirs.splice(0)) fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Lens closure proof parser', () => {
  test('authorizes only an applied entry from the latest round and preserves the producer fingerprint', () => {
    const manifest = parseAppliedAnnotationsManifest(manifestText(), '/proof.json');
    expect(authorizeClosure(manifest, 'ann_valid', '/proof.json')).toEqual({
      appliedAnnotationsPath: '/proof.json',
      schemaId: 'applied-annotations-v1',
      round: 2,
      disposition: 'applied_content',
      fingerprint: 'valid-2'
    });
  });

  test('all-round audit lookup finds historic applied proof without weakening authorization', () => {
    const manifest = parseAppliedAnnotationsManifest(manifestText(), '/proof.json');
    expect(buildAuditClosureProofIndex(manifest, '/proof.json').get('ann_audit')?.round).toBe(1);
    expect(() => authorizeClosure(manifest, 'ann_audit', '/proof.json')).toThrow('LENS_CLOSURE_PROOF_MISMATCH');
  });

  test.each([
    ['malformed JSON', '{'],
    ['wrong schema', manifestText({ ...manifestValue(), $schema: 'wrong' })],
    ['empty rounds', manifestText({ $schema: 'applied-annotations-v1', rounds: [] })],
    ['invalid entry', manifestText({
      $schema: 'applied-annotations-v1',
      rounds: [{
        round: 1,
        base_file: 'variant.html',
        snapshot_pulled_at: 'now',
        page_scope: 'home',
        entries: [{ id: '', fingerprint: 'x', disposition: 'applied_design' }],
        touched_files: []
      }]
    })],
    ['duplicate ids', manifestText({
      $schema: 'applied-annotations-v1',
      rounds: [{
        round: 1,
        base_file: 'variant.html',
        snapshot_pulled_at: 'now',
        page_scope: 'home',
        entries: [
          { id: 'ann_1', fingerprint: 'x', disposition: 'applied_design' },
          { id: 'ann_1', fingerprint: 'y', disposition: 'applied_design' }
        ],
        touched_files: []
      }]
    })]
  ])('rejects %s', (_label, text) => {
    expect(() => parseAppliedAnnotationsManifest(text, '/proof.json')).toThrow('LENS_CLOSURE_PROOF_INVALID');
  });

  test('rejects missing and non-applied latest-round ids without falling back to an older round', () => {
    const manifest = parseAppliedAnnotationsManifest(manifestText(), '/proof.json');
    expect(() => authorizeClosure(manifest, 'missing', '/proof.json')).toThrow('LENS_CLOSURE_PROOF_MISMATCH');
    try {
      authorizeClosure(manifest, 'ann_old', '/proof.json');
      throw new Error('Expected closure proof mismatch');
    } catch (error) {
      expect(error).toBeInstanceOf(LensClosureProofError);
      expect((error as LensClosureProofError).disposition).toBe('needs_operator');
    }
  });
});

describe('Lens resolve closure boundary', () => {
  test('requires a manifest before project lookup or PATCH', async () => {
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      requests.push(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    }) as typeof fetch;
    const error = await captureClosureProofError(() => resolve(createContext({ id: 'ann_valid' })));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_REQUIRED');
    expect(error.annotationId).toBe('ann_valid');
    expect(error.appliedAnnotationsPath).toBeNull();
    expect(error.message).toContain('dev-lens-connector connectors/resolve');
    expect(error.message).not.toContain('connectors/verify-closures');
    expect(requests).toEqual([]);
  });

  test('rejects invalid proof before project lookup or PATCH', async () => {
    const invalidPath = writeManifest({ $schema: 'wrong', rounds: [] });
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      requests.push(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    }) as typeof fetch;
    const error = await captureClosureProofError(() => resolve(createContext({
      id: 'ann_valid',
      'applied-annotations': invalidPath
    })));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_INVALID');
    expect(error.annotationId).toBe('ann_valid');
    expect(error.appliedAnnotationsPath).toBe(path.resolve(invalidPath));
    expect(error.message).toContain('dev-lens-connector connectors/resolve');
    expect(error.message).not.toContain('connectors/verify-closures');
    expect(requests).toEqual([]);
  });

  test('retains the annotation id and resolved path for an unreadable proof manifest', async () => {
    const missingPath = path.join(makeTempDir(), 'missing.json');
    const error = await captureClosureProofError(() => resolve(createContext({
      id: 'ann_valid',
      'applied-annotations': missingPath
    })));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_INVALID');
    expect(error.annotationId).toBe('ann_valid');
    expect(error.appliedAnnotationsPath).toBe(path.resolve(missingPath));
  });

  test('PATCHes only after proof and returns the exact proof reference', async () => {
    const appliedAnnotationsPath = writeManifest();
    const requests: Array<{ url: string; method: string | undefined }> = [];
    globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
      requests.push({
        url: typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url,
        method: init?.method
      });
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    }) as typeof fetch;
    const result = await resolve(createContext({ id: 'ann_valid', 'applied-annotations': appliedAnnotationsPath }));
    expect(requests).toEqual([{
      url: 'https://lens.example.com/v1/projects/proj_123/annotations/ann_valid',
      method: 'PATCH'
    }]);
    expect(result.proofReference).toEqual({
      appliedAnnotationsPath,
      schemaId: 'applied-annotations-v1',
      round: 2,
      disposition: 'applied_content',
      fingerprint: 'valid-2'
    });
  });

  test('passes one canonical resolve through the spawned hook and runner with PATCH proof', async () => {
    const fixtureDir = makeRepoTempDir();
    const appliedAnnotationsPath = writeManifest(manifestValue(), fixtureDir);
    const appliedAnnotationsArgument = repoRelative(appliedAnnotationsPath);
    const handoffPath = path.join(fixtureDir, 'resolve-handoff.json');
    fs.writeFileSync(handoffPath, JSON.stringify({
      $schema: 'handoff-v1',
      subroutines: ['connectors/resolve'],
      inputs: {
        deliverable_dir: '.spec/workspaces/website/deliverables/design/mockups',
        applied_annotations_path: appliedAnnotationsArgument
      },
      outputs: { log_path: '.spec/workspaces/website/logs/lens-connector.md' }
    }));
    const handoffArgument = repoRelative(handoffPath);
    const runnerArgs = [
      'lens', 'resolve', '--id', 'ann_valid',
      '--applied-annotations', appliedAnnotationsArgument,
      '--agent-acknowledged-write', 'true', '--connector-handoff', handoffArgument
    ];
    const canonicalCommand = `bun run integration ${runnerArgs.map((token) => JSON.stringify(token)).join(' ')}`;
    const hookPath = path.join(process.cwd(), '.claude', 'hooks', 'pretool', 'pretool-bash-astro-init.ts');
    const hook = spawnSync('bun', [hookPath], {
      cwd: process.cwd(),
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: canonicalCommand } }),
      encoding: 'utf8',
      timeout: 8000,
      env: { ...process.env, CLAUDE_PROJECT_DIR: process.cwd(), TAMDOMA_TEST_MODE: 'true' }
    });
    expect(hook.status).toBe(0);
    const requests = mockResolveRunnerFetch();
    const result = await runIntegrationCli(runnerArgs, {
      cwd: process.cwd(),
      ambientEnv: runnerEnvironment
    });
    expect(requests.map((request) => request.method)).toEqual(['POST', 'PATCH']);
    expect(JSON.parse(requests[1]!.body!)).toEqual({ status: 'resolved' });
    expect(result.proofReference).toEqual({
      appliedAnnotationsPath: path.resolve(appliedAnnotationsArgument),
      schemaId: 'applied-annotations-v1',
      round: 2,
      disposition: 'applied_content',
      fingerprint: 'valid-2'
    });
  });

  test('canonical runner rejects a bare-id resolve after auth and before PATCH', async () => {
    const requests = mockResolveRunnerFetch();
    const error = await captureClosureProofError(() => runIntegrationCli([
      'lens',
      'resolve',
      '--id',
      'ann_valid',
      '--agent-acknowledged-write',
      'true'
    ], {
      cwd: process.cwd(),
      ambientEnv: runnerEnvironment
    }));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_REQUIRED');
    expect(error.annotationId).toBe('ann_valid');
    expect(requests).toHaveLength(1);
    expect(requests[0]!.url.endsWith('/v1/auth/token')).toBe(true);
  });
});
