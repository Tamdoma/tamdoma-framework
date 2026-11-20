#!/usr/bin/env bun
/**
 * CHECK APPLY-CHANGE PROOF - re-verifies recorded apply-change proof evidence
 * without rerunning Claude Code (plan U5/D5-D6).
 *
 * Reads every <evidence-dir>/cases/<name>/evidence.json written by
 * run-apply-change-proof.ts, validates the evidence fields, re-checks the
 * recorded changed-files.json through assertDiffTouchesOnlyTarget (the diff
 * must touch exactly one path and stay inside the case's declared target),
 * and revalidates the recorded handoff.json through the real
 * validateHandoffSchema.
 *
 * With --record and every case passing, each case's handoff.json and
 * changed-files.json, worker.log.md, child-transcript.jsonl and a meta.json
 * ({model, child_models, argv, captured_at: finished_at, session_id,
 * leaf_revision}) are copied to
 * .claude/hooks/tests/fixtures/apply-change-routes/recordings/<case>/ under
 * the current checkout. --record refuses when any case fails.
 *
 * Usage:
 *   bun .claude/workflow/scripts/check-apply-change-proof.ts --evidence-dir <dir> [--record]
 *   bun .claude/workflow/scripts/check-apply-change-proof.ts --help
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { createHandoffValidationContext, validateHandoffSchema } from '../../hooks/validation/validate-handoff-schema';
import { resetRepoRootCache, TEST_SPEC_ROOT_ENV } from '../../skills/_shared/libraries/repo-paths';
import { defaultRoot } from './shared-utils';
import { assertDiffTouchesOnlyTarget, type ApplyChangeCase } from './lib/apply-change-diff';

const RECORDINGS_ROOT = path.join(
  defaultRoot(),
  '.claude',
  'hooks',
  'tests',
  'fixtures',
  'apply-change-routes',
  'recordings',
);

const CASE_NAMES = new Set<ApplyChangeCase>(['compositions', 'write-content', 'write-content-no-change']);
const EVIDENCE_FIELDS = [
  'case',
  'session_id',
  'argv',
  'cwd',
  'started_at',
  'finished_at',
  'wall_seconds',
  'model',
  'leaf_revision',
  'consumer_revision',
] as const;

interface CaseEvidence {
  case: string;
  session_id: string | null;
  argv: string[];
  cwd: string;
  started_at: string;
  finished_at: string;
  wall_seconds: number;
  model: string;
  leaf_revision: string;
  consumer_revision: string;
  child_models?: string[];
  child_transcript_path?: string;
  launch_error?: string;
}

interface CaseResult {
  name: string;
  dir: string;
  pass: boolean;
  failure: string | null;
  detail: string | null;
}

interface CaseOutcome {
  result: CaseResult;
  evidence: CaseEvidence | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Named field errors; the runner writes every listed field or the case fails.
function evidenceErrors(raw: Record<string, unknown>): string[] {
  const errors: string[] = [];
  for (const field of EVIDENCE_FIELDS) {
    if (!(field in raw)) errors.push('missing field ' + field);
  }
  if (errors.length > 0) return errors;

  if (typeof raw.case !== 'string' || !CASE_NAMES.has(raw.case as ApplyChangeCase)) {
    errors.push('case must be one of ' + [...CASE_NAMES].join(', '));
  }
  if (raw.session_id !== null && typeof raw.session_id !== 'string') errors.push('session_id must be a string or null');
  if (!Array.isArray(raw.argv) || raw.argv.some((a) => typeof a !== 'string')) errors.push('argv must be a string array');
  if (typeof raw.cwd !== 'string' || raw.cwd === '') errors.push('cwd must be a non-empty string');
  if (typeof raw.started_at !== 'string' || raw.started_at === '') errors.push('started_at must be a non-empty string');
  if (typeof raw.finished_at !== 'string' || raw.finished_at === '') errors.push('finished_at must be a non-empty string');
  if (typeof raw.wall_seconds !== 'number' || raw.wall_seconds < 0) errors.push('wall_seconds must be a non-negative number');
  if (typeof raw.model !== 'string' || raw.model === '') errors.push('model must be a non-empty string');
  if (typeof raw.leaf_revision !== 'string' || raw.leaf_revision === '') errors.push('leaf_revision must be a non-empty string');
  if (typeof raw.consumer_revision !== 'string' || raw.consumer_revision === '') {
    errors.push('consumer_revision must be a non-empty string');
  }
  if ('launch_error' in raw && typeof raw.launch_error !== 'string') errors.push('launch_error must be a string when present');
  if (!('launch_error' in raw) && typeof raw.session_id !== 'string') errors.push('session_id must be a string when no launch_error');
  return errors;
}

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// The recorded handoffs name consumer-relative paths under
// .temp/apply-change-proof/; validateHandoffSchema resolves path inputs
// against repoRoot(), so the fixture artifacts are staged inside a fresh
// scratch repo under os.tmpdir() (symlinked .claude, pinned via
// CLAUDE_PROJECT_DIR / TAMDOMA_TEST_SPEC_ROOT) instead of this checkout's
// .temp. Mirrors apply-change-routes.test.ts:279-330.
function mountStagedFixtures(checkout: string): { root: string; cleanup(): void } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'apply-change-proof-'));
  fs.symlinkSync(path.join(checkout, '.claude'), path.join(root, '.claude'), 'dir');
  const staging = path.join(root, '.temp', 'apply-change-proof');
  const fixtures = path.join(
    checkout,
    '.claude',
    'hooks',
    'tests',
    'fixtures',
    'apply-change-routes',
  );
  for (const dir of ['compositions', 'writing']) {
    fs.cpSync(path.join(fixtures, dir), path.join(staging, dir), { recursive: true });
  }
  // workspace-artifact-root path classes resolve the active workspace from
  // root state; seed the same fixture workspace the sibling test seeds.
  const statePath = path.join(root, '.spec', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, '---\nworkspace: apply-change-test\n---\n', 'utf8');
  const savedProjectDir = process.env.CLAUDE_PROJECT_DIR;
  const savedSpecRoot = process.env[TEST_SPEC_ROOT_ENV];
  process.env.CLAUDE_PROJECT_DIR = root;
  process.env[TEST_SPEC_ROOT_ENV] = path.join(root, '.spec');
  resetRepoRootCache();
  return {
    root,
    cleanup(): void {
      if (savedProjectDir === undefined) delete process.env.CLAUDE_PROJECT_DIR;
      else process.env.CLAUDE_PROJECT_DIR = savedProjectDir;
      if (savedSpecRoot === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
      else process.env[TEST_SPEC_ROOT_ENV] = savedSpecRoot;
      resetRepoRootCache();
      fs.rmSync(root, { recursive: true, force: true });
    },
  };
}

function checkCase(caseDir: string): CaseOutcome {
  const name = path.basename(caseDir);
  const done = (partial: Partial<CaseResult>, evidence: CaseEvidence | null = null): CaseOutcome => ({
    result: { name, dir: caseDir, pass: false, failure: null, detail: null, ...partial },
    evidence,
  });

  const evidencePath = path.join(caseDir, 'evidence.json');
  let raw: unknown;
  try {
    raw = readJson(evidencePath);
  } catch (error) {
    return done({ failure: 'evidence-unreadable', detail: evidencePath + ': ' + (error as Error).message });
  }
  if (!isRecord(raw)) return done({ failure: 'schema-invalid', detail: 'evidence.json is not an object' });
  const errors = evidenceErrors(raw);
  if (errors.length > 0) return done({ failure: 'schema-invalid', detail: errors.join('; ') });

  const evidence = raw as unknown as CaseEvidence;
  if (evidence.case !== name) {
    return done({ failure: 'case-mismatch', detail: 'evidence.case=' + evidence.case + ' under dir ' + name }, evidence);
  }
  if (evidence.launch_error !== undefined) {
    return done({ failure: 'launch-error', detail: evidence.launch_error.slice(0, 300) }, evidence);
  }

  // The proof's model claim means the child worker ran it: the archived
  // child transcript must exist and every assistant message must name the
  // pinned model (the worker model comes from skill frontmatter, not argv).
  const transcriptPath = path.join(caseDir, 'child-transcript.jsonl');
  if (!fs.existsSync(transcriptPath)) {
    return done({ failure: 'child-transcript-missing', detail: transcriptPath }, evidence);
  }
  if (evidence.child_models === undefined || evidence.child_models.length === 0) {
    return done({ failure: 'child-models-missing', detail: 'evidence.child_models is absent or empty' }, evidence);
  }
  const transcriptModels = new Set<string>();
  for (const line of fs.readFileSync(transcriptPath, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    const entry = JSON.parse(line) as { type?: string; message?: { model?: unknown } };
    if (entry.type === 'assistant' && typeof entry.message?.model === 'string') {
      transcriptModels.add(entry.message.model);
    }
  }
  for (const model of [...transcriptModels]) {
    if (model !== evidence.model) {
      return done({ failure: 'child-model-mismatch', detail: 'child transcript assistant model ' + model + ' != pinned ' + evidence.model }, evidence);
    }
  }

  const logPath: string = path.join(caseDir, name + '.log.md');
  if (!fs.existsSync(logPath)) {
    return done({ failure: 'worker-log-missing', detail: logPath }, evidence);
  }
  if (fs.readFileSync(logPath, 'utf8').trim() === '') {
    return done({ failure: 'worker-log-empty', detail: logPath }, evidence);
  }

  const caseName = evidence.case as ApplyChangeCase;
  let changed: unknown;
  try {
    changed = readJson(path.join(caseDir, 'changed-files.json'));
  } catch (error) {
    return done({ failure: 'changed-files-unreadable', detail: (error as Error).message }, evidence);
  }
  try {
    assertDiffTouchesOnlyTarget(caseName, changed as Record<string, { before: string; after: string }>);
  } catch (error) {
    return done({ failure: 'diff-outside-target', detail: (error as Error).message }, evidence);
  }

  let handoff: unknown;
  try {
    handoff = readJson(path.join(caseDir, 'handoff.json'));
  } catch (error) {
    return done({ failure: 'handoff-unreadable', detail: (error as Error).message }, evidence);
  }
  const skill = isRecord(handoff) && typeof handoff.skill === 'string' ? handoff.skill : undefined;
  const validation = validateHandoffSchema(handoff, skill, createHandoffValidationContext());
  if (!validation.valid) {
    return done({ failure: 'handoff-invalid', detail: validation.errors.join('; ') }, evidence);
  }

  return done({ pass: true }, evidence);
}

// ---------------------------------------------------------------------------
// --record
// ---------------------------------------------------------------------------

function writeRecordings(outcomes: CaseOutcome[]): void {
  for (const { result, evidence } of outcomes) {
    if (evidence === null) throw new Error('case ' + result.name + ': no validated evidence');
    const destDir = path.join(RECORDINGS_ROOT, result.name);
    fs.mkdirSync(destDir, { recursive: true });
    for (const file of ['handoff.json', 'changed-files.json']) {
      fs.copyFileSync(path.join(result.dir, file), path.join(destDir, file));
    }
    fs.copyFileSync(path.join(result.dir, result.name + '.log.md'), path.join(destDir, 'worker.log.md'));
    fs.copyFileSync(path.join(result.dir, 'child-transcript.jsonl'), path.join(destDir, 'child-transcript.jsonl'));
    const meta = {
      model: evidence.model,
      child_models: evidence.child_models,
      argv: evidence.argv,
      captured_at: evidence.finished_at,
      session_id: evidence.session_id,
      leaf_revision: evidence.leaf_revision,
    };
    fs.writeFileSync(path.join(destDir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
  }
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

const USAGE = [
  'Usage: bun .claude/workflow/scripts/check-apply-change-proof.ts --evidence-dir <dir> [--record]',
  '',
  'Re-verifies every cases/<name>/evidence.json under <dir>: evidence fields,',
  'changed-files.json through assertDiffTouchesOnlyTarget, and handoff.json',
  'through validateHandoffSchema. Exit 1 names the first failing case; exit 0',
  'prints the per-case pass table. --record exports handoff.json,',
  'changed-files.json, worker.log.md and meta.json to',
  '.claude/hooks/tests/fixtures/apply-change-routes/recordings/<case>/ and runs',
  'only when every recorded case passes.',
].join('\n') + '\n';

export function main(): void {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE);
    process.exit(0);
  }
  const dirIndex = args.indexOf('--evidence-dir');
  const record = args.includes('--record');
  const unknown = args.filter((a) => a.startsWith('--') && a !== '--evidence-dir' && a !== '--record');
  const dirValue = dirIndex >= 0 && dirIndex + 1 < args.length ? args[dirIndex + 1] : null;
  if (dirValue === null || dirValue.startsWith('--') || unknown.length > 0) {
    process.stderr.write(USAGE);
    process.exit(2);
  }
  const evidenceDir = path.resolve(dirValue);
  const casesDir = path.join(evidenceDir, 'cases');
  if (!fs.existsSync(casesDir) || !fs.statSync(casesDir).isDirectory()) {
    console.log(JSON.stringify({ pass: false, failure: 'evidence-dir-missing', detail: 'no cases dir under ' + evidenceDir }));
    process.exit(1);
  }
  const caseDirs = fs
    .readdirSync(casesDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(casesDir, e.name, 'evidence.json')))
    .map((e) => path.join(casesDir, e.name))
    .sort();
  if (caseDirs.length === 0) {
    console.log(JSON.stringify({ pass: false, failure: 'no-cases', detail: casesDir }));
    process.exit(1);
  }

  const present: Set<string> = new Set(caseDirs.map((dir: string): string => path.basename(dir)));
  const missing: ApplyChangeCase[] = [...CASE_NAMES].filter((name: ApplyChangeCase): boolean => !present.has(name));
  if (missing.length > 0) {
    console.log(JSON.stringify({ pass: false, failure: 'required-cases-missing', cases: missing }));
    process.exit(1);
  }

  const mount = mountStagedFixtures(defaultRoot());
  let outcomes: CaseOutcome[];
  try {
    outcomes = caseDirs.map((dir) => checkCase(dir));
  } finally {
    mount.cleanup();
  }

  process.stdout.write('check-apply-change-proof evidence-dir=' + evidenceDir + '\n');
  for (const { result: r } of outcomes) {
    const status = r.pass ? 'PASS' : 'FAIL(' + r.failure + ')';
    process.stdout.write(status + '\t' + r.name + (r.detail !== null ? '\t' + r.detail : '') + '\n');
  }

  const firstFail = outcomes.find((o) => !o.result.pass);
  if (firstFail !== undefined) {
    console.log(JSON.stringify({
      pass: false,
      failure: firstFail.result.failure,
      case: firstFail.result.name,
      detail: firstFail.result.detail,
    }));
    process.exit(1);
  }

  if (record) {
    try {
      writeRecordings(outcomes);
      process.stdout.write('recorded ' + outcomes.length + ' case(s) under ' + RECORDINGS_ROOT + '\n');
    } catch (error) {
      console.log(JSON.stringify({ pass: false, failure: 'record-failed', detail: (error as Error).message }));
      process.exit(1);
    }
  }

  console.log(JSON.stringify({ pass: true, failure: null }));
  process.exit(0);
}

if (import.meta.main) {
  main();
}
