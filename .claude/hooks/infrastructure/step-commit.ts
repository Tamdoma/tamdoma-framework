/**
 * STEP COMMITS — Scoped per-step git commits
 *
 * The only git-commit entry point. Commits exactly the files a verified step
 * declared as outputs: short-timeout scoped git primitives, one idempotent
 * mark per commitKey, no queue, no branching, no merging.
 */

import { loadGitConfig } from './git-config';
import { gitStatusPorcelain, gitStageFiles, gitCommitOnly, sanitizeCommitMessage } from './git-ops';
import type { GitResult } from './git-ops';
import { tryMarkStepCommitted } from './hook-state-tracking';
import { normalizeRepoRelative } from './paths';
import type { ParsedHandoff } from '../types';

export interface StepCommitArgs {
  blueprint: string | null;
  skill: string;
  step: string;
  index: number;
  total: number;
  outputPaths: string[];
  commitKey: string;
}

const GIT_TIMEOUT_MS = 2_000;
const LOCK_RETRY_ATTEMPTS = 3;
const LOCK_RETRY_SLEEP_MS = 150;
const UNCOMMITTED: { committed: false; sha: null } = Object.freeze({ committed: false, sha: null });

// .spec/ or .temp/ rooted outputs are never committed by design.
const BLOCKLIST_PATTERNS: RegExp[] = [
  /^\.spec\//,
  /^\.temp\//,
  /^\.claude\/\.env$/,
  /\.token$/,
  /^node_modules\//,
  /\.hook-state\.json/
];

function isBlocklisted(path: string): boolean {
  return BLOCKLIST_PATTERNS.some(pat => pat.test(path));
}

// ============================================================================
// Subject + Output Resolution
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

/**
 * Declared outputs of a handoff: work.items[].output_path || path when the
 * array is non-empty, else outputs.deliverable_dir, else []. log_path is
 * never included. Returned paths are normalized and blocklist-filtered, so a
 * handoff rooted under .spec/ or .temp/ resolves to []. Never throws on
 * malformed handoff shapes.
 */
export function resolveStepOutputs(handoff: ParsedHandoff | null): string[] {
  if (handoff === null || typeof handoff !== 'object') {
    return [];
  }
  const work = handoff.work;
  if (typeof work === 'object' && work !== null) {
    const items = (work as { items?: unknown }).items;
    if (Array.isArray(items) && items.length > 0) {
      const paths = items.map((item: unknown) => {
        if (typeof item !== 'object' || item === null) {
          return undefined;
        }
        const entry = item as { output_path?: unknown; path?: unknown };
        const value = typeof entry.output_path === 'string' && entry.output_path !== ''
          ? entry.output_path
          : entry.path;
        return typeof value === 'string' && value !== '' ? value : undefined;
      }).filter((p): p is string => p !== undefined);
      return normalizeDeclared(paths);
    }
  }
  const dir = handoff.outputs?.deliverable_dir;
  return normalizeDeclared(typeof dir === 'string' && dir !== '' ? [dir] : []);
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
  console.log(`[step-commit] git ${args} failed exit ${exit}: ${result.error ?? ''}`);
}

// Normalize, blocklist, and dedupe declared output paths. Trailing slashes are
// stripped after the blocklist test so root-level blocks still apply.
// Literal pathspec: keeps glob metacharacters ('[', '*') in declared output
// filenames from over-matching sibling paths in git status/add/commit.
function literal(path: string): string {
  return ':(literal)' + path;
}

function normalizeDeclared(paths: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of paths) {
    if (typeof raw !== 'string') continue;
    const normalized = normalizeRepoRelative(raw);
    if (!normalized || normalized === '.' || isBlocklisted(normalized)) continue;
    const p = normalized.replace(/\/+$/, '');
    if (!p || seen.has(p)) continue;
    seen.add(p);
    out.push(p);
  }
  return out;
}

/**
 * Commit the step's declared outputs. Idempotent on commitKey; returns
 * { committed: false, sha: null } on disabled config, duplicate key, zero
 * changed files, or any git failure. Never throws.
 */
export function commitStepOutputs(args: StepCommitArgs): { committed: boolean; sha: string | null } {
  try {
    if (!loadGitConfig().enabled) {
      return UNCOMMITTED;
    }
    if (!tryMarkStepCommitted(args.commitKey)) {
      console.log(`[step-commit] ${args.commitKey} already committed, skipping`);
      return UNCOMMITTED;
    }
    const declared = normalizeDeclared(args.outputPaths);
    if (declared.length === 0) {
      console.log(`[step-commit] ${args.commitKey} no declared outputs, skipping`);
      return UNCOMMITTED;
    }

    const status = runWithLockRetry(() => gitStatusPorcelain(declared.map(literal)));
    if (!status.ok) {
      logGitFailure(`status --porcelain -- <${declared.length} declared paths>`, status);
      return UNCOMMITTED;
    }
    const changed = ((status.value as string[] | undefined) ?? [])
      .map(normalizeRepoRelative)
      .filter(p => p && !isBlocklisted(p));
    const files = changed.filter(p =>
      declared.some(d => p === d || p.startsWith(d + '/')));
    if (files.length === 0) {
      console.log(`[step-commit] ${args.commitKey} no changed outputs, skipping`);
      return UNCOMMITTED;
    }

    const subject = sanitizeCommitMessage(
      buildStepCommitSubject(args.blueprint, args.skill, args.step, args.index, args.total));

    const add = runWithLockRetry(() => gitStageFiles(files.map(literal), GIT_TIMEOUT_MS));
    if (!add.ok) {
      logGitFailure(`add -- <${files.length} files>`, add);
      return UNCOMMITTED;
    }
    const commit = runWithLockRetry(() => gitCommitOnly(subject, files.map(literal)));
    if (!commit.ok) {
      logGitFailure(`commit --only -m <subject> -- <${files.length} files>`, commit);
      return UNCOMMITTED;
    }

    const sha = commit.value as string;
    console.log(`[step-commit] committed ${sha.slice(0, 7)}: ${subject}`);
    return { committed: true, sha };
  } catch (e) {
    // State-lock or unexpected failure surfaces as an uncommitted step.
    console.log(`[step-commit] error: ${e instanceof Error ? e.message : String(e)}`);
    return UNCOMMITTED;
  }
}
