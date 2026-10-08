/**
 * outcome-chain spine test (unit-outcome-evaluator brief U8)
 *
 * First stage-owning leaf for the 8-stage outcome chain spine from
 * design.md "Outcome chain spine". Spine command: `bun run hooks:selftest`.
 * Each later stage-owning leaf adds its stage and deletes the stand-in its
 * stage replaces.
 *
 *   | Stage | Owner leaf | Runs as |
 *   |---|---|---|
 *   | 1. Worker logs: one batch per existing-file kind and one ordinary generation batch, each with a done, a failed and a not_run unit, across two attempts | unit-outcome-evaluator (existing-file kinds), log-facts-reader (ordinary batch, its criterion 7) | Replay of recorded real worker runs. Until they land, committed log fixtures in log-facts-reader's frontmatter format stand in and are labelled hand-written. |
 *   | 2. Shared log reader: readLogFacts with the dispatched handoff context | log-facts-reader | real |
 *   | 3. Evaluator: one disposition per unit, combined across attempts, findings handed on | unit-outcome-evaluator | real |
 *   | 4. Retry helper and prep status: the next round carries only failed and unresolved units, and prep status lists the same set | unit-outcome-evaluator | real |
 *   | 5. Triage report over the step's problems, including the stage 3 findings | residue-triage | Replay of a recorded real orchestrator session. The operator answer is a hand-written input. |
 *   | 6. Acceptance and disposition function | residue-triage | real |
 *   | 7. Selection retirement and confirmed termination of an excluded worker | excluded-worker-stop | Harness termination replayed from the recorded criterion 2 run. Retirement and the termination record run real. |
 *   | 8. Close, Skill admission and effort reconciliation over the stage 3, 6 and 7 outputs | phase-close-obligations (close), residue-triage (admission and reconciliation) | real |
 *
 * Stages 1-4 run real here; stages 5-8 are labelled stand-ins for the leaves
 * that own them.
 *
 * Stage 1 replays the committed unit-outcome recordings
 * (.claude/hooks/tests/fixtures/unit-outcome/<kind>/): the seeded-file
 * snapshot materializes into a temp root, CLAUDE_PROJECT_DIR pins at that
 * root, and the evaluator's repo-relative resolution works verbatim.
 * KNOWN FIXTURE DEFECT (re-record needed, not patched per brief section 5):
 * .gitignore excludes .spec/ and .temp/, so seeded entries under those
 * prefixes never reached the commit. The recorded worker log is restored
 * verbatim from the fixture's byte-identical log.md; extraction-review's
 * whole snapshot sits under the ignored prefixes, so only stages 1-2 run
 * for it and the missing mirror carries a test.failing tripwire.
 */

import { afterAll, describe, expect, test } from 'bun:test';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';
import { contextFromHandoff, parseLogFacts, readLogFacts, type LogFacts } from '../infrastructure/log-facts';
import type { ParsedHandoff } from '../types';
import { resetRepoRootCache, resolveRepoPathField } from '../../skills/_shared/libraries/repo-paths';
import { evaluateAttempt, readOutcomes, unfinishedUnits, unitStatus, type UnitOutcome } from '../../skills/_shared/scripts/unit-outcomes';

const FIXTURE_ROOT = path.resolve(import.meta.dir, 'fixtures', 'unit-outcome');

const RECORDED_KINDS: string[] = ['extraction-review', 'satellite-update', 'rendered-review'];
// hand-written stand-in until log-facts-reader's criterion-7 recording lands:
// fixtures/log-facts-proof/ carries no manifest, so it cannot feed the
// evaluator (verified before writing this fixture).
const ORDINARY_DIR = path.join(FIXTURE_ROOT, 'ordinary-batch');

interface SeededFile { path: string; sha256: string; bytes: number }

interface RecordedEvidence {
  kind: string;
  worker: string;
  log_path: string;
  log_sha256: string;
  facts: LogFacts | null;
  facts_error: string | null;
  dispositions: UnitOutcome[] | null;
  eval_error: string | null;
}

const sha256Hex = (bytes: Buffer): string =>
  crypto.createHash('sha256').update(bytes).digest('hex');

const loadJson = (filePath: string): unknown =>
  JSON.parse(fs.readFileSync(filePath, 'utf8'));

const loadSeededFiles = (dir: string): SeededFile[] => {
  const raw = loadJson(path.join(dir, 'seeded-files.json')) as Record<string, unknown>;
  if (!Array.isArray(raw.files)) throw new Error('seeded-files.json files must be a list');
  return raw.files as SeededFile[];
};

const stripRecordedAt = (outcome: UnitOutcome): UnitOutcome => {
  const copy = { ...outcome } as Record<string, unknown>;
  delete copy.recorded_at;
  return copy as unknown as UnitOutcome;
};

// Materialization copied from check-unit-outcome-proof.test.ts (same sha256 +
// byte-length verification per seeded entry), with two defect-workaround
// additions: extraSources restores a seeded path from committed fixture bytes
// (the recorded worker log), and entries whose bytes were never committed are
// reported in skipped[] instead of throwing.
const materialize = (
  dir: string,
  extraSources: Record<string, string> = {},
): { root: string; skipped: string[] } => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'unit-outcome-spine-'));
  const filesDir = path.join(dir, 'files');
  const skipped: string[] = [];
  for (const file of loadSeededFiles(dir)) {
    const mirror = path.join(filesDir, file.path);
    const src = fs.existsSync(mirror) ? mirror : extraSources[file.path.replace(/^\/+/, '')];
    if (src === undefined) {
      skipped.push(file.path);
      continue;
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
  return { root, skipped };
};

// Pin repo-root resolution at the materialized temp root for the duration of
// fn (the proof checker's pattern), then restore env + cache.
const withPinnedRoot = <T>(root: string, fn: () => T): T => {
  const prevProjectDir = process.env.CLAUDE_PROJECT_DIR;
  const prevSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  process.env.CLAUDE_PROJECT_DIR = root;
  delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  resetRepoRootCache();
  try {
    return fn();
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
  }
};

interface Replay {
  root: string;
  skipped: string[];
  handoffPath: string;
  handoff: ParsedHandoff;
  facts: LogFacts;
}

const replays = new Map<string, Replay>();

// Stage 1 + stage 2 for one fixture dir: materialize the snapshot (restoring
// the recorded log from the fixture's committed copy), pin the temp root, and
// run readLogFacts on the recorded log against the handoff context.
const replay = (
  kind: string,
  handoffFile: string,
  logPath: string,
  logFixture: string,
): Replay => {
  const cached = replays.get(kind);
  if (cached !== undefined) return cached;
  const dir = path.join(FIXTURE_ROOT, kind);
  const seeded = loadSeededFiles(dir);
  const extraSources: Record<string, string> = {
    [logPath.replace(/^\/+/, '')]: path.join(dir, logFixture),
  };
  const { root, skipped } = materialize(dir, extraSources);
  const handoffPath = path.join(dir, handoffFile);
  const handoff = loadJson(handoffPath) as ParsedHandoff;
  const facts = withPinnedRoot(root, () =>
    readLogFacts(logPath, contextFromHandoff(handoff, handoff.skill)));
  const result: Replay = { root, skipped, handoffPath, handoff, facts };
  replays.set(kind, result);
  return result;
};

afterAll(() => {
  for (const { root } of replays.values()) {
    fs.rmSync(root, { recursive: true, force: true });
  }
  replays.clear();
});

const recordedEvidence = (kind: string): RecordedEvidence =>
  loadJson(path.join(FIXTURE_ROOT, kind, 'evidence.json')) as RecordedEvidence;

// ---------------------------------------------------------------------------
// Stage 1 + 2, recorded existing-file kinds (owner: unit-outcome-evaluator /
// log-facts-reader).
// ---------------------------------------------------------------------------

describe.each(RECORDED_KINDS.map((kind) => [kind]))('recorded kind: %s', (kind) => {
  const evidence = recordedEvidence(kind);
  const run = (): Replay => replay(kind, 'handoff.json', evidence.log_path, 'log.md');

  test('stage 1: seeded snapshot materializes; only gitignored .spec/.temp entries absent', () => {
    const { skipped } = run();
    for (const entry of skipped) {
      expect(entry.startsWith('.spec/') || entry.startsWith('.temp/')).toBe(true);
    }
  });

  test('stage 2: readLogFacts reproduces the recorded facts', () => {
    expect(run().facts).toEqual(evidence.facts as LogFacts);
  });
});

// Stages 3-4 for the two fully-seeded kinds (extraction-review's snapshot is
// uncommitted; see the defect tripwire below).
describe.each(['satellite-update', 'rendered-review'].map((kind) => [kind]))(
  'recorded kind stages 3-4: %s',
  (kind) => {
    const evidence = recordedEvidence(kind);
    const run = (): Replay => replay(kind, 'handoff.json', evidence.log_path, 'log.md');

    test('stage 3: evaluateAttempt reproduces recorded dispositions', () => {
      const { root, handoffPath } = run();
      const outcomes = withPinnedRoot(root, () =>
        evaluateAttempt(handoffPath, evidence.log_path).map(stripRecordedAt));
      const recorded = (evidence.dispositions ?? []).map(stripRecordedAt);
      expect(outcomes).toEqual(recorded);
      for (const outcome of outcomes) {
        expect(outcome.disposition).toBe('complete');
      }
    });

    test('stage 4: recorded done units are complete; nothing unfinished', () => {
      const { root, handoff } = run();
      withPinnedRoot(root, () => {
        const manifestAbs = resolveRepoPathField(handoff.inputs.manifest_path);
        const manifestDir = path.dirname(manifestAbs);
        const manifest = loadYaml(fs.readFileSync(manifestAbs, 'utf8')) as { units: unknown[] };
        const store = readOutcomes(manifestDir);
        for (const outcome of evidence.dispositions ?? []) {
          expect(store.requests[outcome.request_id].units[outcome.unit_id].disposition).toBe('complete');
          expect(unitStatus(manifestDir, { unit_id: outcome.unit_id })).toBe('complete');
        }
        expect(unfinishedUnits(manifestDir, manifest).size).toBe(0);
      });
    });
  },
);

// Fixture defect tripwire: passes while extraction-review's snapshot is
// missing, fails once a proper re-record lands (then remove the workarounds).
describe('extraction-review snapshot defect (fixture gap, not patched)', () => {
  test.failing('seeded snapshot bytes are committed (blocked by .gitignore on .spec/+.temp/)', () => {
    const dir = path.join(FIXTURE_ROOT, 'extraction-review');
    const missing = loadSeededFiles(dir).filter(
      (file) => !fs.existsSync(path.join(dir, 'files', file.path))
        && file.path.replace(/^\/+/, '') !== recordedEvidence('extraction-review').log_path.replace(/^\/+/, ''),
    );
    expect(missing).toEqual([]);
  });

  test.skip('stage 3: evaluateAttempt reproduces recorded dispositions (blocked: snapshot uncommitted)', () => {
    // Unblocked by the tripwire above.
  });

  test.skip('stage 4: recorded done units are complete (blocked: snapshot uncommitted)', () => {
    // Unblocked by the tripwire above.
  });
});

// ---------------------------------------------------------------------------
// Stage 1-4, ordinary generation batch (owner: log-facts-reader criterion 7;
// hand-written stand-in fixture until its recording lands).
// ---------------------------------------------------------------------------

describe('stage 1-4: ordinary-batch stand-in (hand-written fixture)', () => {
  const run = (): Replay => replay('ordinary-batch', 'handoff-r1.json', 'spine/logs/round-1.md', 'files/spine/logs/round-1.md');

  test('stage 1: stand-in snapshot materializes whole (no uncommitted bytes)', () => {
    expect(run().skipped).toEqual([]);
  });

  test('stage 2: readLogFacts parses both round logs under their handoff contexts', () => {
    const { root, handoff, facts } = run();
    expect(facts.outcome).toBe('PARTIAL');
    expect(facts.units.map((unit) => unit.result)).toEqual(['done', 'failed', 'not_run']);

    // Round 2 context comes from the synthesized retry handoff (round-1
    // handoff minus the completed unit, new attempt id).
    const round2Handoff = JSON.parse(JSON.stringify(handoff)) as ParsedHandoff;
    round2Handoff.id = handoff.id + '-r2';
    const items = (round2Handoff.work as { items: Record<string, unknown>[] }).items;
    items.splice(0, items.length, ...items.filter((item) => item.unit_id !== 'spine-alpha'));
    const round2 = withPinnedRoot(root, () =>
      parseLogFacts(
        fs.readFileSync(path.join(ORDINARY_DIR, 'files', 'spine', 'logs', 'round-2.md'), 'utf8'),
        contextFromHandoff(round2Handoff, round2Handoff.skill),
      ));
    expect(round2.outcome).toBe('FAILED');
    expect(round2.units.map((unit) => unit.result)).toEqual(['done', 'failed']);
  });

  test('stages 3-4: dispositions across two attempts; next round carries only failed and unresolved', () => {
    const { root, handoffPath, handoff } = run();
    withPinnedRoot(root, () => {
      // Round 1 over all three units: done + failed + not_run coexist.
      const round1 = evaluateAttempt(handoffPath, 'spine/logs/round-1.md');
      expect(round1.map((outcome) => outcome.disposition)).toEqual(['complete', 'failed', 'unresolved']);

      const manifestAbs = resolveRepoPathField(handoff.inputs.manifest_path);
      const manifestDir = path.dirname(manifestAbs);
      const manifest = loadYaml(fs.readFileSync(manifestAbs, 'utf8')) as { units: unknown[] };
      expect([...unfinishedUnits(manifestDir, manifest)].sort()).toEqual(['spine-beta', 'spine-gamma']);
      expect(unitStatus(manifestDir, { unit_id: 'spine-alpha' })).toBe('complete');
      expect(unitStatus(manifestDir, { unit_id: 'spine-beta' })).toBe('pending');

      // Round 2: same handoff with a new attempt id and only the carried
      // units — the retry helper's input set.
      const round2Handoff = JSON.parse(JSON.stringify(handoff)) as Record<string, unknown>;
      round2Handoff.id = 'unit-outcome-spine-ordinary-r2';
      const work = round2Handoff.work as { items: Record<string, unknown>[] };
      work.items = work.items.filter((item) => item.unit_id !== 'spine-alpha');
      const round2Path = path.join(manifestDir, 'handoff-r2.json');
      fs.writeFileSync(round2Path, JSON.stringify(round2Handoff, null, 2));

      const round2 = evaluateAttempt(round2Path, 'spine/logs/round-2.md');
      expect(round2.map((outcome) => outcome.disposition)).toEqual(['complete', 'failed']);

      const store = readOutcomes(manifestDir);
      const request = store.requests[round1[0].request_id];
      expect(request.units['spine-alpha'].attempts.length).toBe(1);
      expect(request.units['spine-beta'].attempts.length).toBe(2);
      expect(request.units['spine-beta'].disposition).toBe('complete');
      expect(request.units['spine-gamma'].disposition).toBe('failed');

      expect([...unfinishedUnits(manifestDir, manifest)]).toEqual(['spine-gamma']);
      expect(unitStatus(manifestDir, { unit_id: 'spine-alpha' })).toBe('complete');
      expect(unitStatus(manifestDir, { unit_id: 'spine-beta' })).toBe('complete');
      expect(unitStatus(manifestDir, { unit_id: 'spine-gamma' })).toBe('pending');
    });
  });
});

// ---------------------------------------------------------------------------
// Stages 5-8: stand-ins owned by later leaves (removed when those leaves
// land their stage).
// ---------------------------------------------------------------------------

describe('stages 5-8 stand-ins', () => {
  test.todo('stage 5: triage report over the step problems, including stage 3 findings (residue-triage)');
  test.todo('stage 6: acceptance + disposition function (residue-triage)');
  test.todo('stage 7: selection retirement + confirmed termination of an excluded worker (excluded-worker-stop)');
  test.todo('stage 8: close + Skill admission + effort reconciliation over stage 3, 6, 7 outputs (phase-close-obligations)');
});
