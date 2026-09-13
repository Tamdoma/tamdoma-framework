
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, expect } from 'bun:test';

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

function runStructuredOutputProbe(rootDir: string): SpawnSyncReturns<string> {
  const hookLoggerPath = path.join(__dirname, '..', 'infrastructure', 'hook-logger.ts');
  return spawnSync('bun', ['-e', `
    import { writeHookSpecificOutput } from ${JSON.stringify(hookLoggerPath)};
    writeHookSpecificOutput(
      'PreToolUse',
      { additionalContext: 'Use connectors/browser-automation.' },
      'Browser path warning'
    );
  `], { encoding: 'utf8', cwd: rootDir });
}

function createHookRoot(pendingHalt = false, initializedProject = false): string {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'browser-path-hook-'));
  fs.mkdirSync(path.join(rootDir, '.spec', 'orchestrator'), { recursive: true });
  const connectorSchemaDir = path.join(rootDir, '.claude', 'skills', 'dev-lens-connector', 'data');
  fs.mkdirSync(connectorSchemaDir, { recursive: true });
  fs.copyFileSync(
    path.resolve(__dirname, '..', '..', '..', '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json'),
    path.join(connectorSchemaDir, 'lens-connector-handoff.schema.json')
  );
  const schemasDir = path.join(rootDir, '.claude', 'schemas');
  fs.mkdirSync(schemasDir, { recursive: true });
  fs.copyFileSync(
    path.resolve(__dirname, '..', '..', '..', '.claude', 'schemas', 'operator-invariant.schema.yaml'),
    path.join(schemasDir, 'operator-invariant.schema.yaml')
  );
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
  expect(result.error === undefined, `${label} should terminate within the configured timeout: ${result.error?.message}`).toBe(true);
  expect(result.signal === null, `${label} should exit normally; signal=${result.signal}`).toBe(true);
}

console.log('\nBrowser Path Policy Hook Tests');
console.log('='.repeat(50));

test('Bash hook blocks every runtime red-team family with formatted policy output', () => {
  const rootDir = createHookRoot();
  try {
    for (const command of cases.blockedBash) {
      const result = runHook(bashHookPath, rootDir, 'Bash', { command });
      assertTerminated(result, command);
      expect(result.status, command).toBe(2);
      expect(result.stderr.includes('[browser-path-policy]'), command).toBe(true);
      expect(result.stderr.includes('connectors/browser-automation or browser_packs:'), command).toBe(true);
    }
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 120000 });

test('Bash hook preserves every approved command family and non-browser MCP additions', () => {
  const rootDir = createHookRoot();
  try {
    for (const command of cases.allowedBash) {
      const result = runHook(bashHookPath, rootDir, 'Bash', { command });
      assertTerminated(result, command);
      expect(result.status, command).toBe(0);
    }
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 120000 });

test('Skill hook reaches browser enforcement and emits the formatted typed halt', () => {
  const rootDir = createHookRoot();
  try {
    const result = runHook(skillHookPath, rootDir, 'Skill', { skill: cases.blockedSkill });
    assertTerminated(result, cases.blockedSkill);
    expect(result.status, cases.blockedSkill).toBe(2);
    expect(result.stderr.includes('[browser-path-policy]'), cases.blockedSkill).toBe(true);
    expect(result.stderr.includes('connectors/browser-automation or browser_packs:'), cases.blockedSkill).toBe(true);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 120000 });

test('unregistered user-tool carve-outs and non-browser skills never enter the engine', () => {
  const rootDir = createHookRoot(true);
  try {
    for (const skill of cases.allowedSkills) {
      const result = runHook(skillHookPath, rootDir, 'Skill', { skill });
      assertTerminated(result, skill);
      expect(result.status, skill).toBe(0);
      expect(!result.stderr.includes('[pending-halt]'), skill).toBe(true);
    }
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 120000 });

test('active lifecycle gates retain precedence over the browser rule', () => {
  const rootDir = createHookRoot(true);
  try {
    const result = runHook(skillHookPath, rootDir, 'Skill', { skill: cases.blockedSkill });
    assertTerminated(result, 'gate precedence');
    expect(result.status, 'gate precedence').toBe(2);
    expect(result.stderr.includes('[pending-halt]'), 'pending halt should win').toBe(true);
    expect(!result.stderr.includes('[browser-path-policy]'), 'browser rule should not preempt the lifecycle gate').toBe(true);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 120000 });

test('Astro scaffolding block remains active after browser enforcement', () => {
  const rootDir = createHookRoot(false, true);
  try {
    const result = runHook(bashHookPath, rootDir, 'Bash', { command: cases.scaffoldingCommand });
    assertTerminated(result, 'Astro scaffolding');
    expect(result.status, 'Astro scaffolding').toBe(2);
    expect(result.stderr.includes('[scaffolding]'), 'existing scaffolding diagnostic should remain').toBe(true);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 120000 });

test('Bash hook timeout is 8 seconds and spawned proof terminates inside that bound', () => {
  const settings = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.claude', 'settings.json'), 'utf8')) as HookSettings;
  const bashMatcher = settings.hooks.PreToolUse.find(entry => entry.matcher === 'Bash');
  expect(bashMatcher !== undefined, 'Bash matcher should remain registered').toBe(true);
  expect(bashMatcher!.hooks.length, 'Bash matcher hook count').toBe(1);
  expect(bashMatcher!.hooks[0].timeout, 'Bash matcher timeout').toBe(8);

  const rootDir = createHookRoot();
  try {
    const result = runHook(bashHookPath, rootDir, 'Bash', { command: cases.blockedBash[0] });
    assertTerminated(result, 'bounded Bash proof');
    expect(result.status, 'bounded Bash proof').toBe(2);
    expect(result.stderr.includes('[browser-path-policy]'), 'bounded proof should exercise the rule').toBe(true);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 120000 });

test('WebFetch passes the web-surface adapter without diagnostics', () => {
  const rootDir = createHookRoot();
  try {
    const result = runHook(webSurfaceHookPath, rootDir, 'WebFetch', { url: 'https://example.com' });
    assertTerminated(result, 'WebFetch');
    expect(result.status, 'WebFetch').toBe(0);
    expect(result.stdout, 'WebFetch stdout').toBe('');
    expect((result.stderr.match(/\[browser-path-policy\]/g) || []).length, 'WebFetch diagnostic count').toBe(0);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 120000 });

test('structured warnings emit one parseable JSON object and exit successfully', () => {
  const rootDir = createHookRoot();
  try {
    const result = runStructuredOutputProbe(rootDir);
  assertTerminated(result, 'structured warning');
  expect(result.status, 'structured warning').toBe(0);
  expect(result.stderr, 'structured warning stderr').toBe('');
  const lines = result.stdout.trim().split(/\r?\n/);
  expect(lines.length, 'structured warning stdout line count').toBe(1);
  const output = JSON.parse(lines[0]) as {
    systemMessage: string;
    hookSpecificOutput: { hookEventName: string; additionalContext: string };
  };
  expect(output.systemMessage, 'structured warning systemMessage').toBe('Browser path warning');
  expect(output.hookSpecificOutput.hookEventName, 'structured warning event').toBe('PreToolUse');
    expect(output.hookSpecificOutput.additionalContext, 'structured warning context').toBe('Use connectors/browser-automation.');
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 120000 });

test('no PreToolUse matcher is registered for WebFetch', () => {
  const settings = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.claude', 'settings.json'), 'utf8')) as HookSettings;
  const matcher = settings.hooks.PreToolUse.find(entry => entry.matcher === 'WebFetch');
  expect(matcher === undefined, 'WebFetch matcher should not be registered').toBe(true);
});

test('proven personal-browser MCP matcher emits one structured warning and exits successfully', () => {
  const settings = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.claude', 'settings.json'), 'utf8')) as HookSettings;
  const matcher = settings.hooks.PreToolUse.find(entry => entry.matcher === 'mcp__claude-in-chrome__.*');
  expect(matcher !== undefined, 'claude-in-chrome matcher should be registered').toBe(true);
  expect(matcher!.hooks[0].command, 'MCP adapter').toBe('bun "$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-web-surface.ts"');
  expect(matcher!.hooks[0].timeout, 'MCP matcher timeout').toBe(8);

  const rootDir = createHookRoot();
  fs.cpSync(path.join(__dirname, '..', '..', 'schemas'), path.join(rootDir, '.claude', 'schemas'), { recursive: true });
  fs.cpSync(path.join(__dirname, '..', '..', 'skills'), path.join(rootDir, '.claude', 'skills'), { recursive: true });
  try {
    const result = runHook(webSurfaceHookPath, rootDir, 'mcp__claude-in-chrome__read_page', { tabId: '1' });
    assertTerminated(result, 'claude-in-chrome warning');
    expect(result.status, 'claude-in-chrome warning').toBe(0);
    expect(result.stderr, 'claude-in-chrome warning stderr').toBe('');
    const lines = result.stdout.trim().split(/\r?\n/);
    expect(lines.length, 'claude-in-chrome warning stdout line count').toBe(1);
    const output = JSON.parse(lines[0]) as {
      systemMessage: string;
      hookSpecificOutput: { additionalContext: string };
    };
    expect(output.systemMessage.includes('[browser-path-policy]'), 'MCP systemMessage').toBe(true);
    expect(output.hookSpecificOutput.additionalContext.includes('connectors/browser-automation'), 'MCP additionalContext').toBe(true);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 120000 });

