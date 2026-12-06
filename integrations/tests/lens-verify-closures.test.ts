import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, mock, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import { LensClosureProofError } from '../lens/closure-proof';
import verifyClosures from '../lens/commands/verify-closures';

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];
const FINGERPRINT_PROOF_B = '5f3656f84a731b8223d263b52c788fc53852ce019790e7aac476d57af31851a4';
const FINGERPRINT_PROOF_D = '28e155c8c7faed9810c2e03bf9e11dbb4097e135e9756e909c94ee1906420f79';
const FINGERPRINT_PROOF_E = '881ba84ffc8b4617bf496f4319bfd0526946c336dff9429ba7e83df7689d472e';

const SUBSTANTIATED_EVIDENCE = { paths: ['final.html'], present: ['hero--tight'], absent: ['hero--loose'] };
const UNSUBSTANTIATED_EVIDENCE = { paths: ['final.html'], present: ['hero--tight'], absent: ['Body copy'] };

function writeDeliverable(root: string): string {
  const deliverableDir = path.join(root, 'deliverable');
  fs.mkdirSync(deliverableDir, { recursive: true });
  fs.writeFileSync(path.join(deliverableDir, 'final.html'), '<section class="hero hero--tight">Body copy</section>');
  return deliverableDir;
}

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
    entries: [
      { id: 'ann_b', fingerprint: FINGERPRINT_PROOF_B, disposition: 'applied_design', edit_evidence: SUBSTANTIATED_EVIDENCE },
      { id: 'ann_d', fingerprint: FINGERPRINT_PROOF_D, disposition: 'applied_design', edit_evidence: UNSUBSTANTIATED_EVIDENCE },
      { id: 'ann_e', fingerprint: FINGERPRINT_PROOF_E, disposition: 'applied_design' }
    ],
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

function partitionIds(partition: unknown): string[] {
  return (partition as Array<{ annotation: { id: string } }>).map((entry) => entry.annotation.id);
}

function verifyContextFor(root: string): IntegrationContext {
  return createVerifyContext(root, {
    'applied-annotations': writeVerifyManifest(root),
    'deliverable-dir': writeDeliverable(root)
  });
}

test('verify-closures partitions every resolved annotation into exactly one of the four D7 states', async () => {
  const root = makeTempDir();
  globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify({
    annotations: [annotation('ann_c'), annotation('ann_e'), annotation('ann_d'), annotation('ann_b'), annotation('ann_a')]
  }), { status: 200 }))) as typeof fetch;
  const ctx = verifyContextFor(root);
  const result = await verifyClosures(ctx);
  expect(partitionIds(result.resolvedWithSubstantiatedProof)).toEqual(['ann_b']);
  expect(partitionIds(result.resolvedWithUnsubstantiatedProof)).toEqual(['ann_d']);
  expect(partitionIds(result.resolvedWithUnverifiableProof)).toEqual(['ann_e']);
  expect(partitionIds(result.resolvedWithoutSuppliedProof)).toEqual(['ann_a', 'ann_c']);
  expect((result.resolvedWithUnsubstantiatedProof as Array<{ code: string }>)[0]!.code)
    .toBe('LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT');
});

test('verify-closures names an annotation whose evidence file is gone instead of aborting the audit', async () => {
  const root = makeTempDir();
  const appliedAnnotationsPath = writeVerifyManifest(root);
  const deliverableDir = writeDeliverable(root);
  fs.rmSync(path.join(deliverableDir, 'final.html'));
  globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify({
    annotations: [annotation('ann_b'), annotation('ann_d'), annotation('ann_e')]
  }), { status: 200 }))) as typeof fetch;
  const result = await verifyClosures(createVerifyContext(root, {
    'applied-annotations': appliedAnnotationsPath,
    'deliverable-dir': deliverableDir
  }));
  expect(partitionIds(result.resolvedWithUnsubstantiatedProof)).toEqual(['ann_b', 'ann_d']);
  expect((result.resolvedWithUnsubstantiatedProof as Array<{ code: string }>).map((entry) => entry.code))
    .toEqual(['LENS_CLOSURE_EVIDENCE_UNREADABLE', 'LENS_CLOSURE_EVIDENCE_UNREADABLE']);
  expect(partitionIds(result.resolvedWithUnverifiableProof)).toEqual(['ann_e']);
  expect(partitionIds(result.resolvedWithSubstantiatedProof)).toEqual([]);
});

test('verify-closures reports the served surface without moving an annotation between partitions', async () => {
  const root = makeTempDir();
  globalThis.fetch = mock((input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url.startsWith('https://served.example.com')) {
      return Promise.resolve(new Response('<section class="hero hero--loose">Body copy</section>', { status: 200 }));
    }
    return Promise.resolve(new Response(JSON.stringify({ annotations: [annotation('ann_b')] }), { status: 200 }));
  }) as typeof fetch;
  const result = await verifyClosures(createVerifyContext(root, {
    'applied-annotations': writeVerifyManifest(root),
    'deliverable-dir': writeDeliverable(root),
    'served-url': 'https://served.example.com/'
  }));
  expect(partitionIds(result.resolvedWithSubstantiatedProof)).toEqual(['ann_b']);
  expect(result.servedSurface).toEqual([{
    annotationId: 'ann_b',
    served: {
      url: 'https://served.example.com/',
      reachable: true,
      detail: null,
      presentMissing: ['hero--tight'],
      absentPresent: ['hero--loose']
    }
  }]);
});


test('verify-closures reports every partition meaning string with its Resolved-in-Lens semantics', async () => {
  const root = makeTempDir();
  globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify({ annotations: [] }), { status: 200 }))) as typeof fetch;
  const result = await verifyClosures(verifyContextFor(root));
  expect(Object.keys(result.meaning).sort()).toEqual([
    'resolvedWithSubstantiatedProof',
    'resolvedWithUnsubstantiatedProof',
    'resolvedWithUnverifiableProof',
    'resolvedWithoutSuppliedProof'
  ]);
  for (const sentence of Object.values(result.meaning)) {
    expect(sentence).toMatch(/^Resolved in Lens\b.{5,}/);
  }
});

test('verify-closures refuses a missing deliverable root when Lens has no resolved annotations', async () => {
  const root = makeTempDir();
  const missingDeliverable = path.join(root, 'missing-deliverable');
  mockResolvedAnnotations([]);
  const error = await captureVerifyError(createVerifyContext(root, {
    'applied-annotations': writeVerifyManifest(root),
    'deliverable-dir': missingDeliverable
  }));
  expect(error.code).toBe('LENS_CLOSURE_EVIDENCE_UNREADABLE');
  expect(error.message).toContain(missingDeliverable);
});

test('verify-closures evaluates the newest round per id on multi-round work', async () => {
  const root = makeTempDir();
  const roundBlock = (round: number, evidence: object) => ({
    round,
    base_file: 'final.html',
    snapshot_pulled_at: '2026-07-01T10:00:00.000Z',
    page_scope: 'home',
    entries: [{ id: 'ann_b', fingerprint: FINGERPRINT_PROOF_B, disposition: 'applied_design', edit_evidence: evidence }],
    touched_files: ['final.html']
  });
  const appliedAnnotationsPath = writeVerifyManifest(root, {
    $schema: 'applied-annotations-v1',
    rounds: [roundBlock(1, SUBSTANTIATED_EVIDENCE), roundBlock(2, UNSUBSTANTIATED_EVIDENCE)]
  });
  globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify({
    annotations: [annotation('ann_b')]
  }), { status: 200 }))) as typeof fetch;
  const result = await verifyClosures(createVerifyContext(root, {
    'applied-annotations': appliedAnnotationsPath,
    'deliverable-dir': writeDeliverable(root)
  }));
  expect(partitionIds(result.resolvedWithUnsubstantiatedProof)).toEqual(['ann_b']);
  expect((result.resolvedWithUnsubstantiatedProof as Array<{ proofReference: { round: number } }>)[0]!.proofReference.round).toBe(2);
});


test('verify-closures persists a deterministic audit under the scoped project artifact directory', async () => {
  const root = makeTempDir();
  globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify({
    annotations: [annotation('ann_c'), annotation('ann_b'), annotation('ann_a')]
  }), { status: 200 }))) as typeof fetch;
  const ctx = verifyContextFor(root);
  const result = await verifyClosures(ctx);
  const expectedPath = path.join(ctx.artifactDir, 'verify-closures.latest.json');
  expect(result.output).toEqual({ json: expectedPath });
  const persisted = fs.readFileSync(expectedPath, 'utf8');
  expect(persisted).toBe(`${JSON.stringify({
    action: result.action,
    appliedAnnotationsPath: result.appliedAnnotationsPath,
    meaning: result.meaning,
    resolvedWithSubstantiatedProof: result.resolvedWithSubstantiatedProof,
    resolvedWithUnsubstantiatedProof: result.resolvedWithUnsubstantiatedProof,
    resolvedWithUnverifiableProof: result.resolvedWithUnverifiableProof,
    resolvedWithoutSuppliedProof: result.resolvedWithoutSuppliedProof,
    servedSurface: result.servedSurface
  }, null, 2)}\n`);
  expect(path.dirname(expectedPath)).toBe(ctx.artifactDir);

  // Byte-identical across two runs over the same inputs: fixed partition order, annotations still
  // sorted by id. Re-running against the same root rewrites the same artifact path.
  await verifyClosures(verifyContextFor(root));
  expect(fs.readFileSync(expectedPath, 'utf8')).toBe(persisted);
});


test('verify-closures required and invalid errors route callers to the read-only audit subroutine', async () => {
  const root = makeTempDir();
  const required = await captureVerifyError(createVerifyContext(root, {}));
  expect(required.code).toBe('LENS_CLOSURE_PROOF_REQUIRED');
  expect(required.message).toContain('dev-lens-connector connectors/verify-closures');
  expect(required.message).not.toContain('dev-lens-connector connectors/resolve');

  const invalidPath = writeVerifyManifest(root, { $schema: 'wrong', rounds: [] });
  const invalid = await captureVerifyError(createVerifyContext(root, {
    'applied-annotations': invalidPath,
    'deliverable-dir': writeDeliverable(root)
  }));
  expect(invalid.code).toBe('LENS_CLOSURE_PROOF_INVALID');
  expect(invalid.appliedAnnotationsPath).toBe(path.resolve(invalidPath));
  expect(invalid.message).toContain('dev-lens-connector connectors/verify-closures');
  expect(invalid.message).not.toContain('dev-lens-connector connectors/resolve');
});

const APPLIED_TEXT = 'We guarantee same-day service for every emergency call placed before noon.';
const REPLACED_TEXT = 'We aim to offer same-day service when schedules allow.';

/** Sibling `deliverable/` and `content/` folders under one parent, the layout refine produces. */
function writeSiblingRoots(
  root: string,
  deliverableFiles: Record<string, string>,
  contentFiles: Record<string, string>
): { 'deliverable-dir': string; 'content-dir': string } {
  const write = (directory: string, files: Record<string, string>): string => {
    fs.mkdirSync(directory, { recursive: true });
    for (const [relativePath, content] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(directory, relativePath)), { recursive: true });
      fs.writeFileSync(path.join(directory, relativePath), content);
    }
    return directory;
  };
  return {
    'deliverable-dir': write(path.join(root, 'deliverable'), deliverableFiles),
    'content-dir': write(path.join(root, 'content'), contentFiles)
  };
}

function mockupContentEntry(id: string, fingerprint: string): object {
  return {
    id,
    fingerprint,
    disposition: 'applied_content',
    replacements: [{ replaced_text: REPLACED_TEXT, applied_text: APPLIED_TEXT }],
    edit_evidence: { paths: ['final.html', 'homepage.md'], present: [APPLIED_TEXT], absent: [REPLACED_TEXT] }
  };
}

function mockupManifest(root: string, entries: object[], touchedFiles: string[] = ['final.html', 'homepage.md']): string {
  return writeVerifyManifest(root, {
    $schema: 'applied-annotations-v1',
    rounds: [{
      round: 1,
      base_file: 'variant.html',
      snapshot_pulled_at: '2026-07-01T10:00:00.000Z',
      page_scope: 'home',
      entries,
      touched_files: touchedFiles
    }]
  });
}

function mockResolvedAnnotations(ids: string[]): void {
  globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify({
    annotations: ids.map(annotation)
  }), { status: 200 }))) as typeof fetch;
}

test('verify-closures substantiates a mockup content closure checked under both roots', async () => {
  const root = makeTempDir();
  mockResolvedAnnotations(['ann_m']);
  const result = await verifyClosures(createVerifyContext(root, {
    'applied-annotations': mockupManifest(root, [mockupContentEntry('ann_m', FINGERPRINT_PROOF_B)]),
    ...writeSiblingRoots(root, { 'final.html': `<p>${APPLIED_TEXT}</p>` }, { 'homepage.md': `${APPLIED_TEXT}\n` })
  }));
  expect(partitionIds(result.resolvedWithSubstantiatedProof)).toEqual(['ann_m']);
  expect(partitionIds(result.resolvedWithUnsubstantiatedProof)).toEqual([]);
});

test('verify-closures refuses a mockup content closure without --content-dir, naming the flag', async () => {
  const root = makeTempDir();
  mockResolvedAnnotations(['ann_m']);
  const { 'content-dir': _omitted, ...deliverableOnly } = writeSiblingRoots(
    root,
    { 'final.html': `<p>${APPLIED_TEXT}</p>` },
    { 'homepage.md': `${APPLIED_TEXT}\n` }
  );
  const error = await captureVerifyError(createVerifyContext(root, {
    'applied-annotations': mockupManifest(root, [mockupContentEntry('ann_m', FINGERPRINT_PROOF_B)]),
    ...deliverableOnly
  }));
  expect(error.code).toBe('LENS_CLOSURE_PROOF_REQUIRED');
  expect(error.message).toContain('--content-dir');
  expect(error.message).toContain('dev-lens-connector connectors/verify-closures');
});

test('verify-closures reports a writer file that lacks the applied text as unsubstantiated', async () => {
  const root = makeTempDir();
  mockResolvedAnnotations(['ann_m']);
  const result = await verifyClosures(createVerifyContext(root, {
    'applied-annotations': mockupManifest(root, [mockupContentEntry('ann_m', FINGERPRINT_PROOF_B)]),
    ...writeSiblingRoots(root, { 'final.html': `<p>${APPLIED_TEXT}</p>` }, { 'homepage.md': 'A sentence the writer kept instead.\n' })
  }));
  expect(partitionIds(result.resolvedWithUnsubstantiatedProof)).toEqual(['ann_m']);
  expect((result.resolvedWithUnsubstantiatedProof as Array<{ code: string }>)[0]!.code).toBe('LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT');
});


test('verify-closures reads one relative path under each root for the entry that routes there', async () => {
  const root = makeTempDir();
  mockResolvedAnnotations(['ann_g', 'ann_m']);
  const designEntry = {
    id: 'ann_g',
    fingerprint: FINGERPRINT_PROOF_D,
    disposition: 'applied_design',
    edit_evidence: { paths: ['homepage.md'], present: ['design-only-literal'], absent: ['retired-design-literal'] }
  };
  const result = await verifyClosures(createVerifyContext(root, {
    'applied-annotations': mockupManifest(root, [mockupContentEntry('ann_m', FINGERPRINT_PROOF_B), designEntry]),
    ...writeSiblingRoots(
      root,
      { 'final.html': `<p>${APPLIED_TEXT}</p>`, 'homepage.md': 'design-only-literal\n' },
      { 'homepage.md': `${APPLIED_TEXT}\n` }
    )
  }));
  expect(partitionIds(result.resolvedWithSubstantiatedProof)).toEqual(['ann_g', 'ann_m']);
  expect(partitionIds(result.resolvedWithUnsubstantiatedProof)).toEqual([]);
});

test('verify-closures refuses a writer path that escapes the content root before reading it', async () => {
  const root = makeTempDir();
  mockResolvedAnnotations(['ann_m']);
  const roots = writeSiblingRoots(root, { 'final.html': `<p>${APPLIED_TEXT}</p>` }, {});
  const outsideDir = makeTempDir();
  fs.writeFileSync(path.join(outsideDir, 'homepage.md'), `${APPLIED_TEXT}\n`);
  fs.symlinkSync(path.join(outsideDir, 'homepage.md'), path.join(roots['content-dir'], 'homepage.md'), 'file');
  const error = await captureVerifyError(createVerifyContext(root, {
    'applied-annotations': mockupManifest(root, [mockupContentEntry('ann_m', FINGERPRINT_PROOF_B)]),
    ...roots
  }));
  expect(error.code).toBe('LENS_CLOSURE_PROOF_INVALID');
  expect(error.message).toContain('outside the content root');
});

test('regression: verify-closures substantiates a built-site content closure with no --content-dir', async () => {
  const root = makeTempDir();
  mockResolvedAnnotations(['ann_s']);
  const deliverableDir = path.join(root, 'site');
  fs.mkdirSync(path.join(deliverableDir, 'src/pages'), { recursive: true });
  fs.writeFileSync(path.join(deliverableDir, 'src/pages/index.astro'), `<h1>${APPLIED_TEXT}</h1>\n`);
  const result = await verifyClosures(createVerifyContext(root, {
    'applied-annotations': mockupManifest(root, [{
      id: 'ann_s',
      fingerprint: FINGERPRINT_PROOF_B,
      disposition: 'applied_content',
      applied_text: APPLIED_TEXT,
      edit_evidence: { paths: ['src/pages/index.astro'], present: [APPLIED_TEXT], absent: [REPLACED_TEXT] }
    }], ['src/pages/index.astro']),
    'deliverable-dir': deliverableDir
  }));
  expect(partitionIds(result.resolvedWithSubstantiatedProof)).toEqual(['ann_s']);
});
