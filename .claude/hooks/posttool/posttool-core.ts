import * as fs from 'fs';
import { emit } from '../infrastructure/hook-logger';
import { matchHaltSignal } from '../infrastructure/halt-signal';
import {
  advanceFromChecked,
  armManualCheckpointGate,
  missingEntryTimeStop,
  applyPendingCheckpointToStateContent,
  collectClosingRoots,
  deleteBlueprintPhaseRecords,
  readHookState,
  shouldEmitNotice,
  withProgression
} from '../infrastructure/hook-state';
import { commitPhaseClose } from '../infrastructure/step-commit';
import type { HookStateData, ProgressionOutcome } from '../infrastructure/hook-state';
import { leaseNow, withLeaseOwner } from '../infrastructure/session-lease';
import type { HeldLease } from '../infrastructure/session-lease';
import { recordDeliverableOutcome, runDeliverableVerification } from '../infrastructure/deliverable-verification';
import type { DeliverableVerificationResult } from '../infrastructure/deliverable-verification';
import { normalizeRepoRelative } from '../infrastructure/paths';
import { readResidueFreshness, residueDisposition } from '../infrastructure/residue-triage';
import { sameBlueprintIdentity } from '../infrastructure/blueprint-resolution';
import {
  computePhaseSlots,
  formatInvalidSelection,
  getSlotForPhaseIndex,
  readEffectivePhases,
  resolvePhaseActor
} from '../infrastructure/phase-actor';
import type { EffectivePhasesResult, ParsedPhase } from '../infrastructure/phase-actor';
import type { WorkspaceStateSnapshot } from '../infrastructure/phase-actor';
import { deriveSharedDeliverableRoots, promoteSharedDeliverableForHandoff, resolveEffectiveOwnership, sharedRecordMatches, validatedPromotionRoots } from '../infrastructure/shared-promotion';
import type { ParsedHandoff } from '../types';

export type VerificationDisposition = 'skip' | 'blocked' | 'finalize-ready';

export interface VerificationEvalResult {
  disposition: VerificationDisposition;
  blueprintPhases?: ParsedPhase[];
  phaseResolution?: EffectivePhasesResult;
  verification?: DeliverableVerificationResult;
  blockedReason?: string;
}

export interface ProgressionLeaseScope {
  sessionId: string;
  leaseScoped: boolean;
  held: HeldLease | null;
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
  // Admission time of the dispatch record; null when no record existed.
  // The checked progression refuses a completion whose opened_at did not
  // come strictly after the current phase_entered_at.
  opened_at: number | null;
  expectedWorkerCount?: number;
  verificationDisposition: VerificationDisposition;
  // Set when the block came from a failed deliverable verification: a
  // checkpoint phase arms its gate instead of silently skipping it.
  verificationFailed?: boolean;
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

function blueprintMismatch(
  declaredBlueprint: string | undefined,
  resolution: EffectivePhasesResult
): string | null {
  return declaredBlueprint && resolution.status === 'resolved' && !sameBlueprintIdentity(declaredBlueprint, resolution.blueprint)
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
    return { status: 'blocked', result: { disposition: 'blocked', phaseResolution, blockedReason: 'handoff-blueprint-mismatch: ' + mismatch } };
  }
  if (phaseResolution.status === 'invalid-selection') {
    emit('BLOCK', 'extension-selection-invalid', formatInvalidSelection(phaseResolution), {
      blueprint: phaseResolution.blueprint,
      failures: phaseResolution.failures
    });
    return { status: 'blocked', result: { disposition: 'blocked', phaseResolution, blockedReason: 'extension-selection-invalid: ' + formatInvalidSelection(phaseResolution) } };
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

  // For shared-ownership outputs the validated promotion record is probed
  // before verification so obligation paths under the local root resolve at
  // the shared root after a promotion move.
  const isSharedOutput = params.handoff !== null && params.handoff !== undefined
    && resolveEffectiveOwnership(params.handoff).ownership === 'shared';
  const deliverablePath = isSharedOutput && typeof params.handoff?.outputs?.deliverable_dir === 'string'
    && params.handoff.outputs.deliverable_dir.trim() !== ''
    ? params.handoff.outputs.deliverable_dir
    : null;
  const promotion = isSharedOutput && deliverablePath !== null
    ? validatedPromotionRoots(deliverablePath) ?? undefined
    : undefined;

  const dispatchKey = params.handoffPath === null || params.handoffPath === undefined ? null : normalizeRepoRelative(params.handoffPath);
  const verificationResult = runDeliverableVerification(params.logPath, params.handoff, skillName, promotion);
  const recordedProblems = recordDeliverableOutcome({
    phase: typeof params.handoff?.phase === 'string' ? params.handoff.phase : 'direct-mode',
    dispatchKey,
    skill: skillName,
    logPath: params.logPath,
    failed: verificationResult.failed,
    unknown: verificationResult.unknown,
    handoff: params.handoff ?? null,
    handoffPath: params.handoffPath ?? null
  });
  // An operator-accepted deliverable failure does not block the completion:
  // every problem the run just recorded must be accepted-current under the
  // same disposition read residueExcused/gateExcused use, judged on the
  // post-record state and the current phase entry.
  const excused = !verificationResult.passed && recordedProblems.length > 0 && (() => {
    const state = readHookState(true);
    const fresh = readResidueFreshness();
    return recordedProblems.every(
      (problem) => residueDisposition(state, problem.problem_id, fresh).status === 'accepted');
  })();
  if (!verificationResult.passed && !excused) {
    const roots = deliverablePath !== null && promotion === undefined
      ? deriveSharedDeliverableRoots(deliverablePath)
      : null;
    // The conflict message tests the shared record itself: promotion is
    // also undefined on a same-origin re-run holding fresh local output,
    // which must not be told its record fails to match.
    if (roots !== null && fs.existsSync(roots.sharedRootPath) && !sharedRecordMatches(roots)) {
      emit('WARN', 'shared-promotion-conflict', 'Shared destination lacks a matching promotion record', {
        local_root: roots.localRootRelative,
        shared_root: roots.sharedRootRelative
      });
    }
    return { disposition: 'blocked', blueprintPhases, phaseResolution, verification: verificationResult };
  }

  if (isSharedOutput) {
    if (!params.handoffPath) {
      emit('WARN', 'shared-promotion-missing-handoff', 'Shared output promotion requires a handoff path', {
        skill: skillName,
        logPath: params.logPath
      });
      return { disposition: 'blocked', blueprintPhases, phaseResolution, blockedReason: 'shared-promotion-missing-handoff: Shared output promotion requires a handoff path' };
    }

    const promotionResult = promoteSharedDeliverableForHandoff(params.handoffPath, params.logPath ?? undefined);
    if (!promotionResult.promoted && !promotionResult.alreadyPromoted) {
      const recheckStep = typeof params.handoff?.phase === 'string' && params.handoff.phase !== ''
        ? params.handoff.phase
        : skillName;
      const recheckCommand = `bun .claude/hooks/scripts/recheck-completion.ts --step ${recheckStep}`;
      emit('WARN', 'shared-promotion-failed', `${promotionResult.error || 'Shared promotion failed'} Recheck: ${recheckCommand}`, {
        skill: skillName,
        logPath: params.logPath
      });
      // The failure paths already fill the line budget (emit truncates at
      // MAX_CHARS), so the recovery command gets its own line to survive.
      emit('WARN', 'shared-promotion-recheck', `Recheck: ${recheckCommand}`, {
        skill: skillName,
        logPath: params.logPath
      });
      if (promotionResult.unrecordedRoot) {
        emit('WARN', 'shared-promotion-archive', `Archive: bun .claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff ${params.handoffPath}`, { skill: skillName, logPath: params.logPath });
      }
      return { disposition: 'blocked', blueprintPhases, phaseResolution, blockedReason: `shared-promotion-failed: ${promotionResult.error || 'Shared promotion failed'} Recheck: ${recheckCommand}` };
    }

    return { disposition: 'finalize-ready', blueprintPhases, phaseResolution };
  }

  return { disposition: 'skip', blueprintPhases, phaseResolution };
}

const INVENTED_DATA_PATTERN = /\b(invented|assumed|placeholder|made up|default(?:ed)?|inferred from context)\b/i;
const MISSING_DATA_PATTERN = /\b(missing|not found|not provided|unavailable|unknown)\b/i;

export function analyzeToolOutput(output: string, skillName: string): ToolOutputAnalysis {
  const normalizedSkill = skillName || 'unknown';
  const signal = matchHaltSignal(output);
  const missingInputMatch = signal?.kind === 'halt' ? signal.line.match(/MISSING_INPUT:\s*\[([^\]]+)\]/) : null;
  const halt = missingInputMatch
    ? {
        skill: normalizedSkill,
        missingInputs: missingInputMatch[1].split(',').map((value: string) => value.trim()),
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

type CheckedProgression =
  | { status: 'refused'; openedAt: number | null; enteredAt: number | null; currentPhase: string | null; staleTuple: boolean }
  | { status: 'stopped'; message: string }
  | { status: 'gated' }
  | { status: 'cohort-waiting' }
  | { status: 'cohort-missing' }
  | { status: 'parallel' }
  | { status: 'repairs' }
  | { status: 'advanced'; from: string; to: string; closingRoots: string[]; commitPhaseEnteredAt: number | null }
  | { status: 'noop' };

/**
 * The one blueprint-progression callback. Runs entirely inside
 * withProgression: the slot-plus-time check first, then the category
 * branches with inline state writes (never a nested locking helper), then
 * the checked advance as a deferred state.md transform. Emits happen after
 * the callback returns, never inside it.
 */
function checkedProgression(
  ctx: ProgressionContext,
  progression: ResolvedBlueprintProgression,
  state: HookStateData,
  snapshot: WorkspaceStateSnapshot,
  content: string
): ProgressionOutcome<CheckedProgression> {
  if (snapshot.mode === 'blueprint' && snapshot.phaseEnteredAt === null) {
    return { result: { status: 'stopped', message: missingEntryTimeStop(snapshot).message }, write: null };
  }

  // Check first: refuse before any side effect when the dispatched phase is
  // not a member of the current slot or its dispatch did not open strictly
  // after the phase was entered. Equal ticks are refused: they are the
  // restart case where a dispatch opened in the prior visit to this phase.
  const openedAt = ctx.opened_at;
  const enteredAt = snapshot.phaseEnteredAt;
  const slot = snapshot.currentPhaseIndex === null
    ? null
    : getSlotForPhaseIndex(computePhaseSlots(progression.phases), snapshot.currentPhaseIndex);
  const indexedPhase = snapshot.currentPhaseIndex === null
    ? null
    : progression.phases[snapshot.currentPhaseIndex]?.name ?? null;
  const staleTuple = snapshot.phase !== null && snapshot.phase !== indexedPhase;
  if (staleTuple || !slot || !slot.phaseIndices.includes(progression.matchedIdx) ||
      openedAt === null || enteredAt === null || openedAt <= enteredAt) {
    return {
      result: {
        status: 'refused',
        openedAt,
        enteredAt,
        currentPhase: snapshot.phase ?? (snapshot.currentPhaseIndex !== null && snapshot.currentPhaseIndex < progression.phases.length
          ? progression.phases[snapshot.currentPhaseIndex].name
          : null),
        staleTuple
      },
      write: null
    };
  }

  if (ctx.verificationFailed === true && !progression.matchedPhase.checkpoint) {
    return { result: { status: 'noop' }, write: null };
  }

  if (progression.matchedPhase.checkpoint) {
    const gate = {
      blueprint: progression.blueprintName,
      phase: progression.matchedPhase.name,
      phaseIndex: progression.matchedIdx,
      skill: ctx.skillName,
      scope: (ctx.scope ?? progression.matchedPhase.scope) ?? null,
      status: 'awaiting_user',
      createdAt: Date.now(),
      resolvedAt: null,
      phase_entered_at: enteredAt,
      approval_skill: progression.matchedPhase.approval_skill
    };
    state.checkpoint_gate = gate;
    return {
      result: { status: 'gated' },
      write: (c: string) => {
        const next = applyPendingCheckpointToStateContent(c, gate);
        return next === c ? null : next;
      }
    };
  }

  // A parallelizable phase runs in rounds of unknown count and a repairs_with
  // phase closes on its gate handoff; the hook cannot know when that work is
  // done, so the orchestrator advances it via advance-phase.ts. These members
  // never enter the cohort tracker: their advance-phase close is the record.
  if (progression.matchedPhase.parallelizable) {
    return { result: { status: 'parallel' }, write: null };
  }
  if (progression.matchedPhase.repairs_with) {
    return { result: { status: 'repairs' }, write: null };
  }

  const advancement = advanceFromChecked(progression.matchedPhase.name, progression.phases, snapshot, content);
  if (advancement.status !== 'advanced' || !advancement.write) {
    return { result: { status: 'noop' }, write: null };
  }

  if (slot.phases.length > 1) {
    const tracker = !state.cohort_tracker || state.cohort_tracker.slotIndex !== slot.index
      ? {
          slotIndex: slot.index,
          phases: slot.phases.map((phase) => phase.name),
          completed: [] as string[],
          blueprint: progression.blueprintName,
          set_at: Date.now()
        }
      : state.cohort_tracker;
    state.cohort_tracker = tracker;
    if (!tracker.phases.includes(progression.matchedPhase.name)) {
      return { result: { status: 'cohort-missing' }, write: null };
    }
    if (!tracker.completed.includes(progression.matchedPhase.name)) {
      tracker.completed.push(progression.matchedPhase.name);
    }
    if (tracker.completed.length < tracker.phases.length) {
      return { result: { status: 'cohort-waiting' }, write: null };
    }
    delete state.cohort_tracker;
  }

  // The close sweeps the leaving slot's dispatch records; their declared
  // roots ride the outcome so the phase-close commit runs after the state
  // write. 'completed' keeps the records for the walk receipt, so its roots
  // are collected without deleting.
  const closingRoots = advancement.to === 'completed'
    ? collectClosingRoots(state, progression.blueprintName, progression.phases, advancement.to)
    : deleteBlueprintPhaseRecords(state, progression.blueprintName, progression.phases, advancement.to);
  const enteredIndex = progression.phases.findIndex((phase) => phase.name === advancement.to);
  const armed = enteredIndex < 0
    ? null
    : armManualCheckpointGate(state, progression.blueprintName, progression.phases, enteredIndex, advancement.enteredAt);
  return {
    result: { status: 'advanced', from: advancement.from, to: advancement.to, closingRoots, commitPhaseEnteredAt: snapshot.phaseEnteredAt },
    write: (c: string) => {
      const next = advancement.write!(c);
      if (next === null) return null;
      return armed ? applyPendingCheckpointToStateContent(next, armed) : next;
    }
  };
}

function emitCheckedProgression(ctx: ProgressionContext, progression: ResolvedBlueprintProgression, outcome: CheckedProgression): void {
  const matchedPhase = progression.matchedPhase;
  switch (outcome.status) {
    case 'refused':
      emit('INFO', 'stale-phase-completion',
        'Refusing stale phase completion: dispatched "' + matchedPhase.name + '" is not the current phase "' + (outcome.currentPhase ?? 'unknown') + '" or did not open after it was entered' +
        (outcome.staleTuple ? '; run .claude/workflow/scripts/reconcile-phase.ts to realign the saved phase' : ''),
        {
          dispatchedPhase: matchedPhase.name,
          currentPhase: outcome.currentPhase,
          opened_at: outcome.openedAt,
          phase_entered_at: outcome.enteredAt
        });
      return;
    case 'stopped':
      emit('WARN', 'phase-entry-time-missing', outcome.message);
      return;
    case 'gated':
      emit('INFO', 'checkpoint-gate-set', 'Checkpoint gate activated', {
        phase: matchedPhase.name,
        skill: ctx.skillName,
        phaseIndex: progression.matchedIdx,
        scope: (ctx.scope ?? matchedPhase.scope) ?? null
      });
      return;
    case 'cohort-waiting':
      emit('INFO', 'cohort-member-done', 'Cohort member "' + matchedPhase.name + '" completed, waiting for remaining members');
      return;
    case 'cohort-missing':
      emit('WARN', 'cohort-no-tracker', 'No cohort tracker for "' + matchedPhase.name + '" — refusing to auto-advance.');
      return;
    case 'parallel':
      emit('INFO', 'parallel-worker-done', 'Parallel worker completed for phase ' + matchedPhase.name + '; orchestrator closes it via advance-phase --from ' + matchedPhase.name + ' --manifest');
      return;
    case 'repairs':
      emit('INFO', 'repairs-gate-pending', 'Phase ' + matchedPhase.name + ' completed; orchestrator closes it via advance-phase --from ' + matchedPhase.name + ' --gate-handoff', {
        repairs_with: matchedPhase.repairs_with
      });
      return;
    case 'advanced':
      emit('INFO', 'phase-auto-advanced', 'Phase ' + outcome.from + ' completed, advanced to ' + outcome.to);
      return;
    case 'noop':
      return;
  }
}

function processBlueprintProgression(ctx: ProgressionContext, leaseScope?: ProgressionLeaseScope): void {
  const progression = resolveBlueprintProgression(ctx);
  if (!progression) {
    return;
  }
  const runProgression = (): CheckedProgression =>
    withProgression<CheckedProgression>((state, snapshot, content) =>
      checkedProgression(ctx, progression, state, snapshot, content));
  if (leaseScope?.leaseScoped) {
    const result = withLeaseOwner(leaseScope.sessionId, leaseNow(), leaseScope.held, () => runProgression());
    if (result.status !== 'owner') {
      emit('INFO', 'session-lease-refused', 'Skipping phase progression: session does not hold the lease', {
        session_id: leaseScope.sessionId,
        reason: result.reason
      });
      return;
    }
    if (result.value.status === 'advanced') {
      commitPhaseCloseProgression(progression, result.value);
    }
    emitCheckedProgression(ctx, progression, result.value);
    return;
  }
  const outcome = runProgression();
  if (outcome.status === 'advanced') {
    commitPhaseCloseProgression(progression, outcome);
  }
  emitCheckedProgression(ctx, progression, outcome);
}

function commitPhaseCloseProgression(
  progression: ResolvedBlueprintProgression,
  outcome: Extract<CheckedProgression, { status: 'advanced' }>
): void {
  try {
    commitPhaseClose({
      blueprint: progression.blueprintName,
      step: outcome.from,
      index: progression.matchedIdx + 1,
      total: progression.phases.length,
      roots: outcome.closingRoots,
      commitKey: 'phase-close:' + progression.blueprintName + ':' + outcome.from + ':' + outcome.commitPhaseEnteredAt
    });
  } catch (commitE) {
    console.error('[phase-close] commit warning: ' + (commitE instanceof Error ? commitE.message : String(commitE)));
  }
}

export function processProgression(ctx: ProgressionContext, leaseScope?: ProgressionLeaseScope): void {
  if (ctx.verificationDisposition === 'blocked'
    && !(ctx.verificationFailed === true && ctx.mode === 'blueprint')) {
    return;
  }
  if (ctx.mode === 'blueprint') {
    processBlueprintProgression(ctx, leaseScope);
  }
}
