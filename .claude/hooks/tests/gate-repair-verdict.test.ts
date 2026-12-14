/**
 * gate-repair-verdict Test (leaf gate-repair-verdict, done-criteria 1, 2, 4)
 *
 * The rendered-variant and composition review subroutines no longer write
 * `HALT: VALIDATION_FAIL: anti-ai-design-smell` on a completed review with
 * findings: the log carries DONE/complete facts, a `VALIDATION_FAIL` verdict
 * line and a bound non-empty repairs.json. This file proves at the real
 * consumers:
 * - skill-completion.ts accepts that log shape (outcome 'passed') and
 *   batch-lane.ts repair emits repair handoffs for the
 *   mockups-impeccable-audit (functional/distinctness) and
 *   composition-maps-impeccable-audit (missing_slots) routes through the
 *   real gate-repairs.ts emit — the #392 regression.
 * - a kept HALT line still refuses both consumers (HALT at completion,
 *   GATE_LOG_HALTED at repair).
 * - the instruction text itself: the line is absent from the two repair
 *   routes, kept verbatim in whole-skill-default.md, and every mention in
 *   SKILL.md is scoped to the default route (red-first on current main).
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, afterEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { resetWorkspaceCache } from '../infrastructure/paths';
import { completeDispatchResult } from '../posttool/skill-completion';
import { mutateHookStateStrict, readHookState } from '../infrastructure/hook-state-core';
import type { ParsedHandoff } from '../types';
import { gateRunDir, type GateHandoffLike } from '../../skills/_shared/scripts/gate-repairs';
import { resetRepoRootCache, setRepoRootOverride } from '../../skills/_shared/libraries/repo-paths/index';
import { createScratchRepo } from './harness/scratch-repo';

const repoRoot = path.resolve(__dirname, '../../..');
const scriptsDir = path.join(repoRoot, '.claude/skills/_shared/scripts');
const gateRepairs = path.join(scriptsDir, 'gate-repairs.ts');
const batchLane = path.join(scriptsDir, 'batch-lane.ts');
const read = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), 'utf8');

// ---------------------------------------------------------------------------
// Criterion 4: instruction text pins (red-first on current main)
// ---------------------------------------------------------------------------

const REMOVED = 'HALT: VALIDATION_FAIL: anti-ai-design-smell';
const FAIL_VERDICT = 'VALIDATION_FAIL: anti-ai-design-smell';

describe('criterion 4: the repairs-route subroutines drop HALT: VALIDATION_FAIL', () => {
  for (const rel of [
    '.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md',
    '.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md',
  ]) {
    test(rel + ' carries no ' + REMOVED + ' instruction', () => {
      const text = read(rel);
      expect(text.includes(REMOVED), rel + ' still instructs ' + REMOVED).toBe(false);
      const failLines = text.split('\n').filter((l) => l.includes(FAIL_VERDICT));
      expect(failLines.length, rel + ' must keep a non-HALT fail verdict').toBeGreaterThan(0);
      for (const line of failLines) {
        expect(/\bHALT:?\s*`?\s*VALIDATION_FAIL/.test(line), 'fail verdict must not be a HALT: ' + line).toBe(false);
      }
    });
  }

  test('whole-skill-default.md keeps its HALT (it emits no repairs)', () => {
    const rel = '.claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md';
    expect(read(rel).includes(REMOVED), rel + ' lost its HALT').toBe(true);
  });

  test('SKILL.md scopes every VALIDATION_FAIL mention to the default route', () => {
    const lines = read('.claude/skills/test-audit-design-impeccable/SKILL.md')
      .split('\n')
      .filter((l) => l.includes('VALIDATION_FAIL'));
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line.toLowerCase().includes('default'), 'unscoped VALIDATION_FAIL line: ' + line).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// Criteria 1 + 2: skill-completion boundary (in-process completeDispatchResult)
// ---------------------------------------------------------------------------

describe('criteria 1+2: skill-completion verdict boundary', () => {
  const SKILL = 'gate-repair-verdict-skill';
  let project: TempProjectRoot;
  let previousCwd = '';

  const factsLog = (body: string): string =>
    '---\nskill: ' + SKILL + '\nresult: DONE\nstatus: success\ncoverage: complete\n---\n\n# gate run\n' + body + '\n';

  const handoffFor = (logPath: string): ParsedHandoff =>
    ({ id: 'gate-handoff-grv', skill: SKILL, mode: 'direct', phase: 'mockups-impeccable-audit', inputs: {}, outputs: { log_path: logPath } });

  const writeLog = (name: string, body: string): string => {
    const rel = '.spec/testing/logs/' + SKILL + '/' + name + '.md';
    const abs = path.join(project.root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, factsLog(body));
    return rel;
  };

  beforeAll(() => {
    project = createTempProjectRoot('gate-repair-verdict-completion-');
    resetWorkspaceCache();
    previousCwd = process.cwd();
    process.chdir(project.root);
    const skillDir = path.join(project.root, '.claude', 'skills', SKILL);
    fs.mkdirSync(skillDir, { recursive: true });
    fs.writeFileSync(
      path.join(skillDir, 'SKILL.md'),
      '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture gate skill"\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
    );
  });

  afterAll(() => {
    process.chdir(previousCwd);
    project.cleanup();
    resetWorkspaceCache();
    resetRepoRootCache();
  });

  afterEach(() => {
    resetHookState();
    fs.rmSync(path.join(project.root, '.spec', 'orchestrator', 'state.md'), { force: true });
  });

  test('a completed review with a fail verdict line is accepted (criterion 1)', () => {
    const logPath = writeLog('fail-verdict', 'VALIDATION_FAIL: anti-ai-design-smell\n- findings.json: .spec/run/findings.json\n- repairs.json: .spec/run/repairs.json');
    const result = completeDispatchResult(null, {
      skillName: SKILL,
      argsPath: '',
      handoff: handoffFor(logPath),
      terminalEvidence: 'DONE\nLog: ' + logPath,
      opened_at: Date.now(),
    });
    expect(result !== null && result.outcome === 'passed', 'expected passed, got: ' + JSON.stringify(result)).toBe(true);
  });

  for (const kept of [
    'HALT: MISSING_INPUT: variants_dir',
    'HALT: VALIDATION_BLOCKED: anti-ai-design-smell: BROWSER_UNAVAILABLE',
    'HALT: VARIANTS_CONVERGED',
    'HALT: SITE_MEDIA_DERIVATIVE_MISSING:index:hero:main:src/hero.png',
    'HALT: VALIDATION_FAIL: anti-ai-design-smell',
  ]) {
    test('a kept HALT line is still refused (criterion 2): ' + kept, () => {
      const logPath = writeLog('halt-' + kept.replace(/[^a-z]+/gi, '-').toLowerCase(), kept);
      const result = completeDispatchResult(null, {
        skillName: SKILL,
        argsPath: '',
        handoff: handoffFor(logPath),
        terminalEvidence: kept,
        opened_at: Date.now(),
      });
      expect(result !== null && result.outcome === 'blocked', 'expected blocked, got: ' + JSON.stringify(result)).toBe(true);
      if (result !== null && result.outcome === 'blocked') {
        expect(result.code === 'HALT' || result.code === 'LOG_FACTS_UNRESOLVED' || result.code === 'LOG_RESIDUE',
          'kept HALT must refuse, got code: ' + result.code).toBe(true);
      }
    });
  }
});

// ---------------------------------------------------------------------------
// halt-line-signal criteria 1 + 2: the same entry, anchored matcher
// ---------------------------------------------------------------------------

describe('halt-line-signal: reply signals at the completion boundary', () => {
  const SKILL = 'gate-repair-verdict-skill';
  let project: TempProjectRoot;
  let previousCwd = '';

  const factsLog = (body: string): string =>
    '---\nskill: ' + SKILL + '\nresult: DONE\nstatus: success\ncoverage: complete\n---\n\n# gate run\n' + body + '\n';

  const handoffFor = (logPath: string): ParsedHandoff =>
    ({ id: 'gate-handoff-hls', skill: SKILL, mode: 'direct', phase: 'mockups-impeccable-audit', inputs: {}, outputs: { log_path: logPath } });

  const writeLog = (name: string, body: string): string => {
    const rel = '.spec/testing/logs/' + SKILL + '/' + name + '.md';
    const abs = path.join(project.root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, factsLog(body));
    return rel;
  };

  beforeAll(() => {
    project = createTempProjectRoot('halt-line-signal-completion-');
    resetWorkspaceCache();
    previousCwd = process.cwd();
    process.chdir(project.root);
    const skillDir = path.join(project.root, '.claude', 'skills', SKILL);
    fs.mkdirSync(skillDir, { recursive: true });
    fs.writeFileSync(
      path.join(skillDir, 'SKILL.md'),
      '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture gate skill"\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
    );
  });

  afterAll(() => {
    process.chdir(previousCwd);
    project.cleanup();
    resetWorkspaceCache();
    resetRepoRootCache();
  });

  afterEach(() => {
    resetHookState();
    fs.rmSync(path.join(project.root, '.spec', 'orchestrator', 'state.md'), { force: true });
  });

  test('the #545 reply over a DONE, complete log passes and records no failure evidence (criterion 1)', () => {
    const reply = 'The rendered-review gate passed with no halt: the repairs envelope is empty and all 10 site reviews pass.';
    const logRel = writeLog('prose-545', 'reviews pass');
    const handoff = handoffFor(logRel);
    const handoffRel = '.spec/orchestrator/handoffs/gate-handoff-hls.json';
    fs.mkdirSync(path.join(project.root, path.dirname(handoffRel)), { recursive: true });
    fs.writeFileSync(path.join(project.root, handoffRel), JSON.stringify(handoff));
    mutateHookStateStrict((state) => {
      state.skill_dispatches = {
        [handoffRel]: {
          session_id: 'sess-hls-545',
          tool_use_id: 'tu-hls-545',
          skill: SKILL,
          handoff_path: handoffRel,
          log_path: logRel,
          window_key: handoffRel,
          opened_at: Date.now() - 1000,
        }
      };
    });
    const result = completeDispatchResult(
      (readHookState(true).skill_dispatches as Record<string, import('../infrastructure/hook-state-core').SkillDispatch>)[handoffRel],
      { skillName: SKILL, argsPath: handoffRel, handoff, terminalEvidence: reply, opened_at: Date.now() }
    );
    expect(result !== null && result.outcome === 'passed', 'expected passed, got: ' + JSON.stringify(result)).toBe(true);
    const record = (readHookState(true).skill_dispatches as Record<string, { failure_evidence?: string; completion_outcome?: string }>)[handoffRel];
    expect(record?.completion_outcome, 'completion stamps passed').toBe('passed');
    expect(record?.failure_evidence, 'prose writes no failure evidence').toBe(undefined);
  });

  for (const reply of [
    'halt: the worker paused here',
    'result: done; see HALT: section',
    'the review ran after status: failed checks cleared',
  ]) {
    test('halt prose that is not a signal passes (criterion 1): ' + reply, () => {
      const logRel = writeLog('prose-' + reply.replace(/[^a-z0-9]+/gi, '-').toLowerCase(), 'reviews pass');
      const result = completeDispatchResult(null, {
        skillName: SKILL,
        argsPath: '',
        handoff: handoffFor(logRel),
        terminalEvidence: reply,
        opened_at: Date.now(),
      });
      expect(result !== null && result.outcome === 'passed', 'expected passed, got: ' + JSON.stringify(result)).toBe(true);
    });
  }

  test('HALT: MISSING_INPUT: [scope] on the first line blocks HALT with field scope (criterion 2)', () => {
    const logRel = writeLog('halt-scope', 'ok');
    const result = completeDispatchResult(null, {
      skillName: SKILL,
      argsPath: '',
      handoff: handoffFor(logRel),
      terminalEvidence: 'HALT: MISSING_INPUT: [scope]',
      opened_at: Date.now(),
    });
    expect(result !== null && result.outcome === 'blocked', 'expected blocked, got: ' + JSON.stringify(result)).toBe(true);
    if (result !== null && result.outcome === 'blocked') {
      expect(result.code).toBe('HALT');
      expect(result.field).toBe('scope');
    }
  });

  test('a HALT: on line 2 after a Log: <path> line blocks HALT, as recheck builds it (criterion 2)', () => {
    const logRel = writeLog('halt-line2', 'ok');
    const result = completeDispatchResult(null, {
      skillName: SKILL,
      argsPath: '',
      handoff: handoffFor(logRel),
      terminalEvidence: 'Log: ' + logRel + '\nHALT: MISSING_INPUT: [scope]',
      opened_at: Date.now(),
    });
    expect(result !== null && result.outcome === 'blocked', 'expected blocked, got: ' + JSON.stringify(result)).toBe(true);
    if (result !== null && result.outcome === 'blocked') {
      expect(result.code).toBe('HALT');
      expect(result.field).toBe('scope');
    }
  });

  test('a fork handback of HALT: then status: failed blocks HALT, not STATUS_FAILED (criterion 2)', () => {
    const logRel = writeLog('halt-handback', 'ok');
    const result = completeDispatchResult(null, {
      skillName: SKILL,
      argsPath: '',
      handoff: handoffFor(logRel),
      terminalEvidence: 'HALT: PROVIDER_OUTAGE\nstatus: failed',
      opened_at: Date.now(),
    });
    expect(result !== null && result.outcome === 'blocked', 'expected blocked, got: ' + JSON.stringify(result)).toBe(true);
    if (result !== null && result.outcome === 'blocked') {
      expect(result.code).toBe('HALT');
    }
  });

  test('a whole status: failed line blocks STATUS_FAILED (criterion 2)', () => {
    const logRel = writeLog('status-failed', 'ok');
    const result = completeDispatchResult(null, {
      skillName: SKILL,
      argsPath: '',
      handoff: handoffFor(logRel),
      terminalEvidence: 'worker ended\nstatus: failed',
      opened_at: Date.now(),
    });
    expect(result !== null && result.outcome === 'blocked', 'expected blocked, got: ' + JSON.stringify(result)).toBe(true);
    if (result !== null && result.outcome === 'blocked') {
      expect(result.code).toBe('STATUS_FAILED');
    }
  });

  test('a HALT: reply with no log path blocks HALT, not NO_LOG (criterion 2)', () => {
    const result = completeDispatchResult(null, {
      skillName: SKILL,
      argsPath: '',
      handoff: null,
      terminalEvidence: 'HALT: PROVIDER_OUTAGE',
      opened_at: Date.now(),
    });
    expect(result !== null && result.outcome === 'blocked', 'expected blocked, got: ' + JSON.stringify(result)).toBe(true);
    if (result !== null && result.outcome === 'blocked') {
      expect(result.code).toBe('HALT');
    }
  });

  test('HALT: MISSING_INPUT units with no brackets blocks HALT with a null field (criterion 2)', () => {
    const logRel = writeLog('halt-nobrackets', 'ok');
    const result = completeDispatchResult(null, {
      skillName: SKILL,
      argsPath: '',
      handoff: handoffFor(logRel),
      terminalEvidence: 'HALT: MISSING_INPUT units',
      opened_at: Date.now(),
    });
    expect(result !== null && result.outcome === 'blocked', 'expected blocked, got: ' + JSON.stringify(result)).toBe(true);
    if (result !== null && result.outcome === 'blocked') {
      expect(result.code).toBe('HALT');
      expect(result.field).toBe(null);
    }
  });
});

// ---------------------------------------------------------------------------
// Criteria 1 + 2: batch-lane repair boundary (real CLIs in a scratch repo)
// ---------------------------------------------------------------------------

describe('criteria 1+2: batch-lane repair gate-log boundary', () => {
  const scratch = createScratchRepo('gate-repair-verdict-');
  const fixtureRoot = path.join(scratch.root, '.temp/gate-repair-verdict-test');
  const OBJECTIVE = 'Repair the failed units.\n';

  afterAll(() => scratch.cleanup());

  interface RunResult { code: number; stdout: string; stderr: string }
  const run = (cmd: string[]): RunResult => {
    const proc = Bun.spawnSync(cmd, { cwd: scratch.root, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, CLAUDE_PROJECT_DIR: scratch.root } });
    return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
  };
  const writeFixture = (rel: string, content: string): string => {
    const file = path.join(fixtureRoot, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    return file;
  };
  const rel = (p: string): string => path.relative(scratch.root, p);
  const rootRef = (relPath: string): string => '/' + path.relative(scratch.root, path.join(fixtureRoot, relPath));
  const emittedIn = (dir: string): string[] =>
    fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];

  let seq = 0;
  const gateHandoff = (id: string, logPath: string): string => {
    seq += 1;
    return writeFixture('handoffs/gate-' + seq + '.json', JSON.stringify({ id, outputs: { log_path: logPath } }));
  };
  // gateRunDir resolves the handoff's '/.temp/...' refs through repo-paths:
  // pin the scratch root in-process so receipts land where the spawned
  // repair (CLAUDE_PROJECT_DIR=scratch.root) will look for them.
  const boundRunDir = (handoffFile: string): string => {
    const handoff = JSON.parse(fs.readFileSync(handoffFile, 'utf8')) as GateHandoffLike;
    resetRepoRootCache();
    setRepoRootOverride(scratch.root);
    try {
      return gateRunDir(handoff);
    } finally {
      resetRepoRootCache();
    }
  };
  const boundRepairs = (handoffFile: string, doc: Record<string, unknown>): string => {
    seq += 1;
    const dir = boundRunDir(handoffFile);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'repairs-' + seq + '.json');
    fs.writeFileSync(file, JSON.stringify(doc, null, 2) + '\n');
    return file;
  };
  const runRepair = (envFile: string, handoffFile: string, dir: string, phase: string, skill: string): RunResult => {
    writeFixture('parent.json', JSON.stringify({
      '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
      blueprint: 'bp-grv', phase,
      inputs: {}, outputs: { log_path: '/.temp/gate-repair-verdict-test/parent.md' },
    }, null, 2) + '\n');
    return run(['bun', batchLane, 'repair', rel(envFile), rel(dir), 'grv', '1',
      rel(path.join(fixtureRoot, 'objective.txt')), '.spec/testing/logs/' + skill, rel(path.join(fixtureRoot, 'parent.json')), skill, rel(handoffFile)]);
  };

  fs.rmSync(fixtureRoot, { recursive: true, force: true });
  fs.mkdirSync(fixtureRoot, { recursive: true });
  writeFixture('objective.txt', OBJECTIVE);
  // Stub read files the repair skills' batch.reads.repair keys point at.
  for (const stub of ['reads/tokens.yaml', 'reads/content.md', 'reads/ia.yaml', 'reads/component-map.json', 'reads/wireframe.json', 'reads/photo-map.json', 'reads/README.md']) {
    writeFixture(stub, '# stub\n');
  }
  // The gate log shape the updated subroutines describe: DONE facts, no HALT,
  // a VALIDATION_FAIL verdict line beside the findings/repairs paths.
  const completedFailLog = '---\nskill: test-audit-design-impeccable\nresult: DONE\nstatus: success\ncoverage: complete\n---\n\n# gate run\n\nVALIDATION_FAIL: anti-ai-design-smell\n\n- findings.json\n- repairs.json\n';

  // Passthrough keys each repair skill's batch.reads.repair declares.
  const ROUTES: { route: string; kind: string; phase: string; skill: string; finding: Record<string, unknown> }[] = [
    {
      route: 'mockups-impeccable-audit', kind: 'functional', phase: 'mockups-impeccable-audit', skill: 'design-variant-batch',
      finding: { tokens_path: rootRef('reads/tokens.yaml'), content_files: [rootRef('reads/content.md')], ia_path: rootRef('reads/ia.yaml') },
    },
    {
      route: 'composition-maps-impeccable-audit', kind: 'missing_slots', phase: 'composition-maps-impeccable-audit', skill: 'design-compose-batch',
      finding: { content_files: [rootRef('reads/content.md')], component_map_path: rootRef('reads/component-map.json'), tokens_path: rootRef('reads/tokens.yaml'), wireframe_path: rootRef('reads/wireframe.json'), photo_map_path: rootRef('reads/photo-map.json'), photo_notes_path: rootRef('reads/README.md'), source_paths: [rootRef('reads/photo-map.json'), rootRef('reads/README.md')] },
    },
  ];

  for (const [i, { route, kind, phase, skill, finding }] of ROUTES.entries()) {
    test('completed-review fail log accepted; repair emits ' + route + ' handoffs (criterion 1)', () => {
      const logRel = 'logs/complete-fail-' + route + '.md';
      writeFixture(logRel, completedFailLog);
      const log = rootRef(logRel);
      const outDir = 'out-' + route;
      writeFixture(outDir + '/u.md', '# failing unit on disk\n');
      writeFixture('specs/spec-' + route + '.md', '# spec\n');
      const handoffFile = gateHandoff('gate-' + route, log);
      const findingsFile = writeFixture('findings-' + route + '.json', JSON.stringify({
        gate_handoff_id: 'gate-' + route,
        blueprint: 'bp-grv',
        route,
        phase,
        output_dir: rootRef(outDir),
        units_per_batch: 1,
        verdict: 'fail',
        findings: [{ unit_id: 'u-' + i, kind, path: 'u.md', spec_path: rootRef('specs/spec-' + route + '.md'), items: [kind + ' item'], ...finding }],
      }, null, 2) + '\n');
      const runDirAbs = boundRunDir(handoffFile);
      const emit = run(['bun', gateRepairs, 'emit', rel(findingsFile), rel(path.join(runDirAbs, 'repairs.json'))]);
      expect(emit.code === 0, 'emit exited ' + emit.code + ': ' + emit.stderr).toBe(true);

      const dir = path.join(fixtureRoot, 'handoffs-' + route);
      const r = runRepair(path.join(runDirAbs, 'repairs.json'), handoffFile, dir, phase, skill);
      expect(r.code === 0, 'repair must accept a completed fail log, got ' + r.code + ': ' + r.stderr).toBe(true);
      const handoffs = emittedIn(dir);
      expect(handoffs.length, 'repair must emit handoffs, got: ' + handoffs.join(', ')).toBeGreaterThan(0);
      for (const file of handoffs) {
        const h = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')) as { work?: { items?: { repair?: { kind?: string }; spec_path?: string }[] } };
        for (const item of h.work?.items ?? []) {
          expect(item.repair?.kind, 'repair unit kind for ' + route).toBe(kind);
        }
      }
    });
  }

  test('a gate log ending in a kept HALT line is refused (criterion 2)', () => {
    writeFixture('logs/halted.md', '---\nskill: test-audit-design-impeccable\nresult: DONE\nstatus: success\ncoverage: complete\n---\n\n# gate run\n\nHALT: VARIANTS_CONVERGED\n');
    const handoffFile = gateHandoff('gate-halted-grv', rootRef('logs/halted.md'));
    const env = boundRepairs(handoffFile, {
      blueprint: 'bp', output_dir: rootRef('out-halt'), gate_handoff_id: 'gate-halted-grv',
      repairs: [{ unit_id: 'u', kind: 'functional', path: 'u.md', spec_path: rootRef('specs/spec-mockups-impeccable-audit.md'), items: ['x'] }],
    });
    const dir = path.join(fixtureRoot, 'handoffs-halted-grv');
    const r = runRepair(env, handoffFile, dir, 'mockups-impeccable-audit', 'design-variant-batch');
    expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
    expect(r.stderr.includes('GATE_LOG_HALTED:' + rootRef('logs/halted.md')), 'stderr must name the log path: ' + r.stderr).toBe(true);
    expect(emittedIn(dir).length === 0, 'no handoff may exist').toBe(true);
  });
});
