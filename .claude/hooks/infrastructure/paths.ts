/**
 * CENTRALIZED PATH RESOLUTION
 *
 * Single source of truth for framework paths.
 * All hooks should use these helpers instead of relative path resolution.
 */

import * as path from 'path';
import * as fs from 'fs';
import { extractFrontmatter, isFrontmatterError } from './frontmatter-utils';
import { emitFrontmatterParseWarning } from './hook-logger';

const CLAUDE_REL = process.env.CLAUDE_PATH || '.claude';
export const TEST_SPEC_ROOT_ENV = 'TAMDOMA_TEST_SPEC_ROOT';

let cachedRepoRoot: string | null = null;
let cachedClaudeDir: string | null = null;
let cachedWorkspace: string | null | undefined = undefined;

/**
 * Walk up from a starting directory to find the repo root.
 * Looks for a directory containing CLAUDE_REL/workflow/orchestrator.md.
 */
function walkUpFind(startDir: string): string | null {
  let dir = path.resolve(startDir);
  const root = path.parse(dir).root;

  while (dir !== root) {
    const candidate = path.join(dir, CLAUDE_REL, 'workflow', 'orchestrator.md');
    if (fs.existsSync(candidate)) {
      return dir;
    }
    dir = path.dirname(dir);
  }
  return null;
}

/**
 * Detect repository root using multiple strategies (cached).
 * Priority: CLAUDE_PROJECT_DIR env -> cwd walk-up -> __dirname walk-up
 */
export function detectRepoRoot(): string {
  if (cachedRepoRoot) return cachedRepoRoot;

  if (process.env.CLAUDE_PROJECT_DIR) {
    cachedRepoRoot = process.env.CLAUDE_PROJECT_DIR;
    cachedClaudeDir = path.join(cachedRepoRoot, CLAUDE_REL);
    return cachedRepoRoot;
  }

  const fromCwd = walkUpFind(process.cwd());
  if (fromCwd) {
    cachedRepoRoot = fromCwd;
    cachedClaudeDir = path.join(fromCwd, CLAUDE_REL);
    return cachedRepoRoot;
  }

  // The __dirname walk-up succeeds even when cwd is outside the repo.
  const fromDirname = walkUpFind(__dirname);
  if (fromDirname) {
    cachedRepoRoot = fromDirname;
    cachedClaudeDir = path.join(fromDirname, CLAUDE_REL);
    return cachedRepoRoot;
  }

  throw new Error(
    `Could not detect repository root. Set CLAUDE_PROJECT_DIR or run inside a repo containing ${CLAUDE_REL}/workflow/orchestrator.md.`
  );
}

/**
 * Get the .claude directory path.
 * Uses detectRepoRoot() for reliable resolution.
 */
export function claudeDir(): string {
  if (cachedClaudeDir) return cachedClaudeDir;
  detectRepoRoot();
  // detectRepoRoot() either sets cachedClaudeDir or throws.
  return cachedClaudeDir!;
}

/**
 * Get the repository root path.
 */
export function repoRoot(): string {
  return detectRepoRoot();
}

/**
 * Normalizes path separators (Windows backslashes to forward slashes).
 * Trims whitespace and removes surrounding quotes.
 */
export function normalizePath(inputPath: string): string {
  if (!inputPath) return '';
  return String(inputPath).trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\\/g, '/');
}

/**
 * Resolve a path relative to .claude directory.
 */
export function resolveInClaude(...segments: string[]): string {
  return path.join(claudeDir(), ...segments);
}

/**
 * Resolve a path under a framework-owned workspace package.
 * Returns null when no package/workspace name is available.
 */
export function resolveInWorkspacePackage(workspace = activeWorkspace(), ...segments: string[]): string | null {
  if (!workspace) {
    return null;
  }
  return path.join(claudeDir(), 'workspaces', workspace, ...segments);
}

/**
 * Resolve a path relative to repository root.
 */
export function resolveInRepo(...segments: string[]): string {
  return path.join(repoRoot(), ...segments);
}

function specBaseDir(): string {
  const testRoot = process.env[TEST_SPEC_ROOT_ENV];
  return testRoot ? path.resolve(testRoot) : resolveInRepo('.spec');
}

function resolveSpecRelative(repoRelative: string): string {
  return path.join(specBaseDir(), ...repoRelative.split('/').slice(1));
}

export const REPO_ROOT_MARKERS: ReadonlySet<string> = new Set(['.spec', '.claude', '.temp']);

/**
 * Resolve a handoff path field to an on-disk path.
 */
export function resolveRepoPathField(inputPath: string): string {
  const normalized = normalizePath(inputPath);
  const isWindowsDrivePath = /^[A-Za-z]:\//.test(normalized);
  const isUncPath = normalized.startsWith('//');
  if (isWindowsDrivePath || isUncPath) {
    return path.resolve(inputPath);
  }

  if (normalized.startsWith('/')) {
    const repoRelative = repoRelativePath(normalized);
    const firstSegment = repoRelative.split('/')[0];
    if (firstSegment === '.spec') {
      return resolveSpecRelative(repoRelative);
    }
    return REPO_ROOT_MARKERS.has(firstSegment)
      ? resolveInRepo(repoRelative)
      : path.resolve(inputPath);
  }

  const repoRelative = repoRelativePath(normalized);
  return repoRelative.split('/')[0] === '.spec'
    ? resolveSpecRelative(repoRelative)
    : resolveInRepo(repoRelative);
}

/**
 * Returns the repo-root shared business data directory.
 * Global - not workspace-scoped. All workspaces share one .spec/shared/business root.
 */
export function businessDir(): string {
  return path.join(specBaseDir(), 'shared', 'business');
}

/**
 * Resolve a path under the business data directory.
 */
export function businessPath(...segments: string[]): string {
  return path.join(businessDir(), ...segments);
}

/**
 * Resolve a path under the root control-plane .spec directory.
 * This must stay root-only even when a workspace is active.
 */
export function rootSpecDir(): string {
  return specBaseDir();
}

/**
 * Resolve a path under the active workspace .spec directory.
 * Falls back to the root .spec directory when no workspace is active.
 */
export function specPath(...segments: string[]): string {
  return path.join(workspaceSpecDir(), ...segments);
}

/**
 * Resolve a path under the root control-plane .spec directory.
 */
export function rootSpecPath(...segments: string[]): string {
  return path.join(rootSpecDir(), ...segments);
}

/**
 * Resolve a path under the shared deliverables control-plane directory.
 */
export function sharedDeliverablePath(category: string, name: string): string {
  return rootSpecPath('shared', 'deliverables', category, name);
}

function readPromotedTarget(localPath: string): string | null {
  const markerPath = path.join(localPath, 'promoted-to.txt');
  if (!fs.existsSync(markerPath)) {
    return null;
  }

  const marker = fs.readFileSync(markerPath, 'utf8').trim();
  if (!marker.startsWith('promoted-to:')) {
    return null;
  }

  const target = normalizePath(marker.slice('promoted-to:'.length)).replace(/^\/+/, '');
  return target ? path.resolve(repoRoot(), target) : null;
}

/**
 * Resolve the canonical path for a deliverable, following promotion markers
 * when a workspace-local artifact has been moved to shared ownership.
 *
 * Note: This intentionally performs filesystem reads, matching the existing
 * activeWorkspace() pattern so callers do not reimplement the lookup policy.
 */
export function resolveDeliverable(category: string, name: string): string | null {
  const localPath = specPath('deliverables', category, name);
  if (fs.existsSync(localPath)) {
    if (fs.statSync(localPath).isDirectory()) {
      const promotedTarget = readPromotedTarget(localPath);
      if (promotedTarget) {
        return promotedTarget;
      }
    }
    return localPath;
  }

  const sharedPath = sharedDeliverablePath(category, name);
  return fs.existsSync(sharedPath) ? sharedPath : null;
}

/**
 * Ensure a directory exists, creating it recursively if needed.
 */
export function ensureDirExists(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Resolve the active workspace from root state frontmatter.
 * Returns null when no workspace is selected or state is missing.
 */
export function activeWorkspace(): string | null {
  if (cachedWorkspace !== undefined) {
    return cachedWorkspace;
  }

  // Root bootstrap sentinel: this read determines workspace selection itself.
  const statePath = rootSpecPath('orchestrator', 'state.md');
  if (!fs.existsSync(statePath)) {
    cachedWorkspace = null;
    return cachedWorkspace;
  }

  const frontmatter = extractFrontmatter(fs.readFileSync(statePath, 'utf8'));
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    emitFrontmatterParseWarning(
      statePath,
      frontmatter ? frontmatter._error : 'missing frontmatter fence'
    );
    cachedWorkspace = null;
    return cachedWorkspace;
  }

  const workspaceValue = frontmatter.workspace;
  cachedWorkspace = typeof workspaceValue === 'string' && workspaceValue
    ? workspaceValue
    : null;
  return cachedWorkspace;
}

/**
 * Resolve a path relative to the active workspace root.
 * Falls back to repo root when no workspace is active.
 */
export function resolveInWorkspace(...segments: string[]): string {
  const workspace = activeWorkspace();
  if (workspace) {
    return path.join(repoRoot(), workspace, ...segments);
  }
  return path.join(repoRoot(), ...segments);
}

/**
 * Resolve the active workspace runtime directory under the root .spec tree.
 */
export function workspaceSpecDir(): string {
  const workspace = activeWorkspace();
  if (workspace) {
    return path.join(specBaseDir(), 'workspaces', workspace);
  }
  return rootSpecDir();
}

/**
 * Resolve the repo-relative workspace runtime directory.
 */
export function workspaceSpecRelative(): string {
  const workspace = activeWorkspace();
  if (workspace) {
    return `.spec/workspaces/${workspace}`;
  }
  return '.spec';
}

/**
 * Return all live .spec roots that runtime validators should accept.
 * The root .spec directory is always valid; the active workspace runtime
 * directory is added when workspace scoping is enabled.
 */
export function workspaceAwareSpecDirs(): string[] {
  const dirs = [rootSpecDir()];
  const scopedDir = workspaceSpecDir();
  if (scopedDir !== dirs[0]) {
    dirs.push(scopedDir);
  }
  return dirs;
}

export const CONTENT_PATHS = {
  WRITING_PAGES: '.spec/deliverables/writing/pages/',
  ARCHITECTURE_WIREFRAMES: '.spec/deliverables/architecture/wireframes/',
} as const;

export function matchesContentPath(normalizedRepoRelPath: string, contentPath: string): boolean {
  const normalizedPath = normalizePath(normalizedRepoRelPath).replace(/^\/+/, '');
  const normalizedContentPath = normalizePath(contentPath).replace(/^\/+/, '');
  if (normalizedPath.startsWith(normalizedContentPath)) {
    return true;
  }

  const afterSpec = normalizedContentPath.startsWith('.spec/') ? normalizedContentPath.slice('.spec/'.length) : normalizedContentPath;
  const workspaceMatch = normalizedPath.match(/^\.spec\/workspaces\/[^/]+\/(.*)/);
  if (workspaceMatch) {
    return workspaceMatch[1].startsWith(afterSpec);
  }

  const canonicalDeliverablesPrefix = '.spec/deliverables/';
  if (normalizedContentPath.startsWith(canonicalDeliverablesPrefix)) {
    const remainder = normalizedContentPath.slice(canonicalDeliverablesPrefix.length);
    const slashIndex = remainder.indexOf('/');
    if (slashIndex !== -1) {
      const category = remainder.slice(0, slashIndex);
      const suffix = remainder.slice(slashIndex + 1);
      if (normalizedPath.startsWith(`.spec/${category}/deliverables/${suffix}`)) {
        return true;
      }
      if (normalizedPath.startsWith('.spec/workspaces/')) {
        const escapedCategory = category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const escapedSuffix = suffix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const legacyWorkspacePattern = new RegExp(`^\\.spec/workspaces/[^/]+/${escapedCategory}/deliverables/${escapedSuffix}`);
        if (legacyWorkspacePattern.test(normalizedPath)) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Normalize an input path to a repo-relative form when possible.
 * Preserves the canonical repo-relative workspace runtime form when present.
 */
export function repoRelativePath(inputPath: string): string {
  let normalized = normalizePath(inputPath);
  const normalizedSpecRoot = normalizePath(specBaseDir());
  const normalizedRoot = normalizePath(repoRoot());

  if (normalized.toLowerCase() === normalizedSpecRoot.toLowerCase()) {
    return '.spec';
  }
  if (normalized.toLowerCase().startsWith(`${normalizedSpecRoot.toLowerCase()}/`)) {
    return `.spec/${normalized.slice(normalizedSpecRoot.length + 1)}`;
  }

  if (normalizedRoot) {
    const rootedPrefix = `${normalizedRoot}/`;
    if (normalized.toLowerCase() === normalizedRoot.toLowerCase()) {
      return '';
    }
    if (normalized.toLowerCase().startsWith(rootedPrefix.toLowerCase())) {
      normalized = normalized.slice(rootedPrefix.length);
    }
  }

  return normalized.replace(/^\/+/, '');
}

export type StrictRepoRelativeResult =
  | { ok: true; relativePath: string }
  | { ok: false; normalizedInput: string; normalizedRoot: string };

export function strictRepoRelativePath(inputPath: string): StrictRepoRelativeResult {
  const normalizedInput = normalizePath(inputPath);
  const normalizedRoot = normalizePath(repoRoot());
  const inputComparison = normalizedInput.toLowerCase();
  const rootComparison = normalizedRoot.toLowerCase();

  if (
    inputComparison === rootComparison
    || !inputComparison.startsWith(`${rootComparison}/`)
  ) {
    return { ok: false, normalizedInput, normalizedRoot };
  }

  return { ok: true, relativePath: repoRelativePath(inputPath) };
}

/**
 * Returns true when an active workspace is selected.
 */
export function isWorkspaceScoped(): boolean {
  return activeWorkspace() !== null;
}

/**
 * Test helper to invalidate the cached workspace selection.
 * Intentionally leaves the repo-root and .claude-dir caches intact.
 */
export function resetWorkspaceCache(): void {
  cachedWorkspace = undefined;
}

export function setTestSpecRoot(specRoot: string): void {
  process.env[TEST_SPEC_ROOT_ENV] = path.resolve(specRoot);
  resetWorkspaceCache();
}

export function resetTestSpecRoot(): void {
  delete process.env[TEST_SPEC_ROOT_ENV];
  resetWorkspaceCache();
}
