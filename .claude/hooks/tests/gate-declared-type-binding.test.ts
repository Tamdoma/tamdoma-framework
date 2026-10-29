/**
 * gate-declared-type-binding Test (declared-type-binding brief)
 *
 * Declared-type binding in runVerificationGates / resolveGateArg:
 * - C1: the real arch-create-analytics-config `analytics-apply-output` gate
 *   receives the absolute repo path for ${deliverable_dir} whether the handoff
 *   carries '/.spec/...' or '.spec/...', so a deliverable directory holding a
 *   valid analytics-apply-branch.json passes (#181 repro);
 * - C2: a suffixed placeholder such as ${deliverable_dir}/tokens.yaml resolves
 *   to the absolute path of that file and a literal argv neighbour reaches the
 *   script unchanged;
 * - C3: evidence.path binds through the same declared-type resolution as a
 *   script arg carrying the same key;
 * - C4: a string-typed key reaches the script unchanged, while an undeclared
 *   key and a declared key with no type each fail GATE_INPUT_UNBOUND naming
 *   the reason and launch no script.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache } from '../infrastructure/paths';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { invalidateCache as invalidateSkillCache } from '../infrastructure/skill-registry';
import { executeVerificationGates } from '../infrastructure/verification-gates';
import {
  getPendingVerificationGate,
  mutateHookStateStrict,
  readHookState
} from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { completeDispatch } from '../posttool/skill-completion';
import type { ParsedHandoff } from '../types';

const SOURCE_ROOT = process.cwd();
const REAL_SKILL = 'arch-create-analytics-config';
const FIXTURE_SKILL = 'test-declared-binding';
const NL = String.fromCharCode(10);

const GATE_SCRIPT = [
  "import * as fs from 'fs';",
  "import * as path from 'path';",
  "const dir = process.env.GATE_MARK_DIR;",
  "if (dir) {",
  "  fs.mkdirSync(dir, { recursive: true });",
  "  const id = path.basename(__filename).replace(/\\.ts$/, '');",
  "  fs.writeFileSync(path.join(dir, id + '.txt'), process.argv.slice(2).join(' '));",
  "}",
  "process.exit(0);",
  ''
].join(NL);

let project: TempProjectRoot;
let markDir = '';
let specRoot = '';
let fixtureSkillDir = '';
let previousCwd = '';

function writeSuccessLog(skill: string, logPath: string): void {
  const absolute = path.join(project.root, logPath.replace(/^\/+/, ''));
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(
    absolute,
    ['---', 'skill: ' + skill, 'status: success', '---', '', '# Execution Log', '', '## Summary', '', 'Did the thing.', '', 'Coverage: complete', ''].join(NL)
  );
}

function seedDispatch(skill: string, label: string): SkillDispatch {
  const handoffPath = '.spec/orchestrator/handoffs/declared-' + label + '.json';
  const logPath = '.spec/testing/logs/' + skill + '/declared-' + label + '.md';
  const dispatch: SkillDispatch = {
    session_id: 'sess-gate-declared',
    tool_use_id: 'tu-' + label,
    skill,
    handoff_path: handoffPath,
    log_path: logPath,
    window_key: normalizeRepoRelative(handoffPath),
    opened_at: Date.now()
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[dispatch.window_key] = dispatch;
  });
  return dispatch;
}

function runCompletion(skill: string, dispatch: SkillDispatch, handoff: ParsedHandoff): void {
  writeSuccessLog(skill, dispatch.log_path);
  // Gate execution left the completer (consume-only semantics): execute
  // under this dispatch's attempt identity, then the completer consumes
  // the recorded runs.
  executeVerificationGates({
    skillName: skill,
    handoff,
    phase: typeof handoff.phase === 'string' ? handoff.phase : 'direct-mode',
    attempt: { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at }
  });
  completeDispatch(dispatch, { skillName: skill, argsPath: dispatch.handoff_path, handoff });
}

function pendingGateOutput(): string {
  return getPendingVerificationGate()?.output ?? '';
}

function marker(gate: string): string | null {
  const markerPath = path.join(markDir, gate + '.txt');
  return fs.existsSync(markerPath) ? fs.readFileSync(markerPath, 'utf8') : null;
}

function writeFixtureGates(gates: Array<Record<string, unknown>>): void {
  for (const gate of gates) {
    const script = gate.script;
    if (typeof script === 'string' && script.endsWith('.ts')) {
      const scriptPath = path.join(fixtureSkillDir, script);
      if (!fs.existsSync(scriptPath)) {
        fs.mkdirSync(path.dirname(scriptPath), { recursive: true });
        fs.writeFileSync(scriptPath, GATE_SCRIPT);
      }
    }
  }
  fs.writeFileSync(
    path.join(fixtureSkillDir, 'verification-gates.json'),
    JSON.stringify({ $schema: 'verification-gates-v1', skill: FIXTURE_SKILL, gates }, null, 2)
  );
}

function declaredHandoff(logPath: string, extras: { inputs?: Record<string, string>; outputs?: Record<string, unknown> } = {}): ParsedHandoff {
  return {
    id: 'handoff-declared',
    skill: FIXTURE_SKILL,
    mode: 'direct',
    phase: 'bind-phase',
    inputs: { token: 'bound-token', ...extras.inputs },
    outputs: {
      log_path: logPath,
      deliverable_dir: '/.spec/testing/deliv',
      ...extras.outputs
    }
  };
}

beforeAll(() => {
  project = createTempProjectRoot('gate-declared-binding-');
  previousCwd = process.cwd();
  specRoot = path.join(project.root, '.spec');

  // Real-skill fixture: copy the whole arch-create-analytics-config directory
  // so SKILL.md inputs, every subroutine declaration and the real gate
  // scripts all resolve against the fixture root exactly as in production.
  const realSkillTarget = path.join(project.root, '.claude', 'skills', REAL_SKILL);
  fs.mkdirSync(path.dirname(realSkillTarget), { recursive: true });
  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'skills', REAL_SKILL), realSkillTarget, { recursive: true });
  // verify-analytics-apply.js requires js-yaml; expose the repo install.
  fs.symlinkSync(path.join(SOURCE_ROOT, 'node_modules'), path.join(project.root, 'node_modules'), 'junction');

  // Fixture skill declaring token/project_path inputs and, through a
  // subroutine outputs block, the deliverable_dir and log_path output types.
  fixtureSkillDir = path.join(project.root, '.claude', 'skills', FIXTURE_SKILL);
  fs.mkdirSync(fixtureSkillDir, { recursive: true });
  fs.writeFileSync(
    path.join(fixtureSkillDir, 'SKILL.md'),
    [
      '---',
      'name: ' + FIXTURE_SKILL,
      'version: "1.0.0"',
      'description: "Fixture skill for declared-type gate binding"',
      'argument-kind: handoff',
      'output-type: log',
      'inputs:',
      '  optional:',
      '    - key: token',
      '      type: string',
      '    - key: project_path',
      '      type: path',
      '    - key: untyped_key',
      '      description: "Declared with no type field"',
      '---',
      '',
      '# ' + FIXTURE_SKILL,
      ''
    ].join(NL)
  );
  fs.mkdirSync(path.join(fixtureSkillDir, 'subroutines', 'prep'), { recursive: true });
  fs.writeFileSync(
    path.join(fixtureSkillDir, 'subroutines', 'prep', 'declare.md'),
    [
      '---',
      'name: prep/declare',
      'parent_skill: ' + FIXTURE_SKILL,
      'description: "Declares the handoff output keys this skill produces"',
      'outputs:',
      '  - key: deliverable_dir',
      '    type: path',
      '  - key: log_path',
      '    type: path',
      '---',
      '',
      '# prep/declare',
      ''
    ].join(NL)
  );

  markDir = path.join(project.root, '.temp', 'gate-marks');
  process.env.GATE_MARK_DIR = markDir;
  process.chdir(project.root);
  resetWorkspaceCache();
  // Bind this file's root: a prior file's cached root/registry would
  // otherwise resolve skills against a deleted temp root.
  resetRepoRootCache();
  invalidateSkillCache();
});

afterAll(() => {
  delete process.env.GATE_MARK_DIR;
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

beforeEach(() => {
  resetHookState();
  fs.rmSync(markDir, { recursive: true, force: true });
});

describe('real arch-create-analytics-config gate', () => {
  function writeDeclinedDeliverable(deliverableDirAbs: string): void {
    fs.mkdirSync(deliverableDirAbs, { recursive: true });
    fs.writeFileSync(
      path.join(deliverableDirAbs, 'analytics-apply-branch.json'),
      JSON.stringify({ decision: 'declined' }, null, 2)
    );
    fs.writeFileSync(
      path.join(deliverableDirAbs, 'analytics-config.yaml'),
      'container:' + NL + '  type: ga4-direct' + NL
    );
  }

  test('analytics-apply-output passes when the handoff carries the repo-rooted /.spec deliverable dir', () => {
    const deliverableAbs = path.join(specRoot, 'testing', 'deliv');
    writeDeclinedDeliverable(deliverableAbs);
    const dispatch = seedDispatch(REAL_SKILL, 'rooted');

    runCompletion(REAL_SKILL, dispatch, {
      id: 'handoff-rooted',
      skill: REAL_SKILL,
      mode: 'direct',
      phase: 'analytics-apply-execute',
      inputs: {},
      outputs: { log_path: dispatch.log_path, deliverable_dir: '/.spec/testing/deliv' }
    });

    expect(getPendingVerificationGate()).toBeNull();
    expect(readHookState(true).skill_dispatches?.[dispatch.window_key]?.failure_evidence).toBeUndefined();
  });

  test('analytics-apply-output passes when the handoff carries the dot-prefixed .spec deliverable dir', () => {
    const deliverableAbs = path.join(specRoot, 'testing', 'deliv');
    writeDeclinedDeliverable(deliverableAbs);
    const dispatch = seedDispatch(REAL_SKILL, 'dotted');

    runCompletion(REAL_SKILL, dispatch, {
      id: 'handoff-dotted',
      skill: REAL_SKILL,
      mode: 'direct',
      phase: 'analytics-apply-execute',
      inputs: {},
      outputs: { log_path: dispatch.log_path, deliverable_dir: '.spec/testing/deliv' }
    });

    expect(getPendingVerificationGate()).toBeNull();
    expect(readHookState(true).skill_dispatches?.[dispatch.window_key]?.failure_evidence).toBeUndefined();
  });

  test('analytics-apply-output still fails ANALYTICS_APPLY_BRANCH_MISSING against the resolved absolute dir', () => {
    const emptyAbs = path.join(specRoot, 'testing', 'empty');
    fs.mkdirSync(emptyAbs, { recursive: true });
    const dispatch = seedDispatch(REAL_SKILL, 'empty');

    runCompletion(REAL_SKILL, dispatch, {
      id: 'handoff-empty',
      skill: REAL_SKILL,
      mode: 'direct',
      phase: 'analytics-apply-execute',
      inputs: {},
      outputs: { log_path: dispatch.log_path, deliverable_dir: '.spec/testing/empty' }
    });

    const output = pendingGateOutput();
    expect(output).toContain('ANALYTICS_APPLY_BRANCH_MISSING');
    expect(output).toContain(emptyAbs);
  });
});

describe('declared-type binding on a fixture skill', () => {
  test('suffixed placeholder resolves the file path and a literal argv neighbour is unchanged', () => {
    writeFixtureGates([
      { id: 'echo-suffix', type: 'script', script: 'scripts/echo-suffix.ts', blocking: true, phases: ['bind-phase'], args: ['${deliverable_dir}/tokens.yaml', 'indexability.yaml'] }
    ]);
    const dispatch = seedDispatch(FIXTURE_SKILL, 'suffix');

    runCompletion(FIXTURE_SKILL, dispatch, declaredHandoff(dispatch.log_path));

    expect(marker('echo-suffix')).toBe(path.join(specRoot, 'testing', 'deliv', 'tokens.yaml') + ' indexability.yaml');
    expect(getPendingVerificationGate()).toBeNull();
  });

  test('evidence.path resolves to the same absolute path a script arg receives', () => {
    const proofAbs = path.join(specRoot, 'testing', 'deliv', 'proof.md');
    fs.mkdirSync(path.dirname(proofAbs), { recursive: true });
    fs.writeFileSync(proofAbs, 'proof: done' + NL);
    writeFixtureGates([
      { id: 'evidence-same', type: 'evidence', blocking: true, phases: ['bind-phase'], evidence: { path: '${deliverable_dir}/proof.md', mustContain: ['done'] } },
      { id: 'echo-same', type: 'script', script: 'scripts/echo-same.ts', blocking: true, phases: ['bind-phase'], args: ['${deliverable_dir}/proof.md'] }
    ]);
    const dispatch = seedDispatch(FIXTURE_SKILL, 'same');

    runCompletion(FIXTURE_SKILL, dispatch, declaredHandoff(dispatch.log_path));

    expect(marker('echo-same')).toBe(proofAbs);
    expect(getPendingVerificationGate()).toBeNull();
  });

  test('a string-typed key reaches the script unchanged', () => {
    writeFixtureGates([
      { id: 'echo-string', type: 'script', script: 'scripts/echo-string.ts', blocking: true, phases: ['bind-phase'], args: ['${token}'] }
    ]);
    const dispatch = seedDispatch(FIXTURE_SKILL, 'string');

    runCompletion(FIXTURE_SKILL, dispatch, declaredHandoff(dispatch.log_path));

    expect(marker('echo-string')).toBe('bound-token');
    expect(getPendingVerificationGate()).toBeNull();
  });

  test('an undeclared key fails GATE_INPUT_UNBOUND naming the key as undeclared and launches nothing', () => {
    writeFixtureGates([
      { id: 'echo-ghost', type: 'script', script: 'scripts/echo-ghost.ts', blocking: true, phases: ['bind-phase'], args: ['${ghost_key}'] }
    ]);
    const dispatch = seedDispatch(FIXTURE_SKILL, 'ghost');

    runCompletion(FIXTURE_SKILL, dispatch, declaredHandoff(dispatch.log_path));

    const output = pendingGateOutput();
    expect(output).toContain('GATE_INPUT_UNBOUND');
    expect(output).toContain('echo-ghost');
    expect(output).toContain('ghost_key');
    expect(output).toContain('undeclared');
    expect(marker('echo-ghost')).toBeNull();
  });

  test('a declared key with no type fails GATE_INPUT_UNBOUND naming it untyped and launches nothing', () => {
    writeFixtureGates([
      { id: 'echo-untyped', type: 'script', script: 'scripts/echo-untyped.ts', blocking: true, phases: ['bind-phase'], args: ['${untyped_key}'] }
    ]);
    const dispatch = seedDispatch(FIXTURE_SKILL, 'untyped');

    runCompletion(FIXTURE_SKILL, dispatch, declaredHandoff(dispatch.log_path, { inputs: { untyped_key: 'carried-value' } }));

    const output = pendingGateOutput();
    expect(output).toContain('GATE_INPUT_UNBOUND');
    expect(output).toContain('echo-untyped');
    expect(output).toContain('untyped_key');
    expect(output).toContain('untyped');
    expect(marker('echo-untyped')).toBeNull();
  });
});
