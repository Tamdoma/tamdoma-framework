/**
 * csp-freshness-gate test (csp-embed-notes criterion 4)
 *
 * verify-csp-freshness.ts enters dev-build-astro/verification-gates.json on
 * route build-verify, and the gate runner runs it there end to end:
 *
 * - the shipped registry entry is build-verify-only, blocking, and binds
 *   ${project_path}, ${dist_root}, ${analytics_config_path} and
 *   ${forms_path}
 * - through the real executeVerificationGates and the real gate script, a
 *   project whose compile carried the same analytics/forms inputs the
 *   handoff names passes — the build-entry compile shape (--project plus
 *   whichever contribution inputs exist, no removed flags)
 * - a compile that left --forms out while the handoff names forms_path
 *   (which contributes at least one source) fails the gate with CSP_STALE:
 *   the #810 defect class, where the caller's dropped input exited 0
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { resetWorkspaceCache } from '../infrastructure/paths';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { invalidateCache as invalidateSkillCache } from '../infrastructure/skill-registry';
import { executeVerificationGates } from '../infrastructure/verification-gates';
import { readHookState } from '../infrastructure/hook-state';
import type { ParsedHandoff } from '../types';

const SOURCE_ROOT: string = process.cwd();
const SKILL: string = 'dev-build-astro';
const SKILL_REL: string = '.claude/skills/' + SKILL;
const CSP_LIB_REL: string = '.claude/skills/_shared/libraries/csp';
const GATE_FILE: string = path.join(SOURCE_ROOT, SKILL_REL, 'verification-gates.json');
const WRITE_POLICY_SRC: string = path.join(SOURCE_ROOT, CSP_LIB_REL, 'scripts', 'write-policy.ts');

interface Gate {
  id: string;
  script: string;
  routes: string[];
  enabled?: boolean;
  blocking: boolean;
  args: string[];
  artifacts?: string[];
}

const gates: Gate[] = (JSON.parse(fs.readFileSync(GATE_FILE, 'utf8')) as { gates: Gate[] }).gates;

const FORMS_YAML = [
  '$schema: forms-config-v1',
  'generated: "2026-12-03"',
  'forms:',
  '  - provider: formspark',
  '    form_id: "AbCdEfGh"',
  '    form_key: "site/contact"',
  '    name: "Lead capture"',
  '    owner: "csp-freshness-gate"',
  '    action: "https://submit-form.com/AbCdEfGh"',
  '    source: "/"',
  '    source_ref: "/.spec/shared/business/integrations/formspark.yaml"',
  '',
].join('\n');

const ANALYTICS_YAML = [
  'security:',
  '  csp_contributions:',
  '    - {producer: gtm, origin: analytics-config, directive: script-src, source: "https://www.googletagmanager.com", request_kind: script, applicability: production}',
  '',
].join('\n');

let project: TempProjectRoot;
let previousCwd: string;
let writePolicyScratch: string;

beforeAll((): void => {
  project = createTempProjectRoot('csp-freshness-gate-');
  previousCwd = process.cwd();
  const skillDir: string = path.join(project.root, SKILL_REL);
  fs.mkdirSync(path.join(skillDir, 'scripts', 'lib'), { recursive: true });
  for (const file of ['SKILL.md', 'verification-gates.json', 'scripts/lib/dist-dir.js']) {
    fs.copyFileSync(path.join(SOURCE_ROOT, SKILL_REL, file), path.join(skillDir, file));
  }
  // The receiving contract lives in subroutine front matter, so the binder's
  // declared-type map needs the real subroutine declarations.
  fs.symlinkSync(path.join(SOURCE_ROOT, SKILL_REL, 'subroutines'), path.join(skillDir, 'subroutines'));
  // Every gate but csp-freshness is a no-op stub: this file judges the
  // freshness gate only, and the other gates are proven in their own suites.
  for (const gate of gates) {
    if (gate.script === 'scripts/verify-csp-freshness.ts') continue;
    const scriptPath: string = path.join(skillDir, gate.script);
    fs.mkdirSync(path.dirname(scriptPath), { recursive: true });
    fs.writeFileSync(scriptPath, 'process.exit(0);\n');
  }
  // The real freshness script and the real csp library tree it imports;
  // node_modules resolves through the repo install.
  fs.copyFileSync(
    path.join(SOURCE_ROOT, SKILL_REL, 'scripts', 'verify-csp-freshness.ts'),
    path.join(skillDir, 'scripts', 'verify-csp-freshness.ts'),
  );
  const cspLibDest: string = path.join(project.root, CSP_LIB_REL);
  fs.cpSync(path.join(SOURCE_ROOT, CSP_LIB_REL), cspLibDest, { recursive: true });
  fs.symlinkSync(path.join(SOURCE_ROOT, 'node_modules'), path.join(project.root, 'node_modules'), 'dir');
  writePolicyScratch = path.join(cspLibDest, 'scripts', 'write-policy.ts');
  process.chdir(project.root);
  resetWorkspaceCache();
  resetRepoRootCache();
  invalidateSkillCache();
});

beforeEach((): void => {
  resetHookState();
});

afterAll((): void => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

test('verification-gates.json carries csp-freshness bound to build-verify only', (): void => {
  const gate = gates.find((candidate: Gate): boolean => candidate.id === 'csp-freshness');
  expect(gate, 'verification-gates.json must carry csp-freshness').toBeDefined();
  expect(gate?.blocking).toBe(true);
  expect(gate?.routes, 'the gate runs on build-verify only').toEqual(['build-verify']);
  expect(gate?.script).toBe('scripts/verify-csp-freshness.ts');
  expect(gate?.args).toEqual([
    '--project', '${project_path}',
    '--dist-root', '${dist_root}',
    '--analytics', '${analytics_config_path}',
    '--forms', '${forms_path}',
  ]);
  expect(gate?.artifacts, 'the gate claims an explicit empty artifacts list').toEqual([]);
});

interface FixtureRun {
  outcome: { kind: string; output?: string } | undefined;
  ran: string[];
}

function runGate(label: string, compileArgs: string[]): FixtureRun {
  const fixtureProject: string = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-freshness-proj-'));
  try {
    fs.writeFileSync(path.join(fixtureProject, 'forms.yaml'), FORMS_YAML);
    fs.writeFileSync(path.join(fixtureProject, 'analytics.yaml'), ANALYTICS_YAML);
    // The compile shape build-entry owns: --project plus whichever
    // contribution inputs the handoff names. compileArgs carries the input
    // flags this scenario compiles with; the handoff below always names both,
    // so a missing one models the dropped-flag defect.
    const compile = spawnSync('bun', [
      writePolicyScratch,
      '--project', fixtureProject,
      ...compileArgs,
    ], { encoding: 'utf8' });
    expect(compile.status ?? -1, compile.stderr).toBe(0);
    const policy = JSON.parse(
      fs.readFileSync(path.join(fixtureProject, 'csp-policy.json'), 'utf8'),
    ) as { header: string; contributions_sha256: string };
    const dist: string = path.join(fixtureProject, 'dist');
    fs.mkdirSync(dist, { recursive: true });
    fs.copyFileSync(path.join(fixtureProject, 'public', '_headers'), path.join(dist, '_headers'));
    fs.writeFileSync(
      path.join(dist, '.build-origin.json'),
      JSON.stringify({ csp: { header: policy.header, contributions_sha256: policy.contributions_sha256 } }),
    );
    fs.writeFileSync(
      path.join(fixtureProject, '.build-published.json'),
      JSON.stringify({ built_root: dist, built_at: new Date().toISOString() }),
    );
    const handoff: ParsedHandoff = {
      id: label, skill: SKILL, mode: 'direct', route: 'build-verify',
      inputs: {
        project_path: fixtureProject,
        composition_maps_path: 'compositions',
        component_library_path: 'components',
        analytics_config_path: path.join(fixtureProject, 'analytics.yaml'),
        schema_recommendations_path: 'schema',
        forms_path: path.join(fixtureProject, 'forms.yaml'),
      },
      outputs: { log_path: '.spec/testing/logs/dev-build-astro/' + label + '.md' },
    };
    const result = executeVerificationGates({
      skillName: SKILL,
      handoff,
      phase: 'direct-mode',
      attempt: { session: 'csp-freshness-gate', window_key: label, opened_at: Date.now() - 1_000 },
    });
    expect(result.error, 'executor error: ' + String(result.error)).toBeNull();
    const run = Object.values(readHookState(true).gate_runs ?? {})
      .find((candidate) => candidate.gateId === 'csp-freshness');
    return { outcome: run?.outcome, ran: result.ran };
  } finally {
    fs.rmSync(fixtureProject, { recursive: true, force: true });
  }
}

test('the gate passes through the runner after a compile with the handoff inputs', (): void => {
  const result = runGate('csp-fresh-pass', [
    '--analytics', 'analytics.yaml',
    '--forms', 'forms.yaml',
  ]);
  expect(result.ran).toContain('csp-freshness');
  expect(result.outcome?.kind, 'gate output: ' + String(result.outcome?.output ?? '')).toBe('passed');
});

test('the gate fails CSP_STALE when the compile left out the forms input the handoff names', (): void => {
  const result = runGate('csp-fresh-forms-dropped', [
    '--analytics', 'analytics.yaml',
  ]);
  expect(result.ran).toContain('csp-freshness');
  expect(result.outcome?.kind).toBe('failed');
  expect(result.outcome?.output ?? '').toContain('CSP_STALE');
});
