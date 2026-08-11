#!/usr/bin/env bun

import * as checkpoint from '../../../checkpoint-context-rotation';
import { configuredImplementationRebuttalGate } from '../../../lifecycle';
import type { LivenessState } from '../../../issue-master-liveness';
import * as pairApi from '../../../pair-orchestrator';
import type {
  CheckpointHostDependencies,
  SerializedStateUpdater,
  TransportDependencies,
  WatchdogScope
} from '../watchdog-contract';
import { activePairTargetRef } from '../watchdog-contract';
import * as runtime from '../watchdog-infrastructure';
import * as policy from '../checkpoint-policy';
import { pruneSlotMonitorBindings, slotBindingKey } from '../../monitor-epochs';
import { runSuccessor } from './checkpoint-successor-delivery';
import {
  bindSlotSuccessorMonitor,
  coveredByDriver,
  createStateController,
  handleImmediateOpportunity,
  pairMap,
  parsedCheckpointStatus,
  recordFailure,
  retireStaleSuccessorMonitor,
  type Opportunity,
  type ProcessingEnvironment,
  type RotationOpportunity,
  type RotationRequest,
  type SlotContext,
  type Target,
  type UsageEvaluation,
  type ClearEvaluation
} from './checkpoint-processing-state';
function clearedStage(
  context: SlotContext
): Extract<checkpoint.CheckpointStage, { kind: 'clear-requested' | 'cleared-with-replacement-session' }> | null {
  const stage = runtime.checkpointTrackerState(context.state.latest()).trackers[
    `${pairApi.targetKey(context.targetRef)}|${context.slot}`
  ]?.stage;
  if (stage === null || stage === undefined) return null;
  return stage.kind === 'clear-requested' || stage.kind === 'cleared-with-replacement-session' ? stage : null;
}

async function handleReplacementOpportunity(
  context: SlotContext,
  opportunity: Extract<Opportunity, { kind: 'replacement-session' | 'successor-pending' }>
): Promise<void> {
  const config = context.host.readConfig(context.watchdogScope.controlRoot).orchestrator;
  if (config === undefined || config.enabled === false) {
    await recordFailure(context, {
      fingerprint: opportunity.fingerprint,
      reason: 'config-disabled',
      sessionId: context.pane.sessionId
    });
    return;
  }
  const stage = clearedStage(context);
  if (stage === null) return;
  const replacementSessionId = opportunity.replacementSessionId;
  await context.host.mergePairSession({
    controlRoot: context.watchdogScope.controlRoot,
    operational: context.operational,
    pairFile: context.host.readPairFile(context.watchdogScope.controlRoot, context.target),
    sessionId: replacementSessionId,
    slot: context.slot,
    target: context.target
  });
  if (opportunity.kind === 'replacement-session') {
    context.state.replace(
      checkpoint.recordClearAdoption({
        expectedSuccessor: stage.expectedSuccessor,
        fingerprint: opportunity.fingerprint,
        observedRecords: context.observedRecords,
        replacementSessionId,
        scope: context.scope,
        state: context.state.checkpoint(),
        threshold: stage.threshold,
        usedTokens: stage.usedTokens
      })
    );
    bindSlotSuccessorMonitor(context, { expectedSuccessor: stage.expectedSuccessor, replacementSessionId });
    await context.state.commit();
  }
  const successorRequest = {
    activePair: context.pair,
    config,
    expectedSuccessor: stage.expectedSuccessor,
    fingerprint: opportunity.fingerprint,
    replacementSessionId,
    threshold: stage.threshold,
    usedTokens: stage.usedTokens
  };
  if (await retireStaleSuccessorMonitor(context, successorRequest)) return;
  const activePair =
    opportunity.kind === 'replacement-session'
      ? {
          ...context.pair,
          slots: { ...context.pair.slots, [context.slot]: { ...context.pane, sessionId: replacementSessionId } }
        }
      : context.pair;
  await runSuccessor(context, {
    activePair,
    config,
    expectedSuccessor: stage.expectedSuccessor,
    fingerprint: opportunity.fingerprint,
    replacementSessionId,
    threshold: stage.threshold,
    usedTokens: stage.usedTokens
  });
}

async function recordBootstrapResult(
  context: SlotContext,
  opportunity: RotationOpportunity,
  threshold: number,
  provenFresh: boolean
): Promise<void> {
  if (provenFresh) {
    context.state.replace(
      checkpoint.recordCheckpointObservation({
        disposition: 'proven-fresh',
        fingerprint: opportunity.fingerprint,
        observedRecords: context.observedRecords,
        scope: context.scope,
        state: context.state.checkpoint(),
        threshold
      })
    );
    await context.state.commit();
    return;
  }
  await recordFailure(context, {
    extras: { threshold },
    fingerprint: opportunity.fingerprint,
    reason: 'bootstrap-unproven',
    sessionId: context.pane.sessionId
  });
}

async function evaluateUsage(
  context: SlotContext,
  opportunity: RotationOpportunity,
  threshold: number,
  pairFile: ReturnType<CheckpointHostDependencies['readPairFile']>
): Promise<UsageEvaluation> {
  if (opportunity.kind === 'clear-pending') return { kind: 'rotate', usedTokens: opportunity.usedTokens };
  const transcript = await context.host.readTranscript(context.pane);
  if (transcript.kind === 'bootstrap-pending') {
    const bootstrap = checkpoint.classifyBootstrapEvidence(
      policy.checkpointBootstrapProof(context.tracker, pairFile[context.slot], context.pane.sessionId),
      transcript
    );
    await recordBootstrapResult(context, opportunity, threshold, bootstrap === 'proven-fresh');
    return { kind: 'stop' };
  }
  const usedTokens = transcript.usage.tokens;
  const shouldRotate = checkpoint.shouldRotateAtThreshold(usedTokens, threshold);
  context.state.replace(
    checkpoint.recordCheckpointObservation({
      disposition: shouldRotate ? 'above-threshold' : 'below-threshold',
      fingerprint: opportunity.fingerprint,
      observedRecords: context.observedRecords,
      scope: context.scope,
      state: context.state.checkpoint(),
      threshold,
      usedTokens
    })
  );
  await context.state.commit();
  return shouldRotate ? { kind: 'rotate', usedTokens } : { kind: 'stop' };
}

async function clearCheckpoint(context: SlotContext, request: RotationRequest): Promise<ClearEvaluation> {
  context.state.replace(
    checkpoint.recordClearRequested({
      expectedSuccessor: request.expectedSuccessor,
      fingerprint: request.fingerprint,
      observedRecords: context.observedRecords,
      scope: context.scope,
      state: context.state.checkpoint(),
      threshold: request.threshold,
      usedTokens: request.usedTokens
    })
  );
  await context.state.commit();
  const clearCommand = request.config.grammar?.claude?.clear_command;
  if (clearCommand === undefined) {
    await recordFailure(context, {
      extras: { threshold: request.threshold, usedTokens: request.usedTokens },
      fingerprint: request.fingerprint,
      reason: 'grammar-missing',
      sessionId: context.pane.sessionId
    });
    return { kind: 'stop' };
  }
  const clearResult = await pairApi.clearSlotSession({
    clearCommand,
    connector: context.connector,
    operational: context.operational,
    pair: context.pair,
    slot: context.slot
  });
  if (clearResult.kind !== 'cleared') {
    await recordFailure(context, {
      extras: { threshold: request.threshold, usedTokens: request.usedTokens },
      fingerprint: request.fingerprint,
      reason: clearResult.kind,
      sessionId: context.pane.sessionId
    });
    return { kind: 'stop' };
  }
  const replacementSessionId = clearResult.pair.slots[context.slot].sessionId;
  if (replacementSessionId === context.pane.sessionId) {
    await recordFailure(context, {
      extras: { threshold: request.threshold, usedTokens: request.usedTokens },
      fingerprint: request.fingerprint,
      reason: 'replacement-session-not-proven',
      sessionId: context.pane.sessionId
    });
    return { kind: 'stop' };
  }
  return { kind: 'cleared', pair: clearResult.pair, replacementSessionId };
}

async function adoptAndRunSuccessor(
  context: SlotContext,
  request: RotationRequest,
  pairFile: ReturnType<CheckpointHostDependencies['readPairFile']>,
  cleared: Extract<ClearEvaluation, { kind: 'cleared' }>
): Promise<void> {
  await context.host.mergePairSession({
    controlRoot: context.watchdogScope.controlRoot,
    operational: context.operational,
    pairFile,
    sessionId: cleared.replacementSessionId,
    slot: context.slot,
    target: context.target
  });
  context.state.replace(
    checkpoint.recordClearAdoption({
      expectedSuccessor: request.expectedSuccessor,
      fingerprint: request.fingerprint,
      observedRecords: context.observedRecords,
      replacementSessionId: cleared.replacementSessionId,
      scope: context.scope,
      state: context.state.checkpoint(),
      threshold: request.threshold,
      usedTokens: request.usedTokens
    })
  );
  bindSlotSuccessorMonitor(context, {
    expectedSuccessor: request.expectedSuccessor,
    replacementSessionId: cleared.replacementSessionId
  });
  await context.state.commit();
  await runSuccessor(context, {
    activePair: cleared.pair,
    config: request.config,
    expectedSuccessor: request.expectedSuccessor,
    fingerprint: request.fingerprint,
    replacementSessionId: cleared.replacementSessionId,
    threshold: request.threshold,
    usedTokens: request.usedTokens
  });
}

async function executeRotation(
  context: SlotContext,
  opportunity: RotationOpportunity,
  request: Omit<RotationRequest, 'usedTokens'>
): Promise<void> {
  try {
    const pairFile = context.host.readPairFile(context.watchdogScope.controlRoot, context.target);
    const usage = await evaluateUsage(context, opportunity, request.threshold, pairFile);
    if (usage.kind === 'stop') return;
    const rotation = { ...request, usedTokens: usage.usedTokens };
    const cleared = await clearCheckpoint(context, rotation);
    if (cleared.kind === 'stop') return;
    await adoptAndRunSuccessor(context, rotation, pairFile, cleared);
  } catch (error) {
    await recordFailure(context, {
      extras: {
        error: error instanceof Error ? error.message : String(error),
        threshold: request.config.checkpoint_context_threshold.claude
      },
      fingerprint: request.fingerprint,
      reason: 'boundary',
      sessionId: context.pane.sessionId
    });
  }
}

async function handleRotationOpportunity(context: SlotContext, opportunity: RotationOpportunity): Promise<void> {
  const parsedStatus = parsedCheckpointStatus(context.statusRead);
  const artifacts = pairApi.parseArtifactState(
    context.host.readArtifacts(context.watchdogScope.controlRoot, context.target),
    parsedStatus
  );
  const benchFingerprint = pairApi.fingerprintBenchStateKey(
    pairApi.benchStateKey({ artifacts, pair: context.pair, phase: context.target.phase, status: parsedStatus })
  );
  if (coveredByDriver(context, benchFingerprint)) return;
  const config = context.host.readConfig(context.watchdogScope.controlRoot).orchestrator;
  if (config === undefined || config.enabled === false) return;
  const initialDecision = pairApi.reduceDispatch({
    artifacts,
    implementationSynthGate: config.gates?.implementation_synth ?? 'operator',
    implementationRebuttalGate: configuredImplementationRebuttalGate(config),
    mergeGate: config.gates?.merge,
    phase: context.target.phase,
    rebuttalRounds: config.rebuttal_rounds ?? 1,
    status: parsedStatus
  });
  await executeRotation(context, opportunity, {
    config,
    expectedSuccessor: policy.expectedCheckpointSuccessor(context.target.phase, initialDecision, context.slot),
    fingerprint: opportunity.fingerprint,
    threshold: opportunity.kind === 'clear-pending' ? opportunity.threshold : config.checkpoint_context_threshold.claude
  });
}

async function processSlot(context: SlotContext): Promise<void> {
  const opportunity = checkpoint.evaluateCheckpointOpportunity({
    completedRecords: context.observedRecords,
    scope: context.scope,
    sessionId: context.pane.sessionId,
    state: context.state.checkpoint()
  });
  context.state.replace(opportunity.state);
  if (await handleImmediateOpportunity(context, opportunity)) return;
  if (opportunity.kind === 'replacement-session' || opportunity.kind === 'successor-pending') {
    await handleReplacementOpportunity(context, opportunity);
    return;
  }
  if (opportunity.kind === 'clear-pending' || opportunity.kind === 'newly-completed')
    await handleRotationOpportunity(context, opportunity);
}

async function processTarget(
  environment: ProcessingEnvironment,
  target: Target,
  pair: pairApi.DiscoveredPair
): Promise<void> {
  const targetRef = activePairTargetRef(target);
  const statusRead = environment.host.readTargetStatus(environment.watchdogScope.controlRoot, target);
  if (statusRead === null) return;
  for (const slot of ['a', 'b'] as const) {
    const pane = pair.slots[slot];
    if (pane.runtime !== 'claude') continue;
    if (pane.status !== 'idle' && pane.status !== 'done') continue;
    if (policy.checkpointDeliveryPending(environment.state.latest())) continue;
    const surface = runtime.classifyPaneSurface(
      environment.watchdogScope,
      environment.snapshot,
      pane.paneId,
      environment.dependencies
    );
    if (surface.kind !== 'empty-input') continue;
    const trackerKey = `${pairApi.targetKey(targetRef)}|${slot}`;
    await processSlot({
      ...environment,
      observedRecords: checkpoint.ownedCompletedWorkflowRecords(statusRead.status.records, slot),
      pair,
      pane,
      scope: runtime.checkpointScope(target, slot),
      slot,
      statusRead,
      target,
      targetRef,
      tracker: runtime.checkpointTrackerState(environment.state.latest()).trackers[trackerKey]
    });
  }
}

export async function processCheckpointCandidates(request: {
  scope: WatchdogScope;
  dependencies: TransportDependencies;
  fallbackState: LivenessState;
  host: CheckpointHostDependencies;
  updater: SerializedStateUpdater;
}): Promise<LivenessState> {
  const { scope, dependencies, fallbackState, host, updater } = request;
  const activeTargets = host.activeTargets(scope.controlRoot);
  if (activeTargets.length === 0) return fallbackState;
  const snapshot = pairApi.parseSnapshotEnvelope(
    runtime.retryHerdrCommand(dependencies, scope, ['api', 'snapshot']),
    'herdr api snapshot'
  );
  const operational = pairApi.createOperationalState();
  const latestState = await updater.readLatest();
  const activeScopes = checkpoint.sortCheckpointScopes(
    activeTargets.flatMap((target) => (['a', 'b'] as const).map((slot) => runtime.checkpointScope(target, slot)))
  );
  const state = createStateController(
    latestState,
    checkpoint.pruneCheckpointState(runtime.checkpointTrackerState(latestState), activeScopes),
    pruneSlotMonitorBindings(
      runtime.monitorEpochState(latestState),
      activeScopes.map((scope) => slotBindingKey(pairApi.targetKey(scope.target), scope.slot))
    ),
    updater
  );
  await state.commit();
  const environment: ProcessingEnvironment = {
    connector: pairApi.createHerdrConnector(
      scope.controlRoot,
      runtime.createConnectorEffects(scope, dependencies),
      operational,
      10_000
    ),
    dependencies,
    driver: fallbackState.driver,
    host,
    operational,
    snapshot,
    state,
    watchdogScope: scope
  };
  const pairs = pairMap(snapshot, scope.controlRoot, scope.workspaceId);
  for (const target of activeTargets) {
    const pair = pairs.get(pairApi.targetKey(activePairTargetRef(target)));
    if (pair !== undefined) await processTarget(environment, target, pair);
  }
  return state.latest();
}
