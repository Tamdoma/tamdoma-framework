/**
 * batch-scratch-admission Test (per-batch-scratch leaf, criterion 2)
 *
 * Proves at the real hook-process boundary:
 * - dispatching a batch handoff through pretool-skill.ts creates the
 *   handoff's outputs.scratch_dir inside the repo before the worker starts
 * - a forked caller's Write under that folder passes the Write/Edit hook
 *   (fork-scratch and orchestrator-work)
 * - a forked caller's Bash write under that folder passes the Bash hook
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '..', '..', '..');
const pretoolSkillPath = path.join(sourceRoot, '.claude', 'hooks', 'pretool', 'pretool-skill.ts');
const writeHookPath = path.join(sourceRoot, '.claude', 'hooks', 'index.ts');
const bashHookPath = path.join(sourceRoot, '.claude', 'hooks', 'pretool', 'pretool-bash-lease.ts');

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'batch-scratch-admission-'));

afterAll(() => {
  fs.rmSync(tempRoot, { recursive: true, force: true });
});

const SKILL = 'test-pbs-worker';
const HANDOFF_REL = '.spec/workspaces/website/orchestrator/handoffs/pbs-batch.json';
const SCRATCH_ID = 'pbs-adm-r1-b1';
const SCRATCH_REL = '.temp/batch-scratch/' + SCRATCH_ID + '/';

function writeFile(rel: string, content: string): void {
  const p = path.join(tempRoot, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}

function hookEnv(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    CLAUDE_PROJECT_DIR: tempRoot,
    TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec'),
    TAMDOMA_TEST_MODE: 'true',
  };
}

function resetFixture(): void {
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
  fs.rmSync(path.join(tempRoot, '.temp'), { recursive: true, force: true });
  fs.rmSync(path.join(tempRoot, '.claude'), { recursive: true, force: true });
  writeFile('.claude/skills/' + SKILL + '/SKILL.md', `---
name: ${SKILL}
version: "1.0.0"
description: "Fixture batch worker for scratch admission"
model: claude-opus-5-5
effort: medium
context: fork
argument-kind: handoff
output-type: log
---

# ${SKILL}
`);
  fs.mkdirSync(path.join(tempRoot, '.claude', 'schemas'), { recursive: true });
  fs.copyFileSync(
    path.join(sourceRoot, '.claude', 'schemas', 'operator-invariant.schema.yaml'),
    path.join(tempRoot, '.claude', 'schemas', 'operator-invariant.schema.yaml'),
  );
  fs.mkdirSync(path.join(tempRoot, '.claude', 'skills', 'dev-lens-connector', 'data'), { recursive: true });
  fs.copyFileSync(
    path.join(sourceRoot, '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json'),
    path.join(tempRoot, '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json'),
  );
  writeFile('.spec/config.md', '---\nmode: direct\n---\n\n# Config\n');
  writeFile('.spec/orchestrator/state.md', '---\nworkspace: website\nlast_updated: null\n---\n\n# Root State\n');
  writeFile('.spec/workspaces/website/orchestrator/state.md', `---
mode: direct
workspace: website
workflow_state: ready
phase: null
active_agent: null
blocked: false
last_updated: 2026-05-24T10:00:00.000Z
---

# Workspace State
`);
  writeFile(HANDOFF_REL, JSON.stringify({
    $schema: 'handoff-v1',
    id: SCRATCH_ID,
    mode: 'direct',
    skill: SKILL,
    inputs: {},
    outputs: {
      deliverable_dir: '.spec/workspaces/website/deliverables/testing/pbs-batch/',
      log_path: '.spec/workspaces/website/logs/testing/' + SKILL + '/2026-05-24-' + SCRATCH_ID + '.md',
      scratch_dir: SCRATCH_REL,
    },
    work: { batchId: 'b1', parallel_max: 3, items: [{ unit_id: 'u1', unit_type: 'service-page', path: '.spec/workspaces/website/deliverables/testing/pbs-batch/u1.md' }] },
    user_confirmation: { proceed: true },
  }, null, 2) + '\n');
}

function runPretoolSkill(): SpawnSyncReturns<string> {
  return spawnSync('bun', [pretoolSkillPath], {
    cwd: tempRoot,
    input: JSON.stringify({ tool_name: 'Skill', tool_input: { skill: SKILL, args: HANDOFF_REL } }),
    encoding: 'utf8',
    timeout: 15000,
    env: hookEnv(),
  });
}

test('admission creates outputs.scratch_dir for the dispatched batch handoff', () => {
  resetFixture();
  const scratchDir = path.join(tempRoot, SCRATCH_REL);
  expect(fs.existsSync(scratchDir), 'scratch folder must not exist before admission').toBe(false);
  const result = runPretoolSkill();
  expect(result.status, 'admission exit: stderr=' + result.stderr).toBe(0);
  expect(fs.existsSync(scratchDir), 'scratch folder exists after admission').toBe(true);
  expect(fs.statSync(scratchDir).isDirectory()).toBe(true);
}, { timeout: 120000 });

test('admission refuses a scratch ancestor redirected outside the repository', () => {
  resetFixture();
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'batch-scratch-outside-'));
  try {
    fs.mkdirSync(path.join(tempRoot, '.temp'), { recursive: true });
    fs.symlinkSync(outside, path.join(tempRoot, '.temp/batch-scratch'), 'dir');
    const result = runPretoolSkill();
    expect(fs.existsSync(path.join(outside, SCRATCH_ID)), 'admission must not create scratch outside the repo').toBe(false);
    expect(result.status, 'admission must refuse the redirected path').toBe(2);
  } finally {
    fs.rmSync(outside, { recursive: true, force: true });
  }
});

// Write/Edit hook: a forked caller (agent_id present, scratchpad elsewhere)
// writing inside the batch scratch folder must pass every write hook. The
// folder lives outside the session scratchpad and outside every .spec skill
// output lane, so neither fork-scratch nor orchestrator-work blocks it.
test('a forked caller Write under the batch scratch folder passes the write hook', () => {
  resetFixture();
  fs.mkdirSync(path.join(tempRoot, SCRATCH_REL), { recursive: true });
  const target = path.join(tempRoot, SCRATCH_REL, 'helper.sh');
  const result = spawnSync('bun', [writeHookPath], {
    cwd: tempRoot,
    input: JSON.stringify({
      tool_name: 'Write',
      tool_input: { file_path: target, content: '# helper\n' },
      session_id: 'sess-pbs',
      agent_id: 'fork-pbs-worker',
      scratchpad_dir: path.join(tempRoot, 'session-scratchpad'),
      cwd: tempRoot,
    }),
    encoding: 'utf8',
    timeout: 10000,
    env: hookEnv(),
  });
  expect(result.status, 'write hook exit: stderr=' + result.stderr + ' stdout=' + result.stdout).toBe(0);
}, { timeout: 120000 });

// Bash hook: the only Bash hook in the chain is pretool-bash-lease, which
// blocks forked selection writers only. A forked worker writing into its
// batch scratch folder through Bash passes.
test('a forked caller Bash write under the batch scratch folder passes the bash hook', () => {
  resetFixture();
  fs.mkdirSync(path.join(tempRoot, SCRATCH_REL), { recursive: true });
  const target = path.join(tempRoot, SCRATCH_REL, 'notes.txt');
  const command = 'printf x > ' + JSON.stringify(target);
  const result = spawnSync('bun', [bashHookPath], {
    cwd: tempRoot,
    input: JSON.stringify({
      tool_name: 'Bash',
      tool_input: { command },
      session_id: 'sess-pbs',
      agent_id: 'fork-pbs-worker',
    }),
    encoding: 'utf8',
    timeout: 10000,
    env: hookEnv(),
  });
  expect(result.status, 'bash hook exit: stderr=' + result.stderr + ' stdout=' + result.stdout).toBe(0);
  expect(spawnSync('bash', ['-c', command], { cwd: tempRoot, env: hookEnv() }).status).toBe(0);
  expect(fs.readFileSync(target, 'utf8')).toBe('x');
}, { timeout: 120000 });
