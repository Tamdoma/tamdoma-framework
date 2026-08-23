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
import { benchWithKey, createBenchController, resumeFromBench } from './pair-iteration-bench';
import { dispatchIterationActions } from './pair-iteration-dispatch';
import { evaluateDependencyHold } from './dependency-hold';
import { evaluateWipGuard } from './pair-iteration-footprint';
import { applyPendingBlockCapRelease } from './pair-iteration-block-cap';
import {
  applyIterationCaps,
  isMergeReconciliationBench,
  prepareIterationCapture,
  resolveIterationDecision
} from './pair-iteration-gates';
import type { PairIterationRuntime } from './pair-iteration-runtime';
import { refreshIterationCapture } from './pair-iteration-runtime';
import { stampPaneRunStatus } from './pane-status-stamp';

export async function runPairIteration(
  ...[adopted, config, options, connector, effects, operational, signal]: [
    AdoptedPair,
    IssuesOrchestrator,
    ReconciliationOptions,
    HerdrConnector,
    HostEffects,
    OperationalState,
    AbortSignal?
  ]
): Promise<PairIterationResult> {
  operational.passCounters.targetsEvaluated += 1;
  const invariantState: PairIterationInvariantState = { resume: benchResumeFingerprintFromAdopted(adopted) };
  const runtime: PairIterationRuntime = {
    adopted,
    config,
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
  await stampPaneRunStatus(runtime, capture);
  const target = targetKey(capture.target);
  const controller = createBenchController(runtime, capture, benchStateKey(capture));
  await applyPendingBlockCapRelease(runtime, target, capture.phase);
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
  const dependency = evaluateDependencyHold({ execRoot: runtime.options.execRoot, capture, decision });
  const resolution = await resolveIterationDecision({
    runtime,
    capture,
    decision,
    target,
    controller,
    wip,
    dependency
  });
  return resolution.kind === 'result'
    ? resolution.result
    : dispatchIterationActions(runtime, resolution.decision, target, controller);
}
