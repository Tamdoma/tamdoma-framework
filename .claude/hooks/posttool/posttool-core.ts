import { emit } from '../infrastructure/hook-logger';
import {
  advancePhaseFromSnapshot,
  getCohortTracker,
  getParallelPhaseTracker,
  initCohortTracker,
  initParallelPhaseTracker,
  recordCohortPhaseCompletion,
  recordParallelWorkerCompletion,
  setCheckpointGate,
  shouldEmitNotice
} from '../infrastructure/hook-state';
import { emitGitCommitSignal, enqueueGitSignal, getGitState } from '../infrastructure/git-signals';
import { runDeliverableVerification } from '../infrastructure/deliverable-verification';
import {
  computePhaseSlots,
  formatInvalidSelection,
  getSlotForPhaseIndex,
  readEffectivePhases,
  resolvePhaseActor
} from '../infrastructure/phase-actor';
import type { EffectivePhasesResult, ParsedPhase } from '../infrastructure/phase-actor';
import type { WorkspaceStateSnapshot } from '../infrastructure/phase-actor';
import { promoteSharedDeliverableForHandoff } from '../infrastructure/shared-promotion';
import { getSkillByName } from '../infrastructure/skill-registry';
import type { ParsedHandoff } from '../types';

export type VerificationDisposition = 'skip' | 'blocked' | 'finalize-ready';

export interface VerificationEvalResult {
  disposition: VerificationDisposition;
  blueprintPhases?: ParsedPhase[];
  phaseResolution?: EffectivePhasesResult;
}

export interface ProgressionContext {
  skillName: string;
  logPath: string | null;
  mode: 'blueprint' | 'direct' | null;
  blueprintName?: string;
  phaseName?: string;
  scope?: string;
  phaseIndex?: number;
  blueprintPhases?: ParsedPhase[];
  phaseResolution?: EffectivePhasesResult;
  phaseSnapshot?: WorkspaceStateSnapshot;
  phaseStateContent?: string;
  expectedWorkerCount?: number;
  verificationDisposition: VerificationDisposition;
}

export interface VerificationEvalParams {
  skillName: string;
  logPath: string | null;
  handoff: ParsedHandoff | null;
  handoffPath: string | null;
  blueprintPhases?: ParsedPhase[];
  phaseResolution?: EffectivePhasesResult;
}

export interface ToolOutputAnalysis {
  halt: {
    skill: string;
    missingInputs: string[];
    reason: 'missing_input';
  } | null;
}

export function loadBlueprintPhases(
  blueprintName: string | undefined,
  existingPhases?: ParsedPhase[]
): EffectivePhasesResult {
  if (existingPhases && existingPhases.length > 0) {
    return {
      status: 'resolved',
      blueprint: blueprintName || '',
      phases: existingPhases,
      selectionFingerprint: 'provided'
    };
  }
  if (!blueprintName) {
    return { status: 'unavailable', reason: 'non-blueprint-mode' };
  }
  return readEffectivePhases();
}

function getMatchedBlueprintPhase(
  phases: ParsedPhase[] | null,
  phaseName: string | undefined
): ParsedPhase | undefined {
  if (!phases || !phaseName) {
    return undefined;
  }
  return phases.find((phase) => phase.name === phaseName);
}

function getBlueprintQaDisposition(
  params: VerificationEvalParams
): { phaseResolution: EffectivePhasesResult; blueprintPhases?: ParsedPhase[]; matchedPhase?: ParsedPhase } {
  const blueprintName = typeof params.handoff?.blueprint === 'string' ? params.handoff.blueprint : undefined;
  const phaseName = typeof params.handoff?.phase === 'string' ? params.handoff.phase : undefined;
  const phaseResolution = params.phaseResolution ?? loadBlueprintPhases(blueprintName, params.blueprintPhases);
  const blueprintPhases = phaseResolution.status === 'resolved' ? phaseResolution.phases : undefined;
  const matchedPhase = getMatchedBlueprintPhase(blueprintPhases ?? null, phaseName);

  return { phaseResolution, blueprintPhases, matchedPhase };
}

interface BlueprintGitSignalParams {
  blueprintName: string;
  matchedPhase: ParsedPhase;
  matchedIdx: number;
  totalPhases: number;
  skillName: string;
  logPath: string | null;
}

function emitBlueprintGitSignals(params: BlueprintGitSignalParams): void {
  const { blueprintName, matchedPhase, matchedIdx, totalPhases, skillName, logPath } = params;
  try {
    const gitState = getGitState();
    if (!gitState || !gitState.active_branch) {
      enqueueGitSignal({ action: 'branch', skill: skillName, blueprint: blueprintName });
    }
    emitGitCommitSignal({
      phase: matchedPhase.name,
      skill: skillName,
      blueprint: blueprintName,
      logPath: logPath || undefined
    });
    if (matchedIdx + 1 >= totalPhases) {
      enqueueGitSignal({ action: 'merge', blueprint: blueprintName });
    }
  } catch (gitError) {
    console.log(`[posttool-core] Git signal warning: ${(gitError as Error).message}`);
  }
}

function emitDirectGitSignals(skillName: string, logPath: string | null): void {
  try {
    const gitState = getGitState();
    if (!gitState || !gitState.active_branch) {
      enqueueGitSignal({ action: 'branch', skill: skillName });
    }
    emitGitCommitSignal({ skill: skillName, logPath: logPath || undefined });
    enqueueGitSignal({ action: 'merge', skill: skillName });
  } catch (gitError) {
    console.log(`[posttool-core] Git signal warning: ${(gitError as Error).message}`);
  }
}

function getMatchedPhaseIndex(ctx: ProgressionContext, phases: ParsedPhase[]): number {
  if (
    typeof ctx.phaseIndex === 'number' &&
    ctx.phaseIndex >= 0 &&
    ctx.phaseIndex < phases.length &&
    phases[ctx.phaseIndex].skill === ctx.skillName
  ) {
    return ctx.phaseIndex;
  }

  if (ctx.phaseName) {
    return phases.findIndex((phase) => phase.name === ctx.phaseName && phase.skill === ctx.skillName);
  }

  return -1;
}

function getExpectedWorkerCount(ctx: ProgressionContext, phase: ParsedPhase): number {
  if (typeof ctx.expectedWorkerCount === 'number' && ctx.expectedWorkerCount > 0) {
    return ctx.expectedWorkerCount;
  }

  return getSkillByName(phase.skill)?.parallel_max || 2;
}

function blueprintMismatch(
  declaredBlueprint: string | undefined,
  resolution: EffectivePhasesResult
): string | null {
  return declaredBlueprint && resolution.status === 'resolved' && declaredBlueprint !== resolution.blueprint
    ? `Handoff blueprint mismatch: handoff declares "${declaredBlueprint}" but active workspace resolves "${resolution.blueprint}"`
    : null;
}

type VerificationPhaseContext =
  | { status: 'blocked'; result: VerificationEvalResult }
  | {
      status: 'ready';
      phaseResolution: EffectivePhasesResult;
      blueprintPhases?: ParsedPhase[];
      matchedPhase?: ParsedPhase;
    };

function resolveVerificationPhaseContext(params: VerificationEvalParams): VerificationPhaseContext {
  const { phaseResolution, blueprintPhases, matchedPhase } = getBlueprintQaDisposition(params);
  const declaredBlueprint = typeof params.handoff?.blueprint === 'string' ? params.handoff.blueprint : undefined;
  const mismatch = blueprintMismatch(declaredBlueprint, phaseResolution);
  if (mismatch) {
    emit('BLOCK', 'handoff-blueprint-mismatch', mismatch, {
      declaredBlueprint,
      resolvedBlueprint: phaseResolution.status === 'resolved' ? phaseResolution.blueprint : null
    });
    return { status: 'blocked', result: { disposition: 'blocked', phaseResolution } };
  }
  if (phaseResolution.status === 'invalid-selection') {
    emit('BLOCK', 'extension-selection-invalid', formatInvalidSelection(phaseResolution), {
      blueprint: phaseResolution.blueprint,
      failures: phaseResolution.failures
    });
    return { status: 'blocked', result: { disposition: 'blocked', phaseResolution } };
  }
  return { status: 'ready', phaseResolution, blueprintPhases, matchedPhase };
}

function skipsDeliverableVerification(skillName: string, matchedPhase: ParsedPhase | undefined): boolean {
  if (skillName === 'manual' || skillName === 'internal') {
    return true;
  }
  if (!matchedPhase) {
    return false;
  }
  const actor = resolvePhaseActor(matchedPhase);
  return actor === 'user' || actor === 'system';
}

export function evaluateVerificationDisposition(params: VerificationEvalParams): VerificationEvalResult {
  const skillName = params.skillName.toLowerCase();
  const phaseContext = resolveVerificationPhaseContext(params);
  if (phaseContext.status === 'blocked') {
    return phaseContext.result;
  }
  const { phaseResolution, blueprintPhases, matchedPhase } = phaseContext;

  if (skipsDeliverableVerification(skillName, matchedPhase)) {
    return { disposition: 'skip', blueprintPhases, phaseResolution };
  }

  if (!params.logPath) {
    return { disposition: 'skip', blueprintPhases, phaseResolution };
  }

  const verificationResult = runDeliverableVerification(params.logPath, params.handoff);
  if (!verificationResult.passed) {
    return { disposition: 'blocked', blueprintPhases, phaseResolution };
  }

  const isSharedOutput = params.handoff?.outputs?.ownership === 'shared';
  if (isSharedOutput) {
    if (!params.handoffPath) {
      emit('WARN', 'shared-promotion-missing-handoff', 'Shared output promotion requires a handoff path', {
        skill: skillName,
        logPath: params.logPath
      });
      return { disposition: 'blocked', blueprintPhases, phaseResolution };
    }

    const promotionResult = promoteSharedDeliverableForHandoff(params.handoffPath);
    if (!promotionResult.promoted && !promotionResult.alreadyPromoted) {
      emit('WARN', 'shared-promotion-failed', promotionResult.error || 'Shared promotion failed', {
        skill: skillName,
        logPath: params.logPath
      });
      return { disposition: 'blocked', blueprintPhases, phaseResolution };
    }

    return { disposition: 'finalize-ready', blueprintPhases, phaseResolution };
  }

  return { disposition: 'skip', blueprintPhases, phaseResolution };
}

const HALT_MISSING_INPUT_PATTERN = /HALT:\s*MISSING_INPUT:\s*\[([^\]]+)\]/i;
const INVENTED_DATA_PATTERN = /\b(invented|assumed|placeholder|made up|default(?:ed)?|inferred from context)\b/i;
const MISSING_DATA_PATTERN = /\b(missing|not found|not provided|unavailable|unknown)\b/i;

export function analyzeToolOutput(output: string, skillName: string): ToolOutputAnalysis {
  const normalizedSkill = skillName || 'unknown';
  const haltMatch = output.match(HALT_MISSING_INPUT_PATTERN);
  const halt = haltMatch
    ? {
        skill: normalizedSkill,
        missingInputs: haltMatch[1].split(',').map((value: string) => value.trim()),
        reason: 'missing_input' as const
      }
    : null;

  if (halt) {
    emit('INFO', 'halt-detected', 'Skill returned HALT signal', {
      skill: halt.skill,
      missing: halt.missingInputs
    });
  }

  if (INVENTED_DATA_PATTERN.test(output) && MISSING_DATA_PATTERN.test(output) && shouldEmitNotice('missing-halt', 60000)) {
    emit('WARN', 'missing-halt', 'Skill may have used invented data instead of HALTing', {
      suggestion: 'Skills should HALT: MISSING_INPUT when required inputs are missing'
    });
  }

  return { halt };
}

interface ResolvedBlueprintProgression {
  blueprintName: string;
  phases: ParsedPhase[];
  matchedIdx: number;
  matchedPhase: ParsedPhase;
}

function resolveBlueprintProgression(ctx: ProgressionContext): ResolvedBlueprintProgression | null {
  const resolution = ctx.phaseResolution ?? loadBlueprintPhases(ctx.blueprintName, ctx.blueprintPhases);
  if (resolution.status === 'invalid-selection') {
    emit('BLOCK', 'extension-selection-invalid', formatInvalidSelection(resolution), {
      blueprint: resolution.blueprint,
      failures: resolution.failures
    });
    return null;
  }
  if (resolution.status === 'unavailable') {
    return null;
  }
  const mismatch = blueprintMismatch(ctx.blueprintName, resolution);
  const snapshotMismatch = ctx.phaseSnapshot?.blueprint && ctx.phaseSnapshot.blueprint !== resolution.blueprint;
  if (mismatch || snapshotMismatch) {
    emit('BLOCK', 'handoff-blueprint-mismatch', mismatch || 'Workspace snapshot blueprint does not match the effective phase resolution', {
      declaredBlueprint: ctx.blueprintName,
      snapshotBlueprint: ctx.phaseSnapshot?.blueprint,
      resolvedBlueprint: resolution.blueprint
    });
    return null;
  }
  const matchedIdx = getMatchedPhaseIndex(ctx, resolution.phases);
  return matchedIdx < 0
    ? null
    : {
        blueprintName: resolution.blueprint,
        phases: resolution.phases,
        matchedIdx,
        matchedPhase: resolution.phases[matchedIdx]
      };
}

function setProgressionCheckpoint(ctx: ProgressionContext, progression: ResolvedBlueprintProgression): boolean {
  if (!progression.matchedPhase.checkpoint) {
    return false;
  }
  setCheckpointGate({
    blueprint: progression.blueprintName,
    phase: progression.matchedPhase.name,
    phaseIndex: progression.matchedIdx,
    skill: ctx.skillName,
    scope: ctx.scope ?? progression.matchedPhase.scope ?? undefined
  });
  emit('INFO', 'checkpoint-gate-set', 'Checkpoint gate activated', {
    phase: progression.matchedPhase.name,
    skill: ctx.skillName,
    phaseIndex: progression.matchedIdx,
    scope: ctx.scope ?? progression.matchedPhase.scope ?? null
  });
  return true;
}

function waitForCohort(ctx: ProgressionContext, progression: ResolvedBlueprintProgression): boolean {
  const slot = getSlotForPhaseIndex(computePhaseSlots(progression.phases), progression.matchedIdx);
  if (!slot || slot.phases.length === 1) {
    return false;
  }
  const tracker = getCohortTracker();
  if (!tracker || tracker.slotIndex !== slot.index) {
    initCohortTracker(slot.index, slot.phases.map((phase) => phase.name), progression.blueprintName);
  }
  const allDone = recordCohortPhaseCompletion(progression.matchedPhase.name);
  if (!allDone) {
    emit('INFO', 'cohort-member-done', `Cohort member "${progression.matchedPhase.name}" completed, waiting for remaining members`);
  }
  return !allDone;
}

function waitForParallelWorkers(ctx: ProgressionContext, phase: ParsedPhase): boolean {
  if (!phase.parallelizable) {
    return false;
  }
  const tracker = getParallelPhaseTracker();
  if (!tracker || tracker.phase !== phase.name) {
    const expectedWorkers = getExpectedWorkerCount(ctx, phase);
    initParallelPhaseTracker(phase.name, expectedWorkers);
    emit('INFO', 'parallel-tracker-init', `Auto-initialized parallel tracker for phase "${phase.name}" with ${expectedWorkers} expected workers`);
  }
  const canAdvance = recordParallelWorkerCompletion(phase.name);
  if (!canAdvance) {
    emit('INFO', 'parallel-worker-done', `Parallel worker completed for phase ${phase.name}, waiting for remaining workers`);
  }
  return !canAdvance;
}

function finalizeBlueprintProgression(ctx: ProgressionContext, progression: ResolvedBlueprintProgression): void {
  if (!ctx.phaseSnapshot || ctx.phaseStateContent === undefined) {
    emit('BLOCK', 'phase-snapshot-missing', 'Blueprint progression requires the resolved workspace-state snapshot');
    return;
  }
  emitBlueprintGitSignals({
    blueprintName: progression.blueprintName,
    matchedPhase: progression.matchedPhase,
    matchedIdx: progression.matchedIdx,
    totalPhases: progression.phases.length,
    skillName: ctx.skillName,
    logPath: ctx.logPath
  });
  const result = advancePhaseFromSnapshot(ctx.phaseSnapshot, progression.phases, ctx.phaseStateContent);
  if (result.status === 'advanced') {
    emit('INFO', 'phase-auto-advanced', `Phase ${result.from} completed, advanced to ${result.to}`);
  }
}

function processBlueprintProgression(ctx: ProgressionContext): void {
  const progression = resolveBlueprintProgression(ctx);
  if (!progression ||
      setProgressionCheckpoint(ctx, progression) ||
      waitForCohort(ctx, progression) ||
      waitForParallelWorkers(ctx, progression.matchedPhase)) {
    return;
  }
  finalizeBlueprintProgression(ctx, progression);
}

export function processProgression(ctx: ProgressionContext): void {
  if (ctx.verificationDisposition === 'blocked') {
    return;
  }
  if (ctx.mode === 'blueprint') {
    processBlueprintProgression(ctx);
    return;
  }
  emitDirectGitSignals(ctx.skillName, ctx.logPath);
}
