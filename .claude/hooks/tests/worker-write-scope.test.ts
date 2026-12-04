/**
 * WORKER WRITE SCOPE TESTS (research-worker-commands)
 *
 * Done-criteria 1 (Write half), 3 (output_path and log_path writes pass,
 * independent of output windows) and 4 (selection and unchanged callers) for
 * the declared write-key rule of a bound fork worker. Runs the real
 * .claude/hooks/index.ts process against a temp project root with a seeded
 * dispatch, handoff and expired output window. No model call.
 */

import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, expect } from 'bun:test';

const SOURCE_ROOT: string = process.cwd();
const HOOK: string = path.join(SOURCE_ROOT, '.claude/hooks/index.ts');
const REAL_SKILL: string = path.join(SOURCE_ROOT, '.claude/skills/arch-discover-providers/SKILL.md');
const SESSION: string = 'worker-write-session';
const AGENT: string = 'worker-write-agent-1';
const DECLARING: string = 'arch-discover-providers';
const PLAIN: string = 'write-plain-fixture';

interface Fixture {
  root: string;
  outputDir: string;
  logFile: string;
  home: string;
  env(): NodeJS.ProcessEnv;
}

let fixture: Fixture | null = null;

function makeFixture(): Fixture {
  if (fixture) return fixture;
  const base: string = fs.mkdtempSync(path.join(os.tmpdir(), 'worker-write-scope-'));
  const root: string = path.join(base, 'project');
  const home: string = path.join(base, 'home');
  fs.mkdirSync(root, { recursive: true });
  fs.mkdirSync(home, { recursive: true });
  const skillDir: string = path.join(root, '.claude', 'skills', DECLARING);
  fs.mkdirSync(path.join(skillDir, 'scripts'), { recursive: true });
  fs.copyFileSync(REAL_SKILL, path.join(skillDir, 'SKILL.md'));
  // The log-route validator checks that every route entry exists as a subroutine
  // file, so the fixture copies the real subroutine tree.
  fs.cpSync(path.join(SOURCE_ROOT, '.claude/skills/arch-discover-providers/subroutines'), path.join(skillDir, 'subroutines'), { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'scripts', 'build-pools.ts'), '// real script bytes\n');
  const plainDir: string = path.join(root, '.claude', 'skills', PLAIN);
  fs.mkdirSync(plainDir, { recursive: true });
  fs.writeFileSync(
    path.join(plainDir, 'SKILL.md'),
    '---\nname: ' + PLAIN + '\ndescription: fixture\ncontext: fork\nallowed-tools: [Write]\n---\n\n# plain fixture\n'
  );
  const outputDir: string = path.join(root, 'seo', 'satellite-network', 'wc-net', '00-network');
  fs.mkdirSync(outputDir, { recursive: true });
  fs.mkdirSync(path.join(root, '.spec', 'orchestrator'), { recursive: true });
  fs.writeFileSync(path.join(root, '.spec', 'config.md'), '---\nmode: direct\n---\n\n# Config\n');
  // The dispatch log lane .spec/workspaces/architecture/logs/... routes under the
  // architecture workspace, so the fixture activates it, matching a real
  // architecture dispatch session.
  fs.writeFileSync(path.join(root, '.spec', 'orchestrator', 'state.md'), '---\nworkspace: architecture\nlast_updated: null\n---\n\n# Root State\n');
  const handoffDir: string = path.join(root, '.spec', 'orchestrator', 'handoffs');
  fs.mkdirSync(handoffDir, { recursive: true });
  const logFile: string = '.spec/workspaces/architecture/logs/architecture/' + DECLARING + '/2026-12-03-ww-log.md';
  fs.writeFileSync(
    path.join(handoffDir, 'ww-window.json'),
    JSON.stringify({
      $schema: 'handoff-v1',
      id: 'ww-handoff',
      mode: 'direct',
      skill: DECLARING,
      inputs: {
        network_config_path: path.join(root, '.spec/workspaces/seo/satellite-network/wc-net/satellite-network-config.json'),
        output_path: outputDir
      },
      outputs: { log_path: logFile },
      route: 'finalize',
      work: { items: [{ unit_id: 'u1' }] }
    })
  );
  fs.writeFileSync(
    path.join(handoffDir, 'plain-window.json'),
    JSON.stringify({ $schema: 'handoff-v1', id: 'plain-handoff', mode: 'direct', skill: PLAIN, inputs: {}, outputs: {} })
  );
  fixture = {
    root,
    outputDir,
    logFile,
    home,
    env(): NodeJS.ProcessEnv {
      return {
        ...process.env,
        CLAUDE_PROJECT_DIR: root,
        TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec'),
        TAMDOMA_TEST_MODE: 'true',
        HOME: home
      };
    }
  };
  return fixture;
}

function writeState(opts: {
  dispatches: Array<{ skill: string; window: string; agentId?: string; logPath?: string }>;
  expiredWindow?: boolean;
}): void {
  const f: Fixture = makeFixture();
  const entries: Record<string, unknown> = {};
  for (const seed of opts.dispatches) {
    entries[seed.window] = {
      session_id: SESSION,
      skill: seed.skill,
      handoff_path: '.spec/orchestrator/handoffs/' + seed.window + '.json',
      log_path: seed.logPath ?? '.spec/workspaces/architecture/logs/architecture/' + seed.skill + '/2026-12-03-ww-log.md',
      window_key: seed.window,
      opened_at: 1000,
      ...(seed.agentId === undefined ? {} : { agent_id: seed.agentId })
    };
  }
  const state: Record<string, unknown> = { skill_dispatches: entries };
  if (opts.expiredWindow === true) {
    state.active_declared_output_windows = {
      'ww-window': {
        handoff_path: '.spec/orchestrator/handoffs/ww-window.json',
        exact_paths: [],
        directory_roots: [],
        opened_at: 1000,
        expires_at: 1001
      }
    };
  }
  // The hook resolves .hook-state.json through specPath, which moves into the
  // workspace runtime dir when a workspace is active; seed both locations so
  // the lookup hits the same records either way.
  for (const stateDir of [
    path.join(f.root, '.spec', 'orchestrator'),
    path.join(f.root, '.spec', 'workspaces', 'architecture', 'orchestrator')
  ]) {
    fs.mkdirSync(stateDir, { recursive: true });
    fs.writeFileSync(path.join(stateDir, '.hook-state.json'), JSON.stringify(state));
  }
}

function boundDeclaring(expiredWindow: boolean = false): void {
  writeState({ dispatches: [{ skill: DECLARING, window: 'ww-window', agentId: AGENT }], expiredWindow });
}

function logFactsContent(): string {
  // Valid log-facts content for the fixture handoff: route 'finalize' with one
  // unit u1. validate-log-route parses the write content, so log writes carry it.
  return '---\nskill: ' + DECLARING + '\nresult: DONE\ncoverage: complete\nunits:\n  - { unit_id: u1, result: done }\ninventory: []\nlocal_plans: []\n---\n\n# Log\n';
}

function call(
  operation: 'Write' | 'Edit',
  filePath: string,
  opts: { agent?: string | null; session?: string | null; content?: string } = {}
): SpawnSyncReturns<string> {
  const f: Fixture = makeFixture();
  const toolInput: Record<string, unknown> = { file_path: filePath, content: opts.content ?? '# probe\n' };
  if (operation === 'Edit') {
    toolInput.old_string = 'old';
    toolInput.new_string = 'new';
  }
  const payload: Record<string, unknown> = {
    hook_event_name: 'PreToolUse',
    tool_name: operation,
    tool_use_id: 'toolu_write',
    session_id: opts.session === null ? undefined : (opts.session ?? SESSION),
    agent_id: opts.agent === null ? undefined : (opts.agent ?? AGENT),
    tool_input: toolInput,
    cwd: f.root
  };
  for (const key of ['session_id', 'agent_id'] as const) {
    if (payload[key] === undefined) delete payload[key];
  }
  return spawnSync('bun', [HOOK], {
    cwd: f.root,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 30000,
    env: f.env()
  });
}

function expectRefused(result: SpawnSyncReturns<string>, label: string, target: string): void {
  expect(result.status, `${label}: refused write exits 2; stderr=${result.stderr}`).toBe(2);
  expect(result.stderr.includes(target), `${label}: refusal names the path ${target}; stderr=${result.stderr}`).toBe(true);
}

function expectAllowed(result: SpawnSyncReturns<string>, label: string): void {
  expect(result.status, `${label}: allowed write exits 0; stderr=${result.stderr}`).toBe(0);
}

// ---------- Criterion 1: write refusals for a bound declaring worker ----------

test('criterion 1: overwriting a declared skill script is refused naming the path', () => {
  boundDeclaring();
  const f: Fixture = makeFixture();
  const target: string = path.join(f.root, '.claude/skills/arch-discover-providers/scripts/build-pools.ts');
  expectRefused(call('Write', target), 'skill script overwrite', target);
});

test('criterion 1: writing bunfig.toml at the repo root or home is refused', () => {
  boundDeclaring();
  const f: Fixture = makeFixture();
  expectRefused(call('Write', path.join(f.root, 'bunfig.toml')), 'root bunfig', path.join(f.root, 'bunfig.toml'));
  expectRefused(call('Write', path.join(f.home, 'bunfig.toml')), 'home bunfig', path.join(f.home, 'bunfig.toml'));
});

test('criterion 1: an output_path traversal write escapes the key value and is refused', () => {
  boundDeclaring();
  const f: Fixture = makeFixture();
  const target: string = path.join(f.outputDir, '..', '..', '..', '..', 'bunfig.toml');
  expectRefused(call('Write', target), 'traversal bunfig', 'bunfig.toml');
});

test('criterion 1: an Edit to a refused path is refused the same way', () => {
  boundDeclaring();
  const f: Fixture = makeFixture();
  const target: string = path.join(f.root, 'bunfig.toml');
  // Valid TOML: an invalid bunfig would break every later bun spawn in this root.
  fs.writeFileSync(target, '# bunfig\n');
  expectRefused(call('Edit', target), 'edit bunfig', target);
});

// ---------- Criterion 3: allowed writes for a bound declaring worker ----------

test('criterion 3: a Write inside the output_path handoff value passes', () => {
  boundDeclaring();
  const f: Fixture = makeFixture();
  expectAllowed(call('Write', path.join(f.outputDir, 'pool-observations.json')), 'output_path write');
});

test('criterion 3: a Write to the dispatch log_path passes', () => {
  boundDeclaring();
  const f: Fixture = makeFixture();
  const absLog: string = path.join(f.root, f.logFile.replace(/^\//, ''));
  fs.mkdirSync(path.dirname(absLog), { recursive: true });
  expectAllowed(call('Write', '/' + f.logFile.replace(/^\/+/, ''), { content: logFactsContent() }), 'log_path write rooted form');
});

test('criterion 3: output and log writes pass after the output window would have expired', () => {
  boundDeclaring(true);
  const f: Fixture = makeFixture();
  expectAllowed(call('Write', path.join(f.outputDir, 'pool-observations.json')), 'output write past window expiry');
  expectAllowed(call('Write', '/' + f.logFile.replace(/^\/+/, ''), { content: logFactsContent() }), 'log write past window expiry');
});

// ---------- Criterion 4: selection and unchanged callers ----------

test('criterion 4: an unbound caller under two candidates, one declaring, is held to the declaring write rule', () => {
  writeState({
    dispatches: [
      { skill: DECLARING, window: 'ww-window' },
      { skill: PLAIN, window: 'plain-window' }
    ]
  });
  const f: Fixture = makeFixture();
  expectRefused(call('Write', path.join(f.root, 'bunfig.toml'), { agent: 'unbound-agent' }), 'unbound two-candidate root write', path.join(f.root, 'bunfig.toml'));
  expectAllowed(call('Write', path.join(f.outputDir, 'pool-observations.json'), { agent: 'unbound-agent' }), 'unbound two-candidate output write');
});

test('criterion 4: a worker of a skill that declares nothing writes as before', () => {
  writeState({ dispatches: [{ skill: PLAIN, window: 'plain-window', agentId: AGENT }] });
  const f: Fixture = makeFixture();
  expectAllowed(call('Write', path.join(f.root, 'seo', 'notes.md')), 'non-declaring worker write');
});

test('criterion 4: the main session writes as before with a declaring dispatch open', () => {
  writeState({ dispatches: [{ skill: DECLARING, window: 'ww-window' }] });
  const f: Fixture = makeFixture();
  expectAllowed(call('Write', path.join(f.root, 'seo', 'notes.md'), { agent: null }), 'main session write');
});
