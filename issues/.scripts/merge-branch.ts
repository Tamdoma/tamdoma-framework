// Usage: bun issues/.scripts/merge-branch.ts <name>
// Merge worktree-<name> into the current branch (normally main).
// Detect merge type: fast-forward, merge-commit, or conflict.
// Output: JSON { type: "fast-forward" | "merge-commit" | "conflict", commits: number }
// Exit codes: 0=success (ff or merge-commit), 1=conflict, 2=error
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { runExecFileSync } from './child-process';
import { runSpawnSync } from './child-process';
import {
  activeIssuesRoot,
  artifactTargetKey,
  branchForSlug,
  classifyCommitContainment,
  isOwnedIssueArtifactPath,
  normalizeRepoPath,
  readConfig,
  resolveIssueArtifactOwnership,
  isMergeHeldTarget,
  resolveManagedWorktree,
  assertNotDrillTarget,
  type IssueArtifactOwnership,
  type IssuesConfig,
  type ManagedWorktree
} from './lifecycle.ts';
import {
  discardStagedMergeReplay,
  finalizePendingMergeReplay,
  finalizeStagedMergeReplay,
  isMergeReplayLanded,
  stageMergeReplayProvenance,
  type MergeReplayProvenance
} from './merge-replay-provenance';
import type { ArtifactTarget } from './lifecycle/artifact-registry-model';
import { readRevisionAwareMergeGate, verificationLedgerRepoPath, type VerificationMergeGate } from './verification';
import { runMergeBranchSelfTest } from './merge-branch-self-test';

interface MergeResult {
  type: 'fast-forward' | 'merge-commit' | 'conflict';
  commits: number;
}

class MergeError extends Error {}
class MergeConflictError extends Error {
  constructor(public readonly result: MergeResult) {
    super('Merge conflict');
  }
}

export interface MergeBranchGuardEffects {
  isMergeHeldTarget(this: void, execRoot: string, target: ArtifactTarget): boolean;
  isMergeReplayLanded(this: void, execRoot: string, targetKey: string): boolean;
  resolveManagedWorktree(this: void, execRoot: string, config: IssuesConfig, name: string): ManagedWorktree | undefined;
  readMergeGate(
    this: void,
    request: {
      controlRoot: string;
      targetKey: string;
      worktreePath: string;
      planPath: string;
    }
  ): VerificationMergeGate;
}

export function execGitText(root: string, args: string[]): string {
  return runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
}

function execGitOutput(root: string, args: string[]): Buffer {
  return runExecFileSync('git', ['-C', root, ...args]);
}

export function isAncestor(root: string, ancestor: string, descendant: string): boolean {
  const result = classifyCommitContainment({
    controlRoot: root,
    target: 'merge-branch',
    candidate: ancestor,
    descendant
  });
  if (result.outcome === 'contained') return true;
  if (result.outcome === 'not-contained') return false;
  throw new MergeError(`Unable to inspect merge ancestry: ${JSON.stringify(result)}`);
}

function branchExists(root: string, branch: string): boolean {
  const result = runSpawnSync('git', ['-C', root, 'rev-parse', '--verify', branch], {
    stdio: ['ignore', 'ignore', 'ignore']
  });
  return result.status === 0;
}

interface BranchIssueArtifactDeltas {
  own: string[];
  cross: string[];
}

// Branch issue artifacts may carry only this worktree's owned issue artifacts.
function branchIssueArtifactDeltas(
  root: string,
  branch: string,
  ownership: IssueArtifactOwnership,
  issuesRoot: string
): BranchIssueArtifactDeltas {
  const base = execGitText(root, ['merge-base', 'HEAD', branch]);
  const raw = execGitText(root, ['diff', '--name-only', base, branch, '--', `${normalizeRepoPath(issuesRoot)}/`]);
  const paths = raw.length === 0 ? [] : raw.split(/\r?\n/);
  return {
    own: paths.filter((repoPath) => isOwnedIssueArtifactPath(ownership, repoPath)),
    cross: paths.filter((repoPath) => !isOwnedIssueArtifactPath(ownership, repoPath))
  };
}

function mergeFailedWithConflict(result: ReturnType<typeof runSpawnSync>): boolean {
  return (
    result.stderr.includes('CONFLICT') ||
    result.stdout.includes('CONFLICT') ||
    result.stderr.includes('Automatic merge failed')
  );
}

export function conflictedPaths(root: string): string[] {
  const raw = execGitText(root, ['diff', '--name-only', '--diff-filter=U']);
  return raw.length === 0 ? [] : raw.split(/\r?\n/);
}

function restoreOwnIssueRoot(root: string, preMergeHead: string, ownership: IssueArtifactOwnership): void {
  for (const repoPath of [ownership.artifactRoot, ...ownership.sharedArtifactPaths]) {
    execGitText(root, ['rm', '-r', '--cached', '--ignore-unmatch', '--', repoPath]);
    fs.rmSync(path.join(root, repoPath), { recursive: true, force: true });
    execGitText(root, ['checkout', preMergeHead, '--', repoPath]);
  }
}

function mergeOwnIssueArtifactDeltas(execRoot: string, branch: string, ownership: IssueArtifactOwnership): MergeResult {
  const commitLog = execGitText(execRoot, ['log', `HEAD..${branch}`, '--oneline']);
  const commits = commitLog ? commitLog.split('\n').length : 0;
  const preMergeHead = execGitText(execRoot, ['rev-parse', 'HEAD']);
  const result = runSpawnSync('git', ['-C', execRoot, 'merge', branch, '--no-edit', '--no-ff', '--no-commit'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });

  if (result.status !== 0) {
    if (!mergeFailedWithConflict(result)) {
      throw new MergeError(`Merge failed: ${result.stderr || result.stdout}`);
    }
    const conflicts = conflictedPaths(execRoot);
    if (!conflicts.every((repoPath) => isOwnedIssueArtifactPath(ownership, repoPath))) {
      restoreOwnIssueRoot(execRoot, preMergeHead, ownership);
      throw new MergeConflictError({ type: 'conflict', commits });
    }
  }

  restoreOwnIssueRoot(execRoot, preMergeHead, ownership);
  execGitText(execRoot, ['commit', '--no-edit']);
  return { type: 'merge-commit', commits };
}

interface MergeGuardRequest {
  execRoot: string;
  worktreeName: string;
  ownership: IssueArtifactOwnership;
  target: ArtifactTarget;
  targetKey: string;
  config: ReturnType<typeof readConfig>;
  effects: MergeBranchGuardEffects;
}

// Parking is mandatory: only a merge-drain release (merge.park -> merge.execute) opens this gate.
function assertMergeReleased(request: MergeGuardRequest): void {
  const { execRoot, worktreeName, ownership, target, targetKey, config, effects } = request;
  const runStatusPath = path.join(execRoot, ownership.artifactRoot, 'run-status.yaml');
  const record = fs.existsSync(runStatusPath)
    ? (yaml.load(fs.readFileSync(runStatusPath, 'utf8')) as { next_step?: unknown })
    : undefined;
  const nextStep = record?.next_step;
  if (nextStep !== 'merge.execute') {
    throw new MergeError(
      `Merge for "${worktreeName}" is not released: run-status next_step is ${JSON.stringify(nextStep ?? 'absent')}. Parking is mandatory; release the parked target through "bun issues/.scripts/merge-drain.ts release".`
    );
  }
  if (effects.isMergeHeldTarget(execRoot, target)) {
    const targetArguments =
      target.target === 'issue' ? `issue ${target.slug}` : `series ${target.series} ${target.leaf}`;
    throw new MergeError(
      `Merge for ${JSON.stringify({ target: targetKey, hold: 'yes' })} is refused by merge hold. Clear it with "bun issues/.scripts/lifecycle.ts merge-hold ${targetArguments} no --message <reason>".`
    );
  }
  const landedReplay = effects.isMergeReplayLanded(execRoot, targetKey);
  if (landedReplay) return;
  const managedWorktree = effects.resolveManagedWorktree(execRoot, config, worktreeName);
  if (managedWorktree === undefined) {
    throw new MergeError(
      `Merge for ${JSON.stringify({ target: targetKey, worktree: worktreeName, managedRoot: config.worktree_root })} requires a concrete managed worktree.`
    );
  }
  const gate = effects.readMergeGate({
    controlRoot: execRoot,
    targetKey,
    worktreePath: path.resolve(execRoot, managedWorktree.path),
    planPath: path.join(ownership.artifactRoot, 'implementation', 'plan.md')
  });
  if (gate.kind !== 'satisfied') {
    throw new MergeError(
      `Merge for ${JSON.stringify({ target: targetKey, worktree: worktreeName })} is blocked by verification gate ${JSON.stringify({ reason: gate.reason, ledgerPath: verificationLedgerRepoPath(targetKey) })}.`
    );
  }
}

function ownershipTarget(ownership: IssueArtifactOwnership): ArtifactTarget {
  return ownership.kind === 'standalone'
    ? { target: 'issue', slug: ownership.slug }
    : { target: 'series', series: ownership.series, leaf: ownership.slug };
}

function recordMergedHead(execRoot: string, targetKey: string): void {
  const headCommit = execGitText(execRoot, ['rev-parse', 'HEAD']);
  finalizeStagedMergeReplay({
    execRoot,
    targetKey,
    headCommit
  });
}

function mergeOwnWithProvenance(request: {
  execRoot: string;
  branch: string;
  ownership: IssueArtifactOwnership;
  targetKey: string;
}): MergeResult {
  try {
    const result = mergeOwnIssueArtifactDeltas(request.execRoot, request.branch, request.ownership);
    recordMergedHead(request.execRoot, request.targetKey);
    return result;
  } catch (error) {
    if (error instanceof MergeError) discardStagedMergeReplay(request.execRoot, request.targetKey);
    throw error;
  }
}

function mergeRegularWithProvenance(execRoot: string, branch: string, targetKey: string): MergeResult {
  const commitLog = execGitText(execRoot, ['log', `HEAD..${branch}`, '--oneline']);
  const commits = commitLog ? commitLog.split('\n').length : 0;
  const mergeType =
    isAncestor(execRoot, branch, 'HEAD') || isAncestor(execRoot, 'HEAD', branch) ? 'fast-forward' : 'merge-commit';
  const result = runSpawnSync('git', ['-C', execRoot, 'merge', branch, '--no-edit'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  if (result.status === 0) {
    recordMergedHead(execRoot, targetKey);
    return { type: mergeType, commits };
  }
  if (mergeFailedWithConflict(result)) {
    throw new MergeConflictError({ type: 'conflict', commits });
  }
  discardStagedMergeReplay(execRoot, targetKey);
  throw new MergeError(`Merge failed: ${result.stderr || result.stdout}`);
}

function recoveredMergeResult(
  execRoot: string,
  targetKey: string,
  pending: readonly MergeReplayProvenance[]
): MergeResult | undefined {
  const recovered = pending.filter((record) => artifactTargetKey(record.target) === targetKey);
  if (recovered.length === 0) return undefined;
  if (recovered.length !== 1) throw new MergeError(`Multiple pending merge replay records for ${targetKey}`);
  const record = recovered[0];
  const currentHead = execGitText(execRoot, ['rev-parse', 'HEAD']);
  if (!isAncestor(execRoot, record.head, currentHead))
    throw new MergeError(
      `Recovered merge replay head is not an ancestor of current HEAD ${JSON.stringify({ targetKey, recorded: record.head, current: currentHead })}`
    );
  return { type: 'merge-commit', commits: 0 };
}

const productionMergeGuardEffects: MergeBranchGuardEffects = {
  isMergeHeldTarget,
  isMergeReplayLanded,
  resolveManagedWorktree,
  readMergeGate: readRevisionAwareMergeGate
};

function runMergeWithGuardEffects(
  execRoot: string,
  worktreeName: string,
  effects: MergeBranchGuardEffects
): MergeResult {
  const config = readConfig(execRoot);
  const branch = branchForSlug(worktreeName, config);
  const ownership = resolveIssueArtifactOwnership(execRoot, worktreeName);
  const target = ownershipTarget(ownership);
  const targetKey = artifactTargetKey(target);
  assertNotDrillTarget(execRoot, target, 'merge');
  assertMergeReleased({ execRoot, worktreeName, ownership, target, targetKey, config, effects });
  const pending = finalizePendingMergeReplay(execRoot);
  const recovered = recoveredMergeResult(execRoot, targetKey, pending);
  if (recovered !== undefined) return recovered;
  if (!branchExists(execRoot, branch)) {
    throw new MergeError(`Branch "${branch}" does not exist.`);
  }

  const issueArtifactDeltas = branchIssueArtifactDeltas(execRoot, branch, ownership, activeIssuesRoot(config));
  if (issueArtifactDeltas.cross.length > 0) {
    throw new MergeError(
      `Branch "${branch}" carries cross-issue artifact deltas ${JSON.stringify({ paths: issueArtifactDeltas.cross, remedy: 'move or author those issue artifacts from the primary checkout control root' })}`
    );
  }

  const baseCommit = execGitText(execRoot, ['rev-parse', 'HEAD']);
  const sourceCommit = execGitText(execRoot, ['rev-parse', branch]);
  const sourcePatch = execGitOutput(execRoot, ['diff', '--binary', '--full-index', baseCommit, sourceCommit]);
  stageMergeReplayProvenance({
    execRoot,
    target,
    rootPath: ownership.artifactRoot,
    branch,
    sourceCommit,
    baseCommit,
    patch: sourcePatch
  });
  return issueArtifactDeltas.own.length > 0
    ? mergeOwnWithProvenance({ execRoot, branch, ownership, targetKey })
    : mergeRegularWithProvenance(execRoot, branch, targetKey);
}

export function runMerge(execRoot: string, worktreeName: string): MergeResult {
  return runMergeWithGuardEffects(execRoot, worktreeName, productionMergeGuardEffects);
}

export function writeFixtureFile(root: string, repoPath: string, content: string): void {
  const absolutePath = path.join(root, repoPath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  fs.writeFileSync(absolutePath, content, 'utf8');
}

export function createFixtureRepo(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issues-merge-branch-'));
  writeFixtureFile(
    root,
    'issues/config.yaml',
    [
      'issues_root: issues',
      'scripts_dir: issues/.scripts',
      'worktree_root: issues/worktrees',
      'branch_prefix: worktree-',
      'grounding: none',
      ''
    ].join('\n')
  );
  writeFixtureFile(
    root,
    'issues/open/sample/state.yaml',
    "slug: sample\nphase: I-ready\ncreated: '2026-05-31T08:17:17+02:00'\n"
  );
  writeFixtureFile(root, 'issues/open/sample/implementation/plan.md', '# Plan\n\nControl-root plan.\n');
  writeFixtureFile(
    root,
    'issues/open/clean/state.yaml',
    "slug: clean\nphase: I-ready\ncreated: '2026-05-31T08:17:17+02:00'\n"
  );
  writeFixtureFile(
    root,
    'issues/open/blocked/state.yaml',
    "slug: blocked\nphase: I-ready\ncreated: '2026-05-31T08:17:17+02:00'\n"
  );
  writeFixtureFile(
    root,
    'issues/open/other/state.yaml',
    "slug: other\nphase: I-ready\ncreated: '2026-05-31T08:17:17+02:00'\n"
  );
  writeFixtureFile(
    root,
    'issues/open/series/state.yaml',
    "series: series\ncreated: '2026-05-31T08:17:17+02:00'\nleaves:\n  leaf: { phase: I-ready, created: '2026-05-31T08:17:17+02:00' }\n  sibling: { phase: I-ready, created: '2026-05-31T08:17:17+02:00' }\n"
  );
  writeFixtureFile(
    root,
    'issues/open/series/SERIES.md',
    '# series\n\n| Order | Mode | Leaf | File |\n|---|---|---|---|\n| 01 | p | leaf | `01-leaf/01p-leaf/` |\n| 02 | p | sibling | `02-sibling/02p-sibling/` |\n'
  );
  writeFixtureFile(
    root,
    'issues/open/series/01-leaf/01p-leaf/implementation/plan.md',
    '# Leaf plan\n\nControl-root plan.\n'
  );
  writeFixtureFile(root, 'issues/open/series/02-sibling/02p-sibling/implementation/plan.md', '# Sibling plan\n');
  writeFixtureFile(root, 'issues/open/series.md', '# Series seed\n');
  for (const releasedRunStatusRoot of [
    'issues/open/sample',
    'issues/open/clean',
    'issues/open/blocked',
    'issues/open/other',
    'issues/open/series/01-leaf/01p-leaf',
    'issues/open/series/02-sibling/02p-sibling'
  ]) {
    writeFixtureFile(root, `${releasedRunStatusRoot}/run-status.yaml`, 'next_step: merge.execute\n');
  }
  writeFixtureFile(root, 'src/base.txt', 'base\n');
  runExecFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  execGitText(root, ['config', 'user.name', 'Fixture']);
  execGitText(root, ['config', 'user.email', 'fixture@example.com']);
  execGitText(root, ['add', '.']);
  execGitText(root, ['commit', '-m', 'fixture']);
  return root;
}

if (import.meta.main) {
  if (process.argv.includes('--self-test')) {
    const fixtureGuardEffects: MergeBranchGuardEffects = {
      isMergeHeldTarget,
      isMergeReplayLanded,
      resolveManagedWorktree: (_execRoot, config, name) => ({
        name,
        path: normalizeRepoPath(path.join(config.worktree_root, name)),
        branch: branchForSlug(name, config)
      }),
      readMergeGate: () => ({ kind: 'satisfied', entryId: 'fixture', command: 'fixture' })
    };
    runMergeBranchSelfTest({
      conflictedPaths,
      createFixtureRepo,
      execGitText,
      isAncestor,
      guardEffects: fixtureGuardEffects,
      runMerge: (execRoot, worktreeName) => runMergeWithGuardEffects(execRoot, worktreeName, fixtureGuardEffects),
      runProductionMerge: runMerge,
      runMergeWithGuardEffects,
      writeFixtureFile
    });
  } else {
    const name = process.argv[2];
    if (!name || process.argv.length !== 3) {
      console.error('Usage: merge-branch.ts <worktree-name>');
      process.exit(2);
    }

    const execRoot = runExecFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
    try {
      console.log(JSON.stringify(runMerge(execRoot, name)));
    } catch (error) {
      if (error instanceof MergeConflictError) {
        console.log(JSON.stringify(error.result));
        process.exit(1);
      }
      if (!(error instanceof MergeError)) throw error;
      console.error(error.message);
      process.exit(2);
    }
  }
}
