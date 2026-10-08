/**
 * COMMITTED REPLAY CHECKER for the unit outcome evaluator proof (brief U7).
 * Replays each recorded batch run under
 * .claude/hooks/tests/fixtures/unit-outcome/<kind>/ — seeded-file snapshot,
 * handoff, worker log, child transcript copy, and outcome evidence — without
 * rerunning claude:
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
 * Run: bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts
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

const FIXTURE_ROOT = process.env.UNIT_OUTCOME_PROOF_DIR
  ?? path.resolve(__dirname, '../../hooks/tests/fixtures/unit-outcome');

const EXPECTED_KINDS: string[] = ['extraction-review', 'satellite-update', 'rendered-review'];
const EXPECTED_PINS: Record<string, { model: string; effort: string }> = {
  'extraction-review': { model: 'claude-sonnet-5-5', effort: 'high' },
  'satellite-update': { model: 'claude-sonnet-5-5', effort: 'high' },
  'rendered-review': { model: 'claude-opus-5-5', effort: 'medium' },
};
const EXPECTED_WORKERS: Record<string, string> = {
  'extraction-review': 'dev-extract-batch',
  'satellite-update': 'write-satellite-batch',
  'rendered-review': 'test-rendered-satellite-batch',
};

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

const replayDir = (kind: string): string => path.join(FIXTURE_ROOT, kind);

describe.each(EXPECTED_KINDS.map((kind) => [kind]))('unit-outcome proof replay: %s', (kind) => {
  const dir = replayDir(kind);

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

  test('snapshot materializes and facts + dispositions replay identically', () => {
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
