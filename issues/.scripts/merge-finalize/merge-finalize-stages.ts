import * as fs from 'fs';
import * as path from 'path';
import { renameAtomicSync } from '../atomic-rename';
import {
  classifyCommitContainment,
  clearGroundingManifests,
  isSeriesContainerRetirementEligible,
  listPairTargetsResult,
  normalizeRepoPath,
  parseIssueState,
  parseSeriesRows,
  parseSeriesState,
  preflightRunStatusBlock,
  readArtifactRegistry,
  retireArtifact,
  rollUpTokenLedger
} from '../lifecycle';
import { clearChildRegistryRecords, clearImplementationFootprint } from '../pair-orchestrator';
import { clearTaskRecoveryPackets } from '../task-recovery';
import { clearVerificationLedger } from '../verification';
import { removeManagedWorktree } from '../prune-worktree';
import type { MergeFinalizeContext, MergeFinalizeStageOutcome } from './merge-finalize-model';
import { deleteMergeFinalizeBranch, readMergeFinalizeBranchTip } from './merge-finalize-effects';

// Every clear this chain drives reports the same shape, and reporting exactly what the underlying
// command reported is what keeps a rerun after a partial cleanup honest: `absent` stays `absent`.
function clearOutcome(
  result: { outcome: 'cleared' | 'absent'; removed: readonly string[] },
  label: string
): MergeFinalizeStageOutcome {
  return result.outcome === 'absent'
    ? { status: 'absent', detail: `the target has no ${label}`, removed: [] }
    : { status: 'done', detail: `cleared the target's ${label}`, removed: result.removed };
}

// The worktree copy is cleaned before prune so the removal is an explicit, target-scoped issue
// cleanup rather than a side effect of deleting the whole worktree.
export function removeWorktreeIssueArtifacts(context: MergeFinalizeContext): MergeFinalizeStageOutcome {
  if (context.worktree === undefined)
    return {
      status: 'absent',
      detail: 'no recorded managed worktree holds a copy of the issue artifacts',
      removed: []
    };
  const artifactRoot = context.ownership.artifactRoot;
  const copy = path.join(context.worktree.path, artifactRoot);
  if (!fs.existsSync(copy))
    return { status: 'absent', detail: `${artifactRoot} is absent from the worktree copy`, removed: [] };
  fs.rmSync(copy, { recursive: true, force: true });
  return { status: 'done', detail: `removed ${artifactRoot} from the managed worktree copy`, removed: [artifactRoot] };
}

// Prune owns the proof: it removes only the freshly Git-proven recorded worktree and retires the
// record afterwards. A target with no worktree record has already been pruned, which is what makes
// the stage rerunnable rather than a refusal.
export function pruneRecordedWorktree(context: MergeFinalizeContext): MergeFinalizeStageOutcome {
  if (context.worktree === undefined)
    return { status: 'absent', detail: 'no recorded managed worktree remains for the target', removed: [] };
  const recorded = readArtifactRegistry(context.controlRoot, context.target)?.artifacts.some(
    (artifact) => artifact.kind === 'worktree'
  );
  if (recorded !== true)
    return { status: 'absent', detail: 'no recorded managed worktree remains for the target', removed: [] };
  const result = removeManagedWorktree(context.controlRoot, context.worktreeName);
  return {
    status: 'done',
    detail: `removed the recorded worktree on ${result.branch}${result.forced ? ' (forced on owned dirt)' : ''}`,
    removed: [result.path]
  };
}

export function rollUpTargetTokenLedger(context: MergeFinalizeContext): MergeFinalizeStageOutcome {
  const result = rollUpTokenLedger({ execRoot: context.controlRoot, locator: context.target });
  return result.outcome === 'absent'
    ? { status: 'absent', detail: `${result.ledgerRepoPath} is already consumed`, removed: [] }
    : {
        status: 'done',
        detail: `folded ${result.ledgerRepoPath} into ${result.aggregateRepoPath}`,
        removed: [result.ledgerRepoPath]
      };
}

export function clearTargetTaskRecovery(context: MergeFinalizeContext): MergeFinalizeStageOutcome {
  return clearOutcome(
    clearTaskRecoveryPackets({ controlRoot: context.controlRoot, targetKey: context.targetKey }),
    'task-recovery packets'
  );
}

export function clearTargetChildRegistry(context: MergeFinalizeContext): MergeFinalizeStageOutcome {
  return clearOutcome(
    clearChildRegistryRecords({ controlRoot: context.controlRoot, targetKey: context.targetKey }),
    'child-registry records'
  );
}

export function clearTargetGroundingManifests(context: MergeFinalizeContext): MergeFinalizeStageOutcome {
  return clearOutcome(
    clearGroundingManifests({ controlRoot: context.controlRoot, targetKey: context.targetKey }),
    'grounding manifests'
  );
}

export function clearTargetImplementationFootprint(context: MergeFinalizeContext): MergeFinalizeStageOutcome {
  return clearOutcome(
    clearImplementationFootprint({ controlRoot: context.controlRoot, targetKey: context.targetKey }),
    'implementation footprint'
  );
}

export function clearTargetVerificationLedger(context: MergeFinalizeContext): MergeFinalizeStageOutcome {
  return clearOutcome(
    clearVerificationLedger({ controlRoot: context.controlRoot, targetKey: context.targetKey }),
    'verification ledger'
  );
}

// The consumed seed is archived beside its active home — `<issues-root>/closed/<name>` — rather
// than deleted, so the closed-archive convention holds without a manual restore per landing and the
// seed's original observation stays reachable outside git history.
function archiveRecordedSeed(controlRoot: string, seedPath: string | undefined): readonly string[] {
  if (seedPath === undefined) return [];
  const absolute = path.join(controlRoot, seedPath);
  if (!fs.existsSync(absolute)) return [];
  const closedDirectory = path.join(path.dirname(path.dirname(absolute)), 'closed');
  fs.mkdirSync(closedDirectory, { recursive: true });
  renameAtomicSync(absolute, path.join(closedDirectory, path.basename(absolute)));
  return [normalizeRepoPath(seedPath)];
}

// Removing the issue root consumes the tracked phase artifacts with it, including each phase's
// evicted `history.md`, so no history file is left orphaned.
function cleanStandaloneIssueRoot(context: MergeFinalizeContext): MergeFinalizeStageOutcome {
  const issueRoot = context.ownership.artifactRoot;
  const absolute = path.join(context.controlRoot, issueRoot);
  if (!fs.existsSync(absolute)) return { status: 'absent', detail: `${issueRoot} is already removed`, removed: [] };
  const statePath = `${issueRoot}/state.yaml`;
  const seedPath = parseIssueState(
    fs.readFileSync(path.join(context.controlRoot, statePath), 'utf8'),
    statePath
  ).seed_path;
  fs.rmSync(absolute, { recursive: true, force: true });
  return {
    status: 'done',
    detail: `removed the control-root issue root with its tracked phase artifacts`,
    removed: [issueRoot, ...archiveRecordedSeed(context.controlRoot, seedPath)]
  };
}

// A series leaf is reconciled by row key rather than removed: the leaf folder and its `SERIES.md`
// row are retained until the last leaf is terminal, and only then does the whole container go. A
// missing row is a reconciliation defect, never a reason to proceed.
function cleanSeriesLeaf(context: MergeFinalizeContext, seriesRoot: string, leaf: string): MergeFinalizeStageOutcome {
  const absolute = path.join(context.controlRoot, seriesRoot);
  if (!fs.existsSync(absolute)) return { status: 'absent', detail: `${seriesRoot} is already removed`, removed: [] };
  const statePath = `${seriesRoot}/state.yaml`;
  const state = parseSeriesState(fs.readFileSync(path.join(context.controlRoot, statePath), 'utf8'), statePath);
  if (isSeriesContainerRetirementEligible(state)) {
    fs.rmSync(absolute, { recursive: true, force: true });
    return {
      status: 'done',
      detail: 'last terminal leaf: removed the series folder and its master state, archived the parent seed',
      removed: [seriesRoot, ...archiveRecordedSeed(context.controlRoot, state.seed_path)]
    };
  }
  const seriesFilePath = `${seriesRoot}/SERIES.md`;
  const row = parseSeriesRows(
    fs.readFileSync(path.join(context.controlRoot, seriesFilePath), 'utf8'),
    seriesFilePath
  ).find((candidate) => candidate.leaf === leaf);
  if (row === undefined)
    throw new Error(
      `Merged series leaf lost its SERIES.md row ${JSON.stringify({ seriesFilePath, leaf, targetKey: context.targetKey })}`
    );
  const nonTerminal = Object.entries(state.leaves)
    .filter(([, leafState]) => leafState.phase !== 'D-merge')
    .map(([leafKey]) => leafKey);
  return {
    status: 'done',
    detail: `retained ${row.artifact} and its ${seriesFilePath} row; non-terminal leaves remain: ${nonTerminal.join(', ')}`,
    removed: []
  };
}

export function cleanControlRootArtifacts(context: MergeFinalizeContext): MergeFinalizeStageOutcome {
  const { ownership } = context;
  return ownership.kind === 'standalone'
    ? cleanStandaloneIssueRoot(context)
    : cleanSeriesLeaf(context, ownership.seriesRoot, ownership.slug);
}

// Reachability is a proof gate, not a preference: an uncontained tip means the merge this cleanup
// claims to follow is not in `HEAD`, so the branch survives and the chain stops there.
// A merge is the one moment a standing wall can have just fallen, so every target still parked at
// `block.resolve` gets one scripted preflight here: the recorded failing_check decides, and a
// still-failing check leaves that target parked without stopping the chain. This is the automatic
// half of wall-owner linkage; owner attribution stays in the continuity debt rows.
export function preflightParkedDependents(context: MergeFinalizeContext): MergeFinalizeStageOutcome {
  const parkedTargets = listPairTargetsResult(context.controlRoot).targets.filter((target) => {
    const statusPath = path.join(context.controlRoot, `${target.pairRoot}/run-status.yaml`);
    return fs.existsSync(statusPath) && fs.readFileSync(statusPath, 'utf8').includes('next_step: block.resolve');
  });
  if (parkedTargets.length === 0) {
    return { status: 'absent', detail: 'no dependents parked at block.resolve', removed: [] };
  }
  const cleared: string[] = [];
  const stillParked: string[] = [];
  for (const target of parkedTargets) {
    const label = target.target === 'issue' ? `issue:${target.slug}` : `series:${target.series}/${target.leaf}`;
    try {
      preflightRunStatusBlock({
        execRoot: context.controlRoot,
        locator:
          target.target === 'issue'
            ? { target: 'issue', slug: target.slug }
            : { target: 'series', series: target.series, leaf: target.leaf }
      });
      cleared.push(label);
    } catch (error) {
      if (!(error instanceof Error) || !error.message.startsWith('preflight-block failed')) throw error;
      stillParked.push(label);
    }
  }
  return {
    status: 'done',
    detail: `preflighted parked dependents: cleared [${cleared.join(', ')}], still parked [${stillParked.join(', ')}]`,
    removed: []
  };
}

export function deleteRecordedBranch(context: MergeFinalizeContext): MergeFinalizeStageOutcome {
  if (context.worktree === undefined)
    return { status: 'absent', detail: 'no recorded branch remains to delete', removed: [] };
  const branch = context.worktree.branch;
  const tip = readMergeFinalizeBranchTip(context.controlRoot, branch);
  if (tip.status !== 0)
    return { status: 'absent', detail: `the recorded branch ${branch} is already deleted`, removed: [] };
  const commit = tip.stdout.trim();
  const containment = classifyCommitContainment({
    controlRoot: context.controlRoot,
    target: context.targetKey,
    candidate: commit,
    descendant: 'HEAD'
  });
  if (containment.outcome === 'command-error')
    throw new Error(`Branch reachability proof failed ${JSON.stringify(containment)}`);
  if (containment.outcome === 'not-contained')
    return {
      status: 'blocked',
      detail: `the recorded branch ${branch} at ${commit} is not reachable from HEAD`,
      removed: []
    };
  const args = ['-C', context.controlRoot, 'branch', '-d', branch];
  const deletion = deleteMergeFinalizeBranch(context.controlRoot, branch);
  if (deletion.status !== 0)
    throw new Error(
      `git branch -d failed ${JSON.stringify({ operation: 'git', args, branch, commit, status: deletion.status, signal: deletion.signal, stdout: deletion.stdout, stderr: deletion.stderr })}`
    );
  return { status: 'done', detail: `deleted the recorded branch ${branch} at ${commit}`, removed: [branch] };
}

// Prune already retires the worktree record on success, so this reports `absent` on a clean chain.
// Retiring one artifact never erases a surviving target receipt, which is why it runs unconditionally
// after branch deletion rather than being skipped when prune reported success.
export function retireWorktreeArtifact(context: MergeFinalizeContext): MergeFinalizeStageOutcome {
  if (context.worktree === undefined)
    return { status: 'absent', detail: 'no recorded worktree artifact remains to retire', removed: [] };
  const result = retireArtifact({
    execRoot: context.controlRoot,
    target: context.target,
    artifact: context.worktree
  });
  return result.outcome === 'absent'
    ? { status: 'absent', detail: 'the worktree artifact record was already retired', removed: [] }
    : {
        status: 'done',
        detail: `retired the worktree artifact from ${result.filePath}`,
        removed: [context.worktree.path]
      };
}
