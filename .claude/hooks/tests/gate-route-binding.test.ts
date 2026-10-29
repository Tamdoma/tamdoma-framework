/**
 * gate-route-binding Test (gate-route-binding brief 3)
 *
 * Route-bound verification gates in runVerificationGates:
 * - a gate with routes: [...] launches iff the completion's resolved route is
 *   in the list, where resolution mirrors buildContext (blueprint phase route
 *   via resolveHandoffPhaseDetailed, then handoff.route, phase route);
 * - undeclared route names fail closed GATE_ROUTE_UNDECLARED before matching;
 * - unresolvable routes fail closed GATE_ROUTE_UNRESOLVED;
 * - every ${key} arg must bind non-empty (inputs, outputs, dist_root) or the
 *   gate fails GATE_INPUT_UNBOUND pre-launch;
 * - ${dist_root} binds only this dispatch's published build record
 *   (.build-published.json via readPublishedBuild), never handoff.inputs;
 * - enabled: false skips before binding checks; routes+phases together is
 *   GATE_BINDING_CONFLICT; legacy phases matching is unchanged.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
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
const SESSION = 'sess-gate-route';
const SKILL = 'test-gate-worker';
const REPAIR_SKILL = 'test-repair-batch';
const BLUEPRINT = 'test-bp';
// Dispatches are pruned an hour after opened_at, so seeds must stay near now;
// dist_root records anchor to each test's openedAt.
const OPENED_LAG_MS = 5_000;

let project: TempProjectRoot;
let markDir = '';
let skillDir = '';
let repairDir = '';
let previousCwd = '';

const NL = String.fromCharCode(10);
const GATE_SCRIPT = [
  "import * as fs from 'fs';",
  "import * as path from 'path';",
  "const dir = process.env.GATE_MARK_DIR;",
  "if (dir) {",
  "  fs.mkdirSync(dir, { recursive: true });",
  "  const id = path.basename(__filename).replace(/\.ts$/, '');",
  "  fs.writeFileSync(path.join(dir, id + '.txt'), process.argv.slice(2).join(' '));",
  "  fs.appendFileSync(path.join(dir, 'order.log'), id + String.fromCharCode(10));",
  "}",
  "process.exit(0);",
  ''
].join(NL);

function writeGates(gates: Array<Record<string, unknown>>, dir: string = skillDir, skill: string = SKILL): void {
  for (const gate of gates) {
    const script = gate.script;
    if (typeof script === 'string' && script.endsWith('.ts')) {
      const scriptPath = path.join(dir, script);
      if (!fs.existsSync(scriptPath)) {
        fs.mkdirSync(path.dirname(scriptPath), { recursive: true });
        fs.writeFileSync(scriptPath, GATE_SCRIPT);
      }
    }
  }
  fs.writeFileSync(
    path.join(dir, 'verification-gates.json'),
    JSON.stringify({ $schema: 'verification-gates-v1', skill, gates }, null, 2)
  );
}

function marker(gate: string): string | null {
  const markerPath = path.join(markDir, gate + '.txt');
  return fs.existsSync(markerPath) ? fs.readFileSync(markerPath, 'utf8') : null;
}

function runOrder(): string[] {
  const orderPath = path.join(markDir, 'order.log');
  return fs.existsSync(orderPath)
    ? fs.readFileSync(orderPath, 'utf8').split(NL).filter((line) => line !== '')
    : [];
}

function pendingGateOutput(): string | null {
  return getPendingVerificationGate()?.output ?? null;
}

function writeBlueprintState(phase: string): void {
  const index = ['build-phase', 'edit-phase', 'noroute-phase', 'batch-phase', 'gate-phase'].indexOf(phase);
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'state.md')), { recursive: true });
  fs.writeFileSync(
    specPath('orchestrator', 'state.md'),
    ['---', 'mode: blueprint', 'blueprint: ' + BLUEPRINT, 'workflow_state: ready', 'phase: ' + phase, 'current_phase_index: ' + Math.max(index, 0), 'phase_entered_at: 1', 'blueprint_bindings: {}', 'selected_extension_ids: []', '---', '', '# state', ''].join(NL)
  );
}

function writeSuccessLog(logPath: string): void {
  writeSuccessLogFor(logPath, SKILL);
}

function writeSuccessLogFor(logPath: string, skill: string): void {
  const absolute = path.join(project.root, logPath.replace(/^\/+/, ''));
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(
    absolute,
    ['---', 'skill: ' + skill, 'status: success', '---', '', '# Execution Log', '', '## Summary', '', 'Did the thing.', '', 'Coverage: complete', ''].join(NL)
  );
}

function seedDispatch(label: string, openedAt: number = Date.now(), skill: string = SKILL): SkillDispatch {
  const handoffPath = '.spec/orchestrator/handoffs/gate-' + label + '.json';
  const logPath = '.spec/testing/logs/' + skill + '/gate-' + label + '.md';
  const dispatch: SkillDispatch = {
    session_id: SESSION,
    tool_use_id: 'tu-' + label,
    skill: skill,
    handoff_path: handoffPath,
    log_path: logPath,
    window_key: normalizeRepoRelative(handoffPath),
    opened_at: openedAt,
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[dispatch.window_key] = dispatch;
  });
  return dispatch;
}

function blueprintHandoff(logPath: string, phase: string, extras: Record<string, unknown> = {}): ParsedHandoff {
  return {
    id: 'handoff-bp-' + phase,
    skill: SKILL,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase,
    inputs: { token: 'bound-token' },
    outputs: { log_path: logPath, deliverable_dir: '.spec/testing/deliv' },
    ...extras,
  };
}

function directHandoff(logPath: string, route?: string, inputs: Record<string, string> = {}): ParsedHandoff {
  const handoff: ParsedHandoff = {
    id: 'handoff-direct',
    skill: SKILL,
    mode: 'direct',
    inputs: { token: 'bound-token', ...inputs },
    outputs: { log_path: logPath, deliverable_dir: '.spec/testing/deliv' },
  };
  if (route !== undefined) handoff.route = route;
  return handoff;
}

function runCompletion(dispatch: SkillDispatch, handoff: ParsedHandoff): void {
  writeSuccessLogFor(dispatch.log_path, dispatch.skill);
  // Gate execution left the completer (consume-only semantics): execute
  // under this dispatch's attempt identity first; an applicability error
  // returns without writing, and the completer's consume derives the same
  // fail-closed finding it always did.
  executeVerificationGates({
    skillName: dispatch.skill,
    handoff,
    phase: typeof handoff.phase === 'string' ? handoff.phase : 'direct-mode',
    attempt: { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at }
  });
  completeDispatch(dispatch, { skillName: dispatch.skill, argsPath: dispatch.handoff_path, handoff });
}

function blueprintHandoffFor(skill: string, logPath: string, phase: string, extras: Record<string, unknown> = {}): ParsedHandoff {
  return { ...blueprintHandoff(logPath, phase, extras), skill };
}

function seedPublishedBuild(label: string, builtAt: string): { projectPath: string; builtRoot: string } {
  const projectPath = path.join(project.root, 'site-' + label);
  const builtRoot = path.join(projectPath, 'dist');
  fs.mkdirSync(builtRoot, { recursive: true });
  const record = {
    site: 'https://example.com',
    base: '/',
    built_root: builtRoot,
    build_id: 'build-' + label,
    built_at: builtAt,
    routes: ['/']
  };
  fs.writeFileSync(path.join(projectPath, '.build-published.json'), JSON.stringify(record, null, 2));
  fs.writeFileSync(path.join(builtRoot, '.build-origin.json'), JSON.stringify(record, null, 2));
  fs.writeFileSync(path.join(builtRoot, 'index.html'), '<html></html>');
  return { projectPath, builtRoot };
}

beforeAll(() => {
  project = createTempProjectRoot('gate-route-binding-');
  resetWorkspaceCache();
  // skill.path is repo-relative; gate lookup resolves it against cwd.
  previousCwd = process.cwd();

  skillDir = path.join(project.root, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    ['---', 'name: ' + SKILL, 'version: "1.0.0"', 'description: "Fixture skill for route-bound gates"', 'argument-kind: handoff', 'output-type: log', 'inputs:', '  optional:', '    - key: token', '      type: string', '    - key: project_path', '      type: path', 'routes:', '  build:', '    - phases/build', '  source-only:', '    - phases/edit', '---', '', '# ' + SKILL, ''].join(NL)
  );
  fs.mkdirSync(path.join(skillDir, 'phases'), { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'phases', 'build.md'), '# build subroutine' + NL);
  fs.writeFileSync(path.join(skillDir, 'phases', 'edit.md'), '# edit subroutine' + NL);
  // Gate keys carried in handoff.outputs declare their type through a
  // subroutine outputs block, matching the real skills' declaration home.
  fs.mkdirSync(path.join(skillDir, 'subroutines', 'prep'), { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'subroutines', 'prep', 'declare.md'),
    ['---', 'name: prep/declare', 'parent_skill: ' + SKILL, 'description: "Declares the handoff output keys this skill produces"', 'outputs:', '  - key: deliverable_dir', '    type: path', '  - key: log_path', '    type: path', '---', '', '# prep/declare', ''].join(NL)
  );

  // A batch skill that also declares routes so route-bound gates can target it:
  // the gate-phase route still belongs to SKILL alone.
  repairDir = path.join(project.root, '.claude', 'skills', REPAIR_SKILL);
  fs.mkdirSync(repairDir, { recursive: true });
  fs.writeFileSync(
    path.join(repairDir, 'SKILL.md'),
    ['---', 'name: ' + REPAIR_SKILL, 'version: "1.0.0"', 'description: "Fixture batch repair skill"', 'argument-kind: handoff', 'output-type: log', 'batch:', '  units: {}', '  repairs: {}', 'routes:', '  build:', '    - phases/build', '---', '', '# ' + REPAIR_SKILL, ''].join(NL)
  );
  fs.mkdirSync(path.join(repairDir, 'phases'), { recursive: true });
  fs.writeFileSync(path.join(repairDir, 'phases', 'build.md'), '# build subroutine' + NL);

  // The hook loads readPublishedBuild through resolveInRepo, so the CJS module
  // must exist at the same relative path inside the fixture root.
  const distDirTarget = path.join(project.root, '.claude', 'skills', 'dev-build-astro', 'scripts', 'lib', 'dist-dir.js');
  fs.mkdirSync(path.dirname(distDirTarget), { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'lib', 'dist-dir.js'),
    distDirTarget
  );

  const pkgDir = path.join(project.root, '.claude', 'workspaces', 'global');
  fs.mkdirSync(path.join(pkgDir, 'blueprints'), { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'manifest.yaml'),
    ['name: global', 'scope: global', 'default_planning_root: .spec/workspaces/global/', ''].join(NL)
  );
  fs.writeFileSync(
    path.join(pkgDir, 'blueprints', BLUEPRINT + '.md'),
    ['---', 'name: ' + BLUEPRINT, 'version: "1.0.0"', 'type: blueprint', 'workspace_package: global', 'workspace_scope: global', 'artifact_root: test-bp/', 'planning_root: .spec/workspaces/global/', 'phases:', '  - name: build-phase', '    skill: ' + SKILL, '    checkpoint: false', '    route: build', '  - name: edit-phase', '    skill: ' + SKILL, '    checkpoint: false', '    route: source-only', '  - name: noroute-phase', '    skill: ' + SKILL, '    checkpoint: false', '  - name: batch-phase', '    skill: ' + REPAIR_SKILL, '    checkpoint: false', '  - name: gate-phase', '    skill: ' + SKILL, '    checkpoint: false', '    route: build', '    repairs_with: ' + REPAIR_SKILL, '---', '', '# test-bp', ''].join(NL)
  );

  markDir = path.join(project.root, '.temp', 'gate-marks');
  process.env.GATE_MARK_DIR = markDir;

  process.chdir(project.root);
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
  fs.rmSync(specPath('orchestrator', 'effort-evidence.jsonl'), { force: true });
  fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
});

describe('route-bound verification gates', () => {
  test('blueprint phase route runs bound gates in file order with resolved argv', () => {
    writeBlueprintState('build-phase');
    writeGates([
      { id: 'echo-a', type: 'script', script: 'scripts/echo-a.ts', blocking: true, routes: ['build'], args: ['${log_path}', 'alpha'] },
      { id: 'echo-b', type: 'script', script: 'scripts/echo-b.ts', blocking: true, routes: ['build'], args: ['${token}', '${deliverable_dir}'] },
      { id: 'echo-c', type: 'script', script: 'scripts/echo-c.ts', blocking: true, routes: ['source-only'] }
    ]);
    const dispatch = seedDispatch('bp-build');

    runCompletion(dispatch, blueprintHandoff(dispatch.log_path, 'build-phase'));

    expect(runOrder()).toEqual(['echo-a', 'echo-b']);
    expect(marker('echo-a')).toBe(path.join(project.root, dispatch.log_path) + ' alpha');
    expect(marker('echo-b')).toBe('bound-token ' + path.join(project.root, '.spec/testing/deliv'));
    expect(marker('echo-c')).toBeNull();
    expect(getPendingVerificationGate()).toBeNull();
    expect(readHookState(true).skill_dispatches?.[dispatch.window_key]?.failure_evidence).toBeUndefined();
  });

  test('direct handoff route selects the same bound gates', () => {
    writeGates([
      { id: 'echo-a', type: 'script', script: 'scripts/echo-a.ts', blocking: true, routes: ['build'], args: ['${log_path}'] },
      { id: 'echo-b', type: 'script', script: 'scripts/echo-b.ts', blocking: true, routes: ['build'], args: ['${token}'] },
      { id: 'echo-c', type: 'script', script: 'scripts/echo-c.ts', blocking: true, routes: ['source-only'] }
    ]);
    const dispatch = seedDispatch('direct-build');

    runCompletion(dispatch, directHandoff(dispatch.log_path, 'build'));

    expect(runOrder()).toEqual(['echo-a', 'echo-b']);
    expect(marker('echo-c')).toBeNull();
    expect(getPendingVerificationGate()).toBeNull();
  });

  test('route outside a gate list leaves the gate unlaunched', () => {
    writeGates([
      { id: 'echo-a', type: 'script', script: 'scripts/echo-a.ts', blocking: true, routes: ['build'] },
      { id: 'echo-c', type: 'script', script: 'scripts/echo-c.ts', blocking: true, routes: ['source-only'] }
    ]);
    const dispatch = seedDispatch('direct-source');

    runCompletion(dispatch, directHandoff(dispatch.log_path, 'source-only'));

    expect(runOrder()).toEqual(['echo-c']);
    expect(marker('echo-a')).toBeNull();
    expect(getPendingVerificationGate()).toBeNull();
  });

  test('undeclared route name fails closed GATE_ROUTE_UNDECLARED before anything launches', () => {
    writeGates([
      { id: 'echo-a', type: 'script', script: 'scripts/echo-a.ts', blocking: true, routes: ['build'] },
      { id: 'echo-x', type: 'script', script: 'scripts/echo-x.ts', blocking: true, routes: ['phantom'] }
    ]);
    const dispatch = seedDispatch('undeclared');

    runCompletion(dispatch, directHandoff(dispatch.log_path, 'build'));

    const gate = getPendingVerificationGate();
    expect(gate?.gateId).toBe('echo-x');
    expect(gate?.output).toContain('GATE_ROUTE_UNDECLARED');
    expect(gate?.output).toContain('phantom');
    expect(gate?.output).toContain(SKILL);
    expect(runOrder()).toEqual([]);
    expect(readHookState(true).skill_dispatches?.[dispatch.window_key]?.failure_evidence).toMatch(/verification gate failed/);
  });

  test('route-bound gate without a resolvable route fails GATE_ROUTE_UNRESOLVED', () => {
    writeGates([
      { id: 'echo-a', type: 'script', script: 'scripts/echo-a.ts', blocking: true, routes: ['build'] }
    ]);
    const dispatch = seedDispatch('unresolved');

    runCompletion(dispatch, directHandoff(dispatch.log_path));

    const output = pendingGateOutput();
    expect(output).toContain('GATE_ROUTE_UNRESOLVED');
    expect(output).toContain(SKILL);
    expect(output).toContain('echo-a');
    expect(runOrder()).toEqual([]);
  });

  test('unbound template arg fails GATE_INPUT_UNBOUND naming gate, key and index', () => {
    writeGates([
      { id: 'echo-a', type: 'script', script: 'scripts/echo-a.ts', blocking: true, phases: ['*'], args: ['lead', '${missing}'] }
    ]);
    const dispatch = seedDispatch('unbound');

    runCompletion(dispatch, directHandoff(dispatch.log_path));

    const output = pendingGateOutput();
    expect(output).toContain('GATE_INPUT_UNBOUND');
    expect(output).toContain('echo-a');
    expect(output).toContain('missing');
    expect(output).toContain('undeclared');
    expect(output).toContain('1');
    expect(marker('echo-a')).toBeNull();
  });

  test('handoff dist_root input is ignored; absent published record fails GATE_DIST_ROOT_FOREIGN_BUILD', () => {
    const openedAt = Date.now() - OPENED_LAG_MS;
    const { projectPath } = seedPublishedBuild('ignored', new Date(openedAt + OPENED_LAG_MS).toISOString());
    fs.rmSync(path.join(projectPath, '.build-published.json'));
    writeGates([
      { id: 'echo-dist', type: 'script', script: 'scripts/echo-dist.ts', blocking: true, phases: ['*'], args: ['${project_path}', '${dist_root}'] }
    ]);
    const dispatch = seedDispatch('foreign-absent', openedAt);

    runCompletion(dispatch, directHandoff(dispatch.log_path, undefined, {
      project_path: projectPath,
      dist_root: '/bogus/preloaded-dist'
    }));

    const output = pendingGateOutput();
    expect(output).toContain('GATE_DIST_ROOT_FOREIGN_BUILD');
    expect(output).toContain('echo-dist');
    expect(output).toContain(projectPath);
    expect(output).toContain(String(openedAt));
    expect(marker('echo-dist')).toBeNull();
  });

  test('published record newer than opened_at binds dist_root argv to built_root', () => {
    const openedAt = Date.now() - OPENED_LAG_MS;
    const { projectPath, builtRoot } = seedPublishedBuild('fresh', new Date(openedAt + OPENED_LAG_MS).toISOString());
    writeGates([
      { id: 'echo-dist', type: 'script', script: 'scripts/echo-dist.ts', blocking: true, phases: ['*'], args: ['${project_path}', '${dist_root}'] }
    ]);
    const dispatch = seedDispatch('foreign-fresh', openedAt);

    runCompletion(dispatch, directHandoff(dispatch.log_path, undefined, { project_path: projectPath }));

    expect(marker('echo-dist')).toBe(projectPath + ' ' + builtRoot);
    expect(getPendingVerificationGate()).toBeNull();
  });

  test('published record older than opened_at fails GATE_DIST_ROOT_FOREIGN_BUILD', () => {
    const openedAt = Date.now();
    const { projectPath } = seedPublishedBuild('stale', new Date(openedAt - 60_000).toISOString());
    writeGates([
      { id: 'echo-dist', type: 'script', script: 'scripts/echo-dist.ts', blocking: true, phases: ['*'], args: ['${project_path}', '${dist_root}'] }
    ]);
    const dispatch = seedDispatch('foreign-stale', openedAt);

    runCompletion(dispatch, directHandoff(dispatch.log_path, undefined, { project_path: projectPath }));

    const output = pendingGateOutput();
    expect(output).toContain('GATE_DIST_ROOT_FOREIGN_BUILD');
    expect(output).toContain(projectPath);
    expect(marker('echo-dist')).toBeNull();
  });

  test('unbound project_path before dist_root fails GATE_INPUT_UNBOUND on project_path', () => {
    writeGates([
      { id: 'echo-dist', type: 'script', script: 'scripts/echo-dist.ts', blocking: true, phases: ['*'], args: ['${project_path}', '${dist_root}'] }
    ]);
    const dispatch = seedDispatch('foreign-noproject');

    runCompletion(dispatch, directHandoff(dispatch.log_path));

    const output = pendingGateOutput();
    expect(output).toContain('GATE_INPUT_UNBOUND');
    expect(output).toContain('project_path');
    expect(marker('echo-dist')).toBeNull();
  });

  test('enabled: false entries never launch and skip binding checks', () => {
    writeGates([
      { id: 'echo-off', type: 'script', script: 'scripts/echo-off.ts', blocking: true, enabled: false, routes: ['phantom'], args: ['${missing}'] },
      { id: 'echo-on', type: 'script', script: 'scripts/echo-on.ts', blocking: true, phases: ['*'], args: ['lit'] }
    ]);
    const dispatch = seedDispatch('disabled');

    runCompletion(dispatch, directHandoff(dispatch.log_path));

    expect(marker('echo-off')).toBeNull();
    expect(marker('echo-on')).toBe('lit');
    expect(getPendingVerificationGate()).toBeNull();
  });

  test('legacy phases wildcard gate still runs on an unbound-route completion', () => {
    writeGates([
      { id: 'legacy-any', type: 'script', script: 'scripts/legacy-any.ts', blocking: true, phases: ['*'], args: ['lit'] }
    ]);
    const dispatch = seedDispatch('legacy');

    runCompletion(dispatch, directHandoff(dispatch.log_path));

    expect(marker('legacy-any')).toBe('lit');
    expect(getPendingVerificationGate()).toBeNull();
  });

  test('blueprint phase that cannot resolve is unresolved even with handoff route', () => {
    writeBlueprintState('build-phase');
    writeGates([
      { id: 'echo-a', type: 'script', script: 'scripts/echo-a.ts', blocking: true, routes: ['build'] }
    ]);
    const dispatch = seedDispatch('bp-ghost');

    runCompletion(dispatch, blueprintHandoff(dispatch.log_path, 'ghost-phase', { route: 'build' }));

    const output = pendingGateOutput();
    expect(output).toContain('GATE_ROUTE_UNRESOLVED');
    expect(output).toContain(SKILL);
    expect(runOrder()).toEqual([]);
  });

  test('resolved phase with no route and routed skill is unresolved even with handoff route', () => {
    writeBlueprintState('build-phase');
    writeGates([
      { id: 'echo-a', type: 'script', script: 'scripts/echo-a.ts', blocking: true, routes: ['build'] }
    ]);
    const dispatch = seedDispatch('bp-noroute');

    runCompletion(dispatch, blueprintHandoff(dispatch.log_path, 'noroute-phase', { route: 'build' }));

    const output = pendingGateOutput();
    expect(output).toContain('GATE_ROUTE_UNRESOLVED');
    expect(output).toContain('noroute-phase');
    expect(runOrder()).toEqual([]);
  });

  test('repairs_with batch completion at a gate phase resolves no phase route (repair-skill-admission)', () => {
    writeBlueprintState('gate-phase');
    writeGates([
      { id: 'echo-a', type: 'script', script: 'scripts/echo-a.ts', blocking: true, routes: ['build'], args: ['lit'] }
    ], repairDir, REPAIR_SKILL);
    const dispatch = seedDispatch('repair-gate', Date.now(), REPAIR_SKILL);

    runCompletion(dispatch, blueprintHandoffFor(REPAIR_SKILL, dispatch.log_path, 'gate-phase'));

    const output = pendingGateOutput();
    expect(output, 'route-bound gate treats the phase route as the phase skill own').toContain('GATE_ROUTE_UNRESOLVED');
    expect(output, 'resolved phase carries no route for the repairs_with skill: ' + output).toContain('resolved no route');
    expect(marker('echo-a')).toBeNull();
  });

  test('repairs_with batch completion honors an explicit handoff route override', () => {
    writeBlueprintState('gate-phase');
    writeGates([
      { id: 'echo-a', type: 'script', script: 'scripts/echo-a.ts', blocking: true, routes: ['build'], args: ['lit'] }
    ], repairDir, REPAIR_SKILL);
    const dispatch = seedDispatch('repair-override', Date.now(), REPAIR_SKILL);

    runCompletion(dispatch, blueprintHandoffFor(REPAIR_SKILL, dispatch.log_path, 'gate-phase', { route: 'build' }));

    expect(marker('echo-a')).toBe('lit');
    expect(getPendingVerificationGate()).toBeNull();
  });

  test('gate declaring both routes and phases fails GATE_BINDING_CONFLICT', () => {
    writeGates([
      { id: 'echo-a', type: 'script', script: 'scripts/echo-a.ts', blocking: true, routes: ['build'] },
      { id: 'echo-conflict', type: 'script', script: 'scripts/echo-conflict.ts', blocking: true, routes: ['build'], phases: ['*'] }
    ]);
    const dispatch = seedDispatch('conflict');

    runCompletion(dispatch, directHandoff(dispatch.log_path, 'build'));

    const gate = getPendingVerificationGate();
    expect(gate?.gateId).toBe('echo-conflict');
    expect(gate?.output).toContain('GATE_BINDING_CONFLICT');
    expect(gate?.output).toContain('routes');
    expect(gate?.output).toContain('phases');
    expect(runOrder()).toEqual([]);
  });

  test('evidence gate path with an unbound placeholder fails GATE_INPUT_UNBOUND', () => {
    writeGates([
      { id: 'evidence-a', type: 'evidence', blocking: true, phases: ['*'], evidence: { path: '${missing}/proof.md', mustContain: ['done'] } }
    ]);
    const dispatch = seedDispatch('evidence-unbound');

    runCompletion(dispatch, directHandoff(dispatch.log_path));

    const output = pendingGateOutput();
    expect(output).toContain('GATE_INPUT_UNBOUND');
    expect(output).toContain('evidence-a');
    expect(output).toContain('missing');
  });
});
