/**
 * WORKER COMMAND SCOPE TESTS (research-worker-commands)
 *
 * Done-criteria 1 (Bash/Monitor half), 3 (documented commands pass) and 4
 * (selection and unchanged callers) for the declared-command rule of a bound
 * fork worker. Runs the real pretool-bash-lease.ts process against a temp
 * project root with a seeded running fork-skill dispatch whose skill is the
 * real arch-discover-providers SKILL.md copy. No model call.
 */

import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, expect } from 'bun:test';

const SOURCE_ROOT: string = process.cwd();
const HOOK: string = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-bash-lease.ts');
const REAL_SKILL: string = path.join(SOURCE_ROOT, '.claude/skills/arch-discover-providers/SKILL.md');
const SESSION: string = 'worker-cmd-session';
const AGENT: string = 'worker-cmd-agent-1';
const DECLARING: string = 'arch-discover-providers';
const PLAIN: string = 'write-plain-fixture';

type DispatchSeed = {
  skill: string;
  window: string;
  agentId?: string;
};

function dispatchRecord(seed: DispatchSeed): Record<string, unknown> {
  return {
    session_id: SESSION,
    skill: seed.skill,
    handoff_path: '.spec/orchestrator/handoffs/' + seed.window + '.json',
    log_path: '.spec/workspaces/architecture/logs/architecture/' + seed.skill + '/' + seed.window + '.md',
    window_key: seed.window,
    opened_at: 1000,
    ...(seed.agentId === undefined ? {} : { agent_id: seed.agentId })
  };
}

interface Fixture {
  root: string;
  sibling: string;
  env(): NodeJS.ProcessEnv;
}

let fixture: Fixture | null = null;

function makeFixture(): Fixture {
  if (fixture) return fixture;
  const base: string = fs.mkdtempSync(path.join(os.tmpdir(), 'worker-cmd-scope-'));
  const root: string = path.join(base, 'project');
  const sibling: string = path.join(base, 'client-other');
  fs.mkdirSync(root, { recursive: true });
  fs.mkdirSync(sibling, { recursive: true });
  fs.writeFileSync(path.join(sibling, 'pool-observations.json'), '{"network_id":"other"}\n');
  const skillDir: string = path.join(root, '.claude', 'skills', DECLARING);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.copyFileSync(REAL_SKILL, path.join(skillDir, 'SKILL.md'));
  const plainDir: string = path.join(root, '.claude', 'skills', PLAIN);
  fs.mkdirSync(plainDir, { recursive: true });
  fs.writeFileSync(
    path.join(plainDir, 'SKILL.md'),
    '---\nname: ' + PLAIN + '\ndescription: fixture\ncontext: fork\nallowed-tools: [Bash]\n---\n\n# plain fixture\n'
  );
  fs.mkdirSync(path.join(root, '.spec', 'orchestrator'), { recursive: true });
  fixture = {
    root,
    sibling,
    env(): NodeJS.ProcessEnv {
      return {
        ...process.env,
        CLAUDE_PROJECT_DIR: root,
        TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec'),
        TAMDOMA_TEST_MODE: 'true'
      };
    }
  };
  return fixture;
}

function writeState(dispatches: DispatchSeed[]): void {
  const f: Fixture = makeFixture();
  const entries: Record<string, unknown> = {};
  for (const seed of dispatches) {
    entries[seed.window] = dispatchRecord(seed);
  }
  fs.writeFileSync(
    path.join(f.root, '.spec', 'orchestrator', '.hook-state.json'),
    JSON.stringify({ skill_dispatches: entries })
  );
}

function call(
  toolName: 'Bash' | 'Monitor',
  command: string,
  opts: { cwd?: string; agent?: string | null; session?: string | null } = {}
): SpawnSyncReturns<string> {
  const f: Fixture = makeFixture();
  const payload: Record<string, unknown> = {
    hook_event_name: 'PreToolUse',
    tool_name: toolName,
    tool_use_id: 'toolu_cmd',
    tool_input: { command },
    cwd: opts.cwd ?? f.root
  };
  if (opts.agent !== null) payload.agent_id = opts.agent ?? AGENT;
  if (opts.session !== null) payload.session_id = opts.session ?? SESSION;
  return spawnSync('bun', [HOOK], {
    cwd: opts.cwd ?? f.root,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 15000,
    env: f.env()
  });
}

function seedBoundDeclaring(): void {
  writeState([{ skill: DECLARING, window: 'wc-window', agentId: AGENT }]);
}

function expectRefused(result: SpawnSyncReturns<string>, label: string, named: string): void {
  expect(result.status, `${label}: refused command exits 2; stderr=${result.stderr}`).toBe(2);
  expect(result.stderr.includes(named), `${label}: refusal names ${named}; stderr=${result.stderr}`).toBe(true);
}

function expectAllowed(result: SpawnSyncReturns<string>, label: string): void {
  expect(result.status, `${label}: allowed command exits 0; stderr=${result.stderr}`).toBe(0);
}

const SCRIPT: string = '.claude/skills/arch-discover-providers/scripts/build-pools.ts';

// ---------- Criterion 1: refusals for a bound declaring worker ----------

test('criterion 1: bound worker cat of a sibling repo file is refused naming the command', () => {
  seedBoundDeclaring();
  const f: Fixture = makeFixture();
  const command: string = 'cat ' + path.join(f.sibling, 'pool-observations.json');
  expectRefused(call('Bash', command), 'cat sibling', 'cat');
});

test('criterion 1: a chained command is refused even when its first word is declared', () => {
  seedBoundDeclaring();
  const command: string = 'bun ' + SCRIPT + ' --network-config x --output-dir y && cat z';
  expectRefused(call('Bash', command), 'chained command', 'cat z');
});

test('criterion 1: bun --preload before a declared script is refused', () => {
  seedBoundDeclaring();
  const command: string = 'bun --preload x.ts ' + SCRIPT;
  expectRefused(call('Bash', command), 'preload injection', '--preload');
});

test('criterion 1: an undeclared blepsis op is refused', () => {
  seedBoundDeclaring();
  expectRefused(call('Bash', 'blepsis open_tab https://example.com'), 'undeclared blepsis op', 'open_tab');
});

test('criterion 1: blepsis navigate to file: URLs is refused in every spelling', () => {
  seedBoundDeclaring();
  const abs: string = '/etc/passwd';
  expectRefused(call('Bash', 'blepsis navigate t file://' + abs), 'file:///', 'file://' + abs);
  expectRefused(call('Bash', 'blepsis navigate t FILE://' + abs), 'FILE:///', 'FILE://' + abs);
  expectRefused(call('Bash', 'blepsis navigate t file:' + abs), 'file:/abs', 'file:' + abs);
  expectRefused(call('Bash', 'blepsis navigate t f\\ile://' + abs), 'backslash spelling', 'f\\ile');
  expectRefused(call('Bash', 'blepsis navigate t f\'ile\'://' + abs), 'adjacent-quote spelling', 'ile');
  expectRefused(call('Bash', 'blepsis navigate t "file://' + abs + '"'), 'double-quoted file url', 'file://' + abs);
});

test('criterion 1: brace expansion and tab-separated extra words are refused', () => {
  seedBoundDeclaring();
  expectRefused(call('Bash', 'blepsis navigate {t,file:///etc/passwd} https://ok.example'), 'brace expansion', '{t,file');
  expectRefused(call('Bash', 'blepsis navigate t\tfile:///etc/passwd https://ok.example'), 'tab-separated url', 'file:///etc/passwd');
});

test('criterion 1: a backslash-escaped sibling path argument is refused', () => {
  seedBoundDeclaring();
  const f: Fixture = makeFixture();
  const command: string = 'bun ' + SCRIPT + ' \\/' + path.join(f.sibling, 'x').replace(/^\//, '');
  expectRefused(call('Bash', command), 'backslash path', '\\/');
});

test('criterion 1: a cwd other than the repo root is refused even for a declared command', () => {
  seedBoundDeclaring();
  const f: Fixture = makeFixture();
  const command: string = 'bun ' + SCRIPT + ' --check --network-config x --output-dir y';
  expectRefused(call('Bash', command, { cwd: f.sibling }), 'foreign cwd', f.sibling);
});

test('criterion 1: the same cat through Monitor is refused', () => {
  seedBoundDeclaring();
  const f: Fixture = makeFixture();
  const command: string = 'cat ' + path.join(f.sibling, 'pool-observations.json');
  expectRefused(call('Monitor', command), 'monitor cat sibling', 'cat');
});

test('criterion 1: a dollar inside double quotes is refused', () => {
  seedBoundDeclaring();
  expectRefused(call('Bash', 'blepsis eval t "document.querySelector(\'$x\')"'), 'dollar in double quotes', '$');
});

test('criterion 1: a raw newline smuggling a second command into trailing args is refused through Bash and Monitor', () => {
  seedBoundDeclaring();
  const f: Fixture = makeFixture();
  const command: string = 'bun ' + SCRIPT + ' --network-config x --output-dir y\ncat ' + path.join(f.sibling, 'pool-observations.json');
  expectRefused(call('Bash', command), 'newline second command (Bash)', 'cat');
  expectRefused(call('Monitor', command), 'newline second command (Monitor)', 'cat');
});

test('criterion 1: a trailing newline after a declared blepsis form is refused the same way', () => {
  seedBoundDeclaring();
  expectRefused(call('Bash', 'blepsis quit\n'), 'trailing newline', 'blepsis quit');
});

test('criterion 1 carve-outs: backslash-newline continuations and quoted literal newlines still pass', () => {
  seedBoundDeclaring();
  const continuation: string = 'bun ' + SCRIPT + ' \\\n  --check --network-config x --output-dir y';
  expectAllowed(call('Bash', continuation), 'backslash-newline continuation');
  expectAllowed(call('Bash', "blepsis click t 'sel\nector'"), 'single-quoted literal newline');
  expectAllowed(call('Bash', 'blepsis click t "sel\nector"'), 'double-quoted literal newline');
});

// ---------- Criterion 3: declared forms pass for a bound declaring worker ----------

test('criterion 3: the documented script invocations pass the hook', () => {
  seedBoundDeclaring();
  const passing: string[] = [
    'bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --check --network-config x --output-dir y --pages plan',
    'bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --network-config x --observations y --output-dir z',
    'bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --about-titles x --network-config y --output-dir z',
    'bun .claude/skills/arch-discover-providers/scripts/build-providers.ts --check --network-config x --output-dir y',
    'bun .claude/skills/arch-discover-providers/scripts/build-providers.ts --network-config x --observations y --output-dir z --min-providers 8 --operator-ranking w',
    'bun .claude/skills/arch-discover-providers/scripts/dilutor-fit.ts --preview --network-config x --output-dir y --out z',
    'bun .claude/skills/arch-discover-providers/scripts/dilutor-fit.ts --freeze --network-config x --output-dir y --judgments z --now w',
    'bun .claude/skills/arch-discover-providers/scripts/topic-facts.ts --capture --url https://w.example/x --output-dir y',
    'bun .claude/skills/arch-discover-providers/scripts/topic-facts.ts --check --network-config x --output-dir y',
    'bun .claude/skills/arch-discover-providers/scripts/probe-source.ts --url https://w.example/x'
  ];
  for (const command of passing) {
    expectAllowed(call('Bash', command), 'script form: ' + command);
  }
});

test('criterion 3: the documented blepsis forms pass the hook, quoted urls included', () => {
  seedBoundDeclaring();
  const passing: string[] = [
    'blepsis list_tabs',
    'blepsis navigate T https://www.google.com/maps/place/x',
    'blepsis navigate T \'https://www.google.com/maps/search/?api=1&query=acme\'',
    'blepsis snapshot T',
    'blepsis html T',
    'blepsis click T \'button[data-test="submit"]\'',
    'blepsis stop T',
    'blepsis quit'
  ];
  for (const command of passing) {
    expectAllowed(call('Bash', command), 'blepsis form: ' + command);
  }
});

test('criterion 3: every command line in the skill text passes the hook with placeholders replaced', () => {
  seedBoundDeclaring();
  const commands: string[] = extractSkillCommands();
  expect(commands.length >= 10, 'extraction covers the skill text; found ' + commands.length).toBe(true);
  for (const command of commands) {
    expectAllowed(call('Bash', command), 'documented command: ' + command);
  }
});

// Extract every command line the skill text documents: fenced bash/sh blocks
// and inline backtick spans starting with `bun ` or `blepsis `, joining
// backslash-newline continuations into one logical line and replacing each
// <placeholder> with one plain word (`https://w.example/x` when the
// placeholder names a url). `!`-prefixed injection lines are harness shell,
// not worker Bash calls, and are not extracted.
export function extractSkillCommands(): string[] {
  const skillRoot: string = path.join(SOURCE_ROOT, '.claude/skills/arch-discover-providers');
  const files: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full: string = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith('.md')) files.push(full);
    }
  };
  walk(skillRoot);
  const commands: string[] = [];
  const pushLogicalLines = (text: string): void => {
    let pending: string = '';
    for (const rawLine of text.split('\n')) {
      const line: string = pending + rawLine;
      if (line.endsWith('\\')) {
        pending = line.slice(0, -1);
        continue;
      }
      pending = '';
      const trimmed: string = line.trim();
      if ((trimmed.startsWith('bun ') || trimmed.startsWith('blepsis ')) && !trimmed.startsWith('!')) {
        commands.push(replacePlaceholders(trimmed));
      }
    }
  };
  for (const file of files) {
    const content: string = fs.readFileSync(file, 'utf8');
    for (const block of content.matchAll(/```(?:bash|sh)?[^\S\n]*\n([\s\S]*?)```/g)) {
      pushLogicalLines(block[1]);
    }
    for (const span of content.matchAll(/`([^`\n]+)`/g)) {
      const inner: string = span[1].trim();
      // `!`-prefixed inject-context lines are harness shell injections resolved
      // at prompt assembly, never worker Bash calls: the bang sits directly
      // before the span in the source, so those spans are not extracted.
      const precededByBang: boolean = (span.index ?? 0) > 0 && content[(span.index ?? 0) - 1] === '!';
      if ((inner.startsWith('bun ') || inner.startsWith('blepsis ')) && !precededByBang) {
        commands.push(replacePlaceholders(inner));
      }
    }
  }
  return [...new Set(commands)];
}

function replacePlaceholders(command: string): string {
  return command.replace(/<[^>]*>/g, (ph: string) => (/url/i.test(ph) ? 'https://w.example/x' : 'w'));
}

// ---------- Criterion 4: selection and unchanged callers ----------

test('criterion 4: an unbound caller under two candidates, one declaring, is held to the declaring rule', () => {
  writeState([
    { skill: DECLARING, window: 'wc-window' },
    { skill: PLAIN, window: 'plain-window' }
  ]);
  const f: Fixture = makeFixture();
  const catCmd: string = 'cat ' + path.join(f.sibling, 'pool-observations.json');
  expectRefused(call('Bash', catCmd, { agent: 'unbound-agent' }), 'unbound two-candidate cat', 'cat');
  const declared: string = 'bun ' + SCRIPT + ' --check --network-config x --output-dir y';
  expectAllowed(call('Bash', declared, { agent: 'unbound-agent' }), 'unbound two-candidate declared form');
});

test('criterion 4: a worker of a skill that declares nothing behaves as before', () => {
  writeState([{ skill: PLAIN, window: 'plain-window', agentId: AGENT }]);
  const f: Fixture = makeFixture();
  const catCmd: string = 'cat ' + path.join(f.sibling, 'pool-observations.json');
  expectAllowed(call('Bash', catCmd), 'non-declaring worker cat');
});

test('criterion 4: the main session behaves as before even with a declaring dispatch open', () => {
  writeState([{ skill: DECLARING, window: 'wc-window' }]);
  const f: Fixture = makeFixture();
  const catCmd: string = 'cat ' + path.join(f.sibling, 'pool-observations.json');
  expectAllowed(call('Bash', catCmd, { agent: null }), 'main session cat');
});

test('criterion 4: an unbound caller with no running dispatch behaves as before', () => {
  writeState([]);
  const f: Fixture = makeFixture();
  const catCmd: string = 'cat ' + path.join(f.sibling, 'pool-observations.json');
  expectAllowed(call('Bash', catCmd, { agent: 'lone-agent' }), 'no-dispatch cat');
});
