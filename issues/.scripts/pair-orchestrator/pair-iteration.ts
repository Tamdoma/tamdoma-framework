#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import { BoundaryParseError, CommandExecutionError, OrchestratorRefusalError } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { CommandAbortedError, DiagnosticsOperationError } from './diagnostics-boundaries';
import { PairIterationInvariantError } from './dispatch';
import type { PairIterationInvariantState, PairIterationResult, ReconciliationOptions } from './iteration-context';
import { reducerForCapture } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import type { AdoptedPair } from './postcondition-policy';
import { benchResumeFingerprintFromAdopted, benchStateKey } from './postcondition-policy';
import type { TemplateValidation } from './reducer-policy';
import { benchWithKey, createBenchController, resumeFromBench } from './pair-iteration-bench';
import { dispatchIterationActions } from './pair-iteration-dispatch';
import { evaluateWipGuard } from './pair-iteration-footprint';
import {
  applyIterationCaps,
  applyPendingBlockCapRelease,
  isMergeReconciliationBench,
  prepareIterationCapture,
  resolveIterationDecision
} from './pair-iteration-gates';
import type { PairIterationRuntime } from './pair-iteration-runtime';
import { refreshIterationCapture } from './pair-iteration-runtime';

export async function runPairIteration(
  ...[adopted, config, validation, options, connector, effects, operational, signal]: [
    AdoptedPair,
    IssuesOrchestrator,
    TemplateValidation,
    ReconciliationOptions,
    HerdrConnector,
    HostEffects,
    OperationalState,
    AbortSignal?
  ]
): Promise<PairIterationResult> {
  const invariantState: PairIterationInvariantState = { resume: benchResumeFingerprintFromAdopted(adopted) };
  const runtime: PairIterationRuntime = {
    adopted,
    config,
    validation,
    options,
    connector,
    effects,
    operational,
    invariantState,
    signal
  };
  try {
    return await executePairIteration(runtime);
  } catch (error) {
    if (
      error instanceof OrchestratorRefusalError ||
      error instanceof CommandExecutionError ||
      error instanceof CommandAbortedError ||
      error instanceof DiagnosticsOperationError ||
      error instanceof BoundaryParseError
    ) {
      throw error;
    }
    if (error instanceof Error) throw new PairIterationInvariantError(error, invariantState.resume);
    throw error;
  }
}

async function executePairIteration(runtime: PairIterationRuntime): Promise<PairIterationResult> {
  const previous = runtime.operational.benched.get(runtime.adopted.pair.tabId);
  const mergeReconciliationBench = isMergeReconciliationBench(previous);
  if (mergeReconciliationBench) {
    const retryCapture = await refreshIterationCapture(runtime);
    const retryController = createBenchController(runtime, retryCapture, benchStateKey(retryCapture));
    // A merge-reconciliation bench never carries a wipOwner, so the resume needs no WIP evaluation.
    const retryResume = await resumeFromBench(
      retryController,
      retryCapture,
      reducerForCapture(retryCapture, runtime.config),
      { kind: 'proceed' }
    );
    if (retryResume.kind === 'result') return retryResume.result;
  }
  const prepared = await prepareIterationCapture(runtime);
  const capture = prepared.capture;
  const target = targetKey(capture.target);
  const controller = createBenchController(runtime, capture, benchStateKey(capture));
  await applyPendingBlockCapRelease(runtime, target);
  if (prepared.preBench !== undefined) {
    return benchWithKey(controller, prepared.preBench);
  }
  const decision = reducerForCapture(capture, runtime.config);
  const wip = await evaluateWipGuard({ runtime, capture, decision });
  if (!mergeReconciliationBench) {
    const resume = await resumeFromBench(controller, capture, decision, wip.decision);
    if (resume.kind === 'result') return resume.result;
  }
  const capResult = await applyIterationCaps(runtime, capture, target, controller);
  if (capResult !== undefined) return capResult;
  const resolution = await resolveIterationDecision({ runtime, capture, decision, target, controller, wip });
  return resolution.kind === 'result'
    ? resolution.result
    : dispatchIterationActions(runtime, resolution.decision, target, controller);
}
