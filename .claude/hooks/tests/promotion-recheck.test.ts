/**
 * promotion-recheck Test (promotion-without-git)
 *
 * Shared promotion is filesystem-only under the shipped `.spec/` ignore rule,
 * and a step whose completion failed or was cut off at promotion is finished
 * by `recheck-completion.ts --step <phase>` through the shared completer —
 * never by re-running the worker or a manual advance.
 *
 * Fixture: each test builds a fresh temp git repo whose .gitignore carries
 * the shipped `.spec/` block, a `site` workspace blueprint with phases
 * `promote` -> `finish`, a shared-output fixture skill, one handoff, a log
 * and a canonical deliverable root. Completion runs through the real
 * posttool-skill hook process; recovery runs the real recheck script.
 */

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { afterEach, expect, test } from 'bun:test';

const SOURCE_ROOT = process.cwd();
const RECHECK_SCRIPT = path.join('.claude', 'hooks', 'scripts', 'recheck-completion.ts');
const SKILL = 'test-promote';
const WORKSPACE = 'site';
const BLUEPRINT = 'promotion-recheck-bp';
const LOCAL_ROOT = `.spec/workspaces/${WORKSPACE}/deliverables/design/tokens`;
const SHARED_ROOT = '.spec/shared/deliverables/design/tokens';
const HANDOFF = `.spec/workspaces/${WORKSPACE}/orchestrator/handoffs/promote.json`;
const LOG_PATH = `.spec/workspaces/${WORKSPACE}/logs/${SKILL}/run.md`;

interface Fixture {
  root: string;
  write(relativePath: string, content: string): void;
  runPosttoolSync(toolOutput: string): ReturnType<typeof spawnSync>;
  runRecheck(step: string): ReturnType<typeof spawnSync>;
  gitStatus(): string;
  gitLsFiles(): string;
  phase(): string | null;
  dispatchRecord(): Record<string, unknown> | null;
  setDispatch(patch: Record<string, unknown>): void;
  promotionYaml(): Record<string, unknown> | null;
  cleanup(): void;
}

const created: string[] = [];
afterEach(() => {
  while (created.length > 0) {
    fs.rmSync(created.pop()!, { recursive: true, force: true });
  }
});

function writeIn(root: string, relativePath: string, content: string): void {
  const full = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

// Hook state lives under the workspace spec dir once a workspace is active;
// the session lease lives under the root spec dir.
function stateFile(root: string): string {
  return path.join(root, '.spec', 'workspaces', WORKSPACE, 'orchestrator', '.hook-state.json');
}

function leaseFile(root: string): string {
  return path.join(root, '.spec', 'orchestrator', 'session-lease.json');
}

function seedLease(root: string, sessionId: string): void {
  writeIn(root, '.spec/orchestrator/session-lease.json',
    JSON.stringify({ session_id: sessionId, last_seen: Date.now() }) + '\n');
}

function readState(root: string): Record<string, any> {
  return JSON.parse(fs.readFileSync(stateFile(root), 'utf8'));
}

function workspaceState(root: string): string {
  return fs.readFileSync(path.join(root, '.spec', 'workspaces', WORKSPACE, 'orchestrator', 'state.md'), 'utf8');
}

function phaseOf(root: string): string | null {
  const content = workspaceState(root);
  const match = content.match(/^phase: (.*)$/m);
  return match ? match[1].trim() : null;
}

function seedDispatchRecord(root: string, overrides: Record<string, unknown> = {}): void {
  const record = {
    session_id: 'recheck-session',
    skill: SKILL,
    handoff_path: HANDOFF,
    log_path: LOG_PATH,
    window_key: HANDOFF,
    opened_at: 2_000,
    ...overrides
  };
  const statePath = stateFile(root);
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const state = fs.existsSync(statePath) ? readState(root) : {};
  state.skill_dispatches = { ...(state.skill_dispatches ?? {}), [HANDOFF]: record };
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf8');
  seedLease(root, 'recheck-session');
}

function buildFixture(): Fixture {
  const root = fs.mkdtempSync(path.join(require('os').tmpdir(), 'promotion-recheck-'));
  created.push(root);
  const env = {
    ...process.env,
    CLAUDE_PROJECT_DIR: root,
    TAMDOMA_TEST_MODE: 'true',
    // The test preload binds a throwaway .spec; children must see this root's.
    TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec')
  };

  spawnSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  spawnSync('git', ['config', 'user.email', 'test@example.com'], { cwd: root, stdio: 'ignore' });
  spawnSync('git', ['config', 'user.name', 'Test'], { cwd: root, stdio: 'ignore' });

  writeIn(root, '.gitignore', '# >>> tamdoma-framework >>>\n.spec/\n.temp/\n# <<< tamdoma-framework <<<\n');
  writeIn(root, '.claude/workflow/orchestrator.md', '# orchestrator\n');
  writeIn(
    root,
    `.claude/skills/${SKILL}/SKILL.md`,
    [
      '---',
      `name: ${SKILL}`,
      'version: "1.0.0"',
      'description: Fixture shared-output skill for promotion recheck',
      'model: claude-opus-5-5',
      'effort: medium',
      'argument-kind: handoff',
      'output-type: log',
      'output_scope: shared',
      '---',
      '',
      `# ${SKILL}`,
      ''
    ].join('\n')
  );
  writeIn(
    root,
    `.claude/workspaces/${WORKSPACE}/manifest.yaml`,
    `name: ${WORKSPACE}\nscope: named\ndefault_artifact_root: ${WORKSPACE}/\ndefault_planning_root: .spec/workspaces/${WORKSPACE}/\n`
  );
  writeIn(
    root,
    `.claude/workspaces/${WORKSPACE}/blueprints/${BLUEPRINT}.md`,
    [
      '---',
      `name: ${BLUEPRINT}`,
      'version: "1.0.0"',
      'type: blueprint',
      `workspace_package: ${WORKSPACE}`,
      'workspace_scope: named',
      `artifact_root: ${WORKSPACE}/`,
      `planning_root: .spec/workspaces/${WORKSPACE}/`,
      'phases:',
      '  - name: promote',
      `    skill: ${SKILL}`,
      '    checkpoint: false',
      '  - name: finish',
      `    skill: ${SKILL}`,
      '    checkpoint: false',
      '---',
      ''
    ].join('\n')
  );
  writeIn(root, '.spec/orchestrator/state.md', `---\nworkspace: ${WORKSPACE}\n---\n`);
  writeIn(
    root,
    `.spec/workspaces/${WORKSPACE}/orchestrator/state.md`,
    `---\nmode: blueprint\nblueprint: ${BLUEPRINT}\nworkflow_state: ready\nphase: promote\ncurrent_phase_index: 0\nphase_entered_at: 1000\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n`
  );
  writeIn(
    root,
    HANDOFF,
    JSON.stringify(
      {
        $schema: 'handoff-v1',
        id: 'promotion-recheck',
        skill: SKILL,
        mode: 'blueprint',
        blueprint: BLUEPRINT,
        phase: 'promote',
        inputs: {},
        outputs: {
          deliverable_dir: `${LOCAL_ROOT}/`,
          tokens_file: `${LOCAL_ROOT}/tokens.yaml`,
          log_path: LOG_PATH
        },
        user_confirmation: { proceed: true }
      },
      null,
      2
    ) + '\n'
  );
  writeIn(root, LOG_PATH, `---\nskill: ${SKILL}\nresult: DONE\ncoverage: complete\nunits: []\ninventory: []\nlocal_plans: []\nstatus: success\n---\n`);
  writeIn(root, `${LOCAL_ROOT}/tokens.yaml`, 'meta:\n  project: fixture\n');
  seedDispatchRecord(root);
  seedLease(root, 'recheck-session');

  spawnSync('git', ['add', '.gitignore', '.claude'], { cwd: root, stdio: 'ignore' });
  spawnSync('git', ['commit', '-qm', 'fixture'], { cwd: root, stdio: 'ignore' });

  const fixture: Fixture = {
    root,
    write: (relativePath, content) => writeIn(root, relativePath, content),
    runPosttoolSync(toolOutput) {
      return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-skill.ts')], {
        cwd: root,
        input: JSON.stringify({
          tool_name: 'Skill',
          tool_input: { skill: SKILL, args: HANDOFF },
          tool_output: toolOutput,
          session_id: 'recheck-session',
          tool_use_id: 'toolu_recheck'
        }),
        encoding: 'utf8',
        timeout: 15000,
        env
      });
    },
    runRecheck(step) {
      return spawnSync('bun', [path.join(SOURCE_ROOT, RECHECK_SCRIPT), '--step', step], {
        cwd: root,
        encoding: 'utf8',
        timeout: 15000,
        env
      });
    },
    gitStatus() {
      return spawnSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).stdout.trim();
    },
    gitLsFiles() {
      return spawnSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).stdout.trim();
    },
    phase: () => phaseOf(root),
    dispatchRecord() {
      const state = fs.existsSync(stateFile(root)) ? readState(root) : {};
      return state.skill_dispatches?.[HANDOFF] ?? null;
    },
    setDispatch(patch) {
      const statePath = stateFile(root);
      const state = fs.existsSync(statePath) ? readState(root) : {};
      const record = state.skill_dispatches?.[HANDOFF];
      if (record === undefined) {
        seedDispatchRecord(root, patch);
        return;
      }
      state.skill_dispatches[HANDOFF] = { ...record, ...patch };
      fs.writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf8');
    },
    promotionYaml() {
      const file = path.join(root, SHARED_ROOT, 'promotion.yaml');
      if (!fs.existsSync(file)) return null;
      const content = fs.readFileSync(file, 'utf8');
      const out: Record<string, unknown> = {};
      for (const line of content.split('\n')) {
        const m = line.match(/^(\w+):\s*(.*)$/);
        if (m) out[m[1]] = m[2];
      }
      return out;
    },
    cleanup() {
      fs.rmSync(root, { recursive: true, force: true });
    }
  };
  return fixture;
}

function promotionYamlText(originalPath: string, consumers = '[]'): string {
  return [
    `promoted_from: ${WORKSPACE}`,
    `promoted_at: 2026-01-01T00:00:00.000Z`,
    'promoted_by: shared-promotion-automation',
    'artifact_kind: directory',
    `original_path: ${originalPath}`,
    `consumers: ${consumers}`,
    ''
  ].join('\n');
}

const SUCCESS_OUTPUT = `Log: ${LOG_PATH}\n\nDone.`;

// Simulate the post-rename cut-off state: shared root holds the folder, local
// root is gone. mkdirs the shared parent first (rename requires it).
function moveToShared(root: string): void {
  const shared = path.join(root, SHARED_ROOT);
  fs.mkdirSync(path.dirname(shared), { recursive: true });
  fs.renameSync(path.join(root, LOCAL_ROOT), shared);
}

// ── Criterion 1: promoted completion under .spec/ ignore leaves git untouched ──

test('completion promotes shared deliverable with the git index and status unchanged', () => {
  const f = buildFixture();
  const statusBefore = f.gitStatus();
  const filesBefore = f.gitLsFiles();

  const result = f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(result.status, `posttool exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);

  // Promotion finished the step instead of blocking with
  // shared-promotion-failed, and it never touched the index.
  expect(f.phase(), 'phase advanced past promote').toBe('finish');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'tokens.yaml')), 'artifact at shared root').toBe(true);
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml')), 'promotion.yaml at shared root').toBe(true);
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'forwarding marker at local root').toBe(true);
  expect(f.gitStatus(), 'git status unchanged by promotion').toBe(statusBefore);
  expect(f.gitLsFiles(), 'git index unchanged by promotion').toBe(filesBefore);
});

test('promotion failure notice names the recheck command for the step', () => {
  const f = buildFixture();
  // A foreign record at the shared root makes promotion refuse with paths.
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText('.spec/workspaces/other/deliverables/design/tokens/'));
  writeIn(f.root, `${SHARED_ROOT}/tokens.yaml`, 'meta:\n  foreign: true\n');

  const result = f.runPosttoolSync(SUCCESS_OUTPUT);
  const output = `${result.stdout}\n${result.stderr}`;
  expect(output, 'failure notice').toContain('shared-promotion-failed');
  expect(output, 'notice names the recheck command for this step').toContain('recheck-completion.ts --step promote');
});

// ── Criterion 2: cut-off promotion is finished by the recheck ──

test('recheck repairs a cut-off promotion (renamed, marker missing) and advances the phase', () => {
  const f = buildFixture();
  // Simulate a completer cut off after the rename: shared root holds the
  // deliverable plus its record, local root is gone, no marker.
  moveToShared(f.root);
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`));
  seedDispatchRecord(f.root, { claimed_at: 1_500 });

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);

  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'marker repaired').toBe(true);
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'tokens.yaml')), 'artifact checked at shared root').toBe(true);
  expect(f.phase(), 'phase advanced by the recheck').toBe('finish');
  // No worker and no re-admission: the departed phase's record is pruned by
  // the advance and nothing new is admitted under the handoff key.
  const record = f.dispatchRecord();
  expect(record === null || record.opened_at === 2_000, 'no fresh dispatch record was admitted').toBe(true);
});

test('recheck finishes a cut-off promotion with an empty local root and partial marker', () => {
  const f = buildFixture();
  moveToShared(f.root);
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`));
  fs.mkdirSync(path.join(f.root, LOCAL_ROOT), { recursive: true });
  writeIn(f.root, `${LOCAL_ROOT}/promoted-to.txt`, 'promoted-to:\n');
  seedDispatchRecord(f.root, { claimed_at: 1_500 });

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(fs.readFileSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt'), 'utf8')).toContain(`promoted-to: ${SHARED_ROOT}/`);
  expect(f.phase()).toBe('finish');
});

// ── Criterion 3: foreign or missing record / missing artifact refuses ──

test('shared root with a record naming another local root refuses with paths and changes nothing', () => {
  const f = buildFixture();
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText('.spec/workspaces/other/deliverables/design/tokens/'));
  writeIn(f.root, `${SHARED_ROOT}/tokens.yaml`, 'meta:\n  foreign: true\n');
  const stateBefore = fs.existsSync(stateFile(f.root)) ? fs.readFileSync(stateFile(f.root), 'utf8') : '';
  // The completion runs on the seeded unclaimed record (claimed_at absent:
  // the completer claims it itself).

  const result = f.runPosttoolSync(SUCCESS_OUTPUT);
  const output = `${result.stdout}\n${result.stderr}`;
  expect(output).toContain('shared-promotion-failed');
  expect(output, 'refusal names the conflicting shared root').toContain(SHARED_ROOT);
  expect(f.phase(), 'phase unchanged').toBe('promote');
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml'), 'utf8'), 'foreign record untouched')
    .toContain('other/deliverables');
  expect(fs.readFileSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'), 'utf8'), 'local root untouched').toContain('fixture');
  const stateAfter = fs.existsSync(stateFile(f.root)) ? fs.readFileSync(stateFile(f.root), 'utf8') : '';
  expect(stateAfter === stateBefore || JSON.parse(stateAfter).skill_dispatches?.[HANDOFF]?.completed_at === undefined
    || JSON.parse(stateAfter).skill_dispatches?.[HANDOFF]?.completion_outcome !== 'passed',
    'completion not recorded as passed').toBe(true);
});

test('bare shared root folder (no record) is never proof: refusal with paths', () => {
  const f = buildFixture();
  fs.mkdirSync(path.join(f.root, SHARED_ROOT), { recursive: true });
  writeIn(f.root, `${SHARED_ROOT}/tokens.yaml`, 'meta:\n  bare: true\n');
  seedDispatchRecord(f.root, { claimed_at: 1_500 });

  const result = f.runRecheck('promote');
  expect(result.status, 'recheck refuses a bare shared root').toBe(1);
  const output = `${result.stdout}\n${result.stderr}`;
  expect(output).toContain(SHARED_ROOT);
  expect(f.phase(), 'phase unchanged').toBe('promote');
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'no marker written').toBe(false);
});

test('record match with a required artifact missing refuses with paths', () => {
  const f = buildFixture();
  moveToShared(f.root);
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`));
  fs.rmSync(path.join(f.root, SHARED_ROOT, 'tokens.yaml'));
  seedDispatchRecord(f.root, { claimed_at: 1_500 });

  const result = f.runRecheck('promote');
  expect(result.status, 'recheck refuses a missing required artifact').toBe(1);
  const output = `${result.stdout}\n${result.stderr}`;
  expect(output).toContain('tokens.yaml');
  expect(f.phase(), 'phase unchanged').toBe('promote');
});

// ── Criterion 4: consumers entries survive recheck repair ──

test('recheck over a completed promotion keeps consumers entries unchanged', () => {
  const f = buildFixture();
  moveToShared(f.root);
  const consumers = '\n  - workspace: shop\n    consumed_at: 2026-01-02T00:00:00.000Z';
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`, consumers));
  writeIn(f.root, `${LOCAL_ROOT}/promoted-to.txt`, `promoted-to: ${SHARED_ROOT}/\n`);
  seedDispatchRecord(f.root, { claimed_at: 1_500 });

  const before = fs.readFileSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml'), 'utf8');
  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}`).toBe(0);
  const after = fs.readFileSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml'), 'utf8');
  expect(after, 'promotion.yaml consumers preserved byte-for-byte').toBe(before);
  expect(after).toContain('workspace: shop');
});

// ── Criterion 5: old staging failure finishes through recheck ──

test('step blocked by the old staging failure completes on recheck', () => {
  const f = buildFixture();
  // The #217 state: the old writer moved the folder, wrote promotion.yaml
  // after the move, wrote the marker, then died at `git add` on ignored
  // paths. Its completion record is finalized but the phase never left.
  moveToShared(f.root);
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`));
  writeIn(f.root, `${LOCAL_ROOT}/promoted-to.txt`, `promoted-to: ${SHARED_ROOT}/\n`);
  seedDispatchRecord(f.root, { claimed_at: 1_500, completed_at: 1_600 });

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase(), 'phase advanced after required artifacts checked').toBe('finish');
});

// Criterion 2 through the real boundary: the first completion fails at
// promotion, then the recheck finishes the same record after the obstruction
// clears — no re-dispatch, no manual advance.
test('a completion blocked at promotion finishes through recheck once the shared root clears', () => {
  const f = buildFixture();
  // A bare folder occupies the shared destination, so the first completion
  // fails at promotion the way the old staging failure did.
  writeIn(f.root, `${SHARED_ROOT}/stray.txt`, 'occupied\n');
  const first = f.runPosttoolSync('done');
  const firstOut = `${first.stdout}\n${first.stderr}`;
  expect(firstOut, 'first completion failed at promotion').toContain('shared-promotion-failed');
  expect(f.phase()).toBe('promote');
  expect(f.dispatchRecord()?.completion_outcome, 'blocked stamp targets the recheck').toBe('blocked');

  fs.rmSync(path.join(f.root, SHARED_ROOT), { recursive: true, force: true });
  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase()).toBe('finish');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml'))).toBe(true);
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt'))).toBe(true);
});

// ── Criterion 6: refusal rules ──

test('recheck refuses a step whose completion already passed', () => {
  const f = buildFixture();
  // A passing completion: promoted, phase at finish, outcome recorded.
  moveToShared(f.root);
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`));
  writeIn(f.root, `${LOCAL_ROOT}/promoted-to.txt`, `promoted-to: ${SHARED_ROOT}/\n`);
  seedDispatchRecord(f.root, { claimed_at: 1_500, completed_at: 1_600, completion_outcome: 'passed' });
  const stateBefore = fs.readFileSync(stateFile(f.root), 'utf8');

  const result = f.runRecheck('promote');
  expect(result.status, 'recheck refuses a passed completion').toBe(1);
  expect(fs.readFileSync(stateFile(f.root), 'utf8'), 'state unchanged').toBe(stateBefore);
});

test('recheck refuses an unknown step', () => {
  const f = buildFixture();
  seedDispatchRecord(f.root, { claimed_at: 1_500 });
  const result = f.runRecheck('no-such-step');
  expect(result.status).toBe(1);
  const output = `${result.stdout}\n${result.stderr}`;
  expect(output.toLowerCase()).toContain('no-such-step');
});

test('recheck refuses a completion still running (fresh claim)', () => {
  const f = buildFixture();
  seedDispatchRecord(f.root, { claimed_at: Date.now() });
  const stateBefore = fs.readFileSync(stateFile(f.root), 'utf8');

  const result = f.runRecheck('promote');
  expect(result.status, 'fresh claim reads as still running').toBe(1);
  expect(f.phase(), 'phase unchanged').toBe('promote');
  expect(f.dispatchRecord()?.claimed_at, 'claim untouched').not.toBe(undefined);
});

test('recheck never progresses a phase whose completion checks fail', () => {
  const f = buildFixture();
  // Eligible record, but the log the completion checks need is gone.
  moveToShared(f.root);
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`));
  seedDispatchRecord(f.root, { claimed_at: 1_500 });
  fs.rmSync(path.join(f.root, LOG_PATH));

  const result = f.runRecheck('promote');
  expect(result.status, 'failed checks refuse progression').toBe(1);
  expect(f.phase(), 'phase unchanged').toBe('promote');
});

// F1: interruption after metadata creation must preserve that record on replay.
test('recheck preserves a promotion record written before the rename', () => {
  const f: Fixture = buildFixture();
  const original: string = promotionYamlText(`${LOCAL_ROOT}/`, '\n  - workspace: shop');
  writeIn(f.root, `${LOCAL_ROOT}/promotion.yaml`, original);
  seedDispatchRecord(f.root, { claimed_at: 1_500 });
  const result: ReturnType<typeof spawnSync> = f.runRecheck('promote');
  expect(result.status).toBe(0);
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml'), 'utf8')).toBe(original);
  expect(f.phase()).toBe('finish');
});

// F2: verification must identify the shared conflict when local artifacts moved.
test('recheck reports both conflicting roots when a moved destination lacks its record', () => {
  const f: Fixture = buildFixture();
  moveToShared(f.root);
  seedDispatchRecord(f.root, { claimed_at: 1_500 });
  const artifactsBefore: string = fs.readFileSync(path.join(f.root, SHARED_ROOT, 'tokens.yaml'), 'utf8');
  const result: ReturnType<typeof spawnSync> = f.runRecheck('promote');
  const output: string = `${result.stdout}\n${result.stderr}`;
  expect(result.status).toBe(1);
  expect(output).toContain(LOCAL_ROOT);
  expect(output).toContain(SHARED_ROOT);
  expect(f.phase()).toBe('promote');
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT))).toBe(false);
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'tokens.yaml'), 'utf8')).toBe(artifactsBefore);
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml'))).toBe(false);
});

// F3: concurrent operator commands must decide eligibility under the lease lock.
test('concurrent rechecks complete once and refuse the second replay', async () => {
  const f: Fixture = buildFixture();
  moveToShared(f.root);
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`));
  seedDispatchRecord(f.root, { claimed_at: 1_500 });
  const lock: string = leaseFile(f.root) + '.lock';
  fs.writeFileSync(lock, String(process.pid));
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    CLAUDE_PROJECT_DIR: f.root,
    TAMDOMA_TEST_MODE: 'true',
    TAMDOMA_TEST_SPEC_ROOT: path.join(f.root, '.spec')
  };
  const args: string[] = ['bun', path.join(SOURCE_ROOT, RECHECK_SCRIPT), '--step', 'promote'];
  const first: Bun.Subprocess<'ignore', 'pipe', 'pipe'> = Bun.spawn(args, { cwd: f.root, env, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' });
  const second: Bun.Subprocess<'ignore', 'pipe', 'pipe'> = Bun.spawn(args, { cwd: f.root, env, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' });
  await Bun.sleep(400);
  fs.unlinkSync(lock);
  const statuses: number[] = await Promise.all([first.exited, second.exited]);
  const outputs: string[] = await Promise.all([new Response(first.stdout).text(), new Response(second.stdout).text()]);
  expect(statuses.sort()).toEqual([0, 1]);
  expect(outputs.filter((output: string) => output.includes('step \'promote\' completed'))).toHaveLength(1);
  expect(f.phase()).toBe('finish');
}, 10000);
