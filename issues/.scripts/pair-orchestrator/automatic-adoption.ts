#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import type { SessionSnapshot } from './command-boundaries';
import { CommandExecutionError, OrchestratorRefusalError } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { PairIterationInvariantError } from './dispatch';
import { benchOnError, benchPairInvariant, errorBenchHolds } from './failure-recovery';
import type { PairIterationResult, ReconciliationOptions } from './iteration-context';
import { combinePairIterationResults } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import { adoptPair, autoHoldReason, notifyAutoHold, readAdoptionRequirements } from './pair-adoption';
import { discoverPairOutcomes, discoveryOutcomeIdentity } from './pair-discovery';
import { runPairIteration } from './pair-iteration';
import type { AdoptedPair } from './postcondition-policy';
import { resolveBootstrapTarget } from './session-lock';
import { bootstrapBenchHolds, releaseBootstrapBench, runBootstrapDelivery } from './bootstrap-delivery';

type AutomaticPairOutcome = ReturnType<typeof discoverPairOutcomes>[number];

export interface AutomaticAdoptionRequest {
  config: IssuesOrchestrator;
  options: ReconciliationOptions;
  connector: HerdrConnector;
  effects: HostEffects;
  operational: OperationalState;
  snapshot: SessionSnapshot;
  excludedTabIds: ReadonlySet<string>;
}

function benchAutomaticError(
  request: AutomaticAdoptionRequest,
  tabId: string,
  label: string,
  error: OrchestratorRefusalError | CommandExecutionError
): Promise<PairIterationResult> {
  return benchOnError(
    tabId,
    label,
    error,
    request.options.execRoot,
    request.connector,
    request.effects,
    request.operational
  );
}

async function adoptAutomaticPair(
  outcome: Extract<AutomaticPairOutcome, { kind: 'pair' }>,
  request: AutomaticAdoptionRequest
): Promise<AdoptedPair | PairIterationResult> {
  try {
    return await adoptPair(
      outcome.pair,
      request.config,
      request.options.execRoot,
      request.effects,
      request.operational
    );
  } catch (error) {
    if (!(error instanceof OrchestratorRefusalError || error instanceof CommandExecutionError)) throw error;
    return benchAutomaticError(request, outcome.pair.tabId, outcome.pair.label, error);
  }
}

function benchInvariant(
  adopted: AdoptedPair,
  error: PairIterationInvariantError,
  request: AutomaticAdoptionRequest
): Promise<PairIterationResult> {
  return benchPairInvariant({
    context: {
      tabId: adopted.pair.tabId,
      label: adopted.pair.label,
      target: targetKey(adopted.target),
      boundary: 'runAutomaticAdoption',
      resume: error.resume
    },
    error: error.original,
    execRoot: request.options.execRoot,
    effects: request.effects,
    operational: request.operational
  });
}

async function runAdoptedPair(adopted: AdoptedPair, request: AutomaticAdoptionRequest): Promise<PairIterationResult> {
  if (adopted.released) return 'idle';
  try {
    return await runPairIteration(
      adopted,
      request.config,
      request.options,
      request.connector,
      request.effects,
      request.operational
    );
  } catch (error) {
    if (error instanceof OrchestratorRefusalError && autoHoldReason(error.reason)) {
      const refusalHoldReason = `${error.reason}: ${error.message}`;
      return notifyAutoHold({
        operational: request.operational,
        connector: request.connector,
        effects: request.effects,
        key: `${adopted.pair.tabId}|${error.reason}|${error.message}`,
        label: adopted.pair.label,
        reason: refusalHoldReason
      });
    }
    if (error instanceof PairIterationInvariantError) return benchInvariant(adopted, error, request);
    if (!(error instanceof OrchestratorRefusalError || error instanceof CommandExecutionError)) throw error;
    return benchAutomaticError(request, adopted.pair.tabId, adopted.pair.label, error);
  }
}

async function reconcileAutomaticOutcome(
  outcome: AutomaticPairOutcome,
  request: AutomaticAdoptionRequest
): Promise<PairIterationResult> {
  const discovered = discoveryOutcomeIdentity(outcome);
  if (
    await errorBenchHolds(
      discovered.tabId,
      request.options.execRoot,
      request.effects,
      request.operational,
      discovered.label
    )
  ) {
    return 'idle';
  }
  if (outcome.kind === 'refusal') {
    return benchAutomaticError(request, outcome.tabId, outcome.label, outcome.error);
  }
  try {
    const identity = await resolveBootstrapTarget(request.options.execRoot, outcome.pair.label, request.effects);
    if (identity.kind === 'seed-only') {
      await readAdoptionRequirements(outcome.pair, request.config, request.effects);
      const provisional = { kind: 'provisional' as const, pair: outcome.pair, seedPath: identity.seedPath };
      if (
        await bootstrapBenchHolds({
          provisional,
          execRoot: request.options.execRoot,
          effects: request.effects,
          operational: request.operational
        })
      )
        return 'idle';
      return runBootstrapDelivery({
        provisional,
        config: request.config,
        execRoot: request.options.execRoot,
        connector: request.connector,
        effects: request.effects,
        operational: request.operational
      });
    }
    await releaseBootstrapBench({
      pair: outcome.pair,
      effects: request.effects,
      operational: request.operational
    });
  } catch (error) {
    if (!(error instanceof OrchestratorRefusalError || error instanceof CommandExecutionError)) throw error;
    return benchAutomaticError(request, outcome.pair.tabId, outcome.pair.label, error);
  }
  const adopted = await adoptAutomaticPair(outcome, request);
  return typeof adopted === 'string' ? adopted : runAdoptedPair(adopted, request);
}

export async function runAutomaticAdoption(request: AutomaticAdoptionRequest): Promise<PairIterationResult> {
  const outcomes = discoverPairOutcomes(request.snapshot, request.options.execRoot, request.options.workspaceId).filter(
    (outcome) => !request.excludedTabIds.has(outcome.kind === 'pair' ? outcome.pair.tabId : outcome.tabId)
  );
  return combinePairIterationResults(
    await Promise.all(outcomes.map((outcome) => reconcileAutomaticOutcome(outcome, request)))
  );
}
