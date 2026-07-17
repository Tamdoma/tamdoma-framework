#!/usr/bin/env bun
/**
 * Enforcement Fixture Test Runner
 *
 * Runs fixture tests against the v2 enforcement engine to verify behavior.
 *
 * What this does:
 * 1. Loads fixture files from harness/fixtures/
 * 2. For each test case:
 *    - Sets up hook-state.json with test state
 *    - Runs hook with v2 engine
 *    - Checks exit code and output patterns against expected
 * 3. Reports pass/fail for each case
 * 4. Backs up and restores original hook-state.json
 *
 * How to invoke:
 *   bun .claude/hooks/tests/test-enforcement-parity.ts
 *   bun .claude/hooks/tests/test-enforcement-parity.ts --verbose
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const sourceRoot = path.resolve(__dirname, '../../..');
const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'enforcement-parity-'));
const originalCwd = process.cwd();
const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
fs.symlinkSync(
  path.join(sourceRoot, '.claude'),
  path.join(fixtureRoot, '.claude'),
  process.platform === 'win32' ? 'junction' : 'dir'
);
process.env.CLAUDE_PROJECT_DIR = fixtureRoot;
process.chdir(fixtureRoot);

const {
  runCliHook,
  backupHookState,
  restoreHookState,
  setupTestState,
  clearTestState,
  matchExpected
} = require('./harness/run-hook') as typeof import('./harness/run-hook');

// Configuration
const FIXTURES_DIR = path.join(__dirname, 'harness', 'fixtures');
const VERBOSE = process.argv.includes('--verbose') || process.argv.includes('-v');

// ANSI colors
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  dim: '\x1b[2m'
};

interface Fixture {
  name: string;
  hook: string;
  cases: TestCase[];
}

interface TestCase {
  name: string;
  setup?: Record<string, any>;
  input: any;
  expected: any;
}

interface TestResult {
  name: string;
  passed: boolean;
  errors: string[];
  result: {
    exitCode: number | null;
    stdout: string;
    stderr: string;
  };
}

interface FixtureResults {
  name: string;
  hook: string;
  passed: number;
  failed: number;
  cases: TestResult[];
}

/**
 * Load all fixture files from fixtures directory
 */
function loadFixtures(): Fixture[] {
  const fixtures: Fixture[] = [];

  if (!fs.existsSync(FIXTURES_DIR)) {
    console.error(`Fixtures directory not found: ${FIXTURES_DIR}`);
    process.exit(1);
  }

  const files = fs.readdirSync(FIXTURES_DIR).filter(f => f.endsWith('.json'));

  for (const file of files) {
    try {
      const content = fs.readFileSync(path.join(FIXTURES_DIR, file), 'utf8');
      const fixture = JSON.parse(content);
      fixtures.push({
        name: file.replace('.json', ''),
        ...fixture
      });
    } catch (e) {
      console.error(`Failed to load fixture ${file}: ${(e as Error).message}`);
    }
  }

  return fixtures;
}

/**
 * Run a single test case
 */
function runTest(testCase: TestCase, hookPath: string): TestResult {
  // Clear state before each test
  clearTestState();

  // Setup state if provided
  if (testCase.setup && Object.keys(testCase.setup).length > 0) {
    setupTestState(testCase.setup);
  }

  // Run hook with v2 engine
  const result = runCliHook(hookPath, testCase.input, {
    env: { TAMDOMA_ENFORCEMENT_ENGINE: 'v2' }
  });

  // Check expectations
  const match = matchExpected(result, testCase.expected);

  return {
    name: testCase.name,
    passed: match.passed,
    errors: match.errors,
    result: {
      exitCode: result.exitCode,
      stdout: result.stdout.slice(0, 500),
      stderr: result.stderr.slice(0, 200)
    }
  };
}

/**
 * Run all tests for a fixture
 */
function runFixture(fixture: Fixture): FixtureResults {
  const results: FixtureResults = {
    name: fixture.name,
    hook: fixture.hook,
    passed: 0,
    failed: 0,
    cases: []
  };

  for (const testCase of fixture.cases) {
    const result = runTest(testCase, fixture.hook);
    results.cases.push(result);

    if (result.passed) {
      results.passed++;
    } else {
      results.failed++;
    }
  }

  return results;
}

/**
 * Print test results
 */
function printResults(results: FixtureResults): void {
  const icon = results.failed === 0 ? colors.green + '✓' : colors.red + '✗';
  console.log(`\n${icon} ${results.name}${colors.reset} (${results.hook})`);

  for (const testCase of results.cases) {
    if (testCase.passed) {
      if (VERBOSE) {
        console.log(`  ${colors.green}✓${colors.reset} ${testCase.name}`);
      }
    } else {
      console.log(`  ${colors.red}✗${colors.reset} ${testCase.name}`);
      for (const error of testCase.errors) {
        console.log(`    ${colors.dim}→ ${error}${colors.reset}`);
      }
      if (VERBOSE && testCase.result.stderr) {
        console.log(`    ${colors.dim}stderr: ${testCase.result.stderr.slice(0, 100)}${colors.reset}`);
      }
    }
  }
}

/**
 * Main test runner
 */
async function main(): Promise<void> {
  console.log('Enforcement Fixture Tests');
  console.log('=========================');
  console.log(`Engine: v2`);
  console.log(`Verbose: ${VERBOSE}`);
  console.log('');

  // Backup existing state
  const hadState = backupHookState();
  if (hadState) {
    console.log(`${colors.dim}Backed up existing hook state${colors.reset}`);
  }

  try {
    const fixtures = loadFixtures();
    console.log(`Loaded ${fixtures.length} fixture files`);

    let totalPassed = 0;
    let totalFailed = 0;

    for (const fixture of fixtures) {
      const results = runFixture(fixture);
      printResults(results);

      totalPassed += results.passed;
      totalFailed += results.failed;
    }

    console.log('\n' + '='.repeat(40));
    const statusColor = totalFailed === 0 ? colors.green : colors.red;
    console.log(`${statusColor}Tests: ${totalPassed} passed, ${totalFailed} failed${colors.reset}`);

    // Exit with error if any tests failed
    process.exitCode = totalFailed > 0 ? 1 : 0;

  } finally {
    // Always restore original state
    clearTestState();
    restoreHookState();
    if (hadState) {
      console.log(`${colors.dim}Restored original hook state${colors.reset}`);
    }
    process.chdir(originalCwd);
    if (originalProjectDir === undefined) {
      delete process.env.CLAUDE_PROJECT_DIR;
    } else {
      process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
    }
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
  }
}

// Run if called directly
if (require.main === module) {
  main().catch(e => {
    console.error(`Test runner error: ${(e as Error).message}`);
    process.exit(1);
  });
}

export { loadFixtures, runTest, runFixture };
