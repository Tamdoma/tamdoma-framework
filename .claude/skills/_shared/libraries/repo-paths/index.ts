import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const CLAUDE_REL = process.env.CLAUDE_PATH || '.claude';
export const TEST_SPEC_ROOT_ENV = 'TAMDOMA_TEST_SPEC_ROOT';

let cachedRepoRoot: string | null = null;
let cachedEnvKey: string | undefined = undefined;
let repoRootOverride: string | null = null;

/** Explicit in-process root binding for code that deliberately reads another
 * checkout (phase-actor's read override). Binds until the next cache reset,
 * ahead of CLAUDE_PROJECT_DIR, and is exempt from the env/cwd checkout
 * guard because a named caller choosing a root is not ambient state. */
export function setRepoRootOverride(root: string): void {
  repoRootOverride = root;
}

/** Test-only: drop the cached root so a new CLAUDE_PROJECT_DIR takes effect in-process. */
export function resetRepoRootCache(): void {
  cachedRepoRoot = null;
  cachedEnvKey = undefined;
  repoRootOverride = null;
}

export interface PathOperations {
  resolve(...paths: string[]): string;
  join(...paths: string[]): string;
}

export interface RepoPathContext {
  operations: PathOperations;
  repositoryRoot: string;
  specRoot: string;
}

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

// Real git toplevel of a directory, or null when it is not inside a
// checkout (non-git dir, nonexistent dir, or git missing entirely).
function gitToplevel(dir: string): string | null {
  const r = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: dir, encoding: 'utf8' });
  if (r.status !== 0) return null;
  try {
    return fs.realpathSync(r.stdout.trim());
  } catch {
    return null;
  }
}

export function detectRepoRoot(): string {
  if (repoRootOverride !== null) {
    cachedRepoRoot = repoRootOverride;
    cachedEnvKey = process.env.CLAUDE_PROJECT_DIR;
    return cachedRepoRoot;
  }

  if (cachedRepoRoot !== null && process.env.CLAUDE_PROJECT_DIR === cachedEnvKey) {
    return cachedRepoRoot;
  }

  if (process.env.CLAUDE_PROJECT_DIR) {
    const envTop = gitToplevel(process.env.CLAUDE_PROJECT_DIR);
    if (envTop !== null) {
      const cwdTop = gitToplevel(process.cwd());
      if (cwdTop !== null && envTop !== cwdTop) {
        throw new Error(
          `CLAUDE_PROJECT_DIR ${process.env.CLAUDE_PROJECT_DIR} resolves to git checkout ${envTop}, which differs from the current directory's checkout ${cwdTop}. Unset CLAUDE_PROJECT_DIR or run inside that checkout.`
        );
      }
    }
    cachedRepoRoot = process.env.CLAUDE_PROJECT_DIR;
    cachedEnvKey = process.env.CLAUDE_PROJECT_DIR;
    return cachedRepoRoot;
  }

  const fromCwd = walkUpFind(process.cwd());
  if (fromCwd) {
    cachedRepoRoot = fromCwd;
    cachedEnvKey = process.env.CLAUDE_PROJECT_DIR;
    return cachedRepoRoot;
  }

  const fromDirname = walkUpFind(__dirname);
  if (fromDirname) {
    cachedRepoRoot = fromDirname;
    cachedEnvKey = process.env.CLAUDE_PROJECT_DIR;
    return cachedRepoRoot;
  }

  throw new Error(
    `Could not detect repository root. Set CLAUDE_PROJECT_DIR or run inside a repo containing ${CLAUDE_REL}/workflow/orchestrator.md.`
  );
}

export function claudeDir(): string {
  return path.join(detectRepoRoot(), CLAUDE_REL);
}

export function repoRoot(): string {
  return detectRepoRoot();
}

export function normalizePath(inputPath: string): string {
  if (!inputPath) return '';
  return String(inputPath).trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\\/g, '/');
}

export function resolveInClaude(...segments: string[]): string {
  return path.join(claudeDir(), ...segments);
}

export function resolveInRepo(...segments: string[]): string {
  return path.join(repoRoot(), ...segments);
}

/**
 * Resolve a unit-outcomes declared artifact path: an existing absolute path
 * stays absolute, '/.spec/...' resolves through the spec-root override,
 * and everything else is repo-rooted. Mirrors the batch-lane convention
 * unit-outcomes resolves with.
 */
export function resolveDeclaredArtifact(declared: string): string {
  const normalized = normalizePath(declared).replace(/^\/+/, '');
  if (normalized === '') return '';
  if (path.resolve(declared) === declared && fs.existsSync(declared)) return declared;
  if (normalized.split('/')[0] === '.spec') return resolveRepoPathField(normalized);
  return path.join(repoRoot(), normalized);
}

function specBaseDir(): string {
  const testRoot = process.env[TEST_SPEC_ROOT_ENV];
  return testRoot ? path.resolve(testRoot) : resolveInRepo('.spec');
}

export function rootSpecDir(): string {
  return specBaseDir();
}

export const REPO_ROOT_MARKERS: ReadonlySet<string> = new Set(['.spec', '.claude', '.temp']);

export function resolveRepoPathWithOps(
  context: RepoPathContext,
  inputPath: string,
): string {
  const { operations, repositoryRoot, specRoot } = context;
  const normalized = normalizePath(inputPath);
  if (/^[A-Za-z]:\//.test(normalized) || normalized.startsWith('//')) {
    return operations.resolve(inputPath);
  }

  const repoRelative = normalized.replace(/^\/+/, '');
  const firstSegment = repoRelative.split('/')[0];
  if (normalized.startsWith('/') && !REPO_ROOT_MARKERS.has(firstSegment)) {
    return operations.resolve(inputPath);
  }
  if (firstSegment === '.spec') {
    return operations.join(specRoot, ...repoRelative.split('/').slice(1));
  }
  return operations.join(repositoryRoot, ...repoRelative.split('/'));
}

export function resolveRepoPathField(inputPath: string): string {
  const repositoryRoot = repoRoot();
  const normalized = normalizePath(inputPath);
  const firstSegment = normalized.replace(/^\/+/, '').split('/')[0];
  const rootedArtifactDir = normalized.startsWith('/')
    && !normalized.startsWith('//')
    && firstSegment.length > 0
    && !REPO_ROOT_MARKERS.has(firstSegment)
    && fs.existsSync(path.join(repositoryRoot, firstSegment));
  return rootedArtifactDir
    ? path.join(repositoryRoot, ...normalized.replace(/^\/+/, '').split('/'))
    : resolveRepoPathWithOps({
        operations: path,
        repositoryRoot,
        specRoot: specBaseDir(),
      }, inputPath);
}

export function repoRelativePath(inputPath: string): string {
  let normalized = normalizePath(inputPath);
  const normalizedRepoRoot = normalizePath(repoRoot());
  const normalizedSpecRoot = normalizePath(specBaseDir());
  if (normalized.toLowerCase() === normalizedSpecRoot.toLowerCase()) return '.spec';
  if (normalized.toLowerCase().startsWith(`${normalizedSpecRoot.toLowerCase()}/`)) {
    return `.spec/${normalized.slice(normalizedSpecRoot.length + 1)}`;
  }
  if (normalizedRepoRoot) {
    const rootedPrefix = `${normalizedRepoRoot}/`;
    if (normalized.toLowerCase() === normalizedRepoRoot.toLowerCase()) return '';
    if (normalized.toLowerCase().startsWith(rootedPrefix.toLowerCase())) {
      normalized = normalized.slice(rootedPrefix.length);
    }
  }
  return normalized.replace(/^\/+/, '');
}
