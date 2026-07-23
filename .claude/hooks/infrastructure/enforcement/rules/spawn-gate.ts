import { makeRuleResult, pushBlock, pushNotice } from '../../hook-logger';
import { isTamdomaSkill } from '../normalize';
import type { NormalizedInvocation, EnforcementContext, ParsedHandoff, RuleResult } from '../../../types';
import {
  clearSpawnOverride,
  consumeIntentGateAndAuthorize,
  consumeSpawnOverrideAndAuthorize,
  getAuthorizedHandoff,
  getAuthorizedHandoffCount,
  getPendingIntentGate,
  getProvisionalSpawnAdmission,
  getSpawnGrantForSession,
  getSpawnOverride,
  issueIntentGate,
  rearmPendingSpawnGate,
  reclaimProvisionalSpawnAdmission,
  recordProvisionalSpawnAdmission,
  type SpawnAdmissionResult
} from '../../hook-state';
import {
  resolveCanonicalPhaseTargetContext,
  type CanonicalPhaseTargetResolution
} from '../../../validation/validate-phase-sequence';

export type SpawnAuthorizationTier =
  | 'hard-gate'
  | 'blueprint-continuation'
  | 'authorized-delta'
  | 'session-grant'
  | 'utility-allowlist'
  | 'active-blueprint-context'
  | 'provisional-reclaim';

export type SpawnAuthorizationResult =
  | { tier: 'hard-gate'; reason: 'checkpoint' | 'phase-unresolved' | 'duplicate-handoff-id' | 'default' }
  | { tier: 'provisional-reclaim'; reason: 'stranded-admission' }
  | { tier: Exclude<SpawnAuthorizationTier, 'hard-gate' | 'provisional-reclaim'>; reason: string };

export interface SpawnAuthorizationInput {
  phaseTarget: CanonicalPhaseTargetResolution;
  currentHandoffAdmission: 'none' | 'provisional' | 'finalized';
  deltaParentId: string | null;
  deltaParentAuthorized: boolean;
  sessionGrantMatches: boolean;
  utilityAllowlisted: boolean;
  blueprintExecutionActive: boolean;
}

export const SPAWN_UTILITY_ALLOWLIST: ReadonlySet<string> = new Set([
  'admin-create-resume-state',
  'admin-project-status'
]);

function classifyExistingAdmission(
  admission: SpawnAuthorizationInput['currentHandoffAdmission']
): SpawnAuthorizationResult | null {
  if (admission === 'finalized') {
    return { tier: 'hard-gate', reason: 'duplicate-handoff-id' };
  }
  return admission === 'provisional'
    ? { tier: 'provisional-reclaim', reason: 'stranded-admission' }
    : null;
}

function classifyPhaseAuthorization(input: SpawnAuthorizationInput): SpawnAuthorizationResult | null {
  if (input.phaseTarget.kind === 'resolved' && input.phaseTarget.phase.checkpoint) {
    return { tier: 'hard-gate', reason: 'checkpoint' };
  }
  if (input.phaseTarget.kind === 'resolved') {
    return { tier: 'blueprint-continuation', reason: 'checkpoint-free-phase' };
  }
  if (input.phaseTarget.kind === 'unresolved') {
    return { tier: 'hard-gate', reason: 'phase-unresolved' };
  }
  return null;
}

function classifyStandingAuthorization(input: SpawnAuthorizationInput): SpawnAuthorizationResult | null {
  if (input.deltaParentId && input.deltaParentAuthorized) {
    return { tier: 'authorized-delta', reason: 'authorized-immediate-parent' };
  }
  if (input.sessionGrantMatches) {
    return { tier: 'session-grant', reason: 'matching-session-grant' };
  }
  if (input.utilityAllowlisted) {
    return { tier: 'utility-allowlist', reason: 'fixed-utility' };
  }
  if (input.phaseTarget.kind === 'outside-blueprint' && input.blueprintExecutionActive) {
    return { tier: 'active-blueprint-context', reason: 'live-blueprint-execution' };
  }
  return null;
}

export function classifySpawnAuthorization(input: SpawnAuthorizationInput): SpawnAuthorizationResult {
  return classifyExistingAdmission(input.currentHandoffAdmission)
    ?? classifyPhaseAuthorization(input)
    ?? classifyStandingAuthorization(input)
    ?? { tier: 'hard-gate', reason: 'default' };
}

const ACTIVE_BLUEPRINT_WORKFLOW_STATES: ReadonlySet<string> = new Set([
  'ready',
  'phase_active',
  'phase_review',
  'blocked'
]);

function batchId(handoff: ParsedHandoff): string | null {
  const work = handoff.work as { batchId?: string } | undefined;
  return work?.batchId || (typeof handoff.batchId === 'string' ? handoff.batchId : null);
}

function batchSize(handoff: ParsedHandoff): number {
  const work = handoff.work as { items?: unknown[] } | undefined;
  return Array.isArray(work?.items) ? work.items.length : 1;
}

interface RuntimeAuthorization {
  authorization: SpawnAuthorizationResult;
  phaseTarget: CanonicalPhaseTargetResolution;
  deltaParentId: string | null;
  sessionId: string | null;
  currentHandoffAdmission: SpawnAuthorizationInput['currentHandoffAdmission'];
}

interface SpawnExecution {
  result: RuleResult;
  skill: string;
  handoff: ParsedHandoff;
  runtime: RuntimeAuthorization;
}

interface AdmissionNotice {
  code: string;
  message: string;
  meta: Record<string, unknown>;
}

function resolveRuntimeAuthorization(
  skill: string,
  handoff: ParsedHandoff,
  ctx: EnforcementContext
): RuntimeAuthorization {
  const phaseContext = resolveCanonicalPhaseTargetContext({
    skillName: skill,
    blueprintName: handoff.blueprint || null,
    phaseName: handoff.phase || null,
    scope: handoff.scope || null
  });
  const phaseTarget = phaseContext.target;
  const deltaParentId = handoff.delta?.enabled === true ? handoff.delta.base_handoff_id : null;
  const sessionId = ctx.sessionId || null;
  const currentHandoffAdmission = getAuthorizedHandoff(handoff.id)
    ? 'finalized'
    : getProvisionalSpawnAdmission(handoff.id)
      ? 'provisional'
      : 'none';
  return {
    phaseTarget,
    deltaParentId,
    sessionId,
    currentHandoffAdmission,
    authorization: classifySpawnAuthorization({
      phaseTarget,
      currentHandoffAdmission,
      deltaParentId,
      deltaParentAuthorized: Boolean(deltaParentId && getAuthorizedHandoff(deltaParentId)),
      sessionGrantMatches: Boolean(getSpawnGrantForSession(sessionId)),
      utilityAllowlisted: SPAWN_UTILITY_ALLOWLIST.has(skill),
      blueprintExecutionActive: phaseContext.workflowState !== null
        && ACTIVE_BLUEPRINT_WORKFLOW_STATES.has(phaseContext.workflowState)
    })
  };
}

function blockDuplicateHandoff(result: RuleResult, handoffId: string, skill: string): void {
  pushBlock(result, 'spawn-duplicate-handoff', 'Spawn blocked: handoff ID was already admitted.', {
    handoffId,
    skill
  });
}

function handleAdmissionResult(
  execution: SpawnExecution,
  admission: SpawnAdmissionResult,
  notice: AdmissionNotice
): void {
  const { result, skill, handoff } = execution;
  if (admission.outcome === 'duplicate') {
    blockDuplicateHandoff(result, handoff.id, skill);
    return;
  }
  if (admission.outcome === 'reclaimed') {
    pushNotice(result, 'spawn-reclaimed', 'Spawn reclaimed its existing provisional admission', {
      handoffId: handoff.id,
      source: admission.record.source,
      admittedAt: admission.record.admittedAt
    });
    return;
  }
  pushNotice(result, notice.code, notice.message, notice.meta);
}

function admitContinuation(execution: SpawnExecution): boolean {
  const { result, skill, handoff, runtime } = execution;
  if (runtime.authorization.tier === 'hard-gate' || runtime.authorization.tier === 'provisional-reclaim') {
    return false;
  }
  const admission = recordProvisionalSpawnAdmission({
    handoffId: handoff.id,
    source: runtime.authorization.tier,
    ...(runtime.authorization.tier === 'authorized-delta' && runtime.deltaParentId
      ? { parentHandoffId: runtime.deltaParentId }
      : {}),
    ...(runtime.authorization.tier === 'session-grant' && runtime.sessionId
      ? { sessionId: runtime.sessionId }
      : {}),
    intentScope: { skill, batchId: batchId(handoff) }
  });
  handleAdmissionResult(execution, admission, {
    code: 'spawn-authorized',
    message: 'Spawn admitted by hook-owned authorization',
    meta: {
      tier: runtime.authorization.tier,
      handoffId: handoff.id,
      parentHandoffId: runtime.deltaParentId || undefined,
      canonicalPhase: runtime.phaseTarget.kind === 'resolved' ? runtime.phaseTarget.phase.name : undefined,
      authorizedHandoffCount: getAuthorizedHandoffCount()
    }
  });
  return true;
}

function admitSpawnOverride(execution: SpawnExecution): boolean {
  const { result, handoff, runtime } = execution;
  if (runtime.authorization.tier !== 'hard-gate' || runtime.authorization.reason !== 'default') {
    return false;
  }
  const overrideResult = consumeSpawnOverrideAndAuthorize(handoff.id);
  if (!overrideResult.ok) {
    return false;
  }
  handleAdmissionResult(execution, overrideResult.admission, {
    code: 'spawn-authorized',
    message: 'Spawn admitted by hook-owned authorization',
    meta: {
      tier: 'spawn-override',
      handoffId: handoff.id,
      skill: handoff.skill
    }
  });
  return true;
}

function admitConfirmedGate(execution: SpawnExecution): boolean {
  const { result, skill, handoff, runtime } = execution;
  const consumeResult = consumeIntentGateAndAuthorize({
    skill,
    batchId: batchId(handoff),
    handoffId: handoff.id
  });
  if (!consumeResult.ok) {
    return false;
  }
  handleAdmissionResult(execution, consumeResult.admission, {
    code: 'spawn-confirmed',
    message: 'Spawn admitted by confirmed intent gate',
    meta: {
      tier: 'confirmed-gate',
      handoffId: handoff.id,
      gateId: consumeResult.gate?.id,
      canonicalPhase: runtime.phaseTarget.kind === 'resolved' ? runtime.phaseTarget.phase.name : undefined
    }
  });
  return true;
}

function blockPendingGate(
  execution: SpawnExecution,
  pendingGate: NonNullable<ReturnType<typeof getPendingIntentGate>>
): void {
  const { result, skill, handoff, runtime } = execution;
  if (!pendingGate.alias) {
    rearmPendingSpawnGate(pendingGate.id);
  }
  const instruction = pendingGate.alias
    ? `Type PROCEED ${pendingGate.alias} to continue`
    : 'Type PROCEED to continue';
  pushBlock(result, 'spawn-confirmation-required', `Spawn blocked: ${instruction} before spawning ${skill}.`, {
    skill,
    handoffId: handoff.id,
    gateId: pendingGate.id,
    alias: pendingGate.alias || undefined,
    reason: runtime.authorization.reason
  });
}

function issueConfirmationGate(execution: SpawnExecution): void {
  const { result, skill, handoff, runtime } = execution;
  const currentBatchId = batchId(handoff);
  const size = batchSize(handoff);
  const newGate = issueIntentGate({
    kind: 'spawn',
    scope: { skill, batchId: currentBatchId, handoffId: handoff.id },
    consumeLimit: currentBatchId ? size : 1
  });
  const instruction = newGate.alias
    ? `Type PROCEED ${newGate.alias} to spawn all ${size} items`
    : 'Type PROCEED to continue';
  const resolutionContext = runtime.authorization.reason === 'phase-unresolved' && runtime.phaseTarget.kind === 'unresolved'
    ? ` Phase target unresolved: ${runtime.phaseTarget.message}.`
    : '';
  pushBlock(
    result,
    'spawn-confirmation-required',
    `Spawn blocked: present the input checklist, then wait for explicit user authority.${resolutionContext} ${instruction}.`,
    {
      skill,
      handoffId: handoff.id,
      gateId: newGate.id,
      alias: newGate.alias || undefined,
      reason: runtime.authorization.reason
    }
  );
}

function handleMissingHandoff(result: RuleResult): RuleResult {
  if (getSpawnOverride()) {
    clearSpawnOverride();
    pushNotice(result, 'spawn-override', 'Spawn override active (set by user) - bypassing confirmation');
  }
  return result;
}

function handleExistingAdmission(execution: SpawnExecution): boolean {
  const { result, skill, handoff, runtime } = execution;
  if (runtime.currentHandoffAdmission === 'finalized') {
    blockDuplicateHandoff(result, handoff.id, skill);
    return true;
  }
  if (runtime.authorization.tier !== 'provisional-reclaim') {
    return false;
  }
  const admission = reclaimProvisionalSpawnAdmission(handoff.id);
  if (!admission) {
    blockDuplicateHandoff(result, handoff.id, skill);
    return true;
  }
  pushNotice(result, 'spawn-reclaimed', 'Spawn reclaimed its existing provisional admission', {
    handoffId: handoff.id,
    source: admission.source,
    admittedAt: admission.admittedAt
  });
  return true;
}

const rule = {
  id: 'spawn-gate',
  appliesTo: {
    tools: ['Agent'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();
    if (invocation.tool !== 'Agent' || !isTamdomaSkill(invocation)) {
      return result;
    }
    const skill = invocation.skillName!;
    const handoff = invocation.handoff;
    if (!handoff) {
      return handleMissingHandoff(result);
    }
    const runtime = resolveRuntimeAuthorization(skill, handoff, ctx);
    const execution: SpawnExecution = { result, skill, handoff, runtime };
    if (handleExistingAdmission(execution)) {
      return result;
    }
    if (admitContinuation(execution)) {
      return result;
    }
    if (admitSpawnOverride(execution)) {
      return result;
    }
    if (admitConfirmedGate(execution)) {
      return result;
    }
    const pendingGate = getPendingIntentGate({
      skill,
      batchId: batchId(handoff),
      handoffId: handoff.id
    });
    if (pendingGate) {
      blockPendingGate(execution, pendingGate);
      return result;
    }
    issueConfirmationGate(execution);
    return result;
  }
};

export default rule;
