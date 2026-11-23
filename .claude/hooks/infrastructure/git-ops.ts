/**
 * GIT OPERATIONS — Low-Level Wrappers
 *
 * All commands use execFileSync('git', [...args]) — NEVER execSync with string
 * interpolation. This prevents shell injection attacks.
 *
 * All functions return error objects on failure, never throw.
 */

import { execFileSync } from 'child_process';
import { repoRoot } from './paths';

// ============================================================================
// Types
// ============================================================================

export interface GitResult<T = void> {
  ok: boolean;
  value?: T;
  error?: string;
  exitCode?: number;
}

// ============================================================================
// Sanitization
// ============================================================================

/**
 * Sanitize a commit message: strip control chars, limit length.
 */
export function sanitizeCommitMessage(message: string): string {
  const controlChars = new RegExp('[\\x00-\\x08\\x0b\\x0c\\x0e-\\x1f\\x7f]', 'g');
  return message
    .replace(controlChars, '')
    .slice(0, 4096);
}

// ============================================================================
// Git Helpers
// ============================================================================

function git(...args: string[]): GitResult<string> {
  return gitWithTimeout(30_000, ...args);
}

function gitWithTimeout(timeoutMs: number, ...args: string[]): GitResult<string> {
  const result = gitRun(timeoutMs, ...args);
  if (result.value !== undefined) {
    result.value = result.value.trim();
  }
  return result;
}

// Untrimmed variant for outputs where leading whitespace carries meaning
// (porcelain XY status lines begin with a space for worktree-side changes).
function gitRun(timeoutMs: number, ...args: string[]): GitResult<string> {
  try {
    const output = execFileSync('git', args, {
      cwd: repoRoot(),
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout: timeoutMs
    });
    return { ok: true, value: output };
  } catch (e) {
    // execFileSync failures carry the child's stderr (a string under encoding: 'utf8') and exit status on the thrown Error
    const err = e as Error & { stderr?: string; status?: number };
    return {
      ok: false,
      error: err.stderr?.trim() || err.message,
      exitCode: typeof err.status === 'number' ? err.status : undefined
    };
  }
}

// ============================================================================
// Working Tree
// ============================================================================

/**
 * List changed paths (tracked modified + untracked) under the given
 * repo-relative pathspecs. -uall enumerates untracked files individually,
 * never as collapsed directories. Returns parsed file paths, never throws.
 */
export function gitStatusPorcelain(paths: string[]): GitResult<string[]> {
  const result = gitRun(2_000, 'status', '--porcelain', '-uall', '--', ...paths);
  if (!result.ok) {
    return { ok: false, error: result.error, exitCode: result.exitCode };
  }
  const files = (result.value || '')
    .split('\n')
    .filter(Boolean)
    .map(parsePorcelainPath)
    .filter((p): p is string => p !== null);
  return { ok: true, value: [...new Set(files)] };
}

// Extract the path from a porcelain line ("XY <path>" or "XY <old> -> <new>").
// The path starts at offset 3: bytes 0-1 are the XY status, byte 2 a space.
// C-quoted paths are unquoted; unparseable lines return null.
function parsePorcelainPath(line: string): string | null {
  let p = line.slice(3);
  const arrow = p.indexOf(' -> ');
  if (arrow !== -1) p = p.slice(arrow + 4);
  if (p.startsWith('"')) {
    try {
      return JSON.parse(p) as string;
    } catch {
      return p.slice(1, -1);
    }
  }
  return p;
}

export interface GitStatusRawEntry {
  path: string;
  // Absent from the index (`D ` staged deletion): `git add` rejects the
  // pathspec, so the path must go to commit --only and never to git add.
  indexAbsent: boolean;
}

/**
 * Changed paths under the given repo-relative pathspecs from one raw
 * NUL-delimited read (`git status --porcelain -z -uall --no-renames`): -z
 * turns off C-quoting so non-ASCII names arrive verbatim, and --no-renames
 * splits a staged rename into independent `D ` and `A ` entries, so no
 * quoting or arrow parser is needed. A path whose every record is `D ` is
 * absent from the index — `git add` rejects it — and is marked indexAbsent
 * for commit --only; a `D ` path that reappeared in the worktree stays
 * stageable. Worktree-side deletions (` D`) are stageable too: git add
 * records the deletion. Returns deduped entries, never throws.
 */
export function gitStatusRawPaths(paths: string[]): GitResult<GitStatusRawEntry[]> {
  const result = gitRun(2_000, 'status', '--porcelain', '-z', '-uall', '--no-renames', '--', ...paths);
  if (!result.ok) {
    return { ok: false, error: result.error, exitCode: result.exitCode };
  }
  const absentByPath = new Map<string, boolean>();
  for (const record of (result.value || '').split('\0')) {
    if (record.length < 4) continue;
    const path = record.slice(3);
    absentByPath.set(path, (absentByPath.get(path) ?? true) && record[0] === 'D');
  }
  const entries: GitStatusRawEntry[] = [...absentByPath].map(([path, indexAbsent]) => ({ path, indexAbsent }));
  return { ok: true, value: entries };
}

/**
 * List tracked paths under the given repo-relative pathspecs (index, not
 * worktree): `git ls-files -- <paths>` once, trimmed non-empty lines.
 */
export function gitLsFilesTracked(paths: string[]): GitResult<string[]> {
  const result = gitRun(2_000, 'ls-files', '--', ...paths);
  if (!result.ok) {
    return { ok: false, error: result.error, exitCode: result.exitCode };
  }
  return { ok: true, value: (result.value || '').split('\n').map(l => l.trim()).filter(Boolean) };
}

// ============================================================================
// Staging & Committing
// ============================================================================

/**
 * Stage specific files. Paths are passed as arguments, never interpolated.
 */
export function gitStageFiles(paths: string[], timeoutMs?: number): GitResult<string> {
  if (paths.length === 0) return { ok: true, value: '' };
  return timeoutMs === undefined
    ? git('add', '--', ...paths)
    : gitWithTimeout(timeoutMs, 'add', '--', ...paths);
}

/**
 * Commit only the given files, leaving other index content out.
 * Returns the commit SHA on success. Never throws.
 */
export function gitCommitOnly(message: string, paths: string[]): GitResult<string> {
  const sanitized = sanitizeCommitMessage(message);
  const commitResult = gitWithTimeout(2_000, 'commit', '--only', '-m', sanitized, '--', ...paths);
  if (!commitResult.ok) {
    return { ok: false, error: commitResult.error, exitCode: commitResult.exitCode };
  }
  return gitWithTimeout(2_000, 'rev-parse', 'HEAD');
}
