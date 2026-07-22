#!/usr/bin/env bun
/**
 * POSTTOOL GIT EXECUTOR HOOK (PostToolUse)
 *
 * Fires after Agent and Skill tool uses. Checks if the git signal queue
 * has pending signals and spawns the git-executor CLI driver to drain them.
 *
 * Fast path: if queue empty or automation disabled, exits in <10ms.
 */

import { spawnSync } from 'child_process';
import { peekGitQueue } from '../infrastructure/git-signals';
import { loadGitConfig } from '../infrastructure/git-config';
import { resolveInRepo } from '../infrastructure/paths';
import { readHookStdinJson, exitAllow } from '../infrastructure/hook-logger';

async function main(): Promise<void> {
  // Read stdin (required by hook protocol) but we don't need the data
  await readHookStdinJson();

  try {
    // Fast path: check queue first (cheapest check)
    const queue = peekGitQueue();
    if (queue.length === 0) {
      exitAllow();
    }

    // Check config
    const config = loadGitConfig();
    if (!config.enabled) {
      exitAllow();
    }

    // Queue non-empty and enabled — spawn executor
    const bunPath = process.env.BUN_PATH || 'bun';
    const executorPath = resolveInRepo('.claude/workflow/scripts/git-executor.ts');

    const result = spawnSync(bunPath, [executorPath], {
      cwd: resolveInRepo('.'),
      stdio: 'pipe',
      timeout: 30_000,
      shell: false
    });

    if (result.status !== 0) {
      const stderr = result.stderr?.toString().trim() || '';
      const stdout = result.stdout?.toString().trim() || '';
      console.log(`[posttool-git-executor] Executor exited ${result.status}: ${stderr || stdout}`);
    }
  } catch (e) {
    // PostToolUse hooks should fail open
    console.log(`[posttool-git-executor] Warning: ${(e as Error).message}`);
  }

  exitAllow();
}

main();
