/**
 * deferred-gates-enable test (brief C1-C4)
 *
 * The four deferred gates run the real verifier scripts on a real fixture
 * project: they pass on the correct build through the skill-completion hook
 * and through the post-build-gate.md gate-list procedure, fail singly on
 * their own functional break, read only the published build when a stale
 * populated build sits beside it, and run after composition coverage.
 */

import { spawnSync } from 'node:child_process';
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import {
  getPendingVerificationGate,
  mutateHookStateStrict,
  readHookState
} from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { executeVerificationGates } from '../infrastructure/verification-gates';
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
const BLUEPRINT: string = 'deferred-gates';
const FIXTURE: string = path.join(SOURCE_ROOT, '.claude/hooks/tests/fixtures/deferred-gates-enable/project');
const GATE_FILE: string = path.join(SOURCE_ROOT, SKILL_REL, 'verification-gates.json');
const GATE_IDS: string[] = ['architecture-compliance', 'sitemap-shape', 'consent-lifecycle', 'schema-conformance'];
const ROUTES: string[] = ['default', 'build-verify', 'page-assembly-finalize'];
const SLOW: { timeout: number } = { timeout: 120000 };

const liveGates: Gate[] = (JSON.parse(fs.readFileSync(GATE_FILE, 'utf8')) as { gates: Gate[] }).gates;
const liveFour: Gate[] = GATE_IDS.map((id: string): Gate => {
  const gate: Gate | undefined = liveGates.find((entry: Gate): boolean => entry.id === id);
  if (!gate) throw new Error('live gate list is missing ' + id);
  return gate;
});

let project: TempProjectRoot;
let previousCwd: string;
let skillDir: string;
let siteDir: string;

function freshSite(): void {
  fs.rmSync(siteDir, { recursive: true, force: true });
  fs.cpSync(FIXTURE, siteDir, { recursive: true });
  const recordPath: string = path.join(siteDir, '.build-published.json');
  const record = JSON.parse(fs.readFileSync(recordPath, 'utf8')) as Record<string, unknown>;
  record.built_root = path.join(siteDir, 'build');
  record.built_at = new Date().toISOString();
  fs.writeFileSync(recordPath, JSON.stringify(record, null, 2));
}

function siteInputs(): Record<string, string> {
  return {
    project_path: siteDir,
    composition_maps_path: path.join(siteDir, 'composition-maps'),
    component_library_path: path.join(siteDir, 'component-library.html'),
    analytics_config_path: path.join(siteDir, 'analytics-config.yaml'),
    schema_recommendations_path: path.join(siteDir, 'schema-recommendations.md')
  };
}

function runHookCompletion(label: string): void {
  const openedAt: number = Date.now() - 1_000;
  const logPath: string = '.spec/testing/logs/dev-build-astro/' + label + '.md';
  const handoffPath: string = '.spec/orchestrator/handoffs/' + label + '.json';
  fs.mkdirSync(path.dirname(path.join(project.root, logPath)), { recursive: true });
  fs.writeFileSync(path.join(project.root, logPath), '---\nskill: dev-build-astro\nresult: DONE\ncoverage: complete\nunits: []\ninventory: []\nlocal_plans: []\nstatus: success\n---\n');
  const dispatch: SkillDispatch = {
    session_id: 'deferred-gates', tool_use_id: label, skill: SKILL,
    handoff_path: handoffPath, log_path: logPath,
    window_key: normalizeRepoRelative(handoffPath), opened_at: openedAt,
  };
  mutateHookStateStrict((state): void => {
    state.skill_dispatches = { ...state.skill_dispatches, [dispatch.window_key]: dispatch };
  });
  const handoff: ParsedHandoff = {
    id: label, skill: SKILL, mode: 'direct', route: 'build-verify',
    inputs: siteInputs(),
    outputs: { log_path: logPath },
  };
  // Gate execution left the hook (consume-only): the worker's runner step
  // is this executor call bound to the dispatch's attempt, which the
  // completion then consumes.
  const gateResult = executeVerificationGates({
    skillName: SKILL,
    handoff,
    phase: 'direct-mode',
    attempt: { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at }
  });
  if (gateResult.error !== null) throw new Error(`executeVerificationGates: ${gateResult.error}`);
  completeDispatch(dispatch, { skillName: SKILL, argsPath: handoffPath, handoff });
}

interface GateRun {
  id: string;
  status: number;
  output: string;
}

function runGateListProcedure(): GateRun[] {
  const record = JSON.parse(fs.readFileSync(path.join(siteDir, '.build-published.json'), 'utf8')) as { built_root: string };
  const bindings: Record<string, string> = { ...siteInputs(), dist_root: record.built_root };
  const runs: GateRun[] = [];
  for (const gate of liveFour) {
    const args: string[] = gate.args.map((arg: string): string =>
      arg.replace(/\$\{([^}]+)\}/g, (_match: string, key: string): string => {
        const value: string | undefined = bindings[key];
        if (value === undefined || value === '') throw new Error('GATE_INPUT_UNBOUND: ' + key);
        return value;
      })
    );
    const scriptPath: string = path.join(SOURCE_ROOT, SKILL_REL, gate.script);
    const result = spawnSync(process.execPath, [scriptPath, ...args], { encoding: 'utf8' });
    runs.push({ id: gate.id, status: result.status ?? 1, output: (result.stdout || '') + (result.stderr || '') });
  }
  return runs;
}

function breakArch(): void {
  const file: string = path.join(siteDir, 'src/components/ContentSection.astro');
  const content: string = fs.readFileSync(file, 'utf8');
  const anchor = 'const { heading, body } = Astro.props;';
  if (!content.includes(anchor)) throw new Error('arch mutation anchor moved');
  fs.writeFileSync(file, content.replace(anchor, "import RichBlocks from './RichBlocks.astro';\n" + anchor));
}

function breakSitemap(): void {
  const file: string = path.join(siteDir, 'build/sitemap.xml');
  const content: string = fs.readFileSync(file, 'utf8');
  const line = '  <url><loc>https://example.com/contact/</loc></url>\n';
  if (!content.includes(line)) throw new Error('sitemap mutation anchor moved');
  fs.writeFileSync(file, content.replace(line, ''));
}

function breakConsent(): void {
  const pattern = /document\.addEventListener\('click', function acceptAnalytics\(\) \{.*?\n\}\);/s;
  for (const rel of ['build/index.html', 'build/about/index.html', 'build/contact/index.html']) {
    const file: string = path.join(siteDir, rel);
    const content: string = fs.readFileSync(file, 'utf8');
    if (!pattern.test(content)) throw new Error('consent mutation anchor moved in ' + rel);
    fs.writeFileSync(file, content.replace(pattern, ''));
  }
}

function breakSchema(): void {
  const file: string = path.join(siteDir, 'schema-recommendations.md');
  const content: string = fs.readFileSync(file, 'utf8');
  const anchor = '"/contact/": {"template": "BASIC", "tokens": {"site-url": "https://example.com/", "page-url": "https://example.com/contact/"}}';
  if (!content.includes(anchor)) throw new Error('schema mutation anchor moved');
  fs.writeFileSync(file, content.replace(anchor, anchor + ',\n    "/faq/": {"template": "BASIC", "tokens": {"site-url": "https://example.com/", "page-url": "https://example.com/faq/"}}'));
}

beforeAll((): void => {
  project = createTempProjectRoot('deferred-gates-');
  previousCwd = process.cwd();
  skillDir = path.join(project.root, SKILL_REL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.copyFileSync(path.join(SOURCE_ROOT, SKILL_REL, 'SKILL.md'), path.join(skillDir, 'SKILL.md'));
  fs.writeFileSync(
    path.join(skillDir, 'verification-gates.json'),
    JSON.stringify({ $schema: 'verification-gates-v1', skill: SKILL, gates: liveFour }, null, 2)
  );
  fs.symlinkSync(path.join(SOURCE_ROOT, SKILL_REL, 'scripts'), path.join(skillDir, 'scripts'));
  fs.symlinkSync(path.join(SOURCE_ROOT, SKILL_REL, 'kit'), path.join(skillDir, 'kit'));
  // The receiving contract lives in subroutine front matter, so the binder's
  // declared-type map needs the real subroutine declarations.
  fs.symlinkSync(path.join(SOURCE_ROOT, SKILL_REL, 'subroutines'), path.join(skillDir, 'subroutines'));
  fs.symlinkSync(
    path.join(SOURCE_ROOT, '.claude/skills/_shared'),
    path.join(project.root, '.claude/skills/_shared')
  );
  siteDir = path.join(project.root, 'site');
  const packageDir: string = path.join(project.root, '.claude/workspaces/global');
  fs.mkdirSync(path.join(packageDir, 'blueprints'), { recursive: true });
  fs.writeFileSync(path.join(packageDir, 'manifest.yaml'), 'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n');
  fs.writeFileSync(
    path.join(packageDir, 'blueprints', BLUEPRINT + '.md'),
    '---\nname: ' + BLUEPRINT + '\nversion: "1.0.0"\ntype: blueprint\nworkspace_package: global\nworkspace_scope: global\nartifact_root: deferred-gates/\nplanning_root: .spec/workspaces/global/\nphases:\n  - name: build-verify\n    skill: dev-build-astro\n    checkpoint: false\n    route: build-verify\n---\n'
  );
  process.chdir(project.root);
  resetWorkspaceCache();
});

beforeEach((): void => {
  resetHookState();
  freshSite();
  fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
});

afterAll((): void => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

test('live gate list enables the four gates on build-producing routes', (): void => {
  for (const gate of liveFour) {
    expect(gate.enabled, gate.id + ' must not carry enabled:false').not.toBe(false);
    expect(gate.blocking, gate.id + ' blocking').toBe(true);
    expect(gate.routes, gate.id + ' routes').toEqual(ROUTES);
    expect(gate.args.join(' '), gate.id + ' binds dist_root').toContain('--dist-root ${dist_root}');
  }
  const schema: Gate = liveFour[3];
  expect(schema.args.join(' '), 'schema binds the plan input').toContain('--schema-recommendations-path ${schema_recommendations_path}');
});

test('composition coverage stays ordered before architecture', (): void => {
  const order: string[] = liveGates.map((gate: Gate): string => gate.id);
  expect(order.indexOf('composition-coverage')).toBeGreaterThanOrEqual(0);
  expect(order.indexOf('composition-coverage')).toBeLessThan(order.indexOf('architecture-compliance'));
});

test('temp gate file matches the live entries', (): void => {
  const temp: { gates: Gate[] } = JSON.parse(fs.readFileSync(path.join(skillDir, 'verification-gates.json'), 'utf8')) as { gates: Gate[] };
  expect(temp.gates).toEqual(liveFour);
});

test('correct build passes the four gates through the hook', (): void => {
  fs.rmSync(path.join(siteDir, 'dist'), { recursive: true, force: true });
  runHookCompletion('hook-pass');
  expect(getPendingVerificationGate()).toBeNull();
}, SLOW);

test('correct build passes the four gates through the gate-list procedure', (): void => {
  fs.rmSync(path.join(siteDir, 'dist'), { recursive: true, force: true });
  const runs: GateRun[] = runGateListProcedure();
  expect(runs.map((run: GateRun): string => run.id)).toEqual(GATE_IDS);
  for (const run of runs) {
    expect(run.status, run.id + ' exit\n' + run.output).toBe(0);
  }
}, SLOW);

const negatives: Array<{ id: string; finding: string; apply: () => void }> = [
  { id: 'architecture-compliance', finding: 'RichBlocks', apply: breakArch },
  { id: 'sitemap-shape', finding: 'SITEMAP_MISSING_ROUTE:/contact', apply: breakSitemap },
  { id: 'consent-lifecycle', finding: 'CONSENT_LIFECYCLE_OPEN', apply: breakConsent },
  { id: 'schema-conformance', finding: 'SCHEMA_PLANNED_ROUTE_MISSING:/faq/', apply: breakSchema },
];

for (const negative of negatives) {
  test('hook pends ' + negative.id + ' on its own functional break', (): void => {
    negative.apply();
    runHookCompletion('hook-break-' + negative.id);
    const pending = getPendingVerificationGate();
    expect(pending?.gateId, 'pending gate').toBe(negative.id);
    expect(pending?.output, 'pending output').toContain(negative.finding);
  }, SLOW);

  test('gate-list procedure fails only ' + negative.id + ' on its break', (): void => {
    negative.apply();
    const runs: GateRun[] = runGateListProcedure();
    for (const run of runs) {
      if (run.id === negative.id) {
        expect(run.status, run.id + ' must fail').not.toBe(0);
        expect(run.output, run.id + ' finding').toContain(negative.finding);
      } else {
        expect(run.status, run.id + ' must stay green\n' + run.output).toBe(0);
      }
    }
  }, SLOW);
}

test('stale populated build beside the published build keeps the hook green', (): void => {
  runHookCompletion('hook-two-builds');
  expect(getPendingVerificationGate()).toBeNull();
}, SLOW);

test('hook follows the published build when it breaks', (): void => {
  breakSitemap();
  runHookCompletion('hook-published-breaks');
  const pending = getPendingVerificationGate();
  expect(pending?.gateId, 'pending gate').toBe('sitemap-shape');
  expect(pending?.output, 'pending output').toContain('SITEMAP_MISSING_ROUTE:/contact');
}, SLOW);

test('pointing a gate at the stale build fails with the named build error', (): void => {
  const inputs: Record<string, string> = siteInputs();
  const stale: string = path.join(siteDir, 'dist');
  for (const gate of liveFour) {
    const args: string[] = gate.args.map((arg: string): string =>
      arg
        .replace('${dist_root}', stale)
        .replace(/\$\{([^}]+)\}/g, (_match: string, key: string): string => inputs[key] ?? _match)
    );
    const scriptPath: string = path.join(SOURCE_ROOT, SKILL_REL, gate.script);
    const result = spawnSync(process.execPath, [scriptPath, ...args], { encoding: 'utf8' });
    expect(result.status, gate.id + ' must refuse the stale build').not.toBe(0);
    expect((result.stdout || '') + (result.stderr || ''), gate.id + ' names the error').toContain('DIST_ROOT_FOREIGN_BUILD');
  }
}, SLOW);
