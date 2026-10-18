// Criterion 5: a completed direct handoff passes the real Skill admission
// (pretool-skill.ts) on a workspace whose state.md still names the retired
// `blueprint: satellite-network`, saved state unchanged. The blueprint-mode
// counterpart is refused, and `satellite-network` still fails blueprint
// selection. Each of the four frozen-lane wrappers names `--mode direct`.

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { beforeAll, afterAll, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';

const sourceRoot = path.resolve(__dirname, '..', '..', '..');
const pretoolSkillPath = path.join(sourceRoot, '.claude', 'hooks', 'pretool', 'pretool-skill.ts');

let project: TempProjectRoot;
let tempRoot: string;

const ROOT_STATE_REL = '.spec/orchestrator/state.md';
const STATE_REL = '.spec/workspaces/seo/orchestrator/state.md';
const HANDOFF_REL = '.spec/workspaces/seo/orchestrator/handoffs/status-refresh.json';

const WRAPPERS = [
  'admin-satellite-status',
  'admin-satellite-decommission',
  'admin-satellite-decommission-stage2',
  'admin-satellite-decommission-abort',
];

function writeFile(relativePath: string, content: string): void {
  const fullPath = path.join(tempRoot, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

function workspaceState(): void {
  writeFile(STATE_REL, '---\nworkspace: seo\nmode: blueprint\nblueprint: satellite-network\n---\n\n# SEO Workspace\n');
}

function writeDirectHandoff(overrides: Record<string, unknown> = {}): void {
  writeFile(HANDOFF_REL, JSON.stringify({
    $schema: 'handoff-v1',
    id: 'frozen-status-refresh-1',
    skill: 'cast-satellite-status-report',
    mode: 'direct',
    route: 'default',
    inputs: {
      network_id: 'frozen-2026-q2',
      network_root: 'seo/satellite-network/frozen-2026-q2',
    },
    outputs: {
      log_path: '.spec/workspaces/seo/orchestrator/handoffs/status-refresh.log.json',
      deliverable_dir: '.spec/workspaces/seo/deliverables/status-refresh',
    },
    ...overrides,
  }, null, 2) + '\n');
  fs.mkdirSync(path.join(tempRoot, '.spec/workspaces/seo/deliverables/status-refresh'), { recursive: true });
}

function runSkill(skill: string, handoffPath: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [pretoolSkillPath], {
    cwd: tempRoot,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill, args: handoffPath },
    }),
    encoding: 'utf8',
    timeout: 30000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: tempRoot,
      TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec'),
      TAMDOMA_TEST_MODE: 'true',
    },
  });
}

function seedState(): void {
  writeFile(ROOT_STATE_REL, '---\nworkspace: seo\nlast_updated: null\n---\n\n# Root State\n');
  workspaceState();
  writeDirectHandoff();
}

beforeAll(() => {
  project = createTempProjectRoot('frozen-status-admission-');
  tempRoot = project.root;
  for (const rel of [
    ['skills', 'cast-satellite-status-report'],
    ['workspaces', 'seo'],
    ['schemas'],
  ]) {
    fs.cpSync(
      path.join(sourceRoot, '.claude', ...rel),
      path.join(tempRoot, '.claude', ...rel),
      { recursive: true },
    );
  }
});

describe('frozen-status Skill admission', () => {
  test('direct handoff passes on retired blueprint state', () => {
    seedState();
    const before = fs.readFileSync(path.join(tempRoot, STATE_REL), 'utf8');
    const result = runSkill('cast-satellite-status-report', HANDOFF_REL);
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
    expect(fs.readFileSync(path.join(tempRoot, STATE_REL), 'utf8')).toBe(before);
  }, { timeout: 120000 });

  test('blueprint-mode handoff on retired blueprint is refused', () => {
    seedState();
    writeDirectHandoff({ mode: 'blueprint', blueprint: 'satellite-network', phase: 'network-status' });
    const result = runSkill('cast-satellite-status-report', HANDOFF_REL);
    expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
  }, { timeout: 120000 });

  test('retired blueprint name still fails resolution', () => {
    seedState();
    writeFile('.temp/blueprint-probe.ts', [
      `import { resolveBlueprint } from ${JSON.stringify(path.join(sourceRoot, '.claude', 'hooks', 'infrastructure', 'blueprint-resolution.ts'))};`,
      "const retired = resolveBlueprint('satellite-network');",
      "const v2 = resolveBlueprint('satellite-network-v2');",
      "console.log(JSON.stringify({ retired: retired === null ? 'failed' : 'resolved', v2: v2 === null ? 'failed' : 'resolved' }));",
    ].join('\n'));
    const result = spawnSync('bun', ['.temp/blueprint-probe.ts'], {
      cwd: tempRoot,
      encoding: 'utf8',
      timeout: 30000,
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: tempRoot,
        TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec'),
      },
    });
    expect(result.status, `resolve probe failed: ${result.stderr}`).toBe(0);
    const probe = JSON.parse(result.stdout.trim().split('\n').pop()!) as { retired: string; v2: string };
    expect(probe.retired).toBe('failed');
    expect(probe.v2).toBe('resolved');
  }, { timeout: 120000 });

  test('each frozen-lane wrapper drafts with --mode direct', () => {
    for (const name of WRAPPERS) {
      const text = fs.readFileSync(path.join(sourceRoot, '.claude', 'skills', name, 'SKILL.md'), 'utf8');
      expect(text.includes('--mode direct'), `${name} must name --mode direct in its handoff draft`).toBe(true);
    }
  });
});

afterAll(() => {
  project?.cleanup();
});
