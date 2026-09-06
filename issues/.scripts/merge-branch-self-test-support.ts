import type { MergeBranchGuardEffects, MergePrecondition } from './merge-branch';
import type { MergeReplayProvenanceSelfTestOperations } from './merge-replay-provenance-self-test';

export interface MergeBranchSelfTestOperations extends MergeReplayProvenanceSelfTestOperations {
  conflictedPaths(this: void, root: string): string[];
  isAncestor(this: void, root: string, ancestor: string, descendant: string): boolean;
  guardEffects: MergeBranchGuardEffects;
  runMergeWithGuardEffects(
    this: void,
    execRoot: string,
    worktreeName: string,
    effects: MergeBranchGuardEffects
  ): MergeBranchResult;
  runProductionMerge(this: void, execRoot: string, worktreeName: string): MergeBranchResult;
  // The only entry point that takes a precondition the fixture chose, for the tests that make it stale.
  runMergeWithPrecondition(
    this: void,
    execRoot: string,
    worktreeName: string,
    precondition: MergePrecondition
  ): MergeBranchResult;
}

export interface MergeBranchResult {
  type: 'fast-forward' | 'merge-commit' | 'conflict';
  commits: number;
}

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function assertThrows(callback: () => void, expectedMessage: string): void {
  try {
    callback();
  } catch (error) {
    assert(
      error instanceof Error && error.message.includes(expectedMessage),
      `Expected throw containing ${expectedMessage}`
    );
    return;
  }
  throw new Error(`Expected throw containing ${expectedMessage}`);
}
