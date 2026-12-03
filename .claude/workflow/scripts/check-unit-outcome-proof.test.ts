/**
 * COMMITTED REPLAY CHECKER for the unit outcome evaluator proof (brief U7).
 * Replays each recorded batch run under
 * .claude/hooks/tests/fixtures/unit-outcome/<kind>/ — seeded-file snapshot,
 * handoff, worker log, child transcript copy, and outcome evidence — without
 * rerunning claude. The rendered-review kind carries one recording per
 * committed case at <kind>/<case>/recording/ beside the case at
 * <kind>/<case>/case/, and its replay also checks the recorded
 * site-review.json against the case's expected result.
 *
 *   1. materializes seeded-files.json + files/ into a temp repo root and
 *      verifies sha256 + byte length per entry,
 *   2. pins CLAUDE_PROJECT_DIR at that temp root, re-parses log.md via
 *      parseLogFacts + contextFromHandoff (same parsers the hooks enforce
 *      live) and asserts facts.units[] accepted + deep-equal to evidence,
 *   3. re-runs evaluateAttempt(handoff, log) via the shared API
 *      .claude/skills/_shared/scripts/unit-outcomes.ts into the temp store
 *      and asserts dispositions match evidence.json minus recorded_at,
 *   4. replays checkChildTier on the transcript copy against the worker's
 *      slot pin, and verifies log_sha256.
 *
 * Run: bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts
 *      UNIT_OUTCOME_PROOF_DIR=<dir> bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts
 *
 * Each kind has its own test that FAILS while its fixture dir is absent —
 * the operator lands committed evidence right after this file (same
 * convention as check-log-facts-proof.test.ts).
 */

import { describe, expect, test } from 'bun:test';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { checkChildTier, type SkillDispatchRecord, type TranscriptEntry } from './lib/session-trace';
import { contextFromHandoff, parseLogFacts, type LogFacts } from '../../hooks/infrastructure/log-facts';
import type { ParsedHandoff } from '../../hooks/types';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { evaluateAttempt, type UnitOutcome } from '../../skills/_shared/scripts/unit-outcomes';
import { renderedReviewCaseDirs } from './lib/rendered-review-case';

const FIXTURE_ROOT = process.env.UNIT_OUTCOME_PROOF_DIR
  ?? path.resolve(__dirname, '../../hooks/tests/fixtures/unit-outcome');

const EXPECTED_KINDS: string[] = ['satellite-update', 'rendered-review'];
const EXPECTED_PINS: Record<string, { model: string; effort: string }> = {
  'satellite-update': { model: 'claude-sonnet-5-5', effort: 'high' },
  'rendered-review': { model: 'claude-opus-5-5', effort: 'medium' },
};
const EXPECTED_WORKERS: Record<string, string> = {
  'satellite-update': 'write-satellite-batch',
  'rendered-review': 'test-rendered-satellite-batch',
};

const DRIVER = path.resolve(__dirname, 'run-unit-outcome-proof.ts');
// The real checkout: recordings pin revisions inside this repo, not a
// materialized temp root, so git lookups need the working tree root.
const REPO = path.resolve(__dirname, '../../..');
const STUB_CASE_DIR = path.join(FIXTURE_ROOT, 'rendered-review', 'stub', 'case');
const STUB_RECORDING_DIR = path.join(FIXTURE_ROOT, 'rendered-review', 'stub', 'recording');

// One replay target per kind, except rendered-review which carries one
// recording per committed case under <kind>/<name>/recording/ beside the
// case input under <kind>/<name>/case/.
interface ReplayTarget {
  kind: string;
  label: string;
  dir: string;
  caseDir: string | null;
}

const replayTargets = (): ReplayTarget[] =>
  EXPECTED_KINDS.flatMap((kind): ReplayTarget[] => {
    const kindDir = path.join(FIXTURE_ROOT, kind);
    if (fs.existsSync(path.join(kindDir, 'evidence.json'))) {
      return [{ kind, label: kind, dir: kindDir, caseDir: null }];
    }
    // rendered-review: one recording per committed case, enumerated through
    // the same helper the spine uses; an absent kind dir still yields a
    // target so the evidence tests fail while no case is committed.
    const cases = renderedReviewCaseDirs(kindDir);
    if (cases.length === 0) return [{ kind, label: kind, dir: kindDir, caseDir: null }];
    return cases.map((kase) => ({
      kind,
      label: kind + '/' + kase.name,
      dir: kase.recordingDir,
      caseDir: kase.caseDir,
    }));
  });

interface SeededFile { path: string; sha256: string; bytes: number }

interface RecordedEvidence {
  kind: string;
  worker: string;
  slot: string;
  argv: string[];
  cwd: string;
  claude_version: string;
  session_id: string;
  dispatch: SkillDispatchRecord | null;
  log_path: string;
  log_sha256: string;
  facts: LogFacts | null;
  facts_error: string | null;
  dispositions: UnitOutcome[] | null;
  eval_error: string | null;
  model: string;
  effort: string;
  date: string;
  capture_command: string;
  source_revision: string | null;
  // Blob id of the rubric bytes this recording stands under
  // (rubric-content-pin): the pin compares it with the worktree's current
  // rubric, resolving no commit.
  rubric_blob?: string;
  // Recordings re-derived in place after a contract change (the recorded
  // files were regenerated without a new model run) carry this marker: the
  // revision of the re-derived artifact. source_revision stays the
  // capture-time consumer revision and is provenance, not binding.
  re_derived?: { at?: string; revision?: string; reason?: string };
}

const sha256Hex = (bytes: Buffer): string =>
  crypto.createHash('sha256').update(bytes).digest('hex');

const asRecord = (value: unknown, what: string): Record<string, unknown> => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(what + ': expected object');
  }
  return value as Record<string, unknown>;
};

const loadJson = (filePath: string): unknown =>
  JSON.parse(fs.readFileSync(filePath, 'utf8'));

const loadEvidence = (dir: string): RecordedEvidence =>
  loadJson(path.join(dir, 'evidence.json')) as RecordedEvidence;

const loadSeededFiles = (dir: string): SeededFile[] => {
  const raw = asRecord(loadJson(path.join(dir, 'seeded-files.json')), 'seeded-files.json');
  if (!Array.isArray(raw.files)) throw new Error('seeded-files.json files must be a list');
  return raw.files as SeededFile[];
};

const loadTranscriptEntries = (dir: string): { file: string; entries: TranscriptEntry[] } => {
  const agentFiles = fs.readdirSync(dir).filter((name) => /^agent-.*\.jsonl$/.test(name));
  if (agentFiles.length === 0) throw new Error('no agent-*.jsonl transcript copy in ' + dir);
  const file = path.join(dir, agentFiles[0]);
  const entries = fs.readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
  return { file, entries };
};

const stripRecordedAt = (outcome: UnitOutcome): UnitOutcome => {
  const copy = { ...outcome } as Record<string, unknown>;
  delete copy.recorded_at;
  return copy as unknown as UnitOutcome;
};

// Materialize the snapshot into a fresh temp root, verifying every entry's
// sha256 + byte length before a byte lands.
const materialize = (dir: string): string => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'unit-outcome-replay-'));
  const filesDir = path.join(dir, 'files');
  for (const file of loadSeededFiles(dir)) {
    const src = path.join(filesDir, file.path);
    if (!fs.existsSync(src)) {
      throw new Error('seeded file missing from fixture mirror: files/' + file.path);
    }
    const bytes = fs.readFileSync(src);
    if (sha256Hex(bytes) !== file.sha256) {
      throw new Error('seeded file sha mismatch for ' + file.path);
    }
    if (bytes.length !== file.bytes) {
      throw new Error('seeded file byte-length mismatch for ' + file.path);
    }
    const dest = path.join(root, file.path);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
  return root;
};

const targetByLabel = (label: string): ReplayTarget => {
  const target = replayTargets().find((t) => t.label === label);
  if (target === undefined) throw new Error('no replay target ' + label);
  return target;
};

describe.each(replayTargets().map((t) => [t.label]))('unit-outcome proof replay: %s', (label) => {
  const { kind, dir, caseDir } = targetByLabel(label as string);

  test('fixture dir carries recorded evidence', () => {
    expect(fs.existsSync(path.join(dir, 'evidence.json'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'handoff.json'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'log.md'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'seeded-files.json'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'files'))).toBe(true);
  });

  test('evidence.json records schema + expected worker and pin', () => {
    const evidence = loadEvidence(dir);
    expect(evidence.kind).toBe(kind);
    expect(evidence.worker).toBe(EXPECTED_WORKERS[kind]);
    expect(evidence.model).toBe(EXPECTED_PINS[kind].model);
    expect(evidence.effort).toBe(EXPECTED_PINS[kind].effort);
    expect(evidence.argv).not.toContain('--dangerously-skip-permissions');
    expect(evidence.argv).toContain('--allowedTools');
    expect(evidence.argv).toContain('Skill');
    expect(typeof evidence.session_id).toBe('string');
    expect(evidence.session_id).not.toBe('');
    expect(evidence.dispatch).not.toBeNull();
    expect((evidence.dispatch as SkillDispatchRecord).session_id).toBe(evidence.session_id);
    expect(typeof evidence.log_path).toBe('string');
    expect(typeof evidence.log_sha256).toBe('string');
    expect(typeof evidence.source_revision).toBe('string');
    expect(evidence.dispositions).not.toBeNull();
    for (const outcome of evidence.dispositions ?? []) {
      expect(outcome.disposition).toBe('complete');
    }
  });

  test('child tier and identity replay against the transcript copy', () => {
    const evidence = loadEvidence(dir);
    const dispatch = evidence.dispatch as SkillDispatchRecord;
    const { entries } = loadTranscriptEntries(dir);
    const version = entries.find((e) => typeof e.version === 'string')?.version;
    expect(version).toBe(evidence.claude_version);
    const tier = checkChildTier(
      dispatch,
      { path: dispatch.child_transcript_path, entries },
      EXPECTED_PINS[kind],
    );
    expect(tier.failure).toBeNull();
    expect(tier.pass).toBe(true);
  });

  test('recorded log bytes hash to log_sha256', () => {
    const evidence = loadEvidence(dir);
    const digest = sha256Hex(fs.readFileSync(path.join(dir, 'log.md')));
    expect(digest).toBe(evidence.log_sha256);
  });

  test('snapshot materializes and facts + dispositions replay identically', async () => {
    const evidence = loadEvidence(dir);
    const root = materialize(dir);
    // The driver pinned the consumer root the same way; restore afterwards so
    // later replays and unrelated tests are unaffected.
    const prevProjectDir = process.env.CLAUDE_PROJECT_DIR;
    const prevSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
    process.env.CLAUDE_PROJECT_DIR = root;
    delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    resetRepoRootCache();
    try {
      const handoffPath = path.join(dir, 'handoff.json');
      const handoff = loadJson(handoffPath) as ParsedHandoff;
      expect(handoff.skill).toBe(evidence.worker);
      const log = fs.readFileSync(path.join(dir, 'log.md'), 'utf8');

      const facts = parseLogFacts(log, contextFromHandoff(handoff, evidence.worker));
      expect(facts).toEqual(evidence.facts as LogFacts);
      for (const unit of facts.units) {
        expect(unit.result).toBe('done');
      }

      const outcomes = evaluateAttempt(handoffPath, evidence.log_path).map(stripRecordedAt);
      const recorded = (evidence.dispositions ?? []).map(stripRecordedAt);
      expect(outcomes).toEqual(recorded);

      // Case kinds check the recorded review against the case's expected
      // result on the same materialized snapshot (lazy import keeps the
      // other kinds' tests untouched while the case lib is absent).
      if (caseDir !== null) {
        const reviewed = await Promise.all([
          import('./lib/rendered-review-case'),
          import('../../skills/_shared/libraries/satellite-review-records'),
        ]);
        const [caseLib, records] = reviewed;
        const kase = caseLib.loadRenderedReviewCase(caseDir);
        const reviewPath = path.join(
          root,
          'seo/satellite-network',
          kase.network_id,
          kase.reviewed,
          '08-review/site-review.json',
        );
        const review = records.parseSiteReviewValue(
          JSON.parse(fs.readFileSync(reviewPath, 'utf8')),
        );
        caseLib.assertCaseResult(kase, review);
      }
    } finally {
      if (prevProjectDir === undefined) {
        delete process.env.CLAUDE_PROJECT_DIR;
      } else {
        process.env.CLAUDE_PROJECT_DIR = prevProjectDir;
      }
      if (prevSpecRoot === undefined) {
        delete process.env.TAMDOMA_TEST_SPEC_ROOT;
      } else {
        process.env.TAMDOMA_TEST_SPEC_ROOT = prevSpecRoot;
      }
      resetRepoRootCache();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------
// rendered-review case machinery (review-case-recorder leaf): the case
// directory is the only seed source, stored hash fields are never trusted,
// and the case's expected result is checked beside unit completion.
// ---------------------------------------------------------------------------

const copyTree = (src: string, dest: string): void => {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else fs.copyFileSync(from, to);
  }
};

const walkRel = (dir: string, prefix: string, out: string[]): string[] => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const abs = path.join(dir, entry.name);
    const rel = prefix === '' ? entry.name : prefix + '/' + entry.name;
    if (entry.isDirectory()) walkRel(abs, rel, out);
    else out.push(rel);
  }
  return out;
};

// Clone the stub peer site as u7-peer-NN under a copied case dir and extend
// network-config.json sites[] so the case reaches `total` peers.
const clonePeerSites = (caseDir: string, total: number): void => {
  const configPath = path.join(caseDir, 'network-config.json');
  const config = loadJson(configPath) as { sites: Record<string, unknown>[] };
  for (let i = 2; i <= total; i++) {
    const peerId = 'u7-peer-' + String(i).padStart(2, '0');
    copyTree(path.join(caseDir, 'sites/u7-peer'), path.join(caseDir, 'sites', peerId));
    const source = config.sites[config.sites.length - 1] as Record<string, unknown>;
    const entry: Record<string, unknown> = { ...source, site_id: peerId };
    entry.domain = { ...(source.domain as Record<string, unknown>), preferred_name: peerId + '.example' };
    config.sites.push(entry);
  }
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
};

const caseUnder = (parent: string, mutate?: (dir: string) => void): string => {
  const dir = path.join(parent, 'case');
  copyTree(STUB_CASE_DIR, dir);
  if (mutate !== undefined) mutate(dir);
  return dir;
};

const dryRun = (args: string[]): { exitCode: number; stdout: string; stderr: string } => {
  const result = Bun.spawnSync(['bun', DRIVER, ...args], { stdout: 'pipe', stderr: 'pipe' });
  return {
    exitCode: result.exitCode,
    stdout: String(result.stdout ?? ''),
    stderr: String(result.stderr ?? ''),
  };
};

// Worker-written post-run paths in the recording mirror: everything else
// under files/ is a seeded input whose bytes the case seeding must reproduce.
const POST_RUN = new Set([
  'seo/satellite-network/u7-review-net/08-review/unit-outcomes.json',
  'seo/satellite-network/u7-review-net/08-review/unit-outcomes.json.lock',
  'seo/satellite-network/u7-review-net/u7-judge/08-review/site-review.json',
]);

const seededInputs = (): string[] =>
  walkRel(path.join(STUB_RECORDING_DIR, 'files'), '', []).filter(
    (rel) => !POST_RUN.has(rel) && !rel.startsWith('.spec/testing/logs/'),
  );

// The rendered-review pin binds each recording to the rubric it stands under
// by content id, not by commit: evidence.json carries rubric_blob, the git
// blob id of the rubric bytes (gitBlobId from lib/rendered-review-case —
// sha1 of "blob <len>\0" + bytes, the same id `git hash-object` computes).
// The pin compares it with the worktree's current rubric id and resolves no
// commit, so it holds in fresh and shallow clones (rubric-content-pin).
// After an intentional rubric edit the author re-derives the recording and
// updates rubric_blob; source_revision and re_derived stay provenance.
const RUBRIC_PIN_GUIDANCE =
  're-derive the recording under the current rubric and update rubric_blob in its evidence.json';

// One failure line per recording whose rubric_blob is absent or differs from
// the current rubric's blob id — collected, so a rubric edit names every
// stale recording in one run instead of stopping at the first.
const rubricPinFailures = (kindRoot: string, expectedBlob: string): string[] => {
  const failures: string[] = [];
  for (const dir of renderedReviewCaseDirs(kindRoot)) {
    const meta = loadJson(path.join(dir.recordingDir, 'evidence.json')) as { rubric_blob?: unknown };
    if (meta.rubric_blob === undefined) {
      failures.push(dir.name + ': rubric_blob missing');
    } else if (meta.rubric_blob !== expectedBlob) {
      failures.push(dir.name + ': rubric_blob ' + String(meta.rubric_blob) + ' != current rubric ' + expectedBlob);
    }
  }
  return failures;
};

const pinFailureText = (failures: string[]): string =>
  failures.join('\n') + '\n' + RUBRIC_PIN_GUIDANCE;

describe('rendered-review case machinery', () => {
  // review-profile-teeth: the committed case set is two 15-site proofs plus
  // the stub seed. Directory names are the contract — the spine test and the
  // readiness grant both address cases by name.
  test('rendered-review case set', () => {
    const kindRoot = path.join(FIXTURE_ROOT, 'rendered-review');
    const names = fs.existsSync(kindRoot)
      ? fs.readdirSync(kindRoot, { withFileTypes: true })
          .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(kindRoot, entry.name, 'case')))
          .map((entry) => entry.name)
          .sort()
      : [];
    expect(names).toEqual(['distinct-15', 'nav-wrap', 'photo-carry', 'stub']);
  });

  // label-lines criterion 7: the nav-wrap case's reviewed site wraps its
  // inline bar labels between words at 1024 (the case capture lists them in
  // label_lines), and its recorded real reviewer session fails the home
  // header P1 entry at 1024 with a design finding naming each wrapped label.
  test('nav-wrap recording fails the 1024 home header with a design finding naming the wrapped labels', async () => {
    const caseLib = await import('./lib/rendered-review-case');
    const records = await import('../../skills/_shared/libraries/satellite-review-records');
    const dir = renderedReviewCaseDirs(path.join(FIXTURE_ROOT, 'rendered-review')).find((entry) => entry.name === 'nav-wrap');
    expect(dir, 'nav-wrap case committed').toBeDefined();
    const { caseDir, recordingDir } = dir as { caseDir: string; recordingDir: string };
    const kase = caseLib.loadRenderedReviewCase(caseDir);
    const capture = loadJson(path.join(caseDir, 'sites', kase.reviewed, '08-review/capture/home-1024-header.json')) as {
      header_fit: { label_lines: { text: string; lines: number }[] };
    };
    const wrapped = capture.header_fit.label_lines;
    expect(wrapped.length).toBeGreaterThan(0);
    const review = records.parseSiteReviewValue(loadJson(path.join(
      recordingDir, 'files/seo/satellite-network', kase.network_id, kase.reviewed, '08-review/site-review.json',
    )));
    const entry = review.p1.find((p) => p.url_path === '/' && p.width === 1024 && p.state === 'header');
    expect(entry?.result).toBe('fail');
    const flat = (text: string): string => text.toLowerCase().replace(/\s+/g, ' ');
    const design = review.findings.filter((finding) => finding.kind === 'design').map((finding) => flat(finding.failure));
    for (const label of wrapped) {
      expect(design.some((failure) => failure.includes(flat(label.text))), 'a design finding names ' + label.text).toBe(true);
    }
  });

  // Each committed recording carries rubric_blob (the blob id of the rubric
  // bytes it was re-derived under); the pin fails naming every recording
  // whose id no longer matches the worktree's current rubric.
  test('recording rubric_blob pins the current rubric', async () => {
    const { gitBlobId, RENDERED_REVIEW_RUBRIC_REL } = await import('./lib/rendered-review-case');
    const expected = gitBlobId(fs.readFileSync(path.join(REPO, RENDERED_REVIEW_RUBRIC_REL)));
    const failures = rubricPinFailures(path.join(FIXTURE_ROOT, 'rendered-review'), expected);
    expect(failures, pinFailureText(failures)).toEqual([]);
  });

  // The pin names every stale recording and tells the author to re-derive:
  // a missing or wrong rubric_blob fails, and a one-byte rubric change fails
  // every recording whose blob no longer matches.
  test('the rubric pin names each recording whose rubric_blob is wrong or missing', () => {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'unit-outcome-pin-'));
    try {
      const kindRoot = path.join(parent, 'rendered-review');
      const blobOf = (bytes: Buffer): string => {
        const shown = Bun.spawnSync(['git', 'hash-object', '--stdin'], { stdin: bytes, stdout: 'pipe' });
        if (shown.exitCode !== 0) throw new Error('git hash-object failed');
        return String(shown.stdout).trim();
      };
      const rubric = Buffer.from('the rendered-review rubric bytes\n');
      const flipped = Buffer.from('uhe rendered-review rubric bytes\n');
      const other = blobOf(Buffer.from('stale bytes\n'));
      const writeEvidence = (name: string, blob: string | undefined): void => {
        const dir = path.join(kindRoot, name, 'recording');
        fs.mkdirSync(dir, { recursive: true });
        const evidence: Record<string, unknown> = { kind: 'rendered-review' };
        if (blob !== undefined) evidence.rubric_blob = blob;
        fs.writeFileSync(path.join(dir, 'evidence.json'), JSON.stringify(evidence) + '\n');
      };
      writeEvidence('missing-blob', undefined);
      writeEvidence('right-blob', blobOf(rubric));
      writeEvidence('wrong-blob', other);

      const wrongOrMissing = rubricPinFailures(kindRoot, blobOf(rubric));
      expect(wrongOrMissing).toEqual([
        'missing-blob: rubric_blob missing',
        'wrong-blob: rubric_blob ' + other + ' != current rubric ' + blobOf(rubric),
      ]);

      // One byte changed in the rubric fails all three recordings by name.
      const allStale = rubricPinFailures(kindRoot, blobOf(flipped));
      expect(allStale.map((line) => line.split(':')[0])).toEqual(['missing-blob', 'right-blob', 'wrong-blob']);

      const text = pinFailureText(wrongOrMissing);
      expect(text).toContain('missing-blob');
      expect(text).toContain('wrong-blob');
      expect(text).toContain('re-derive');
      expect(text).toContain('rubric_blob');
    } finally {
      fs.rmSync(parent, { recursive: true, force: true });
    }
  });

  // The id function behind the driver and the pin is git's own blob id:
  // sha1 of "blob <len>\0" + bytes equals `git hash-object --stdin`.
  test('gitBlobId equals git hash-object for the same bytes', async () => {
    const { gitBlobId } = await import('./lib/rendered-review-case');
    for (const bytes of [Buffer.alloc(0), Buffer.from('x'), Buffer.from('rubric\n'.repeat(64)), crypto.randomBytes(1024)]) {
      const shown = Bun.spawnSync(['git', 'hash-object', '--stdin'], { stdin: bytes, stdout: 'pipe' });
      expect(shown.exitCode).toBe(0);
      expect(gitBlobId(bytes)).toBe(String(shown.stdout).trim());
    }
  });

  // rubric-content-pin criterion 4: the driver records the rubric the
  // session is about to see — the consumer's rubric bytes read immediately
  // before the launcher runs — and writes it even when the launch fails.
  // The injected launcher rewrites the consumer rubric before throwing, so a
  // late or repo-rooted read would record a different id; the
  // satellite-update call proves the field is written only for
  // rendered-review.
  test('runKind writes rubric_blob from the consumer rubric before the session launches', async () => {
    const driver = await import('./run-unit-outcome-proof');
    const { gitBlobId, RENDERED_REVIEW_RUBRIC_REL } = await import('./lib/rendered-review-case');
    const consumer = fs.mkdtempSync(path.join(os.tmpdir(), 'unit-outcome-runkind-'));
    const prevProjectDir = process.env.CLAUDE_PROJECT_DIR;
    const prevSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
    process.env.CLAUDE_PROJECT_DIR = consumer;
    delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    resetRepoRootCache();
    try {
      const rubricAbs = path.join(consumer, RENDERED_REVIEW_RUBRIC_REL);
      fs.mkdirSync(path.dirname(rubricAbs), { recursive: true });
      const beforeBytes = Buffer.from('consumer rubric before launch\n');
      const afterBytes = Buffer.from('consumer rubric rewritten mid-launch\n');
      fs.writeFileSync(rubricAbs, beforeBytes);

      const spec = driver.KINDS.find((k) => k.kind === 'rendered-review');
      if (spec === undefined) throw new Error('no rendered-review spec');
      const otherSpec = driver.KINDS.find((k) => k.kind === 'satellite-update');
      if (otherSpec === undefined) throw new Error('no satellite-update spec');
      const seed: import('./run-unit-outcome-proof').KindSeed = {
        snapshotRoots: [],
        manifestRel: '.temp/unit-outcome-proof/manifest.yaml',
        assignmentsRel: '.temp/unit-outcome-proof/_batch-assignments.yaml',
        outdirRel: '/.temp/unit-outcome-proof',
        unit: { unit_id: 'pin-u', unit_type: 'site', path: '/.temp/site-review.json' },
      };
      const launcher = async (): Promise<never> => {
        fs.writeFileSync(rubricAbs, afterBytes);
        throw new Error('pin launcher stop');
      };
      const result = await driver.runKind(consumer, 'test-revision', spec, seed, '2026-11-14', launcher);
      const evidence = JSON.parse(
        fs.readFileSync(path.join(consumer, '.temp/unit-outcome-proof/evidence/rendered-review/evidence.json'), 'utf8'),
      ) as { rubric_blob?: string };
      expect(evidence.rubric_blob).toBe(gitBlobId(beforeBytes));
      expect(evidence.rubric_blob).not.toBe(gitBlobId(afterBytes));
      expect(result.failures.join('\n')).toContain('launchSkillSession threw: pin launcher stop');

      const other = await driver.runKind(consumer, 'test-revision', otherSpec, seed, '2026-11-14', launcher);
      const evidence2 = JSON.parse(
        fs.readFileSync(path.join(consumer, '.temp/unit-outcome-proof/evidence/satellite-update/evidence.json'), 'utf8'),
      ) as Record<string, unknown>;
      expect('rubric_blob' in evidence2).toBe(false);
      expect(other.failures.join('\n')).toContain('launchSkillSession threw: pin launcher stop');
    } finally {
      if (prevProjectDir === undefined) {
        delete process.env.CLAUDE_PROJECT_DIR;
      } else {
        process.env.CLAUDE_PROJECT_DIR = prevProjectDir;
      }
      if (prevSpecRoot === undefined) {
        delete process.env.TAMDOMA_TEST_SPEC_ROOT;
      } else {
        process.env.TAMDOMA_TEST_SPEC_ROOT = prevSpecRoot;
      }
      resetRepoRootCache();
      fs.rmSync(consumer, { recursive: true, force: true });
    }
  });

  // phone-chrome-fit criterion 8: the committed stub case is updated to the
  // new capture contract before its re-record — phone header captures at
  // 360 and 390 plus the extended menu_open fields, on judge and peer alike.
  test('the committed stub case carries the phone-chrome capture contract', () => {
    for (const siteId of ['u7-judge', 'u7-peer']) {
      const captureDir = path.join(STUB_CASE_DIR, 'sites', siteId, '08-review/capture');
      const manifest = loadJson(path.join(captureDir, 'manifest.json')) as {
        pages: Array<{ url_path: string; captures: Array<{ state: string; width: number; measured_json: string }> }>;
      };
      const home = manifest.pages.find((page) => page.url_path === '/');
      expect(home, siteId + ': home page in manifest').toBeDefined();
      const tuples = (home as { captures: Array<{ state: string; width: number }> }).captures.map(
        (capture) => capture.state + '@' + String(capture.width),
      );
      for (const tuple of ['header@360', 'header@390', 'header@1024', 'header@1440', 'menu-open@390']) {
        expect(tuples, siteId + ': capture set').toContain(tuple);
      }
      const menuJson = loadJson(path.join(captureDir, 'home-390-menu-open.json')) as {
        menu_open: Record<string, unknown>;
      };
      expect(menuJson.menu_open.closes).toEqual({ tap: { closed: true, focus_on_toggle: true } });
      expect(menuJson.menu_open.js_off).toEqual({ opens: true, closes: true });
      for (const name of ['home-360-header.json', 'home-390-header.json']) {
        const headerJson = loadJson(path.join(captureDir, name)) as { header_fit: Record<string, unknown> };
        for (const field of ['brand_clipped', 'brand_text', 'broken_labels', 'clip_ancestors', 'overflow_x_px', 'toggle_visible']) {
          expect(field in headerJson.header_fit, siteId + '/' + name + ' missing ' + field).toBe(true);
        }
      }
    }
  });

  // The stage-1 replay readers enumerate cases through the shared
  // renderedReviewCaseDirs, so a copied fixture tree proves a second case is
  // checked and its contradictory expectation refused — without respawning
  // the spine test (the no-test-respawn guard forbids it).
  test('a second case whose expected result contradicts its recording is refused', async () => {
    const caseLib = await import('./lib/rendered-review-case');
    const records = await import('../../skills/_shared/libraries/satellite-review-records');
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'unit-outcome-spine-cases-'));
    try {
      const kindRoot = path.join(parent, 'rendered-review');
      copyTree(path.join(FIXTURE_ROOT, 'rendered-review'), kindRoot);
      copyTree(path.join(kindRoot, 'stub'), path.join(kindRoot, 'zz-second'));
      fs.writeFileSync(path.join(kindRoot, 'zz-second/case/case.yaml'), [
        'name: zz-second',
        'network_id: u7-review-net',
        'reviewed: u7-judge',
        'expected:',
        '  result: fail',
        '',
      ].join('\n'));
      const dirs = caseLib.renderedReviewCaseDirs(kindRoot);
      expect(dirs.map((entry) => entry.name)).toEqual(['distinct-15', 'nav-wrap', 'photo-carry', 'stub', 'zz-second']);
      const second = dirs.find((entry) => entry.name === 'zz-second');
      expect(second).toBeDefined();
      const kase = caseLib.loadRenderedReviewCase((second as { caseDir: string }).caseDir);
      const review = records.parseSiteReviewValue(JSON.parse(fs.readFileSync(
        path.join(
          (second as { recordingDir: string }).recordingDir,
          'files/seo/satellite-network/u7-review-net/u7-judge/08-review/site-review.json',
        ),
        'utf8',
      )));
      let message = '';
      try {
        caseLib.assertCaseResult(kase, review);
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message).toContain('expected result=fail');
      expect(message).toContain('recorded result=pass');
    } finally {
      fs.rmSync(parent, { recursive: true, force: true });
    }
  });

  // photo-wrong-use implement: a rendered-review worker log listing the
  // subroutine it actually used in local_plans (the log-facts contract's
  // optional fact) failed replay validation — checkContext resolves the ids
  // against .claude/skills inside the materialized mirror, but
  // renderedCaseSeed.snapshotRoots mirrored no .claude path, so the batch
  // worker's SKILL.md (parent discovery) and the parent's subroutine files
  // were absent and every non-empty local_plans threw unresolved. Fail-first:
  // pre-fix the roots name no .claude path. Realistic source: the 2026-12-03
  // photo-carry re-record logged local_plans: [phases/rendered-satellite-review]
  // and its replay failed log-facts-unresolved though the live validation in
  // the consumer passed.
  test('rendered-review snapshot roots mirror the local_plans resolution surface', async () => {
    const driver = await import('./run-unit-outcome-proof');
    const spec = driver.KINDS.find((k) => k.kind === 'rendered-review');
    if (spec === undefined) throw new Error('no rendered-review spec');
    const seed = spec.seed(null);
    const roots = seed.snapshotRoots;
    // checkContext reads the batch worker's SKILL.md for parent discovery and
    // resolves every listed id under the worker's and the parent's
    // subroutines/ trees; all three surfaces must be mirrored for a log
    // listing local_plans to validate in replay.
    expect(roots, 'batch worker SKILL.md mirrored for parent discovery').toContain(
      '.claude/skills/test-rendered-satellite-batch/SKILL.md',
    );
    expect(roots, 'batch worker subroutines mirrored').toContain(
      '.claude/skills/test-rendered-satellite-batch/subroutines',
    );
    expect(roots, 'parent skill subroutines mirrored').toContain(
      '.claude/skills/test-audit-design-impeccable/subroutines',
    );
  });

  test('missing case directories and review manifest are refused with named errors before launch', () => {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'unit-outcome-missing-input-'));
    try {
      for (const missing of ['sites', 'sites/u7-judge', 'review-manifest.yaml']) {
        const caseDir = caseUnder(path.join(parent, missing.replaceAll('/', '-')), (dir) => {
          fs.rmSync(path.join(dir, missing), { recursive: true });
        });
        const result = dryRun(['--kind', 'rendered-review', '--case', caseDir, '--dry-run']);
        expect(result.exitCode).toBe(1);
        expect(result.stderr).toContain('refused: ' + missing);
      }
    } finally {
      fs.rmSync(parent, { recursive: true, force: true });
    }
  });

  test('dry-run prints handoff and argv for the committed stub case', () => {
    const result = dryRun(['--kind', 'rendered-review', '--case', STUB_CASE_DIR, '--dry-run']);
    expect(result.exitCode).toBe(0);
    const out = result.stdout;
    expect(out).toContain('=== rendered-review ===');
    expect(out).toContain('"id": "unit-outcome-rendered-review-r1-b1"');
    expect(out).toContain('seo/satellite-network/u7-review-net/u7-judge/08-review/capture/manifest.json');
    expect(out).toContain('argv:');
  });

  test('dry-run prints handoff and argv for a fourteen-peer case built from the stub peer', () => {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'unit-outcome-case14-'));
    try {
      const caseDir = caseUnder(parent, (dir) => clonePeerSites(dir, 14));
      const result = dryRun(['--kind', 'rendered-review', '--case', caseDir, '--dry-run']);
      expect(result.exitCode).toBe(0);
      const out = result.stdout;
      expect(out).toContain('=== rendered-review ===');
      expect(out).toContain('argv:');
    } finally {
      fs.rmSync(parent, { recursive: true, force: true });
    }
  });

  test('stub case seeds byte-identical pre-launch inputs', async () => {
    const caseLib = await import('./lib/rendered-review-case');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'unit-outcome-seed-'));
    try {
      caseLib.seedRenderedReviewCase(root, caseLib.loadRenderedReviewCase(STUB_CASE_DIR));
      const mirror = path.join(STUB_RECORDING_DIR, 'files');
      const expected = seededInputs();
      const seeded = walkRel(root, '', []).filter(
        (rel) => rel !== 'seo/satellite-network/u7-review-net/u7-judge/08-review/site-review.json',
      );
      // Compare as sets: walk order follows directory enumeration, which
      // differs between the seeded tree and the recorded mirror's snapshot
      // order (phone-chrome-fit: the new capture files shifted it).
      expect([...seeded].sort()).toEqual([...expected].sort());
      for (const rel of expected) {
        expect(fs.readFileSync(path.join(root, rel))).toEqual(fs.readFileSync(path.join(mirror, rel)));
      }
      // The seeded prior review is the case's prior-review.json, not the
      // worker's overwritten site-review.json.
      const seededReview = path.join(root, 'seo/satellite-network/u7-review-net/u7-judge/08-review/site-review.json');
      expect(fs.readFileSync(seededReview)).toEqual(
        fs.readFileSync(path.join(STUB_CASE_DIR, 'sites/u7-judge/08-review/prior-review.json')),
      );
      expect(fs.readFileSync(seededReview)).not.toEqual(
        fs.readFileSync(path.join(mirror, 'seo/satellite-network/u7-review-net/u7-judge/08-review/site-review.json')),
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test('expected fail makes the replay refuse naming expected and recorded', async () => {
    const caseLib = await import('./lib/rendered-review-case');
    const records = await import('../../skills/_shared/libraries/satellite-review-records');
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'unit-outcome-expect-'));
    try {
      const caseDir = caseUnder(parent, (dir) => {
        fs.writeFileSync(path.join(dir, 'case.yaml'), [
          'name: stub-fail',
          'network_id: u7-review-net',
          'reviewed: u7-judge',
          'expected:',
          '  result: fail',
          '',
        ].join('\n'));
      });
      const recorded = records.parseSiteReviewValue(JSON.parse(fs.readFileSync(
        path.join(STUB_RECORDING_DIR, 'files/seo/satellite-network/u7-review-net/u7-judge/08-review/site-review.json'),
        'utf8',
      )));
      const kase = caseLib.loadRenderedReviewCase(caseDir);
      try {
        caseLib.assertCaseResult(kase, recorded);
        throw new Error('assertCaseResult accepted a recorded pass against expected fail');
      } catch (error) {
        const message = (error as Error).message;
        expect(message).toContain('expected result=fail');
        expect(message).toContain('recorded result=pass');
      }
    } finally {
      fs.rmSync(parent, { recursive: true, force: true });
    }
  });

  test('changed capture PNG rebinds the seeded manifest hash and prior review together', async () => {
    const caseLib = await import('./lib/rendered-review-case');
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'unit-outcome-rebind-'));
    const rel = (site: string, file: string): string =>
      'seo/satellite-network/u7-review-net/' + site + '/' + file;
    const manifestSha = (root: string, site: string): string =>
      sha256Hex(fs.readFileSync(path.join(root, rel(site, '08-review/capture/manifest.json'))));
    const reviewOf = (root: string): { capture_manifest_hash: string } =>
      JSON.parse(fs.readFileSync(path.join(root, rel('u7-judge', '08-review/site-review.json')), 'utf8'));
    const seedTo = (suffix: string, mutate?: (dir: string) => void): string => {
      const caseDir = caseUnder(path.join(parent, suffix), mutate);
      const root = path.join(parent, suffix + '-root');
      caseLib.seedRenderedReviewCase(root, caseLib.loadRenderedReviewCase(caseDir));
      return root;
    };
    const flipPng = (site: string, name: string) => (dir: string): void => {
      const png = path.join(dir, 'sites', site, '08-review/capture', name);
      const bytes = fs.readFileSync(png);
      bytes[0] = bytes[0] ^ 0xff;
      fs.writeFileSync(png, bytes);
    };
    try {
      const base = seedTo('base');
      const flipReviewed = seedTo('flip-reviewed', flipPng('u7-judge', 'home-360.png'));
      // Changed PNG changes the recomputed manifest hash, and the seeded
      // prior review binds to the new hash, not the stored one.
      expect(manifestSha(flipReviewed, 'u7-judge')).not.toBe(manifestSha(base, 'u7-judge'));
      const reviewAfter = reviewOf(flipReviewed);
      expect(reviewAfter.capture_manifest_hash).toBe(manifestSha(flipReviewed, 'u7-judge'));
      expect(reviewAfter.capture_manifest_hash).not.toBe(reviewOf(base).capture_manifest_hash);
      // Same for a peer PNG: the peer's seeded manifest hash moves.
      const flipPeer = seedTo('flip-peer', flipPng('u7-peer', 'home-360.png'));
      expect(manifestSha(flipPeer, 'u7-peer')).not.toBe(manifestSha(base, 'u7-peer'));
    } finally {
      fs.rmSync(parent, { recursive: true, force: true });
    }
  });

  test('a fifteen-peer case is refused before any launch with a named error', () => {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'unit-outcome-15peer-'));
    try {
      const caseDir = caseUnder(parent, (dir) => clonePeerSites(dir, 15));
      const result = dryRun(['--kind', 'rendered-review', '--case', caseDir, '--dry-run']);
      expect(result.exitCode).not.toBe(0);
      const err = result.stderr;
      expect(err).toContain('refused');
      expect(err).toContain('15');
      expect(err).toContain('14');
    } finally {
      fs.rmSync(parent, { recursive: true, force: true });
    }
  });

  test('a case lacking the reviewed site captures is refused before any launch', () => {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'unit-outcome-nocapture-'));
    try {
      const caseDir = caseUnder(parent, (dir) => {
        fs.rmSync(path.join(dir, 'sites/u7-judge/08-review/capture'), { recursive: true, force: true });
      });
      const result = dryRun(['--kind', 'rendered-review', '--case', caseDir, '--dry-run']);
      expect(result.exitCode).not.toBe(0);
      expect(result.stderr).toContain('refused');
      expect(result.stderr).toContain('u7-judge');
    } finally {
      fs.rmSync(parent, { recursive: true, force: true });
    }
  });
});
