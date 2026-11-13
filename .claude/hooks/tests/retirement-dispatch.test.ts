import { test, expect, beforeAll, afterAll } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';

/**
 * Retirement dispatch coverage (excluded-worker-stop U1, criterion 1):
 * selecting B from A, B, C records A and C retired, and a new dispatch
 * writing a retired design is refused naming the retirement, leaving no
 * window or record. A dispatch for B still passes.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'retirement-dispatch-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const SELECT_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/select-mockup.ts');
const PRETOOL_SKILL = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-skill.ts');

const WS = 'website';
const WS_STATE = path.join(TEST_SPEC_ROOT, 'workspaces', WS, 'orchestrator', 'state.md');
const MOCKUPS_DIR = path.join(TEST_SPEC_ROOT, 'workspaces', WS, 'deliverables', 'design', 'mockups', 'fixture-site');
const HANDOFFS_DIR = path.join(TEST_SPEC_ROOT, 'workspaces', WS, 'orchestrator', 'handoffs');

function childEnv(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    CLAUDE_PROJECT_DIR: TEMP_ROOT,
    TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT,
    TAMDOMA_TEST_MODE: 'true'
  };
}

function runScript(script: string, args: string[], timeout = 30000) {
  return spawnSync('bun', [script, ...args], {
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
  });
}

function runSkill(skill: string, handoffRel: string) {
  return spawnSync('bun', [PRETOOL_SKILL], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill, args: handoffRel }
    }),
    encoding: 'utf8',
    timeout: 15000,
    env: childEnv()
  });
}

const BASE_FRONTMATTER = [
  'mode: blueprint',
  'blueprint: local-business-website',
  'phase: mockups',
  'workflow_state: phase_active',
  'selected_artifact_path: null',
  'selected_artifact_hash: null',
  'selection_log: []'
].join('\n');

function seedAll(): void {
  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
  const lensDir = path.join(TEMP_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data');
  fs.mkdirSync(lensDir, { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json'),
    path.join(lensDir, 'lens-connector-handoff.schema.json')
  );
  fs.mkdirSync(path.dirname(WS_STATE), { recursive: true });
  fs.mkdirSync(path.join(TEST_SPEC_ROOT, 'orchestrator'), { recursive: true });
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'config.md'), '---\nmode: direct\nstarted: null\n---\n# Project Configuration\n');
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'orchestrator', 'state.md'), '---\nworkspace: website\n---\n');
  fs.writeFileSync(WS_STATE, '---\n' + BASE_FRONTMATTER + '\n---\n# state\n');
  fs.mkdirSync(MOCKUPS_DIR, { recursive: true });
  for (const name of ['variant-a.html', 'variant-b.html', 'variant-c.html']) {
    fs.writeFileSync(path.join(MOCKUPS_DIR, name), '<html><body>' + name + '</body></html>');
  }
  fs.writeFileSync(path.join(MOCKUPS_DIR, '_variant-assignments.yaml'), [
    'variants:',
    '  - id: variant-a',
    '    path: variant-a.html',
    '  - id: variant-b',
    '    path: variant-b.html',
    '  - id: variant-c',
    '    path: variant-c.html',
    ''
  ].join('\n'));
  fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'skills', 'test-retired-gate'), { recursive: true });
  fs.writeFileSync(path.join(TEMP_ROOT, '.claude', 'skills', 'test-retired-gate', 'SKILL.md'), [
    '---',
    'name: test-retired-gate',
    'description: "Fixture skill for retirement dispatch tests"',
    'model: claude-opus-5-5',
    'effort: medium',
    'argument-kind: handoff',
    'output-type: log',
    '---',
    '',
    '# test-retired-gate',
    ''
  ].join('\n'));
}

function stateFrontmatter(): Record<string, unknown> {
  const content = fs.readFileSync(WS_STATE, 'utf8');
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  return loadYaml(match![1]) as Record<string, unknown>;
}

function writeHandoff(name: string, outputFile: string): string {
  const rel = '.spec/workspaces/' + WS + '/orchestrator/handoffs/' + name;
  fs.mkdirSync(HANDOFFS_DIR, { recursive: true });
  fs.writeFileSync(path.join(HANDOFFS_DIR, name), JSON.stringify({
    $schema: 'handoff-v1',
    id: 'retired-' + name,
    mode: 'direct',
    skill: 'test-retired-gate',
    inputs: {},
    outputs: {
      log_path: '.spec/workspaces/' + WS + '/logs/testing/test-retired-gate/2026-11-12-' + name.replace(/\.json$/, '') + '.md',
      deliverable_dir: '.spec/workspaces/' + WS + '/deliverables/design/mockups/fixture-site'
    },
    work: { items: [{ unit_id: 'u-' + outputFile, output_path: '.spec/workspaces/' + WS + '/deliverables/design/mockups/fixture-site/' + outputFile }] },
    user_confirmation: { proceed: true }
  }, null, 2) + '\n');
  return rel;
}

function hookState(): Record<string, unknown> {
  const statePath = path.join(TEST_SPEC_ROOT, 'orchestrator', '.hook-state.json');
  if (!fs.existsSync(statePath)) return {};
  return JSON.parse(fs.readFileSync(statePath, 'utf8')) as Record<string, unknown>;
}

beforeAll(() => {
  seedAll();
  const selected = runScript(SELECT_CLI, ['select', 'variant-b.html', '--words', 'take B', '--variants-dir', MOCKUPS_DIR]);
  expect(selected.status, 'select B stderr=' + selected.stderr).toBe(0);
});

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

test('selecting B records A and C retired with timestamps', () => {
  const fm = stateFrontmatter();
  expect(typeof fm.selected_artifact_path).toBe('string');
  expect(String(fm.selected_artifact_path)).toContain('variant-b.html');
  const retired = fm.retired_designs as Array<Record<string, unknown>>;
  expect(Array.isArray(retired)).toBe(true);
  expect(retired.length).toBe(2);
  const paths = retired.map((row) => String(row.path));
  expect(paths.some((p) => p.includes('variant-a.html'))).toBe(true);
  expect(paths.some((p) => p.includes('variant-c.html'))).toBe(true);
  expect(paths.some((p) => p.includes('variant-b.html'))).toBe(false);
  for (const row of retired) {
    expect(typeof row.retired_at).toBe('string');
  }
});

test('a new dispatch for retired A is refused naming the retirement', () => {
  const handoffRel = writeHandoff('dispatch-a.json', 'variant-a.html');
  const r = runSkill('test-retired-gate', handoffRel);
  expect(r.status, 'expected block, got status=' + r.status + ' stderr=' + r.stderr + ' stdout=' + r.stdout).toBe(2);
  expect(r.stderr).toContain('[tamdoma][BLOCK][retired-dispatch]');
  expect(r.stderr).toContain('variant-a.html');
  expect(r.stderr.toLowerCase()).toContain('retir');
  const state = hookState();
  expect(state.active_declared_output_windows ?? {}).toEqual({});
  expect(state.skill_dispatches ?? {}).toEqual({});
});

test('a dispatch for selected B passes admission', () => {
  const handoffRel = writeHandoff('dispatch-b.json', 'variant-b.html');
  const r = runSkill('test-retired-gate', handoffRel);
  expect(r.status, 'expected allow, got status=' + r.status + ' stderr=' + r.stderr + ' stdout=' + r.stdout).toBe(0);
  expect(r.stderr).not.toContain('[tamdoma][BLOCK][retired-dispatch]');
});

test('retired rows read as retired, never accepted or passed', () => {
  const fm = stateFrontmatter();
  const retired = fm.retired_designs as Array<Record<string, unknown>>;
  for (const row of retired) {
    expect(Object.keys(row).sort()).toEqual(['path', 'retired_at']);
  }
  const content = fs.readFileSync(WS_STATE, 'utf8');
  expect(content).not.toMatch(/accepted|passed/);
});

for (const planLocation of ['in-dir', 'context']) {
  test('imported selection retires planned designs from the ' + planLocation + ' plan', () => {
    seedAll();
    const first = runScript(SELECT_CLI, ['select', 'variant-b.html', '--words', 'take B', '--variants-dir', MOCKUPS_DIR]);
    expect(first.status).toBe(0);
    if (planLocation === 'context') {
      const contextPlan = path.join(TEST_SPEC_ROOT, 'workspaces', WS, 'context', 'design', 'fixture-site', 'unit-specs', '_variant-assignments.yaml');
      fs.mkdirSync(path.dirname(contextPlan), { recursive: true });
      fs.renameSync(path.join(MOCKUPS_DIR, '_variant-assignments.yaml'), contextPlan);
    }
    const outside = path.join(TEMP_ROOT, 'outside');
    fs.mkdirSync(outside, { recursive: true });
    fs.writeFileSync(path.join(outside, 'index.html'), '<html><body>operator</body></html>');
    const imported = runScript(SELECT_CLI, ['import', path.join(outside, 'index.html'), '--source-root', outside, '--words', 'choose imported', '--variants-dir', MOCKUPS_DIR]);
    expect(imported.status, imported.stderr).toBe(0);
    const fm = stateFrontmatter();
    const retired = fm.retired_designs as Array<{ path: string; retired_at: string }>;
    expect(retired.map((row) => path.basename(row.path)).sort()).toEqual(['variant-a.html', 'variant-b.html', 'variant-c.html']);
    for (const design of ['variant-a.html', 'variant-b.html']) {
      const handoff = writeHandoff('import-excluded-' + design + '.json', design);
      const dispatch = runSkill('test-retired-gate', handoff);
      expect(dispatch.status, dispatch.stderr).toBe(2);
      expect(dispatch.stderr).toContain('[tamdoma][BLOCK][retired-dispatch]');
    }
  });
}
