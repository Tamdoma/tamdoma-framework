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

/**
 * List paths under the given repo-relative pathspecs that are absent from
 * the index, so `git add` rejects them: `D ` staged deletions and the
 * origins of `R <old> -> <new>` rename lines. Callers pass them to
 * commit --only, which records the staged deletion (or the worktree bytes
 * if the path reappeared). Copy origins and worktree-side deletions stay
 * in the index and are excluded. Never throws.
 */
export function gitStatusIndexAbsent(paths: string[]): GitResult<string[]> {
  const result = gitRun(2_000, 'status', '--porcelain', '-uall', '--', ...paths);
  if (!result.ok) {
    return { ok: false, error: result.error, exitCode: result.exitCode };
  }
  const files = (result.value || '')
    .split('\n')
    .filter(Boolean)
    .map(parsePorcelainIndexAbsent)
    .filter((p): p is string => p !== null);
  return { ok: true, value: [...new Set(files)] };
}

// Extract the index-absent path from a porcelain line. `D ` lines carry the
// deleted path; `R  <old> -> <new>` lines carry the origin (only an R index
// status emits the arrow form, so the guard keeps an unquoted literal
// ' -> ' in a filename from reading as a rename). A quoted token is
// C-quoted: a quoted rename source ends right before the separator.
// Other lines return null.
function parsePorcelainIndexAbsent(line: string): string | null {
  if (line[0] === 'D') {
    const p = line.slice(3);
    if (p.startsWith('"')) {
      try {
        return JSON.parse(p) as string;
      } catch {
        return p.slice(1, -1);
      }
    }
    return p;
  }
  if (line[0] !== 'R') return null;
  const p = line.slice(3);
  if (p.startsWith('"')) {
    const close = p.indexOf('" -> ');
    if (close === -1) return null;
    const token = p.slice(0, close + 1);
    try {
      return JSON.parse(token) as string;
    } catch {
      return token.slice(1, -1);
    }
  }
  const arrow = p.indexOf(' -> ');
  return arrow === -1 ? null : p.slice(0, arrow);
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
