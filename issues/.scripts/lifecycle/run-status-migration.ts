#!/usr/bin/env bun

import * as fs from 'fs';
import * as yaml from 'js-yaml';
import type { RunStatusToken } from './lifecycle-model';
import type { VersionedRunStatus } from './run-status-model';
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
      const repaired =
        repairStrandedApprovalRunStatus(lockedTarget, raw) ?? repairMergeHoldRouteBackRunStatus(lockedTarget, raw);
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
