#!/usr/bin/env bun
/**
 * GIT EXECUTOR — CLI Queue Driver
 *
 * Standalone script that drains the git_queue[] FIFO from .hook-state.json
 * and executes git operations. Spawned by posttool-git-executor.ts.
 *
 * Exit codes:
 * - 0: success (or empty queue, or disabled)
 * - 1: failure during execution
 */

import * as fs from 'fs';
import * as path from 'path';
import { loadGitConfig } from '../../hooks/infrastructure/git-config';
import { dequeueGitSignal, peekGitSignal, removeGitSignal, getGitState, setGitState } from '../../hooks/infrastructure/git-signals';
import type { GitSignal, GitState } from '../../hooks/infrastructure/git-signals';
import {
  gitCurrentBranch, gitBranchExists, gitCreateBranch, gitSwitchBranch,
  gitTrackedChanges, gitStageFiles, gitCommit,
  gitMerge, gitMergeAbort, gitDeleteBranch
} from '../../hooks/infrastructure/git-ops';
import {
  buildBranchName, buildPhaseCommitMessage, buildTaskCommitMessage,
  buildMergeCommitMessage, extractLogSummary
} from '../../hooks/infrastructure/git-messages';
import { resolveInRepo } from '../../hooks/infrastructure/paths';
import { readHookState, writeHookState } from '../../hooks/infrastructure/hook-state';

// ============================================================================
// File Filters
// ============================================================================

const BLOCKLIST_PATTERNS: RegExp[] = [
  /^\.spec\//,
  /^\.temp\//,
  /^\.claude\/\.env$/,
  /\.token$/,
  /^node_modules\//,
  /\.hook-state\.json/,
  /\.lock$/,
  /\.bak$/,
  /\.tmp$/,
];

function isEligibleFile(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');
  return !BLOCKLIST_PATTERNS.some(pat => pat.test(normalized));
}

// ============================================================================
// Git Log Appender
// ============================================================================

const GIT_LOG_PATH = '.spec/orchestrator/git-log.md';

function appendGitLog(entry: string): void {
  try {
    const logPath = resolveInRepo(GIT_LOG_PATH);
    const dir = path.dirname(logPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const timestamp = new Date().toISOString();
    const line = `- ${timestamp}: ${entry}\n`;

    fs.appendFileSync(logPath, line);
  } catch (e) {
    // Non-fatal
    console.log(`[git-executor] Warning: Could not append to git log: ${(e as Error).message}`);
  }
}

// ============================================================================
// Signal Executors
// ============================================================================

function executeBranch(signal: GitSignal): boolean {
  const gitState = getGitState();

  // If already on a feature branch matching the expected name, skip (resume)
  if (gitState && gitState.status === 'active') {
    const current = gitCurrentBranch();
    if (current.ok && current.value === gitState.active_branch) {
      console.log(`[git-executor] Already on branch ${gitState.active_branch}, skipping`);
      appendGitLog(`branch: already on ${gitState.active_branch} (resumed)`);
      return true;
    }
  }

  // Note: we don't check for dirty working tree before creating a branch.
  // git checkout -b works fine with uncommitted changes — they carry to the new branch.
  // Framework state files (.spec/, .hook-state.json) are always present and would
  // incorrectly block branch creation.

  // Determine base branch
  const currentBranch = gitCurrentBranch();
  if (!currentBranch.ok) {
    console.log(`[git-executor] Error: could not determine current branch: ${currentBranch.error}`);
    return false;
  }
  const baseBranch = currentBranch.value!;

  // Build branch name
  const mode = signal.blueprint ? 'blueprint' : 'direct';
  const branchName = buildBranchName({
    mode: mode as 'blueprint' | 'direct',
    blueprint: signal.blueprint,
    skill: signal.skill
  });

  // Create branch (or switch if it already exists)
  if (gitBranchExists(branchName)) {
    const switchResult = gitSwitchBranch(branchName);
    if (!switchResult.ok) {
      console.log(`[git-executor] Error: could not switch to existing branch ${branchName}: ${switchResult.error}`);
      return false;
    }
    console.log(`[git-executor] Switched to existing branch ${branchName}`);
  } else {
    const createResult = gitCreateBranch(branchName);
    if (!createResult.ok) {
      console.log(`[git-executor] Error: could not create branch ${branchName}: ${createResult.error}`);
      return false;
    }
    console.log(`[git-executor] Created branch ${branchName}`);
  }

  // Set git state
  const newState: GitState = {
    active_branch: branchName,
    base_branch: baseBranch,
    created_at: new Date().toISOString(),
    mode: mode as 'blueprint' | 'direct',
    blueprint: signal.blueprint,
    commits: [],
    status: 'active'
  };
  setGitState(newState);

  appendGitLog(`branch: created ${branchName} from ${baseBranch}`);
  return true;
}

function executeCommit(signal: GitSignal): boolean {
  const gitState = getGitState();

  // Verify we're on a feature branch
  const currentBranch = gitCurrentBranch();
  if (!currentBranch.ok) {
    console.log(`[git-executor] Error: could not determine current branch: ${currentBranch.error}`);
    return false;
  }

  // Don't commit directly on main/master
  const branch = currentBranch.value!;
  if (branch === 'main' || branch === 'master') {
    console.log('[git-executor] Warning: on main/master, skipping commit');
    appendGitLog('commit: skipped (on main/master)');
    return true;
  }

  // Get changed files
  const allChanges = gitTrackedChanges();
  let eligible = allChanges.filter(isEligibleFile);

  // Scope to deliverable_paths if the signal provides them
  if (signal.deliverable_paths && signal.deliverable_paths.length > 0) {
    const deliverables = new Set(signal.deliverable_paths.map(p => p.replace(/\\/g, '/')));
    const scoped = eligible.filter(f => {
      const normalized = f.replace(/\\/g, '/');
      return deliverables.has(normalized) || Array.from(deliverables).some(d => normalized.startsWith(d + '/'));
    });
    if (scoped.length > 0) {
      eligible = scoped;
    }
    // If no scoped files match actual changes, fall back to all eligible
  }

  if (eligible.length === 0) {
    console.log('[git-executor] Nothing to commit (no eligible changes)');
    appendGitLog('commit: skipped (no eligible changes)');
    return true;
  }

  // Stage eligible files
  const stageResult = gitStageFiles(eligible);
  if (!stageResult.ok) {
    console.log(`[git-executor] Error staging files: ${stageResult.error}`);
    return false;
  }

  // Build commit message
  const config = loadGitConfig();
  let message: string;

  if (signal.phase && gitState?.blueprint) {
    // Phase commit in blueprint mode
    const phaseCount = gitState.commits.length + 1;
    message = buildPhaseCommitMessage({
      phase: signal.phase,
      total: phaseCount, // We don't know total phases, use commit count as approximation
      phaseIndex: phaseCount - 1,
      blueprint: gitState.blueprint,
      skill: signal.skill || 'unknown',
      coAuthor: config.co_author
    });
  } else {
    // Direct-execution commit
    let summary: string | undefined;
    if (signal.log_path) {
      try {
        const logFullPath = resolveInRepo(signal.log_path);
        if (fs.existsSync(logFullPath)) {
          const logContent = fs.readFileSync(logFullPath, 'utf8');
          summary = extractLogSummary(logContent);
        }
      } catch {}
    }

    message = buildTaskCommitMessage({
      skill: signal.skill || 'unknown',
      summary,
      coAuthor: config.co_author
    });
  }

  // Commit
  const commitResult = gitCommit(message);
  if (!commitResult.ok) {
    console.log(`[git-executor] Error committing: ${commitResult.error}`);
    return false;
  }

  const sha = commitResult.value!;
  console.log(`[git-executor] Committed ${sha.slice(0, 7)}: ${message.split('\n')[0]}`);

  // Update git state
  if (gitState) {
    gitState.commits.push({
      sha,
      phase: signal.phase,
      skill: signal.skill,
      message: message.split('\n')[0],
      timestamp: new Date().toISOString()
    });
    setGitState(gitState);
  }

  appendGitLog(`commit: ${sha.slice(0, 7)} ${message.split('\n')[0]}`);
  return true;
}

function executeMerge(signal: GitSignal): boolean {
  const gitState = getGitState();

  if (!gitState || !gitState.active_branch || !gitState.base_branch) {
    console.log('[git-executor] Warning: no active git state for merge, skipping');
    appendGitLog('merge: skipped (no active git state)');
    return true;
  }

  const config = loadGitConfig();

  // Enforce merge config flags
  if (gitState.mode === 'blueprint' && !config.merge_on_blueprint_complete) {
    console.log('[git-executor] merge_on_blueprint_complete is disabled, skipping merge');
    appendGitLog('merge: skipped (merge_on_blueprint_complete disabled)');
    return true;
  }
  if (gitState.mode === 'direct' && !config.merge_on_task_complete) {
    console.log('[git-executor] merge_on_task_complete is disabled, skipping merge');
    appendGitLog('merge: skipped (merge_on_task_complete disabled)');
    return true;
  }

  const sourceBranch = gitState.active_branch;
  const targetBranch = gitState.base_branch;

  // Update status
  gitState.status = 'merging';
  setGitState(gitState);

  // Perform merge
  const mergeResult = gitMerge(sourceBranch, targetBranch);

  if (mergeResult.success) {
    console.log(`[git-executor] Merged ${sourceBranch} into ${targetBranch}`);

    // Delete branch if configured
    if (config.delete_branch_after_merge) {
      const deleteResult = gitDeleteBranch(sourceBranch);
      if (deleteResult.ok) {
        console.log(`[git-executor] Deleted branch ${sourceBranch}`);
      } else {
        console.log(`[git-executor] Warning: could not delete branch ${sourceBranch}: ${deleteResult.error}`);
      }
    }

    // Update state
    gitState.status = 'merged';
    setGitState(gitState);

    appendGitLog(`merge: ${sourceBranch} -> ${targetBranch} (${gitState.commits.length} commits)`);
    return true;
  }

  if (mergeResult.conflict) {
    console.log(`[git-executor] Merge conflict detected, aborting merge`);
    gitMergeAbort();

    // Switch back to feature branch
    gitSwitchBranch(sourceBranch);

    gitState.status = 'conflict';
    setGitState(gitState);

    // Add notice to hook-state
    const hookState = readHookState(true);
    hookState.notices = hookState.notices || {};
    hookState.notices['git-merge-conflict'] = {
      last: Date.now(),
      count: (hookState.notices['git-merge-conflict']?.count || 0) + 1
    };
    writeHookState(hookState);

    appendGitLog(`merge: CONFLICT ${sourceBranch} -> ${targetBranch} (aborted)`);
    return false;
  }

  // Other merge failure
  console.log(`[git-executor] Merge failed: ${mergeResult.error}`);
  gitState.status = 'conflict';
  setGitState(gitState);

  appendGitLog(`merge: FAILED ${sourceBranch} -> ${targetBranch}: ${mergeResult.error}`);
  return false;
}

// ============================================================================
// Main Loop
// ============================================================================

export function drainQueue(): { processed: number; failures: number } {
  if (!peekGitSignal()) {
    return { processed: 0, failures: 0 };
  }

  const config = loadGitConfig();
  if (!config.enabled) {
    let discarded = 0;
    while (dequeueGitSignal() !== undefined) {
      discarded++;
    }
    if (discarded > 0) {
      console.log(`[git-executor] Automation disabled, discarded ${discarded} signals`);
    }
    return { processed: 0, failures: 0 };
  }

  let processed = 0;
  let failures = 0;

  // Peek-then-remove pattern: signals survive executor crashes.
  // We peek at the head, execute it, and only remove on success.
  // On failure, the signal stays in the queue for retry on next run.
  while (true) {
    const signal = peekGitSignal();
    if (!signal) break;

    let success = false;

    switch (signal.action) {
      case 'branch':
        success = executeBranch(signal);
        break;
      case 'commit':
        success = executeCommit(signal);
        break;
      case 'merge':
        success = executeMerge(signal);
        break;
      default:
        // Statically unreachable, but a corrupt queue entry can carry an
        // out-of-contract action at runtime; log it and continue so the
        // signal is removed from the queue instead of blocking the drain.
        console.log(`[git-executor] Unknown action: ${(signal as { action: string }).action}`);
        success = true; // Don't block on unknown actions
    }

    if (success) {
      // Only remove after successful execution
      removeGitSignal(signal.id);
    } else {
      // On failure, stop processing — leave signal in queue for retry
      failures++;
      break;
    }

    processed++;
  }

  if (processed > 0) {
    console.log(`[git-executor] Processed ${processed} signals (${failures} failures)`);
  }

  return { processed, failures };
}

function main(): void {
  const result = drainQueue();
  process.exit(result.failures > 0 ? 1 : 0);
}

if (require.main === module) {
  main();
}

export { main, executeBranch, executeCommit, executeMerge, isEligibleFile };
