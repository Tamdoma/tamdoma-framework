import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { annotationFingerprint } from '../../shared/annotation-fingerprint';
import type { IntegrationContext } from '../_internal/types';
import { runIntegrationCli } from '../_runner';
import {
  LensClosureProofError,
  authorizeClosure,
  buildAuditClosureProofIndex,
  locateEvidencePaths,
  observeFile,
  parseAppliedAnnotationsManifest,
  verifyEditEvidence
} from '../lens/closure-proof';
import type { EditEvidence, LocatedEvidencePath, ObservedEvidence, ObservedFile } from '../lens/closure-proof';
import resolve from '../lens/commands/resolve';
import { linkEvidenceOutside } from '../../.claude/hooks/tests/harness/prereq';

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];
const runnerEnvironment = {
  LENS_PROJECT_API_KEY_PROD: 'api-key',
  LENS_PROJECT_ID_PROD: 'proj_123'
};

/**
 * Every fingerprint below is a real digest of the same-named snapshot annotation, so a manifest
 * entry and its snapshot recomputation agree by construction rather than by coincidence.
 */
const FINGERPRINT_OLD_1 = 'c78c499fb15febe37f1a56885ec3edaff1488ad2d99bb3e6ab4f2f1a1c5580d7';
const FINGERPRINT_AUDIT_1 = '42432e7f72f3ddf791df0d43d6eb1427d356b62f9123596eda2cef55c687e7bf';
const FINGERPRINT_VALID_2 = '74303ccad721fbceb462d3f99e4c78f076aa5a39f31d1d6e5945ec43ff429a40';
const FINGERPRINT_OLD_2 = 'faf075e46eb04e73c9f930b5476b25d57bcf469b622c9ab5490fb113be685c35';
const FINGERPRINT_X = '11ec730c3d0d560444947ab5176cba3234ffdb9f4cecdf67f406b07a427593b0';
const FINGERPRINT_Y = '5b9f4671e1b07b46c66a91d7c4bd60adef913911c14ded4c6f104bd40f860f7f';

/** The rendered mockup lives under the deliverable root; the writer file lives in a sibling content root. */
const DELIVERABLE_FILES: Record<string, string> = {
  'final.html': '<h1>Updated</h1>\n<p>Body copy that survived the round.</p>\n'
};
const CONTENT_FILES: Record<string, string> = {
  'copy/home.md': '# Updated\n\nBody copy that survived the round.\n'
};
const REFINE_FIXTURE_ROOT = path.join(process.cwd(), '.claude/skills/design-create-mockup/test/refine-fixtures/two-round-baseline');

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

function makeRunnerRepoRoot(): string {
  const repoRoot = makeTempDir();
  fs.symlinkSync(path.join(process.cwd(), 'integrations'), path.join(repoRoot, 'integrations'), 'dir');
  return repoRoot;
}

function repoRelative(filePath: string): string {
  return path.relative(process.cwd(), filePath).replace(/\\/g, '/');
}

function writeDeliverable(files: Record<string, string> = DELIVERABLE_FILES, directory: string = makeTempDir()): string {
  fs.mkdirSync(directory, { recursive: true });
  for (const [relativePath, content] of Object.entries(files)) {
    const target = path.join(directory, relativePath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
  return directory;
}

/** Sibling `deliverable/` and `content/` folders under one parent, the layout refine produces. */
function writeSiblingRoots(
  deliverableFiles: Record<string, string> = DELIVERABLE_FILES,
  contentFiles: Record<string, string> = CONTENT_FILES,
  parent: string = makeTempDir()
): { 'deliverable-dir': string; 'content-dir': string } {
  return {
    'deliverable-dir': writeDeliverable(deliverableFiles, path.join(parent, 'deliverable')),
    'content-dir': writeDeliverable(contentFiles, path.join(parent, 'content'))
  };
}

function snapshotAnnotation(id: string, label: string): Record<string, unknown> {
  return { id, comment: label, targetType: 'element', target: { selector: `#${label}` } };
}

function writeSnapshot(
  annotations: Array<Record<string, unknown>> = [snapshotAnnotation('ann_valid', 'valid-2')],
  directory: string = makeTempDir()
): string {
  const snapshotPath = path.join(directory, 'annotations.json');
  fs.writeFileSync(snapshotPath, JSON.stringify({ annotations }));
  return snapshotPath;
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
          { id: 'ann_old', fingerprint: FINGERPRINT_OLD_1, disposition: 'applied_design' },
          { id: 'ann_audit', fingerprint: FINGERPRINT_AUDIT_1, disposition: 'applied_design' }
        ],
        touched_files: ['final.html']
      },
      {
        round: 2,
        base_file: 'final.html',
        snapshot_pulled_at: '2026-07-02T10:00:00.000Z',
        page_scope: 'home',
        entries: [
          {
            id: 'ann_valid',
            fingerprint: FINGERPRINT_VALID_2,
            disposition: 'applied_content',
            replacements: [{ replaced_text: 'Original', applied_text: 'Updated' }],
            edit_evidence: {
              paths: ['final.html', 'copy/home.md'],
              present: ['Updated'],
              absent: ['Original']
            }
          },
          { id: 'ann_old', fingerprint: FINGERPRINT_OLD_2, disposition: 'needs_operator', reason: 'Changed request' }
        ],
        touched_files: ['final.html', 'copy/home.md']
      }
    ]
  };
}

/** One round carrying exactly one applied entry, so a fixture can vary just the piece under test. */
function singleEntryManifest(
  entry: Record<string, unknown>,
  touchedFiles: string[] = ['final.html', 'copy/home.md']
): Record<string, object | string> {
  return {
    $schema: 'applied-annotations-v1',
    rounds: [{
      round: 1,
      base_file: 'final.html',
      snapshot_pulled_at: '2026-07-02T10:00:00.000Z',
      page_scope: 'home',
      entries: [entry],
      touched_files: touchedFiles
    }]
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

function observedMap(files: Record<string, string>): ReadonlyMap<string, ObservedFile> {
  return new Map(Object.entries(files).map(([key, value]) => [key, observeFile(value)]));
}

function observedRoots(
  deliverableFiles: Record<string, string>,
  contentFiles: Record<string, string> = {},
  sourceFiles: Record<string, string> = {}
): ObservedEvidence {
  return new Map([
    ['deliverable', observedMap(deliverableFiles)],
    ['content', observedMap(contentFiles)],
    ['source', observedMap(sourceFiles)]
  ] as [string, ReadonlyMap<string, ObservedFile>][] as never);
}

function atDeliverable(evidence: EditEvidence): LocatedEvidencePath[] {
  return evidence.paths.map((evidencePath) => ({ root: 'deliverable', path: evidencePath }));
}

function authorizationContext(appliedAnnotationsPath: string) {
  return { appliedAnnotationsPath, observedContent: observedRoots(DELIVERABLE_FILES, CONTENT_FILES), contentRootSupplied: true };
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
    expect(authorizeClosure(manifest, 'ann_valid', authorizationContext('/proof.json'))).toEqual({
      appliedAnnotationsPath: '/proof.json',
      schemaId: 'applied-annotations-v1',
      round: 2,
      disposition: 'applied_content',
      fingerprint: FINGERPRINT_VALID_2,
      editEvidence: { paths: ['final.html', 'copy/home.md'], present: ['Updated'], absent: ['Original'] },
      verifiedPaths: ['final.html', 'copy/home.md']
    });
  });

  test('pins the fingerprint recipe: the manifest digest equals the shared recomputation of its snapshot annotation', () => {
    expect(annotationFingerprint({ comment: 'valid-2', targetType: 'element', target: { selector: '#valid-2' } }))
      .toBe(FINGERPRINT_VALID_2);
  });

  test('all-round audit lookup finds historic applied proof without weakening authorization', () => {
    const manifest = parseAppliedAnnotationsManifest(manifestText(), '/proof.json');
    expect(buildAuditClosureProofIndex(manifest, '/proof.json').get('ann_audit')?.round).toBe(1);
    expect(() => authorizeClosure(manifest, 'ann_audit', authorizationContext('/proof.json')))
      .toThrow('LENS_CLOSURE_PROOF_MISMATCH');
  });

  test.each([
    ['malformed JSON', '{', 'malformed JSON'],
    ['wrong schema', manifestText({ ...manifestValue(), $schema: 'wrong' }), '$schema must equal'],
    ['empty rounds', manifestText({ $schema: 'applied-annotations-v1', rounds: [] }), 'rounds must be a non-empty array'],
    ['invalid entry', manifestText({
      $schema: 'applied-annotations-v1',
      rounds: [{
        round: 1,
        base_file: 'variant.html',
        snapshot_pulled_at: 'now',
        page_scope: 'home',
        entries: [{ id: '', fingerprint: FINGERPRINT_X, disposition: 'applied_design' }],
        touched_files: []
      }]
    }), 'id must be a non-empty string'],
    ['duplicate ids', manifestText({
      $schema: 'applied-annotations-v1',
      rounds: [{
        round: 1,
        base_file: 'variant.html',
        snapshot_pulled_at: 'now',
        page_scope: 'home',
        entries: [
          { id: 'ann_1', fingerprint: FINGERPRINT_X, disposition: 'applied_design' },
          { id: 'ann_1', fingerprint: FINGERPRINT_Y, disposition: 'applied_design' }
        ],
        touched_files: []
      }]
    }), 'contains duplicate id'],
    ['a non-hex fingerprint', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: 'aa11',
      disposition: 'applied_design'
    })), 'fingerprint must be a 64-character lowercase hex SHA-256 digest'],
    ['a non-hex previous_fingerprint', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      previous_fingerprint: 'aa11',
      disposition: 'needs_operator',
      reason: 'changed'
    })), 'previous_fingerprint must be a 64-character lowercase hex SHA-256 digest'],
    ['an empty present array', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design',
      edit_evidence: { paths: ['final.html'], present: [], absent: ['old'] }
    })), 'edit_evidence.present must not be empty'],
    ['a traversal evidence path', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design',
      edit_evidence: { paths: ['../../etc/passwd'], present: ['new'], absent: ['old'] }
    }, ['../../etc/passwd'])), 'must not contain ".." segments'],
    ['an absolute evidence path', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design',
      edit_evidence: { paths: ['/abs/path'], present: ['new'], absent: ['old'] }
    }, ['/abs/path'])), 'must be deliverable-relative'],
    ['a backslash evidence path', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design',
      edit_evidence: { paths: ['a\\b'], present: ['new'], absent: ['old'] }
    }, ['a\\b'])), 'must use forward slashes'],
    ['an evidence path outside touched_files', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design',
      edit_evidence: { paths: ['stray.html'], present: ['new'], absent: ['old'] }
    }, ['final.html'])), 'is not a member of the round\'s touched_files'],
    ['applied_content evidence that omits the rendered surface', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_content',
      replacements: [{ replaced_text: 'Original', applied_text: 'Updated' }],
      edit_evidence: { paths: ['copy/home.md'], present: ['Updated'], absent: ['Original'] }
    })), 'must include the round\'s rendered surface "final.html"'],
    ['applied_content evidence with no non-rendered surface', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_content',
      replacements: [{ replaced_text: 'Original', applied_text: 'Updated' }],
      edit_evidence: { paths: ['final.html'], present: ['Updated'], absent: ['Original'] }
    }, ['final.html'])), 'must include at least one non-rendered surface'],
    ['applied_content present that does not carry a replacement applied_text verbatim', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_content',
      replacements: [{ replaced_text: 'Original', applied_text: 'Updated' }],
      edit_evidence: { paths: ['final.html', 'copy/home.md'], present: ['Something else'], absent: ['Original'] }
    })), 'replacements[0].applied_text'],
    ['an applied entry with an empty absent array', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design',
      edit_evidence: { paths: ['final.html'], present: ['new'], absent: [] }
    }, ['final.html'])), 'edit_evidence.absent must be a non-empty array'],
    ['an applied entry omitting absent entirely', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design',
      edit_evidence: { paths: ['final.html'], present: ['new'] }
    }, ['final.html'])), 'edit_evidence.absent must be a non-empty array'],
    ['an empty present literal that would match every file', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design',
      edit_evidence: { paths: ['final.html'], present: [''], absent: ['old'] }
    }, ['final.html'])), 'edit_evidence.present must not contain empty or whitespace-only members'],
    ['an empty absent literal that would fail every file', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design',
      edit_evidence: { paths: ['final.html'], present: ['new'], absent: [''] }
    }, ['final.html'])), 'edit_evidence.absent must not contain empty or whitespace-only members'],
    ['a whitespace-only present literal', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design',
      edit_evidence: { paths: ['final.html'], present: ['   '], absent: ['old'] }
    }, ['final.html'])), 'edit_evidence.present must not contain empty or whitespace-only members'],
    ['an empty evidence path', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design',
      edit_evidence: { paths: [''], present: ['new'], absent: ['old'] }
    }, [''])), 'edit_evidence.paths must not contain empty or whitespace-only members'],
    ['an absent literal subsumed by a present literal', manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design',
      edit_evidence: { paths: ['final.html'], present: ['Ship faster and further'], absent: ['Ship faster'] }
    }, ['final.html'])), 'absent literal "Ship faster" is a substring of rounds[0].entries[0].edit_evidence.present literal "Ship faster and further"']
  ])('rejects %s', (_label, text, expectedDetail) => {
    let thrown: LensClosureProofError | null = null;
    try {
      parseAppliedAnnotationsManifest(text as string, '/proof.json');
    } catch (error) {
      expect(error).toBeInstanceOf(LensClosureProofError);
      thrown = error as LensClosureProofError;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.code).toBe('LENS_CLOSURE_PROOF_INVALID');
    expect(thrown!.detail).toContain(expectedDetail as string);
  });

  test('retains edit_evidence.source_files of a built-site round instead of discarding them', () => {
    // Repro for B F5: the durable parser must carry the provenance field the
    // contract requires; discarding it makes a source edit indistinguishable
    // from a direct derived-file edit.
    const text = manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_content',
      applied_text: 'Now serving all of Western New York',
      edit_evidence: {
        paths: ['src/data/pages/homepage.json'],
        present: ['Now serving all of Western New York'],
        absent: ['Serving Buffalo since 2009'],
        source_files: ['writer/pages/homepage.md']
      }
    }, ['src/data/pages/homepage.json']));
    const entry = parseAppliedAnnotationsManifest(text, '/proof.json').rounds[0]!.entries[0]!;
    expect((entry.edit_evidence as unknown as { source_files?: string[] })?.source_files).toEqual(['writer/pages/homepage.md']);
  });

  test('rejects a malformed source_files shape with the handoff-validator rules', () => {
    const text = manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_content',
      applied_text: 'Updated',
      edit_evidence: {
        paths: ['src/data/pages/homepage.json'],
        present: ['Updated'],
        absent: ['Original'],
        source_files: ['/absolute/writer/pages/homepage.md']
      }
    }, ['src/data/pages/homepage.json']));
    expect(() => parseAppliedAnnotationsManifest(text, '/proof.json')).toThrow('source_files');
  });

  test('parses a built-site round whose touched_files carry no rendered surface', () => {
    const text = manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_content',
      applied_text: 'Updated',
      edit_evidence: { paths: ['src/pages/index.astro'], present: ['Updated'], absent: ['Original'] }
    }, ['src/pages/index.astro']));
    expect(parseAppliedAnnotationsManifest(text, '/proof.json').rounds[0]!.entries[0]!.edit_evidence?.paths)
      .toEqual(['src/pages/index.astro']);
  });

  test('a text-extension edit authorizes once its absent anchor is widened past the replacement', () => {
    const text = manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design',
      edit_evidence: {
        paths: ['final.html'],
        present: ['Ship faster and further'],
        absent: ['Ship faster</p>']
      }
    }, ['final.html']));
    const manifest = parseAppliedAnnotationsManifest(text, '/proof.json');
    const authorized = authorizeClosure(manifest, 'ann_1', {
      appliedAnnotationsPath: '/proof.json',
      observedContent: observedRoots({ 'final.html': '<p>Ship faster and further</p>\n' }),
      contentRootSupplied: false
    });
    expect(authorized.verifiedPaths).toEqual(['final.html']);
  });

  test('a legacy manifest with no edit_evidence still parses; only authorization refuses it', () => {
    const text = manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'applied_design'
    }, ['final.html']));
    const manifest = parseAppliedAnnotationsManifest(text, '/proof.json');
    expect(manifest.rounds[0]!.entries[0]!.edit_evidence).toBeUndefined();
    const error = (() => {
      try {
        authorizeClosure(manifest, 'ann_1', authorizationContext('/proof.json'));
      } catch (thrown) {
        return thrown as LensClosureProofError;
      }
      throw new Error('Expected an evidence refusal');
    })();
    expect(error.code).toBe('LENS_CLOSURE_EVIDENCE_MISSING');
    expect(error.message).toContain('whole-skill-mockup-refine');
    expect(error.message).toContain('apply-site-annotations');
  });

  test('a needs_operator entry may carry no edit_evidence and still parses', () => {
    const text = manifestText(singleEntryManifest({
      id: 'ann_1',
      fingerprint: FINGERPRINT_X,
      disposition: 'needs_operator',
      reason: 'no derivable literal anchor'
    }, ['final.html']));
    expect(parseAppliedAnnotationsManifest(text, '/proof.json').rounds[0]!.entries[0]!.disposition).toBe('needs_operator');
  });

  test('the mockup producer reference round parses as two rounds', () => {
    const manifestPath = path.join(REFINE_FIXTURE_ROOT, 'deliverable/_applied-annotations.json');
    expect(parseAppliedAnnotationsManifest(fs.readFileSync(manifestPath, 'utf8'), manifestPath).rounds).toHaveLength(2);
  });

  test('rejects missing and non-applied latest-round ids without falling back to an older round', () => {
    const manifest = parseAppliedAnnotationsManifest(manifestText(), '/proof.json');
    expect(() => authorizeClosure(manifest, 'missing', authorizationContext('/proof.json')))
      .toThrow('LENS_CLOSURE_PROOF_MISMATCH');
    try {
      authorizeClosure(manifest, 'ann_old', authorizationContext('/proof.json'));
      throw new Error('Expected closure proof mismatch');
    } catch (error) {
      expect(error).toBeInstanceOf(LensClosureProofError);
      expect((error as LensClosureProofError).disposition).toBe('needs_operator');
    }
  });
});

describe('Lens closure substance verifier', () => {
  test('matches a present literal against the entity-decoded view of a rendered surface', () => {
    const evidence = { paths: ['final.html'], present: ['Ship faster & smarter'], absent: ['Ship slower'] };
    const verdict = verifyEditEvidence(
      evidence,
      atDeliverable(evidence),
      observedRoots({ 'final.html': '<h1>Ship faster &amp; smarter</h1>' })
    );
    expect(verdict).toEqual({ ok: true });
  });

  test('fails an asserted-present literal that occurs in no listed path', () => {
    const evidence = { paths: ['final.html'], present: ['Updated'], absent: [] };
    const verdict = verifyEditEvidence(evidence, atDeliverable(evidence), observedRoots({ 'final.html': '<h1>Original</h1>' }));
    expect(verdict).toEqual({
      ok: false,
      code: 'LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT',
      detail: 'asserted-present literal "Updated" occurs in none of final.html'
    });
  });

  test('fails an asserted-absent literal that survives escaped on the rendered surface', () => {
    const evidence = { paths: ['final.html', 'copy/home.md'], present: ['Ship faster'], absent: ['Ship faster & smarter'] };
    const verdict = verifyEditEvidence(
      evidence,
      atDeliverable(evidence),
      observedRoots({ 'final.html': '<h1>Ship faster &amp; smarter</h1>', 'copy/home.md': '# Ship faster' })
    );
    expect(verdict).toEqual({
      ok: false,
      code: 'LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT',
      detail: 'asserted-absent literal "Ship faster & smarter" still occurs in "final.html"'
    });
  });

  test('locateEvidencePaths carries source_files as source-root locations for a built-site round', () => {
    // Repro for B F5: without this the boundary never reads the writer file,
    // so a direct edit of the derived file passes closure exactly like a
    // source edit.
    const evidence = {
      paths: ['src/data/pages/homepage.json'],
      present: ['Now serving all of Western New York'],
      absent: ['Serving Buffalo since 2009'],
      source_files: ['writer/pages/homepage.md']
    } as unknown as EditEvidence;
    const located = locateEvidencePaths('applied_content', evidence, false);
    expect(located).toContainEqual({ root: 'source', path: 'writer/pages/homepage.md' });
    expect(located).toContainEqual({ root: 'deliverable', path: 'src/data/pages/homepage.json' });
  });

  test('the substance verifier refuses a present literal missing from the source root', () => {
    // Once the locations exist, the two-root rule must hold across them: the
    // literal occurring only in the derived file is the direct-edit fraud the
    // provenance contract exists to catch.
    const evidence = {
      paths: ['src/data/pages/homepage.json'],
      present: ['Now serving all of Western New York'],
      absent: ['Serving Buffalo since 2009'],
      source_files: ['writer/pages/homepage.md']
    } as unknown as EditEvidence;
    const located = locateEvidencePaths('applied_content', evidence, false);
    const observed = new Map([
      ['deliverable', observedMap({ 'src/data/pages/homepage.json': '{ "hero": { "content": "Now serving all of Western New York" } }' })],
      ['content', observedMap({})],
      ['source', observedMap({ 'writer/pages/homepage.md': '# Hero\n\nServing Buffalo since 2009\n' })]
    ] as [string, ReadonlyMap<string, ObservedFile>][] as never) as ObservedEvidence;
    const verdict = verifyEditEvidence(evidence, located, observed);
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) expect(verdict.code).toBe('LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT');
  });

  test('the substance verifier closes when both the derived file and the writer source carry the literal', () => {
    const evidence = {
      paths: ['src/data/pages/homepage.json'],
      present: ['Now serving all of Western New York'],
      absent: ['Serving Buffalo since 2009'],
      source_files: ['writer/pages/homepage.md']
    } as unknown as EditEvidence;
    const located = locateEvidencePaths('applied_content', evidence, false);
    const observed = new Map([
      ['deliverable', observedMap({ 'src/data/pages/homepage.json': '{ "hero": { "content": "Now serving all of Western New York" } }' })],
      ['content', observedMap({})],
      ['source', observedMap({ 'writer/pages/homepage.md': '# Hero\n\nNow serving all of Western New York\n' })]
    ] as [string, ReadonlyMap<string, ObservedFile>][] as never) as ObservedEvidence;
    const verdict = verifyEditEvidence(evidence, located, observed);
    expect(verdict).toEqual({ ok: true });
  });

  test('fails rather than passing vacuously when a listed path has no observed content', () => {
    const evidence = { paths: ['hero.png'], present: [], absent: ['Original'] };
    const verdict = verifyEditEvidence(evidence, atDeliverable(evidence), observedRoots({}));
    expect(verdict).toEqual({
      ok: false,
      code: 'LENS_CLOSURE_EVIDENCE_UNREADABLE',
      detail: 'evidence path "hero.png" has no readable UTF-8 content: the boundary observed no content for this path'
    });
  });
});

describe('Lens resolve closure boundary', () => {
  function resolveArgs(overrides: Record<string, string | boolean> = {}): Record<string, string | boolean> {
    return {
      id: 'ann_valid',
      ...writeSiblingRoots(),
      'annotations-snapshot': writeSnapshot(),
      ...overrides
    };
  }

  function recordRequests(): string[] {
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      requests.push(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    }) as typeof fetch;
    return requests;
  }

  test('requires a manifest before project lookup or PATCH', async () => {
    const requests = recordRequests();
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs())));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_REQUIRED');
    expect(error.annotationId).toBe('ann_valid');
    expect(error.appliedAnnotationsPath).toBeNull();
    expect(error.message).toContain('dev-lens-connector connectors/resolve');
    expect(error.message).not.toContain('connectors/verify-closures');
    expect(requests).toEqual([]);
  });

  test('requires a deliverable directory with the existing required-flag shape', async () => {
    const error = await captureClosureProofError(() => resolve(createContext({
      id: 'ann_valid',
      'applied-annotations': writeManifest()
    })));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_REQUIRED');
    expect(error.annotationId).toBe('ann_valid');
    expect(error.message).toContain('--deliverable-dir');
    expect(error.message).toContain('dev-lens-connector connectors/resolve');
  });

  test('rejects invalid proof before project lookup or PATCH', async () => {
    const invalidPath = writeManifest({ $schema: 'wrong', rounds: [] });
    const requests = recordRequests();
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs({
      'applied-annotations': invalidPath
    }))));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_INVALID');
    expect(error.annotationId).toBe('ann_valid');
    expect(error.appliedAnnotationsPath).toBe(path.resolve(invalidPath));
    expect(error.message).toContain('dev-lens-connector connectors/resolve');
    expect(error.message).not.toContain('connectors/verify-closures');
    expect(requests).toEqual([]);
  });

  test('retains the annotation id and resolved path for an unreadable proof manifest', async () => {
    const missingPath = path.join(makeTempDir(), 'missing.json');
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs({
      'applied-annotations': missingPath
    }))));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_INVALID');
    expect(error.annotationId).toBe('ann_valid');
    expect(error.appliedAnnotationsPath).toBe(path.resolve(missingPath));
  });

  test('names the offending path and issues no PATCH when the writer file is missing from the content root', async () => {
    const requests = recordRequests();
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs({
      'applied-annotations': writeManifest(),
      ...writeSiblingRoots(DELIVERABLE_FILES, {})
    }))));
    expect(error.code).toBe('LENS_CLOSURE_EVIDENCE_UNREADABLE');
    expect(error.message).toContain('copy/home.md');
    expect(requests).toEqual([]);
  });

  test('refuses an undecodable evidence file rather than silently dropping it from the candidate set', async () => {
    const roots = writeSiblingRoots(DELIVERABLE_FILES, {});
    fs.mkdirSync(path.join(roots['content-dir'], 'copy'), { recursive: true });
    fs.writeFileSync(path.join(roots['content-dir'], 'copy/home.md'), Buffer.from([0xff, 0xfe, 0xff]));
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs({
      'applied-annotations': writeManifest(),
      ...roots
    }))));
    expect(error.code).toBe('LENS_CLOSURE_EVIDENCE_UNREADABLE');
    expect(error.message).toContain('not valid UTF-8');
  });

  test('refuses a resolve whose asserted-present literal is absent from both roots, and issues no PATCH', async () => {
    const requests = recordRequests();
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs({
      'applied-annotations': writeManifest(),
      ...writeSiblingRoots({ 'final.html': '<h1>Original</h1>' }, { 'copy/home.md': '# Original' })
    }))));
    expect(error.code).toBe('LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT');
    expect(requests).toEqual([]);
  });

  test('refuses a writer file that lacks the applied text even when the rendered mockup carries it, and issues no PATCH', async () => {
    const requests = recordRequests();
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs({
      'applied-annotations': writeManifest(),
      ...writeSiblingRoots({ 'final.html': '<h1>Updated</h1>' }, { 'copy/home.md': '# A sentence the writer kept instead' })
    }))));
    expect(error.code).toBe('LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT');
    expect(error.message).toContain('copy/home.md');
    expect(requests).toEqual([]);
  });

  test('refuses a rendered mockup that lacks the applied text even when the writer file carries it, and issues no PATCH', async () => {
    const requests = recordRequests();
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs({
      'applied-annotations': writeManifest(),
      ...writeSiblingRoots({ 'final.html': '<h1>A heading the page kept instead</h1>' }, CONTENT_FILES)
    }))));
    expect(error.code).toBe('LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT');
    expect(error.message).toContain('final.html');
    expect(requests).toEqual([]);
  });

  test('refuses a content edit whose escaped original survives on the rendered surface', async () => {
    const manifest = writeManifest(singleEntryManifest({
      id: 'ann_valid',
      fingerprint: FINGERPRINT_VALID_2,
      disposition: 'applied_content',
      replacements: [{ replaced_text: 'Ship faster & smarter', applied_text: 'Ship faster with fewer surprises' }],
      edit_evidence: {
        paths: ['final.html', 'copy/home.md'],
        present: ['Ship faster with fewer surprises'],
        absent: ['Ship faster & smarter']
      }
    }));
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs({
      'applied-annotations': manifest,
      ...writeSiblingRoots(
        { 'final.html': '<h1>Ship faster &amp; smarter</h1>\n<p>Ship faster with fewer surprises</p>' },
        { 'copy/home.md': '# Ship faster with fewer surprises' }
      )
    }))));
    expect(error.code).toBe('LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT');
    expect(error.message).toContain('final.html');
  });

  test('refuses a design edit whose escaped query-string asset URL survives on the rendered surface', async () => {
    const manifest = writeManifest(singleEntryManifest({
      id: 'ann_valid',
      fingerprint: FINGERPRINT_VALID_2,
      disposition: 'applied_design',
      edit_evidence: {
        paths: ['final.html'],
        present: ['/assets/hero-v2.png?w=1200&fit=cover'],
        absent: ['/assets/hero-v1.png?w=1200&fit=cover']
      }
    }, ['final.html']));
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs({
      'applied-annotations': manifest,
      ...writeSiblingRoots({
        'final.html': '<img src="/assets/hero-v2.png?w=1200&amp;fit=cover"><img src="/assets/hero-v1.png?w=1200&amp;fit=cover">'
      }, {})
    }))));
    expect(error.code).toBe('LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT');
  });

  test('authorizes a replacement applied_text carrying & and " that landed escaped on HTML and raw in the writer file', async () => {
    const appliedText = 'Ship "faster" & smarter';
    const manifest = writeManifest(singleEntryManifest({
      id: 'ann_valid',
      fingerprint: FINGERPRINT_VALID_2,
      disposition: 'applied_content',
      replacements: [{ replaced_text: 'Ship slower', applied_text: appliedText }],
      edit_evidence: {
        paths: ['final.html', 'copy/home.md'],
        present: [appliedText],
        absent: ['Ship slower']
      }
    }));
    globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }))) as typeof fetch;
    const result = await resolve(createContext(resolveArgs({
      'applied-annotations': manifest,
      ...writeSiblingRoots(
        { 'final.html': '<h1>Ship &quot;faster&quot; &amp; smarter</h1>' },
        { 'copy/home.md': `# ${appliedText}` }
      )
    })));
    expect(result.ok).toBe(true);
  });

  test('refuses a symlinked rendered path that escapes the deliverable root before reading it', async () => {
    const roots = writeSiblingRoots({}, CONTENT_FILES);
    const outsideDir = makeTempDir();
    fs.writeFileSync(path.join(outsideDir, 'final.html'), '<h1>Updated</h1>');
    linkEvidenceOutside(path.join(outsideDir, 'final.html'), path.join(roots['deliverable-dir'], 'final.html'));
    const requests = recordRequests();
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs({
      'applied-annotations': writeManifest(),
      ...roots
    }))));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_INVALID');
    expect(error.message).toContain('outside the deliverable root');
    expect(requests).toEqual([]);
  });

  test('refuses a symlinked writer path that escapes the content root before reading it', async () => {
    const roots = writeSiblingRoots(DELIVERABLE_FILES, {});
    const outsideDir = makeTempDir();
    fs.writeFileSync(path.join(outsideDir, 'home.md'), '# Updated');
    fs.mkdirSync(path.join(roots['content-dir'], 'copy'), { recursive: true });
    linkEvidenceOutside(path.join(outsideDir, 'home.md'), path.join(roots['content-dir'], 'copy/home.md'));
    const requests = recordRequests();
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs({
      'applied-annotations': writeManifest(),
      ...roots
    }))));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_INVALID');
    expect(error.message).toContain('outside the content root');
    expect(requests).toEqual([]);
  });

  test('refuses a writer path that resolves into the sibling deliverable root', async () => {
    const roots = writeSiblingRoots({ ...DELIVERABLE_FILES, 'home-copy.md': '# Updated' }, {});
    fs.mkdirSync(path.join(roots['content-dir'], 'copy'), { recursive: true });
    linkEvidenceOutside(path.join(roots['deliverable-dir'], 'home-copy.md'), path.join(roots['content-dir'], 'copy/home.md'));
    const requests = recordRequests();
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs({
      'applied-annotations': writeManifest(),
      ...roots
    }))));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_INVALID');
    expect(error.message).toContain('outside the content root');
    expect(requests).toEqual([]);
  });

  test('refuses a mockup content entry without --content-dir, naming the flag, before any request', async () => {
    const requests = recordRequests();
    const { 'content-dir': _omitted, ...deliverableOnly } = writeSiblingRoots();
    const error = await captureClosureProofError(() => resolve(createContext({
      id: 'ann_valid',
      'applied-annotations': writeManifest(),
      'annotations-snapshot': writeSnapshot(),
      ...deliverableOnly
    })));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_REQUIRED');
    expect(error.annotationId).toBe('ann_valid');
    expect(error.message).toContain('--content-dir');
    expect(error.message).toContain('dev-lens-connector connectors/resolve');
    expect(requests).toEqual([]);
  });

  test('accepts a design asset edit under the deliverable root while a content root is supplied', async () => {
    const manifest = writeManifest(singleEntryManifest({
      id: 'ann_valid',
      fingerprint: FINGERPRINT_VALID_2,
      disposition: 'applied_design',
      edit_evidence: { paths: ['assets/site.css'], present: ['--brand: #0f2440'], absent: ['--brand: #1e3a5f'] }
    }, ['assets/site.css']));
    const requests = recordRequests();
    const result = await resolve(createContext(resolveArgs({
      'applied-annotations': manifest,
      ...writeSiblingRoots({ 'assets/site.css': ':root { --brand: #0f2440; }\n' }, {})
    })));
    expect(result.ok).toBe(true);
    expect(requests).toEqual(['https://lens.example.com/v1/projects/proj_123/annotations/ann_valid']);
  });

  test('regression: a built-site content closure keeps the single-root route with no --content-dir', async () => {
    const manifest = writeManifest(singleEntryManifest({
      id: 'ann_valid',
      fingerprint: FINGERPRINT_VALID_2,
      disposition: 'applied_content',
      applied_text: 'Updated',
      edit_evidence: { paths: ['src/pages/index.astro'], present: ['Updated'], absent: ['Original'] }
    }, ['src/pages/index.astro']));
    const requests = recordRequests();
    const result = await resolve(createContext({
      id: 'ann_valid',
      'applied-annotations': manifest,
      'deliverable-dir': writeDeliverable({ 'src/pages/index.astro': '<h1>Updated</h1>\n' }),
      'annotations-snapshot': writeSnapshot()
    }));
    expect(result.ok).toBe(true);
    expect(requests).toEqual(['https://lens.example.com/v1/projects/proj_123/annotations/ann_valid']);
  });

  test('refuses a fingerprint that does not survive snapshot recomputation, and issues no PATCH', async () => {
    const requests = recordRequests();
    const error = await captureClosureProofError(() => resolve(createContext(resolveArgs({
      'applied-annotations': writeManifest(),
      'annotations-snapshot': writeSnapshot([snapshotAnnotation('ann_valid', 'a-different-comment')])
    }))));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_MISMATCH');
    expect(error.message).toContain('snapshot recomputation');
    expect(requests).toEqual([]);
  });

  test('requires the durable annotations snapshot', async () => {
    const error = await captureClosureProofError(() => resolve(createContext({
      id: 'ann_valid',
      'applied-annotations': writeManifest(),
      ...writeSiblingRoots()
    })));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_REQUIRED');
    expect(error.message).toContain('--annotations-snapshot');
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
    const result = await resolve(createContext(resolveArgs({ 'applied-annotations': appliedAnnotationsPath })));
    expect(requests).toEqual([{
      url: 'https://lens.example.com/v1/projects/proj_123/annotations/ann_valid',
      method: 'PATCH'
    }]);
    expect(result.proofReference).toEqual({
      appliedAnnotationsPath,
      schemaId: 'applied-annotations-v1',
      round: 2,
      disposition: 'applied_content',
      fingerprint: FINGERPRINT_VALID_2,
      editEvidence: { paths: ['final.html', 'copy/home.md'], present: ['Updated'], absent: ['Original'] },
      verifiedPaths: ['final.html', 'copy/home.md']
    });
    expect(result.servedSurface).toBeNull();
  });

  test('reports an unreachable served surface without converting a passing resolve into a failure', async () => {
    const appliedAnnotationsPath = writeManifest();
    globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith('https://served.example.com')) return Promise.reject(new Error('connect ECONNREFUSED'));
      expect(init?.method).toBe('PATCH');
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    }) as typeof fetch;
    const result = await resolve(createContext(resolveArgs({
      'applied-annotations': appliedAnnotationsPath,
      'served-url': 'https://served.example.com/'
    })));
    expect(result.ok).toBe(true);
    expect(result.servedSurface).toEqual({
      url: 'https://served.example.com/',
      reachable: false,
      detail: 'connect ECONNREFUSED',
      presentMissing: [],
      absentPresent: []
    });
  });

  test('passes one canonical resolve through the runner with PATCH proof', async () => {
    const fixtureDir = makeTempDir();
    const appliedAnnotationsPath = writeManifest(manifestValue(), fixtureDir);
    const appliedAnnotationsArgument = repoRelative(appliedAnnotationsPath);
    const roots = writeSiblingRoots(DELIVERABLE_FILES, CONTENT_FILES, fixtureDir);
    const deliverableArgument = repoRelative(roots['deliverable-dir']);
    const contentArgument = repoRelative(roots['content-dir']);
    const snapshotArgument = repoRelative(writeSnapshot(undefined, fixtureDir));
    const handoffPath = path.join(fixtureDir, 'resolve-handoff.json');
    fs.writeFileSync(handoffPath, JSON.stringify({
      $schema: 'handoff-v1',
      id: 'lens-closure-proof-canonical-resolve',
      skill: 'dev-lens-connector',
      mode: 'direct',
      route: 'resolve',
      inputs: {
        deliverable_dir: deliverableArgument,
        content_dir: contentArgument,
        applied_annotations_path: appliedAnnotationsArgument,
        annotations_path: snapshotArgument
      },
      outputs: { log_path: '.spec/workspaces/website/logs/lens-connector.md' }
    }));
    const handoffArgument = repoRelative(handoffPath);
    const runnerArgs = [
      'lens', 'resolve', '--id', 'ann_valid',
      '--applied-annotations', appliedAnnotationsArgument,
      '--deliverable-dir', deliverableArgument,
      '--content-dir', contentArgument,
      '--annotations-snapshot', snapshotArgument,
      '--agent-acknowledged-write', 'true', '--connector-handoff', handoffArgument
    ];
    const requests = mockResolveRunnerFetch();
    const result = await runIntegrationCli(runnerArgs, {
      cwd: makeRunnerRepoRoot(),
      ambientEnv: runnerEnvironment
    });
    expect(requests.map((request) => request.method)).toEqual(['POST', 'PATCH']);
    expect(JSON.parse(requests[1]!.body!)).toEqual({ status: 'resolved' });
    expect(result.proofReference).toEqual({
      appliedAnnotationsPath: path.resolve(appliedAnnotationsArgument),
      schemaId: 'applied-annotations-v1',
      round: 2,
      disposition: 'applied_content',
      fingerprint: FINGERPRINT_VALID_2,
      editEvidence: { paths: ['final.html', 'copy/home.md'], present: ['Updated'], absent: ['Original'] },
      verifiedPaths: ['final.html', 'copy/home.md']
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
      cwd: makeRunnerRepoRoot(),
      ambientEnv: runnerEnvironment
    }));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_REQUIRED');
    expect(error.annotationId).toBe('ann_valid');
    expect(requests).toHaveLength(1);
    expect(requests[0]!.url.endsWith('/v1/auth/token')).toBe(true);
  });
});

/**
 * The mockup producer's shipped reference round, run through resolve against its own sibling
 * `deliverable/` and `content/` folders. Only round 1 is supplied: round 2 re-dispositions a2.
 */
describe('Lens resolve on the refine fixture layout', () => {
  function firstRoundManifest(): string {
    const raw = JSON.parse(fs.readFileSync(path.join(REFINE_FIXTURE_ROOT, 'deliverable/_applied-annotations.json'), 'utf8')) as { rounds: object[] };
    return writeManifest({ ...raw, rounds: [raw.rounds[0]!] });
  }

  function fixtureArgs(annotationId: string, appliedAnnotationsPath: string): Record<string, string> {
    return {
      id: annotationId,
      'applied-annotations': appliedAnnotationsPath,
      'deliverable-dir': path.join(REFINE_FIXTURE_ROOT, 'deliverable'),
      'content-dir': path.join(REFINE_FIXTURE_ROOT, 'content'),
      'annotations-snapshot': path.join(REFINE_FIXTURE_ROOT, 'snapshots/round-1.json')
    };
  }

  test('closes the content annotation and both design annotations with both roots', async () => {
    const appliedAnnotationsPath = firstRoundManifest();
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      requests.push(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    }) as typeof fetch;
    for (const annotationId of ['a1', 'a2', 'a5']) {
      const result = await resolve(createContext(fixtureArgs(annotationId, appliedAnnotationsPath)));
      expect(result.ok).toBe(true);
    }
    expect(requests).toEqual(['a1', 'a2', 'a5'].map((id) => `https://lens.example.com/v1/projects/proj_123/annotations/${id}`));
  });

  test('refuses the content annotation without --content-dir, naming the flag, before any request', async () => {
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      requests.push(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    }) as typeof fetch;
    const { 'content-dir': _omitted, ...args } = fixtureArgs('a2', firstRoundManifest());
    const error = await captureClosureProofError(() => resolve(createContext(args)));
    expect(error.code).toBe('LENS_CLOSURE_PROOF_REQUIRED');
    expect(error.message).toContain('--content-dir');
    expect(requests).toEqual([]);
  });
});

describe('Lens closure scripted round', () => {
  const scriptedPaths = ['src/pages/index.astro', 'src/pages/about.astro', 'src/content/site.md'];
  const correctedHeadline = 'Plan your visit between 9am and 5pm';
  const originalHeadline = 'Plan your visit between 10am and 6pm';

  test('authorizes a scripted round with a three-file content correction plus an image swap', () => {
    const contentDigest = annotationFingerprint({ comment: 'scripted-content', targetType: 'element', target: { selector: '#scripted-content' } });
    const imageDigest = annotationFingerprint({ comment: 'scripted-image', targetType: 'element', target: { selector: '#scripted-image' } });
    const value = {
      $schema: 'applied-annotations-v1',
      rounds: [{
        round: 1,
        base_file: 'src/pages/index.astro',
        snapshot_pulled_at: '2026-09-16T10:00:00.000Z',
        page_scope: 'home',
        entries: [
          {
            id: 'ann_scripted_content',
            fingerprint: contentDigest,
            disposition: 'applied_content',
            applied_text: correctedHeadline,
            edit_evidence: { paths: scriptedPaths, present: [correctedHeadline], absent: [originalHeadline] }
          },
          {
            id: 'ann_scripted_image',
            fingerprint: imageDigest,
            disposition: 'applied_design',
            edit_evidence: { paths: ['src/pages/index.astro'], present: ['/assets/hero-v2.png'], absent: ['/assets/hero-v1.png'] }
          }
        ],
        touched_files: scriptedPaths
      }]
    };
    const manifest = parseAppliedAnnotationsManifest(manifestText(value), '/proof.json');
    const observed = observedRoots({
      'src/pages/index.astro': `<h1>${correctedHeadline}</h1>\n<img src="/assets/hero-v2.png" />\n`,
      'src/pages/about.astro': `<h1>${correctedHeadline}</h1>\n`,
      'src/content/site.md': `# ${correctedHeadline}\n`
    });
    expect(authorizeClosure(manifest, 'ann_scripted_content', { appliedAnnotationsPath: '/proof.json', observedContent: observed, contentRootSupplied: false })).toEqual({
      appliedAnnotationsPath: '/proof.json',
      schemaId: 'applied-annotations-v1',
      round: 1,
      disposition: 'applied_content',
      fingerprint: contentDigest,
      editEvidence: { paths: scriptedPaths, present: [correctedHeadline], absent: [originalHeadline] },
      verifiedPaths: scriptedPaths
    });
    expect(authorizeClosure(manifest, 'ann_scripted_image', { appliedAnnotationsPath: '/proof.json', observedContent: observed, contentRootSupplied: false })).toEqual({
      appliedAnnotationsPath: '/proof.json',
      schemaId: 'applied-annotations-v1',
      round: 1,
      disposition: 'applied_design',
      fingerprint: imageDigest,
      editEvidence: { paths: ['src/pages/index.astro'], present: ['/assets/hero-v2.png'], absent: ['/assets/hero-v1.png'] },
      verifiedPaths: ['src/pages/index.astro']
    });
  });

  test('refuses a scripted content correction whose present literal occurs in none of its paths', () => {
    const entry = {
      id: 'ann_scripted_content',
      fingerprint: annotationFingerprint({ comment: 'scripted-content', targetType: 'element', target: { selector: '#scripted-content' } }),
      disposition: 'applied_content',
      applied_text: correctedHeadline,
      edit_evidence: { paths: scriptedPaths, present: [correctedHeadline], absent: [originalHeadline] }
    };
    const manifest = parseAppliedAnnotationsManifest(manifestText(singleEntryManifest(entry, scriptedPaths)), '/proof.json');
    const observed = observedRoots({
      'src/pages/index.astro': `<h1>${originalHeadline}</h1>\n`,
      'src/pages/about.astro': `<h1>${originalHeadline}</h1>\n`,
      'src/content/site.md': `# ${originalHeadline}\n`
    });
    try {
      authorizeClosure(manifest, 'ann_scripted_content', { appliedAnnotationsPath: '/proof.json', observedContent: observed, contentRootSupplied: false });
      throw new Error('Expected evidence refusal');
    } catch (error) {
      expect(error).toBeInstanceOf(LensClosureProofError);
      expect((error as LensClosureProofError).code).toBe('LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT');
    }
  });

  test('refuses a scripted content correction whose absent literal survives in one path', () => {
    const entry = {
      id: 'ann_scripted_content',
      fingerprint: annotationFingerprint({ comment: 'scripted-content', targetType: 'element', target: { selector: '#scripted-content' } }),
      disposition: 'applied_content',
      applied_text: correctedHeadline,
      edit_evidence: { paths: scriptedPaths, present: [correctedHeadline], absent: [originalHeadline] }
    };
    const manifest = parseAppliedAnnotationsManifest(manifestText(singleEntryManifest(entry, scriptedPaths)), '/proof.json');
    const observed = observedRoots({
      'src/pages/index.astro': `<h1>${correctedHeadline}</h1>\n`,
      'src/pages/about.astro': `<h1>${originalHeadline}</h1>\n`,
      'src/content/site.md': `# ${correctedHeadline}\n`
    });
    try {
      authorizeClosure(manifest, 'ann_scripted_content', { appliedAnnotationsPath: '/proof.json', observedContent: observed, contentRootSupplied: false });
      throw new Error('Expected evidence refusal');
    } catch (error) {
      expect(error).toBeInstanceOf(LensClosureProofError);
      expect((error as LensClosureProofError).code).toBe('LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT');
    }
  });
});

describe('Lens closure mockup replacements (11-string hand manifest)', () => {
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'] as const;
  const PAIRS: Array<{ replaced_text: string; applied_text: string }> = LETTERS.map((letter) => ({
    replaced_text: `Old heading ${letter}`,
    applied_text: `New heading ${letter}`
  }));

  function elevenStringEntry(evidence: { present: string[]; absent: string[] }): Record<string, unknown> {
    return {
      id: 'ann_valid',
      fingerprint: FINGERPRINT_VALID_2,
      disposition: 'applied_content',
      replacements: PAIRS,
      edit_evidence: { paths: ['final.html', 'copy/home.md'], ...evidence }
    };
  }

  const fullEvidence = (): { present: string[]; absent: string[] } => ({
    present: PAIRS.map((pair) => pair.applied_text),
    absent: PAIRS.map((pair) => pair.replaced_text)
  });

  function headingRoots(headings: readonly string[]): { 'deliverable-dir': string; 'content-dir': string } {
    return writeSiblingRoots(
      { 'final.html': headings.map((heading) => `<h2>${heading}</h2>`).join('\n') + '\n' },
      { 'copy/home.md': headings.map((heading) => `## ${heading}`).join('\n\n') + '\n' }
    );
  }

  function expectInvalid(text: string, expectedDetail: string): void {
    let thrown: LensClosureProofError | null = null;
    try {
      parseAppliedAnnotationsManifest(text, '/proof.json');
    } catch (error) {
      expect(error).toBeInstanceOf(LensClosureProofError);
      thrown = error as LensClosureProofError;
    }
    expect(thrown, 'expected a parse refusal').not.toBeNull();
    expect(thrown!.code).toBe('LENS_CLOSURE_PROOF_INVALID');
    expect(thrown!.detail).toContain(expectedDetail);
  }

  test('accepts an 11-string mockup replacements list and keeps every pair', () => {
    const manifest = parseAppliedAnnotationsManifest(manifestText(singleEntryManifest(elevenStringEntry(fullEvidence()))), '/proof.json');
    expect(manifest.rounds[0]!.entries[0]!.replacements).toEqual(PAIRS);
  });

  test('refuses the mockup single-pair shape and names replacements', () => {
    expectInvalid(manifestText(singleEntryManifest({
      id: 'ann_valid',
      fingerprint: FINGERPRINT_VALID_2,
      disposition: 'applied_content',
      applied_text: 'New heading A',
      replaced_text: 'Old heading A',
      edit_evidence: { paths: ['final.html', 'copy/home.md'], present: ['New heading A'], absent: ['Old heading A'] }
    })), 'replacements');
  });

  test('refuses a mockup entry whose 11th applied_text is missing from present', () => {
    const evidence = fullEvidence();
    expectInvalid(
      manifestText(singleEntryManifest(elevenStringEntry({ ...evidence, present: evidence.present.slice(0, 10) }))),
      'replacements[10].applied_text'
    );
  });

  test('refuses a mockup entry whose 11th replaced_text lies in no absent literal', () => {
    const evidence = fullEvidence();
    expectInvalid(
      manifestText(singleEntryManifest(elevenStringEntry({ ...evidence, absent: evidence.absent.slice(0, 10) }))),
      'replacements[10].replaced_text'
    );
  });

  test('resolve PATCHes once all 11 applied strings landed under both roots and every replaced string is gone', async () => {
    const requests = mockResolveRunnerFetch();
    const result = await resolve(createContext({
      id: 'ann_valid',
      'applied-annotations': writeManifest(singleEntryManifest(elevenStringEntry(fullEvidence()))),
      ...headingRoots(PAIRS.map((pair) => pair.applied_text)),
      'annotations-snapshot': writeSnapshot()
    }));
    expect(result.ok).toBe(true);
    expect(requests.filter((request) => request.method === 'PATCH').map((request) => request.url))
      .toEqual(['https://lens.example.com/v1/projects/proj_123/annotations/ann_valid']);
  });

  test('resolve refuses, without PATCH, while the 11th replaced string survives in the writer file', async () => {
    const requests = mockResolveRunnerFetch();
    const roots = headingRoots(PAIRS.map((pair) => pair.applied_text));
    const writerFile = path.join(roots['content-dir'], 'copy/home.md');
    fs.appendFileSync(writerFile, '\n## Old heading K\n');
    const error = await captureClosureProofError(() => resolve(createContext({
      id: 'ann_valid',
      'applied-annotations': writeManifest(singleEntryManifest(elevenStringEntry(fullEvidence()))),
      ...roots,
      'annotations-snapshot': writeSnapshot()
    })));
    expect(error.code).toBe('LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT');
    expect(error.message).toContain('Old heading K');
    expect(error.message).toContain('copy/home.md');
    expect(requests.filter((request) => request.method === 'PATCH')).toEqual([]);
  });
});

describe('Lens closure pre-upgrade mockup manifest', () => {
  // The base Hollow Brook refine capture (6efc2e8d47), copied verbatim: a real round written before `replacements`.
  const PRE_UPGRADE = path.join(import.meta.dir, 'fixtures/lens-closure/pre-upgrade-refine-manifest.json');
  // The current round-1 refine recording from the same chosen variant: the output of the restart the refusal names.
  const RESTARTED = path.join(process.cwd(), '.claude/hooks/tests/fixtures/client-voice-spine/website/refine/artifacts/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json');

  test('an appended round cannot clear the refusal, which names the round-1 restart that can', () => {
    const preUpgrade = JSON.parse(fs.readFileSync(PRE_UPGRADE, 'utf8')) as { $schema: string; rounds: Array<Record<string, unknown>> };
    const restarted = JSON.parse(fs.readFileSync(RESTARTED, 'utf8')) as { rounds: Array<Record<string, unknown>> };
    const appended = JSON.stringify({ ...preUpgrade, rounds: [...preUpgrade.rounds, { ...restarted.rounds[0], round: 2 }] });
    expect(() => parseAppliedAnnotationsManifest(appended, 'appended')).toThrow(/final\.html[\s\S]*_applied-annotations\.json/);
    expect(parseAppliedAnnotationsManifest(fs.readFileSync(RESTARTED, 'utf8'), RESTARTED).rounds.map((round) => round.round)).toEqual([1]);
  });
});
