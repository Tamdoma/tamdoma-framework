/**
 * HOOK SYNTAX AND MODULE LOADING TEST
 *
 * H8: Tests both syntax validation (bun build) AND module loading (require()).
 * Source: 2025-12-18-hook-comment-syntax-review.md (lines 365-441)
 *
 * Why both tests matter:
 * - `bun build --no-bundle` catches syntax/parse errors
 * - `require()` catches both but may have side effects
 * - Together they provide comprehensive validation
 *
 * Run: bun .claude/hooks/tests/test-hook-syntax.ts
 */

import { expect, test } from 'bun:test';
import { execSync, spawnSync } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';

const HOOKS_ROOT = path.join(__dirname, '..');
const PROJECT_ROOT = path.join(HOOKS_ROOT, '..', '..');

// Hook files to test (critical hooks that should always load)
const CRITICAL_HOOKS: string[] = [
  'index.ts',
  'infrastructure/safe-require.ts',
  'infrastructure/hook-state.ts',
  'infrastructure/checksum-utils.ts',
  'infrastructure/skill-registry.ts',
  'infrastructure/verify-deliverables.ts',
  'infrastructure/ensure-spec-exists.ts',
  'validation/validate-orchestrator-work.ts',
  'validation/validate-placeholders.ts',
  'validation/validate-batch.ts',
  'validation/validate-yaml-frontmatter.ts',
  'validation/validate-mode-source.ts',
  'validation/validate-spec-path.ts',
  'validation/validate-state-transition.ts',
  'validation/validate-phase-sequence.ts',
  'validation/validate-tool-budget.ts',
  'validation/validate-body-blocks.ts',
  'validation/validate-paragraph-rhythm.ts',
  'validation/validate-section-contract.ts',
  'pretool/pretool-agent.ts',
  'pretool/pretool-read.ts',
  'pretool/pretool-bash-astro-init.ts',
  'pretool/pretool-skill.ts',     // CC2.x Skill tool enforcement
  'pretool/pretool-web-surface.ts',
  'posttool/posttool-agent.ts',
  'posttool/posttool-read.ts',
  'posttool/posttool-skill.ts',    // CC2.x Skill tool post-processing
  'posttool/posttool-git-executor.ts', // Git automation trigger
  'userprompt/userprompt-controls.ts',
  'infrastructure/git-config.ts',
  'infrastructure/git-signals.ts',
  'infrastructure/git-ops.ts',
  'infrastructure/git-messages.ts'
];

interface TestResult {
  passed: boolean;
  error?: string;
  errorType?: string;
  exports?: string[];
  skipped?: boolean;
}

/**
 * Test 1: Syntax validation via Bun transpiler
 * This catches syntax/parse errors in TypeScript source
 */
function testSyntax(filePath: string): TestResult {
  const absolutePath = path.join(HOOKS_ROOT, filePath);

  if (!fs.existsSync(absolutePath)) {
    return { passed: false, error: `File not found: ${absolutePath}` };
  }

  try {
    // Use Bun's transpiler to check syntax without writing output
    execSync(`bun -e "await Bun.build({ entrypoints: ['${absolutePath.replace(/\\/g, '/')}'], target: 'bun', write: false })"`, {
      encoding: 'utf8',
      stdio: 'pipe'
    });
    return { passed: true };
  } catch (error) {
    return {
      passed: false,
      error: (error as any).stderr || (error as Error).message
    };
  }
}

/**
 * Test 2: Module loading with require()
 * This catches reference errors and missing dependencies
 */
function testRequire(filePath: string): TestResult {
  const absolutePath = path.join(HOOKS_ROOT, filePath);

  if (!fs.existsSync(absolutePath)) {
    return { passed: false, error: `File not found: ${absolutePath}` };
  }

  try {
    // Clear cache to ensure fresh load
    delete require.cache[require.resolve(absolutePath)];
    const mod = require(absolutePath);

    // Basic validation - module should export something
    if (mod === null || mod === undefined) {
      return { passed: false, error: 'Module exports null/undefined' };
    }

    return { passed: true, exports: Object.keys(mod) };
  } catch (error) {
    return {
      passed: false,
      errorType: (error as Error).name,
      error: (error as Error).message
    };
  }
}

/**
 * Test 3: Verify expected exports
 * Ensures modules export the functions they should
 */
const EXPECTED_EXPORTS: Record<string, string[]> = {
  'index.ts': ['preWriteValidation', 'verifyDeliverables', 'generateExpectedPaths'],
  'infrastructure/safe-require.ts': ['safeRequire', 'safeRequireAll', 'validateModuleSyntax', 'ErrorTypes'],
  'infrastructure/hook-state.ts': ['updateToolCallCount', 'readHookState', 'writeHookState', 'setPendingLogRead', 'getPendingLogRead', 'invalidateCache', 'CACHE_TTL_MS'],
  'infrastructure/skill-registry.ts': ['getSkillRegistry', 'getSkillByName', 'findSkillFiles'],
  'validation/validate-placeholders.ts': ['validatePlaceholders', 'findPlaceholders'],
  'validation/validate-batch.ts': ['validateBatch', 'checkSingleFileSize']
};

function testExports(filePath: string): TestResult {
  const expected = EXPECTED_EXPORTS[filePath];
  if (!expected) {
    return { passed: true, skipped: true };
  }

  const absolutePath = path.join(HOOKS_ROOT, filePath);

  try {
    delete require.cache[require.resolve(absolutePath)];
    const mod = require(absolutePath);
    const actualExports = Object.keys(mod);

    const missing = expected.filter(e => !actualExports.includes(e));

    if (missing.length > 0) {
      return {
        passed: false,
        error: `Missing exports: ${missing.join(', ')}`
      };
    }

    return { passed: true, exports: actualExports };
  } catch (error) {
    return {
      passed: false,
      error: `Failed to load: ${(error as Error).message}`
    };
  }
}

// Entrypoint hooks call main() at module top level; requiring them runs the
// hook against the test process's stdin and exits the runner. They are loaded
// by spawning with a benign payload instead.
const ENTRYPOINT_HOOKS: ReadonlySet<string> = new Set([
  'pretool/pretool-agent.ts',
  'pretool/pretool-read.ts',
  'pretool/pretool-bash-astro-init.ts',
  'pretool/pretool-skill.ts',
  'pretool/pretool-web-surface.ts',
  'posttool/posttool-agent.ts',
  'posttool/posttool-read.ts',
  'posttool/posttool-skill.ts',
  'posttool/posttool-git-executor.ts',
  'userprompt/userprompt-controls.ts'
]);

const GENERIC_PAYLOAD = JSON.stringify({
  tool_name: 'Read',
  tool_input: { file_path: '/tmp/x' },
  tool_response: {},
  prompt: 'test'
});

function testEntrypoint(filePath: string): TestResult {
  const absolutePath = path.join(HOOKS_ROOT, filePath);

  if (!fs.existsSync(absolutePath)) {
    return { passed: false, error: `File not found: ${absolutePath}` };
  }

  const result = spawnSync('bun', [absolutePath], {
    input: GENERIC_PAYLOAD,
    encoding: 'utf8',
    timeout: 30000
  });

  if (result.status !== 0) {
    return { passed: false, error: `exit ${result.status}: ${result.stderr || result.stdout}` };
  }
  return { passed: true };
}

function testConfiguredHookScripts(): TestResult {
  try {
    const settingsPath = path.join(PROJECT_ROOT, '.claude', 'settings.json');
    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8')) as {
      hooks: Record<string, Array<{ hooks: Array<{ type: string; command?: string; args?: string[] }> }>>;
    };
    const commands = Object.values(settings.hooks)
      .flatMap((entries) => entries)
      .flatMap((entry) => entry.hooks)
      .filter((hook) => hook.type === 'command' && hook.command)
      .map((hook) => [hook.command!, ...(hook.args ?? [])].join(' '));
    const missing = commands.flatMap((command) => {
      const match = command.match(/\$\{?CLAUDE_PROJECT_DIR\}?[\\/]([^"']+\.ts)/);
      if (!match) return [`Unresolvable configured command: ${command}`];
      const resolved = path.join(PROJECT_ROOT, match[1].replace(/[\\/]/g, path.sep));
      return fs.existsSync(resolved) ? [] : [`Configured hook script missing: ${resolved}`];
    });
    return missing.length === 0
      ? { passed: true, exports: commands }
      : { passed: false, error: missing.join('\n') };
  } catch (error) {
    return { passed: false, error: (error as Error).message };
  }
}

for (const hookFile of CRITICAL_HOOKS) {
  test(`critical hook ${hookFile} passes syntax, require, and exports checks`, () => {
    const results = ENTRYPOINT_HOOKS.has(hookFile)
      ? [
          { name: 'syntax', result: testSyntax(hookFile) },
          { name: 'entrypoint', result: testEntrypoint(hookFile) }
        ]
      : [
          { name: 'syntax', result: testSyntax(hookFile) },
          { name: 'require', result: testRequire(hookFile) },
          { name: 'exports', result: testExports(hookFile) }
        ];
    const failures = results
      .filter(({ result }) => !result.passed && !result.skipped)
      .map(({ name, result }) => `${name}: ${result.error}`);
    expect(failures, `${hookFile} failures`).toEqual([]);
  }, { timeout: 120000 });
}

test('settings.json configured hook scripts resolve', () => {
  const result = testConfiguredHookScripts();
  expect(result.passed, result.error ?? 'configured hook scripts resolve').toBe(true);
});

export { testSyntax, testRequire, testExports, testEntrypoint, testConfiguredHookScripts, CRITICAL_HOOKS };
