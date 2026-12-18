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
import type { ParsedHandoff } from '../types';

const SOURCE_ROOT = process.cwd();
const RECHECK_SCRIPT = path.join('.claude', 'hooks', 'scripts', 'recheck-completion.ts');
const ARCHIVE_SCRIPT = path.join('.claude', 'hooks', 'scripts', 'archive-unrecorded-shared-root.ts');
const SKILL = 'test-promote';
const WORKSPACE = 'site';
const BLUEPRINT = 'promotion-recheck-bp';
const LOCAL_ROOT = `.spec/workspaces/${WORKSPACE}/deliverables/design/tokens`;
const SHARED_ROOT = '.spec/shared/deliverables/design/tokens';
const HANDOFF = `.spec/workspaces/${WORKSPACE}/orchestrator/handoffs/promote.json`;
const LOG_PATH = `.spec/workspaces/${WORKSPACE}/logs/testing/${SKILL}/2026-11-12-run.md`;

interface Fixture {
  root: string;
  localRoot: string;
  sharedRoot: string;
  rel: string;
  write(relativePath: string, content: string): void;
  runPosttoolSync(toolOutput: string): ReturnType<typeof spawnSync>;
  runRecheck(step: string): ReturnType<typeof spawnSync>;
  runArchive(): ReturnType<typeof spawnSync>;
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

function fixtureEnv(root: string): NodeJS.ProcessEnv {
  return {
    ...process.env,
    CLAUDE_PROJECT_DIR: root,
    TAMDOMA_TEST_MODE: 'true',
    // The test preload binds a throwaway .spec; children must see this root's.
    TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec')
  };
}

function buildFixture(options: { rel?: string; tokenFile?: string; checkpointPromote?: boolean; finalStep?: boolean } = {}): Fixture {
  const rel = options.rel ?? '';
  const tokenFile = options.tokenFile ?? 'tokens.yaml';
  const deliverableDir = rel === '' ? LOCAL_ROOT : `${LOCAL_ROOT}/${rel}`;
  const root = fs.mkdtempSync(path.join(require('os').tmpdir(), 'promotion-recheck-'));
  created.push(root);
  const env = fixtureEnv(root);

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
      'context: fork',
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
      `    checkpoint: ${options.checkpointPromote === true ? 'true' : 'false'}`,
      ...(options.finalStep === true ? [] : [
      '  - name: finish',
      `    skill: ${SKILL}`,
      '    checkpoint: false',
      ]),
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
          deliverable_dir: `${deliverableDir}/`,
          tokens_file: `${deliverableDir}/${tokenFile}`,
          log_path: LOG_PATH
        },
        user_confirmation: { proceed: true }
      },
      null,
      2
    ) + '\n'
  );
  writeIn(root, LOG_PATH, `---\nskill: ${SKILL}\nresult: DONE\ncoverage: complete\nunits: []\ninventory: []\nlocal_plans: []\nstatus: success\n---\n`);
  writeIn(root, `${deliverableDir}/${tokenFile}`, 'meta:\n  project: fixture\n');
  seedDispatchRecord(root);
  seedLease(root, 'recheck-session');

  spawnSync('git', ['add', '.gitignore', '.claude'], { cwd: root, stdio: 'ignore' });
  spawnSync('git', ['commit', '-qm', 'fixture'], { cwd: root, stdio: 'ignore' });

  const fixture: Fixture = {
    root,
    localRoot: LOCAL_ROOT,
    sharedRoot: SHARED_ROOT,
    rel,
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
    runArchive() {
      return spawnSync('bun', [path.join(SOURCE_ROOT, ARCHIVE_SCRIPT), '--handoff', HANDOFF], {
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

// ── Subtree re-publication (rerun-subtree-publish) ──
// A passing re-run of a shared-owned phase publishes the handoff's subtree
// inside the matching shared root. Fixtures use rel='site-b' below the
// promotion root; `seedSiteARerun` stages the same-origin state (record with
// consumers naming this local root, a sibling site, the stale marker).

function seedSameOriginShared(f: Fixture, options: { siteB?: 'old' | 'absent'; consumers?: boolean } = {}): void {
  const consumers = options.consumers === false
    ? '[]'
    : '\n  - workspace: shop\n    consumed_at: 2026-01-02T00:00:00.000Z';
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`, consumers));
  writeIn(f.root, `${SHARED_ROOT}/site-a/pack.json`, '{"site":"a"}\n');
  if (options.siteB !== 'absent') {
    writeIn(f.root, `${SHARED_ROOT}/site-b/tokens.yaml`, 'meta:\n  project: old\n');
  }
  writeIn(f.root, `${LOCAL_ROOT}/promoted-to.txt`, `promoted-to: ${SHARED_ROOT}/\n`);
}

function overwriteLocalPayload(f: Fixture, rel: string, name: string = 'tokens.yaml'): void {
  writeIn(f.root, `${LOCAL_ROOT}/${rel}/${name}`, 'meta:\n  project: rerun\n');
}

function sharedRecordText(f: Fixture): string {
  return fs.readFileSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml'), 'utf8');
}

test('a passing re-run replaces only its subtree in the shared root', () => {
  const f = buildFixture({ rel: 'site-b' });
  seedSameOriginShared(f);
  overwriteLocalPayload(f, 'site-b');
  const recordBefore = sharedRecordText(f);

  const result = f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(result.status, `posttool exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase(), 'phase advanced past promote').toBe('finish');
  expect(fs.readdirSync(path.join(f.root, SHARED_ROOT, 'site-b')), 'shared site-b holds exactly the new files').toEqual(['tokens.yaml']);
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-b', 'tokens.yaml'), 'utf8')).toContain('rerun');
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-a', 'pack.json'), 'utf8'), 'sibling site-a unchanged').toContain('"site":"a"');
  expect(sharedRecordText(f), 'promotion.yaml with consumers unchanged').toBe(recordBefore);
  expect(sharedRecordText(f)).toContain('workspace: shop');
  expect(fs.readdirSync(path.join(f.root, LOCAL_ROOT)), 'local root holds only the forwarding marker').toEqual(['promoted-to.txt']);
});

test('a first run for a second site publishes its subtree under the promoted root', () => {
  const f = buildFixture({ rel: 'site-b' });
  seedSameOriginShared(f, { siteB: 'absent' });
  const recordBefore = sharedRecordText(f);

  const result = f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(result.status, `posttool exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase(), 'phase advanced past promote').toBe('finish');
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-b', 'tokens.yaml'), 'utf8'), 'site-b published').toContain('fixture');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'site-a', 'pack.json')), 'sibling site-a unchanged').toBe(true);
  expect(sharedRecordText(f), 'promotion.yaml unchanged').toBe(recordBefore);
});

test('a root-level re-run replaces every shared entry except the carried record', () => {
  const f = buildFixture();
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`, '\n  - workspace: shop\n    consumed_at: 2026-01-02T00:00:00.000Z'));
  writeIn(f.root, `${SHARED_ROOT}/tokens.yaml`, 'meta:\n  project: old\n');
  writeIn(f.root, `${SHARED_ROOT}/stale.txt`, 'stale\n');
  writeIn(f.root, `${LOCAL_ROOT}/promoted-to.txt`, `promoted-to: ${SHARED_ROOT}/\n`);
  writeIn(f.root, `${LOCAL_ROOT}/tokens.yaml`, 'meta:\n  project: rerun\n');
  const recordBefore = sharedRecordText(f);

  const result = f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(result.status, `posttool exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase(), 'phase advanced past promote').toBe('finish');
  expect(fs.readdirSync(path.join(f.root, SHARED_ROOT)).sort(), 'shared holds exactly the new files plus promotion.yaml').toEqual(['promotion.yaml', 'tokens.yaml']);
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'tokens.yaml'), 'utf8')).toContain('rerun');
  expect(sharedRecordText(f), 'consumers survive the replace').toBe(recordBefore);
  expect(fs.readdirSync(path.join(f.root, LOCAL_ROOT)), 'local holds only the marker').toEqual(['promoted-to.txt']);
});

test('recheck finishes a root-level re-run cut off after the shared root was removed', () => {
  const f = buildFixture();
  const record = promotionYamlText(`${LOCAL_ROOT}/`, '\n  - workspace: shop\n    consumed_at: 2026-01-02T00:00:00.000Z');
  writeIn(f.root, `${LOCAL_ROOT}/promotion.yaml`, record);
  writeIn(f.root, `${LOCAL_ROOT}/promoted-to.txt`, `promoted-to: ${SHARED_ROOT}/\n`);
  writeIn(f.root, `${LOCAL_ROOT}/tokens.yaml`, 'meta:\n  project: rerun\n');
  seedDispatchRecord(f.root, { claimed_at: 1_500 });

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase()).toBe('finish');
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml'), 'utf8'), 'carried record kept').toBe(record);
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'tokens.yaml'), 'utf8')).toContain('rerun');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'promoted-to.txt')), 'marker never reaches shared').toBe(false);
});

test('a record-less partial shared root stays refused with the local payload kept', () => {
  const f = buildFixture();
  fs.mkdirSync(path.join(f.root, SHARED_ROOT), { recursive: true });
  writeIn(f.root, `${SHARED_ROOT}/stale.txt`, 'partial-removal\n');
  writeIn(f.root, `${LOCAL_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`));
  writeIn(f.root, `${LOCAL_ROOT}/promoted-to.txt`, `promoted-to: ${SHARED_ROOT}/\n`);
  writeIn(f.root, `${LOCAL_ROOT}/tokens.yaml`, 'meta:\n  project: rerun\n');
  seedDispatchRecord(f.root, { claimed_at: 1_500 });
  const localRecordBefore = fs.readFileSync(path.join(f.root, LOCAL_ROOT, 'promotion.yaml'), 'utf8');

  const result = f.runRecheck('promote');
  const output = `${result.stdout}\n${result.stderr}`;
  expect(result.status, 'recheck refuses a record-less shared root').toBe(1);
  expect(output, 'refusal names the shared root').toContain(SHARED_ROOT);
  expect(f.phase(), 'phase unchanged').toBe('promote');
  expect(fs.readFileSync(path.join(f.root, LOCAL_ROOT, 'promotion.yaml'), 'utf8'), 'carried record kept').toBe(localRecordBefore);
  expect(fs.readFileSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'), 'utf8'), 'local payload kept').toContain('rerun');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml')), 'no record fabricated').toBe(false);
});

test('recheck finishes a nested re-run cut off after shared subtree removal', () => {
  const f = buildFixture({ rel: 'site-b' });
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`));
  writeIn(f.root, `${SHARED_ROOT}/site-a/pack.json`, '{"site":"a"}\n');
  overwriteLocalPayload(f, 'site-b');
  seedDispatchRecord(f.root, { claimed_at: 1_500 });

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase()).toBe('finish');
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-b', 'tokens.yaml'), 'utf8')).toContain('rerun');
});

test('a re-run missing a required file locally blocks without a record-mismatch claim', () => {
  const f = buildFixture({ rel: 'site-b' });
  seedSameOriginShared(f);
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'site-b', 'tokens.yaml'));
  writeIn(f.root, `${LOCAL_ROOT}/site-b/notes.md`, '# rerun notes\n');
  const recordBefore = sharedRecordText(f);

  const result = f.runPosttoolSync(SUCCESS_OUTPUT);
  const output = `${result.stdout}\n${result.stderr}`;
  expect(f.phase(), 'completion blocked').toBe('promote');
  expect(output, 'block names the missing file').toContain('tokens.yaml');
  expect(output, 'no record-mismatch diagnostic on a same-origin record').not.toContain('shared-promotion-conflict');
  expect(sharedRecordText(f), 'shared record untouched').toBe(recordBefore);
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'site-b', 'notes.md')), 'local output kept').toBe(true);
});

test('a local entry outside the deliverable subtree blocks naming it and moves nothing', () => {
  const f = buildFixture({ rel: 'site-b' });
  seedSameOriginShared(f);
  overwriteLocalPayload(f, 'site-b');
  writeIn(f.root, `${LOCAL_ROOT}/stray-dir/payload.txt`, 'stray\n');
  const recordBefore = sharedRecordText(f);
  const siteBBefore = fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-b', 'tokens.yaml'), 'utf8');

  const result = f.runPosttoolSync(SUCCESS_OUTPUT);
  const output = `${result.stdout}\n${result.stderr}`;
  expect(f.phase(), 'completion blocked').toBe('promote');
  expect(output, 'block names the stray entry').toContain('stray-dir');
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'site-b', 'tokens.yaml')), 'local subtree not moved').toBe(true);
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'stray-dir', 'payload.txt')), 'stray kept').toBe(true);
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-b', 'tokens.yaml'), 'utf8'), 'old shared subtree untouched').toBe(siteBBefore);
  expect(sharedRecordText(f), 'shared record untouched').toBe(recordBefore);
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'site-a', 'pack.json')), 'sibling untouched').toBe(true);
});

test('stray output blocks completion with an absent or empty local subtree', () => {
  for (const state of ['absent', 'empty'] as const) {
    const f: Fixture = buildFixture({ rel: 'site-b' });
    seedSameOriginShared(f);
    const localSubtree: string = path.join(f.root, LOCAL_ROOT, 'site-b');
    fs.rmSync(localSubtree, { recursive: true });
    if (state === 'empty') fs.mkdirSync(localSubtree);
    writeIn(f.root, `${LOCAL_ROOT}/stray-dir/payload.txt`, 'stray\n');
    const recordBefore: string = sharedRecordText(f);
    const siteBBefore: string = fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-b', 'tokens.yaml'), 'utf8');
    const markerBefore: string = fs.readFileSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt'), 'utf8');

    const result: ReturnType<typeof spawnSync> = f.runPosttoolSync(SUCCESS_OUTPUT);
    const output: string = `${result.stdout}\n${result.stderr}`;
    expect(f.phase(), `${state} subtree with stray output blocks completion`).toBe('promote');
    expect(output).toContain('stray-dir');
    expect(fs.readFileSync(path.join(f.root, LOCAL_ROOT, 'stray-dir', 'payload.txt'), 'utf8')).toBe('stray\n');
    expect(fs.existsSync(localSubtree)).toBe(state === 'empty');
    expect(fs.readFileSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt'), 'utf8')).toBe(markerBefore);
    expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-b', 'tokens.yaml'), 'utf8')).toBe(siteBBefore);
    expect(sharedRecordText(f)).toBe(recordBefore);
    expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-a', 'pack.json'), 'utf8')).toBe('{"site":"a"}\n');
  }
});

test('a marker-only local root takes the repair path for a nested deliverable', () => {
  const f = buildFixture({ rel: 'site-b' });
  seedSameOriginShared(f);
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'site-b'), { recursive: true, force: true });
  const recordBefore = sharedRecordText(f);
  const siteBBefore = fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-b', 'tokens.yaml'), 'utf8');

  const result = f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(result.status, `posttool exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase()).toBe('finish');
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-b', 'tokens.yaml'), 'utf8'), 'shared subtree untouched').toBe(siteBBefore);
  expect(sharedRecordText(f), 'shared record untouched').toBe(recordBefore);
});

test('an empty local subtree takes the repair path', () => {
  const f = buildFixture({ rel: 'site-b' });
  seedSameOriginShared(f);
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'site-b', 'tokens.yaml'));
  const siteBBefore = fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-b', 'tokens.yaml'), 'utf8');

  const result = f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(result.status, `posttool exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase()).toBe('finish');
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-b', 'tokens.yaml'), 'utf8'), 'shared subtree untouched').toBe(siteBBefore);
});

test('a root-level local root holding only promotion.yaml takes the repair path', () => {
  const f = buildFixture();
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`));
  writeIn(f.root, `${SHARED_ROOT}/tokens.yaml`, 'meta:\n  project: shared\n');
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'));
  writeIn(f.root, `${LOCAL_ROOT}/promotion.yaml`, promotionYamlText(`${LOCAL_ROOT}/`));
  const tokensBefore = fs.readFileSync(path.join(f.root, SHARED_ROOT, 'tokens.yaml'), 'utf8');

  const result = f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(result.status, `posttool exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase()).toBe('finish');
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'tokens.yaml'), 'utf8'), 'shared payload untouched').toBe(tokensBefore);
});

test('a nested subtree holding bookkeeping filenames still counts as payload', () => {
  const f = buildFixture({ rel: 'site-b', tokenFile: 'promotion.yaml' });
  seedSameOriginShared(f);
  writeIn(f.root, `${SHARED_ROOT}/site-b/old.yaml`, 'meta:\n  project: old\n');

  const result = f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(result.status, `posttool exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase()).toBe('finish');
  expect(fs.readdirSync(path.join(f.root, SHARED_ROOT, 'site-b')), 'shared site-b holds exactly the new payload').toEqual(['promotion.yaml']);
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'site-b', 'old.yaml')), 'old shared entry removed').toBe(false);
});

// ── shared-pack-recovery (#684): archive command for a record-less shared root ──

const ARCHIVE_COMMAND = `bun .claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff ${HANDOFF}`;
const ARCHIVE_ROOT = '.spec/shared/archived-deliverables/design';

function archiveEntries(root: string): string[] {
  const dir = path.join(root, ARCHIVE_ROOT);
  return fs.existsSync(dir) ? fs.readdirSync(dir) : [];
}

test('a shared root with no promotion record refuses naming the archive command and every pack under the root', () => {
  const f = buildFixture();
  fs.mkdirSync(path.join(f.root, SHARED_ROOT), { recursive: true });
  writeIn(f.root, `${SHARED_ROOT}/site-a/pack.json`, '{"site":"a"}\n');
  writeIn(f.root, `${SHARED_ROOT}/site-b/pack.json`, '{"site":"b"}\n');

  const result = f.runPosttoolSync(SUCCESS_OUTPUT);
  const output = `${result.stdout}\n${result.stderr}`;
  expect(output).toContain('shared-promotion-failed');
  expect(output, 'refusal names the recovery command bound to this handoff').toContain(ARCHIVE_COMMAND);
  expect(output, 'refusal says every pack under the root is archived').toMatch(/every pack/i);
  expect(f.phase(), 'phase unchanged').toBe('promote');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'site-a', 'pack.json')), 'root not moved by the refusal').toBe(true);
});

test('the archive command moves every pack outside the discovery walk and the recheck promotes the local output', () => {
  const f = buildFixture();
  fs.mkdirSync(path.join(f.root, SHARED_ROOT), { recursive: true });
  writeIn(f.root, `${SHARED_ROOT}/site-a/pack.json`, '{"site":"a"}\n');
  writeIn(f.root, `${SHARED_ROOT}/site-b/pack.json`, '{"site":"b"}\n');

  const first = f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(`${first.stdout}\n${first.stderr}`).toContain('shared-promotion-failed');
  expect(f.phase()).toBe('promote');

  const archive = f.runArchive();
  const archiveOutput = `${archive.stdout}\n${archive.stderr}`;
  expect(archive.status, `archive exited ${archive.status}: ${archiveOutput}`).toBe(0);
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT)), 'shared root left the discovery walk').toBe(false);
  const archived = archiveEntries(f.root);
  expect(archived.length, 'exactly one archived root').toBe(1);
  const archivedRoot = path.join(f.root, ARCHIVE_ROOT, archived[0]);
  expect(archived[0], 'archive path carries the name plus a UTC stamp').toMatch(/^tokens-\d{4}-\d{2}-\d{2}T/);
  expect(fs.readFileSync(path.join(archivedRoot, 'site-a', 'pack.json'), 'utf8'), 'site-a pack archived whole').toBe('{"site":"a"}\n');
  expect(fs.readFileSync(path.join(archivedRoot, 'site-b', 'pack.json'), 'utf8'), 'site-b pack archived whole').toBe('{"site":"b"}\n');
  expect(archiveOutput, 'archive prints the printed recheck command').toContain('recheck-completion.ts --step promote');

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase(), 'phase advanced by the printed recheck').toBe('finish');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'tokens.yaml')), 'local output promoted').toBe(true);
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml')), 'promotion record written').toBe(true);
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'forwarding marker repaired').toBe(true);
});

test('the archive command refuses, changing nothing, on a shared root that still holds a promotion record file', () => {
  const cases: Array<{ name: string; record: string }> = [
    { name: 'a readable record naming a foreign origin', record: promotionYamlText('.spec/workspaces/other/deliverables/design/tokens/') },
    { name: 'a record file that does not parse', record: '\ta: 1\n' },
    { name: 'a record file that is not a mapping', record: '- just\n- a\n- list\n' }
  ];
  for (const entry of cases) {
    const f: Fixture = buildFixture();
    writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, entry.record);
    writeIn(f.root, `${SHARED_ROOT}/site-a/pack.json`, '{"site":"a"}\n');
    const before: string = fs.readFileSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml'), 'utf8');

    const archive: ReturnType<typeof spawnSync> = f.runArchive();
    const output: string = `${archive.stdout}\n${archive.stderr}`;
    expect(archive.status, `archive refuses with ${entry.name}: ${output}`).toBe(1);
    expect(output, 'refusal names the shared root').toContain(SHARED_ROOT);
    expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml'), 'utf8'), `${entry.name}: record untouched`).toBe(before);
    expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'site-a', 'pack.json')), `${entry.name}: root untouched`).toBe(true);
    expect(archiveEntries(f.root), `${entry.name}: nothing archived`).toEqual([]);
  }
});

test('the archive command refuses a handoff whose outputs derive no shared root', () => {
  const f = buildFixture();
  const handoff = JSON.parse(fs.readFileSync(path.join(f.root, HANDOFF), 'utf8'));
  handoff.outputs.deliverable_dir = '.spec/shared/deliverables/design/elsewhere/';
  writeIn(f.root, HANDOFF, JSON.stringify(handoff, null, 2) + '\n');

  const archive = f.runArchive();
  const output = `${archive.stdout}\n${archive.stderr}`;
  expect(archive.status, `archive refuses a non-canonical handoff: ${output}`).toBe(1);
  expect(output.toLowerCase()).toContain('shared root');
  expect(archiveEntries(f.root), 'nothing archived').toEqual([]);
});

test('a promotion refusal over a present record file names no archive command', () => {
  const cases: Array<{ name: string; record: string }> = [
    { name: 'a readable record naming a foreign origin', record: promotionYamlText('.spec/workspaces/other/deliverables/design/tokens/') },
    { name: 'a record file that does not parse', record: '\ta: 1\n' },
    { name: 'a record file that is not a mapping', record: '- just\n- a\n- list\n' }
  ];
  for (const entry of cases) {
    const f: Fixture = buildFixture();
    writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, entry.record);
    writeIn(f.root, `${SHARED_ROOT}/tokens.yaml`, 'meta:\n  payload: true\n');

    const result: ReturnType<typeof spawnSync> = f.runPosttoolSync(SUCCESS_OUTPUT);
    const output: string = `${result.stdout}\n${result.stderr}`;
    expect(output).toContain('shared-promotion-failed');
    expect(output, `${entry.name}: refusal names no archive command`).not.toContain('archive-unrecorded-shared-root');
    expect(f.phase(), `${entry.name}: phase unchanged`).toBe('promote');
  }
});

// ── accepted-residue-close: an accepted coverage residue closes through recheck ──
//
// A PARTIAL log whose coverage residue the operator accepted is excused by the
// completer, so the recheck script runs the skipped gates, promotes the shared
// output, commits the step and advances the walk; the PARTIAL log is evidence,
// never rewritten. Unaccepted or stale residue, a failed result, a missing
// required artifact and a gate failing during the recheck all keep blocking.

const ACCEPT_SCRIPT = path.join('.claude', 'workflow', 'scripts', 'record-residue-acceptance.ts');
const GATE_FAIL_SCRIPT = ['process.exit(1);', ''].join('\n');
const GATE_PASS_SCRIPT = ['process.exit(0);', ''].join('\n');

// A DONE log carrying the named inventory entries plus optional done units;
// inventory paths become check-4/5 obligations at verification time.
function inventoryLog(inventory: string[], doneUnits: string[] = []): string {
  const units = doneUnits.length === 0
    ? 'units: []'
    : ['units:', ...doneUnits.map((unit) => `  - unit_id: ${unit}\n    result: done`)].join('\n');
  return [
    '---',
    `skill: ${SKILL}`,
    'result: DONE',
    'coverage: complete',
    units,
    `inventory: [${inventory.join(', ')}]`,
    'local_plans: []',
    'status: success',
    '---',
    ''
  ].join('\n');
}

function residueLog(obligations: string[]): string {
  const lines = [
    '---',
    `skill: ${SKILL}`,
    'result: PARTIAL',
    'coverage:',
    '  residue:',
    ...obligations.map((obligation) => `    - ${obligation}`),
    'units: []',
    'inventory: []',
    'local_plans: []',
    'status: partial',
    '---',
    ''
  ];
  return lines.join('\n');
}

function failedLog(): string {
  return [
    '---',
    `skill: ${SKILL}`,
    'result: FAILED',
    'coverage: complete',
    'units: []',
    'inventory: []',
    'local_plans: []',
    'status: failed',
    '---',
    ''
  ].join('\n');
}

function writeGate(f: Fixture, content: string = GATE_PASS_SCRIPT): void {
  writeIn(f.root, `.claude/skills/${SKILL}/scripts/route-gate.ts`, content);
  writeIn(f.root, `.claude/skills/${SKILL}/verification-gates.json`,
    JSON.stringify({ gates: [{ id: 'route-gate', type: 'script', script: 'scripts/route-gate.ts', blocking: true }] }));
}

function runAccept(f: Fixture, args: string[]): { status: number; stdout: string; stderr: string } {
  const run = spawnSync('bun', [path.join(SOURCE_ROOT, ACCEPT_SCRIPT), ...args], {
    cwd: f.root, encoding: 'utf8', timeout: 15000, env: fixtureEnv(f.root)
  });
  return { status: run.status ?? -1, stdout: run.stdout ?? '', stderr: run.stderr ?? '' };
}

interface ReportProblem { problem_id: string; kind: string; obligation: string; [key: string]: unknown }

function blockingProblems(f: Fixture): ReportProblem[] {
  const report = runAccept(f, ['--print-report']);
  expect(report.status, `--print-report exited ${report.status}: ${report.stderr}`).toBe(0);
  return JSON.parse(report.stdout) as ReportProblem[];
}

// Records 'good enough' for the problems the keep predicate selects and
// returns the parsed acceptance summary; the printed report itself is the
// --report input, so every answer lands.
function acceptProblems(f: Fixture, keep: (problem: ReportProblem) => boolean): Record<string, unknown> {
  const problems = blockingProblems(f);
  const accepted = problems.filter(keep);
  const reportPath = path.join(f.root, 'report.json');
  const answersPath = path.join(f.root, 'answers.txt');
  fs.writeFileSync(reportPath, JSON.stringify(problems));
  fs.writeFileSync(answersPath, accepted.map((problem) => `${problem.problem_id}: good enough`).join('\n') + '\n');
  const accept = runAccept(f, ['--report', 'report.json', '--answers', 'answers.txt', '--operator', 'ivan']);
  expect(accept.status, `acceptance exited ${accept.status}: ${accept.stderr}`).toBe(0);
  return JSON.parse(accept.stdout) as Record<string, unknown>;
}

// Replays the command the acceptance printed: its relative script path is
// rewritten to the source checkout, the flags pass through untouched.
function runPrintedCommand(f: Fixture, command: string): ReturnType<typeof spawnSync> {
  const tokens = command.trim().split(/\s+/);
  expect(tokens[0], `printed command ${command}`).toBe('bun');
  const script = tokens[1];
  return spawnSync('bun', [path.join(SOURCE_ROOT, script), ...tokens.slice(2)], {
    cwd: f.root, encoding: 'utf8', timeout: 15000, env: fixtureEnv(f.root)
  });
}

function stateProblems(f: Fixture): Array<Record<string, unknown>> {
  const state = JSON.parse(fs.readFileSync(stateFile(f.root), 'utf8')) as Record<string, any>;
  return Object.values(state.triage_problems ?? {}) as Array<Record<string, unknown>>;
}

// Deliverable-verification checker problems only: the selector every
// acceptance predicate in this section shares.
function isDeliverableChecker(problem: Record<string, unknown>): boolean {
  return String(problem.location ?? '').startsWith('checker:deliverable-verification:');
}

function headSha(f: Fixture): string {
  return spawnSync('git', ['rev-parse', 'HEAD'], { cwd: f.root, encoding: 'utf8' }).stdout.trim();
}

// Drives the real UserPromptSubmit hook in the fixture repo: a checkpoint
// armed by an excused completion is stamped by the prompt, then resolved by
// the real approve-checkpoint script.
function runPrompt(f: Fixture, prompt: string): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'userprompt', 'userprompt-controls.ts')], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: 'recheck-session', prompt }),
    env: fixtureEnv(f.root),
    cwd: f.root,
    encoding: 'utf8',
    timeout: 30000
  });
}

function runApprove(f: Fixture, phase: string): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'workflow', 'scripts', 'approve-checkpoint.ts'), '--phase', phase], {
    env: fixtureEnv(f.root),
    cwd: f.root,
    encoding: 'utf8',
    timeout: 30000
  });
}

function bumpEnteredAt(f: Fixture, enteredAt: number): void {
  const statePath = path.join(f.root, '.spec', 'workspaces', WORKSPACE, 'orchestrator', 'state.md');
  const content = fs.readFileSync(statePath, 'utf8').replace(/phase_entered_at: \d+/, `phase_entered_at: ${enteredAt}`);
  fs.writeFileSync(statePath, content, 'utf8');
}

test('the printed recheck command closes an accepted residue: gates run, the shared root is promoted, the phase advances and the PARTIAL log is unchanged', () => {
  const f = buildFixture();
  writeGate(f);
  writeIn(f.root, LOG_PATH, residueLog(['C3 page speed collection (PAGESPEED_API_KEY missing)']));

  const first = f.runPosttoolSync(SUCCESS_OUTPUT);
  const firstOut = `${first.stdout}\n${first.stderr}`;
  expect(firstOut, 'first completion blocked on the residue log').toContain('LOG_RESIDUE');
  expect(f.dispatchRecord()?.completion_outcome, 'blocked record targets the recheck').toBe('blocked');
  expect(f.phase()).toBe('promote');
  const skippedProblem = stateProblems(f).find((problem) => problem.kind === 'unknown');
  expect(skippedProblem, 'the skipped gate was recorded as an unrun check').toBeDefined();
  const logBefore = fs.readFileSync(path.join(f.root, LOG_PATH), 'utf8');

  const summary = acceptProblems(f, (problem) => problem.kind === 'leftover');
  const command = summary.recheck_command;
  expect(command, 'acceptance prints the recheck command for this attempt').toBe(
    `bun .claude/hooks/scripts/recheck-completion.ts --step promote --session recheck-session --window ${HANDOFF} --opened_at 2000`);

  const filesBefore = f.gitLsFiles();
  const statusBefore = f.gitStatus();
  const result = runPrintedCommand(f, command as string);
  expect(result.status, `printed recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  const out = `${result.stdout}\n${result.stderr}`;
  expect(out).toContain("step 'promote' completed");

  expect(f.phase(), 'phase advanced by the excused residue close').toBe('finish');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'tokens.yaml')), 'shared deliverable promoted').toBe(true);
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml')), 'promotion record written').toBe(true);
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'forwarding marker written').toBe(true);
  expect(fs.readFileSync(path.join(f.root, LOG_PATH), 'utf8'), 'PARTIAL log unchanged').toBe(logBefore);
  expect(f.gitStatus(), 'git status unchanged by the close').toBe(statusBefore);
  expect(f.gitLsFiles(), 'git index unchanged by the close').toBe(filesBefore);
  const skippedAfter = stateProblems(f).find((problem) => problem.kind === 'unknown'
    && problem.location === `unknown:${SKILL}:route-gate:promote`);
  expect(skippedAfter, 'the gate run cleared the unrun-check problem').toBeUndefined();
});

test('the accepted-residue close commits the step when a declared output is commit-eligible', () => {
  const f = buildFixture();
  writeGate(f);
  // A declared unit output under the tracked artifact root gives the step
  // commit something real to write; .spec/ outputs are all ignored.
  const handoff: ParsedHandoff = JSON.parse(fs.readFileSync(path.join(f.root, HANDOFF), 'utf8'));
  writeIn(f.root, HANDOFF, JSON.stringify({
    ...handoff,
    work: { items: [{ unit_id: 'unit-a', output_path: 'site/output/' }] }
  }));
  writeIn(f.root, 'site/output/pack.json', '{"pack":true}\n');
  const log: string = residueLog(['coverage-a']).replace('units: []', [
    'units:',
    '  - unit_id: unit-a',
    '    result: done'
  ].join('\n'));
  writeIn(f.root, LOG_PATH, log);
  // Admission baseline with the declared root clean at open.
  f.setDispatch({ baseline: { roots: ['site/output'], captured_at: 2000, entries: {} } });

  const first = f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(`${first.stdout}\n${first.stderr}`, 'first completion blocked on the residue log').toContain('LOG_RESIDUE');
  const headBefore = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: f.root, encoding: 'utf8' }).stdout.trim();

  const summary = acceptProblems(f, (problem) => problem.kind === 'leftover');
  const result = runPrintedCommand(f, summary.recheck_command as string);
  expect(result.status, `printed recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);

  const headAfter = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: f.root, encoding: 'utf8' }).stdout.trim();
  expect(headAfter, 'the close created a step commit').not.toBe(headBefore);
  const subject = spawnSync('git', ['log', '-1', '--format=%s'], { cwd: f.root, encoding: 'utf8' }).stdout.trim();
  expect(subject).toContain('promote');
  const committedBytes = spawnSync('git', ['show', 'HEAD:site/output/pack.json'], { cwd: f.root, encoding: 'utf8' }).stdout;
  expect(committedBytes, 'the committed file carries the worker output bytes').toBe('{"pack":true}\n');
  expect(f.phase(), 'phase still advanced by the excused residue close').toBe('finish');
});

test('recheck keeps blocking while any residue obligation is unaccepted', () => {
  const f = buildFixture();
  writeGate(f);
  writeIn(f.root, LOG_PATH, residueLog(['obligation-a', 'obligation-b']));

  f.runPosttoolSync(SUCCESS_OUTPUT);
  acceptProblems(f, (problem) => problem.kind === 'leftover' && problem.obligation === 'obligation-a');

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(1);
  expect(f.phase(), 'phase unchanged while an obligation stays open').toBe('promote');
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'no promotion ran').toBe(false);
});

test('recheck keeps blocking on a stale acceptance', () => {
  const f = buildFixture();
  writeGate(f);
  writeIn(f.root, LOG_PATH, residueLog(['obligation-a']));

  f.runPosttoolSync(SUCCESS_OUTPUT);
  acceptProblems(f, (problem) => problem.kind === 'leftover');
  // The phase re-entered after the acceptance: the stamp no longer binds this
  // entry, but the dispatch still opened strictly after the new entry time.
  bumpEnteredAt(f, 1500);

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(1);
  expect(f.phase(), 'phase unchanged on a voided acceptance').toBe('promote');
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'no promotion ran').toBe(false);
});

test('recheck keeps blocking a failed result', () => {
  const f = buildFixture();
  writeGate(f);
  writeIn(f.root, LOG_PATH, failedLog());

  const first = f.runPosttoolSync(SUCCESS_OUTPUT);
  const firstOut = `${first.stdout}\n${first.stderr}`;
  expect(firstOut, 'first completion blocked on the failed log').toContain('LOG_RESULT_FAILED');
  acceptProblems(f, () => false);

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(1);
  const out = `${result.stdout}\n${result.stderr}`;
  expect(out).toContain('LOG_RESULT_FAILED');
  expect(f.phase(), 'phase unchanged on a failed result').toBe('promote');
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'no promotion ran').toBe(false);
});

test('recheck keeps blocking when a required artifact is missing', () => {
  const f = buildFixture();
  writeGate(f);
  writeIn(f.root, LOG_PATH, residueLog(['obligation-a']));
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'));

  f.runPosttoolSync(SUCCESS_OUTPUT);
  acceptProblems(f, (problem) => problem.kind === 'leftover');

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(1);
  const out = `${result.stdout}\n${result.stderr}`;
  expect(out, 'the missing artifact blocks the excused close').toContain('tokens.yaml');
  expect(f.phase(), 'phase unchanged on a missing required artifact').toBe('promote');
});

test('a gate failing during the recheck still blocks the close', () => {
  const f = buildFixture();
  writeGate(f, GATE_FAIL_SCRIPT);
  writeIn(f.root, LOG_PATH, residueLog(['obligation-a']));

  f.runPosttoolSync(SUCCESS_OUTPUT);
  acceptProblems(f, (problem) => problem.kind === 'leftover');

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(1);
  const out = `${result.stdout}\n${result.stderr}`;
  expect(out, 'the failing gate blocks despite the accepted residue').toContain('verification gate failed');
  expect(f.phase(), 'phase unchanged on a failing gate').toBe('promote');
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'no promotion ran').toBe(false);
});

test('A-F1 recheck blocks an unaccepted unit finding beside accepted coverage residue', () => {
  const f: Fixture = buildFixture();
  writeGate(f);
  const handoff: ParsedHandoff = JSON.parse(fs.readFileSync(path.join(f.root, HANDOFF), 'utf8'));
  writeIn(f.root, HANDOFF, JSON.stringify({ ...handoff, work: { items: [{ unit_id: 'unit-a' }] } }));
  const log: string = residueLog(['coverage-a']).replace('units: []', [
    'units:',
    '  - unit_id: unit-a',
    '    result: done',
    '    findings: [missing accessible label]'
  ].join('\n'));
  writeIn(f.root, LOG_PATH, log);

  f.runPosttoolSync(SUCCESS_OUTPUT);
  acceptProblems(f, (problem) => problem.kind === 'leftover' && problem.obligation === 'coverage-a');
  const result: ReturnType<typeof spawnSync> = f.runRecheck('promote');
  expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
  expect(f.phase()).toBe('promote');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT))).toBe(false);
});

test('B-F1 acceptance and its command stay bound to the original dispatch attempt', () => {
  const f: Fixture = buildFixture();
  writeGate(f);
  writeIn(f.root, LOG_PATH, residueLog(['coverage-a']));
  f.runPosttoolSync(SUCCESS_OUTPUT);
  const report: ReportProblem[] = blockingProblems(f);
  writeIn(f.root, 'old-report.json', JSON.stringify(report));
  const first: Record<string, unknown> = acceptProblems(f, (problem) => problem.kind === 'leftover');

  seedDispatchRecord(f.root, { opened_at: 3000 });
  const repeated: ReturnType<typeof runAccept> = runAccept(f, ['--report', 'old-report.json', '--answers', 'answers.txt']);
  expect(repeated.status, repeated.stderr).toBe(0);
  const repeatedSummary: { recheck_command: string } = JSON.parse(repeated.stdout);
  expect(first.recheck_command).toBe(repeatedSummary.recheck_command);
  const oldReplay: ReturnType<typeof spawnSync> = runPrintedCommand(f, repeatedSummary.recheck_command);
  expect(oldReplay.status).toBe(1);
  expect(f.phase()).toBe('promote');

  const second: ReturnType<typeof spawnSync> = f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(`${second.stdout}\n${second.stderr}`).toContain('LOG_RESIDUE');
  const blocked: ReturnType<typeof spawnSync> = f.runRecheck('promote');
  expect(blocked.status, `${blocked.stdout}\n${blocked.stderr}`).toBe(1);
  expect(f.phase()).toBe('promote');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT))).toBe(false);

  const stale: ReturnType<typeof runAccept> = runAccept(f, ['--report', 'old-report.json', '--answers', 'answers.txt']);
  expect(stale.status, stale.stderr).toBe(0);
  const staleSummary: { recorded: string[]; open: string[] } = JSON.parse(stale.stdout);
  expect(staleSummary.recorded).toEqual([]);
  expect(staleSummary.open).toHaveLength(1);

  const fresh: Record<string, unknown> = acceptProblems(f, (problem) => problem.kind === 'leftover');
  expect(fresh.recheck_command).toBe(
    `bun .claude/hooks/scripts/recheck-completion.ts --step promote --session recheck-session --window ${HANDOFF} --opened_at 3000`);
  const completed: ReturnType<typeof spawnSync> = runPrintedCommand(f, fresh.recheck_command as string);
  expect(completed.status, `${completed.stdout}\n${completed.stderr}`).toBe(0);
  expect(f.phase()).toBe('finish');
});

// ── deliverable-acceptance-close (#763): accepted deliverable-verification
// problems close through the printed recheck ──
//
// A completion blocked on deliverable verification records one checker
// problem per failing obligation; when every problem recorded for the
// dispatch is accepted-current under residueDisposition, the recheck runs
// the shared completion path: promotion, step commit, progression. The
// acceptance stays bound to the scanned bytes through bindings.artifacts
// and to the handoff through bindings.attempt — a changed, deleted or newly
// created file at an accepted path, an unaccepted sibling problem, an unrun
// check or a re-entered phase all keep blocking.

function commitEligibleStep(f: Fixture): void {
  const handoff: ParsedHandoff = JSON.parse(fs.readFileSync(path.join(f.root, HANDOFF), 'utf8'));
  writeIn(f.root, HANDOFF, JSON.stringify({
    ...handoff,
    work: { items: [{ unit_id: 'unit-a', output_path: 'site/output/' }] }
  }));
  writeIn(f.root, LOG_PATH, inventoryLog([], ['unit-a']));
  writeIn(f.root, 'site/output/pack.json', '{"pack":true}\n');
  f.setDispatch({ baseline: { roots: ['site/output'], captured_at: 2000, entries: {} } });
}

function unrunRouteSkill(f: Fixture): void {
  writeIn(f.root, `.claude/skills/${SKILL}/SKILL.md`, [
    '---',
    `name: ${SKILL}`,
    'version: "1.0.0"',
    'description: Fixture shared-output skill for promotion recheck',
    'model: claude-opus-5-5',
    'effort: medium',
    'context: fork',
    'argument-kind: handoff',
    'output-type: log',
    'output_scope: shared',
    'routes:',
    '  x:',
    '    - broken',
    '---',
    '',
    `# ${SKILL}`,
    ''
  ].join('\n'));
  writeIn(f.root, `.claude/skills/${SKILL}/subroutines/broken.md`, [
    '---',
    'name: broken',
    'outputs_written:',
    "  - path: 'deliverables/[unresolved-input]/x.md'",
    '---',
    ''
  ].join('\n'));
}

// Criterion 1: an accepted deliverable-verification failure closes through
// the printed recheck command with promotion and the step commit.
test('the printed recheck closes a step whose deliverable-verification problems are all accepted', () => {
  const f = buildFixture();
  commitEligibleStep(f);
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'));

  const first = f.runPosttoolSync(SUCCESS_OUTPUT);
  const firstOut = `${first.stdout}\n${first.stderr}`;
  expect(firstOut, 'first completion blocked on deliverable verification').toContain('VERIFICATION_FAILED');
  expect(f.dispatchRecord()?.completion_outcome, 'blocked record targets the recheck').toBe('blocked');
  expect(f.phase()).toBe('promote');

  const problems = stateProblems(f).filter(isDeliverableChecker);
  expect(problems, 'one deliverable-verification problem recorded').toHaveLength(1);
  const bindings = problems[0].bindings as { attempt?: { path?: unknown; id?: unknown }; artifacts?: Record<string, string> } | undefined;
  expect(bindings?.attempt?.path, 'attempt binding names the handoff path').toBe(HANDOFF);
  expect(bindings?.attempt?.id, 'attempt binding names the handoff id').toBe('promotion-recheck');
  expect(bindings?.artifacts, 'a missing file binds no artifact').toEqual({});

  const summary = acceptProblems(f, (problem) => isDeliverableChecker(problem));
  expect(summary.recheck_command).toBe(
    `bun .claude/hooks/scripts/recheck-completion.ts --step promote --session recheck-session --window ${HANDOFF} --opened_at 2000`);
  expect(Object.keys(readState(f.root).residue_acceptances ?? {}),
    'exactly one acceptance recorded before the close').toHaveLength(1);

  const headBefore = headSha(f);
  const result = runPrintedCommand(f, summary.recheck_command as string);
  expect(result.status, `printed recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(`${result.stdout}\n${result.stderr}`).toContain("step 'promote' completed");

  expect(f.phase(), 'phase advanced by the excused close').toBe('finish');
  const commits = spawnSync('git', ['rev-list', '--count', `${headBefore}..HEAD`], { cwd: f.root, encoding: 'utf8' }).stdout.trim();
  expect(commits, 'exactly one step commit').toBe('1');
  expect(spawnSync('git', ['show', 'HEAD:site/output/pack.json'], { cwd: f.root, encoding: 'utf8' }).stdout,
    'committed file carries the worker output bytes').toBe('{"pack":true}\n');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml')), 'shared deliverable promoted').toBe(true);
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'forwarding marker written').toBe(true);
});

test('a final-step excused completion stores the record passed with its verified units', () => {
  const f = buildFixture({ finalStep: true });
  commitEligibleStep(f);
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'));

  f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(f.phase()).toBe('promote');
  const summary = acceptProblems(f, (problem) => isDeliverableChecker(problem));

  const result = runPrintedCommand(f, summary.recheck_command as string);
  expect(result.status, `printed recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase(), 'final step advanced to completed').toBe('completed');
  const record = f.dispatchRecord();
  expect(record?.completion_outcome, 'record survives the final advance stored passed').toBe('passed');
  expect(record?.verified_units, 'verified units stamped on the record').toEqual(['unit-a']);
});

test('a checkpoint excused completion arms the gate and stores the record passed', () => {
  const f = buildFixture({ checkpointPromote: true });
  commitEligibleStep(f);
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'));

  f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(f.phase()).toBe('promote');
  const summary = acceptProblems(f, (problem) => isDeliverableChecker(problem));

  const result = runPrintedCommand(f, summary.recheck_command as string);
  expect(result.status, `printed recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  const state = readState(f.root);
  expect(state.checkpoint_gate?.status, 'checkpoint gate armed by the excused completion').toBe('awaiting_user');
  expect(f.phase(), 'checkpoint phase waits for approval').toBe('promote');
  expect(f.dispatchRecord()?.completion_outcome).toBe('passed');
  expect(f.dispatchRecord()?.verified_units).toEqual(['unit-a']);
});

// Criterion 2: every state the excuse must not cover still blocks.

test('recheck blocks while any deliverable-verification problem stays unaccepted', () => {
  const f = buildFixture();
  writeIn(f.root, LOG_PATH, inventoryLog(['missing-other.md']));
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'));

  f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(stateProblems(f).filter(isDeliverableChecker), 'two checker problems').toHaveLength(2);
  acceptProblems(f, (problem) => problem.obligation === `${LOCAL_ROOT}/tokens.yaml`);

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(1);
  expect(f.phase(), 'phase unchanged while a problem stays open').toBe('promote');
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'no promotion ran').toBe(false);
});

test('recheck blocks on a failing path first recorded after the acceptance', () => {
  const f = buildFixture();
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'));

  f.runPosttoolSync(SUCCESS_OUTPUT);
  acceptProblems(f, (problem) => isDeliverableChecker(problem));
  // A new declared output that does not exist: a problem the operator never
  // answered joins the dispatch's record on the next verification.
  const handoff = JSON.parse(fs.readFileSync(path.join(f.root, HANDOFF), 'utf8'));
  handoff.outputs.extra_file = `${LOCAL_ROOT}/extra.yaml`;
  writeIn(f.root, HANDOFF, JSON.stringify(handoff, null, 2) + '\n');

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(1);
  expect(f.phase(), 'phase unchanged on the new failing path').toBe('promote');
});

test('recheck blocks an unrun deliverable check', () => {
  const f = buildFixture();
  unrunRouteSkill(f);
  const handoff = JSON.parse(fs.readFileSync(path.join(f.root, HANDOFF), 'utf8'));
  handoff.route = 'x';
  writeIn(f.root, HANDOFF, JSON.stringify(handoff, null, 2) + '\n');
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'));

  f.runPosttoolSync(SUCCESS_OUTPUT);
  const unknownProblems = stateProblems(f).filter((problem) => problem.kind === 'unknown');
  expect(unknownProblems, 'the unrun check was recorded').toHaveLength(1);
  acceptProblems(f, (problem) => isDeliverableChecker(problem));

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(1);
  expect(f.phase(), 'phase unchanged on the unrun check').toBe('promote');
});

test('recheck blocks a deliverable acceptance stamped for an earlier phase entry', () => {
  const f = buildFixture();
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'));

  f.runPosttoolSync(SUCCESS_OUTPUT);
  acceptProblems(f, (problem) => isDeliverableChecker(problem));
  // The phase re-entered after the acceptance; the dispatch still opened
  // strictly after the new entry time, so only the acceptance is void.
  bumpEnteredAt(f, 1500);

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(1);
  expect(f.phase(), 'phase unchanged on a voided acceptance').toBe('promote');
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'no promotion ran').toBe(false);
});

test('recheck blocks an accepted existing file whose bytes changed and still fail', () => {
  const f = buildFixture();
  writeIn(f.root, LOG_PATH, inventoryLog([`${LOCAL_ROOT}/tokens.yaml`]));
  writeIn(f.root, `${LOCAL_ROOT}/tokens.yaml`, '# [TODO]\n');

  f.runPosttoolSync(SUCCESS_OUTPUT);
  acceptProblems(f, (problem) => isDeliverableChecker(problem));
  writeIn(f.root, `${LOCAL_ROOT}/tokens.yaml`, '# [PLACEHOLDER]\n');

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(1);
  expect(f.phase(), 'phase unchanged: the accepted bytes are gone').toBe('promote');
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'no promotion ran').toBe(false);
});

test('recheck blocks an accepted existing file that was deleted', () => {
  const f = buildFixture();
  writeIn(f.root, LOG_PATH, inventoryLog([`${LOCAL_ROOT}/tokens.yaml`]));
  writeIn(f.root, `${LOCAL_ROOT}/tokens.yaml`, '# [TODO]\n');

  f.runPosttoolSync(SUCCESS_OUTPUT);
  acceptProblems(f, (problem) => isDeliverableChecker(problem));
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'));

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(1);
  expect(f.phase(), 'phase unchanged: the bound file is gone').toBe('promote');
  expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt')), 'no promotion ran').toBe(false);
});

test('recheck blocks an accepted missing file that now exists and still fails', () => {
  const f = buildFixture();
  writeIn(f.root, LOG_PATH, inventoryLog([`${LOCAL_ROOT}/tokens.yaml`]));
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'));

  f.runPosttoolSync(SUCCESS_OUTPUT);
  acceptProblems(f, (problem) => isDeliverableChecker(problem));
  writeIn(f.root, `${LOCAL_ROOT}/tokens.yaml`, '# [TODO]\n');

  const result = f.runRecheck('promote');
  expect(result.status, `recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(1);
  expect(f.phase(), 'phase unchanged: new bytes at the accepted path were never answered').toBe('promote');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT)), 'no promotion ran').toBe(false);
});

test('recheck blocks an accepted missing file that now exists but cannot be read', () => {
  const f: Fixture = buildFixture();
  const artifact: string = `${LOCAL_ROOT}/tokens.yaml`;
  const artifactPath: string = path.join(f.root, artifact);
  writeIn(f.root, LOG_PATH, inventoryLog([artifact]));
  fs.unlinkSync(artifactPath);

  f.runPosttoolSync(SUCCESS_OUTPUT);
  const summary = acceptProblems(f, (problem) => problem.obligation === artifact);
  writeIn(f.root, artifact, '# [TODO]\n');
  fs.chmodSync(artifactPath, 0o000);
  expect(() => fs.readFileSync(artifactPath)).toThrow(/EACCES/);

  const result = runPrintedCommand(f, summary.recheck_command as string);
  const output: string = `${result.stdout}\n${result.stderr}`;
  expect(result.status, output).toBe(1);
  expect(output).toContain('VERIFICATION_FAILED');
  expect(output).toContain(artifact);
  expect(f.phase()).toBe('promote');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT))).toBe(false);
});

// Criterion 3: the same handoff over unchanged bytes keeps its answer; a
// placeholder found under an output root binds the resolved path.

test('a placeholder failure under an output root binds the resolved path so its acceptance closes', () => {
  const f = buildFixture();
  const handoff = JSON.parse(fs.readFileSync(path.join(f.root, HANDOFF), 'utf8'));
  handoff.inputs = { output_dir: 'deliverables/batch' };
  writeIn(f.root, HANDOFF, JSON.stringify(handoff, null, 2) + '\n');
  writeIn(f.root, LOG_PATH, inventoryLog(['rel-todo.md']));
  writeIn(f.root, 'deliverables/batch/rel-todo.md', '# [TODO]\n');

  f.runPosttoolSync(SUCCESS_OUTPUT);
  const problems = stateProblems(f).filter(isDeliverableChecker);
  expect(problems, 'one checker problem for the placeholder').toHaveLength(1);
  const artifacts = (problems[0].bindings as { artifacts?: Record<string, string> } | undefined)?.artifacts ?? {};
  const keys = Object.keys(artifacts);
  expect(keys, 'the binding names the resolved repo-relative path').toEqual(['deliverables/batch/rel-todo.md']);
  const sha = spawnSync('sha256sum', [path.join(f.root, 'deliverables/batch/rel-todo.md')], { encoding: 'utf8' }).stdout.split(' ')[0];
  expect(artifacts[keys[0]], 'bound sha is the scanned file bytes').toBe(sha);

  const summary = acceptProblems(f, (problem) => isDeliverableChecker(problem));
  const result = runPrintedCommand(f, summary.recheck_command as string);
  expect(result.status, `printed recheck exited ${result.status}: ${result.stderr}\n${result.stdout}`).toBe(0);
  expect(f.phase(), 'phase advanced on the bound acceptance').toBe('finish');
});

// Criterion 5: the excuse never overrides shared promotion's own result.

test('an excused completion still blocks when shared promotion fails for the tree', () => {
  const f = buildFixture();
  writeIn(f.root, `${SHARED_ROOT}/promotion.yaml`, promotionYamlText('.spec/workspaces/other/deliverables/design/tokens/'));
  writeIn(f.root, `${SHARED_ROOT}/tokens.yaml`, 'meta:\n  foreign: true\n');
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'));

  f.runPosttoolSync(SUCCESS_OUTPUT);
  acceptProblems(f, (problem) => isDeliverableChecker(problem));

  const result = f.runRecheck('promote');
  const output = `${result.stdout}\n${result.stderr}`;
  expect(result.status, `recheck exited ${result.status}: ${output}`).toBe(1);
  expect(output, 'the block names the promotion failure').toContain('shared-promotion-failed');
  expect(f.phase(), 'phase unchanged on promotion failure').toBe('promote');
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'tokens.yaml'), 'utf8'), 'foreign payload untouched').toContain('foreign');
});

// F1 reproduction (check.review B): after an excused checkpoint completion
// promoted the local root, Approve re-verifies without promotion roots and
// treated every healthy promoted sibling as missing. The gate must refuse
// only the failing file whose binding moved, and clear after one fresh
// acceptance.

test('a checkpoint Approve after promotion refuses only the failing file, cleared by one fresh acceptance', () => {
  const f = buildFixture({ checkpointPromote: true });
  commitEligibleStep(f);
  writeIn(f.root, LOG_PATH, inventoryLog([`${LOCAL_ROOT}/draft.md`, `${LOCAL_ROOT}/valid.md`], ['unit-a']));
  fs.rmSync(path.join(f.root, LOCAL_ROOT, 'tokens.yaml'));
  writeIn(f.root, `${LOCAL_ROOT}/draft.md`, '# Draft [TODO]\n');
  writeIn(f.root, `${LOCAL_ROOT}/valid.md`, '# Valid\n');

  const first = f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(`${first.stdout}\n${first.stderr}`, 'blocked on deliverable verification').toContain('VERIFICATION_FAILED');
  acceptProblems(f, (problem) => isDeliverableChecker(problem));

  const recheck = f.runRecheck('promote');
  expect(recheck.status, `excused recheck exited ${recheck.status}: ${recheck.stderr}\n${recheck.stdout}`).toBe(0);
  const gate = readState(f.root).checkpoint_gate as { status?: string } | undefined;
  expect(gate?.status, 'checkpoint armed by the excused completion').toBe('awaiting_user');
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'draft.md')), 'promotion moved the failing file').toBe(true);
  expect(fs.existsSync(path.join(f.root, SHARED_ROOT, 'valid.md')), 'promotion moved the valid sibling').toBe(true);

  const stamp1 = runPrompt(f, 'A');
  expect(stamp1.status, `stamp prompt exited ${stamp1.status}`).toBe(0);
  const refused = runApprove(f, 'promote');
  const refusedOut = `${refused.stdout}\n${refused.stderr}`;
  expect(refused.status, `approve exited ${refused.status}`).toBe(1);
  expect(refusedOut, 'the refusal names the failing file').toContain('draft.md');
  expect(refusedOut, 'the refusal never names the valid sibling').not.toContain('valid.md');
  expect(refusedOut, 'the refusal names the phase').toContain('promote');
  expect((readState(f.root).checkpoint_gate as { status?: string } | undefined)?.status, 'gate stays armed').toBe('awaiting_user');

  acceptProblems(f, (problem) => isDeliverableChecker(problem));
  const stamp2 = runPrompt(f, 'A');
  expect(stamp2.status, `second stamp exited ${stamp2.status}`).toBe(0);
  const approved = runApprove(f, 'promote');
  expect(approved.status, `second approve exited ${approved.status}: ${approved.stderr}`).toBe(0);
  expect(`${approved.stdout}\n${approved.stderr}`).toContain('Checkpoint approved');
  expect(readState(f.root).checkpoint_gate, 'gate cleared by the fresh acceptance').toBeUndefined();
});

test.each([
  ['output_dir', LOCAL_ROOT, ['valid.md']],
  ['output_path', `/${LOCAL_ROOT}/`, ['valid.md', 'draft.md']]
] as const)('a checkpoint Approve resolves promoted inventory relative to %s', (input, root, inventory) => {
  const f: Fixture = buildFixture({ checkpointPromote: true });
  const handoff: ParsedHandoff = JSON.parse(fs.readFileSync(path.join(f.root, HANDOFF), 'utf8'));
  writeIn(f.root, HANDOFF, JSON.stringify({ ...handoff, inputs: { [input]: root } }));
  writeIn(f.root, LOG_PATH, inventoryLog([...inventory]));
  const missing: string = `${LOCAL_ROOT}/tokens.yaml`;
  fs.unlinkSync(path.join(f.root, missing));
  writeIn(f.root, `${LOCAL_ROOT}/valid.md`, '# Valid\n');
  const hasDraft: boolean = inventory.length === 2;
  if (hasDraft) {
    writeIn(f.root, `${LOCAL_ROOT}/draft.md`, '# Draft [TODO]\n');
  }

  const first = f.runPosttoolSync(SUCCESS_OUTPUT);
  expect(`${first.stdout}\n${first.stderr}`).toContain('VERIFICATION_FAILED');
  expect(stateProblems(f).filter(isDeliverableChecker).map((problem) => problem.obligation).sort())
    .toEqual(hasDraft ? [missing, 'draft.md'] : [missing]);
  const summary = acceptProblems(f, isDeliverableChecker);
  const recheck = runPrintedCommand(f, summary.recheck_command as string);
  expect(recheck.status, `${recheck.stdout}\n${recheck.stderr}`).toBe(0);
  expect(readState(f.root).checkpoint_gate?.status).toBe('awaiting_user');
  for (const file of inventory) {
    expect(fs.existsSync(path.join(f.root, SHARED_ROOT, file))).toBe(true);
    expect(fs.existsSync(path.join(f.root, LOCAL_ROOT, file))).toBe(false);
  }

  const stamped = runPrompt(f, 'A');
  expect(stamped.status, `stamp prompt exited ${stamped.status}`).toBe(0);
  const approve = runApprove(f, 'promote');
  const output: string = `${approve.stdout}\n${approve.stderr}`;
  expect(approve.status, output).toBe(hasDraft ? 1 : 0);
  expect(output).not.toContain('valid.md');
  if (hasDraft) {
    expect(output).toContain('draft.md');
    expect(readState(f.root).checkpoint_gate?.status).toBe('awaiting_user');
    const problems: ReportProblem[] = blockingProblems(f);
    expect(problems.map((problem) => problem.obligation)).toEqual(['draft.md']);
    const binding = problems[0].bindings as { artifacts: Record<string, string> };
    expect(Object.keys(binding.artifacts)).toEqual([`${SHARED_ROOT}/draft.md`]);
    acceptProblems(f, (problem) => problem.obligation === 'draft.md');
    const stamp2 = runPrompt(f, 'A');
    expect(stamp2.status, `second stamp exited ${stamp2.status}`).toBe(0);
    const approved = runApprove(f, 'promote');
    expect(approved.status, `${approved.stdout}\n${approved.stderr}`).toBe(0);
  }
  expect(readState(f.root).checkpoint_gate, output).toBeUndefined();
});

// ── shared-root-edit: a direct targeted dispatch naming the shared root ──

const TARGETED_SKILL = 'design-create-design-system';
const TARGETED_HANDOFF = `.spec/workspaces/${WORKSPACE}/orchestrator/handoffs/targeted.json`;
const TARGETED_LOG = `.spec/workspaces/${WORKSPACE}/logs/design/design-create-design-system/2026-12-18-targeted.md`;

interface TargetedFixture {
  root: string;
  write(relativePath: string, content: string): void;
  runRecheck(step: string): ReturnType<typeof spawnSync>;
  runArchive(): ReturnType<typeof spawnSync>;
  dispatchRecord(): Record<string, unknown> | null;
  setDispatch(patch: Record<string, unknown>): void;
}

function seedTargetedDispatch(root: string, overrides: Record<string, unknown> = {}): void {
  const record = {
    session_id: 'recheck-session',
    skill: TARGETED_SKILL,
    handoff_path: TARGETED_HANDOFF,
    log_path: TARGETED_LOG,
    window_key: TARGETED_HANDOFF,
    opened_at: 2_000,
    ...overrides
  };
  const statePath = stateFile(root);
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const state = fs.existsSync(statePath) ? readState(root) : {};
  state.skill_dispatches = { ...(state.skill_dispatches ?? {}), [TARGETED_HANDOFF]: record };
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf8');
  seedLease(root, 'recheck-session');
}

function buildTargetedFixture(): TargetedFixture {
  const root = fs.mkdtempSync(path.join(require('os').tmpdir(), 'promotion-recheck-targeted-'));
  created.push(root);
  const env = fixtureEnv(root);

  spawnSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  spawnSync('git', ['config', 'user.email', 'test@example.com'], { cwd: root, stdio: 'ignore' });
  spawnSync('git', ['config', 'user.name', 'Test'], { cwd: root, stdio: 'ignore' });

  writeIn(root, '.gitignore', '# >>> tamdoma-framework >>>\n.spec/\n.temp/\n# <<< tamdoma-framework <<<\n');
  writeIn(root, '.claude/workflow/orchestrator.md', '# orchestrator\n');
  const skillDir = path.join(root, '.claude', 'skills', TARGETED_SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'skills', TARGETED_SKILL, 'SKILL.md'),
    path.join(skillDir, 'SKILL.md')
  );
  writeIn(
    root,
    `.claude/workspaces/${WORKSPACE}/manifest.yaml`,
    `name: ${WORKSPACE}\nscope: named\ndefault_artifact_root: ${WORKSPACE}/\ndefault_planning_root: .spec/workspaces/${WORKSPACE}/\n`
  );
  writeIn(root, '.spec/orchestrator/state.md', `---\nworkspace: ${WORKSPACE}\n---\n`);
  writeIn(
    root,
    TARGETED_HANDOFF,
    JSON.stringify(
      {
        $schema: 'handoff-v1',
        id: 'shared-root-targeted',
        skill: TARGETED_SKILL,
        mode: 'direct',
        route: 'targeted',
        inputs: { output_path: `${SHARED_ROOT}/`, design_system_path: `${SHARED_ROOT}/` },
        outputs: { deliverable_dir: `${SHARED_ROOT}/`, log_path: TARGETED_LOG },
        user_confirmation: { proceed: true }
      },
      null,
      2
    ) + '\n'
  );
  writeIn(root, TARGETED_LOG, [
    '---',
    `skill: ${TARGETED_SKILL}`,
    'result: DONE',
    'coverage: complete',
    'units: []',
    'inventory: [design-system.md]',
    'local_plans: []',
    'status: success',
    '---',
    ''
  ].join('\n'));
  seedTargetedDispatch(root);

  spawnSync('git', ['add', '.gitignore', '.claude'], { cwd: root, stdio: 'ignore' });
  spawnSync('git', ['commit', '-qm', 'fixture'], { cwd: root, stdio: 'ignore' });

  return {
    root,
    write: (relativePath, content) => writeIn(root, relativePath, content),
    runRecheck(step) {
      return spawnSync('bun', [path.join(SOURCE_ROOT, RECHECK_SCRIPT), '--step', step], {
        cwd: root,
        encoding: 'utf8',
        timeout: 15000,
        env
      });
    },
    runArchive() {
      return spawnSync('bun', [path.join(SOURCE_ROOT, ARCHIVE_SCRIPT), '--handoff', TARGETED_HANDOFF], {
        cwd: root,
        encoding: 'utf8',
        timeout: 15000,
        env
      });
    },
    dispatchRecord() {
      const state = fs.existsSync(stateFile(root)) ? readState(root) : {};
      return state.skill_dispatches?.[TARGETED_HANDOFF] ?? null;
    },
    setDispatch(patch) {
      const statePath = stateFile(root);
      const state = fs.existsSync(statePath) ? readState(root) : {};
      const record = state.skill_dispatches?.[TARGETED_HANDOFF];
      if (record === undefined) {
        seedTargetedDispatch(root, patch);
        return;
      }
      state.skill_dispatches[TARGETED_HANDOFF] = { ...record, ...patch };
      fs.writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf8');
    }
  };
}

test('shared declaration targeted recheck finishes a dispatch blocked by the path refusal', () => {
  const f = buildTargetedFixture();
  const record = promotionYamlText(
    `${LOCAL_ROOT}/`,
    '\n  - workspace: shop\n    consumed_at: 2026-01-02T00:00:00.000Z'
  );
  f.write(`${SHARED_ROOT}/design-system.md`, '# Edited in place.\n');
  f.write(`${SHARED_ROOT}/promotion.yaml`, record);
  f.setDispatch({ claimed_at: 1_500, completion_outcome: 'blocked' });

  const result = f.runRecheck(TARGETED_SKILL);
  const output = `${result.stdout}\n${result.stderr}`;
  expect(result.status, `recheck exited ${result.status}: ${output}`).toBe(0);
  expect(output, 'recheck reports the step completed').toContain(`step '${TARGETED_SKILL}' completed`);
  const dispatch = f.dispatchRecord();
  expect(dispatch === null || dispatch.completion_outcome === 'passed', 'step recorded passed').toBe(true);
  expect(fs.readFileSync(path.join(f.root, LOCAL_ROOT, 'promoted-to.txt'), 'utf8'), 'marker repaired')
    .toContain(`promoted-to: ${SHARED_ROOT}/`);
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'design-system.md'), 'utf8'), 'shared file unchanged').toBe('# Edited in place.\n');
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'promotion.yaml'), 'utf8'), 'record with consumers unchanged').toBe(record);
});

test('shared declaration archive refuses over an existing unrecorded shared root and leaves its bytes', () => {
  const f = buildTargetedFixture();
  f.write(`${SHARED_ROOT}/design-system.md`, '# Edited in place.\n');
  f.write(`${SHARED_ROOT}/site-b/pack.json`, '{"site":"b"}\n');

  const archive = f.runArchive();
  const output = `${archive.stdout}\n${archive.stderr}`;
  expect(archive.status, `archive refuses a shared declaration: ${output}`).toBe(1);
  expect(output, 'refusal names the shared root').toContain(SHARED_ROOT);
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'design-system.md'), 'utf8'), 'shared file unchanged').toBe('# Edited in place.\n');
  expect(fs.readFileSync(path.join(f.root, SHARED_ROOT, 'site-b', 'pack.json'), 'utf8'), 'nested pack unchanged').toBe('{"site":"b"}\n');
  expect(archiveEntries(f.root), 'nothing archived').toEqual([]);
});
