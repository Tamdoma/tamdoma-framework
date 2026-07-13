import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, mock, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import { LensClosureProofError } from '../lens/closure-proof';
import verifyClosures from '../lens/commands/verify-closures';

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];

function makeTempDir(): string {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-lens-verify-'));
  tempDirs.push(tempDir);
  return tempDir;
}

function annotation(id: string): Record<string, string | number | null> {
  return {
    id,
    page_url: 'https://example.com/',
    page_title: 'Home',
    target_type: 'element',
    target_json: JSON.stringify({ selector: `#${id}` }),
    comment: `Comment ${id}`,
    status: 'resolved',
    created_at: 1700000000000,
    updated_at: 1700000000100,
    resolved_at: 1700000000200
  };
}

function writeVerifyManifest(root: string, value: object = {
  $schema: 'applied-annotations-v1',
  rounds: [{
    round: 1,
    base_file: 'variant.html',
    snapshot_pulled_at: '2026-07-01T10:00:00.000Z',
    page_scope: 'home',
    entries: [{ id: 'ann_b', fingerprint: 'proof-b', disposition: 'applied_design' }],
    touched_files: ['final.html']
  }]
}): string {
  const manifestPath = path.join(root, '_applied-annotations.json');
  fs.writeFileSync(manifestPath, JSON.stringify(value));
  return manifestPath;
}

function createVerifyContext(root: string, args: Record<string, string | boolean>): IntegrationContext {
  return {
    integration: 'lens',
    profile: 'prod',
    baseUrl: 'https://lens.example.com',
    basePath: '/v1',
    args,
    artifactDir: path.join(root, '.temp', 'integrations', 'lens', 'proj_123'),
    requiredScopes: ['annotations.read'],
    apiKey: 'api-key',
    apiKeyEnv: 'LENS_PROJECT_API_KEY_PROD',
    envValues: { LENS_PROJECT_ID_PROD: 'proj_123' },
    settings: { project_id_env: 'LENS_PROJECT_ID_PROD' },
    missingCredentialEnv: null,
    agentToken: 'agent-token',
    grantedScopes: ['annotations.read'],
    config: {
      integration: 'lens',
      status: 'active',
      profiles: { prod: { credentials: { api_key_env: 'LENS_PROJECT_API_KEY_PROD' } } },
      auth: {
        base_path: '/v1',
        exchange_path: '/auth/token',
        token_field: 'token',
        required_scopes: ['annotations.read'],
        base_urls: { prod: 'https://lens.example.com' }
      },
      commands: ['doctor', 'verify-closures'],
      settings: { project_id_env: 'LENS_PROJECT_ID_PROD' }
    }
  };
}

async function captureVerifyError(context: IntegrationContext): Promise<LensClosureProofError> {
  try {
    await verifyClosures(context);
  } catch (error) {
    expect(error).toBeInstanceOf(LensClosureProofError);
    return error as LensClosureProofError;
  }
  throw new Error('Expected verify-closures to reject the supplied manifest');
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const tempDir of tempDirs.splice(0)) fs.rmSync(tempDir, { recursive: true, force: true });
});

test('verify-closures persists a deterministic two-set audit under the scoped project artifact directory', async () => {
  const root = makeTempDir();
  const appliedAnnotationsPath = writeVerifyManifest(root);
  globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify({
    annotations: [annotation('ann_c'), annotation('ann_b'), annotation('ann_a')]
  }), { status: 200 }))) as typeof fetch;
  const ctx = createVerifyContext(root, { 'applied-annotations': appliedAnnotationsPath });
  const result = await verifyClosures(ctx);
  const expectedPath = path.join(ctx.artifactDir, 'verify-closures.latest.json');
  expect(result.output).toEqual({ json: expectedPath });
  expect((result.resolvedWithProof as Array<{ annotation: { id: string } }>).map((entry) => entry.annotation.id)).toEqual(['ann_b']);
  expect((result.resolvedWithoutSuppliedProof as Array<{ annotation: { id: string } }>).map((entry) => entry.annotation.id)).toEqual([
    'ann_a',
    'ann_c'
  ]);
  const persisted = fs.readFileSync(expectedPath, 'utf8');
  expect(persisted).toBe(`${JSON.stringify({
    action: result.action,
    appliedAnnotationsPath: result.appliedAnnotationsPath,
    meaning: result.meaning,
    resolvedWithProof: result.resolvedWithProof,
    resolvedWithoutSuppliedProof: result.resolvedWithoutSuppliedProof
  }, null, 2)}\n`);
  expect(path.dirname(expectedPath)).toBe(ctx.artifactDir);
});

test('verify-closures required and invalid errors route callers to the read-only audit subroutine', async () => {
  const root = makeTempDir();
  const required = await captureVerifyError(createVerifyContext(root, {}));
  expect(required.code).toBe('LENS_CLOSURE_PROOF_REQUIRED');
  expect(required.message).toContain('dev-lens-connector connectors/verify-closures');
  expect(required.message).not.toContain('dev-lens-connector connectors/resolve');

  const invalidPath = writeVerifyManifest(root, { $schema: 'wrong', rounds: [] });
  const invalid = await captureVerifyError(createVerifyContext(root, { 'applied-annotations': invalidPath }));
  expect(invalid.code).toBe('LENS_CLOSURE_PROOF_INVALID');
  expect(invalid.appliedAnnotationsPath).toBe(path.resolve(invalidPath));
  expect(invalid.message).toContain('dev-lens-connector connectors/verify-closures');
  expect(invalid.message).not.toContain('dev-lens-connector connectors/resolve');
});
