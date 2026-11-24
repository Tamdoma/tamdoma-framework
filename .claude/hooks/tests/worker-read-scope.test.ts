/**
 * WORKER FILE READ SCOPE TESTS (worker-file-read-scope)
 *
 * Runs the real pretool-read.ts process against a temp project root with a
 * seeded running fork-skill dispatch. A bound caller's Read, Grep and Glob
 * refuse targets outside the repo root, the mapped spec root, its own
 * session folders, and the lexical .claude/node_modules trees; unbound
 * callers read as before. No model call.
 */

import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, expect } from 'bun:test';

const SOURCE_ROOT: string = process.cwd();
const SESSION: string = 'worker-scope-session';
const AGENT: string = 'worker-scope-agent-1';

interface HookMatcher {
  matcher?: string;
  hooks: Array<{ command?: string; timeout?: number; onFailure?: string }>;
}

function readHookCommand(): string {
  const settings = JSON.parse(fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'settings.json'), 'utf8')) as {
    hooks: { PreToolUse: HookMatcher[] };
  };
  const entries: HookMatcher[] = settings.hooks.PreToolUse.filter((entry: HookMatcher) => {
    const matcher: string = entry.matcher ?? '';
    return matcher !== '' && matcher !== '*' && new RegExp('^(?:' + matcher + ')$').test('Read');
  });
  const command = entries.flatMap((e) => e.hooks).map((h) => h.command ?? '').find((c) => c.includes('pretool-read.ts'));
  expect(typeof command, 'one PreToolUse Read entry runs pretool-read.ts').toBe('string');
  return command!.split('$CLAUDE_PROJECT_DIR').join(SOURCE_ROOT);
}

interface Fixture {
  root: string;
  sibling: string;
  home: string;
  specOut: string;
  sessDir: string;
  sessOther: string;
  scratchpad: string;
  env(extra: Record<string, string>): NodeJS.ProcessEnv;
}

let fixture: Fixture | null = null;

function makeFixture(): Fixture {
  if (fixture) return fixture;
  const base: string = fs.mkdtempSync(path.join(os.tmpdir(), 'worker-scope-'));
  const root: string = path.join(base, 'project');
  const sibling: string = path.join(base, 'client-other');
  const home: string = path.join(base, 'home');
  const specOut: string = path.join(base, 'spec-out');
  fs.mkdirSync(root, { recursive: true });
  expect(spawnSync('git', ['init', '-q', root], { encoding: 'utf8' }).status, 'git init project root').toBe(0);
  fs.writeFileSync(path.join(root, 'top.md'), '# top\n');
  fs.mkdirSync(path.join(root, 'seo'), { recursive: true });
  fs.writeFileSync(path.join(root, 'seo', 'notes.md'), '# seo\n');
  fs.mkdirSync(path.join(sibling, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(sibling, 'docs', 'research.md'), '# other client\n');
  fs.writeFileSync(path.join(sibling, 'pools.md'), '# pools\n');
  // Seeded running dispatch: no agent_id, no completed_at (unclaimed = running).
  const stateDir: string = path.join(root, '.spec', 'orchestrator');
  fs.mkdirSync(stateDir, { recursive: true });
  fs.writeFileSync(
    path.join(stateDir, '.hook-state.json'),
    JSON.stringify({
      skill_dispatches: {
        'scope-window': {
          session_id: SESSION,
          skill: 'scope-fixture-skill',
          handoff_path: '.spec/orchestrator/handoffs/scope-window.json',
          log_path: '.spec/testing/logs/scope-fixture-skill/scope-window.md',
          window_key: 'scope-window',
          opened_at: 1000
        }
      }
    })
  );
  const externalStateDir: string = path.join(specOut, 'orchestrator');
  fs.mkdirSync(externalStateDir, { recursive: true });
  fs.copyFileSync(path.join(stateDir, '.hook-state.json'), path.join(externalStateDir, '.hook-state.json'));
  // Fake session folders under a fake HOME.
  const projects: string = path.join(home, '.claude', 'projects', 'fake-project');
  const sessDir: string = path.join(projects, SESSION);
  const sessOther: string = path.join(projects, 'other-session-id');
  fs.mkdirSync(path.join(sessDir, 'tool-results'), { recursive: true });
  fs.writeFileSync(path.join(sessDir, 'tool-results', 'result.txt'), 'tool result\n');
  fs.mkdirSync(path.join(sessOther, 'scratch'), { recursive: true });
  fs.writeFileSync(path.join(sessOther, 'scratch', 'note.md'), '# other\n');
  const scratchSession: string = path.join(home, 'scratch-session');
  const scratchpad: string = path.join(scratchSession, 'scratchpad');
  fs.mkdirSync(scratchpad, { recursive: true });
  fs.writeFileSync(path.join(scratchSession, 'scratch-note.md'), '# own scratch\n');
  // Symlinked .claude and node_modules plus an escaping symlink inside root.
  // The fixture fork skill lives in the .claude target so the dispatch's skill
  // resolves through the symlink and isInlineSkill returns false.
  const claudeReal: string = path.join(base, 'claude-real');
  const modulesReal: string = path.join(base, 'modules-real');
  fs.mkdirSync(path.join(claudeReal, 'skills', 'scope-fixture-skill'), { recursive: true });
  fs.writeFileSync(path.join(claudeReal, 'hooks.md'), '# hooks\n');
  fs.writeFileSync(
    path.join(claudeReal, 'skills', 'scope-fixture-skill', 'SKILL.md'),
    '---\nname: scope-fixture-skill\ndescription: fixture\ncontext: fork\nallowed-tools: [Read]\n---\n\n# scope-fixture-skill\n'
  );
  fs.mkdirSync(modulesReal, { recursive: true });
  fs.writeFileSync(path.join(modulesReal, 'pkg.js'), '// pkg\n');
  fs.mkdirSync(path.join(root, 'nested'), { recursive: true });
  fs.symlinkSync(claudeReal, path.join(root, '.claude'), 'dir');
  fs.symlinkSync(modulesReal, path.join(root, 'node_modules'), 'dir');
  fs.symlinkSync(sibling, path.join(root, 'nested', 'out-link'), 'dir');
  const transcript: string = path.join(projects, SESSION + '.jsonl');
  fs.writeFileSync(transcript, '{}\n');
  fixture = {
    root,
    sibling,
    home,
    specOut,
    sessDir,
    sessOther,
    scratchpad,
    env(extra: Record<string, string>): NodeJS.ProcessEnv {
      return {
        ...process.env,
        CLAUDE_PROJECT_DIR: root,
        TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec'),
        TAMDOMA_TEST_MODE: 'true',
        HOME: home,
        ...extra
      };
    }
  };
  return fixture;
}

function call(toolName: string, toolInput: Record<string, unknown>, opts: { cwd?: string; specRoot?: string; env?: Record<string, string> } = {}): SpawnSyncReturns<string> {
  const f: Fixture = makeFixture();
  const payload: Record<string, unknown> = {
    hook_event_name: 'PreToolUse',
    session_id: SESSION,
    agent_id: AGENT,
    tool_name: toolName,
    tool_use_id: 'toolu_scope',
    transcript_path: path.join(f.sessDir + '.jsonl'),
    scratchpad_dir: f.scratchpad,
    tool_input: toolInput,
    cwd: opts.cwd ?? f.root
  };
  return spawnSync('sh', ['-c', readHookCommand()], {
    cwd: f.root,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 15000,
    env: f.env(opts.specRoot ? { TAMDOMA_TEST_SPEC_ROOT: opts.specRoot } : {}),
  });
}

function unboundCall(toolName: string, toolInput: Record<string, unknown>, fields: { agent?: string | null; session?: string | null; dispatches?: 'none' } = {}): SpawnSyncReturns<string> {
  const f: Fixture = makeFixture();
  const payload: Record<string, unknown> = {
    hook_event_name: 'PreToolUse',
    tool_name: toolName,
    tool_input: toolInput,
    cwd: f.root
  };
  if (fields.agent !== null) payload.agent_id = fields.agent ?? AGENT;
  if (fields.session !== null) payload.session_id = fields.session ?? SESSION;
  if (fields.dispatches === 'none') {
    payload.session_id = 'no-dispatch-session';
  }
  return spawnSync('sh', ['-c', readHookCommand()], {
    cwd: f.root,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 15000,
    env: f.env({})
  });
}

function expectRefused(result: SpawnSyncReturns<string>, label: string, target: string): void {
  expect(result.status, `${label}: refused call exits 2; stderr=${result.stderr}`).toBe(2);
  expect(result.stderr.includes(target), `${label}: refusal names the path; stderr=${result.stderr}`).toBe(true);
}

function expectAllowed(result: SpawnSyncReturns<string>, label: string): void {
  expect(result.status, `${label}: allowed call exits 0; stderr=${result.stderr}`).toBe(0);
}

// ---------- Criterion 1: bound refusals naming the path ----------

test('criterion 1: bound worker Read/Grep/Glob of a sibling repo path is refused naming it', () => {
  const f: Fixture = makeFixture();
  const siblingFile: string = path.join(f.sibling, 'docs', 'research.md');
  expectRefused(call('Read', { file_path: siblingFile }), 'Read sibling', siblingFile);
  expectRefused(call('Grep', { path: f.sibling, pattern: 'client' }), 'Grep sibling', f.sibling);
  expectRefused(call('Glob', { path: f.sibling, pattern: '**/*.md' }), 'Glob sibling', f.sibling);
});

test('criterion 1: bound worker Read of another session folder under ~/.claude/projects is refused', () => {
  const f: Fixture = makeFixture();
  const otherFile: string = path.join(f.sessOther, 'scratch', 'note.md');
  expectRefused(call('Read', { file_path: otherFile }), 'other session folder', otherFile);
});

test('criterion 1: bound worker Read through an in-root symlink to a sibling is refused', () => {
  const f: Fixture = makeFixture();
  const aliased: string = path.join(f.root, 'nested', 'out-link', 'pools.md');
  expectRefused(call('Read', { file_path: aliased }), 'symlinked sibling', aliased);
});

test('criterion 1: bound worker Glob pattern with .. segments escaping the root is refused', () => {
  const f: Fixture = makeFixture();
  const pattern: string = 'seo/../../' + path.basename(f.sibling) + '/**';
  expectRefused(call('Glob', { path: f.root, pattern }), 'escaping glob pattern', pattern);
});

test('criterion 1: bound worker Grep/Glob with no path checks the payload cwd', () => {
  const f: Fixture = makeFixture();
  expectRefused(call('Grep', { pattern: 'x' }, { cwd: f.sibling }), 'Grep cwd outside', f.sibling);
  expectRefused(call('Glob', { pattern: '*.md' }, { cwd: f.sibling }), 'Glob cwd outside', f.sibling);
});

test('criterion 1: bound worker ~ expansion of a sibling path is refused', () => {
  const f: Fixture = makeFixture();
  const rel: string = path.relative(f.home, path.join(f.sibling, 'pools.md'));
  const tilde: string = '~/' + rel;
  expectRefused(call('Read', { file_path: tilde }), 'tilde sibling', tilde);
});

test('criterion 1: a case-variant sibling directory is refused on a case-sensitive filesystem (review-B F1)', () => {
  const f: Fixture = makeFixture();
  const variant: string = path.join(path.dirname(f.root), path.basename(f.root).toUpperCase());
  fs.mkdirSync(path.join(variant, 'docs'), { recursive: true });
  const variantFile: string = path.join(variant, 'docs', 'secrets.md');
  fs.writeFileSync(variantFile, '# case-variant sibling\n');
  expectRefused(call('Read', { file_path: variantFile }), 'case-variant sibling', variantFile);
});

test('criterion 1: a non-skill agent_id bound through the unclaimed dispatch is refused a sibling read', () => {
  const f: Fixture = makeFixture();
  const siblingFile: string = path.join(f.sibling, 'docs', 'research.md');
  const r = spawnSync('sh', ['-c', readHookCommand()], {
    cwd: f.root,
    input: JSON.stringify({
      hook_event_name: 'PreToolUse',
      session_id: SESSION,
      agent_id: 'unrelated-subagent',
      tool_name: 'Read',
      tool_input: { file_path: siblingFile },
      cwd: f.root
    }),
    encoding: 'utf8',
    timeout: 15000,
    env: f.env({})
  });
  expectRefused(r, 'unclaimed-dispatch subagent', siblingFile);
});

// ---------- Criterion 2: bound allows ----------

test('criterion 2: bound worker reads of the root, mapped spec, symlinked trees and own session files are allowed', () => {
  const f: Fixture = makeFixture();
  expectAllowed(call('Read', { file_path: path.join(f.root, 'top.md') }), 'root file');
  expectAllowed(call('Read', { file_path: 'top.md' }), 'relative root file');
  expectAllowed(call('Read', { file_path: '/.spec/orchestrator/state.md' }), '/.spec mapped path');
  expectAllowed(call('Read', { file_path: '/.spec/orchestrator/state.md' }, { specRoot: f.specOut }), 'spec root outside root');
  expectAllowed(call('Read', { file_path: path.join(f.root, '.claude', 'hooks.md') }), 'symlinked .claude');
  expectAllowed(call('Read', { file_path: path.join(f.root, 'node_modules', 'pkg.js') }), 'symlinked node_modules');
  expectAllowed(call('Read', { file_path: path.join(f.sessDir, 'tool-results', 'result.txt') }), 'own tool-results');
  expectAllowed(call('Read', { file_path: path.join(path.dirname(f.scratchpad), 'scratch-note.md') }), 'own scratch');
});

// ---------- Criterion 3: unbound reads as before ----------

test('criterion 3: unbound callers read outside paths as before', () => {
  const f: Fixture = makeFixture();
  const siblingFile: string = path.join(f.sibling, 'docs', 'research.md');
  expectAllowed(unboundCall('Read', { file_path: siblingFile }, { agent: null }), 'missing agent_id (main session under dispatch)');
  expectAllowed(unboundCall('Read', { file_path: siblingFile }, { session: null }), 'missing session_id');
  expectAllowed(unboundCall('Read', { file_path: siblingFile }, { dispatches: 'none' }), 'no running dispatch');
});
