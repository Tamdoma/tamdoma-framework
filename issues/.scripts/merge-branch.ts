// Usage: bun issues/.scripts/merge-branch.ts <name> --verdict <commit> --base <commit>
// Merge worktree-<name> into the current branch (normally main).
// Detect merge type: fast-forward, merge-commit, or conflict.
// Output: JSON { type: "fast-forward" | "merge-commit" | "conflict", commits: number }
// Exit codes: 0=success (ff or merge-commit), 1=conflict, 2=error
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { runExecFileSync } from './child-process';
import { runSpawnSync } from './child-process';
import {
  ISSUE_PHASES,
  activeIssuesRoot,
  issueDir,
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
import { loadYamlMap } from './lifecycle/run-status-protocol';
import type { ArtifactTarget } from './lifecycle/artifact-registry-model';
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
  isMergeReplayLanded(this: void, execRoot: string, targetKey: string, leafRoot: string): boolean;
  resolveManagedWorktree(this: void, execRoot: string, config: IssuesConfig, name: string): ManagedWorktree | undefined;
  readChunkGate(this: void, request: { repoRoot: string; branch: string; slug: string }): ChunkGateVerdict;
}

// The caller's committed proof that this merge is allowed to run: the verifier's merge-ready verdict
// commit, and the default-branch commit its freshness check passed against. Both are asserted against
// git here, so the script never reads the verdict itself.
export interface MergePrecondition {
  readonly verdictCommit: string;
  readonly baseCommit: string;
}

export type ChunkGateVerdict = { kind: 'satisfied' } | { kind: 'blocked'; missing: readonly string[] };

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

// The fork's gate artifacts: the chunk-gate leaf commits a chunk file and its QA certificate side by
// side on the item branch, so the merge gate is a tree read of that branch rather than a ledger entry.
export function readChunkGate(request: { repoRoot: string; branch: string; slug: string }): ChunkGateVerdict {
  const dir = `.akrogon/${request.slug}`;
  const listed = execGitText(request.repoRoot, ['ls-tree', '-r', '--name-only', request.branch, '--', `${dir}/`]);
  const paths = listed.length === 0 ? [] : listed.split(/\r?\n/u);
  const missing = paths
    .filter((repoPath) => /^chunk-\d\d\.md$/u.test(repoPath.slice(dir.length + 1)))
    .map((repoPath) => `${dir}/qa/${path.basename(repoPath)}`)
    .filter((certificate) => !paths.includes(certificate));
  return missing.length === 0 ? { kind: 'satisfied' } : { kind: 'blocked', missing };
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
  leafRoot: string;
  branch: string;
  worktreeName: string;
  ownership: IssueArtifactOwnership;
  target: ArtifactTarget;
  targetKey: string;
  config: ReturnType<typeof readConfig>;
  precondition: MergePrecondition;
  // Whether the item's state.yaml is the carried codec's shape, which is what the drill and hold
  // gates read; a reconciler-owned item carries neither flag.
  carried: boolean;
  effects: MergeBranchGuardEffects;
}

// The caller's verdict-and-freshness proof, re-derived from git: the verdict commit must still be the
// item branch tip, and the base it was formed against must still be this checkout's HEAD. Either
// mismatch is a stale attempt, never something the script resolves.
function assertMergePrecondition(request: MergeGuardRequest): void {
  const { execRoot, branch, worktreeName, targetKey, precondition } = request;
  const branchHead = branchExists(execRoot, branch) ? execGitText(execRoot, ['rev-parse', branch]) : 'absent';
  if (branchHead !== precondition.verdictCommit)
    throw new MergeError(
      `Merge for ${JSON.stringify({ target: targetKey, worktree: worktreeName })} is refused: the merge-ready verdict is not the item branch tip ${JSON.stringify({ branch, verdictCommit: precondition.verdictCommit, branchHead })}`
    );
  const head = execGitText(execRoot, ['rev-parse', 'HEAD']);
  if (head !== precondition.baseCommit)
    throw new MergeError(
      `Merge for ${JSON.stringify({ target: targetKey, worktree: worktreeName })} is refused: the checked base is stale ${JSON.stringify({ baseCommit: precondition.baseCommit, head })}`
    );
}

function assertMergeReleased(request: MergeGuardRequest): void {
  const { execRoot, leafRoot, branch, worktreeName, target, targetKey, config, effects } = request;
  assertMergePrecondition(request);
  if (request.carried && effects.isMergeHeldTarget(leafRoot, target)) {
    const targetArguments =
      target.target === 'issue' ? `issue ${target.slug}` : `series ${target.series} ${target.leaf}`;
    throw new MergeError(
      `Merge for ${JSON.stringify({ target: targetKey, hold: 'yes' })} is refused by merge hold. Clear it with "bun issues/.scripts/lifecycle.ts merge-hold ${targetArguments} no --message <reason>".`
    );
  }
  const landedReplay = effects.isMergeReplayLanded(execRoot, targetKey, leafRoot);
  if (landedReplay) return;
  const managedWorktree = effects.resolveManagedWorktree(execRoot, config, worktreeName);
  if (managedWorktree === undefined) {
    throw new MergeError(
      `Merge for ${JSON.stringify({ target: targetKey, worktree: worktreeName, managedRoot: config.worktree_root })} requires a concrete managed worktree.`
    );
  }
  const gate = effects.readChunkGate({ repoRoot: execRoot, branch, slug: worktreeName });
  if (gate.kind !== 'satisfied') {
    throw new MergeError(
      `Merge for ${JSON.stringify({ target: targetKey, worktree: worktreeName })} is blocked by the chunk gate ${JSON.stringify({ missing: gate.missing })}.`
    );
  }
}

function ownershipTarget(ownership: IssueArtifactOwnership): ArtifactTarget {
  return ownership.kind === 'standalone'
    ? { target: 'issue', slug: ownership.slug }
    : { target: 'series', series: ownership.series, leaf: ownership.slug };
}

function recordMergedHead(execRoot: string, leafRoot: string, targetKey: string): void {
  const headCommit = execGitText(execRoot, ['rev-parse', 'HEAD']);
  finalizeStagedMergeReplay({
    execRoot,
    leafRoot,
    targetKey,
    headCommit
  });
}

function mergeOwnWithProvenance(request: {
  execRoot: string;
  leafRoot: string;
  branch: string;
  ownership: IssueArtifactOwnership;
  targetKey: string;
}): MergeResult {
  try {
    const result = mergeOwnIssueArtifactDeltas(request.execRoot, request.branch, request.ownership);
    recordMergedHead(request.execRoot, request.leafRoot, request.targetKey);
    return result;
  } catch (error) {
    if (error instanceof MergeError) discardStagedMergeReplay(request.execRoot, request.targetKey, request.leafRoot);
    throw error;
  }
}

function mergeRegularWithProvenance(
  execRoot: string,
  leafRoot: string,
  branch: string,
  targetKey: string
): MergeResult {
  const commitLog = execGitText(execRoot, ['log', `HEAD..${branch}`, '--oneline']);
  const commits = commitLog ? commitLog.split('\n').length : 0;
  const mergeType =
    isAncestor(execRoot, branch, 'HEAD') || isAncestor(execRoot, 'HEAD', branch) ? 'fast-forward' : 'merge-commit';
  const result = runSpawnSync('git', ['-C', execRoot, 'merge', branch, '--no-edit'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  if (result.status === 0) {
    recordMergedHead(execRoot, leafRoot, targetKey);
    return { type: mergeType, commits };
  }
  if (mergeFailedWithConflict(result)) {
    throw new MergeConflictError({ type: 'conflict', commits });
  }
  discardStagedMergeReplay(execRoot, targetKey, leafRoot);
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

// The two carried per-item gates — the drill marker and the merge hold — read state.yaml fields the
// reconciler's own state schema cannot represent. Shape decides rather than the caller: a state file
// the carried codec reads is a carried item and keeps both gates, while a reconciler-owned item
// carries neither flag and holds its work through its own park and phase instead.
function isCarriedIssueState(leafRoot: string, config: IssuesConfig, target: ArtifactTarget): boolean {
  if (target.target !== 'issue') return true;
  const filePath = path.join(leafRoot, issueDir(config, target.slug, leafRoot), 'state.yaml');
  const record = loadYamlMap(fs.readFileSync(filePath, 'utf8'), normalizeRepoPath(path.relative(leafRoot, filePath)));
  return (ISSUE_PHASES as readonly unknown[]).includes(record.phase);
}

const productionMergeGuardEffects: MergeBranchGuardEffects = {
  isMergeHeldTarget,
  isMergeReplayLanded,
  resolveManagedWorktree,
  readChunkGate
};

// Two roots, explicit since the per-repo lanes amendment: `execRoot` is the checkout the merge lands
// in, `leafRoot` the akrogon checkout holding config, ownership, the registry, and the run store. For
// the fork both are the same checkout, which is what `mergeCheckouts` fills in for a lone root.
interface MergeCheckouts {
  readonly execRoot: string;
  readonly leafRoot: string;
}

function mergeCheckouts(execRoot: string, leafRoot: string = execRoot): MergeCheckouts {
  return { execRoot, leafRoot };
}

function runMergeWithGuardEffects(
  checkouts: MergeCheckouts,
  worktreeName: string,
  effects: MergeBranchGuardEffects,
  precondition: MergePrecondition
): MergeResult {
  const { execRoot, leafRoot } = checkouts;
  const config = readConfig(leafRoot);
  const branch = branchForSlug(worktreeName, config);
  const ownership = resolveIssueArtifactOwnership(leafRoot, worktreeName);
  const target = ownershipTarget(ownership);
  const targetKey = artifactTargetKey(target);
  const carried = isCarriedIssueState(leafRoot, config, target);
  if (carried) assertNotDrillTarget(leafRoot, target, 'merge');
  assertMergeReleased({
    execRoot,
    leafRoot,
    branch,
    worktreeName,
    ownership,
    target,
    targetKey,
    config,
    precondition,
    carried,
    effects
  });
  const pending = finalizePendingMergeReplay(execRoot, leafRoot);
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
    leafRoot,
    target,
    rootPath: ownership.artifactRoot,
    branch,
    sourceCommit,
    baseCommit,
    patch: sourcePatch
  });
  return issueArtifactDeltas.own.length > 0
    ? mergeOwnWithProvenance({ execRoot, leafRoot, branch, ownership, targetKey })
    : mergeRegularWithProvenance(execRoot, leafRoot, branch, targetKey);
}

export function runMerge(
  execRoot: string,
  worktreeName: string,
  precondition: MergePrecondition,
  leafRoot: string = execRoot
): MergeResult {
  return runMergeWithGuardEffects(
    mergeCheckouts(execRoot, leafRoot),
    worktreeName,
    productionMergeGuardEffects,
    precondition
  );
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
      readChunkGate: () => ({ kind: 'satisfied' })
    };
    // The reconciler supplies the precondition from the verdict it read; a fixture that is not testing
    // the precondition itself derives the same pair from the checkout it just built.
    const currentPrecondition = (execRoot: string, worktreeName: string): MergePrecondition => {
      const branch = branchForSlug(worktreeName, readConfig(execRoot));
      return {
        verdictCommit: branchExists(execRoot, branch) ? execGitText(execRoot, ['rev-parse', branch]) : 'absent',
        baseCommit: execGitText(execRoot, ['rev-parse', 'HEAD'])
      };
    };
    runMergeBranchSelfTest({
      conflictedPaths,
      createFixtureRepo,
      execGitText,
      isAncestor,
      guardEffects: fixtureGuardEffects,
      runMerge: (execRoot, worktreeName) =>
        runMergeWithGuardEffects(
          mergeCheckouts(execRoot),
          worktreeName,
          fixtureGuardEffects,
          currentPrecondition(execRoot, worktreeName)
        ),
      runProductionMerge: (execRoot, worktreeName) =>
        runMerge(execRoot, worktreeName, currentPrecondition(execRoot, worktreeName)),
      runMergeWithGuardEffects: (execRoot, worktreeName, effects) =>
        runMergeWithGuardEffects(
          mergeCheckouts(execRoot),
          worktreeName,
          effects,
          currentPrecondition(execRoot, worktreeName)
        ),
      runMergeWithPrecondition: (execRoot, worktreeName, precondition) =>
        runMergeWithGuardEffects(mergeCheckouts(execRoot), worktreeName, fixtureGuardEffects, precondition),
      writeFixtureFile
    });
  } else {
    // The verdict and base commits are arguments, never something this script reads for itself: the
    // reconciler holds the merge-ready verdict and ran the freshness check.
    const [, , name, verdictFlag, verdictCommit, baseFlag, baseCommit] = process.argv;
    if (!name || process.argv.length !== 7 || verdictFlag !== '--verdict' || baseFlag !== '--base') {
      console.error('Usage: merge-branch.ts <worktree-name> --verdict <commit> --base <commit>');
      process.exit(2);
    }

    const execRoot = runExecFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
    const precondition: MergePrecondition = { verdictCommit, baseCommit };
    try {
      console.log(JSON.stringify(runMerge(execRoot, name, precondition)));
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
