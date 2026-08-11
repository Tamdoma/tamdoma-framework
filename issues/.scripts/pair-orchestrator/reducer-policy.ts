#!/usr/bin/env bun

import { RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS as BLOCK_NOTIFICATION_MAX_CODEPOINTS } from '../lifecycle';
import { RECOVERY_TEMPLATE_PLACEHOLDERS, TEMPLATE_PLACEHOLDERS } from './command-boundaries';
import type { SemanticPromptKey } from './diagnostics-boundaries';
import { RECOVERY_ACTION_SPECS } from './diagnostics-boundaries';
import { truncateCodePoints } from './lifecycle-boundary-codec';
import type { BlockOpenedEvent, VersionedParsedRunStatus } from './lifecycle-boundary-model';
import type { DriveAction, ReducerDecision, ReducerInput } from './reducer-model';
import {
  ACTION_CLASSIFICATION,
  ACTION_SPECS,
  positionsComplete,
  recoveryActionSpec,
  standardAction
} from './reducer-model';
import { reduceDriveableStage, singleAction } from './reducer-stage-policy';

export {
  configuredRoundTwoRequired,
  joinRefusal,
  parallelActions,
  singleAction,
  statusNamedSlot
} from './reducer-stage-policy';

export function oldestUnresolvedBlock(status: VersionedParsedRunStatus): BlockOpenedEvent | null {
  return status.kind === 'versioned-v3' ? (status.blocked.unresolved[0] ?? null) : null;
}

export function recoveryActionForBlock(
  opened: BlockOpenedEvent
): DriveAction | Extract<ReducerDecision, { kind: 'operator-gate' }> {
  if (opened.route.kind === 'operator-decision') {
    return {
      kind: 'operator-gate',
      reason: truncateCodePoints(opened.route.necessity, BLOCK_NOTIFICATION_MAX_CODEPOINTS),
      blockId: opened.block_id
    };
  }
  const spec = recoveryActionSpec(opened.route);
  return {
    kind: 'recovery',
    id: spec.id,
    slot: opened.slot,
    semanticKey: spec.semanticKey,
    blockId: opened.block_id,
    phaseFolder: spec.phaseFolder,
    fingerprint: spec.fingerprint
  };
}

export function canAutoApproveImplementation(
  input: Pick<ReducerInput, 'status' | 'artifacts' | 'implementationSynthGate'>
): boolean {
  return (
    input.status.next_step === 'implementation.approve' &&
    input.implementationSynthGate === 'auto' &&
    input.artifacts.fidelity.verdict === 'faithful' &&
    input.artifacts.fidelity.fresh
  );
}

function reduceMergeStage(input: ReducerInput): ReducerDecision | undefined {
  const verdicts = input.status.merge_verdicts;
  if (input.phase === 'D-merge' && input.status.next_step === 'merge.shared-logic-hold') {
    return { kind: 'operator-gate', reason: 'shared-logic resolution is operator-owned' };
  }
  if (input.phase === 'D-merge' && verdicts?.a === 'merge-ready' && verdicts.b === 'merge-ready') {
    if (input.mergeGate === undefined) throw new Error('Expected merge gate for merge release decision');
    return { kind: 'merge-release', gate: input.mergeGate };
  }
  return input.phase === 'D-merge' && input.status.next_step === 'merge.execute'
    ? { kind: 'refusal', reason: 'stage-join', message: 'merge.execute requires both slot verdicts merge-ready' }
    : undefined;
}

function reduceJoinedUnifiedRebuttal(input: ReducerInput): ReducerDecision | undefined {
  const nextStep = input.status.next_step;
  if (
    (nextStep === 'unified.rebuttal.a' || nextStep === 'unified.rebuttal.b') &&
    positionsComplete(input.artifacts.unified.rebuttal)
  ) {
    return singleAction(
      standardAction('unified-escalation-classify', 'a', 'unified_escalation_classify'),
      input.artifacts.unified.escalationRecorded
    );
  }
  return undefined;
}

function reduceJoinedPlanningRoundOne(input: ReducerInput): ReducerDecision | undefined {
  const nextStep = input.status.next_step;
  if (
    (nextStep === 'planning.rebuttal.round1.a' || nextStep === 'planning.rebuttal.round1.b') &&
    positionsComplete(input.artifacts.planning.rebuttalRound1)
  ) {
    return singleAction(
      input.rebuttalRounds === 1
        ? standardAction('planning-synthesize', 'a', 'planning_synthesize')
        : standardAction('planning-rebuttal-round2-classify', 'a', 'planning_rebuttal_round2_classify'),
      input.rebuttalRounds === 1
        ? input.artifacts.planning.synthesized
        : input.artifacts.planning.classificationRecorded
    );
  }
  return undefined;
}

function reduceJoinedImplementationRoundOne(input: ReducerInput): ReducerDecision | undefined {
  const nextStep = input.status.next_step;
  if (
    (nextStep === 'implementation.rebuttal.round1.a' || nextStep === 'implementation.rebuttal.round1.b') &&
    positionsComplete(input.artifacts.implementation.rebuttalRound1)
  ) {
    return singleAction(
      input.rebuttalRounds === 1
        ? standardAction('implementation-synthesize', 'b', 'implementation_synthesize')
        : standardAction('implementation-rebuttal-round2-classify', 'b', 'implementation_rebuttal_round2_classify'),
      input.rebuttalRounds === 1
        ? input.artifacts.implementation.synthesized
        : input.artifacts.implementation.classificationRecorded
    );
  }
  return undefined;
}

function reduceClassifiedAction(input: ReducerInput): ReducerDecision {
  const classification = ACTION_CLASSIFICATION[input.status.next_step];
  if (input.status.next_step === 'implementation.approve' && canAutoApproveImplementation(input)) {
    return singleAction(standardAction('implementation-approve', 'b', 'implementation_approve'), false);
  }
  if (classification.kind === 'recovery') {
    const opened = oldestUnresolvedBlock(input.status);
    if (opened === null) {
      return {
        kind: 'refusal',
        reason: 'run-status-malformed',
        message: 'block.resolve requires an unresolved block event'
      };
    }
    const recovery = recoveryActionForBlock(opened);
    return recovery.kind === 'operator-gate' ? recovery : { kind: 'dispatch', actions: [recovery] };
  }
  if (classification.kind === 'operator-gate' || classification.kind === 'terminal') return classification;
  if (classification.kind === 'invalid-for-orchestrator') {
    return { kind: 'refusal', reason: 'stage-join', message: classification.reason };
  }
  return reduceDriveableStage(input, classification.semanticKey);
}

export function reduceDispatch(input: ReducerInput): ReducerDecision {
  return (
    reduceMergeStage(input) ??
    reduceJoinedUnifiedRebuttal(input) ??
    reduceJoinedPlanningRoundOne(input) ??
    reduceJoinedImplementationRoundOne(input) ??
    reduceClassifiedAction(input)
  );
}

export interface TemplateValidation {
  missingRequired: readonly SemanticPromptKey[];
}

export function requiredSemanticKeys(): readonly Exclude<SemanticPromptKey, 'implementation_approve'>[] {
  return (Object.keys(ACTION_SPECS) as SemanticPromptKey[]).filter(
    (key): key is Exclude<SemanticPromptKey, 'implementation_approve'> => key !== 'implementation_approve'
  );
}

export function templateTokens(template: string): readonly string[] {
  return [...template.matchAll(/\{([^{}]+)\}/g)].map((match) => match[1]);
}

export function configuredPromptPlaceholders(key: string): readonly string[] {
  if (key === 'merge.execute') return ['target'];
  if (key === 'merge.shared-logic-hold') return ['target', 'reason'];
  if (Object.values(RECOVERY_ACTION_SPECS).some((spec) => spec.semanticKey === key)) {
    return RECOVERY_TEMPLATE_PLACEHOLDERS;
  }
  return TEMPLATE_PLACEHOLDERS;
}
