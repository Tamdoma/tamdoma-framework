#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import type { IssuePhase, RunStatusToken } from './lifecycle-model';
import type { RunStatusMergeVerdicts, VersionedRunStatus } from './run-status-model';
import type { YamlMap } from './run-status-protocol';
import type { RunStatusLocator, RunStatusMigrateResult, RunStatusTarget } from './repository-discovery';
import type { StatusMigrateAllEntry, StatusMigrateAllResult } from './run-status-boundaries';
import { RunStatusContentError, loadRunStatusYamlMap } from './run-status-boundaries';
import {
  createVersionedRunStatus,
  judgeRunStatus,
  presentRunStatusRead,
  refreshRunStatusTargetPhase,
  resolveRunStatusTarget,
  runStatusJudgeContext,
  runStatusVerdictRead
} from './run-status-store';
import {
  discoverRunStatusMigrationTargets,
  withRunStatusLock,
  writeRunStatusAtomic
} from './merge-status-reconciliation';
import { isDualMergeReady } from './run-status-transitions';

export function migrateAllRunStatuses(execRoot: string): StatusMigrateAllResult {
  return {
    results: discoverRunStatusMigrationTargets(execRoot).map((target): StatusMigrateAllEntry => ({
      target: target.resolved,
      result: migrateRunStatus(target)
    }))
  };
}

export function migrateRunStatus(target: RunStatusTarget): RunStatusMigrateResult {
  return withRunStatusLock<RunStatusMigrateResult>(target, () => {
    const lockedTarget = refreshRunStatusTargetPhase(target);
    if (!fs.existsSync(lockedTarget.filePath)) {
      throw new Error(`Expected run status ${lockedTarget.repoPath}`);
    }
    const raw = fs.readFileSync(lockedTarget.filePath, 'utf8');
    const verdict = judgeRunStatus(raw, lockedTarget.repoPath, runStatusJudgeContext(lockedTarget));
    if (verdict.verdict === 'current') {
      return { outcome: 'noop', status: presentRunStatusRead(lockedTarget, verdict.status) };
    }
    if (verdict.verdict === 'legacy') {
      return finalizeRunStatusMigration(
        lockedTarget,
        createVersionedRunStatus(
          verdict.status.next_step,
          'records' in verdict.status ? verdict.status.records : {},
          verdict.status.merge_verdicts
        )
      );
    }
    if (verdict.verdict === 'unsupported-future') return runStatusVerdictRead(lockedTarget, verdict);
    if (verdict.verdict === 'malformed') {
      const repaired = repairMalformedRunStatus(lockedTarget, raw);
      return repaired === undefined
        ? runStatusVerdictRead(lockedTarget, verdict)
        : finalizeRunStatusMigration(lockedTarget, repaired);
    }
    const exhaustive: never = verdict;
    return exhaustive;
  });
}

function finalizeRunStatusMigration(lockedTarget: RunStatusTarget, status: VersionedRunStatus): RunStatusMigrateResult {
  writeRunStatusAtomic(lockedTarget.filePath, status);
  const refreshedTarget = refreshRunStatusTargetPhase(lockedTarget);
  const migratedVerdict = judgeRunStatus(
    fs.readFileSync(refreshedTarget.filePath, 'utf8'),
    refreshedTarget.repoPath,
    runStatusJudgeContext(refreshedTarget)
  );
  if (migratedVerdict.verdict !== 'current') {
    throw new Error(
      `Expected migrated run status to be current ${JSON.stringify({ target: refreshedTarget.repoPath, verdict: migratedVerdict.verdict })}`
    );
  }
  return { outcome: 'migrated', status: presentRunStatusRead(refreshedTarget, migratedVerdict.status) };
}

export const STRANDED_APPROVAL_SUCCESSORS: Partial<Record<RunStatusToken, RunStatusToken>> = {
  'planning.approve': 'implementation.position.a',
  'implementation.approve': 'implementation.execute',
  'merge.approve': 'merge.park'
};

export function repairStrandedApprovalRunStatus(target: RunStatusTarget, raw: string): VersionedRunStatus | undefined {
  const record = loadRunStatusMapForRepair(target, raw);
  const strandedToken = record?.next_step;
  if (typeof strandedToken !== 'string') return undefined;
  const successor = STRANDED_APPROVAL_SUCCESSORS[strandedToken as RunStatusToken];
  if (successor === undefined || record === undefined) return undefined;
  const candidateRaw = yaml.dump({ ...record, next_step: successor });
  const candidateVerdict = judgeRunStatus(candidateRaw, target.repoPath, runStatusJudgeContext(target));
  return candidateVerdict.verdict === 'current' ? candidateVerdict.status : undefined;
}

// A D-merge -> C-fix route-back strands the merge-hold token in a phase where
// it is illegal; the repair resumes at repair.execute, drops the now-stale
// merge verdicts so re-arrival at D-merge requires a fresh dual verdict, and
// drops the pre-route-back repair.execute completion record — retaining it
// makes the pending repair read as already substantive, so the driver benches
// the target instead of dispatching the repair it was routed back for.
export function repairMergeHoldRouteBackRunStatus(
  target: RunStatusTarget,
  raw: string
): VersionedRunStatus | undefined {
  if (target.phase !== 'C-fix') return undefined;
  const record = loadRunStatusMapForRepair(target, raw);
  if (record?.next_step !== 'merge.shared-logic-hold') return undefined;
  const retained = Object.fromEntries(Object.entries(record).filter(([key]) => key !== 'merge_verdicts'));
  const records =
    typeof retained.records === 'object' && retained.records !== null && !Array.isArray(retained.records)
      ? Object.fromEntries(Object.entries(retained.records).filter(([key]) => key !== 'repair.execute'))
      : retained.records;
  const candidateRaw = yaml.dump({ ...retained, records, next_step: 'repair.execute' });
  const candidateVerdict = judgeRunStatus(candidateRaw, target.repoPath, runStatusJudgeContext(target));
  return candidateVerdict.verdict === 'current' ? candidateVerdict.status : undefined;
}

export function repairMalformedRunStatus(target: RunStatusTarget, raw: string): VersionedRunStatus | undefined {
  return (
    repairStrandedApprovalRunStatus(target, raw) ??
    repairMergeHoldRouteBackRunStatus(target, raw) ??
    repairStrandedUnifiedSynthesizeRunStatus(target, raw) ??
    repairStrandedCheckReviewRunStatus(target, raw)
  );
}

// The unified synthesis pass transitions before its closing status-record — the one consult pass
// that does — so a pass that runs `transition I-synth -> I-ready` without recording
// `unified.synthesize: complete` strands `next_step: unified.synthesize` in a phase that no longer
// admits it. The stranding is provable from durable evidence alone: the phase says the transition
// ran, the classify record says the escalation gate passed, and the combined plan exists on disk.
// The repair completes the missing record and rotates to execution — the only gate outcome a
// target already at `I-ready` can be on.
export function repairStrandedUnifiedSynthesizeRunStatus(
  target: RunStatusTarget,
  raw: string
): VersionedRunStatus | undefined {
  if (target.phase !== 'I-ready') return undefined;
  const record = loadRunStatusMapForRepair(target, raw);
  if (record?.next_step !== 'unified.synthesize') return undefined;
  const records = unifiedStrandedSynthesisRecords(record);
  if (records === undefined) return undefined;
  if (!fs.existsSync(path.join(path.dirname(target.filePath), 'implementation', 'plan.md'))) return undefined;
  const candidateRaw = yaml.dump({
    ...record,
    records: { ...records, 'unified.synthesize': 'complete' },
    next_step: 'implementation.execute'
  });
  const candidateVerdict = judgeRunStatus(candidateRaw, target.repoPath, runStatusJudgeContext(target));
  return candidateVerdict.verdict === 'current' ? candidateVerdict.status : undefined;
}

// Reaching D-merge with both durable merge-ready verdicts proves check.review should
// already have rotated to merge.park, so the stranded token can be repaired directly.
export function repairStrandedCheckReviewRunStatus(
  target: RunStatusTarget,
  raw: string
): VersionedRunStatus | undefined {
  if (target.phase !== 'D-merge') return undefined;
  const record = loadRunStatusMapForRepair(target, raw);
  if (record?.next_step !== 'check.review') return undefined;
  const mergeVerdicts = strandedCheckReviewMergeVerdicts(record);
  if (mergeVerdicts === undefined || !isDualMergeReady(mergeVerdicts)) return undefined;
  const candidateRaw = yaml.dump({ ...record, next_step: 'merge.park' });
  const candidateVerdict = judgeRunStatus(candidateRaw, target.repoPath, runStatusJudgeContext(target));
  return candidateVerdict.verdict === 'current' ? candidateVerdict.status : undefined;
}

function unifiedStrandedSynthesisRecords(record: YamlMap): YamlMap | undefined {
  const records = record.records;
  if (typeof records !== 'object' || records === null || Array.isArray(records)) return undefined;
  // Either gate proves the same thing: the debate was let through to the combined synthesis. The
  // matcher's `split` is the one verdict that was not.
  const gated =
    records['unified.escalation.classify'] === 'not-required' ||
    (records['unified.align'] !== undefined && records['unified.align'] !== 'split');
  return gated && records['unified.synthesize'] === undefined ? records : undefined;
}

function strandedCheckReviewMergeVerdicts(record: YamlMap): RunStatusMergeVerdicts | undefined {
  const verdicts = record.merge_verdicts;
  if (typeof verdicts !== 'object' || verdicts === null || Array.isArray(verdicts)) return undefined;
  return {
    a: verdicts.a === 'merge-ready' || verdicts.a === 'not-yet-merge-ready' ? verdicts.a : undefined,
    b: verdicts.b === 'merge-ready' || verdicts.b === 'not-yet-merge-ready' ? verdicts.b : undefined
  };
}

// Preflight for phase transitions: judge the run status as it would read at the target phase and
// refuse, before `state.yaml` changes, any transition whose result would be malformed with no
// repair candidate — the post-transition reconcile could not heal it, and the CLI's own mutation
// floor would then refuse every repair, leaving hand-editing as the only exit. A malformed result
// a repair candidate covers is allowed through: the reconcile that follows the phase write heals
// it durably.
export function assertPhaseTransitionKeepsRunStatusDrivable(
  execRoot: string,
  locator: RunStatusLocator,
  toPhase: IssuePhase
): void {
  const target = resolveRunStatusTarget({ execRoot, locator });
  if (!fs.existsSync(target.filePath)) return;
  const projected: RunStatusTarget = { ...target, phase: toPhase, resolved: { ...target.resolved, phase: toPhase } };
  const raw = fs.readFileSync(projected.filePath, 'utf8');
  const verdict = judgeRunStatus(raw, projected.repoPath, runStatusJudgeContext(projected));
  if (verdict.verdict !== 'malformed' || repairMalformedRunStatus(projected, raw) !== undefined) return;
  throw new Error(
    `Refusing phase transition that would strand the run status ${JSON.stringify({
      target: projected.repoPath,
      fromPhase: target.phase,
      toPhase,
      diagnostic: verdict.diagnostic,
      remedy:
        "record the pass's closing status-record (or status-write a successor the target phase admits) before transitioning"
    })}`
  );
}

function loadRunStatusMapForRepair(target: RunStatusTarget, raw: string): YamlMap | undefined {
  try {
    return loadRunStatusYamlMap(raw, target.repoPath, runStatusJudgeContext(target));
  } catch (error) {
    if (error instanceof yaml.YAMLException || error instanceof RunStatusContentError) return undefined;
    throw error;
  }
}

export function reconcileRunStatusAfterPhaseTransition(execRoot: string, locator: RunStatusLocator): void {
  const target = resolveRunStatusTarget({ execRoot, locator });
  if (!fs.existsSync(target.filePath)) return;
  migrateRunStatus(target);
}
