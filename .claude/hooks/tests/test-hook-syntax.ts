#!/usr/bin/env bun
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

import { execSync } from 'child_process';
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
  'pretool/pretool-task.ts',
  'pretool/pretool-read.ts',
  'pretool/pretool-bash-astro-init.ts',
  'pretool/pretool-skill.ts',     // CC2.x Skill tool enforcement
  'pretool/pretool-web-surface.ts',
  'posttool/posttool-task.ts',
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

interface Failure {
  file: string;
  test: string;
  error: string | undefined;
}

function testConfiguredHookScripts(): TestResult {
  try {
    const settingsPath = path.join(PROJECT_ROOT, '.claude', 'settings.json');
    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8')) as {
      hooks: Record<string, Array<{ hooks: Array<{ type: string; command?: string }> }>>;
    };
    const commands = Object.values(settings.hooks)
      .flatMap((entries) => entries)
      .flatMap((entry) => entry.hooks)
      .filter((hook) => hook.type === 'command' && hook.command)
      .map((hook) => hook.command!);
    const missing = commands.flatMap((command) => {
      const match = command.match(/\$CLAUDE_PROJECT_DIR[\\/]([^"']+\.ts)/);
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

/**
 * Run all tests
 */
function runTests(): void {
  console.log('Hook Syntax and Module Loading Tests');
  console.log('=====================================\n');

  let totalPassed = 0;
  let totalFailed = 0;
  const failures: Failure[] = [];

  for (const hookFile of CRITICAL_HOOKS) {
    console.log(`Testing: ${hookFile}`);

    // Test 1: Syntax
    const syntaxResult = testSyntax(hookFile);
    if (syntaxResult.passed) {
      console.log('  ✓ Syntax check passed');
    } else {
      console.log(`  ✗ Syntax check FAILED: ${syntaxResult.error}`);
      failures.push({ file: hookFile, test: 'syntax', error: syntaxResult.error });
    }

    // Test 2: Require
    const requireResult = testRequire(hookFile);
    if (requireResult.passed) {
      console.log(`  ✓ Module loads (exports: ${requireResult.exports?.join(', ') || 'n/a'})`);
    } else {
      console.log(`  ✗ Module load FAILED [${requireResult.errorType}]: ${requireResult.error}`);
      failures.push({ file: hookFile, test: 'require', error: requireResult.error });
    }

    // Test 3: Expected exports
    const exportsResult = testExports(hookFile);
    if (exportsResult.skipped) {
      console.log('  - Exports check skipped (no spec)');
    } else if (exportsResult.passed) {
      console.log('  ✓ Expected exports present');
    } else {
      console.log(`  ✗ Exports check FAILED: ${exportsResult.error}`);
      failures.push({ file: hookFile, test: 'exports', error: exportsResult.error });
    }

    // Count results
    if (syntaxResult.passed && requireResult.passed && (exportsResult.passed || exportsResult.skipped)) {
      totalPassed++;
    } else {
      totalFailed++;
    }

    console.log('');
  }

  const settingsResult = testConfiguredHookScripts();
  console.log('Testing: settings.json configured hook scripts');
  if (settingsResult.passed) {
    console.log(`  âœ“ All ${settingsResult.exports?.length ?? 0} configured command targets resolve`);
    totalPassed++;
  } else {
    console.log(`  âœ— Settings resolution FAILED: ${settingsResult.error}`);
    failures.push({ file: '.claude/settings.json', test: 'configured-script-resolution', error: settingsResult.error });
    totalFailed++;
  }
  console.log('');

  // Summary
  console.log('=====================================');
  console.log(`Results: ${totalPassed} passed, ${totalFailed} failed out of ${CRITICAL_HOOKS.length} hooks\n`);

  if (failures.length > 0) {
    console.log('Failures:');
    for (const f of failures) {
      console.log(`  - ${f.file} (${f.test}): ${f.error}`);
    }
    process.exit(1);
  }

  console.log('All hook tests passed!');
  process.exit(0);
}

// Run if executed directly
if (require.main === module) {
  runTests();
}

export { testSyntax, testRequire, testExports, testConfiguredHookScripts, CRITICAL_HOOKS };
