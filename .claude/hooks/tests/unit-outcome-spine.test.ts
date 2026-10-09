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
 * Stages 1-4 run real here (unit-outcome-evaluator); stages 5-6 run real here
 * (residue-triage); stage 7 replays confirmed termination and runs retirement
 * real (excluded-worker-stop); stage 8 remains a labelled stand-in.
 *
 * Stage 1 replays the committed unit-outcome recordings
 * (.claude/hooks/tests/fixtures/unit-outcome/<kind>/): the seeded-file
 * snapshot materializes into a temp root, CLAUDE_PROJECT_DIR pins at that
 * root, and the evaluator's repo-relative resolution works verbatim.
 */

import { afterAll, describe, expect, test } from 'bun:test';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { load as loadYaml } from 'js-yaml';
import { contextFromHandoff, parseLogFacts, readLogFacts, type LogFacts } from '../infrastructure/log-facts';
import { resetState } from '../infrastructure/hook-state';
import { buildTriageProblems, readTriageProblems, recordAnswer, residueDisposition, saveTriageProblems } from '../infrastructure/residue-triage';
import {
  assertRecordingHashes,
  assertTriageReport,
  driveAcceptanceCLI,
  fixtureRoot as residueFixtureRoot,
  loadRecording
} from '../../workflow/scripts/lib/residue-triage-replay';
import type { ParsedHandoff } from '../types';
import { resetRepoRootCache, resolveRepoPathField } from '../../skills/_shared/libraries/repo-paths';
import { resetWorkspaceCache, setTestSpecRoot } from '../infrastructure/paths';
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
// byte-length verification per seeded entry), with one addition: entries
// absent from the mirror are reported in skipped[] instead of throwing.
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

  test('stage 1: seeded snapshot materializes whole', () => {
    expect(run().skipped).toEqual([]);
  });

  test('stage 2: readLogFacts reproduces the recorded facts', () => {
    expect(run().facts).toEqual(evidence.facts as LogFacts);
  });
});

describe.each(RECORDED_KINDS.map((kind) => [kind]))(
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
// Stage 5: triage report replay (owner: residue-triage). Replays the
// committed recording of a real orchestrator triage session over two worker
// leftovers plus one checker complaint.
// ---------------------------------------------------------------------------

describe('stage 5: triage report replay (residue-triage)', () => {
  const dir = residueFixtureRoot();

  test('recording carries report, problems, session and capture', () => {
    const { evidence, problems } = loadRecording(dir);
    expect(problems.length).toBe(3);
    expect(problems.filter((problem) => problem.kind === 'leftover').length).toBe(2);
    expect(problems.filter((problem) => problem.kind === 'checker').length).toBe(1);
    expect(evidence.kind).toBe('triage');
    expect(evidence.model).toBe('claude-sonnet-5-5');
    expect(evidence.session_id).not.toBe('');
    expect(evidence.dispatch?.skill).toBe('test-triage-reporter');
    expect(evidence.capture_command).toContain('run-residue-triage-proof.ts');
    expect(evidence.source_revision).not.toBe('');
  });

  test('recorded bytes hash to the recorded shas', () => {
    const { evidence } = loadRecording(dir);
    expect(assertRecordingHashes(dir, evidence)).toEqual([]);
  });

  test('report lists every problem with all fields and fix for the unproven', () => {
    const { problems, report } = loadRecording(dir);
    expect(assertTriageReport(problems, report, ['unit-triage-cta', 'build'])).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Stage 6: acceptance + disposition, real (owner: residue-triage). A
// hand-written operator answer drives the real acceptance code over the
// replayed problems.
// ---------------------------------------------------------------------------

describe('stage 6: acceptance + disposition, real (residue-triage)', () => {
  const dir = residueFixtureRoot();
  const build = () => {
    const { problems } = loadRecording(dir);
    return buildTriageProblems({
      leftovers: problems.filter((problem) => problem.kind === 'leftover').map((problem) => ({
        location: problem.location,
        obligation: problem.obligation,
        effect: problem.effect,
        evidence: problem.evidence,
        uncertainty: problem.uncertainty,
        evidence_revision: 'spine-' + problem.obligation
      })),
      gateFindings: problems.filter((problem) => problem.kind === 'checker').map((problem) => ({
        gateId: 'coverage-check',
        finding_id: 'spine-f1',
        location: problem.location,
        obligation: problem.obligation,
        effect: problem.effect,
        evidence: problem.evidence,
        uncertainty: problem.uncertainty,
        evidence_revision: 'spine-f1'
      })),
      unrunChecks: [],
      hardBreaks: []
    }, { phase: 'build' });
  };

  test('hand-written answers record one acceptance and route one fix', () => {
    resetState();
    const built = build();
    saveTriageProblems(built);
    const ids = built.map((problem) => problem.problem_id);
    const accepted = recordAnswer(ids[0], 'good enough', 'good enough, sidebar follows', 'operator', { phase: 'build', enteredAt: null });
    expect('problem_id' in accepted && (accepted as { problem_id: string }).problem_id).toBe(ids[0]);
    expect(recordAnswer(ids[1], 'fix', 'fix the CTA', 'operator', { phase: 'build', enteredAt: null })).toEqual({ routed: true, problem_id: ids[1] });
    expect(readTriageProblems().length).toBe(3);
  });

  test('dispositions agree: accepted, fix, open', () => {
    resetState();
    const built = build();
    saveTriageProblems(built);
    const ids = built.map((problem) => problem.problem_id);
    recordAnswer(ids[0], 'good enough', 'good enough', 'operator', { phase: 'build', enteredAt: null });
    recordAnswer(ids[1], 'fix', 'fix', 'operator', { phase: 'build', enteredAt: null });
    const { readHookState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
    const state = readHookState();
    expect(residueDisposition(state, ids[0]).status).toBe('accepted');
    expect(residueDisposition(state, ids[1]).status).toBe('fix');
    expect(residueDisposition(state, ids[2]).status).toBe('open');
  });

  test('hand-written answer drives the real acceptance CLI', () => {
    const ids = build().map((problem) => problem.problem_id);
    const { summary, state } = driveAcceptanceCLI(
      path.resolve(import.meta.dir, '../../..'),
      build,
      `${ids[0]}: good enough\n${ids[1]}: fix\n`
    );
    expect(summary.recorded).toEqual([ids[0]]);
    expect(summary.routed).toEqual([ids[1]]);
    expect(summary.refused).toEqual([]);
    expect(Object.keys((state.residue_acceptances as Record<string, unknown> ?? {}))).toEqual([ids[0]]);
  });
});

// ---------------------------------------------------------------------------
// Stage 7: selection retirement + confirmed termination (excluded-worker-stop).
// Harness termination replays the recorded criterion-2 run
// (fixtures/outcome-spine/stage-7/, captured 2026-10-08, never hand-patched);
// retirement and the termination record run real.
// ---------------------------------------------------------------------------

const STAGE7_DIR = path.resolve(import.meta.dir, 'fixtures', 'outcome-spine', 'stage-7');
const SOURCE_ROOT = process.cwd();
const SELECT_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/select-mockup.ts');

const { invalidateCache, readHookState, recordTermination } = require('../infrastructure/hook-state');
const { readRetiredPathSet } = require('../../skills/_shared/scripts/active-set');
const { validateRetiredDispatch } = require('../validation/validate-orchestrator-work');
const { pendingRefusals } = require('../../workflow/scripts/advance-phase');
const { confirmDispatchTermination } = require('../../workflow/scripts/stop-excluded-worker');
const { checkChildTier } = require('../../workflow/scripts/lib/session-trace');

describe('stage 7: selection retirement + confirmed termination', () => {
  const stage7Roots: string[] = [];

  afterAll(() => {
    for (const root of stage7Roots) {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  const materialize = (): { root: string; spec: string; mockups: string; handoffC: string } => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'outcome-spine-stage-7-'));
    stage7Roots.push(root);
    const spec = path.join(root, '.spec');
    fs.mkdirSync(path.join(spec, 'orchestrator'), { recursive: true });
    fs.mkdirSync(path.join(spec, 'workspaces', 'site', 'orchestrator', 'handoffs'), { recursive: true });
    fs.writeFileSync(path.join(spec, 'config.md'), '---\nmode: direct\nstarted: null\n---\n');
    fs.writeFileSync(path.join(spec, 'orchestrator', 'state.md'), '---\nworkspace: site\n---\n');
    fs.writeFileSync(path.join(spec, 'workspaces', 'site', 'orchestrator', 'state.md'), [
      '---', 'mode: blueprint', 'blueprint: local-business-website', 'phase: mockups',
      'workflow_state: phase_active', 'selected_artifact_path: null',
      'selected_artifact_hash: null', 'selection_log: []', '---', '# state', ''
    ].join('\n'));
    const mockups = path.join(spec, 'workspaces', 'site', 'deliverables', 'design', 'mockups', 'demo');
    fs.mkdirSync(mockups, { recursive: true });
    fs.writeFileSync(path.join(mockups, 'b.html'), '<html>b</html>');
    fs.writeFileSync(path.join(mockups, 'c.html'), '<html>c</html>');
    fs.writeFileSync(path.join(mockups, '_variant-assignments.yaml'), 'variants:\n  - id: b\n    path: b.html\n  - id: c\n    path: c.html\n');
    const handoffC = '.spec/workspaces/site/orchestrator/handoffs/run-c.json';
    fs.writeFileSync(path.join(spec, 'workspaces', 'site', 'orchestrator', 'handoffs', 'run-c.json'), JSON.stringify({
      $schema: 'handoff-v1', id: 'spine-stage-7', mode: 'direct', skill: 'test-spine', inputs: {},
      outputs: { log_path: '.spec/workspaces/site/logs/testing/test-spine/run.md' },
      work: { items: [{ unit_id: 'u-c', output_path: '.spec/workspaces/site/deliverables/design/mockups/demo/c.html' }] },
      user_confirmation: { proceed: true }
    }, null, 2));
    return { root, spec, mockups, handoffC };
  };

  const withStage7Root = <T>(root: string, spec: string, fn: () => T): T => {
    const prevProjectDir = process.env.CLAUDE_PROJECT_DIR;
    const prevSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
    process.env.CLAUDE_PROJECT_DIR = root;
    process.env.TAMDOMA_TEST_SPEC_ROOT = spec;
    setTestSpecRoot(spec);
    resetRepoRootCache();
    resetWorkspaceCache();
    invalidateCache();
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
      resetWorkspaceCache();
      invalidateCache();
    }
  };

  const withStage7RootAsync = async <T>(root: string, spec: string, fn: () => Promise<T>): Promise<T> => {
    const prevProjectDir = process.env.CLAUDE_PROJECT_DIR;
    const prevSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
    process.env.CLAUDE_PROJECT_DIR = root;
    process.env.TAMDOMA_TEST_SPEC_ROOT = spec;
    setTestSpecRoot(spec);
    resetRepoRootCache();
    resetWorkspaceCache();
    invalidateCache();
    try {
      return await fn();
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
      resetWorkspaceCache();
      invalidateCache();
    }
  };

  const selectB = (root: string, spec: string, mockups: string): void => {
    const selected = spawnSync('bun', [SELECT_CLI, 'select', 'b.html', '--words', 'take B', '--variants-dir', mockups], {
      env: { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: spec },
      cwd: root, encoding: 'utf8', timeout: 30000
    });
    expect(selected.status, 'select stderr=' + selected.stderr).toBe(0);
  };

  test('replays the recorded harness termination', () => {
    const meta = JSON.parse(fs.readFileSync(path.join(STAGE7_DIR, 'meta.json'), 'utf8')) as Record<string, unknown>;
    expect(typeof meta.source).toBe('string');
    expect(typeof meta.revision).toBe('string');
    expect(typeof meta.date).toBe('string');
    expect(typeof meta.capture_command).toBe('string');
    const markers = fs.readFileSync(path.join(STAGE7_DIR, 'markers.log'), 'utf8');
    for (const marker of ['dispatch open+bound task=', 'select_exit=0 retired_c_mid_run', 'stop_mid_run_exit=3',
      'fired at 3 ticks', 'taskstop_attested capture=', 'worker_tier sonnet-5-5/low', 'worker bash_in_flight',
      'stop_confirm_exit=0', 'ticks_at_confirm=3', 'watch 90s frozen no_tripped no_process']) {
      expect(markers.includes(marker), 'missing marker ' + marker).toBe(true);
    }
    const worker = JSON.parse(fs.readFileSync(path.join(STAGE7_DIR, 'worker.json'), 'utf8')) as Record<string, unknown>;
    const taskstop = JSON.parse(fs.readFileSync(path.join(STAGE7_DIR, 'taskstop-worker.json'), 'utf8')) as Record<string, unknown>;
    const response = taskstop.tool_response as Record<string, unknown>;
    expect(response.task_id).toBe(worker.task_id);
    expect(String(response.message)).toMatch(/killed|stopped/i);
    const transcriptPath = path.join(STAGE7_DIR, 'worker-transcript.jsonl');
    const entries = fs.readFileSync(transcriptPath, 'utf8').split('\n')
      .filter((line) => line.trim() !== '')
      .map((line) => JSON.parse(line));
    const session = JSON.parse(fs.readFileSync(path.join(STAGE7_DIR, 'session.json'), 'utf8')) as Record<string, unknown>;
    const tier = checkChildTier(
      { session_id: session.session_id, skill: 'test-stop-worker', handoff_path: '', tool_use_id: '', agent_id: worker.agent_id, child_transcript_path: transcriptPath, dispatched_at: '', stopped_at: '' },
      { path: transcriptPath, entries },
      { model: 'claude-sonnet-5-5', effort: 'low' }
    );
    expect(tier.failure).toBeNull();
    const workerText = fs.readFileSync(transcriptPath, 'utf8');
    for (const needle of ['tick.log', 'sleep 60', 'until test -f']) {
      expect(workerText.includes(needle), 'worker transcript missing ' + needle).toBe(true);
    }
    const ticks = fs.readFileSync(path.join(STAGE7_DIR, 'tick.log'), 'utf8').trim().split('\n');
    expect(ticks.length).toBe(3);
    expect(fs.readFileSync(path.join(STAGE7_DIR, 'tick.log'), 'utf8')).not.toContain('TRIPPED');
  });

  test('retirement runs real: c refused, b allowed', () => {
    const { root, spec, mockups } = materialize();
    selectB(root, spec, mockups);
    withStage7Root(root, spec, () => {
      const retired = readRetiredPathSet();
      expect([...retired].some((entry: string) => entry.endsWith('/c.html'))).toBe(true);
      const refused = validateRetiredDispatch('.spec/h.json', {
        id: 'x', skill: 't', inputs: {}, outputs: { log_path: 'l' },
        work: { items: [{ unit_id: 'u-c', output_path: '.spec/workspaces/site/deliverables/design/mockups/demo/c.html' }] }
      });
      expect(refused.allowed).toBe(false);
      expect(refused.message).toContain('retired');
      const allowed = validateRetiredDispatch('.spec/h.json', {
        id: 'x', skill: 't', inputs: {}, outputs: { log_path: 'l' },
        work: { items: [{ unit_id: 'u-b', output_path: '.spec/workspaces/site/deliverables/design/mockups/demo/b.html' }] }
      });
      expect(allowed.allowed).toBe(true);
    });
  });

  test('termination confirms through the real path on replayed bytes', async () => {
    const { root, spec, mockups, handoffC } = materialize();
    selectB(root, spec, mockups);
    fs.copyFileSync(path.join(STAGE7_DIR, 'tick.log'), path.join(mockups, 'tick.log'));
    fs.copyFileSync(path.join(STAGE7_DIR, 'c.html'), path.join(mockups, 'c.html'));
    const captureDir = path.join(root, '.temp', 'hook-capture');
    fs.mkdirSync(captureDir, { recursive: true });
    fs.copyFileSync(path.join(STAGE7_DIR, 'taskstop-worker.json'), path.join(captureDir, 'taskstop-replay.json'));
    const worker = JSON.parse(fs.readFileSync(path.join(STAGE7_DIR, 'worker.json'), 'utf8')) as Record<string, unknown>;
    await withStage7RootAsync(root, spec, async () => {
      const now = Date.now();
      fs.writeFileSync(path.join(spec, 'workspaces', 'site', 'orchestrator', '.hook-state.json'), JSON.stringify({
        skill_dispatches: {
          [handoffC]: {
            session_id: 's', skill: 'test-stop-worker', handoff_path: handoffC,
            log_path: '.spec/workspaces/site/logs/testing/test-spine/run.md',
            window_key: handoffC, task_id: worker.task_id, agent_id: worker.agent_id,
            opened_at: now - 1000, completed_at: now - 500
          }
        }
      }, null, 2));
      invalidateCache();
      expect(pendingRefusals(readHookState(true), 'mockups', { enteredAt: 0 }).some((entry: string) =>
        entry.includes('unconfirmed-termination') && entry.includes(String(worker.task_id)))).toBe(true);
      const dispatch = readHookState(true).skill_dispatches[handoffC];
      const record = await confirmDispatchTermination(dispatch, { stillMs: 20 });
      expect(record.confirmed).toBe(true);
      expect(record.task_id).toBe(worker.task_id);
      expect(pendingRefusals(readHookState(true), 'mockups', { enteredAt: 0 }).some((entry: string) =>
        entry.includes('unconfirmed-termination'))).toBe(false);
    });
  });
});

// ---------------------------------------------------------------------------
// Stage 8: stand-in owned by phase-close-obligations.
// ---------------------------------------------------------------------------

describe('stage 8 stand-in', () => {
  test.todo('stage 8: close + Skill admission + effort reconciliation over stage 3, 6, 7 outputs (phase-close-obligations)');
});
