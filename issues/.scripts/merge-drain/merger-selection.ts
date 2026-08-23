import type { MergerOwnershipVerdict } from '../issue-master-liveness';
import type { MergeSnapshot, MergeTarget, PostconditionClassification } from './merge-drain-model';
import type { DrainTemplates, FreshEligibility, MergeLockHandle, MergeLockOwner } from './merge-policy';
import { createMergeLockOwner, decideFreshness, decidePostDispatch, validateDrainTemplateValues } from './merge-policy';
import type {
  DrainLaneStop,
  HerdrAgent,
  HerdrConnector,
  LaneBaseline,
  LaneRestoration,
  LaneStopReason,
  MergeAbortResult,
  MergeDrainNarrationEvent,
  RegistrationWait,
  TargetOutcome
} from './herdr-boundaries';
import {
  MERGER_AGENT_RUNTIME,
  MERGER_TAB_LABEL,
  MergerResolutionError,
  mergerPane,
  mergerTab,
  renderDrainTemplate,
  validateMerger
} from './herdr-boundaries';
import { laneCanContinue } from './lane-restoration-policy';
import { startMergerAgent } from './merger-agent-launch';
import type { HerdrRetryWarning } from './herdr-retry';
import { retryHerdr } from './herdr-retry';
import { resolveInitialOwnershipLoss, resolveOwnershipLoss } from './ownership-lease';
import { reapMergedTarget, type TargetReapDrainEffects } from './target-reap';
export { HerdrTransportError, retryHerdr } from './herdr-retry';
export type { HerdrFailureContext, HerdrRetryWarning } from './herdr-retry';
export { laneCanContinue } from './lane-restoration-policy';
export async function waitForRegisteredMerger(
  controlRoot: string,
  wait: RegistrationWait,
  effects: MergeDrainEffects
): Promise<HerdrAgent> {
  const deadline = effects.now() + wait.timeoutMs;
  let attempts = 0;
  while (true) {
    const snapshot = await retryHerdr(() => effects.connector.snapshot(), effects);
    attempts += 1;
    if (mergerTab(snapshot, effects.connector.workspaceId, controlRoot) === null) {
      throw new MergerResolutionError('Expected merger tab after agent start', {
        kind: 'missing-after-mutation',
        stage: wait.stage,
        label: MERGER_TAB_LABEL,
        workspaceId: effects.connector.workspaceId,
        controlRoot
      });
    }
    try {
      return validateMerger(snapshot, wait.paneId, controlRoot, effects.connector.workspaceId);
    } catch (error) {
      if (
        !(error instanceof MergerResolutionError) ||
        error.evidence.kind !== 'agent-count' ||
        error.evidence.paneIds.length !== 0
      )
        throw error;
    }
    const remainingMs = deadline - effects.now();
    if (remainingMs <= 0) {
      throw new MergerResolutionError('Timed out waiting for merger agent registration', {
        kind: 'registration-timeout',
        paneId: wait.paneId,
        label: MERGER_TAB_LABEL,
        runtime: MERGER_AGENT_RUNTIME,
        workspaceId: effects.connector.workspaceId,
        controlRoot,
        timeoutMs: wait.timeoutMs,
        attempts
      });
    }
    await effects.sleep(Math.min(100, remainingMs));
  }
}

type DedicatedMergerResolution = { kind: 'already-healthy' | 'repaired'; merger: HerdrAgent };

async function resolveDedicatedMergerState(
  controlRoot: string,
  effects: MergeDrainEffects,
  timeoutMs: number
): Promise<DedicatedMergerResolution> {
  const connector = effects.connector;
  const initial = await retryHerdr(() => connector.snapshot(), effects);
  const existingTab = mergerTab(initial, connector.workspaceId, controlRoot);
  if (existingTab !== null) {
    const pane = mergerPane(initial, existingTab);
    if (initial.agents.filter((agent) => agent.tabId === existingTab.tabId).length === 0) {
      await startMergerAgent({ paneId: pane.paneId, stage: 'restart', timeoutMs, effects });
      return {
        kind: 'repaired',
        merger: await waitForRegisteredMerger(
          controlRoot,
          { paneId: pane.paneId, stage: 'restart', timeoutMs },
          effects
        )
      };
    }
    return {
      kind: 'already-healthy',
      merger: validateMerger(initial, pane.paneId, controlRoot, connector.workspaceId)
    };
  }
  await retryHerdr(() => connector.createTab(controlRoot, MERGER_TAB_LABEL), effects);
  const createdSnapshot = await retryHerdr(() => connector.snapshot(), effects);
  const createdTab = mergerTab(createdSnapshot, connector.workspaceId, controlRoot);
  if (createdTab === null) {
    throw new MergerResolutionError('Expected merger tab after creation', {
      kind: 'missing-after-mutation',
      stage: 'create',
      label: MERGER_TAB_LABEL,
      workspaceId: connector.workspaceId,
      controlRoot
    });
  }
  const pane = mergerPane(createdSnapshot, createdTab);
  await startMergerAgent({ paneId: pane.paneId, stage: 'start', timeoutMs, effects });
  return {
    kind: 'repaired',
    merger: await waitForRegisteredMerger(controlRoot, { paneId: pane.paneId, stage: 'start', timeoutMs }, effects)
  };
}

export async function resolveDedicatedMerger(
  controlRoot: string,
  effects: MergeDrainEffects,
  timeoutMs: number
): Promise<HerdrAgent> {
  return (await resolveDedicatedMergerState(controlRoot, effects, timeoutMs)).merger;
}

export type MergerProvisionResult = DedicatedMergerResolution;

export async function provisionDedicatedMerger(
  controlRoot: string,
  effects: MergeDrainEffects,
  timeoutMs: number
): Promise<MergerProvisionResult> {
  return resolveDedicatedMergerState(controlRoot, effects, timeoutMs);
}

export interface MergeDrainEffects extends TargetReapDrainEffects {
  controlRoot: string;
  templates: DrainTemplates;
  connector: HerdrConnector;
  mergerLaunchArgs(): readonly string[];
  now(): number;
  sleep(timeoutMs: number): Promise<void>;
  mergeHeadPresent(): boolean;
  captureBaseline(target: MergeTarget): LaneBaseline;
  mainTip(): string;
  confirmHoldEvidence(
    target: MergeTarget,
    classification: Extract<PostconditionClassification, { outcome: 'hold' }>
  ): void;
  abortMerge(target: MergeTarget): MergeAbortResult;
  checkRestoration(target: MergeTarget, baseline: LaneBaseline): LaneRestoration;
  acquire(owner: MergeLockOwner): MergeLockHandle;
  release(handle: MergeLockHandle): void;
  discover(releaseId: string, createdAt: string): MergeSnapshot;
  readFresh(target: MergeTarget): FreshEligibility;
  releasePark(target: MergeTarget): void;
  classify(target: MergeTarget): PostconditionClassification;
  mergerOwnership(): Promise<MergerOwnershipVerdict>;
  clearCommand(runtime: string): string;
  narrate(event: MergeDrainNarrationEvent): void;
  warn(warning: HerdrRetryWarning): void;
}

export type MergerSelector = { kind: 'auto' } | { kind: 'explicit'; paneId: string };

export interface DrainExecutionRequest {
  releaseId: string;
  startedAt: string;
  ownerToken: string;
  timeoutMs: number;
}

export type DrainRequest = DrainExecutionRequest & { selector: MergerSelector };

export type ResolvedDrainRequest = DrainExecutionRequest & { mergerId: string };

export interface DrainResult {
  releaseId: string;
  snapshotSize: number;
  outcomes: readonly TargetOutcome[];
}

export class DrainStoppedError extends Error {
  constructor(public readonly stop: DrainLaneStop) {
    super(`Merge lane stopped ${JSON.stringify(stop)}`);
  }
}

export function notificationReason(target: MergeTarget, classification: PostconditionClassification): string {
  return JSON.stringify({
    target: target.identity,
    outcome: classification.outcome,
    shape: classification.shape,
    evidence: classification.evidence
  });
}

export async function notifyHold(
  target: MergeTarget,
  classification: PostconditionClassification,
  request: DrainExecutionRequest,
  effects: MergeDrainEffects
): Promise<void> {
  const text = renderDrainTemplate(effects.templates.sharedLogicHold, {
    target: target.identity,
    reason: notificationReason(target, classification)
  });
  await retryHerdr(() => effects.connector.notify(text, request.timeoutMs), effects);
}

export function appendOutcome(outcomes: TargetOutcome[], outcome: TargetOutcome, effects: MergeDrainEffects): void {
  outcomes.push(outcome);
  effects.narrate({ event: 'target-outcome', outcome });
}

export function unattemptedIdentities(snapshot: MergeSnapshot, index: number): string[] {
  return snapshot.entries.slice(index).map((entry) => entry.target.identity);
}

export function stopLane(
  ...[releaseId, outcomes, unattempted, reason, effects]: [
    string,
    readonly TargetOutcome[],
    readonly string[],
    LaneStopReason,
    MergeDrainEffects
  ]
): never {
  const stop: DrainLaneStop = { releaseId, outcomes: [...outcomes], unattempted: [...unattempted], reason };
  effects.narrate({ event: 'lane-stop', stop });
  throw new DrainStoppedError(stop);
}

export function finishDrain(
  releaseId: string,
  snapshotSize: number,
  outcomes: readonly TargetOutcome[],
  effects: MergeDrainEffects
): DrainResult {
  const result = { releaseId, snapshotSize, outcomes: [...outcomes] };
  effects.narrate({ event: 'final-report', releaseId: result.releaseId, outcomes: result.outcomes });
  return result;
}

export async function waitForMergerReady(
  request: ResolvedDrainRequest,
  effects: MergeDrainEffects
): Promise<HerdrAgent> {
  await retryHerdr(() => effects.connector.waitSettled(request.mergerId, request.timeoutMs), effects);
  const snapshot = await retryHerdr(() => effects.connector.snapshot(), effects);
  const merger = validateMerger(snapshot, request.mergerId, effects.controlRoot, effects.connector.workspaceId);
  if (merger.status === 'blocked') {
    throw new MergerResolutionError('Merger remained blocked after wait', {
      kind: 'blocked-after-wait',
      paneId: merger.paneId,
      status: merger.status
    });
  }
  if (merger.status !== 'idle' && merger.status !== 'done') {
    throw new MergerResolutionError('Merger did not become dispatch-ready after wait', {
      kind: 'not-ready-after-wait',
      paneId: merger.paneId,
      status: merger.status
    });
  }
  return merger;
}

export async function clearBetweenTargets(
  merger: HerdrAgent,
  request: ResolvedDrainRequest,
  effects: MergeDrainEffects
): Promise<HerdrAgent> {
  const clearCommand = effects.clearCommand(merger.runtime);
  await retryHerdr(() => effects.connector.clear(request.mergerId, clearCommand, request.timeoutMs), effects);
  return waitForMergerReady(request, effects);
}

export function validateDrainRequest(request: DrainRequest, effects: MergeDrainEffects): void {
  if (request.selector.kind === 'explicit' && request.selector.paneId.length === 0)
    throw new Error('Expected a non-empty merger identifier');
  if (!Number.isInteger(request.timeoutMs) || request.timeoutMs <= 0)
    throw new Error('Expected a positive drain timeout');
  validateDrainTemplateValues(effects.templates);
}

interface TargetDrainContext {
  request: ResolvedDrainRequest;
  effects: MergeDrainEffects;
  snapshot: MergeSnapshot;
  outcomes: TargetOutcome[];
  target: MergeTarget;
  index: number;
}

async function clearAfterTarget(context: TargetDrainContext, merger: HerdrAgent): Promise<void> {
  await clearBetweenTargets(merger, context.request, context.effects);
}

function stopForRestoration(
  context: TargetDrainContext,
  classification: PostconditionClassification,
  restoration: LaneRestoration
): never {
  return stopLane(
    context.request.releaseId,
    context.outcomes,
    unattemptedIdentities(context.snapshot, context.index + 1),
    { kind: 'restoration-failed', target: context.target.identity, classification, restoration },
    context.effects
  );
}

async function handleFreshness(context: TargetDrainContext, merger: HerdrAgent): Promise<boolean> {
  const { effects, target } = context;
  const freshness = decideFreshness(target, effects.readFresh(target), effects.classify(target));
  if (freshness.action === 'lane-stop') {
    stopLane(
      context.request.releaseId,
      context.outcomes,
      unattemptedIdentities(context.snapshot, context.index),
      {
        kind: 'pre-dispatch-non-current',
        target: target.identity,
        actual: freshness.actual,
        eligibility: freshness.eligibility,
        classification: freshness.classification
      },
      effects
    );
  }
  if (freshness.action === 'fail') {
    appendOutcome(
      context.outcomes,
      { outcome: 'failed', target: target.identity, reason: `pre-dispatch:${freshness.eligibility.reason}` },
      effects
    );
    await clearAfterTarget(context, merger);
    return true;
  }
  if (freshness.action === 'absorb') {
    appendOutcome(
      context.outcomes,
      { outcome: 'absorbed', target: target.identity, reason: freshness.classification.shape },
      effects
    );
    reapMergedTarget(target, merger, effects);
    await clearAfterTarget(context, merger);
    return true;
  }
  return false;
}

async function handleMergedTarget(
  context: TargetDrainContext,
  merger: HerdrAgent,
  baseline: LaneBaseline,
  classification: Extract<PostconditionClassification, { outcome: 'success' }>
): Promise<void> {
  const restoration = context.effects.checkRestoration(context.target, baseline);
  if (!laneCanContinue(classification, restoration)) stopForRestoration(context, classification, restoration);
  appendOutcome(
    context.outcomes,
    { outcome: 'merged', target: context.target.identity, reason: classification.shape },
    context.effects
  );
  reapMergedTarget(context.target, merger, context.effects);
  await clearAfterTarget(context, merger);
}

async function handleHeldTarget(
  context: TargetDrainContext,
  merger: HerdrAgent,
  baseline: LaneBaseline,
  classification: Extract<PostconditionClassification, { outcome: 'hold' }>
): Promise<void> {
  const { effects, target } = context;
  effects.confirmHoldEvidence(target, classification);
  const abort = effects.abortMerge(target);
  if (abort.status !== 0) {
    stopLane(
      context.request.releaseId,
      context.outcomes,
      unattemptedIdentities(context.snapshot, context.index + 1),
      { kind: 'abort-failed', target: target.identity, classification, abort },
      effects
    );
  }
  const restoration = effects.checkRestoration(target, baseline);
  if (!restoration.restored) stopForRestoration(context, classification, restoration);
  await notifyHold(target, classification, context.request, effects);
  appendOutcome(context.outcomes, { outcome: 'held', target: target.identity, reason: classification.shape }, effects);
  await clearAfterTarget(context, merger);
}

async function dispatchTarget(context: TargetDrainContext): Promise<void> {
  const { effects, target } = context;
  const baseline = effects.captureBaseline(target);
  effects.narrate({
    event: 'target-start',
    target: target.identity,
    index: context.index + 1,
    total: context.snapshot.entries.length
  });
  effects.releasePark(target);
  const prompt = renderDrainTemplate(effects.templates.mergeExecute, { target: target.artifactRoot, reason: '' });
  await retryHerdr(
    () => effects.connector.prompt(context.request.mergerId, prompt, context.request.timeoutMs),
    effects
  );
  const readyMerger = await waitForMergerReady(context.request, effects);
  const classification = effects.classify(target);
  const decision = decidePostDispatch(classification, effects.mainTip());
  if (decision.action === 'merged' && classification.outcome === 'success') {
    await handleMergedTarget(context, readyMerger, baseline, classification);
    return;
  }
  if (decision.action === 'lane-stop') {
    stopLane(
      context.request.releaseId,
      context.outcomes,
      unattemptedIdentities(context.snapshot, context.index + 1),
      { kind: 'post-dispatch-non-current', target: target.identity, classification },
      effects
    );
  }
  if (decision.action === 'held' && classification.outcome === 'hold') {
    await handleHeldTarget(context, readyMerger, baseline, classification);
    return;
  }
  const restoration = effects.checkRestoration(target, baseline);
  if (!laneCanContinue(classification, restoration)) stopForRestoration(context, classification, restoration);
  appendOutcome(
    context.outcomes,
    { outcome: 'failed', target: target.identity, reason: classification.shape },
    effects
  );
  await clearAfterTarget(context, readyMerger);
}

export async function drainMergeLaneWithHeldLock(
  request: ResolvedDrainRequest,
  selectedMerger: HerdrAgent,
  effects: MergeDrainEffects
): Promise<DrainResult> {
  effects.clearCommand(selectedMerger.runtime);
  const snapshot = effects.discover(request.releaseId, request.startedAt);
  effects.narrate({
    event: 'frozen-manifest',
    releaseId: request.releaseId,
    identities: snapshot.entries.map((entry) => entry.target.identity)
  });
  effects.narrate({
    event: 'merger-identity',
    paneId: selectedMerger.paneId,
    runtime: selectedMerger.runtime,
    cwd: selectedMerger.cwd
  });
  const outcomes: TargetOutcome[] = [];

  for (const [index, entry] of snapshot.entries.entries()) {
    const context: TargetDrainContext = {
      request,
      effects,
      snapshot,
      outcomes,
      target: entry.target,
      index
    };
    const ownershipLoss = await resolveOwnershipLoss(effects);
    if (ownershipLoss !== null)
      stopLane(request.releaseId, outcomes, unattemptedIdentities(snapshot, index), ownershipLoss, effects);
    const merger = await waitForMergerReady(request, effects);
    if (await handleFreshness(context, merger)) continue;
    await dispatchTarget(context);
  }
  const ownershipLoss = await resolveOwnershipLoss(effects);
  if (ownershipLoss !== null) stopLane(request.releaseId, outcomes, [], ownershipLoss, effects);
  return finishDrain(request.releaseId, snapshot.entries.length, outcomes, effects);
}

export type ResolvedDrainResult = { merger: HerdrAgent; result: DrainResult };

export async function executeDrainRequest(
  request: DrainRequest,
  effects: MergeDrainEffects
): Promise<ResolvedDrainResult> {
  validateDrainRequest(request, effects);
  const lockMergerId = request.selector.kind === 'auto' ? MERGER_TAB_LABEL : request.selector.paneId;
  const owner = createMergeLockOwner(
    process.pid,
    request.startedAt,
    effects.controlRoot,
    lockMergerId,
    request.releaseId,
    request.ownerToken
  );
  const lock = effects.acquire(owner);
  try {
    if (effects.mergeHeadPresent())
      throw new Error(
        `Refusing merge drain while MERGE_HEAD exists ${JSON.stringify({ controlRoot: effects.controlRoot })}`
      );
    const ownershipLoss = await resolveInitialOwnershipLoss(request, effects);
    if (ownershipLoss !== null)
      stopLane(request.releaseId, [], ownershipLoss.unattempted, ownershipLoss.reason, effects);
    const merger =
      request.selector.kind === 'auto'
        ? await resolveDedicatedMerger(effects.controlRoot, effects, request.timeoutMs)
        : validateMerger(
            await retryHerdr(() => effects.connector.snapshot(), effects),
            request.selector.paneId,
            effects.controlRoot,
            effects.connector.workspaceId
          );
    const result = await drainMergeLaneWithHeldLock({ ...request, mergerId: merger.paneId }, merger, effects);
    return { merger, result };
  } finally {
    effects.release(lock);
  }
}
