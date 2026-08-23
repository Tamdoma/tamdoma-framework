#!/usr/bin/env bun

import type { EndObservation, StartObservation } from './adoption-lock-policy';
import type { HerdrConnector, PaneNarrationContext } from './connector-contract';
import type { PairPane } from './pair-discovery';

export type DeliveryAttemptCoreResult =
  | Extract<StartObservation, { kind: 'expired' | 'detached' }>
  | Extract<EndObservation, { kind: 'ended' | 'unobserved' | 'detached' }>;

export async function submitAndObserveDelivery(request: {
  connector: HerdrConnector;
  narration: PaneNarrationContext;
  onPhase: (phase: 'pending-start' | 'started' | 'settling', promptHead: string) => void;
  onStarted?: () => Promise<void>;
  pane: PairPane;
  prompt: string;
  signal?: AbortSignal;
}): Promise<DeliveryAttemptCoreResult> {
  const pending = await request.connector.submitPrompt(request.pane, request.prompt, {
    ...(request.signal === undefined ? {} : { signal: request.signal }),
    narration: request.narration
  });
  request.onPhase('pending-start', pending.submission.promptHead);
  const start = await request.connector.observeStart(pending, request.signal, request.narration);
  if (start.kind !== 'started') return start;
  request.onPhase('started', start.started.submission.promptHead);
  if (request.onStarted !== undefined) await request.onStarted();
  request.onPhase('settling', start.started.submission.promptHead);
  return request.connector.observeEnd(start.started, request.signal, request.narration);
}
