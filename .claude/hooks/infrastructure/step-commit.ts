/**
 * STEP COMMITS — Scoped per-step git commits
 *
 * The only git-commit entry point. Commits exactly the files a verified step
 * froze as proven outputs at completion: short-timeout scoped git
 * primitives, content-drift holds, one mark per commitKey only after a fully
 * clean commit, no queue, no branching, no merging. At freeze time a
 * verified retry also claims the pages a completed same-key predecessor
 * attempt left behind, when the predecessor's work identity matches and its
 * terminal snapshot proves the bytes unchanged; every other claimed page
 * freezes as a hold naming the missing proof.
 */

import * as fs from 'fs';
import { loadGitConfig } from './git-config';
import { gitStatusPorcelain, gitStatusRawPaths, gitLsFilesTracked, gitStageFiles, gitCommitOnly, sanitizeCommitMessage } from './git-ops';
import type { GitResult } from './git-ops';
import { mutateHookStateStrict, readHookState } from './hook-state-core';
import { tryMarkStepCommitted } from './hook-state-tracking';
import { normalizeRepoRelative, resolveRepoPathField } from './paths';
import { parseHandoffFile } from './handoff';
import { canonicalJson } from './residue-triage';
import {
  applyOverlapHolds,
  classifyFrozen,
  isBlocklisted,
  isUnderRoots,
  literal,
  normalizeDeclared,
  resolveStepOutputs,
  sha256Artifact
} from './step-baseline';
import type { AttemptRecord, FrozenStepFile, HeldFileEntry, HookStateData, SkillDispatch, WorkIdentity } from './hook-state-core';

export { captureStepBaseline, resolveStepOutputs } from './step-baseline';

// ============================================================================
// Retry ownership
// ============================================================================

// Claimed pages of an attempt record: observed terminal outputs for
// snapshot-carrying attempts (declared pages that ended clean transfer
// nothing to claim); never-terminal or legacy attempts have no observed
// pages and claim only through their declared roots.
function attemptClaims(record: AttemptRecord): { pages: Set<string>; fromSnapshot: boolean } {
  const snapshot = record.terminal_snapshot;
  if (snapshot !== undefined && snapshot.error === undefined) {
    return { pages: new Set(Object.keys(snapshot.entries)), fromSnapshot: true };
  }
  return { pages: new Set(), fromSnapshot: false };
}

function attemptDeclaredRoots(record: AttemptRecord): string[] {
  if (record.baseline !== undefined) {
    return record.baseline.roots;
  }
  const handoff = parseHandoffFile(record.handoff_path)?.handoff ?? null;
  return resolveStepOutputs(handoff);
}

// Identity equality covers the seven ownership fields only; the stored
// handoff facts stay outside it so a pre-change record still matches a retry.
function sameIdentity(a: WorkIdentity | undefined, b: WorkIdentity | undefined): boolean {
  return a !== undefined && b !== undefined
    && a.skill === b.skill
    && a.handoff_path === b.handoff_path
    && a.blueprint === b.blueprint
    && canonicalJson(a.bindings) === canonicalJson(b.bindings)
    && a.phase === b.phase
    && a.phase_entered_at === b.phase_entered_at
    && canonicalJson(a.units) === canonicalJson(b.units);
}

// output_path (or path fallback) -> unit_id from the record's own handoff
// bytes, the same mapping resolveStepOutputs uses for its roots.
function pageUnitMap(handoffPath: string): Map<string, string> {
  const out = new Map<string, string>();
  const handoff = parseHandoffFile(handoffPath)?.handoff ?? null;
  const items = handoff !== null && typeof handoff === 'object' ? (handoff as { work?: { items?: unknown } }).work?.items : undefined;
  if (!Array.isArray(items)) {
    return out;
  }
  for (const item of items) {
    if (item === null || typeof item !== 'object') {
      continue;
    }
    const entry = item as { output_path?: unknown; path?: unknown; unit_id?: unknown };
    const page = typeof entry.output_path === 'string' && entry.output_path !== '' ? entry.output_path : entry.path;
    const unitId = typeof entry.unit_id === 'string' ? entry.unit_id : '';
    if (typeof page === 'string' && page !== '' && unitId !== '') {
      const normalized = normalizeRepoRelative(page);
      if (normalized) {
        out.set(normalized, unitId);
      }
    }
  }
  return out;
}

/**
 * Transfer decisions for the pages predecessor attempts of this window left
 * behind. A verified retry owns a predecessor page when exactly one attempt
 * claims it, that attempt's work identity equals the retry's, the page was
 * clean at the predecessor's admission, the retry's admission bytes match
 * the predecessor's terminal snapshot, the page sits under the retry's
 * declared roots, and the retry's verified units cover its work item. Every
 * other claimed page freezes as a hold naming the missing proof.
 */
function resolveRetryTransfers(state: HookStateData, record: SkillDispatch, changedSet: Set<string>): FrozenStepFile[] {
  const ars = Object.values(state.attempt_records ?? {})
    .filter((ar) => ar.dispatch_id === record.window_key)
    .map((ar) => ({
      record: ar,
      claim: attemptClaims(ar),
      roots: attemptDeclaredRoots(ar)
    }));
  if (ars.length === 0) {
    return [];
  }

  // Extra scan over claimant roots outside the retry's own: predecessor
  // pages the retry no longer declares are found here so their hold names
  // the gap instead of never being seen. A failed scan just narrows the set.
  const extraRoots = [...new Set(ars.flatMap((ar) => ar.roots))].filter((root) => !isUnderRoots(root, record.baseline?.roots ?? []));
  if (extraRoots.length > 0) {
    const extra = runWithLockRetry(() => gitStatusPorcelain(extraRoots.map(literal)));
    if (extra.ok) {
      for (const p of (extra.value as string[] | undefined) ?? []) {
        const rel = normalizeRepoRelative(p);
        if (rel && !isBlocklisted(rel)) {
          changedSet.add(rel);
        }
      }
    }
  }

  const candidates = new Set<string>(changedSet);
  for (const ar of ars) {
    for (const p of ar.claim.pages) {
      candidates.add(p);
    }
  }

  const units = record.verified_units ?? [];
  const pageUnits = pageUnitMap(record.handoff_path);
  const baselineEntries = record.baseline?.entries ?? {};
  const retryRoots = record.baseline?.roots ?? [];

  const decided: FrozenStepFile[] = [];
  for (const p of [...candidates].sort()) {
    const claimedBy = ars.filter((ar) =>
      ar.claim.pages.has(p) || (!ar.claim.fromSnapshot && isUnderRoots(p, ar.roots) && changedSet.has(p)));
    if (claimedBy.length === 0) {
      continue;
    }
    if (claimedBy.length > 1) {
      decided.push({ path: p, sha256: null, state: 'hold', reason: 'claimed by multiple attempts' });
      continue;
    }
    const claimant = claimedBy[0].record;
    const snapshot = claimant.terminal_snapshot;
    if (snapshot === undefined || snapshot.error !== undefined || claimant.work_identity === undefined) {
      decided.push({ path: p, sha256: null, state: 'hold', reason: 'predecessor has no terminal snapshot' });
      continue;
    }
    if (!sameIdentity(record.work_identity, claimant.work_identity)) {
      decided.push({ path: p, sha256: null, state: 'hold', reason: 'claimed by an attempt with different work identity' });
      continue;
    }
    if (claimant.baseline === undefined || claimant.baseline.error !== undefined) {
      decided.push({ path: p, sha256: null, state: 'hold', reason: 'predecessor admission baseline missing or failed' });
      continue;
    }
    if (claimant.baseline.entries[p] !== undefined) {
      decided.push({ path: p, sha256: null, state: 'hold', reason: 'page not clean at predecessor admission' });
      continue;
    }
    const snapshotSha = snapshot.entries[p];
    // Admission bytes for a page inside the retry's own roots come from its
    // baseline; an absent entry means clean-tracked or missing at admission,
    // which matches only when the bytes never moved (current == snapshot).
    const baselineEntry = baselineEntries[p];
    const admissionSha = baselineEntry === undefined ? sha256Artifact(p) : baselineEntry.sha256;
    if (admissionSha !== snapshotSha) {
      decided.push({ path: p, sha256: null, state: 'hold', reason: 'changed since predecessor terminal snapshot' });
      continue;
    }
    if (!isUnderRoots(p, retryRoots)) {
      decided.push({ path: p, sha256: null, state: 'hold', reason: 'outside the retry declared outputs' });
      continue;
    }
    const unitId = pageUnits.get(p);
    if (unitId === undefined || !units.includes(unitId)) {
      decided.push({ path: p, sha256: null, state: 'hold', reason: 'not covered by the retry verified result' });
      continue;
    }
    decided.push({ path: p, sha256: sha256Artifact(p), state: 'commit' });
  }
  return decided;
}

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
 * Re-runs git status -uall over the baseline roots plus any extra scan
 * roots the completion supplies, diffs against the
 * admission baseline, stamps overlap holds, and stores record.frozen.
 * Idempotent: a record with frozen set returns early; on failure sets
 * frozen_error and clears frozen. All git/file reads run outside the lock;
 * only the record write happens inside the strict mutation.
 */
export function freezeStepOutputs(windowKey: string, extraScanRoots: string[] = []): void {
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

  // The scan widens beyond the admission roots with completion-time roots
  // (the verified units' log-declared outputs): package files a unit wrote
  // beside its work-item path are otherwise invisible to the baseline diff.
  const scanRoots = [...new Set([...baseline.roots, ...normalizeDeclared(extraScanRoots)])];
  const status: GitResult<string | string[]> = scanRoots.length === 0
    ? { ok: true, value: [] }
    : runWithLockRetry(() => gitStatusPorcelain(scanRoots.map(literal)));
  if (!status.ok) {
    writeFrozenError(windowKey, status.error ?? 'git status failed');
    return;
  }
  const changed = ((status.value as string[] | undefined) ?? [])
    .map(normalizeRepoRelative)
    .filter(Boolean);
  const classified = classifyFrozen(baseline, changed, [], sha256Artifact);

  // Retry-ownership transfers read attempt records and run their own git
  // scan, all outside the lock; the mutation merges and overlaps last.
  const transfers = resolveRetryTransfers(readHookState(true), record, new Set(changed));

  mutateHookStateStrict((state) => {
    const rec = state.skill_dispatches?.[windowKey];
    if (rec === undefined || rec.frozen !== undefined) {
      return;
    }
    const merged = classified.slice();
    for (const file of transfers) {
      const at = merged.findIndex((existing) => existing.path === file.path);
      if (at === -1) {
        merged.push(file);
      } else {
        merged[at] = file;
      }
    }
    rec.frozen = applyOverlapHolds(merged, rec.overlap_roots ?? []);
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
function runWithLockRetry<T>(run: () => GitResult<T>): GitResult<T> {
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

// ============================================================================
// Held file list
// ============================================================================

export interface HeldEntryInput {
  path: string;
  kind: 'file' | 'root';
  reason: string;
  step: string;
  skill: string;
  commit_key: string;
}

/**
 * Pure held_files transform: normalizes each input path (empty and
 * blocklisted dropped), creates state.held_files lazily, and never deletes
 * entries — pruning is reader-only. A new path inserts stamped at write
 * time; an existing path rewrites reason/step/skill/commit_key and keeps
 * its first held_at when replace is true, and is skipped when false.
 */
export function applyHeldFiles(state: HookStateData, entries: HeldEntryInput[], replace: boolean): void {
  const heldAt = Date.now();
  for (const entry of entries) {
    const path = normalizeRepoRelative(entry.path);
    if (!path || isBlocklisted(path)) {
      continue;
    }
    if (state.held_files === undefined) {
      state.held_files = {};
    }
    const held = state.held_files;
    const existing = held[path];
    if (existing === undefined) {
      held[path] = {
        kind: entry.kind,
        reason: entry.reason,
        step: entry.step,
        skill: entry.skill,
        commit_key: entry.commit_key,
        held_at: heldAt
      };
      continue;
    }
    if (replace) {
      existing.reason = entry.reason;
      existing.step = entry.step;
      existing.skill = entry.skill;
      existing.commit_key = entry.commit_key;
    }
  }
}

// The commit funnel's held-list write: frozen holds become file entries,
// unproven roots become root entries carrying the caller's reason as-is.
function recordHeldFiles(args: {
  step: string;
  skill: string;
  commitKey: string;
  holds: StepCommitHold[];
  unprovenRoots: { roots: string[]; reason: string }[];
}): void {
  const entries: HeldEntryInput[] = [];
  for (const hold of args.holds) {
    entries.push({ path: hold.path, kind: 'file', reason: hold.reason, step: args.step, skill: args.skill, commit_key: args.commitKey });
  }
  for (const unproven of args.unprovenRoots) {
    for (const root of unproven.roots) {
      entries.push({ path: root, kind: 'root', reason: unproven.reason, step: args.step, skill: args.skill, commit_key: args.commitKey });
    }
  }
  mutateHookStateStrict((state) => {
    applyHeldFiles(state, entries, true);
  });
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
  // Disabled returns above the try so its early exit never reaches the
  // finally write; it keeps its own catch to preserve never-throws.
  try {
    if (!loadGitConfig().enabled) {
      return failure('disabled');
    }
  } catch (e) {
    console.error(`[step-commit] error: ${e instanceof Error ? e.message : String(e)}`);
    return failure('git-failure');
  }

  const holds: StepCommitHold[] = [];
  const heldPaths = new Set<string>();
  // Normalized unproven roots to record as 'root' entries: the caller's
  // reason as-is, or the enumeration-failure reason for a failed status.
  const pendingRoots: { roots: string[]; reason: string }[] = [];

  try {
    if ((readHookState(true).step_commits ?? []).includes(args.commitKey)) {
      console.error(`[step-commit] ${args.commitKey} already committed, skipping`);
      return failure('duplicate');
    }

    pendingRoots.push(...(args.unproven ?? []).map(source => ({
      roots: normalizeDeclared(source.roots),
      reason: source.reason
    })));

    const deduped = new Map<string, FrozenStepFile>();
    for (const file of args.files ?? []) {
      const normalized = normalizeRepoRelative(file.path);
      if (!normalized || isBlocklisted(normalized)) {
        continue;
      }
      deduped.set(normalized, { ...file, path: normalized });
    }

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
    for (const unproven of pendingRoots) {
      const roots = unproven.roots;
      unprovenRoots.push(...roots);
      for (const root of roots) {
        const rootStatus = runWithLockRetry(() => gitStatusPorcelain([literal(root)]));
        if (!rootStatus.ok) {
          logGitFailure(`status --porcelain -- <unproven root ${root}>`, rootStatus);
          pendingRoots.push({ roots: [root], reason: `${unproven.reason}; enumeration failed: ${rootStatus.error ?? 'git status failed'}` });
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
      console.error(`[step-commit] committed ${sha.slice(0, 7)}: ${subject}`);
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
  } finally {
    // Every exit above leaves its computed facts: holds and unproven roots
    // land in held_files even on duplicate, held, and git-failure paths.
    // A record-write failure warns and never changes the outcome.
    if (holds.length > 0 || pendingRoots.length > 0) {
      try {
        recordHeldFiles({
          step: args.step,
          skill: args.skill,
          commitKey: args.commitKey,
          holds,
          unprovenRoots: pendingRoots
        });
      } catch (e) {
        console.error(`[step-commit] ${args.commitKey} held list write failed: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }
}

export interface PhaseCloseArgs {
  blueprint: string;
  step: string;
  index: number;
  total: number;
  // Declared roots the close sweeps; every changed path under them commits.
  roots: string[];
  commitKey: string;
}

/**
 * Commit the closing slot's declared roots. Unlike commitStepOutputs there is
 * no frozen candidacy list: the roots name the commit boundary, so every
 * changed path they enumerate commits, blocklist-filtered. Outcomes mirror
 * commitStepOutputs minus 'held': the close never stages holds. Never throws.
 */
export function commitPhaseClose(args: PhaseCloseArgs): StepCommitResult {
  try {
    if (!loadGitConfig().enabled) {
      return failure('disabled');
    }
  } catch (e) {
    console.error(`[phase-close] error: ${e instanceof Error ? e.message : String(e)}`);
    return failure('git-failure');
  }

  try {
    if ((readHookState(true).step_commits ?? []).includes(args.commitKey)) {
      console.error(`[phase-close] ${args.commitKey} already committed, skipping`);
      return failure('duplicate');
    }

    const roots = normalizeDeclared(args.roots);
    if (roots.length === 0) {
      console.error(`[phase-close] ${args.commitKey} no declared roots`);
      return failure('nothing-changed');
    }

    // One raw NUL-delimited read enumerates every changed path: -z turns
    // off C-quoting (a non-ASCII rename origin arrives verbatim) and
    // --no-renames splits a staged rename into independent `D ` and `A `
    // entries, so a rename inside the roots names both the committed
    // destination and the source deletion, and a boundary move surfaces
    // its outside side alongside the in-root `D `. Index-absent paths
    // (`git add` rejects them) go only to commit --only, which records the
    // staged deletion; every other path stages through git add first —
    // including worktree-deleted files, whose deletion git add records.
    // Every path filters through isUnderRoots so the outside side of a
    // boundary move is never committed.
    const status = runWithLockRetry(() => gitStatusRawPaths(roots.map(literal)));
    if (!status.ok) {
      logGitFailure(`status --porcelain -z -- <${roots.length} closing roots>`, status);
      return failure('git-failure');
    }
    const seen = new Set<string>();
    const toCommit: string[] = [];
    const toStage: string[] = [];
    for (const entry of status.value ?? []) {
      const rel = normalizeRepoRelative(entry.path);
      if (!rel || isBlocklisted(rel) || !isUnderRoots(rel, roots) || seen.has(rel)) {
        continue;
      }
      seen.add(rel);
      toCommit.push(rel);
      if (!entry.indexAbsent) {
        toStage.push(rel);
      }
    }
    if (toCommit.length === 0) {
      console.error(`[phase-close] ${args.commitKey} nothing changed, skipping`);
      return failure('nothing-changed');
    }

    const subject = sanitizeCommitMessage(
      `phase-close(${args.step}): ${args.blueprint} (${args.index}/${args.total})`);

    const add = runWithLockRetry(() => gitStageFiles(toStage.map(literal), GIT_TIMEOUT_MS));
    if (!add.ok) {
      logGitFailure(`add -- <${toStage.length} files>`, add);
      return failure('git-failure');
    }
    const commit = runWithLockRetry(() => gitCommitOnly(subject, toCommit.map(literal)));
    if (!commit.ok) {
      logGitFailure(`commit --only -m <subject> -- <${toCommit.length} files>`, commit);
      return failure('git-failure');
    }

    const sha = commit.value as string;
    if (!tryMarkStepCommitted(args.commitKey)) {
      console.error(`[phase-close] ${args.commitKey} already committed, skipping`);
      return { outcome: 'duplicate', committed: true, sha, holds: [] };
    }
    console.error(`[phase-close] committed ${sha.slice(0, 7)}: ${subject}`);
    return { outcome: 'committed', committed: true, sha, holds: [] };
  } catch (e) {
    console.error(`[phase-close] error: ${e instanceof Error ? e.message : String(e)}`);
    return failure('git-failure');
  }
}

// ============================================================================
// Held list reader
// ============================================================================

interface LiveVerdict {
  path: string;
  entry: HeldFileEntry;
  verdict: 'drop' | 'missing' | 'keep';
}

/** One live held entry as readLiveHeldFiles returns it: the stored entry
 * plus the path key it sits under in state.held_files. */
export type LiveHeldEntry = HeldFileEntry & { path: string };

function heldEntryLine(entry: LiveHeldEntry): string {
  return `held: ${entry.reason} — ${entry.path} (step ${entry.step}, skill ${entry.skill}, commit ${entry.commit_key})${entry.missing_at !== undefined ? ' (missing)' : ''}`;
}

/** Longest common directory prefix across the group's paths; null when the
 * paths share no folder (disjoint directories or repo-root files). */
function sharedFolder(paths: readonly string[]): string | null {
  let prefix = paths[0].split('/').slice(0, -1);
  for (const p of paths.slice(1)) {
    const dir = p.split('/').slice(0, -1);
    let i = 0;
    while (i < prefix.length && i < dir.length && prefix[i] === dir[i]) {
      i += 1;
    }
    prefix = prefix.slice(0, i);
  }
  return prefix.length === 0 ? null : prefix.join('/');
}

/**
 * The automatic held print: one line per (reason, step, skill) group of
 * live entries. An entry marked missing on this read never joins a group
 * and prints its full line with ` (missing)`; a one-path group prints the
 * same full line; a multi-path group prints
 * `held: <reason> — <N> paths under <deepest shared folder> (step <step>,
 * skill <skill>)`, or the count with no folder when the paths share none.
 * When any group collapses, one last line names the reader script for the
 * full list. An empty list returns [].
 */
export function renderHeldPrint(entries: readonly LiveHeldEntry[]): string[] {
  const groups = new Map<string, LiveHeldEntry[]>();
  const items: Array<LiveHeldEntry | LiveHeldEntry[]> = [];
  for (const entry of entries) {
    if (entry.missing_at !== undefined) {
      items.push(entry);
      continue;
    }
    const key = `${entry.reason}\n${entry.step}\n${entry.skill}`;
    let group = groups.get(key);
    if (group === undefined) {
      group = [];
      groups.set(key, group);
      items.push(group);
    }
    group.push(entry);
  }
  let collapsed = false;
  const lines = items.map((item) => {
    if (!Array.isArray(item)) {
      return heldEntryLine(item);
    }
    if (item.length === 1) {
      return heldEntryLine(item[0]);
    }
    collapsed = true;
    const first = item[0];
    const folder = sharedFolder(item.map((entry) => entry.path));
    const under = folder === null ? '' : ` under ${folder}`;
    return `held: ${first.reason} — ${item.length} paths${under} (step ${first.step}, skill ${first.skill})`;
  });
  if (collapsed) {
    lines.push('full list: bun .claude/hooks/scripts/held-files.ts');
  }
  return lines;
}

/**
 * The live held list: snapshot held_files, liveness-check every entry with
 * two batched git calls run outside any lock, then drop or mark inside one
 * strict mutation guarded on entry identity (reason, commit_key, held_at
 * unchanged). File: exists && tracked && no porcelain line drops; !exists
 * && untracked && clean marks missing_at (shown once, dropped next read);
 * anything else keeps. Root: !exists is missing-once; exists && no
 * porcelain path under it drops; else keeps. A git failure keeps every
 * entry unpruned and still returns them. Returns lines for kept entries:
 * `held: <reason> — <path> (step <step>, skill <skill>, commit <key>)`
 * plus ` (missing)` when missing_at is set.
 */
export function readLiveHeldFiles(): { entries: LiveHeldEntry[]; lines: string[] } {
  const snapshot = readHookState(true).held_files ?? {};
  const paths = Object.keys(snapshot).sort();
  if (paths.length === 0) {
    return { entries: [], lines: [] };
  }

  const status = gitStatusPorcelain(paths.map(literal));
  const trackedResult = gitLsFilesTracked(paths.map(literal));
  const porcelain = status.ok ? new Set((status.value ?? []).map(normalizeRepoRelative)) : new Set<string>();
  const tracked = trackedResult.ok ? new Set(trackedResult.value ?? []) : new Set<string>();
  const prunable = status.ok && trackedResult.ok;

  const verdicts: LiveVerdict[] = [];
  for (const p of paths) {
    const entry = snapshot[p];
    const exists = fs.existsSync(resolveRepoPathField('/' + p));
    const hasPorcelainUnder = [...porcelain].some((reported) => reported === p || reported.startsWith(p + '/'));
    let verdict: LiveVerdict['verdict'] = 'keep';
    if (prunable) {
      if (entry.kind === 'root') {
        verdict = !exists ? 'missing' : !hasPorcelainUnder ? 'drop' : 'keep';
      } else if (exists && tracked.has(p) && !porcelain.has(p)) {
        verdict = 'drop';
      } else if (!exists && !tracked.has(p) && !porcelain.has(p)) {
        verdict = 'missing';
      }
    }
    if (verdict === 'missing' && entry.missing_at !== undefined) {
      verdict = 'drop';
    }
    verdicts.push({ path: p, entry, verdict });
  }

  const now = Date.now();
  const prune = verdicts.filter((v) => v.verdict !== 'keep' || v.entry.missing_at !== undefined);
  if (prunable && prune.length > 0) {
    try {
      mutateHookStateStrict((state) => {
        const stored = state.held_files;
        if (stored === undefined) {
          return;
        }
        for (const v of prune) {
          const current = stored[v.path];
          if (current === undefined || current.reason !== v.entry.reason
              || current.commit_key !== v.entry.commit_key || current.held_at !== v.entry.held_at) {
            continue;
          }
          if (v.verdict === 'keep') {
            delete current.missing_at;
          } else if (v.verdict === 'missing') {
            current.missing_at = now;
          } else {
            delete stored[v.path];
          }
        }
      });
    } catch (e) {
      console.error(`[step-commit] held list prune failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  const entries: LiveHeldEntry[] = [];
  const lines: string[] = [];
  for (const v of verdicts) {
    if (v.verdict === 'drop') {
      continue;
    }
    const entry: LiveHeldEntry = { path: v.path, ...v.entry };
    if (v.verdict === 'missing') {
      entry.missing_at = now;
    } else if (prunable) {
      delete entry.missing_at;
    }
    entries.push(entry);
    lines.push(heldEntryLine(entry));
  }
  return { entries, lines };
}
