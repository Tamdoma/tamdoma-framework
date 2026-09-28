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

export interface GitMergeResult {
  success: boolean;
  conflict: boolean;
  error?: string;
}

export interface GitLogEntry {
  sha: string;
  message: string;
}

// ============================================================================
// Sanitization
// ============================================================================

const BRANCH_NAME_RE = /^[a-z0-9][a-z0-9\-\/]{2,49}$/;

/**
 * Sanitize a raw string into a valid git branch name.
 * - Lowercase, replace non-alphanumeric with hyphens
 * - Strip leading/trailing hyphens per segment
 * - Clamp to 50 chars
 */
export function sanitizeBranchName(raw: string): string {
  let name = raw
    .toLowerCase()
    .replace(/[^a-z0-9\-\/]/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/\/-/g, '/')
    .replace(/-\//g, '/');

  name = name.replace(/^[^a-z0-9]+/, '');

  if (name.length > 50) {
    name = name.slice(0, 50).replace(/-+$/, '');
  }

  if (name.length < 3) {
    name = name + '-branch';
  }

  return name;
}

/**
 * Validate a branch name against the allowed pattern.
 */
export function isValidBranchName(name: string): boolean {
  return BRANCH_NAME_RE.test(name);
}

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
  try {
    const output = execFileSync('git', args, {
      cwd: repoRoot(),
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout: timeoutMs
    });
    return { ok: true, value: output.trim() };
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
// Branch Operations
// ============================================================================

/**
 * Get current branch name.
 */
export function gitCurrentBranch(): GitResult<string> {
  return git('rev-parse', '--abbrev-ref', 'HEAD');
}

/**
 * Check if a branch exists locally.
 */
export function gitBranchExists(name: string): boolean {
  const result = git('rev-parse', '--verify', `refs/heads/${name}`);
  return result.ok;
}

/**
 * Create and switch to a new branch.
 */
export function gitCreateBranch(name: string): GitResult<string> {
  if (!isValidBranchName(name)) {
    return { ok: false, error: `Invalid branch name: ${name}` };
  }
  return git('checkout', '-b', name);
}

/**
 * Switch to an existing branch.
 */
export function gitSwitchBranch(name: string): GitResult<string> {
  if (!isValidBranchName(name)) {
    return { ok: false, error: `Invalid branch name: ${name}` };
  }
  return git('checkout', name);
}

/**
 * Delete a local branch (safe delete, -d not -D).
 */
export function gitDeleteBranch(name: string): GitResult<string> {
  if (!isValidBranchName(name)) {
    return { ok: false, error: `Invalid branch name: ${name}` };
  }
  return git('branch', '-d', name);
}

// ============================================================================
// Working Tree
// ============================================================================

/**
 * Check if working tree has any changes (staged or unstaged).
 */
export function gitHasChanges(): boolean {
  const result = git('status', '--porcelain');
  return result.ok && !!result.value;
}

/**
 * Get list of changed/new files (tracked modified + untracked).
 */
export function gitTrackedChanges(): string[] {
  const files: string[] = [];

  const diff = git('diff', '--name-only', 'HEAD');
  if (diff.ok && diff.value) {
    files.push(...diff.value.split('\n').filter(Boolean));
  }

  const staged = git('diff', '--name-only', '--cached');
  if (staged.ok && staged.value) {
    files.push(...staged.value.split('\n').filter(Boolean));
  }

  const untracked = git('ls-files', '--others', '--exclude-standard');
  if (untracked.ok && untracked.value) {
    files.push(...untracked.value.split('\n').filter(Boolean));
  }

  return [...new Set(files)];
}

/**
 * List changed paths (tracked modified + untracked) under the given
 * repo-relative pathspecs. Returns parsed file paths, never throws.
 */
export function gitStatusPorcelain(paths: string[]): GitResult<string[]> {
  const result = gitWithTimeout(2_000, 'status', '--porcelain', '--', ...paths);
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
 * Create a commit with the given message. Returns the commit SHA.
 */
export function gitCommit(message: string): GitResult<string> {
  const sanitized = sanitizeCommitMessage(message);
  const commitResult = git('commit', '-m', sanitized);
  if (!commitResult.ok) return commitResult;

  return git('rev-parse', 'HEAD');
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

// ============================================================================
// Merging
// ============================================================================

/**
 * Merge source branch into target branch.
 * Switches to target first, then merges source.
 */
export function gitMerge(source: string, target: string): GitMergeResult {
  const switchResult = gitSwitchBranch(target);
  if (!switchResult.ok) {
    return { success: false, conflict: false, error: switchResult.error };
  }

  const mergeResult = git('merge', source, '--no-ff');
  if (mergeResult.ok) {
    return { success: true, conflict: false };
  }

  // Porcelain status "UU" marks unmerged paths, i.e. a conflict rather than another merge failure
  const status = git('status', '--porcelain');
  const isConflict = status.ok && status.value?.includes('UU');

  return {
    success: false,
    conflict: isConflict || false,
    error: mergeResult.error
  };
}

/**
 * Abort an in-progress merge.
 */
export function gitMergeAbort(): GitResult<string> {
  return git('merge', '--abort');
}

// ============================================================================
// Log
// ============================================================================

/**
 * Get recent commit log entries.
 */
export function gitLog(n: number): GitLogEntry[] {
  const result = git('log', `--format=%H\t%s`, `-${n}`);
  if (!result.ok || !result.value) return [];

  return result.value.split('\n').filter(Boolean).map(line => {
    const [sha, ...msgParts] = line.split('\t');
    return { sha, message: msgParts.join('\t') };
  });
}
