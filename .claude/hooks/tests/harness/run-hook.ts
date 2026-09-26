/**
 * Hook Test Harness
 * Executes hooks as pure functions and captures outputs for parity testing.
 *
 * Usage:
 *   import { runCliHook } from './run-hook';
 *   const result = runCliHook('pretool/pretool-skill.ts', { tool_name: 'Skill', tool_input: {...} });
 *   console.log(result.exitCode, result.stdout, result.stderr);
 *
 * What this does:
 * - Spawns a hook script as a child process
 * - Passes JSON input via stdin (how Claude Code hooks work)
 * - Captures stdout, stderr, and exit code
 * - Normalizes timestamps for deterministic comparison
 * - Used by parity tests to compare legacy vs v2 behavior
 */
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { resolveRepoPathField, rootSpecDir } from '../../infrastructure/paths';

export interface HookResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  signal: string | null;
}

export interface RunOptions {
  timeout?: number;
  env?: Record<string, string>;
  cwd?: string;
}

export interface Expected {
  exitCode?: number;
  stdout_contains?: string;
  stdout_matches?: string;
  stderr_contains?: string;
  stderr_empty?: boolean;
  state_contains?: Record<string, unknown>;
}

export interface MatchResult {
  passed: boolean;
  errors: string[];
}

export interface TestCase {
  name: string;
  input: Record<string, unknown>;
  expected: Expected;
  setup?: Record<string, unknown>;
  options?: RunOptions;
}

export interface TestCaseResult {
  name: string;
  passed: boolean;
  errors: string[];
  result: HookResult;
}

// Paths
export const HOOKS_DIR = path.join(__dirname, '..', '..');
export const STATE_PATH = path.join(rootSpecDir(), 'orchestrator', '.hook-state.json');
const BACKUP_PATH = STATE_PATH + '.test-backup';
const REPO_ROOT = process.cwd();
const SETUP_REPO_FILES_KEY = 'repo_files';

let createdRepoFiles: string[] = [];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDeepSubset(actual: unknown, expectedSubset: unknown): boolean {
  if (Array.isArray(expectedSubset)) {
    return Array.isArray(actual)
      && actual.length === expectedSubset.length
      && expectedSubset.every((value, index) => isDeepSubset(actual[index], value));
  }

  if (isRecord(expectedSubset)) {
    if (!isRecord(actual)) {
      return false;
    }

    return Object.entries(expectedSubset).every(
      ([key, value]) => Object.prototype.hasOwnProperty.call(actual, key) && isDeepSubset(actual[key], value)
    );
  }

  return Object.is(actual, expectedSubset);
}

/**
 * Run a hook script with given stdin JSON
 */
export function runCliHook(hookPath: string, stdinJson: Record<string, unknown>, options: RunOptions = {}): HookResult {
  const fullPath = path.join(HOOKS_DIR, hookPath);
  const timeout = options.timeout || 10000;

  const result = spawnSync('bun', [fullPath], {
    input: JSON.stringify(stdinJson),
    encoding: 'utf8',
    timeout,
    cwd: options.cwd || process.cwd(),
    env: {
      ...process.env,
      TAMDOMA_TEST_MODE: 'true',
      ...options.env
    }
  });

  return {
    exitCode: result.status,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    signal: result.signal
  };
}

/**
 * Normalize output for comparison (remove timestamps, etc.)
 */
export function normalizeOutput(output: string): string {
  return output
    // ISO timestamps
    .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?/g, '[TIMESTAMP]')
    // Epoch milliseconds
    .replace(/\d{13}/g, '[EPOCH_MS]')
    // File paths (normalize Windows/Unix)
    .replace(/[A-Z]:\\[\w\\.-]+/gi, '[PATH]')
    .replace(/\/[\w\/.-]+/g, '[PATH]')
    .trim();
}

/**
 * Backup current hook state before tests
 */
export function backupHookState(): boolean {
  try {
    if (fs.existsSync(STATE_PATH)) {
      fs.copyFileSync(STATE_PATH, BACKUP_PATH);
      return true;
    }
    return false;
  } catch (e) {
    console.error(`[harness] Failed to backup state: ${(e as Error).message}`);
    return false;
  }
}

/**
 * Restore hook state after tests
 */
export function restoreHookState(): boolean {
  try {
    if (fs.existsSync(BACKUP_PATH)) {
      fs.copyFileSync(BACKUP_PATH, STATE_PATH);
      fs.unlinkSync(BACKUP_PATH);
      return true;
    } else if (fs.existsSync(STATE_PATH)) {
      // No backup means there was no state - clear it
      fs.unlinkSync(STATE_PATH);
    }
    return false;
  } catch (e) {
    console.error(`[harness] Failed to restore state: ${(e as Error).message}`);
    return false;
  }
}

/**
 * Set up hook state for a test case
 */
export function setupTestState(stateOverrides: Record<string, unknown>): void {
  try {
    setupTestRepoFiles(stateOverrides);

    const dir = path.dirname(STATE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    let state: Record<string, unknown> = {};
    if (fs.existsSync(STATE_PATH)) {
      state = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
    }

    const { [SETUP_REPO_FILES_KEY]: _repoFiles, ...hookStateOverrides } = stateOverrides;
    const merged = { ...state, ...hookStateOverrides };
    fs.writeFileSync(STATE_PATH, JSON.stringify(merged, null, 2));
  } catch (e) {
    console.error(`[harness] Failed to setup test state: ${(e as Error).message}`);
  }
}

function cleanupTestRepoFiles(): void {
  for (const filePath of createdRepoFiles) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch {
      // Ignore cleanup failures for test artifacts
    }
  }
  createdRepoFiles = [];
}

function setupTestRepoFiles(stateOverrides: Record<string, unknown>): void {
  cleanupTestRepoFiles();

  const repoFiles = stateOverrides[SETUP_REPO_FILES_KEY];
  if (!repoFiles || typeof repoFiles !== 'object' || Array.isArray(repoFiles)) {
    return;
  }

  for (const [repoRelativePath, content] of Object.entries(repoFiles as Record<string, unknown>)) {
    const fullPath = resolveRepoPathField(repoRelativePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });

    const serialized = typeof content === 'string'
      ? content
      : `${JSON.stringify(content, null, 2)}\n`;

    fs.writeFileSync(fullPath, serialized, 'utf8');
    createdRepoFiles.push(fullPath);
  }
}

/**
 * Clear hook state for clean test
 */
export function clearTestState(): void {
  try {
    cleanupTestRepoFiles();
    if (fs.existsSync(STATE_PATH)) {
      fs.unlinkSync(STATE_PATH);
    }
    const leasePath = path.join(rootSpecDir(), 'orchestrator', 'session-lease.json');
    for (const p of [leasePath, leasePath + '.lock']) {
      try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch { /* ignore */ }
    }
  } catch (e) {
    // Ignore
  }
}

/**
 * Check if output matches expected patterns
 */
export function matchExpected(result: HookResult, expected: Expected): MatchResult {
  const errors: string[] = [];

  // Exit code
  if (expected.exitCode !== undefined && result.exitCode !== expected.exitCode) {
    errors.push(`Exit code: expected ${expected.exitCode}, got ${result.exitCode}`);
  }

  // Stdout contains
  if (expected.stdout_contains) {
    const pattern = expected.stdout_contains;
    if (!result.stdout.includes(pattern)) {
      errors.push(`Stdout missing: "${pattern.slice(0, 50)}..."`);
    }
  }

  // Stdout regex
  if (expected.stdout_matches) {
    const regex = new RegExp(expected.stdout_matches);
    if (!regex.test(result.stdout)) {
      errors.push(`Stdout doesn't match: ${expected.stdout_matches}`);
    }
  }

  // Stderr contains
  if (expected.stderr_contains) {
    const pattern = expected.stderr_contains;
    if (!result.stderr.includes(pattern)) {
      errors.push(`Stderr missing: "${pattern.slice(0, 50)}..."`);
    }
  }

  // Stderr should be empty
  if (expected.stderr_empty && result.stderr.trim() !== '') {
    errors.push(`Stderr should be empty, got: "${result.stderr.slice(0, 50)}..."`);
  }

  if (expected.state_contains) {
    if (!fs.existsSync(STATE_PATH)) {
      errors.push(`State file missing: ${STATE_PATH}`);
    } else {
      const state = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')) as Record<string, unknown>;
      if (!isDeepSubset(state, expected.state_contains)) {
        errors.push(`State missing expected subset: ${JSON.stringify(expected.state_contains)}`);
      }
    }
  }

  return {
    passed: errors.length === 0,
    errors
  };
}

/**
 * Run a single test case
 */
export function runTestCase(testCase: TestCase, hookPath: string): TestCaseResult {
  // Setup state if provided
  if (testCase.setup) {
    setupTestState(testCase.setup);
  }

  // Run hook
  const result = runCliHook(hookPath, testCase.input, testCase.options);

  // Check expectations
  const match = matchExpected(result, testCase.expected);

  return {
    name: testCase.name,
    passed: match.passed,
    errors: match.errors,
    result
  };
}

// CLI mode
if (require.main === module) {
  console.log('Hook Test Harness');
  console.log('================');
  console.log('Hooks directory:', HOOKS_DIR);
  console.log('State path:', STATE_PATH);
  console.log('');
  console.log('Usage:');
  console.log('  import { runCliHook } from "./run-hook";');
  console.log('  runCliHook("pretool/pretool-skill.ts", { tool_name: "Skill", tool_input: {...} });');
}
