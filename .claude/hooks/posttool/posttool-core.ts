import { emit } from '../infrastructure/hook-logger';
import {
  advancePhase,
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
  getSlotForPhaseIndex,
  parseBlueprintPhases,
  resolvePhaseActor
} from '../infrastructure/phase-actor';
import type { ParsedPhase } from '../infrastructure/phase-actor';
import { promoteSharedDeliverableForHandoff } from '../infrastructure/shared-promotion';
import { getSkillByName } from '../infrastructure/skill-registry';
import type { ParsedHandoff } from '../types';

export type VerificationDisposition = 'skip' | 'blocked' | 'finalize-ready';

export interface VerificationEvalResult {
  disposition: VerificationDisposition;
  blueprintPhases?: ParsedPhase[];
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
  expectedWorkerCount?: number;
  verificationDisposition: VerificationDisposition;
}

export interface VerificationEvalParams {
  skillName: string;
  logPath: string | null;
  handoff: ParsedHandoff | null;
  handoffPath: string | null;
  blueprintPhases?: ParsedPhase[];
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
): ParsedPhase[] | null {
  if (existingPhases && existingPhases.length > 0) {
    return existingPhases;
  }
  if (!blueprintName) {
    return null;
  }
  return parseBlueprintPhases(blueprintName);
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
): { blueprintPhases?: ParsedPhase[]; matchedPhase?: ParsedPhase } {
  const blueprintName = typeof params.handoff?.blueprint === 'string' ? params.handoff.blueprint : undefined;
  const phaseName = typeof params.handoff?.phase === 'string' ? params.handoff.phase : undefined;
  const blueprintPhases = loadBlueprintPhases(blueprintName, params.blueprintPhases) ?? undefined;
  const matchedPhase = getMatchedBlueprintPhase(blueprintPhases ?? null, phaseName);

  return { blueprintPhases, matchedPhase };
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

export function evaluateVerificationDisposition(params: VerificationEvalParams): VerificationEvalResult {
  const skillName = params.skillName.toLowerCase();
  const { blueprintPhases, matchedPhase } = getBlueprintQaDisposition(params);

  if (skillName === 'manual' || skillName === 'internal') {
    return { disposition: 'skip', blueprintPhases };
  }

  if (matchedPhase) {
    const actor = resolvePhaseActor(matchedPhase);
    if (actor === 'user' || actor === 'system') {
      return { disposition: 'skip', blueprintPhases };
    }
  }

  if (!params.logPath) {
    return { disposition: 'skip', blueprintPhases };
  }

  const verificationResult = runDeliverableVerification(params.logPath, params.handoff);
  if (!verificationResult.passed) {
    return { disposition: 'blocked', blueprintPhases };
  }

  const isSharedOutput = params.handoff?.outputs?.ownership === 'shared';
  if (isSharedOutput) {
    if (!params.handoffPath) {
      emit('WARN', 'shared-promotion-missing-handoff', 'Shared output promotion requires a handoff path', {
        skill: skillName,
        logPath: params.logPath
      });
      return { disposition: 'blocked', blueprintPhases };
    }

    const promotionResult = promoteSharedDeliverableForHandoff(params.handoffPath);
    if (!promotionResult.promoted && !promotionResult.alreadyPromoted) {
      emit('WARN', 'shared-promotion-failed', promotionResult.error || 'Shared promotion failed', {
        skill: skillName,
        logPath: params.logPath
      });
      return { disposition: 'blocked', blueprintPhases };
    }

    return { disposition: 'finalize-ready', blueprintPhases };
  }

  return { disposition: 'skip', blueprintPhases };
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

export function processProgression(ctx: ProgressionContext): void {
  if (ctx.verificationDisposition === 'blocked') {
    return;
  }

  if (ctx.mode === 'blueprint') {
    const blueprintPhases = loadBlueprintPhases(ctx.blueprintName, ctx.blueprintPhases);
    if (!ctx.blueprintName || !blueprintPhases) {
      return;
    }

    const matchedIdx = getMatchedPhaseIndex(ctx, blueprintPhases);
    if (matchedIdx < 0) {
      return;
    }

    const matchedPhase = blueprintPhases[matchedIdx];
    if (matchedPhase.checkpoint) {
      setCheckpointGate({
        blueprint: ctx.blueprintName,
        phase: matchedPhase.name,
        phaseIndex: matchedIdx,
        skill: ctx.skillName,
        scope: ctx.scope ?? matchedPhase.scope ?? undefined
      });
      emit('INFO', 'checkpoint-gate-set', 'Checkpoint gate activated', {
        phase: matchedPhase.name,
        skill: ctx.skillName,
        phaseIndex: matchedIdx,
        scope: ctx.scope ?? matchedPhase.scope ?? null
      });
      return;
    }

    const slots = computePhaseSlots(blueprintPhases);
    const slot = getSlotForPhaseIndex(slots, matchedIdx);

    if (slot && slot.phases.length > 1) {
      const tracker = getCohortTracker();
      if (!tracker || tracker.slotIndex !== slot.index) {
        initCohortTracker(slot.index, slot.phases.map((phase) => phase.name), ctx.blueprintName);
      }

      const allDone = recordCohortPhaseCompletion(matchedPhase.name);
      if (!allDone) {
        emit(
          'INFO',
          'cohort-member-done',
          `Cohort member "${matchedPhase.name}" completed, waiting for remaining members`
        );
        return;
      }
    }

    if (matchedPhase.parallelizable) {
      const tracker = getParallelPhaseTracker();
      if (!tracker || tracker.phase !== matchedPhase.name) {
        const expectedWorkers = getExpectedWorkerCount(ctx, matchedPhase);
        initParallelPhaseTracker(matchedPhase.name, expectedWorkers);
        emit(
          'INFO',
          'parallel-tracker-init',
          `Auto-initialized parallel tracker for phase "${matchedPhase.name}" with ${expectedWorkers} expected workers`
        );
      }
    }

    const canAdvance = matchedPhase.parallelizable
      ? recordParallelWorkerCompletion(matchedPhase.name)
      : true;

    if (!canAdvance) {
      emit(
        'INFO',
        'parallel-worker-done',
        `Parallel worker completed for phase ${matchedPhase.name}, waiting for remaining workers`
      );
      return;
    }

    emitBlueprintGitSignals({
      blueprintName: ctx.blueprintName,
      matchedPhase,
      matchedIdx,
      totalPhases: blueprintPhases.length,
      skillName: ctx.skillName,
      logPath: ctx.logPath
    });

    const result = advancePhase();
    if (result) {
      emit('INFO', 'phase-auto-advanced', `Phase ${result.from} completed, advanced to ${result.to}`);
    }
    return;
  }

  emitDirectGitSignals(ctx.skillName, ctx.logPath);
}
