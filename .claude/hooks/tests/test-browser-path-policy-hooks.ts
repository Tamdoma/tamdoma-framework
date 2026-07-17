#!/usr/bin/env bun

import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { assert, assertEqual } from './harness/asserts';
import { finish, test } from './harness/test-harness';

interface HookCases {
  blockedBash: string[];
  allowedBash: string[];
  blockedSkill: string;
  allowedSkills: string[];
  scaffoldingCommand: string;
}

interface HookSettings {
  hooks: {
    PreToolUse: Array<{
      matcher: string;
      hooks: Array<{ command: string; timeout: number }>;
    }>;
  };
}

const fixturePath = path.join(__dirname, 'fixtures', 'browser-policy', 'hook-cases.json');
const cases = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as HookCases;
const bashHookPath = path.join(__dirname, '..', 'pretool', 'pretool-bash-astro-init.ts');
const skillHookPath = path.join(__dirname, '..', 'pretool', 'pretool-skill.ts');
const webSurfaceHookPath = path.join(__dirname, '..', 'pretool', 'pretool-web-surface.ts');
const configuredTimeoutMs = 8000;

function runStructuredOutputProbe(): SpawnSyncReturns<string> {
  const hookLoggerPath = path.join(__dirname, '..', 'infrastructure', 'hook-logger.ts');
  return spawnSync('bun', ['-e', `
    import { writeHookSpecificOutput } from ${JSON.stringify(hookLoggerPath)};
    writeHookSpecificOutput(
      'PreToolUse',
      { additionalContext: 'Use connectors/browser-automation.' },
      'Browser path warning'
    );
  `], { encoding: 'utf8' });
}

function createHookRoot(pendingHalt = false, initializedProject = false): string {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'browser-path-hook-'));
  fs.mkdirSync(path.join(rootDir, '.spec', 'orchestrator'), { recursive: true });
  if (pendingHalt) {
    fs.writeFileSync(
      path.join(rootDir, '.spec', 'orchestrator', '.hook-state.json'),
      JSON.stringify({
        pending_halt: {
          skill: 'upstream-skill',
          missingInputs: ['operator_input'],
          reason: 'test gate precedence',
          timestamp: Date.now(),
        },
      }),
      'utf8'
    );
  }
  if (initializedProject) {
    fs.writeFileSync(path.join(rootDir, 'package.json'), '{}\n', 'utf8');
  }
  return rootDir;
}

function runHook(
  hookPath: string,
  rootDir: string,
  toolName: 'Bash' | 'Skill' | 'WebFetch' | `mcp__${string}`,
  toolInput: Record<string, string>
): SpawnSyncReturns<string> {
  return spawnSync('bun', [hookPath], {
    cwd: rootDir,
    input: JSON.stringify({ tool_name: toolName, tool_input: toolInput }),
    encoding: 'utf8',
    timeout: configuredTimeoutMs,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: rootDir,
      TAMDOMA_TEST_SPEC_ROOT: path.join(rootDir, '.spec'),
      TAMDOMA_TEST_MODE: 'true',
    },
  });
}

function assertTerminated(result: SpawnSyncReturns<string>, label: string): void {
  assert(result.error === undefined, `${label} should terminate within the configured timeout: ${result.error?.message}`);
  assert(result.signal === null, `${label} should exit normally; signal=${result.signal}`);
}

console.log('\nBrowser Path Policy Hook Tests');
console.log('='.repeat(50));

test('Bash hook blocks every runtime red-team family with formatted policy output', () => {
  const rootDir = createHookRoot();
  try {
    for (const command of cases.blockedBash) {
      const result = runHook(bashHookPath, rootDir, 'Bash', { command });
      assertTerminated(result, command);
      assertEqual(result.status, 2, command);
      assert(result.stderr.includes('[browser-path-policy]'), command);
      assert(result.stderr.includes('connectors/browser-automation or browser_packs:'), command);
    }
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test('Bash hook preserves every approved command family and non-browser MCP additions', () => {
  const rootDir = createHookRoot();
  try {
    for (const command of cases.allowedBash) {
      const result = runHook(bashHookPath, rootDir, 'Bash', { command });
      assertTerminated(result, command);
      assertEqual(result.status, 0, command);
    }
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test('Skill hook reaches browser enforcement and emits the formatted typed halt', () => {
  const rootDir = createHookRoot();
  try {
    const result = runHook(skillHookPath, rootDir, 'Skill', { skill: cases.blockedSkill });
    assertTerminated(result, cases.blockedSkill);
    assertEqual(result.status, 2, cases.blockedSkill);
    assert(result.stderr.includes('[browser-path-policy]'), cases.blockedSkill);
    assert(result.stderr.includes('connectors/browser-automation or browser_packs:'), cases.blockedSkill);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test('unregistered user-tool carve-outs and non-browser skills never enter the engine', () => {
  const rootDir = createHookRoot(true);
  try {
    for (const skill of cases.allowedSkills) {
      const result = runHook(skillHookPath, rootDir, 'Skill', { skill });
      assertTerminated(result, skill);
      assertEqual(result.status, 0, skill);
      assert(!result.stderr.includes('[pending-halt]'), skill);
    }
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test('active lifecycle gates retain precedence over the browser rule', () => {
  const rootDir = createHookRoot(true);
  try {
    const result = runHook(skillHookPath, rootDir, 'Skill', { skill: cases.blockedSkill });
    assertTerminated(result, 'gate precedence');
    assertEqual(result.status, 2, 'gate precedence');
    assert(result.stderr.includes('[pending-halt]'), 'pending halt should win');
    assert(!result.stderr.includes('[browser-path-policy]'), 'browser rule should not preempt the lifecycle gate');
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test('Astro scaffolding block remains active after browser enforcement', () => {
  const rootDir = createHookRoot(false, true);
  try {
    const result = runHook(bashHookPath, rootDir, 'Bash', { command: cases.scaffoldingCommand });
    assertTerminated(result, 'Astro scaffolding');
    assertEqual(result.status, 2, 'Astro scaffolding');
    assert(result.stderr.includes('[scaffolding]'), 'existing scaffolding diagnostic should remain');
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test('Bash hook timeout is 8 seconds and spawned proof terminates inside that bound', () => {
  const settings = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.claude', 'settings.json'), 'utf8')) as HookSettings;
  const bashMatcher = settings.hooks.PreToolUse.find(entry => entry.matcher === 'Bash');
  assert(bashMatcher !== undefined, 'Bash matcher should remain registered');
  assertEqual(bashMatcher!.hooks.length, 1, 'Bash matcher hook count');
  assertEqual(bashMatcher!.hooks[0].timeout, 8, 'Bash matcher timeout');

  const rootDir = createHookRoot();
  try {
    const result = runHook(bashHookPath, rootDir, 'Bash', { command: cases.blockedBash[0] });
    assertTerminated(result, 'bounded Bash proof');
    assertEqual(result.status, 2, 'bounded Bash proof');
    assert(result.stderr.includes('[browser-path-policy]'), 'bounded proof should exercise the rule');
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test('WebFetch hook blocks with one actionable policy diagnostic', () => {
  const result = runHook(webSurfaceHookPath, process.cwd(), 'WebFetch', { url: 'https://example.com' });
  assertTerminated(result, 'WebFetch');
  assertEqual(result.status, 2, 'WebFetch');
  assertEqual(result.stdout, '', 'WebFetch stdout');
  assertEqual((result.stderr.match(/\[browser-path-policy\]/g) || []).length, 1, 'WebFetch diagnostic count');
  assert(result.stderr.includes('connectors/browser-automation'), 'WebFetch connector guidance');
  assert(result.stderr.includes('honest plain HTTP client'), 'WebFetch honest HTTP guidance');
});

test('structured warnings emit one parseable JSON object and exit successfully', () => {
  const result = runStructuredOutputProbe();
  assertTerminated(result, 'structured warning');
  assertEqual(result.status, 0, 'structured warning');
  assertEqual(result.stderr, '', 'structured warning stderr');
  const lines = result.stdout.trim().split(/\r?\n/);
  assertEqual(lines.length, 1, 'structured warning stdout line count');
  const output = JSON.parse(lines[0]) as {
    systemMessage: string;
    hookSpecificOutput: { hookEventName: string; additionalContext: string };
  };
  assertEqual(output.systemMessage, 'Browser path warning', 'structured warning systemMessage');
  assertEqual(output.hookSpecificOutput.hookEventName, 'PreToolUse', 'structured warning event');
  assertEqual(output.hookSpecificOutput.additionalContext, 'Use connectors/browser-automation.', 'structured warning context');
});

test('WebFetch matcher is exact, points at the shared web adapter, and keeps timeout 8', () => {
  const settings = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.claude', 'settings.json'), 'utf8')) as HookSettings;
  const matcher = settings.hooks.PreToolUse.find(entry => entry.matcher === 'WebFetch');
  assert(matcher !== undefined, 'WebFetch matcher should be registered');
  assertEqual(matcher!.hooks.length, 1, 'WebFetch matcher hook count');
  assertEqual(matcher!.hooks[0].command, 'bun "$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-web-surface.ts"', 'WebFetch adapter');
  assertEqual(matcher!.hooks[0].timeout, 8, 'WebFetch matcher timeout');
});

test('proven personal-browser MCP matcher emits one structured warning and exits successfully', () => {
  const settings = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.claude', 'settings.json'), 'utf8')) as HookSettings;
  const matcher = settings.hooks.PreToolUse.find(entry => entry.matcher === 'mcp__claude-in-chrome__.*');
  assert(matcher !== undefined, 'claude-in-chrome matcher should be registered');
  assertEqual(matcher!.hooks[0].command, 'bun "$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-web-surface.ts"', 'MCP adapter');
  assertEqual(matcher!.hooks[0].timeout, 8, 'MCP matcher timeout');

  const result = runHook(webSurfaceHookPath, process.cwd(), 'mcp__claude-in-chrome__read_page', { tabId: '1' });
  assertTerminated(result, 'claude-in-chrome warning');
  assertEqual(result.status, 0, 'claude-in-chrome warning');
  assertEqual(result.stderr, '', 'claude-in-chrome warning stderr');
  const lines = result.stdout.trim().split(/\r?\n/);
  assertEqual(lines.length, 1, 'claude-in-chrome warning stdout line count');
  const output = JSON.parse(lines[0]) as {
    systemMessage: string;
    hookSpecificOutput: { additionalContext: string };
  };
  assert(output.systemMessage.includes('[browser-path-policy]'), 'MCP systemMessage');
  assert(output.hookSpecificOutput.additionalContext.includes('connectors/browser-automation'), 'MCP additionalContext');
});

finish();
