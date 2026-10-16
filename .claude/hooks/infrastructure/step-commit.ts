/**
 * STEP COMMITS — Scoped per-step git commits
 *
 * The only git-commit entry point. Commits exactly the files a verified step
 * froze as proven outputs at completion: short-timeout scoped git
 * primitives, content-drift holds, one mark per commitKey only after a fully
 * clean commit, no queue, no branching, no merging.
 */

import { loadGitConfig } from './git-config';
import { gitStatusPorcelain, gitStageFiles, gitCommitOnly, sanitizeCommitMessage } from './git-ops';
import type { GitResult } from './git-ops';
import { mutateHookStateStrict, readHookState } from './hook-state-core';
import { tryMarkStepCommitted } from './hook-state-tracking';
import { normalizeRepoRelative } from './paths';
import {
  applyOverlapHolds,
  classifyFrozen,
  isBlocklisted,
  isUnderRoots,
  literal,
  normalizeDeclared,
  sha256Artifact
} from './step-baseline';
import type { FrozenStepFile } from './hook-state-core';

export { captureStepBaseline, resolveStepOutputs } from './step-baseline';

export interface StepCommitArgs {
  blueprint: string | null;
  skill: string;
  step: string;
  index: number;
  total: number;
  // Frozen candidate list from freezeStepOutputs; the only candidacy source.
  files: FrozenStepFile[];
  // Declared roots whose ownership could not be proven (missing/errored
  // baseline or missing freeze). Changed paths under them hold, one per
  // path, carrying the caller's reason.
  unproven?: { roots: string[]; reason: string }[];
  commitKey: string;
}

export type StepCommitOutcome = 'committed' | 'held' | 'disabled' | 'duplicate' | 'nothing-changed' | 'git-failure';

export interface StepCommitHold {
  path: string;
  reason: string;
}

export interface StepCommitResult {
  outcome: StepCommitOutcome;
  committed: boolean;
  sha: string | null;
  holds: StepCommitHold[];
}

const GIT_TIMEOUT_MS = 2_000;
const LOCK_RETRY_ATTEMPTS = 3;
const LOCK_RETRY_SLEEP_MS = 150;

// ============================================================================
// Subject
// ============================================================================

/**
 * Commit subject: "<blueprint>: <step> done (<i>/<total>)" in blueprint mode,
 * "<skill>: done" in direct mode. Never a body, trailer, or Co-Authored-By.
 */
export function buildStepCommitSubject(blueprint: string | null, skill: string, step: string, i: number, total: number): string {
  return blueprint !== null
    ? `${blueprint}: ${step} done (${i}/${total})`
    : `${skill}: done`;
}

// ============================================================================
// Freeze
// ============================================================================

/**
 * Freeze the dispatch record's commit candidates at verified completion.
 * Re-runs git status -uall over the baseline roots, diffs against the
 * admission baseline, stamps overlap holds, and stores record.frozen.
 * Idempotent: a record with frozen set returns early; on failure sets
 * frozen_error and clears frozen. All git/file reads run outside the lock;
 * only the record write happens inside the strict mutation.
 */
export function freezeStepOutputs(windowKey: string): void {
  const record = readHookState(true).skill_dispatches?.[windowKey];
  if (record === undefined || record.frozen !== undefined) {
    return;
  }
  const baseline = record.baseline;
  if (baseline === undefined) {
    writeFrozenError(windowKey, 'baseline-missing');
    return;
  }
  if (baseline.error !== undefined) {
    writeFrozenError(windowKey, `baseline capture failed: ${baseline.error}`);
    return;
  }

  const status: GitResult<string | string[]> = baseline.roots.length === 0
    ? { ok: true, value: [] }
    : runWithLockRetry(() => gitStatusPorcelain(baseline.roots.map(literal)));
  if (!status.ok) {
    writeFrozenError(windowKey, status.error ?? 'git status failed');
    return;
  }
  const changed = ((status.value as string[] | undefined) ?? [])
    .map(normalizeRepoRelative)
    .filter(Boolean);
  const classified = classifyFrozen(baseline, changed, [], sha256Artifact);

  mutateHookStateStrict((state) => {
    const rec = state.skill_dispatches?.[windowKey];
    if (rec === undefined || rec.frozen !== undefined) {
      return;
    }
    rec.frozen = applyOverlapHolds(classified, rec.overlap_roots ?? []);
    delete rec.frozen_error;
  });
}

function writeFrozenError(windowKey: string, error: string): void {
  mutateHookStateStrict((state) => {
    const rec = state.skill_dispatches?.[windowKey];
    if (rec === undefined || rec.frozen !== undefined) {
      return;
    }
    rec.frozen_error = error;
    delete rec.frozen;
  });
}

// ============================================================================
// Commit Flow
// ============================================================================

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

// Retry a git command that fails on a competing index.lock; 3 total attempts.
function runWithLockRetry(run: () => GitResult<string | string[]>): GitResult<string | string[]> {
  let result = run();
  for (let attempt = 1; attempt < LOCK_RETRY_ATTEMPTS && !result.ok && result.error !== undefined && result.error.includes('index.lock'); attempt++) {
    sleepSync(LOCK_RETRY_SLEEP_MS);
    result = run();
  }
  return result;
}

function logGitFailure(args: string, result: GitResult<unknown>): void {
  const exit = result.exitCode === undefined ? 'unknown' : String(result.exitCode);
  console.error(`[step-commit] git ${args} failed exit ${exit}: ${result.error ?? ''}`);
}

function failure(outcome: StepCommitOutcome, holds: StepCommitHold[] = []): StepCommitResult {
  return { outcome, committed: false, sha: null, holds };
}

function pushHold(holds: StepCommitHold[], heldPaths: Set<string>, path: string, reason: string): void {
  if (heldPaths.has(path)) {
    return;
  }
  heldPaths.add(path);
  holds.push({ path, reason });
}

function printHolds(key: string, holds: StepCommitHold[], sha: string | null, subject: string | null): void {
  for (const hold of holds) {
    console.error(`[step-commit] ${key} held: ${hold.reason} — ${hold.path}`);
  }
  console.error(`[step-commit] ${key}: ${holds.length} held${sha === null ? ', nothing committed' : ', remainder committed'}`);
  if (sha !== null && subject !== null) {
    console.error(`[step-commit] committed ${sha.slice(0, 7)}: ${subject}`);
  }
}

/**
 * Commit the step's frozen outputs. Outcomes: disabled config → 'disabled';
 * commitKey already marked → 'duplicate'; holds present → 'held' (the proven
 * remainder still commits; the key is never marked); nothing to do →
 * 'nothing-changed'; any git failure → 'git-failure'; otherwise 'committed'.
 * Drift against the frozen hashes holds 'content drift'; changed paths under
 * unproven roots hold with the caller's reason; candidates already clean in
 * git status -uall are skipped (partial-commit survivors). Never throws.
 */
export function commitStepOutputs(args: StepCommitArgs): StepCommitResult {
  try {
    if (!loadGitConfig().enabled) {
      return failure('disabled');
    }
    if ((readHookState(true).step_commits ?? []).includes(args.commitKey)) {
      console.error(`[step-commit] ${args.commitKey} already committed, skipping`);
      return failure('duplicate');
    }

    const deduped = new Map<string, FrozenStepFile>();
    for (const file of args.files ?? []) {
      const normalized = normalizeRepoRelative(file.path);
      if (!normalized || isBlocklisted(normalized)) {
        continue;
      }
      deduped.set(normalized, { ...file, path: normalized });
    }

    const holds: StepCommitHold[] = [];
    const heldPaths = new Set<string>();
    const candidates: string[] = [];
    for (const file of deduped.values()) {
      if (file.state === 'hold') {
        pushHold(holds, heldPaths, file.path, file.reason ?? 'held');
        continue;
      }
      const current = sha256Artifact(file.path);
      if (file.sha256 === null) {
        if (current !== null) {
          pushHold(holds, heldPaths, file.path, 'content drift');
        } else {
          candidates.push(file.path);
        }
      } else if (current === null) {
        pushHold(holds, heldPaths, file.path, 'content drift (file deleted)');
      } else if (current !== file.sha256) {
        pushHold(holds, heldPaths, file.path, 'content drift');
      } else {
        candidates.push(file.path);
      }
    }

    // Unproven roots: changed paths under them hold with the caller's reason;
    // any surviving candidate under them is unproven and must not commit.
    const unprovenRoots: string[] = [];
    for (const unproven of args.unproven ?? []) {
      const roots = normalizeDeclared(unproven.roots);
      unprovenRoots.push(...roots);
      for (const root of roots) {
        const rootStatus = runWithLockRetry(() => gitStatusPorcelain([literal(root)]));
        if (!rootStatus.ok) {
          logGitFailure(`status --porcelain -- <unproven root ${root}>`, rootStatus);
          return failure('git-failure');
        }
        for (const p of (rootStatus.value as string[] | undefined) ?? []) {
          const rel = normalizeRepoRelative(p);
          if (rel && !isBlocklisted(rel)) {
            pushHold(holds, heldPaths, rel, unproven.reason);
          }
        }
      }
    }
    const remaining = candidates.filter(p => !heldPaths.has(p) && !isUnderRoots(p, unprovenRoots));

    if (remaining.length === 0 && holds.length === 0) {
      console.error(`[step-commit] ${args.commitKey} nothing changed, skipping`);
      return failure('nothing-changed');
    }
    if (remaining.length === 0) {
      printHolds(args.commitKey, holds, null, null);
      return failure('held', holds);
    }

    // Partial-commit survivors: files an earlier held attempt already
    // committed are clean in git status -uall and must not recommit.
    const status = runWithLockRetry(() => gitStatusPorcelain(remaining.map(literal)));
    if (!status.ok) {
      logGitFailure(`status --porcelain -- <${remaining.length} candidate paths>`, status);
      return failure('git-failure');
    }
    const changedSet = new Set(((status.value as string[] | undefined) ?? []).map(normalizeRepoRelative));
    const toCommit = remaining.filter(p => changedSet.has(p));

    if (toCommit.length === 0) {
      if (holds.length === 0) {
        console.error(`[step-commit] ${args.commitKey} nothing changed, skipping`);
        return failure('nothing-changed');
      }
      printHolds(args.commitKey, holds, null, null);
      return failure('held', holds);
    }

    const subject = sanitizeCommitMessage(
      buildStepCommitSubject(args.blueprint, args.skill, args.step, args.index, args.total));

    const add = runWithLockRetry(() => gitStageFiles(toCommit.map(literal), GIT_TIMEOUT_MS));
    if (!add.ok) {
      logGitFailure(`add -- <${toCommit.length} files>`, add);
      return failure('git-failure');
    }
    const commit = runWithLockRetry(() => gitCommitOnly(subject, toCommit.map(literal)));
    if (!commit.ok) {
      logGitFailure(`commit --only -m <subject> -- <${toCommit.length} files>`, commit);
      return failure('git-failure');
    }

    const sha = commit.value as string;
    if (holds.length > 0) {
      // A held attempt commits the proven remainder and never marks the key.
      printHolds(args.commitKey, holds, sha, subject);
      return { outcome: 'held', committed: true, sha, holds };
    }
    if (!tryMarkStepCommitted(args.commitKey)) {
      console.error(`[step-commit] ${args.commitKey} already committed, skipping`);
      return { outcome: 'duplicate', committed: true, sha, holds: [] };
    }
    console.error(`[step-commit] committed ${sha.slice(0, 7)}: ${subject}`);
    return { outcome: 'committed', committed: true, sha, holds: [] };
  } catch (e) {
    // State-lock or unexpected failure surfaces as an uncommitted step.
    console.error(`[step-commit] error: ${e instanceof Error ? e.message : String(e)}`);
    return failure('git-failure');
  }
}
