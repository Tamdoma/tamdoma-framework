// Usage: bun issues/.scripts/create-worktree.ts <name>
// Create the configured managed worktree for the issue name.
// Exit codes: 0=success, 1=error
import { runExecFileSync, runSpawnSync } from './child-process';
import * as fs from 'fs';
import * as path from 'path';
import { provisionWorktreeDependencies, worktreeInstallCommand } from './lifecycle/worktree-provision';
import {
  activeIssuesRoot,
  branchForSlug,
  discoverSeriesStates,
  parseIssueState,
  readArtifactRegistry,
  readConfig,
  recordArtifact,
  renderRecordArtifactCommand,
  resolveControlRoot,
  type ArtifactTarget,
  type WorktreeArtifactRecord
} from './lifecycle.ts';

export interface WorktreeEntry {
  path: string;
  branch: string;
}

export interface CreateWorktreeResult {
  name: string;
  path: string;
  branch: string;
}

export class CreateWorktreeError extends Error {}

function normalizePath(value: string): string {
  return value.replace(/\\/g, '/').replace(/\/$/, '');
}

function branchName(ref: string): string {
  return ref.replace('refs/heads/', '');
}

function createControlRoot(execRoot: string): string {
  const config = readConfig(execRoot);
  const normalizedExecRoot = `${normalizePath(path.resolve(execRoot)).toLowerCase()}/`;
  const managedMarker = `/${normalizePath(config.worktree_root).toLowerCase()}/`;
  return normalizedExecRoot.includes(managedMarker) ? resolveControlRoot(execRoot, config) : path.resolve(execRoot);
}

export function parseWorktrees(raw: string): WorktreeEntry[] {
  const entries: WorktreeEntry[] = [];
  let current: Partial<WorktreeEntry> = {};
  for (const line of raw.split('\n')) {
    if (line.startsWith('worktree ')) current = { path: line.slice('worktree '.length).trim() };
    else if (line.startsWith('branch ')) current.branch = line.slice('branch '.length).trim();
    else if (line === '') {
      if (current.path !== undefined && current.branch !== undefined) entries.push(current as WorktreeEntry);
      current = {};
    }
  }
  if (current.path !== undefined && current.branch !== undefined) entries.push(current as WorktreeEntry);
  return entries;
}

export function worktreeTargetIndex(execRoot: string, names: string[]): Map<string, ArtifactTarget[]> {
  const config = readConfig(execRoot);
  const seriesStates = discoverSeriesStates(execRoot, config);
  return new Map(
    names.map((name) => {
      const issueStatePath = path.join(execRoot, activeIssuesRoot(config), name, 'state.yaml');
      const issueTargets: ArtifactTarget[] = fs.existsSync(issueStatePath)
        ? [
            {
              target: 'issue',
              slug: parseIssueState(
                fs.readFileSync(issueStatePath, 'utf8'),
                normalizePath(path.relative(execRoot, issueStatePath))
              ).slug
            }
          ]
        : [];
      const seriesTargets: ArtifactTarget[] = seriesStates
        .filter((series) => series.leaves[name] !== undefined)
        .map((series) => ({ target: 'series', series: series.series, leaf: name }));
      return [name, [...issueTargets, ...seriesTargets]];
    })
  );
}

export function worktreeTargets(execRoot: string, name: string): ArtifactTarget[] {
  return worktreeTargetIndex(execRoot, [name]).get(name) ?? [];
}

export function resolveWorktreeTarget(execRoot: string, name: string): ArtifactTarget {
  const targets = worktreeTargets(execRoot, name);
  if (targets.length !== 1)
    throw new CreateWorktreeError(
      `Expected exactly one explicit lifecycle target before worktree creation ${JSON.stringify({ name, targets })}`
    );
  return targets[0];
}

function worktreeList(execRoot: string): WorktreeEntry[] {
  return parseWorktrees(
    runExecFileSync('git', ['-C', execRoot, 'worktree', 'list', '--porcelain'], { encoding: 'utf8' })
  );
}

function recordObserved(execRoot: string, target: ArtifactTarget, observed: WorktreeEntry): void {
  const artifact: WorktreeArtifactRecord = {
    kind: 'worktree',
    path: normalizePath(path.resolve(observed.path)),
    branch: branchName(observed.branch)
  };
  try {
    recordArtifact({ execRoot, target, artifact });
  } catch (error) {
    throw new CreateWorktreeError(
      `Worktree exists but artifact recording failed ${JSON.stringify({ target, artifact, recovery: renderRecordArtifactCommand(target, artifact) })}`,
      { cause: error }
    );
  }
}

// The surfaces the reconciler's per-repo lanes vary: the repo the worktree is added to, the
// directory it lands in, the ref its branch starts from, and the leaf root holding config, the leaf
// folder, and the artifact registry. Omitted, each keeps the fork's own behaviour.
//
// `target` is the fifth: the lifecycle target the created worktree is registered against. The
// default resolver reads the leaf's state.yaml through the legacy issue codec, which refuses the
// reconciler's own state schema; a caller that already knows the target passes it and the worktree
// is still registered exactly as before.
export interface ManagedWorktreeOptions {
  repoRoot?: string;
  worktreeRoot?: string;
  branchBase?: string;
  leafRoot?: string;
  target?: ArtifactTarget;
}

interface WorktreeSlot {
  readonly repoRoot: string;
  readonly name: string;
  readonly dir: string;
  readonly branch: string;
}

// The registration this name already holds: the matching worktree's path, or nothing. A worktree
// sitting on the path under another branch, or on the branch at another path, is refused rather
// than adopted.
function registeredWorktree(slot: WorktreeSlot): string | undefined {
  const { repoRoot, name, dir, branch } = slot;
  const normalizedDir = normalizePath(path.resolve(dir));
  const before = worktreeList(repoRoot);
  const exact = before.find(
    (entry) => normalizePath(path.resolve(entry.path)) === normalizedDir && branchName(entry.branch) === branch
  );
  if (exact !== undefined) return exact.path;
  const pathConflict = before.find((entry) => normalizePath(path.resolve(entry.path)) === normalizedDir);
  if (pathConflict !== undefined)
    throw new CreateWorktreeError(
      `Worktree path conflict for "${name}": expected ${dir} on branch ${branch}, found branch ${branchName(pathConflict.branch)}.`
    );
  const branchConflict = before.find((entry) => branchName(entry.branch) === branch);
  if (branchConflict !== undefined)
    throw new CreateWorktreeError(
      `Worktree branch conflict for "${name}": expected ${branch} at ${dir}, found at ${branchConflict.path}.`
    );
  return undefined;
}

// The worktree git adds: an existing branch is checked out where it stands, and a new one is cut
// from the configured base.
function addWorktree(slot: WorktreeSlot, branchBase: string): void {
  const { repoRoot, name, dir, branch } = slot;
  fs.mkdirSync(path.dirname(dir), { recursive: true });
  const branchExists =
    runSpawnSync('git', ['-C', repoRoot, 'rev-parse', '--verify', `refs/heads/${branch}`], { stdio: 'ignore' })
      .status === 0;
  const addArgs = branchExists ? ['worktree', 'add', dir, branch] : ['worktree', 'add', '-b', branch, dir, branchBase];
  const add = runSpawnSync('git', ['-C', repoRoot, ...addArgs], { stdio: 'inherit' });
  if (add.status !== 0)
    throw new CreateWorktreeError(
      `git ${addArgs.join(' ')} failed for worktree "${name}" at ${dir} on branch "${branch}"`
    );
}

export function createManagedWorktree(
  execRoot: string,
  name: string,
  options: ManagedWorktreeOptions = {}
): CreateWorktreeResult {
  const leafRoot = options.leafRoot === undefined ? createControlRoot(execRoot) : path.resolve(options.leafRoot);
  const target = options.target ?? resolveWorktreeTarget(leafRoot, name);
  const config = readConfig(leafRoot);
  const repoRoot = options.repoRoot === undefined ? leafRoot : path.resolve(options.repoRoot);
  const worktreeRoot = options.worktreeRoot ?? config.worktree_root;
  const branchBase = options.branchBase ?? 'HEAD';
  const branch = branchForSlug(name, config);
  const dir = path.join(repoRoot, worktreeRoot, name);
  const normalizedDir = normalizePath(path.resolve(dir));
  const existing = registeredWorktree({ repoRoot, name, dir, branch });
  if (existing !== undefined) {
    provisionWorktreeDependencies(existing);
    return { name, path: normalizePath(path.relative(repoRoot, existing)), branch };
  }

  addWorktree({ repoRoot, name, dir, branch }, branchBase);
  const observed = worktreeList(repoRoot).find(
    (entry) => normalizePath(path.resolve(entry.path)) === normalizedDir && branchName(entry.branch) === branch
  );
  if (observed === undefined)
    throw new CreateWorktreeError(
      `git worktree add succeeded but its result was not observed ${JSON.stringify({ name, path: normalizedDir, branch })}`
    );
  recordObserved(leafRoot, target, observed);
  provisionWorktreeDependencies(observed.path);
  return { name, path: normalizePath(path.relative(repoRoot, observed.path)), branch: branchName(observed.branch) };
}

function assertSelfTest(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

type CreateFixtureRepo = () => { root: string };

function runParserSelfTest(): void {
  const parsed = parseWorktrees(
    'worktree C:/repo\nHEAD abc\nbranch refs/heads/main\n\nworktree C:/repo/issues/worktrees/a\nHEAD def\nbranch refs/heads/worktree-a\n'
  );
  assertSelfTest(
    parsed.length === 2 &&
      parsed[1].path === 'C:/repo/issues/worktrees/a' &&
      branchName(parsed[1].branch) === 'worktree-a',
    'expected post-add porcelain parsing'
  );
}

function runObservedCreationSelfTest(createFixtureRepo: CreateFixtureRepo): void {
  const target: ArtifactTarget = { target: 'series', series: 'series', leaf: 'folder' };
  const created = createFixtureRepo();
  try {
    const result = createManagedWorktree(created.root, 'folder');
    const observedPath = normalizePath(path.resolve(created.root, 'issues', 'worktrees', 'folder'));
    assertSelfTest(
      JSON.stringify(result) ===
        JSON.stringify({ name: 'folder', path: 'issues/worktrees/folder', branch: 'worktree-folder' }),
      'expected observed createManagedWorktree result'
    );
    assertSelfTest(
      worktreeList(created.root).some(
        (entry) =>
          normalizePath(path.resolve(entry.path)) === observedPath && entry.branch === 'refs/heads/worktree-folder'
      ),
      'expected created worktree in fresh Git porcelain'
    );
    assertSelfTest(
      JSON.stringify(readArtifactRegistry(created.root, target)?.artifacts) ===
        JSON.stringify([{ kind: 'worktree', path: observedPath, branch: 'worktree-folder' }]),
      'expected registry identity from observed Git result'
    );
  } finally {
    fs.rmSync(created.root, { recursive: true, force: true });
  }
}

function runFailForwardSelfTest(createFixtureRepo: CreateFixtureRepo): void {
  const target: ArtifactTarget = { target: 'series', series: 'series', leaf: 'folder' };
  const conflicted = createFixtureRepo();
  try {
    const existing: WorktreeArtifactRecord = {
      kind: 'worktree',
      path: 'C:/conflicting/path',
      branch: 'worktree-folder'
    };
    recordArtifact({ execRoot: conflicted.root, target, artifact: existing });
    const requested: WorktreeArtifactRecord = {
      kind: 'worktree',
      path: normalizePath(path.resolve(conflicted.root, 'issues', 'worktrees', 'folder')),
      branch: 'worktree-folder'
    };
    const recovery = renderRecordArtifactCommand(target, requested);
    try {
      createManagedWorktree(conflicted.root, 'folder');
      throw new Error('expected fail-forward artifact recording conflict');
    } catch (error) {
      if (!(error instanceof CreateWorktreeError)) throw error;
      assertSelfTest(
        error.message ===
          `Worktree exists but artifact recording failed ${JSON.stringify({ target, artifact: requested, recovery })}`,
        'expected complete proof-backed recovery command'
      );
      const expectedConflict = {
        target: 'series:series:folder',
        filePath: normalizePath(
          path.join(conflicted.root, 'issues', 'run', 'lifecycle', 'series%3Aseries%3Afolder.json')
        ),
        existing,
        requested
      };
      assertSelfTest(
        error.cause instanceof Error &&
          error.cause.message === `Artifact identity conflict ${JSON.stringify(expectedConflict)}`,
        'expected exact artifact conflict target, filePath, existing, and requested diagnostics'
      );
    }
    assertSelfTest(
      worktreeList(conflicted.root).some(
        (entry) =>
          normalizePath(path.resolve(entry.path)) === requested.path && entry.branch === 'refs/heads/worktree-folder'
      ),
      'expected recording failure to preserve the created worktree'
    );
  } finally {
    fs.rmSync(conflicted.root, { recursive: true, force: true });
  }
}

function runInstallCommandSelfTest(createFixtureRepo: CreateFixtureRepo): void {
  const created = createFixtureRepo();
  try {
    assertSelfTest(
      worktreeInstallCommand(created.root) === undefined,
      'expected no install command without a script manifest'
    );
    const manifestDir = path.join(created.root, 'issues', '.scripts');
    fs.mkdirSync(manifestDir, { recursive: true });
    fs.writeFileSync(path.join(manifestDir, 'package.json'), '{"name":"fixture-scripts"}\n', 'utf8');
    const command = worktreeInstallCommand(created.root);
    assertSelfTest(
      command !== undefined &&
        normalizePath(command.cwd) === normalizePath(manifestDir) &&
        command.argv.join(' ') === 'bun install --frozen-lockfile',
      'expected the frozen-lockfile install command against the worktree manifest'
    );
  } finally {
    fs.rmSync(created.root, { recursive: true, force: true });
  }
}

async function runSelfTest(): Promise<void> {
  runParserSelfTest();
  const { createFixtureRepo } = await import('./lifecycle/self-test-support');
  runObservedCreationSelfTest(createFixtureRepo);
  runFailForwardSelfTest(createFixtureRepo);
  runInstallCommandSelfTest(createFixtureRepo);
}

function runCli(): void {
  const name = process.argv[2];
  if (name === undefined || process.argv.length !== 3) {
    // `console.error` colours its output red, pipe or not, so a caller parsing this CLI's stderr
    // only receives the message itself when it is written directly.
    process.stderr.write('Usage: create-worktree.ts <worktree-name>\n');
    process.exitCode = 1;
    return;
  }
  const execRoot = runExecFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  try {
    console.log(JSON.stringify(createManagedWorktree(execRoot, name)));
  } catch (error) {
    if (!(error instanceof CreateWorktreeError)) throw error;
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  if (process.argv[2] === '--self-test' && process.argv.length === 3) {
    runSelfTest()
      .then(() => console.log('create-worktree: self-test ok'))
      .catch((error: Error) => {
        process.stderr.write(`${error.message}\n`);
        process.exitCode = 1;
      });
  } else runCli();
}
