/**
 * GIT SIGNAL QUEUE (FIFO)
 *
 * Hooks enqueue signals into git_queue[] in .hook-state.json.
 * The git-executor drains the queue and runs git commands.
 *
 * Uses existing file locking from hook-state.ts for concurrent safety.
 */

import * as crypto from 'crypto';
import { readHookState, writeHookState } from './hook-state';
import { loadGitConfig } from './git-config';

// ============================================================================
// Types
// ============================================================================

export type GitSignalAction = 'branch' | 'commit' | 'merge';

export interface GitSignal {
  id: string;
  action: GitSignalAction;
  phase?: string;
  skill?: string;
  blueprint?: string;
  deliverable_paths?: string[];
  log_path?: string;
  createdAt: string;
}

export interface GitCommit {
  sha: string;
  phase?: string;
  skill?: string;
  message: string;
  timestamp: string;
}

export interface GitState {
  active_branch: string;
  base_branch: string;
  created_at: string;
  mode: 'blueprint' | 'direct';
  blueprint?: string;
  commits: GitCommit[];
  status: 'active' | 'merging' | 'merged' | 'conflict';
}

// ============================================================================
// Queue Operations
// ============================================================================

/**
 * Enqueue a git signal into the FIFO queue.
 */
export function enqueueGitSignal(signal: Omit<GitSignal, 'id' | 'createdAt'>): void {
  const state = readHookState(true);
  if (!state.git_queue) {
    state.git_queue = [];
  }

  const fullSignal: GitSignal = {
    ...signal,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString()
  };

  (state.git_queue as GitSignal[]).push(fullSignal);
  writeHookState(state);
}

/**
 * Dequeue the next git signal from the FIFO queue.
 * Returns undefined if queue is empty.
 */
export function dequeueGitSignal(): GitSignal | undefined {
  const state = readHookState(true);
  const queue = state.git_queue as GitSignal[] | undefined;

  if (!queue || queue.length === 0) {
    return undefined;
  }

  const signal = queue.shift();
  state.git_queue = queue;
  writeHookState(state);
  return signal;
}

/**
 * Peek at the first signal without consuming.
 */
export function peekGitSignal(): GitSignal | undefined {
  const state = readHookState();
  const queue = (state.git_queue as GitSignal[] | undefined) || [];
  return queue.length > 0 ? queue[0] : undefined;
}

/**
 * Peek at the current queue without consuming.
 */
export function peekGitQueue(): GitSignal[] {
  const state = readHookState();
  return (state.git_queue as GitSignal[] | undefined) || [];
}

/**
 * Remove a specific signal by ID after successful execution.
 * Used by the peek-then-remove pattern so signals survive executor crashes.
 */
export function removeGitSignal(signalId: string): boolean {
  const state = readHookState(true);
  const queue = state.git_queue as GitSignal[] | undefined;

  if (!queue || queue.length === 0) {
    return false;
  }

  const idx = queue.findIndex(s => s.id === signalId);
  if (idx === -1) {
    return false;
  }

  queue.splice(idx, 1);
  state.git_queue = queue;
  writeHookState(state);
  return true;
}

// ============================================================================
// Shared Emitter
// ============================================================================

/**
 * Shared emitter for git commit signals.
 * Used by posttool-task, posttool-skill, and resolveCheckpointGate
 * to avoid code divergence.
 */
export function emitGitCommitSignal(opts: {
  phase?: string;
  skill?: string;
  blueprint?: string;
  logPath?: string;
}): void {
  const config = loadGitConfig();
  if (!config.enabled) return;

  // Check granular config
  if (opts.phase && !config.commit_on_phase_complete) return;
  if (!opts.phase && opts.skill && !config.commit_on_task_complete) return;

  enqueueGitSignal({
    action: 'commit',
    phase: opts.phase,
    skill: opts.skill,
    blueprint: opts.blueprint,
    log_path: opts.logPath
  });
}

// ============================================================================
// Git State Helpers
// ============================================================================

/**
 * Read git_state from hook state.
 */
export function getGitState(): GitState | undefined {
  const state = readHookState();
  return state.git_state as GitState | undefined;
}

/**
 * Write git_state to hook state.
 */
export function setGitState(gitState: GitState): void {
  const state = readHookState(true);
  state.git_state = gitState;
  writeHookState(state);
}

/**
 * Clear git_state from hook state.
 */
export function clearGitState(): void {
  const state = readHookState(true);
  delete state.git_state;
  writeHookState(state);
}
