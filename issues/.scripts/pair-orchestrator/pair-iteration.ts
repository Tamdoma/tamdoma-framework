#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import { BoundaryParseError, CommandExecutionError, OrchestratorRefusalError } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { CommandAbortedError } from './diagnostics-boundaries';
import { PairIterationInvariantError } from './dispatch';
import type { PairIterationInvariantState, PairIterationResult, WatchHostOptions } from './iteration-context';
import { reducerForCapture } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import type { AdoptedPair } from './postcondition-policy';
import { benchResumeFingerprintFromAdopted, benchStateKey } from './postcondition-policy';
import type { TemplateValidation } from './reducer-policy';
import { bench, createBenchController, resumeFromBench } from './pair-iteration-bench';
import { dispatchIterationActions } from './pair-iteration-dispatch';
import { applyIterationCaps, prepareIterationCapture, resolveIterationDecision } from './pair-iteration-gates';
import type { PairIterationRuntime } from './pair-iteration-runtime';

export async function runPairIteration(
  ...[adopted, config, validation, options, connector, effects, operational, signal]: [
    AdoptedPair,
    IssuesOrchestrator,
    TemplateValidation,
    WatchHostOptions,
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
      error instanceof BoundaryParseError
    ) {
      throw error;
    }
    if (error instanceof Error) throw new PairIterationInvariantError(error, invariantState.resume);
    throw error;
  }
}

async function executePairIteration(runtime: PairIterationRuntime): Promise<PairIterationResult> {
  const prepared = await prepareIterationCapture(runtime);
  const capture = prepared.capture;
  const target = targetKey(capture.target);
  const controller = createBenchController(runtime, capture, benchStateKey(capture));
  if (prepared.preBenchReason !== undefined) return bench(controller, prepared.preBenchReason);
  const decision = reducerForCapture(capture, runtime.config);
  const resume = await resumeFromBench(controller, capture, decision);
  if (resume.kind === 'result') return resume.result;
  const capResult = await applyIterationCaps(runtime, capture, target, controller);
  if (capResult !== undefined) return capResult;
  const resolution = await resolveIterationDecision({ runtime, capture, decision, target, controller });
  return resolution.kind === 'result'
    ? resolution.result
    : dispatchIterationActions(runtime, resolution.decision, target, controller);
}
