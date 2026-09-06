import type { ArtifactTarget, IssueArtifactOwnership, WorktreeArtifactRecord } from '../lifecycle';

// The FINALIZE order in `skills/merge-issue/SKILL.md` is a contract, not an implementation detail, so
// it lives in one declared list the runner walks rather than in the runner's control flow. Reading
// this array top to bottom is reading the prose top to bottom.
export const MERGE_FINALIZE_STAGES = [
  'worktree-issue-artifacts',
  'prune-worktree',
  'token-rollup',
  'grounding-manifest-clear',
  'verification-ledger-clear',
  'control-root-cleanup',
  'dependent-preflight',
  'branch-delete',
  'retire-artifact'
] as const;

export type MergeFinalizeStage = (typeof MERGE_FINALIZE_STAGES)[number];

// `done` and `absent` are the two ways a stage completes: `absent` is what an idempotent clear
// reports when its target state was already consumed, so a rerun after a partial cleanup is a
// first-class result rather than an error. `blocked` is an unmet proof gate — the chain stops and
// claims nothing further. `failed` is a raised error. `not-run` is the explicit record that a later
// stage was never attempted, so no reader can mistake a stopped chain for a complete one.
export type MergeFinalizeStageStatus = 'done' | 'absent' | 'blocked' | 'failed' | 'not-run';

export interface MergeFinalizeStageOutcome {
  readonly status: 'done' | 'absent' | 'blocked';
  readonly detail: string;
  readonly removed: readonly string[];
}

export interface MergeFinalizeStageResult {
  readonly stage: MergeFinalizeStage;
  readonly status: MergeFinalizeStageStatus;
  readonly detail: string;
  readonly removed: readonly string[];
}

export interface MergeFinalizeResult {
  readonly outcome: 'finalized' | 'stopped';
  readonly targetKey: string;
  readonly worktree: string;
  // The exact recorded branch, or null once no worktree record survives to name one.
  readonly branch: string | null;
  readonly stages: readonly MergeFinalizeStageResult[];
}

export interface MergeFinalizeRequest {
  // Two roots, explicit since the per-repo lanes amendment: `repoRoot` is the checkout the merge
  // landed in (branch tips, branch deletion, the worktree registry's git side), `leafRoot` the
  // akrogon checkout holding config, the leaf folder, the registry, the ledgers, and the run store.
  // For the fork both are the same checkout.
  readonly repoRoot: string;
  readonly leafRoot: string;
  readonly target: ArtifactTarget;
  // The managed worktree name; defaults to the target's own slug or leaf at the CLI boundary.
  readonly worktreeName: string;
}

export interface MergeFinalizeArchive {
  readonly closedAt: string;
  readonly destination: string;
  readonly mergedHead: string;
  readonly targetBranch: string;
}

export interface MergeFinalizeContext {
  readonly repoRoot: string;
  readonly leafRoot: string;
  readonly receiptPath: string;
  readonly completedStages: readonly MergeFinalizeStage[];
  readonly target: ArtifactTarget;
  readonly targetKey: string;
  readonly worktreeName: string;
  readonly ownership: IssueArtifactOwnership;
  readonly archive: MergeFinalizeArchive | undefined;
  // Read once, before any stage mutates the registry: prune retires this record, so every later
  // stage that needs the exact recorded path or branch must read it from here rather than re-query.
  readonly worktree: WorktreeArtifactRecord | undefined;
}

export type MergeFinalizeStageRunner = (context: MergeFinalizeContext) => MergeFinalizeStageOutcome;

// A stage failure is never reshaped into a stage result: it carries the whole ordered report, with
// the failing stage named and every later stage recorded `not-run`, so the caller sees exactly how
// far cleanup got and nothing more.
export class MergeFinalizeStageError extends Error {
  readonly stage: MergeFinalizeStage;
  readonly result: MergeFinalizeResult;
  override readonly cause: Error;

  constructor(request: { stage: MergeFinalizeStage; result: MergeFinalizeResult; cause: Error }) {
    super(
      `Merge finalize stopped at stage ${request.stage}: ${request.cause.message} ${JSON.stringify({ targetKey: request.result.targetKey, stages: request.result.stages })}`,
      { cause: request.cause }
    );
    this.name = 'MergeFinalizeStageError';
    this.stage = request.stage;
    this.result = request.result;
    this.cause = request.cause;
  }
}
