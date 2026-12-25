import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { invalidateCache as invalidateSkillCache } from '../infrastructure/skill-registry';
import { executeVerificationGates } from '../infrastructure/verification-gates';
import { getPendingVerificationGate, mutateHookStateStrict, readHookState, type SkillDispatch } from '../infrastructure/hook-state';
import { completeDispatch } from '../posttool/skill-completion';
import type { ParsedHandoff } from '../types';

interface Gate {
  id: string;
  script: string;
  routes: string[];
  enabled?: boolean;
  blocking: boolean;
  args: string[];
}

const SOURCE_ROOT: string = process.cwd();
const SKILL: string = 'dev-build-astro';
const SKILL_REL: string = '.claude/skills/' + SKILL;
const BLUEPRINT: string = 'gate-live-list';
const GATE_FILE: string = path.join(SOURCE_ROOT, SKILL_REL, 'verification-gates.json');
const gates: Gate[] = (JSON.parse(fs.readFileSync(GATE_FILE, 'utf8')) as { gates: Gate[] }).gates;
const enabledScripts = (route: string): string[] => gates
  .filter((gate: Gate): boolean => gate.enabled !== false && gate.blocking && gate.routes.includes(route))
  .map((gate: Gate): string => gate.script);
const sourceRoutes: string[] = ['data-extraction-prep', 'offer-data-extraction-prep', 'component-build', 'data-extraction-finalize', 'page-assembly-prep', 'finalize/forms-declaration', 'apply-change', 'site-annotations', 'analytics'];

let project: TempProjectRoot;
let previousCwd: string;
let orderPath: string;
let projectPath: string;
let builtRoot: string;

function runCompletion(label: string, mode: 'direct' | 'blueprint', route: string): void {
  const openedAt: number = Date.now() - 1_000;
  const logPath: string = '.spec/testing/logs/dev-build-astro/' + label + '.md';
  const handoffPath: string = '.spec/orchestrator/handoffs/' + label + '.json';
  fs.mkdirSync(path.dirname(path.join(project.root, logPath)), { recursive: true });
  fs.writeFileSync(path.join(project.root, logPath), '---\nskill: dev-build-astro\nresult: DONE\ncoverage: complete\nunits: []\ninventory: []\nlocal_plans: []\nstatus: success\n---\n');
  fs.writeFileSync(path.join(projectPath, '.build-published.json'), JSON.stringify({ built_root: builtRoot, built_at: new Date().toISOString() }));
  const dispatch: SkillDispatch = {
    session_id: 'gate-live-list', tool_use_id: label, skill: SKILL,
    handoff_path: handoffPath, log_path: logPath,
    window_key: normalizeRepoRelative(handoffPath), opened_at: openedAt,
  };
  mutateHookStateStrict((state): void => {
    state.skill_dispatches = { ...state.skill_dispatches, [dispatch.window_key]: dispatch };
  });
  const handoff: ParsedHandoff = {
    id: label, skill: SKILL, mode,
    ...(mode === 'blueprint' ? { blueprint: BLUEPRINT, phase: route.replace('/', '-') } : { route }),
    inputs: { project_path: projectPath, composition_maps_path: 'compositions', component_library_path: 'components', analytics_config_path: 'analytics', schema_recommendations_path: 'schema', forms_path: 'forms', chosen_variant_path: 'variant' },
    outputs: { log_path: logPath },
  };
  // Gate execution left the completer (consume-only semantics): execute
  // under this dispatch's attempt identity, then the completer consumes
  // the recorded runs.
  executeVerificationGates({
    skillName: SKILL,
    handoff,
    phase: typeof handoff.phase === 'string' ? handoff.phase : 'direct-mode',
    attempt: { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at }
  });
  completeDispatch(dispatch, { skillName: SKILL, argsPath: handoffPath, handoff });
  expect(getPendingVerificationGate()).toBeNull();
  expect(readHookState(true).skill_dispatches?.[dispatch.window_key]?.failure_evidence).toBeUndefined();
}

function runOrder(): string[] {
  return fs.readFileSync(orderPath, 'utf8').split('\n').filter((line: string): boolean => line !== '');
}

function writeBlueprintState(route: string): void {
  const statePath: string = specPath('orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, '---\nmode: blueprint\nblueprint: ' + BLUEPRINT + '\nworkflow_state: ready\nphase: ' + route.replace('/', '-') + '\ncurrent_phase_index: 0\nphase_entered_at: 1\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n');
}

beforeAll((): void => {
  project = createTempProjectRoot('gate-live-list-');
  previousCwd = process.cwd();
  const skillDir: string = path.join(project.root, SKILL_REL);
  fs.mkdirSync(path.join(skillDir, 'scripts/lib'), { recursive: true });
  for (const file of ['SKILL.md', 'verification-gates.json', 'scripts/lib/dist-dir.js']) {
    fs.copyFileSync(path.join(SOURCE_ROOT, SKILL_REL, file), path.join(skillDir, file));
  }
  // The receiving contract lives in subroutine front matter, so the binder's
  // declared-type map needs the real subroutine declarations.
  fs.symlinkSync(path.join(SOURCE_ROOT, SKILL_REL, 'subroutines'), path.join(skillDir, 'subroutines'));
  orderPath = path.join(project.root, 'gate-order.log');
  for (const gate of gates) {
    const scriptPath: string = path.join(skillDir, gate.script);
    fs.mkdirSync(path.dirname(scriptPath), { recursive: true });
    fs.writeFileSync(scriptPath, 'require("fs").appendFileSync(' + JSON.stringify(orderPath) + ', ' + JSON.stringify(gate.script + '\n') + ');\n');
  }
  projectPath = path.join(project.root, 'site');
  builtRoot = path.join(projectPath, 'dist');
  fs.mkdirSync(builtRoot, { recursive: true });
  const packageDir: string = path.join(project.root, '.claude/workspaces/global');
  fs.mkdirSync(path.join(packageDir, 'blueprints'), { recursive: true });
  fs.writeFileSync(path.join(packageDir, 'manifest.yaml'), 'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n');
  const phases: string = ['page-assembly-finalize', ...sourceRoutes].map((route: string): string => '  - name: ' + route.replace('/', '-') + '\n    skill: dev-build-astro\n    checkpoint: false\n    route: ' + route + '\n').join('');
  fs.writeFileSync(path.join(packageDir, 'blueprints', BLUEPRINT + '.md'), '---\nname: ' + BLUEPRINT + '\nversion: "1.0.0"\ntype: blueprint\nworkspace_package: global\nworkspace_scope: global\nartifact_root: gate-live-list/\nplanning_root: .spec/workspaces/global/\nphases:\n' + phases + '---\n');
  process.chdir(project.root);
  resetWorkspaceCache();
  // Bind this file's root: a prior file's cached root/registry would
  // otherwise resolve skills against a deleted temp root.
  resetRepoRootCache();
  invalidateSkillCache();
});

beforeEach((): void => {
  resetHookState();
  fs.writeFileSync(orderPath, '');
  fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
});

afterAll((): void => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

for (const route of ['default', 'build-verify']) {
  test('real gate list runs the full enabled set on direct ' + route, (): void => {
    runCompletion('direct-' + route, 'direct', route);
    const launched: string[] = runOrder();
    expect(launched).toEqual(enabledScripts(route));
    expect(launched.filter((script: string): boolean => script === 'scripts/verify-thin-state.js')).toHaveLength(1);
  });
}

test('real gate list runs no gates on direct page-assembly-finalize', (): void => {
  runCompletion('direct-page-assembly-finalize', 'direct', 'page-assembly-finalize');
  expect(runOrder()).toEqual([]);
  expect(enabledScripts('page-assembly-finalize')).toEqual([]);
});

for (const route of ['default', 'build-verify', 'page-assembly-finalize']) {
  test('form-declarations actually launches on ' + route, (): void => {
    runCompletion('form-declarations-' + route, 'direct', route);
    const launches = runOrder().filter((script: string): boolean => script === 'scripts/verify-form-declarations.js');
    expect(launches.length, 'the gate launches only on build-verify').toBe(route === 'build-verify' ? 1 : 0);
  });
}

test('form-declarations is bound to build-verify only and claims no artifacts', (): void => {
  const gate = gates.find((candidate: Gate): boolean => candidate.id === 'form-declarations');
  expect(gate, 'verification-gates.json must carry form-declarations').toBeDefined();
  expect(gate?.blocking).toBe(true);
  expect(gate?.routes, 'the gate runs on build-verify only').toEqual(['build-verify']);
  expect((gate as unknown as { artifacts?: unknown }).artifacts, 'the gate claims an explicit empty artifacts list').toEqual([]);
});

test('parity is bound to build-verify only with its variant, library, dist and report args', (): void => {
  const gate = gates.find((candidate: Gate): boolean => candidate.id === 'parity');
  expect(gate, 'verification-gates.json must carry parity').toBeDefined();
  expect(gate?.script).toBe('scripts/verify-variant-parity.ts');
  expect(gate?.blocking).toBe(true);
  expect(gate?.routes, 'the gate runs on build-verify only').toEqual(['build-verify']);
  expect(gate?.args, 'the gate binds variant, library, dist and the report folder').toEqual([
    '--variant', '${chosen_variant_path}',
    '--library', '${component_library_path}',
    '--dist', '${dist_root}',
    '--out', '${project_path}/.variant-parity'
  ]);
  expect((gate as unknown as { timeout_ms?: unknown }).timeout_ms, 'parity keeps first-paint-class headroom').toBe(600000);
  expect((gate as unknown as { artifacts?: unknown }).artifacts, 'the gate claims an explicit empty artifacts list').toEqual([]);
});

for (const route of ['default', 'build-verify', 'page-assembly-finalize']) {
  test('parity actually launches on ' + route, (): void => {
    runCompletion('parity-' + route, 'direct', route);
    const launches = runOrder().filter((script: string): boolean => script === 'scripts/verify-variant-parity.ts');
    expect(launches.length, 'the gate launches only on build-verify').toBe(route === 'build-verify' ? 1 : 0);
  });
}

for (const route of sourceRoutes) {
  test('real gate list runs no post-build gates on ' + route, (): void => {
    runCompletion('source-' + route.replace('/', '-'), 'direct', route);
    expect(runOrder()).toEqual([]);
    writeBlueprintState(route);
    runCompletion('split-' + route.replace('/', '-'), 'blueprint', route);
    expect(runOrder()).toEqual([]);
  });
}

test('real gate list runs no verification gates on the rebuild route', (): void => {
  // #676: the rebuild route runs the project build with no dev-build-astro
  // verification gate bound. The production file stays the contract: a gate
  // adding 'rebuild' to its routes list fails both assertions below.
  const bound = gates.filter((gate: Gate): boolean => gate.enabled !== false && gate.blocking
    && Array.isArray(gate.routes) && gate.routes.includes('rebuild'));
  expect(bound.map((gate: Gate): string => gate.id), `gates bound to rebuild: ${JSON.stringify(bound.map((gate: Gate): string => gate.id))}`).toEqual([]);
  runCompletion('rebuild-route', 'direct', 'rebuild');
  expect(runOrder()).toEqual([]);
});

test('split phase and resumed redispatch run the same full enabled set', (): void => {
  writeBlueprintState('page-assembly-finalize');
  runCompletion('split-build', 'blueprint', 'page-assembly-finalize');
  expect(runOrder()).toEqual(enabledScripts('page-assembly-finalize'));
  fs.writeFileSync(orderPath, '');
  runCompletion('resumed-build', 'blueprint', 'page-assembly-finalize');
  expect(runOrder()).toEqual(enabledScripts('page-assembly-finalize'));
});

test('apply-change repair is followed by a build running the enabled set', (): void => {
  runCompletion('repair', 'direct', 'apply-change');
  expect(runOrder()).toEqual([]);
  runCompletion('following-build', 'direct', 'build-verify');
  expect(runOrder()).toEqual(enabledScripts('build-verify'));
});

test('every real gate-file placeholder resolves to a declared type in its skill', (): void => {
  // The same map the gate binder builds: SKILL.md inputs plus every
  // subroutine inputs/outputs declaration. dist_root keeps its own resolver
  // and is exempt from declaration.
  const { loadDeclaredArgTypes } = require('../infrastructure/subroutine-registry') as typeof import('../infrastructure/subroutine-registry');
  const gateSkills = [
    'dev-build-astro',
    'dev-build-emdash',
    'dev-create-pitch',
    'design-create-design-system',
    'arch-create-analytics-config'
  ];
  // The census covers every gate entry: launch selection (enabled/blocking)
  // is a runtime concern and does not exempt a placeholder from declaration.
  const collectPlaceholders = (gatesList: Array<Record<string, unknown>>): Set<string> => {
    const keys = new Set<string>();
    const collect = (template: string): void => {
      for (const match of template.matchAll(/\$\{(\w+)\}/g)) keys.add(match[1]);
    };
    for (const gate of gatesList) {
      for (const arg of Array.isArray(gate.args) ? gate.args : []) {
        if (typeof arg === 'string') collect(arg);
      }
      const evidencePath = typeof gate.evidence === 'object' && gate.evidence !== null
        ? (gate.evidence as Record<string, unknown>).path
        : undefined;
      if (typeof evidencePath === 'string') collect(evidencePath);
    }
    return keys;
  };
  for (const skillName of gateSkills) {
    const skillPath = path.join(SOURCE_ROOT, '.claude', 'skills', skillName);
    const gateFile = path.join(skillPath, 'verification-gates.json');
    const declared = loadDeclaredArgTypes(skillPath);
    const sentinel = 'gate_file_undeclared_sentinel';
    // Negative controls: the key is undeclared, and adding it to a disabled
    // gate or a non-blocking gate still puts it in the census, so the
    // declared-type assertions below would fail for it.
    expect(declared.has(sentinel)).toBe(false);
    const gatesList = (JSON.parse(fs.readFileSync(gateFile, 'utf8')) as { gates: Array<Record<string, unknown>> }).gates;
    const probed = collectPlaceholders([
      ...gatesList,
      { args: ['${' + sentinel + '}'], enabled: false, blocking: true },
      { blocking: false, evidence: { path: '${' + sentinel + '}/proof.md' } }
    ]);
    expect(probed.has(sentinel)).toBe(true);
    for (const key of collectPlaceholders(gatesList)) {
      if (key === 'dist_root') continue;
      expect(declared.has(key)).toBe(true);
      expect(declared.get(key)).not.toBeUndefined();
    }
  }
});
