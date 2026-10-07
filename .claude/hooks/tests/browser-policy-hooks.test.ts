
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, expect } from 'bun:test';

interface HookCases {
  blockedSkill: string;
  allowedSkills: string[];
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
const skillHookPath = path.join(__dirname, '..', 'pretool', 'pretool-skill.ts');
const configuredTimeoutMs = 8000;

function createHookRoot(pendingHalt = false): string {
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
  return rootDir;
}

function runHook(
  hookPath: string,
  rootDir: string,
  toolName: 'Skill' | 'WebFetch' | `mcp__${string}`,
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

test('Skill hook reaches browser enforcement and emits the formatted typed halt', () => {
  const rootDir = createHookRoot();
  try {
    const result = runHook(skillHookPath, rootDir, 'Skill', { skill: cases.blockedSkill });
    assertTerminated(result, cases.blockedSkill);
    expect(result.status, cases.blockedSkill).toBe(2);
    expect(result.stderr.includes('[browser-path-policy]'), cases.blockedSkill).toBe(true);
    expect(result.stderr.includes('`blepsis <op>`'), cases.blockedSkill).toBe(true);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 120000 });

test('unregistered non-browser skills never enter the engine', () => {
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

test('Bash matcher registers the lease observer hook with an 8 second timeout', () => {
  const settings = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.claude', 'settings.json'), 'utf8')) as HookSettings;
  const bashMatcher = settings.hooks.PreToolUse.find(entry => entry.matcher === 'Bash');
  expect(bashMatcher !== undefined, 'Bash matcher should remain registered').toBe(true);
  expect(bashMatcher!.hooks.length, 'Bash matcher hook count').toBe(1);
  expect(bashMatcher!.hooks[0].timeout, 'Bash matcher timeout').toBe(8);
  expect(bashMatcher!.hooks[0].command.includes('pretool-bash-lease.ts'), 'Bash matcher should point at the lease observer').toBe(true);
});
