#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import { emitActionTelemetry } from './action-telemetry';
import { paneNarrationContext } from './connector-contract';
import {
  persistDiagnosticsRecord,
  type HerdrConnector,
  type HostEffects,
  type OperationalState,
  type PaneNarrationContext
} from './connector-contract';
import { inFlightEndpoint } from './delivery-context';
import { submitAndObserveDelivery, type DeliveryAttemptCoreResult } from './delivery-attempt-core';
import { BOOTSTRAP_ACTION_SPEC } from './diagnostics-boundaries';
import type { BenchCoverageDiagnosticsRecord } from './driver-model';
import { inFlightKey } from './iteration-context';
import type { PairIterationResult } from './iteration-context';
import { emitOperationalNarration } from './narration';
import type { DiscoveredPair } from './pair-discovery';
import { fingerprintBenchStateKey } from './postcondition-policy';
import { normalizedPromptHead, renderBootstrapPrompt } from './prompt-templates';
import { readControlHead, resolveBootstrapTarget } from './session-lock';

export interface ProvisionalPair {
  kind: 'provisional';
  pair: DiscoveredPair;
  seedPath: string;
}

interface BootstrapAttemptRuntime {
  attempt: 1 | 2;
  connector: HerdrConnector;
  effects: HostEffects;
  execRoot: string;
  narration: PaneNarrationContext;
  operational: OperationalState;
  prompt: string;
  provisional: ProvisionalPair;
}

function stamp(
  runtime: BootstrapAttemptRuntime,
  phase: 'submitting' | 'pending-start' | 'started' | 'settling',
  promptHead: string,
  submittedAt: string
): void {
  const pane = runtime.provisional.pair.slots.a;
  const key = inFlightKey(inFlightEndpoint('a', pane));
  runtime.operational.inFlight.set(key, {
    key,
    deliveryId: `${runtime.provisional.pair.label}|seed-import`,
    tabId: runtime.provisional.pair.tabId,
    label: runtime.provisional.pair.label,
    slot: 'a',
    paneId: pane.paneId,
    sessionId: pane.sessionId,
    actionId: BOOTSTRAP_ACTION_SPEC.id,
    promptHead,
    submittedAt,
    phase,
    attempt: runtime.attempt
  });
}

async function bootstrapCompleted(runtime: BootstrapAttemptRuntime): Promise<boolean> {
  const identity = await resolveBootstrapTarget(runtime.execRoot, runtime.provisional.pair.label, runtime.effects);
  return identity.kind === 'lifecycle';
}

async function runBootstrapAttempt(runtime: BootstrapAttemptRuntime): Promise<DeliveryAttemptCoreResult | 'blocked'> {
  const pane = runtime.provisional.pair.slots.a;
  const settled = await runtime.connector.waitForSettled(pane.paneId, undefined, runtime.narration);
  if (settled === 'blocked') return 'blocked';
  const submittedAt = runtime.effects.now();
  stamp(runtime, 'submitting', normalizedPromptHead(runtime.prompt), submittedAt);
  return submitAndObserveDelivery({
    connector: runtime.connector,
    narration: runtime.narration,
    onPhase: (phase, promptHead): void => stamp(runtime, phase, promptHead, submittedAt),
    pane,
    prompt: runtime.prompt
  });
}

async function recordBootstrapOutcome(runtime: BootstrapAttemptRuntime, success: boolean): Promise<void> {
  const pane = runtime.provisional.pair.slots.a;
  await emitActionTelemetry({
    execRoot: runtime.execRoot,
    targetKey: `seed:${runtime.provisional.pair.label}`,
    actionId: BOOTSTRAP_ACTION_SPEC.id,
    semanticKey: BOOTSTRAP_ACTION_SPEC.semanticKey,
    slot: 'a',
    runtime: pane.runtime,
    sessionId: pane.sessionId,
    promptHead: normalizedPromptHead(runtime.prompt),
    startedAt: runtime.effects.now(),
    completedAt: runtime.effects.now(),
    outcome: success ? 'success' : 'stop',
    outcomeReason: success ? 'bootstrap-identity-transitioned' : 'bootstrap-import-undelivered',
    retryCount: runtime.attempt - 1,
    clearCount: 0,
    diffFingerprint: '',
    readChildActivity: () => Promise.resolve(undefined),
    readTranscript: () => runtime.effects.findTranscript(pane.runtime, pane.sessionId),
    readUsage: () => Promise.resolve(undefined),
    effects: runtime.effects,
    narrate: (reason): void => runtime.effects.warn(reason)
  });
}

function bootstrapBenchKey(pair: DiscoveredPair): string {
  return `seed:${pair.label}|bootstrap-import-undelivered`;
}

async function emitBootstrapBenchCoverage(
  request: { effects: HostEffects; operational: OperationalState; pair: DiscoveredPair },
  kind: BenchCoverageDiagnosticsRecord['kind']
): Promise<void> {
  const key = bootstrapBenchKey(request.pair);
  await persistDiagnosticsRecord(request.operational, request.effects, {
    reference: 'pending',
    kind,
    timestamp: request.effects.now(),
    pair: request.pair.label,
    tabId: request.pair.tabId,
    target: `seed:${request.pair.label}`,
    benchStateKeyFingerprint: fingerprintBenchStateKey(key),
    resumePolicy: 'state-change-only'
  });
}

async function benchBootstrap(runtime: BootstrapAttemptRuntime): Promise<void> {
  const key = bootstrapBenchKey(runtime.provisional.pair);
  runtime.operational.benched.set(runtime.provisional.pair.tabId, {
    key,
    recordReason: 'seed-import did not create lifecycle state after two delivery attempts',
    resume: { kind: 'pair-context', value: runtime.provisional.seedPath },
    kind: 'bootstrap',
    headAtBench: (await readControlHead(runtime.execRoot, runtime.effects)).head,
    retryable: false,
    benchedAt: Date.parse(runtime.effects.now()),
    retries: 0
  });
  await emitBootstrapBenchCoverage({ ...runtime, pair: runtime.provisional.pair }, 'bench');
  emitOperationalNarration(runtime.operational, runtime.effects, runtime.provisional.pair.label, {
    channel: 'warn',
    kind: 'bench',
    target: `${runtime.provisional.pair.label}:a`,
    reason: 'seed-import did not create lifecycle state after two delivery attempts'
  });
  await runtime.connector.notify(
    `Pair stopped: ${runtime.provisional.pair.label}`,
    'seed-import did not create lifecycle state after two delivery attempts'
  );
}

export async function bootstrapBenchHolds(request: {
  provisional: ProvisionalPair;
  execRoot: string;
  effects: HostEffects;
  operational: OperationalState;
}): Promise<boolean> {
  const record = request.operational.benched.get(request.provisional.pair.tabId);
  if (record?.kind !== 'bootstrap') return false;
  if ((await readControlHead(request.execRoot, request.effects)).head === record.headAtBench) return true;
  request.operational.benched.delete(request.provisional.pair.tabId);
  await emitBootstrapBenchCoverage({ ...request, pair: request.provisional.pair }, 'resume');
  return false;
}

export async function releaseBootstrapBench(request: {
  pair: DiscoveredPair;
  effects: HostEffects;
  operational: OperationalState;
}): Promise<void> {
  if (request.operational.benched.get(request.pair.tabId)?.kind !== 'bootstrap') return;
  request.operational.benched.delete(request.pair.tabId);
  await emitBootstrapBenchCoverage(request, 'resume');
}

export async function runBootstrapDelivery(request: {
  provisional: ProvisionalPair;
  config: IssuesOrchestrator;
  execRoot: string;
  connector: HerdrConnector;
  effects: HostEffects;
  operational: OperationalState;
}): Promise<PairIterationResult> {
  const pane = request.provisional.pair.slots.a;
  const key = inFlightKey(inFlightEndpoint('a', pane));
  if (request.operational.inFlight.has(key)) return 'idle';
  const base = {
    connector: request.connector,
    effects: request.effects,
    execRoot: request.execRoot,
    narration: paneNarrationContext(request.provisional.pair.label, 'a', 'seed-import'),
    operational: request.operational,
    prompt: renderBootstrapPrompt(pane.runtime, request.config, request.provisional.seedPath),
    provisional: request.provisional
  };
  try {
    for (const attempt of [1, 2] as const) {
      const runtime = { ...base, attempt };
      const observation = await runBootstrapAttempt(runtime);
      if (observation === 'blocked') return 'idle';
      if (observation.kind === 'detached') return 'detached';
      if (await bootstrapCompleted(runtime)) {
        await recordBootstrapOutcome(runtime, true);
        return 'progress';
      }
      if (attempt === 1) {
        emitOperationalNarration(request.operational, request.effects, request.provisional.pair.label, {
          channel: 'warn',
          kind: 'retry',
          target: `${request.provisional.pair.label}:a`,
          reason: 'redelivering seed-import after one undelivered attempt'
        });
      }
    }
    const runtime = { ...base, attempt: 2 as const };
    await recordBootstrapOutcome(runtime, false);
    await benchBootstrap(runtime);
    return 'idle';
  } finally {
    request.operational.inFlight.delete(key);
  }
}
