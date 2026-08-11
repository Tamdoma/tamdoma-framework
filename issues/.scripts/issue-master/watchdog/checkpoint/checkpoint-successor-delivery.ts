#!/usr/bin/env bun

import * as checkpoint from '../../../checkpoint-context-rotation';
import { configuredImplementationRebuttalGate } from '../../../lifecycle';
import * as pairApi from '../../../pair-orchestrator';
import * as policy from '../checkpoint-policy';
import {
  parsedCheckpointStatus,
  recordFailure,
  recordNoSuccessor,
  type SlotContext,
  type SuccessorRequest,
  type SuccessorSubmission
} from './checkpoint-processing-state';

async function submitSuccessor(
  context: SlotContext,
  request: SuccessorRequest,
  action: pairApi.DriveAction
): Promise<SuccessorSubmission> {
  const prompt = pairApi.renderDispatchPrompt(
    action,
    request.activePair.slots[context.slot].runtime,
    request.config,
    context.target.pairRoot
  );
  try {
    const pending = await context.connector.submitPrompt(request.activePair.slots[context.slot], prompt);
    const started = await context.connector.observeStart(pending);
    return started.kind === 'started' ? { kind: 'started' } : { kind: 'failed', reason: started.kind };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : String(error),
      kind: 'failed',
      reason: 'successor-send'
    };
  }
}
async function deliverSuccessor(
  context: SlotContext,
  request: SuccessorRequest,
  qualified: Extract<ReturnType<typeof policy.qualifyCheckpointSuccessor>, { kind: 'deliver' }>
): Promise<void> {
  const action = qualified.action;
  const attempt: checkpoint.CheckpointSuccessorAttempt = { actionId: action.id, semanticKey: action.semanticKey };
  context.state.replace(
    checkpoint.recordSuccessorAttempt({
      attempt,
      expectedSuccessor: qualified.expected,
      fingerprint: request.fingerprint,
      observedRecords: context.observedRecords,
      replacementSessionId: request.replacementSessionId,
      scope: context.scope,
      state: context.state.checkpoint(),
      threshold: request.threshold,
      usedTokens: request.usedTokens
    })
  );
  await context.state.commit();
  const submission = await submitSuccessor(context, request, action);
  if (submission.kind === 'failed') {
    await recordFailure(context, {
      extras: { actionId: action.id, ...(submission.error === undefined ? {} : { error: submission.error }) },
      fingerprint: request.fingerprint,
      reason: submission.reason,
      sessionId: request.replacementSessionId
    });
    return;
  }
  context.state.replace(
    checkpoint.recordSuccessorDelivered({
      attempt,
      expectedSuccessor: qualified.expected,
      fingerprint: request.fingerprint,
      observedRecords: context.observedRecords,
      replacementSessionId: request.replacementSessionId,
      scope: context.scope,
      state: context.state.checkpoint(),
      threshold: request.threshold,
      usedTokens: request.usedTokens
    })
  );
  await context.state.commit();
}

export async function runSuccessor(context: SlotContext, request: SuccessorRequest): Promise<void> {
  const freshStatusRead = context.host.readTargetStatus(context.watchdogScope.controlRoot, context.target);
  if (freshStatusRead === null) {
    await recordNoSuccessor(context, request, 'status-absent');
    return;
  }
  const freshStatus = parsedCheckpointStatus(freshStatusRead);
  const freshArtifacts = pairApi.parseArtifactState(
    context.host.readArtifacts(context.watchdogScope.controlRoot, context.target),
    freshStatus
  );
  const decision = pairApi.reduceDispatch({
    artifacts: freshArtifacts,
    implementationSynthGate: request.config.gates?.implementation_synth ?? 'operator',
    implementationRebuttalGate: configuredImplementationRebuttalGate(request.config),
    mergeGate: request.config.gates?.merge,
    phase: freshStatusRead.phase,
    rebuttalRounds: request.config.rebuttal_rounds ?? 1,
    status: freshStatus
  });
  const qualified = policy.qualifyCheckpointSuccessor({
    decision,
    expected: request.expectedSuccessor,
    freshPhase: freshStatusRead.phase,
    slot: context.slot
  });
  if (qualified.kind === 'no-successor') {
    await recordNoSuccessor(context, request, qualified.reason);
    return;
  }
  await deliverSuccessor(context, request, qualified);
}
