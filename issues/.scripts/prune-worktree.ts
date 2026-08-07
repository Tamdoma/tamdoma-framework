// Usage: bun issues/.scripts/prune-worktree.ts <name>
// Remove the configured managed worktree for the issue name.
// Exit codes: 0=success, 1=error
import { execFileSync, spawnSync } from 'child_process';
import * as path from 'path';
import {
  isOwnedIssueArtifactPath,
  artifactTargetKey,
  classifyCommitContainment,
  normalizeRepoPath,
  readArtifactRegistry,
  renderRecordArtifactCommand,
  retireArtifact,
  retireMergedWorktreeArtifact,
  resolveIssueArtifactOwnership,
  type ArtifactTarget,
  type IssueArtifactOwnership,
  type MergedCommitTerminalProof
} from './lifecycle.ts';
import { parseWorktrees } from './create-worktree';

interface PruneResult {
  name: string;
  path: string;
  branch: string;
  forced: boolean;
}

export function gitText(root: string, args: string[]): string {
  return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
}

function branchTip(root: string, target: ArtifactTarget, branch: string): string {
  const args = ['-C', root, 'rev-parse', '--verify', `refs/heads/${branch}^{commit}`];
  const result = spawnSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  if (result.status !== 0)
    throw new Error(
      `Worktree branch-tip proof failed ${JSON.stringify({ operation: 'git', args, cwd: root, status: result.status, signal: result.signal, stdout: result.stdout, stderr: result.stderr, target: artifactTargetKey(target) })}`
    );
  return result.stdout.trim();
}

function mergedCommitProof(
  root: string,
  target: ArtifactTarget,
  branch: string
): MergedCommitTerminalProof | undefined {
  const commit = branchTip(root, target, branch);
  const containment = classifyCommitContainment({
    controlRoot: root,
    target: artifactTargetKey(target),
    candidate: commit,
    descendant: 'HEAD'
  });
  if (containment.outcome === 'command-error')
    throw new Error(`Worktree merge proof failed ${JSON.stringify(containment)}`);
  return containment.outcome === 'contained' ? { kind: 'merged-commit', commit } : undefined;
}

function porcelainPaths(porcelainZ: string): string[] {
  const entries = porcelainZ.split('\0').filter((entry) => entry.length > 0);
  const paths: string[] = [];
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    const status = entry.slice(0, 2);
    paths.push(normalizeRepoPath(entry.slice(3)));
    if (status.includes('R') || status.includes('C')) {
      index++;
      paths.push(normalizeRepoPath(entries[index]));
    }
  }
  return paths;
}

export function dirtOutsideBoundary(porcelainZ: string, ownership: IssueArtifactOwnership): string[] {
  return porcelainPaths(porcelainZ).filter((repoPath) => !isOwnedIssueArtifactPath(ownership, repoPath));
}

interface RemoveCommandResult {
  status: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
}

function runGitRemoveCommand(execRoot: string, args: string[]): RemoveCommandResult {
  return spawnSync('git', ['-C', execRoot, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

type WorktreeEntry = ReturnType<typeof parseWorktrees>[number];

function matchingWorktreeEntry(
  entries: readonly WorktreeEntry[],
  dir: string,
  branch: string
): WorktreeEntry | undefined {
  return entries.find(
    (entry) => path.resolve(entry.path) === path.resolve(dir) && entry.branch.replace('refs/heads/', '') === branch
  );
}

function unrecordedWorktreeError(entries: readonly WorktreeEntry[], name: string, target: ArtifactTarget): Error {
  const proven = entries.filter((entry) => path.basename(path.resolve(entry.path)) === name);
  const recovery =
    proven.length === 1
      ? renderRecordArtifactCommand(target, {
          kind: 'worktree',
          path: path.resolve(proven[0].path).replace(/\\/g, '/'),
          branch: proven[0].branch.replace('refs/heads/', '')
        })
      : undefined;
  return new Error(`Refusing to remove unrecorded worktree ${JSON.stringify({ name, target, recovery })}`);
}

function ownedDirtForcesRemoval(name: string, dir: string, branch: string, ownership: IssueArtifactOwnership): boolean {
  const porcelain = gitText(dir, ['status', '--porcelain', '-z']);
  const outside = dirtOutsideBoundary(porcelain, ownership);
  if (outside.length > 0) {
    throw new Error(
      `Refusing to remove dirty worktree ${JSON.stringify({ name, path: dir.replace(/\\/g, '/'), branch, offendingPaths: outside })}`
    );
  }
  return porcelain.length > 0;
}

function removeObservedWorktree(request: {
  execRoot: string;
  name: string;
  dir: string;
  branch: string;
  forced: boolean;
  runRemoveCommand: (execRoot: string, args: string[]) => RemoveCommandResult;
}): void {
  const { execRoot, name, dir, branch, forced, runRemoveCommand } = request;
  const args = forced ? ['worktree', 'remove', '--force', dir] : ['worktree', 'remove', dir];
  const result = runRemoveCommand(execRoot, args);
  if (result.status === 0) return;
  // git worktree remove is non-atomic: on Windows a pinned directory fails the delete after the
  // worktree is already deregistered, so retirement keys off the registration, not the exit code.
  const remaining = matchingWorktreeEntry(
    parseWorktrees(gitText(execRoot, ['worktree', 'list', '--porcelain'])),
    dir,
    branch
  );
  if (remaining !== undefined) {
    throw new Error(
      `git worktree remove failed for worktree "${name}" at ${dir} on branch "${branch}" ${JSON.stringify({ operation: 'git', args: ['-C', execRoot, ...args], status: result.status, signal: result.signal, stdout: result.stdout, stderr: result.stderr })}`
    );
  }
}

export function removeManagedWorktree(
  execRoot: string,
  name: string,
  runRemoveCommand: (execRoot: string, args: string[]) => RemoveCommandResult = runGitRemoveCommand
): PruneResult {
  const ownership = resolveIssueArtifactOwnership(execRoot, name);
  const target: ArtifactTarget =
    ownership.kind === 'standalone'
      ? { target: 'issue', slug: ownership.slug }
      : { target: 'series', series: ownership.series, leaf: ownership.slug };
  const entries = parseWorktrees(gitText(execRoot, ['worktree', 'list', '--porcelain']));
  const record = readArtifactRegistry(execRoot, target)?.artifacts.find((artifact) => artifact.kind === 'worktree');
  if (record === undefined) throw unrecordedWorktreeError(entries, name, target);
  const dir = record.path;
  const branch = record.branch;
  const observed = matchingWorktreeEntry(entries, dir, branch);
  // An entry at the recorded path on another branch is a conflicting artifact, never proof of
  // completion; no registration at all proves a prior removal already deleted the worktree, so
  // prune settles the stranded record instead of refusing.
  if (observed === undefined && entries.some((entry) => path.resolve(entry.path) === path.resolve(dir)))
    throw new Error(
      `Refusing to remove unproven recorded worktree ${JSON.stringify({ name, target, path: dir, branch })}`
    );
  const forced = observed === undefined ? false : ownedDirtForcesRemoval(name, dir, branch, ownership);

  const terminalProof = mergedCommitProof(execRoot, target, branch);

  if (observed !== undefined) removeObservedWorktree({ execRoot, name, dir, branch, forced, runRemoveCommand });
  if (terminalProof !== undefined)
    retireMergedWorktreeArtifact({
      execRoot,
      target,
      artifact: record,
      proof: terminalProof
    });
  else retireArtifact({ execRoot, target, artifact: record });
  return { name, path: dir.replace(/\\/g, '/'), branch, forced };
}

async function runCli(): Promise<void> {
  const name = process.argv[2];
  if (name === '--self-test' && process.argv.length === 3) {
    const { runSelfTest } = await import('./prune-worktree-self-test.ts');
    runSelfTest();
    return;
  }
  if (!name || process.argv.length !== 3) {
    console.error('Usage: prune-worktree.ts <worktree-name>');
    process.exit(1);
  }

  const execRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  console.log(JSON.stringify(removeManagedWorktree(execRoot, name)));
}

if (require.main === module) {
  await runCli();
}
