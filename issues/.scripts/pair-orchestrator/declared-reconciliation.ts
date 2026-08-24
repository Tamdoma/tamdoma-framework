#!/usr/bin/env bun

import type { ActivePairTarget, IssuesOrchestrator } from '../lifecycle';
import { activePairTargetRef, duplicateClaimTargets } from './adoption-evidence';
import type { PaneListEntry } from './command-boundaries';
import { CommandExecutionError, OrchestratorRefusalError } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { targetLabel } from './diagnostics-rendering';
import { benchOnError, errorBenchHolds, runDeclaredPairIteration } from './failure-recovery';
import type { PairIterationResult, ReconciliationOptions } from './iteration-context';
import {
  combinePairIterationResults,
  failedLayoutTargets,
  readLayoutsForBoundPairs,
  successfulLayouts
} from './iteration-context';
import { recoverDeadPiPanes } from './pane-recovery';
import type { DeclaredPairEntry } from './pair-adoption';
import {
  bindableDeclaredPairs,
  completeBoundDeclaredPairs,
  declaredBoundTabIds,
  declaredHasUnbound,
  notifyAutoHold,
  readDeclaredPairFiles
} from './pair-adoption';

export interface DeclaredPairTargetsRequest {
  targets: readonly ActivePairTarget[];
  config: IssuesOrchestrator;
  options: ReconciliationOptions;
  connector: HerdrConnector;
  effects: HostEffects;
  operational: OperationalState;
}

export interface DeclaredPairTargetsResult {
  result: PairIterationResult;
  boundTabIds: ReadonlySet<string>;
  automaticDiscoveryRequired: boolean;
  // Handed to the declaration-driven binding tier, which reuses the pane list already read here
  // rather than issuing its own registry call.
  bindable: readonly DeclaredPairEntry[];
  panes: readonly PaneListEntry[];
}

async function benchReadFailures(
  reads: Awaited<ReturnType<typeof readDeclaredPairFiles>>,
  request: DeclaredPairTargetsRequest
): Promise<readonly PairIterationResult[]> {
  return Promise.all(
    reads.flatMap((entry) =>
      entry.kind === 'error'
        ? [
            errorBenchHolds(
              entry.target.pairFilePath,
              entry.target.controlRoot,
              request.effects,
              request.operational,
              targetLabel(activePairTargetRef(entry.target))
            ).then((holds): Promise<PairIterationResult> =>
              holds
                ? Promise.resolve('idle' as const)
                : benchOnError(
                    entry.target.pairFilePath,
                    targetLabel(activePairTargetRef(entry.target)),
                    entry.error,
                    entry.target.controlRoot,
                    request.connector,
                    request.effects,
                    request.operational
                  )
            )
          ]
        : []
    )
  );
}

async function notifyDuplicateClaims(
  pairFiles: readonly DeclaredPairEntry[],
  duplicates: ReturnType<typeof duplicateClaimTargets>,
  request: DeclaredPairTargetsRequest
): Promise<readonly PairIterationResult[]> {
  const entries = new Map(pairFiles.map((entry) => [entry.target.pairFilePath, entry]));
  return Promise.all(
    [...duplicates.entries()].map(async ([pairFilePath, duplicate]) => {
      const entry = entries.get(pairFilePath);
      if (entry === undefined) return 'idle' as const;
      return await notifyAutoHold({
        operational: request.operational,
        connector: request.connector,
        effects: request.effects,
        key: `${pairFilePath}|${duplicate.reason}|${duplicate.message}`,
        label: targetLabel(activePairTargetRef(entry.target)),
        reason: `${duplicate.reason}: ${duplicate.message}`
      });
    })
  );
}

type PaneLoadResult =
  { kind: 'success'; panes: readonly PaneListEntry[] } | { kind: 'failure'; results: readonly PairIterationResult[] };

async function loadDeclaredPanes(
  entries: readonly Pick<DeclaredPairEntry, 'target'>[],
  request: DeclaredPairTargetsRequest
): Promise<PaneLoadResult> {
  try {
    return { kind: 'success', panes: await request.connector.listPanes() };
  } catch (error) {
    if (!(error instanceof OrchestratorRefusalError || error instanceof CommandExecutionError)) throw error;
    const results = await Promise.all(
      entries.map((entry) =>
        benchOnError(
          entry.target.pairFilePath,
          targetLabel(activePairTargetRef(entry.target)),
          error,
          entry.target.controlRoot,
          request.connector,
          request.effects,
          request.operational
        )
      )
    );
    return { kind: 'failure', results };
  }
}

async function benchLayoutFailures(
  pairFiles: readonly DeclaredPairEntry[],
  failures: ReturnType<typeof failedLayoutTargets>,
  request: DeclaredPairTargetsRequest
): Promise<readonly PairIterationResult[]> {
  const entries = new Map(pairFiles.map((entry) => [entry.target.pairFilePath, entry]));
  return Promise.all(
    [...failures.entries()].map(([pairFilePath, error]) => {
      const entry = entries.get(pairFilePath);
      if (entry === undefined) throw new Error(`Expected declared pair entry for ${pairFilePath}`);
      return benchOnError(
        pairFilePath,
        targetLabel(activePairTargetRef(entry.target)),
        error,
        entry.target.controlRoot,
        request.connector,
        request.effects,
        request.operational
      );
    })
  );
}

export async function runDeclaredPairTargets(request: DeclaredPairTargetsRequest): Promise<DeclaredPairTargetsResult> {
  const reads = await readDeclaredPairFiles(request.targets, request.effects);
  const pairFiles = reads.flatMap((entry) => (entry.kind === 'pair' ? [entry] : []));
  const readFailures = await benchReadFailures(reads, request);
  const boundTabIds = declaredBoundTabIds(pairFiles);
  const completeBound = completeBoundDeclaredPairs(pairFiles);
  const duplicates = duplicateClaimTargets(completeBound);
  const duplicateResults = await notifyDuplicateClaims(pairFiles, duplicates, request);
  const healthyPairFiles = pairFiles.filter((entry) => !duplicates.has(entry.target.pairFilePath));
  const healthyCompleteBound = completeBound.filter((entry) => !duplicates.has(entry.target.pairFilePath));
  const paneLoad = await loadDeclaredPanes(healthyCompleteBound, request);
  if (paneLoad.kind === 'failure') {
    return {
      result: combinePairIterationResults([...readFailures, ...duplicateResults, ...paneLoad.results]),
      boundTabIds,
      automaticDiscoveryRequired: true,
      bindable: [],
      panes: []
    };
  }
  const outcomes = await readLayoutsForBoundPairs(healthyCompleteBound, paneLoad.panes, request.connector);
  const layoutFailures = failedLayoutTargets(healthyCompleteBound, outcomes);
  const layoutFailureResults = await benchLayoutFailures(healthyPairFiles, layoutFailures, request);
  const runnable = healthyPairFiles.filter((entry) => !layoutFailures.has(entry.target.pairFilePath));
  const recovery = await recoverDeadPiPanes({
    entries: runnable,
    panes: paneLoad.panes,
    config: request.config,
    connector: request.connector,
    effects: request.effects,
    operational: request.operational
  });
  const layouts = successfulLayouts(outcomes);
  const results = await Promise.all(
    // The declared tier benches on the pair-file path; without this hold check a persistent
    // failure re-resolved and re-benched the same target on every reconciliation pass.
    recovery.entries.map(async (entry) =>
      (await errorBenchHolds(
        entry.target.pairFilePath,
        entry.target.controlRoot,
        request.effects,
        request.operational,
        targetLabel(activePairTargetRef(entry.target))
      ))
        ? ('idle' as const)
        : runDeclaredPairIteration({
            target: entry.target,
            pairPath: entry.pairPath,
            pairFile: entry.pairFile,
            panes: paneLoad.panes,
            layouts,
            config: request.config,
            options: request.options,
            connector: request.connector,
            effects: request.effects,
            operational: request.operational
          })
    )
  );
  return {
    result: combinePairIterationResults([
      ...results,
      ...recovery.results,
      ...readFailures,
      ...duplicateResults,
      ...layoutFailureResults
    ]),
    boundTabIds,
    automaticDiscoveryRequired:
      declaredHasUnbound(pairFiles) || paneLoad.panes.some((pane) => !boundTabIds.has(pane.tabId)),
    bindable: bindableDeclaredPairs(healthyPairFiles),
    panes: paneLoad.panes
  };
}
