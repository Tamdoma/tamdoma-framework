/**
 * PRETOOL AGENT LAUNCH TESTS
 *
 * Runs the PreToolUse command registered for `Agent` in .claude/settings.json
 * as a subprocess against a temp project root holding fixture skills and a
 * seeded hook state. Proves undeclared-agent-refusal criteria 1-2: a launch
 * from a running fork skill whose declared tools omit Agent is refused with
 * a reason naming the skill and its tools; the main thread, a skill listing
 * Agent, and a non-skill subagent are allowed. No model call.
 */

import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, expect } from 'bun:test';

const SOURCE_ROOT: string = process.cwd();
const SESSION: string = 'pretool-agent-session';
const OTHER_SESSION: string = 'pretool-agent-other-session';
const CALLER: string = 'a1b2c3d4e5f6a7b8c';
const REVIEW_TOOLS: string = 'Read, Write, Edit, Glob, Grep, Bash';

interface HookEntry {
  type: string;
  command: string;
  timeout?: number;
  onFailure?: string;
}

interface HookMatcher {
  matcher?: string;
  hooks: HookEntry[];
}

interface DispatchSeed {
  key: string;
  skill: string;
  session_id: string;
  agent_id?: string;
  completed_at?: number;
}

function agentHookEntry(): HookEntry {
  const settings = JSON.parse(fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'settings.json'), 'utf8')) as {
    hooks: { PreToolUse: HookMatcher[] };
  };
  const entries: HookMatcher[] = settings.hooks.PreToolUse.filter((entry: HookMatcher) => {
    const matcher: string = entry.matcher ?? '';
    return matcher !== '' && matcher !== '*' && new RegExp('^(?:' + matcher + ')$').test('Agent');
  });
  expect(entries.length, 'exactly one PreToolUse entry selects Agent').toBe(1);
  expect(entries[0].hooks.length, 'the Agent entry runs one command').toBe(1);
  return entries[0].hooks[0];
}

function writeSkill(root: string, name: string, frontmatter: string): void {
  const file: string = path.join(root, '.claude', 'skills', name, 'SKILL.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '---\nname: ' + name + '\nversion: "1.0.0"\ndescription: "Fixture skill for pretool-agent"\n' + frontmatter + '---\n\n# ' + name + '\n');
}

function makeRoot(dispatches: DispatchSeed[]): string {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'pretool-agent-'));
  const reviewSkill: string = path.join(root, '.claude', 'skills', 'write-review-copy', 'SKILL.md');
  fs.mkdirSync(path.dirname(reviewSkill), { recursive: true });
  fs.copyFileSync(path.join(SOURCE_ROOT, '.claude', 'skills', 'write-review-copy', 'SKILL.md'), reviewSkill);
  writeSkill(root, 'test-agent-fork-fixture', 'context: fork\ntools: Read, Agent\nallowed-tools: [Read, Agent]\n');
  writeSkill(root, 'test-batch-worker-fixture', 'context: fork\nbackground: true\nallowed-tools: [Read, Write, Bash]\n');
  writeSkill(root, 'test-other-fork-fixture', 'context: fork\nallowed-tools: [Read]\n');
  writeSkill(root, 'test-inline-fixture', 'allowed-tools: [Read]\n');
  const stateDir: string = path.join(root, '.spec', 'orchestrator');
  fs.mkdirSync(stateDir, { recursive: true });
  const records: Record<string, Record<string, unknown>> = Object.fromEntries(dispatches.map((seed: DispatchSeed) => [
    seed.key,
    {
      session_id: seed.session_id,
      skill: seed.skill,
      handoff_path: '.spec/orchestrator/handoffs/' + seed.key + '.json',
      log_path: '.spec/testing/logs/' + seed.skill + '/' + seed.key + '.md',
      window_key: seed.key,
      opened_at: 1000,
      ...(seed.agent_id === undefined ? {} : { agent_id: seed.agent_id }),
      ...(seed.completed_at === undefined ? {} : { completed_at: seed.completed_at })
    }
  ]));
  fs.writeFileSync(path.join(stateDir, '.hook-state.json'), JSON.stringify({ skill_dispatches: records }));
  return root;
}

function runAgentHook(root: string, caller: string | null, env: NodeJS.ProcessEnv = {}): SpawnSyncReturns<string> {
  const command: string = agentHookEntry().command.split('$CLAUDE_PROJECT_DIR').join(SOURCE_ROOT);
  const payload: Record<string, unknown> = {
    hook_event_name: 'PreToolUse',
    session_id: SESSION,
    tool_name: 'Agent',
    tool_use_id: 'toolu_pretool_agent',
    tool_input: { description: 'helper', prompt: 'look something up', subagent_type: 'general-purpose' },
    ...(caller === null ? {} : { agent_id: caller, agent_type: 'general-purpose' })
  };
  return spawnSync('sh', ['-c', command], {
    cwd: root,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 15000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec'), TAMDOMA_TEST_MODE: 'true', ...env }
  });
}

function expectAllowed(result: SpawnSyncReturns<string>, label: string): void {
  expect(result.status, `${label}: allowed launch exits 0; stderr=${result.stderr}`).toBe(0);
}

function expectRefused(result: SpawnSyncReturns<string>, label: string, names: string[]): void {
  expect(result.status, `${label}: refused launch exits 2; stderr=${result.stderr}`).toBe(2);
  for (const name of names) {
    expect(result.stderr.includes(name), `${label}: reason names ${name}; stderr=${result.stderr}`).toBe(true);
  }
}

test('the Agent PreToolUse entry fails closed', () => {
  expect(agentHookEntry().onFailure).toBe('block');
});

test('criterion 1: unbound foreground write-review-copy fork launching Agent is refused naming the skill and its declared tools', () => {
  const root: string = makeRoot([{ key: 'review', skill: 'write-review-copy', session_id: SESSION }]);
  expectRefused(runAgentHook(root, CALLER), 'unbound foreground fork', ['write-review-copy', REVIEW_TOOLS]);
});

test('criterion 2: a running fork skill whose declared tools list Agent is allowed', () => {
  const root: string = makeRoot([{ key: 'agent-fork', skill: 'test-agent-fork-fixture', session_id: SESSION }]);
  expectAllowed(runAgentHook(root, CALLER), 'fork listing Agent');
});

test('criterion 2: a main-thread launch (no caller agent_id) while a background batch dispatch is open is allowed', () => {
  const root: string = makeRoot([{ key: 'batch', skill: 'test-batch-worker-fixture', session_id: SESSION }]);
  expectAllowed(runAgentHook(root, null), 'main thread');
});

test('criterion 2: a non-skill subagent while only bound background dispatches are open is allowed', () => {
  const root: string = makeRoot([
    { key: 'batch-1', skill: 'test-batch-worker-fixture', session_id: SESSION, agent_id: 'abound000000000001' },
    { key: 'batch-2', skill: 'test-batch-worker-fixture', session_id: SESSION, agent_id: 'abound000000000002' }
  ]);
  expectAllowed(runAgentHook(root, CALLER), 'interactive bound background');
});

test('criterion 2: an unbound caller while one unbound background fork omitting Agent is open (claude -p) is refused naming it', () => {
  const root: string = makeRoot([{ key: 'batch', skill: 'test-batch-worker-fixture', session_id: SESSION }]);
  expectRefused(runAgentHook(root, CALLER), 'claude -p background fork', ['test-batch-worker-fixture', 'Read, Write, Bash']);
});

test('a caller bound to a dispatch uses that dispatch skill', () => {
  const root: string = makeRoot([{ key: 'batch', skill: 'test-batch-worker-fixture', session_id: SESSION, agent_id: CALLER }]);
  expectRefused(runAgentHook(root, CALLER), 'bound caller', ['test-batch-worker-fixture']);
});

test('a receipt binding the caller during lookup leaves the Agent launch refused', () => {
  const root: string = makeRoot([{ key: 'batch', skill: 'test-batch-worker-fixture', session_id: SESSION }]);
  try {
    const statePath: string = path.join(root, '.spec', 'orchestrator', '.hook-state.json');
    const boundStatePath: string = statePath + '.bound';
    const state: { skill_dispatches: { batch: Pick<DispatchSeed, 'agent_id'> } } = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    state.skill_dispatches.batch.agent_id = CALLER;
    fs.writeFileSync(boundStatePath, JSON.stringify(state));
    fs.writeFileSync(path.join(root, 'bind-after-state-read.cjs'), `
      const fs = require('node:fs');
      const { readFileSync, renameSync } = fs;
      let stateReplaced = false;
      fs.readFileSync = (file, options) => {
        const content = readFileSync(file, options);
        if (!stateReplaced && file === ${JSON.stringify(statePath)}) {
          renameSync(${JSON.stringify(boundStatePath)}, file);
          stateReplaced = true;
        }
        return content;
      };
    `);
    const result: SpawnSyncReturns<string> = runAgentHook(root, CALLER, { BUN_OPTIONS: '--preload=./bind-after-state-read.cjs' });
    expect(fs.existsSync(boundStatePath)).toBe(false);
    expectRefused(result, 'receipt bound during lookup', ['test-batch-worker-fixture']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('several unbound open fork dispatches are refused naming each', () => {
  const root: string = makeRoot([
    { key: 'review', skill: 'write-review-copy', session_id: SESSION },
    { key: 'other', skill: 'test-other-fork-fixture', session_id: SESSION }
  ]);
  expectRefused(runAgentHook(root, CALLER), 'ambiguous', ['write-review-copy', 'test-other-fork-fixture']);
});

test('a lookup that throws refuses the launch from the hook itself, not only through onFailure', () => {
  const root: string = makeRoot([{ key: 'review', skill: 'write-review-copy', session_id: SESSION }]);
  const otherCheckout: string = fs.mkdtempSync(path.join(os.tmpdir(), 'pretool-agent-other-checkout-'));
  try {
    for (const dir of [root, otherCheckout]) {
      expect(spawnSync('git', ['init', '-q', dir], { encoding: 'utf8' }).status, `git init ${dir}`).toBe(0);
    }
    const otherCheckoutEnv: NodeJS.ProcessEnv = { CLAUDE_PROJECT_DIR: otherCheckout, TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec') };
    expectRefused(runAgentHook(root, CALLER, otherCheckoutEnv), 'session cwd in another checkout', ['agent-lookup-failed']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(otherCheckout, { recursive: true, force: true });
  }
});

test('completed, other-session and inline dispatches are not the running skill', () => {
  const root: string = makeRoot([
    { key: 'done', skill: 'write-review-copy', session_id: SESSION, completed_at: 2000 },
    { key: 'foreign', skill: 'write-review-copy', session_id: OTHER_SESSION },
    { key: 'inline', skill: 'test-inline-fixture', session_id: SESSION }
  ]);
  expectAllowed(runAgentHook(root, CALLER), 'no running fork');
});
