/**
 * HOOK STATE CHECKPOINT
 *
 * Checkpoint gate lifecycle with state.md pending_checkpoint synchronization,
 * plus deterministic phase advancement. Private module behind the
 * './hook-state' facade.
 */

import * as fs from 'fs';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError, normalizeNewlines, rewriteFrontmatter, splitFrontmatter } from './frontmatter-utils';
import { activeWorkspace, normalizeRepoRelative, rootSpecPath } from './paths';
import { blueprintHandoffForRecord, buildWalkReceipt, walkReceiptPath } from './walk-receipt';
import { parseHandoffFile } from './handoff';
import { sameBlueprintIdentity } from './blueprint-resolution';
import { applyHeldFiles, commitPhaseClose, commitStepOutputs, resolveStepOutputs } from './step-commit';
import type { HeldEntryInput } from './step-commit';
import { loadGitConfig } from './git-config';
import { commitSourcesFor, normalizeDeclared } from './step-baseline';
import {
  computePhaseSlots,
  getSlotForPhaseIndex,
  parseBlueprintBindings,
  parseEffectivePhases,
  resolveBlueprintEntryIndex,
  parseWorkspaceStateSnapshot,
  PROJECT_BINDING_VALUE_PATTERN,
  parseBlueprintProjectBinding,
  type EffectivePhasesResult,
  type ParsedPhase,
  type WorkspaceStateSnapshot
} from './phase-actor';
import { mutateHookStateStrict, readHookState, getStateMdPath } from './hook-state-core';
import type { CheckpointGateState, CheckpointOutcome, FrozenStepFile, HookStateData, SkillDispatch } from './hook-state-core';
import { readResidueFreshness } from './residue-triage';
import { withLeaseLock } from './session-lease';
import type { ParsedHandoff } from '../types';
import { evaluatePhotoIntakeGate, PHOTO_INTAKE_BLUEPRINTS, PHOTO_INTAKE_PHASE } from '../validation/validate-photo-intake';
import { evaluateVideoIntakeGate } from '../validation/validate-video-intake';

export type PhaseAdvanceResult =
  | { status: 'advanced'; from: string; to: string; enteredAt: number }
  | { status: 'noop' }
  | { status: 'missing-entry-time'; message: string }
  | Extract<EffectivePhasesResult, { status: 'unavailable' | 'invalid-selection' }>;

/**
 * Advance computation produced inside a progression callback. The `write`
 * transform is applied to state.md only when the callback returns it as its
 * requested rewrite.
 */
export type CheckedAdvanceResult = PhaseAdvanceResult & {
  write?: (content: string) => string | null;
};

export type CheckpointResolutionResult =
  | { status: 'resolved'; gate: CheckpointGateState | null; advancement: PhaseAdvanceResult | null }
  | { status: 'invalid-gate'; message: string }
  | Extract<EffectivePhasesResult, { status: 'unavailable' | 'invalid-selection' }>;

export interface ProgressionOutcome<Result> {
  result: Result;
  /** Requested state.md rewrite; null skips the write. */
  write?: ((content: string) => string | null) | null;
}

export interface BlueprintEntryInput {
  blueprint: string;
  bindings: Record<string, string>;
  atPhase: string | null;
}

export type BlueprintEntryResult =
  | { status: 'entered'; blueprint: string; phase: string; phaseIndex: number; enteredAt: number; receiptPath: string | null }
  | { status: 'refused'; message: string };

export type ReconcilePhaseResult =
  | { status: 'realigned'; changes: string[]; freshEntry: boolean; armed: string | null }
  | { status: 'noop' }
  | { status: 'refused'; message: string }
  | Extract<EffectivePhasesResult, { status: 'unavailable' | 'invalid-selection' }>;

export type RewindResult =
  | { status: 'rewound'; from: string; to: string; phaseIndex: number; enteredAt: number; pruned: number }
  | { status: 'refused'; message: string }
  | Extract<EffectivePhasesResult, { status: 'unavailable' | 'invalid-selection' }>;


// ============================================================================
// CHECKPOINT GATE STATE (Post-Phase Checkpoint Enforcement)
// ============================================================================

const PENDING_CHECKPOINT_PATTERN = /\n## Pending Checkpoint[\s\S]*?(?=\n## |$)/;

/**
 * Fold the pending-checkpoint body block for an open gate into state.md
 * content. Pure transform; usable inside a progression callback's write.
 */
export function applyPendingCheckpointToStateContent(
  content: string,
  gate: CheckpointGateState,
  status?: string
): string {
  const split = splitFrontmatter(content);
  if (!split) return content;
  const timestamp = new Date().toISOString();
  const pendingYaml = `\`\`\`yaml
# Remove this block when checkpoint is resolved
pending_checkpoint:
  type: post_phase
  severity: standard
  phase: ${gate.phase}
  status: ${status || gate.status}
  context: "Checkpoint for phase ${gate.phase} (skill: ${gate.skill})"
  deliverables: []
  asked_at: ${timestamp}
  resolved_at: null
\`\`\``;
  const pendingSection = `\n## Pending Checkpoint\n\n${pendingYaml}`;
  let body = split.body;
  if (PENDING_CHECKPOINT_PATTERN.test(body)) {
    body = body.replace(PENDING_CHECKPOINT_PATTERN, pendingSection);
  } else if (/\n## Next Action/.test(body)) {
    body = body.replace(/\n## Next Action/, `${pendingSection}\n\n## Next Action`);
  } else {
    body = `${body}${pendingSection}\n`;
  }
  return `---\n${split.frontmatter}\n---${body}`;
}

/**
 * Fold the resolved-marker pending-checkpoint block into state.md content.
 * Pure transform; usable inside a progression callback's write.
 */
export function clearPendingCheckpointFromStateContent(content: string): string {
  const split = splitFrontmatter(content);
  if (!split || !PENDING_CHECKPOINT_PATTERN.test(split.body)) return content;
  const body = split.body.replace(PENDING_CHECKPOINT_PATTERN,
    '\n## Pending Checkpoint\n\nNone - checkpoint resolved.');
  return `---\n${split.frontmatter}\n---${body}`;
}

/**
 * Sync pending_checkpoint in state.md with checkpoint_gate
 * This provides resume UI coherence - state.md reflects hook-state gate
 */
function syncPendingCheckpointToStateMd(gate: CheckpointGateState | null, status?: string): void {
  try {
    const stateMdPath = getStateMdPath();
    if (!fs.existsSync(stateMdPath)) return;

    const content = fs.readFileSync(stateMdPath, 'utf8');
    const next = gate === null
      ? clearPendingCheckpointFromStateContent(content)
      : applyPendingCheckpointToStateContent(content, gate, status);
    if (next !== content) {
      fs.writeFileSync(stateMdPath, next);
    }
  } catch (e: any) {
    // Non-fatal: state.md sync is for UX, hook-state is authoritative
    // Use stdout to avoid "hook error" label
    console.error(`[hook-state] pending_checkpoint sync warning: ${e.message}`);
  }
}

/**
 * Set checkpoint gate after a phase with checkpoint:true completes
 * Forces orchestrator to wait for explicit user approval before next phase
 * NO TTL - checkpoint gates persist until user resolves
 */
export function setCheckpointGate({ blueprint, phase, phaseIndex, skill, scope, phaseEnteredAt, approvalSkill }: {
  blueprint: string;
  phase: string;
  phaseIndex: number;
  skill: string;
  scope?: string;
  phaseEnteredAt?: number;
  approvalSkill?: string;
}): void {
  const gate: CheckpointGateState = {
    blueprint,
    phase,
    phaseIndex,
    skill,
    scope: scope || null,  // For duplicate-skill disambiguation
    status: 'awaiting_user', // awaiting_user | approved | skipped | stopped
    createdAt: Date.now(),
    resolvedAt: null,
    phase_entered_at: phaseEnteredAt ?? null,
    approval_skill: approvalSkill
  };
  mutateHookStateStrict((state) => {
    state.checkpoint_gate = gate;
  });

  // Sync to state.md for resume UI coherence
  syncPendingCheckpointToStateMd(gate);
}

/**
 * Arm the checkpoint gate for an entered manual checkpoint phase
 * (skill: manual + checkpoint: true). Manual checkpoints arm on entry:
 * the gate record is written before the phase runs, not on completion.
 *
 * Runs inside a progression callback: mutates state inline, performs no
 * locking or file IO, and returns the armed gate so the caller can fold
 * the pending-checkpoint block into its own deferred state.md write.
 *
 * Idempotent: when the live gate already names the same blueprint, phase,
 * phaseIndex, and skill 'manual', nothing changes (createdAt preserved)
 * and null is returned. A different live gate is replaced.
 */
export function armManualCheckpointGate(
  state: HookStateData,
  blueprint: string,
  phases: ParsedPhase[],
  enteredIndex: number,
  enteredAt: number
): CheckpointGateState | null {
  return armManualCheckpointGateForPhase(state, blueprint, phases[enteredIndex], enteredIndex, enteredAt);
}

/**
 * Module-internal arming for callers that already hold the entered phase,
 * so entry needs no phase-list read. Predicate and gate body are identical
 * to the exported wrapper.
 */
function armManualCheckpointGateForPhase(
  state: HookStateData,
  blueprint: string,
  entered: ParsedPhase | undefined,
  enteredIndex: number,
  enteredAt: number
): CheckpointGateState | null {
  if (!entered || entered.skill !== 'manual' || entered.checkpoint !== true) {
    return null;
  }
  const live = state.checkpoint_gate;
  if (live &&
      live.blueprint === blueprint &&
      live.phase === entered.name &&
      live.phaseIndex === enteredIndex &&
      live.skill === 'manual' &&
      live.phase_entered_at === enteredAt) {
    return null;
  }
  const gate: CheckpointGateState = {
    blueprint,
    phase: entered.name,
    phaseIndex: enteredIndex,
    skill: 'manual',
    scope: null,
    status: 'awaiting_user',
    createdAt: Date.now(),
    resolvedAt: null,
    phase_entered_at: enteredAt,
    approval_skill: entered.approval_skill
  };
  state.checkpoint_gate = gate;
  return gate;
}

/**
 * Get current checkpoint gate state (no TTL - persists until resolved)
 */
export function getCheckpointGate(): CheckpointGateState | null {
  const state = readHookState();
  return state.checkpoint_gate || null;
}

export function sameCheckpointGateEntry(left: CheckpointGateState, right: CheckpointGateState): boolean {
  return left.blueprint === right.blueprint && left.phase === right.phase && left.phaseIndex === right.phaseIndex &&
    left.phase_entered_at === right.phase_entered_at && left.createdAt === right.createdAt;
}

/**
 * The runnable approve command refused paths print: the owning skill's
 * resolve-gate script with the blueprint's bound values in declared order
 * (keys without a bound value are skipped, never placeholdered), or the
 * generic approve-checkpoint script. The command carries the env-file flags
 * every launch line carries; an owned gate adds a line for the quote-first
 * run and the spend-cap flags it takes.
 */
export function formatCheckpointApprovalCommand(gate: CheckpointGateState, bindings: Record<string, string>): string {
  if (gate.approval_skill !== undefined) {
    const values = parseBlueprintBindings(gate.blueprint)
      .map((key) => bindings[key])
      .filter((value) => value !== undefined && value !== '');
    const args = values.length > 0 ? ' ' + values.join(' ') : '';
    // The launch line's <framework>/.env resolves here: import.meta.dir walks
    // through a consumer's .claude symlink to the framework checkout, so
    // three levels up is the real root. It is quoted because a checkout under
    // a path containing spaces must stay one shell argument.
    const frameworkRoot = path.resolve(import.meta.dir, '..', '..', '..');
    return `bun --env-file="${frameworkRoot}/.env" --env-file=.env --env-file=.env.local .claude/skills/${gate.approval_skill}/scripts/resolve-gate.ts${args}\n` +
      'Run that command with no caps first to read quotes and totals; then pass --max-network-spend and --max-account-spend on it to approve.';
  }
  return `bun .claude/workflow/scripts/approve-checkpoint.ts --phase ${gate.phase}`;
}

/**
 * Gate-shaped skip target for an unrun checkpoint phase: when the locked
 * snapshot's current effective phase is checkpoint:true, the checked skip
 * transition runs against this transient record instead of a persisted
 * gate. It is never written to state.checkpoint_gate; the durable binding
 * is the checkpoint_outcomes key the transition already records.
 */
function transientSkipTarget(
  phaseResolution: Extract<EffectivePhasesResult, { status: 'resolved' }> | null,
  snapshot: WorkspaceStateSnapshot
): CheckpointGateState | null {
  if (phaseResolution === null || snapshot.currentPhaseIndex === null) {
    return null;
  }
  const current = phaseResolution.phases[snapshot.currentPhaseIndex];
  if (current === undefined || current.checkpoint !== true) {
    return null;
  }
  return {
    blueprint: phaseResolution.blueprint,
    phase: current.name,
    phaseIndex: snapshot.currentPhaseIndex,
    skill: current.skill,
    scope: current.scope,
    status: 'awaiting_user',
    createdAt: Date.now(),
    resolvedAt: null,
    phase_entered_at: snapshot.phaseEnteredAt,
    approval_skill: current.approval_skill
  };
}

/**
 * Read-only probe for the override prompt path: derives the transient skip
 * target from a fresh state.md read. The transition re-derives it under the
 * lock, so a null here only skips the deliverable check.
 */
export function unrunCheckpointSkipTarget(): CheckpointGateState | null {
  const stateMdPath = getStateMdPath();
  if (!fs.existsSync(stateMdPath)) {
    return null;
  }
  const snapshot = parseWorkspaceStateSnapshot(normalizeNewlines(fs.readFileSync(stateMdPath, 'utf8')), stateMdPath);
  if (!snapshot) {
    return null;
  }
  const resolution = parseEffectivePhases(snapshot);
  return transientSkipTarget(resolution.status === 'resolved' ? resolution : null, snapshot);
}

/**
 * Deliverable-failure refusal for an open checkpoint target. Runs outside the
 * state lock: recordDeliverableOutcome is non-reentrant. The verification
 * cluster is lazy-required here because deliverable-verification imports
 * log-facts -> hook-state -> this module; a top-level import is a cycle.
 */
function deliverableRefusal(gate: { blueprint: string; phase: string; skill: string }): string | null {
  const { latestCompletedPhaseDispatch } = require('./walk-receipt') as typeof import('./walk-receipt');
  const { openDeliverableProblems, recordDeliverableOutcome, runDeliverableVerification } =
    require('./deliverable-verification') as typeof import('./deliverable-verification');
  const { resolveEffectiveOwnership, validatedPromotionRoots } =
    require('./shared-promotion') as typeof import('./shared-promotion');
  const fresh = readResidueFreshness();
  const latest = latestCompletedPhaseDispatch(readHookState(true), gate.blueprint, gate.phase);
  if (latest === null) {
    const recorded = openDeliverableProblems(readHookState(true), { phase: gate.phase, skill: gate.skill }, fresh);
    return recorded.length === 0 ? null : formatDeliverableRefusal(gate.phase, gate.skill, recorded, null);
  }
  const handoff = latest.handoff;
  const logPath = typeof handoff.outputs?.log_path === 'string' ? handoff.outputs.log_path : null;
  // An excused completion can have promoted the shared deliverable root:
  // obligations under the local root then resolve where the bytes live, so
  // healthy promoted siblings pass while a moved failing file re-binds to
  // its shared path and still needs a fresh answer.
  const isSharedOutput = resolveEffectiveOwnership(handoff).ownership === 'shared';
  const deliverablePath = isSharedOutput && typeof handoff.outputs?.deliverable_dir === 'string'
    && handoff.outputs.deliverable_dir.trim() !== ''
    ? handoff.outputs.deliverable_dir
    : null;
  const promotion = isSharedOutput && deliverablePath !== null
    ? validatedPromotionRoots(deliverablePath) ?? undefined
    : undefined;
  const verification = runDeliverableVerification(logPath, handoff as unknown as Record<string, unknown>, gate.skill, promotion);
  recordDeliverableOutcome({
    phase: gate.phase,
    dispatchKey: latest.windowKey,
    skill: gate.skill,
    logPath,
    failed: verification.failed,
    unknown: verification.unknown,
    handoff: handoff as unknown as Record<string, unknown>,
    handoffPath: latest.windowKey
  });
  const open = openDeliverableProblems(readHookState(true), { phase: gate.phase, dispatch: latest.windowKey }, fresh);
  return open.length === 0 ? null : formatDeliverableRefusal(gate.phase, gate.skill, open, logPath);
}

function formatDeliverableRefusal(
  phase: string,
  skill: string,
  problems: Array<{ kind: string; obligation: string; effect: string; evidence: string }>,
  logPath: string | null
): string {
  const details = problems
    .map((problem) => problem.kind === 'unknown' ? problem.evidence : `${problem.obligation} (${problem.effect})`)
    .join('; ');
  const capped = details.length > 1200 ? details.slice(0, 1200) + '...' : details;
  return `Phase "${phase}" still fails verification for skill ${skill}: ${capped}. Evidence: ${logPath ?? 'none'}.`;
}

interface GateTransitionOutcome {
  resolution: CheckpointResolutionResult;
  clearedGate: CheckpointGateState | null;
  blueprint: string | null;
  commitFiles: FrozenStepFile[];
  commitUnproven: { roots: string[]; reason: string }[];
  commitKey: string | null;
  commitIndex: number;
  commitTotal: number;
  // Declared roots the close sweeps; the phase-close commit consumes them
  // after the state write. commitPhaseEnteredAt keys that commit to this
  // visit of the closing phase.
  closingRoots: string[];
  commitPhaseEnteredAt: number | null;
}

export type StampedCheckpointGate = CheckpointGateState & {
  prompt_stamp: NonNullable<CheckpointGateState['prompt_stamp']>;
};

/**
 * Proof an approve carries: the operator prompt stamped on the gate, or a
 * recorded intent timestamp a skill recorded when the operator decided.
 */
export type GateApprovalProof =
  | { kind: 'stamp'; stampedGate: StampedCheckpointGate }
  | { kind: 'recorded_intent'; recordedAt: string };

interface CheckpointApproval {
  phase: string;
  owner?: string;
  actor?: string;
  expectedBinding?: { key: string; value: string };
  proof?: GateApprovalProof;
  beforeResolve?: () => void;
}

function emptyTransitionOutcome(resolution: CheckpointResolutionResult): GateTransitionOutcome {
  return { resolution, clearedGate: null, blueprint: null, commitFiles: [], commitUnproven: [], commitKey: null, commitIndex: 0, commitTotal: 0, closingRoots: [], commitPhaseEnteredAt: null };
}

/**
 * The checked gate transition shared by approve and skip. Runs the same
 * validation, phase advance, next-gate arming and pending-checkpoint
 * state.md rewrite; outcome names the durable checkpoint_outcomes record
 * written on success.
 */
function resolveGateTransition(
  outcome: CheckpointOutcome['outcome'],
  opts?: CheckpointApproval & { gate: CheckpointGateState | null }
): CheckpointResolutionResult {
  const result = withLeaseLock(null, () => withProgression<GateTransitionOutcome>((state, snapshot, content): ProgressionOutcome<GateTransitionOutcome> => {
    const persistedGate: CheckpointGateState | null = state.checkpoint_gate ?? null;
    if (opts && persistedGate !== opts.gate &&
      (!persistedGate || !opts.gate || !sameCheckpointGateEntry(persistedGate, opts.gate))) {
      return {
        result: emptyTransitionOutcome({ status: 'invalid-gate', message: `Checkpoint gate for "${opts.phase}" changed before approval` }),
        write: null
      };
    }
    if (opts?.proof?.kind === 'stamp' && persistedGate?.status !== 'stopped'
      && (persistedGate?.status !== 'awaiting_user'
        || persistedGate.prompt_stamp?.key !== opts.proof.stampedGate.prompt_stamp?.key)) {
      return {
        result: emptyTransitionOutcome({ status: 'invalid-gate', message: `Checkpoint gate for "${opts.phase}" is no longer awaiting approval on the stamped prompt` }),
        write: null
      };
    }
    if (!persistedGate && outcome !== 'skipped') {
      return {
        result: emptyTransitionOutcome(opts?.beforeResolve
          ? { status: 'invalid-gate', message: `No checkpoint gate is open for "${opts.phase}"` }
          : { status: 'resolved', gate: null, advancement: null }),
        write: null
      };
    }

    const phaseResolution = parseEffectivePhases(snapshot);
    if (phaseResolution.status === 'invalid-selection') {
      return { result: { resolution: phaseResolution, clearedGate: null, blueprint: null, commitFiles: [], commitUnproven: [], commitKey: null, commitIndex: 0, commitTotal: 0, closingRoots: [], commitPhaseEnteredAt: null }, write: null };
    }
    const liveGate = persistedGate ?? transientSkipTarget(phaseResolution.status === 'resolved' ? phaseResolution : null, snapshot);
    if (liveGate && opts && opts.phase !== liveGate.phase) {
      return {
        result: emptyTransitionOutcome({
          status: 'invalid-gate',
          message: `Checkpoint gate ${liveGate.blueprint}:${liveGate.phaseIndex}:${liveGate.phase} cannot resolve for phase "${opts.phase}": the open gate is for "${liveGate.phase}"`
        }),
        write: null
      };
    }
    if (liveGate?.approval_skill && opts?.owner !== liveGate.approval_skill) {
      return {
        result: emptyTransitionOutcome({
          status: 'invalid-gate',
          message: `Phase "${liveGate.phase}" is resolved only through ${liveGate.approval_skill}.\n${formatCheckpointApprovalCommand(liveGate, snapshot.blueprintBindings)}`
        }),
        write: null
      };
    }
    if (liveGate?.status === 'stopped') {
      return {
        result: emptyTransitionOutcome({
          status: 'invalid-gate',
          message: `Checkpoint gate ${liveGate.blueprint}:${liveGate.phaseIndex}:${liveGate.phase} is stopped; type RESUME to continue`
        }),
        write: null
      };
    }
    if (outcome === 'approved' && liveGate?.status === 'awaiting_user') {
      const valid = (opts?.proof?.kind === 'stamp'
          && persistedGate?.prompt_stamp?.key === opts.proof.stampedGate.prompt_stamp?.key)
        || (opts?.proof?.kind === 'recorded_intent'
          && typeof opts.proof.recordedAt === 'string' && opts.proof.recordedAt !== '');
      if (!valid) {
        return {
          result: emptyTransitionOutcome({
            status: 'invalid-gate',
            message: `Checkpoint gate ${liveGate.blueprint}:${liveGate.phaseIndex}:${liveGate.phase} is awaiting the operator; approve requires a prompt-stamp or recorded-intent proof`
          }),
          write: null
        };
      }
    }
    if (opts?.expectedBinding) {
      const { key, value } = opts.expectedBinding;
      const boundValue: string | undefined = snapshot.blueprintBindings[key];
      if (boundValue !== undefined && boundValue !== value) {
        return {
          result: emptyTransitionOutcome({
            status: 'invalid-gate',
            message: `Checkpoint gate for "${opts.phase}" is bound to ${key} "${boundValue}"; requested "${value}"`
          }),
          write: null
        };
      }
    }
    if (phaseResolution.status === 'unavailable') {
      const action: string = outcome === 'skipped' ? 'skip' : 'approve';
      return {
        result: emptyTransitionOutcome({
          status: 'invalid-gate',
          message: `Checkpoint gate ${liveGate?.blueprint ?? 'unknown'}:${liveGate?.phaseIndex ?? snapshot.currentPhaseIndex ?? '?'}:${liveGate?.phase ?? snapshot.phase ?? 'none'} cannot ${action}: ${phaseResolution.reason}`
        }),
        write: null
      };
    }
    if (!liveGate) {
      return {
        result: emptyTransitionOutcome({
          status: 'invalid-gate',
          message: `Checkpoint ${phaseResolution.blueprint}:${snapshot.currentPhaseIndex ?? '?'}:${snapshot.phase ?? 'none'} cannot skip: the current effective phase is not a checkpoint phase`
        }),
        write: null
      };
    }

    const gatedPhase = phaseResolution.phases[liveGate.phaseIndex];
    if (phaseResolution.blueprint !== liveGate.blueprint ||
        snapshot.currentPhaseIndex !== liveGate.phaseIndex ||
        gatedPhase?.name !== liveGate.phase ||
        snapshot.phase !== liveGate.phase) {
      return {
        result: emptyTransitionOutcome({
          status: 'invalid-gate',
          message: `Checkpoint gate ${liveGate.blueprint}:${liveGate.phaseIndex}:${liveGate.phase} does not match current effective phase ${phaseResolution.blueprint}:${snapshot.currentPhaseIndex}:${snapshot.phase}; run .claude/workflow/scripts/reconcile-phase.ts to realign the saved phase`
        }),
        write: null
      };
    }

    if (outcome === 'skipped') {
      if (gatedPhase?.approval_required === true) {
        return {
          result: emptyTransitionOutcome({
            status: 'invalid-gate',
            message: `Phase "${liveGate.phase}" is approval_required; approve or stop, SKIP is refused`
          }),
          write: null
        };
      }
      if (liveGate.phase_entered_at !== snapshot.phaseEnteredAt) {
        return {
          result: emptyTransitionOutcome({
            status: 'invalid-gate',
            message: `Checkpoint gate ${liveGate.blueprint}:${liveGate.phaseIndex}:${liveGate.phase} was armed under a different phase entry (${liveGate.phase_entered_at ?? 'unbound'} vs ${snapshot.phaseEnteredAt ?? 'none'}); SKIP is refused`
          }),
          write: null
        };
      }
    }

    const advancement = advanceFromChecked(liveGate.phase, phaseResolution.phases, snapshot, content);
    if (PHOTO_INTAKE_BLUEPRINTS.has(path.posix.basename(phaseResolution.blueprint)) && gatedPhase?.name === PHOTO_INTAKE_PHASE) {
      const intake = evaluatePhotoIntakeGate(state);
      if (!intake.approved) {
        return {
          result: { resolution: { status: 'invalid-gate', message: intake.message }, clearedGate: null, blueprint: null, commitFiles: [], commitUnproven: [], commitKey: null, commitIndex: 0, commitTotal: 0, closingRoots: [], commitPhaseEnteredAt: null },
          write: null
        };
      }
      const videoIntake = evaluateVideoIntakeGate(state);
      if (!videoIntake.approved) {
        return {
          result: { resolution: { status: 'invalid-gate', message: videoIntake.message }, clearedGate: null, blueprint: null, commitFiles: [], commitUnproven: [], commitKey: null, commitIndex: 0, commitTotal: 0, closingRoots: [], commitPhaseEnteredAt: null },
          write: null
        };
      }
    }
    if (advancement.status !== 'advanced' || !advancement.write) {
      const message = advancement.status === 'missing-entry-time'
        ? advancement.message
        : 'Checkpoint phase could not advance from the current effective sequence';
      return {
        result: { resolution: { status: 'invalid-gate', message }, clearedGate: null, blueprint: null, commitFiles: [], commitUnproven: [], commitKey: null, commitIndex: 0, commitTotal: 0, closingRoots: [], commitPhaseEnteredAt: null },
        write: null
      };
    }

    // Step-commit context, captured before the phase's dispatch records are
    // deleted: candidates come from the latest completed record's frozen
    // list, with unproven holds when no frozen list proves ownership.
    const commitEntry = latestCompletedPhaseRecord(state, phaseResolution.blueprint, liveGate.phase);
    const sources = commitSourcesFor(
      commitEntry?.record ?? null,
      commitEntry === null ? [] : resolveStepOutputs(commitEntry.handoff));
    // No completed record means no frozen list proves ownership; a null key
    // skips the commit tail and logs the no-outputs line.
    const commitKey = commitEntry === null
      ? null
      : `phase:${phaseResolution.blueprint}:${liveGate.phase}:${snapshot.phaseEnteredAt}`;

    opts?.beforeResolve?.();
    // The close sweeps the leaving slot's dispatch records; their declared
    // roots ride the outcome so the phase-close commit runs after the state
    // write. 'completed' keeps the records for the walk receipt, so its
    // roots are collected without deleting.
    const closingRoots = advancement.to === 'completed'
      ? collectClosingRoots(state, phaseResolution.blueprint, phaseResolution.phases, advancement.to)
      : deleteBlueprintPhaseRecords(state, phaseResolution.blueprint, phaseResolution.phases, advancement.to);
    liveGate.status = outcome;
    liveGate.resolvedAt = Date.now();
    delete state.checkpoint_gate;
    const outcomeKey = `${phaseResolution.blueprint}:${liveGate.phaseIndex}:${liveGate.phase}:${snapshot.phaseEnteredAt}`;
    state.checkpoint_outcomes = state.checkpoint_outcomes ?? {};
    state.checkpoint_outcomes[outcomeKey] = {
      blueprint: phaseResolution.blueprint,
      phase: liveGate.phase,
      phaseIndex: liveGate.phaseIndex,
      outcome,
      origin: opts?.actor ?? opts?.owner ?? 'user-command',
      resolvedAt: liveGate.resolvedAt,
      ...(opts?.proof?.kind === 'stamp' || outcome === 'skipped'
        ? (liveGate.prompt_stamp !== undefined ? { prompt_stamp: liveGate.prompt_stamp } : {})
        : {}),
      ...(opts?.proof?.kind === 'recorded_intent'
        ? { recorded_intent: { recorded_at: opts.proof.recordedAt } }
        : {})
    };
    const enteredIndex = phaseResolution.phases.findIndex((p) => p.name === advancement.to);
    const armed = enteredIndex < 0
      ? null
      : armManualCheckpointGate(state, phaseResolution.blueprint, phaseResolution.phases, enteredIndex, advancement.enteredAt);
    return {
      result: {
        resolution: {
          status: 'resolved',
          gate: liveGate,
          advancement: { status: 'advanced', from: advancement.from, to: advancement.to, enteredAt: advancement.enteredAt }
        },
        clearedGate: liveGate,
        blueprint: phaseResolution.blueprint,
        commitFiles: sources.files,
        commitUnproven: sources.unproven,
        commitKey,
        commitIndex: liveGate.phaseIndex + 1,
        commitTotal: phaseResolution.phases.length,
        closingRoots,
        commitPhaseEnteredAt: snapshot.phaseEnteredAt
      },
      write: (c: string) => {
        const next = advancement.write!(c);
        if (next === null) return null;
        return armed
          ? applyPendingCheckpointToStateContent(next, armed)
          : clearPendingCheckpointFromStateContent(next);
      }
    };
  }));

  if (result.clearedGate && result.blueprint &&
      result.resolution.status === 'resolved' &&
      result.resolution.advancement?.status === 'advanced') {
    if (result.commitKey === null || (result.commitFiles.length === 0 && result.commitUnproven.length === 0)) {
      console.error(`[hook-state] checkpoint resolve: no completed dispatch outputs for ${result.blueprint}:${result.clearedGate.phase}; skipping step commit`);
    } else {
      try {
        commitStepOutputs({
          blueprint: result.blueprint,
          skill: result.clearedGate.skill,
          step: result.clearedGate.phase,
          index: result.commitIndex,
          total: result.commitTotal,
          files: result.commitFiles,
          unproven: result.commitUnproven,
          commitKey: result.commitKey
        });
      } catch (commitE) {
        console.error(`[hook-state] step commit warning: ${(commitE as Error).message}`);
      }
    }
    try {
      commitPhaseClose({
        blueprint: result.blueprint,
        step: result.clearedGate.phase,
        index: result.commitIndex,
        total: result.commitTotal,
        roots: result.closingRoots,
        commitKey: `phase-close:${result.blueprint}:${result.clearedGate.phase}:${result.commitPhaseEnteredAt}`
      });
    } catch (commitE) {
      console.error(`[hook-state] phase close commit warning: ${(commitE as Error).message}`);
    }
  }
  return result.resolution;
}

function approveCheckpoint(opts: CheckpointApproval): CheckpointResolutionResult {
  const gate: CheckpointGateState | null = (opts.proof?.kind === 'stamp' ? opts.proof.stampedGate : undefined) ?? readHookState(true).checkpoint_gate ?? null;
  if (gate !== null) {
    const refusal = deliverableRefusal(gate);
    if (refusal !== null) {
      return { status: 'invalid-gate', message: refusal };
    }
  }
  return resolveGateTransition('approved', { ...opts, gate });
}

function skipCheckpoint(): CheckpointResolutionResult {
  const gate = readHookState().checkpoint_gate;
  const target = gate ?? unrunCheckpointSkipTarget();
  if (target !== null) {
    const refusal = deliverableRefusal(target);
    if (refusal !== null) {
      return { status: 'invalid-gate', message: refusal };
    }
  }
  return resolveGateTransition('skipped');
}

/**
 * Resolve or update the checkpoint gate. approve runs the checked transition
 * with the caller's phase and owner, skip its own target derivation, stop
 * keeps the mutate path; anything else is refused as invalid-gate.
 */
export function resolveCheckpointGate({ action, phase, ...opts }: Partial<Omit<CheckpointApproval, 'proof'>> & (
  | { action: 'approve'; proof: GateApprovalProof }
  | { action: 'skip' }
  | { action: 'stop' }
)): CheckpointResolutionResult {
  if (action === 'approve') {
    if (phase === undefined) {
      return { status: 'invalid-gate', message: 'approve requires the phase it resolves; none was given' };
    }
    return approveCheckpoint({ ...opts, phase });
  }
  if (action === 'skip') {
    return skipCheckpoint();
  }
  if (action === 'stop') {
    const updatedGate = mutateHookStateStrict((state) => {
      const current = state.checkpoint_gate;
      if (!current) {
        return null;
      }
      current.status = 'stopped';
      current.resolvedAt = Date.now();
      state.checkpoint_gate = current;
      return current;
    });
    if (updatedGate) {
      syncPendingCheckpointToStateMd(updatedGate, 'stopped');
    }
    return { status: 'resolved', gate: updatedGate, advancement: null };
  }
  return { status: 'invalid-gate', message: `resolveCheckpointGate does not support action "${action}"` };
}

/**
 * Clear checkpoint gate (force clear, e.g., for override flows)
 */
export function clearCheckpointGate(): void {
  mutateHookStateStrict((state) => {
    delete state.checkpoint_gate;
  });

  // Sync to state.md - clear pending_checkpoint
  syncPendingCheckpointToStateMd(null);
}

/**
 * Resume from stopped checkpoint state
 * Clears the stopped status and allows workflow to continue
 */
export function resumeCheckpoint(): { resumed: boolean } | null {
  const result = mutateHookStateStrict((state) => {
    if (!state.checkpoint_gate) return null;

    if (state.checkpoint_gate.status === 'stopped') {
      // Clear the gate entirely on resume
      delete state.checkpoint_gate;
      return { resumed: true };
    }
    return null;
  });
  if (result) {
    // Sync to state.md - clear pending_checkpoint
    syncPendingCheckpointToStateMd(null);
  }
  return result;
}

// ============================================================================
// PROGRESSION WRITER (single locked writer for blueprint progression)
// ============================================================================

/**
 * The one progression writer. Owns the single mutateHookStateStrict callback:
 * re-reads state.md from disk, parses the snapshot, invokes fn(state,
 * snapshot, content), applies the state.md rewrite the callback requests,
 * persists, and returns the callback's result.
 *
 * It never calls setCheckpointGate, initCohortTracker,
 * recordCohortPhaseCompletion, or any nested mutateHookStateStrict helper.
 * Post-transition side effects (step commits) stay outside: callers act
 * after a validated transition returns.
 */
export function withProgression<Result>(
  fn: (state: HookStateData, snapshot: WorkspaceStateSnapshot, content: string) => ProgressionOutcome<Result>
): Result {
  return mutateHookStateStrict((state) => {
    const stateMdPath = getStateMdPath();
    const content = fs.existsSync(stateMdPath)
      ? normalizeNewlines(fs.readFileSync(stateMdPath, 'utf8'))
      : '';
    const snapshot = (content ? parseWorkspaceStateSnapshot(content, stateMdPath) : null)
      ?? {
        path: stateMdPath,
        mode: null,
        workflowState: null,
        blueprint: null,
        phase: null,
        currentPhaseIndex: null,
        phaseEnteredAt: null,
        blueprintBindings: {},
        selectedExtensionIds: []
      };
    const outcome = fn(state, snapshot, content);
    const rewritten = outcome.write ? outcome.write(content) : null;
    if (rewritten !== null && rewritten !== undefined) {
      fs.writeFileSync(stateMdPath, rewritten, 'utf8');
    }
    return outcome.result;
  });
}

function renderProgressionField(key: string, renderedValue: string): string {
  if (renderedValue === '') return `${key}:`;
  return renderedValue.startsWith('\n') ? `${key}:${renderedValue}` : `${key}: ${renderedValue}`;
}

/**
 * Open YAML flow-collection depth of a line's value text, scanned outside
 * quoted spans (`'..'` with `''` escapes, `".."` with `\"` escapes) and
 * outside `#` comments (`#` at start or after whitespace, outside quotes).
 */
function flowDepthDelta(valueText: string): number {
  let depth = 0;
  let quote: "'" | '"' | null = null;
  for (let i = 0; i < valueText.length; i += 1) {
    const ch = valueText[i];
    if (quote === "'") {
      if (ch === "'") {
        if (valueText[i + 1] === "'") {
          i += 1;
        } else {
          quote = null;
        }
      }
      continue;
    }
    if (quote === '"') {
      if (ch === '\\') {
        i += 1;
      } else if (ch === '"') {
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (ch === '#' && (i === 0 || /\s/.test(valueText[i - 1]))) {
      break;
    } else if (ch === '[' || ch === '{') {
      depth += 1;
    } else if (ch === ']' || ch === '}') {
      depth -= 1;
    }
  }
  return depth;
}

/**
 * Replace the value of one top-level frontmatter field, or append it.
 *
 * The replaced field's old value loses exactly its own lines: indented
 * lines, column-zero sequence items and flow continuations (tracked by
 * bracket depth outside quotes and comments, so a `]`/`}` closing a
 * multi-line flow value at column zero goes with it). Blank and
 * comment-only lines are held pending and dropped only when the next
 * substantive line still belongs to the value (interior blank/comment
 * inside a block); they survive byte-identical when the value has ended.
 * Every other line — comments, blanks, quoted or hyphenated keys, every
 * line after the old value — survives byte-identical.
 */
function upsertProgressionField(frontmatter: string, key: string, renderedValue: string): string {
  const lines = frontmatter.split('\n');
  const out: string[] = [];
  let replaced = false;
  let replacing = false;
  let depth = 0;
  let pending: string[] = [];
  for (const line of lines) {
    if (replacing) {
      const trimmed = line.trim();
      if (trimmed === '' || trimmed.startsWith('#')) {
        pending.push(line);
        continue;
      }
      const isSequenceItem = /^-(?:[ \t]|$)/.test(line);
      const isContinuation = /^\s+\S/.test(line) || isSequenceItem || depth > 0;
      if (isContinuation) {
        pending = [];
        depth += flowDepthDelta(line);
        continue;
      }
      for (const p of pending) {
        out.push(p);
      }
      pending = [];
      replacing = false;
      depth = 0;
    }
    out.push(line);
    if (line.startsWith(`${key}:`)) {
      out[out.length - 1] = renderProgressionField(key, renderedValue);
      replaced = true;
      replacing = true;
      depth = flowDepthDelta(line.slice(key.length + 1));
    }
  }
  for (const p of pending) {
    out.push(p);
  }
  if (!replaced) {
    while (out.length > 0 && out[out.length - 1].trim() === '') {
      out.pop();
    }
    out.push(renderProgressionField(key, renderedValue));
  }
  return out.join('\n');
}

// Latest completed dispatch record for a blueprint phase, or null when no
// completed record exists. The handoff rides along so callers can derive a
// legacy record's declared roots for unproven reporting.
function latestCompletedPhaseRecord(
  state: HookStateData,
  blueprint: string,
  phase: string
): { record: SkillDispatch; handoff: ParsedHandoff } | null {
  let latest: { record: SkillDispatch; handoff: ParsedHandoff; openedAt: number } | null = null;
  for (const record of Object.values(state.skill_dispatches ?? {})) {
    if (record.completed_at === undefined) {
      continue;
    }
    const handoff = blueprintHandoffForRecord(record);
    if (handoff && handoff.blueprint !== undefined && sameBlueprintIdentity(handoff.blueprint, blueprint) && handoff.phase === phase &&
        (latest === null || record.opened_at > latest.openedAt)) {
      latest = { record, handoff, openedAt: record.opened_at };
    }
  }
  return latest === null ? null : { record: latest.record, handoff: latest.handoff };
}

/**
 * Phase names retained at a leave: the slot the progression enters. A name
 * no slot declares retains nothing.
 */
function slotRetention(phases: ParsedPhase[], nextPhaseName: string): Set<string> {
  const slot = computePhaseSlots(phases).find((candidate) => candidate.phases.some((phase) => phase.name === nextPhaseName));
  return new Set((slot?.phases ?? []).map((phase) => phase.name));
}

/**
 * Stage a deleted dispatch record's commit evidence in held_files before the
 * record departs: frozen files as file entries, unproven roots as root
 * entries, all stamped with the caller's reason and commit key. replace:false
 * keeps the completion's own hold reasons where one already wrote. No git
 * call: commitSourcesFor reads only record and handoff fields and
 * loadGitConfig reads YAML.
 */
function stageDeletedDispatchFiles(
  state: HookStateData,
  record: SkillDispatch,
  handoff: ParsedHandoff,
  reason: string,
  commitKey: string
): void {
  if (!loadGitConfig().enabled) {
    return;
  }
  const sources = commitSourcesFor(record, resolveStepOutputs(handoff));
  const step = record.work_identity?.phase ?? handoff.phase!;
  const entries: HeldEntryInput[] = [];
  for (const file of sources.files) {
    entries.push({ path: file.path, kind: 'file', reason, step, skill: record.skill, commit_key: commitKey });
  }
  for (const unproven of sources.unproven) {
    for (const root of unproven.roots) {
      entries.push({ path: root, kind: 'root', reason, step, skill: record.skill, commit_key: commitKey });
    }
  }
  applyHeldFiles(state, entries, false);
}

/**
 * Delete the leaving walk's records and residue: every class attributed to a
 * declared walk phase outside the entered slot. Dispatch and attempt records
 * attribute through their handoff file; the other classes through their own
 * phase field, with residue acceptances also following their problem's
 * deletion. Runs inside the progression callback; returns the swept
 * records' declared roots.
 */

/**
 * The close-sweep predicates deleteBlueprintPhaseRecords and
 * collectClosingRoots share: sweeps names a phase inside the walk but outside
 * the entered slot's retention; attributed names a blueprint-mode handoff of
 * this walk whose phase sweeps.
 */
function closingSweep(blueprint: string, phases: ParsedPhase[], nextPhaseName: string): {
  sweeps: (phase: string | undefined) => boolean;
  attributed: (handoff: ParsedHandoff | null) => boolean;
} {
  const walk = new Set(phases.map((phase) => phase.name));
  const keep = slotRetention(phases, nextPhaseName);
  const sweeps = (phase: string | undefined): boolean => phase !== undefined && walk.has(phase) && !keep.has(phase);
  const attributed = (handoff: ParsedHandoff | null): boolean =>
    handoff !== null
    && handoff.mode === 'blueprint'
    && handoff.blueprint !== undefined
    && sameBlueprintIdentity(handoff.blueprint, blueprint)
    && sweeps(handoff.phase);
  return { sweeps, attributed };
}

// One swept record's declared root: outputs.deliverable_dir. Item paths
// are step-commit candidacy, never sweep roots; a handoff with no declared
// directory contributes no roots. Route-declared written paths commit
// through the frozen candidacy list (the admission baseline records them),
// never the sweep, so conditional outputs stay unclaimed.
function closingRecordRoots(_record: SkillDispatch, handoff: ParsedHandoff): string[] {
  const dir = handoff.outputs?.deliverable_dir;
  return typeof dir === 'string' && dir.trim() !== '' ? [dir] : [];
}

export function deleteBlueprintPhaseRecords(
  state: HookStateData,
  blueprint: string,
  phases: ParsedPhase[],
  nextPhaseName: string,
  opts?: { sweepDeferred?: boolean }
): string[] {
  const { sweeps, attributed } = closingSweep(blueprint, phases, nextPhaseName);

  const records = state.skill_dispatches ?? {};
  const roots: string[] = [];
  for (const [key, record] of Object.entries(records)) {
    const handoff = blueprintHandoffForRecord(record);
    if (handoff === null || !attributed(handoff)) continue;
    roots.push(...closingRecordRoots(record, handoff));
    delete records[key];
  }
  if (Object.keys(records).length === 0) {
    delete state.skill_dispatches;
  }
  const attempts = state.attempt_records ?? {};
  for (const [key, attempt] of Object.entries(attempts)) {
    // Failed attempts outlive their phase's close: they are the attempt
    // history later supersession and audit checks read.
    if (attempt.failure_evidence !== undefined) continue;
    if (attributed(parseHandoffFile(attempt.handoff_path)?.handoff ?? null)) {
      delete attempts[key];
    }
  }
  if (Object.keys(attempts).length === 0) {
    delete state.attempt_records;
  }
  const problems = state.triage_problems ?? {};
  for (const [id, problem] of Object.entries(problems)) {
    if (sweeps(problem.phase)) {
      delete problems[id];
    }
  }
  const acceptances = state.residue_acceptances ?? {};
  for (const [id, acceptance] of Object.entries(acceptances)) {
    if (sweeps(acceptance.phase) || problems[acceptance.problem_id] === undefined) {
      delete acceptances[id];
    }
  }
  const breaks = state.hard_breaks ?? {};
  for (const [key, fact] of Object.entries(breaks)) {
    if (sweeps(fact.phase)) {
      delete breaks[key];
    }
  }
  const failures = state.effort_failures ?? {};
  for (const [key, failure] of Object.entries(failures)) {
    if (sweeps(failure.phase)) {
      delete failures[key];
    }
  }
  // deferral-unit-supersede D4: only advance-phase.ts opts in. Its close
  // refuses over any unproven deferral before reaching the sweep, so a
  // deferral deleted here was proven or never blocking; hook-driven advances
  // can outrun a still-live unverified-effort obligation and must not sweep.
  if (opts?.sweepDeferred === true) {
    const deferred = state.deferred_progressions ?? {};
    for (const [key, entry] of Object.entries(deferred)) {
      if (entry.handoff_path === null) continue;
      if (attributed(parseHandoffFile(entry.handoff_path)?.handoff ?? null)) {
        delete deferred[key];
      }
    }
    if (state.deferred_progressions && Object.keys(state.deferred_progressions).length === 0) {
      delete state.deferred_progressions;
    }
  }
  const gates = state.pending_verification_gates ?? {};
  for (const [key, gate] of Object.entries(gates)) {
    if (sweeps(gate.phase)) {
      delete gates[key];
    }
  }
  const runs = state.gate_runs ?? {};
  for (const [key, run] of Object.entries(runs)) {
    if (sweeps(run.phase)) {
      delete runs[key];
    }
  }
  if (state.pending_verification_gate && sweeps(state.pending_verification_gate.phase)) {
    delete state.pending_verification_gate;
  }
  return normalizeDeclared(roots);
}

/**
 * Declared roots of the dispatch records a phase close would sweep, under the
 * same predicate deleteBlueprintPhaseRecords deletes by — nothing removed.
 * Callers reaching 'completed' use it because the records stay for the walk
 * receipt.
 */
export function collectClosingRoots(
  state: HookStateData,
  blueprint: string,
  phases: ParsedPhase[],
  nextPhaseName: string
): string[] {
  const { attributed } = closingSweep(blueprint, phases, nextPhaseName);
  const roots: string[] = [];
  for (const record of Object.values(state.skill_dispatches ?? {})) {
    const handoff = blueprintHandoffForRecord(record);
    if (handoff === null || !attributed(handoff)) continue;
    roots.push(...closingRecordRoots(record, handoff));
  }
  return normalizeDeclared(roots);
}

/** The missing-time stop, shared by every checked progression caller. */
export function missingEntryTimeStop(snapshot: WorkspaceStateSnapshot): Extract<CheckedAdvanceResult, { status: 'missing-entry-time' }> {
  return {
    status: 'missing-entry-time',
    message: `State file ${snapshot.path} is in blueprint mode without a finite phase_entered_at; run .claude/workflow/scripts/reconcile-phase.ts to realign the saved phase and start a fresh entry`
  };
}

/**
 * Checked advance: advances only when the expected `from` phase is a member
 * of the current slot, writing current_phase_index and a fresh
 * phase_entered_at (Date.now()) in one frontmatter rewrite. Advances from
 * the current slot to the first index of the next slot, else 'completed'.
 *
 * Runs only inside withProgression; returns the state.md write as a deferred
 * transform so the callback can fold in further writes before the single
 * rewrite.
 */
export function advanceFromChecked(
  from: string,
  phases: ParsedPhase[],
  snapshot: WorkspaceStateSnapshot,
  content: string
): CheckedAdvanceResult {
  if (snapshot.mode === 'blueprint' && snapshot.phaseEnteredAt === null) {
    return missingEntryTimeStop(snapshot);
  }
  if (snapshot.currentPhaseIndex === null || !snapshot.phase || snapshot.currentPhaseIndex >= phases.length) {
    return { status: 'noop' };
  }
  const slots = computePhaseSlots(phases);
  const currentSlot = getSlotForPhaseIndex(slots, snapshot.currentPhaseIndex);
  if (!currentSlot || !currentSlot.phases.some((phase) => phase.name === from)) {
    return { status: 'noop' };
  }

  const nextSlot = slots.find((slot) => slot.index === currentSlot.index + 1);
  const nextIdx = nextSlot ? Math.min(...nextSlot.phaseIndices) : phases.length;
  const nextPhase = nextIdx < phases.length ? phases[nextIdx].name : 'completed';
  const enteredAt = Date.now();

  return {
    status: 'advanced',
    from,
    to: nextPhase,
    enteredAt,
    write: (c: string) => rewriteFrontmatter(c, (frontmatter) => {
      let rewritten = upsertProgressionField(frontmatter, 'current_phase_index', String(nextIdx));
      rewritten = upsertProgressionField(rewritten, 'phase', String(nextPhase));
      rewritten = upsertProgressionField(rewritten, 'active_skill', '');
      return upsertProgressionField(rewritten, 'phase_entered_at', String(enteredAt));
    })
  };
}

function yamlScalar(value: string): string {
  return JSON.stringify(value);
}

function renderBlueprintBindings(bindings: Record<string, string>): string {
  const entries = Object.entries(bindings);
  if (entries.length === 0) {
    return '{}';
  }
  return `\n${entries.map(([key, value]) => `  ${key}: ${yamlScalar(value)}`).join('\n')}`;
}

/**
 * Checked blueprint entry names each unfinished blueprint-mode record that
 * blocks entry. An unfinished record passes this check when its handoff names
 * the leaving blueprint and the saved phase is 'completed'. The function
 * writes the leaving walk's receipt before deleting the blueprint-mode records
 * and their deferrals. A failed receipt write refuses with no state mutation.
 * Entry clears checkpoint_gate and requests one state.md rewrite with the
 * admin-select-blueprint step 5 fields plus blueprint_bindings, index 0 or the
 * declared entry phase's index, a fresh phase_entered_at, and the
 * pending-checkpoint body lines cleared.
 *
 * Runs only inside withProgression.
 */
export function enterBlueprintChecked(
  state: HookStateData,
  snapshot: WorkspaceStateSnapshot,
  content: string,
  input: BlueprintEntryInput
): ProgressionOutcome<BlueprintEntryResult> {
  const refuse = (message: string): ProgressionOutcome<BlueprintEntryResult> => ({
    result: { status: 'refused', message },
    write: null
  });

  const entry = resolveBlueprintEntryIndex(input.blueprint, input.atPhase);
  if (entry.status === 'unavailable') {
    return refuse(`BLUEPRINT_UNAVAILABLE: could not read phases for blueprint "${input.blueprint}"`);
  }
  const declaredBindings = parseBlueprintBindings(input.blueprint);

  const providedKeys = Object.keys(input.bindings);
  const invalidBindings = [
    ...declaredBindings.filter((key) => !(key in input.bindings)),
    ...providedKeys.filter((key) => !declaredBindings.includes(key))
  ];
  if (invalidBindings.length > 0) {
    return refuse(`BLUEPRINT_BINDING_INVALID: blueprint "${input.blueprint}" binding mismatch (${invalidBindings.join(', ')})`);
  }

  const projectBindingKey = parseBlueprintProjectBinding(input.blueprint);
  if (projectBindingKey !== null) {
    const projectValue: unknown = input.bindings[projectBindingKey];
    if (typeof projectValue !== 'string' || !PROJECT_BINDING_VALUE_PATTERN.test(projectValue)) {
      return refuse(`BLUEPRINT_BINDING_INVALID: blueprint "${input.blueprint}" project binding "${projectBindingKey}" has an invalid value ${JSON.stringify(projectValue)}`);
    }
  }

  if (entry.status === 'undeclared') {
    return refuse(`ENTRY_PHASE_NOT_DECLARED: "${input.atPhase}" is not a declared entry phase of blueprint "${input.blueprint}"`);
  }
  if (entry.status === 'absent') {
    return refuse(`BLUEPRINT_UNAVAILABLE: declared entry phase "${input.atPhase}" is absent from blueprint "${input.blueprint}" phases`);
  }

  const records = state.skill_dispatches || {};
  const unfinishedKeys = Object.entries(records)
    .filter(([, record]) => {
      const handoff = blueprintHandoffForRecord(record);
      if (handoff === null || record.completed_at !== undefined) return false;
      // A completed walk's own unfinished records are receipt evidence swept
      // below: the same identity check deleteBlueprintPhaseRecords applies,
      // gated on the leaving walk's saved phase so mid-walk entry still
      // refuses every unfinished blueprint-mode record.
      if (snapshot.phase === 'completed'
        && handoff.blueprint !== undefined
        && snapshot.blueprint !== null
        && sameBlueprintIdentity(handoff.blueprint, snapshot.blueprint)) {
        return false;
      }
      return true;
    })
    .map(([key]) => key);
  if (unfinishedKeys.length > 0) {
    return refuse(`Unfinished blueprint-mode records remain open: ${unfinishedKeys.join(', ')}`);
  }

  // Write the leaving walk's receipt before any record deletion: a failed
  // write refuses with zero hook-state mutation (mutateHookStateStrict
  // persists whatever this callback leaves behind).
  const receipt = buildWalkReceipt(state, snapshot);
  let receiptPath: string | null = null;
  if (receipt !== null) {
    const firstOpenedAt = Math.min(...receipt.dispatches.map((dispatch) => dispatch.opened_at));
    receiptPath = walkReceiptPath(
      path.dirname(snapshot.path),
      receipt.blueprint,
      receipt.bindings,
      firstOpenedAt
    );
    try {
      fs.mkdirSync(path.dirname(receiptPath), { recursive: true });
      fs.writeFileSync(receiptPath, `${JSON.stringify(receipt, null, 2)}
`);
    } catch (error) {
      return refuse(`WALK_RECEIPT_WRITE_FAILED: could not write walk receipt ${receiptPath}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const deletedDispatchIds: string[] = [];
  for (const key of Object.keys(records)) {
    if (blueprintHandoffForRecord(records[key]) !== null) {
      deletedDispatchIds.push(records[key].session_id + ':' + (records[key].tool_use_id ?? records[key].window_key));
      delete records[key];
    }
  }
  if (state.skill_dispatches && Object.keys(state.skill_dispatches).length === 0) {
    delete state.skill_dispatches;
  }
  // A deleted record leaves no deferral behind: the producer key is the
  // dispatch id putDeferredProgression writes, not a handoff-phase attribute.
  const deferred = state.deferred_progressions ?? {};
  for (const dispatchId of deletedDispatchIds) {
    delete deferred[dispatchId];
  }
  if (state.deferred_progressions && Object.keys(state.deferred_progressions).length === 0) {
    delete state.deferred_progressions;
  }
  delete state.checkpoint_gate;
  const entryPhase = entry.phase;
  const enteredAt = Date.now();
  const armed = armManualCheckpointGateForPhase(
    state,
    input.blueprint,
    entry.phase,
    entry.phaseIndex,
    enteredAt
  );
  const bindingsRendered = renderBlueprintBindings(input.bindings);
  const managedFields: Array<[string, string]> = [
    ['_schema_version', '"1.1.1"'],
    ['_created_with', '"tamdoma-framework/1.0.0"'],
    ['mode', 'blueprint'],
    ['blueprint', input.blueprint],
    ['workflow_state', 'ready'],
    ['resume_state_path', 'null'],
    ['phase', entryPhase.name],
    ['current_phase_index', String(entry.phaseIndex)],
    ['phase_entered_at', String(enteredAt)],
    ['blueprint_bindings', bindingsRendered],
    ['active_agent', 'null'],
    ['active_skill', 'null'],
    ['blocked', 'false'],
    ['last_updated', new Date(enteredAt).toISOString()],
    ['selected_extension_ids', '[]'],
    ['extension_selection_log', '[]'],
    ['selected_artifact_path', 'null'],
    ['selected_artifact_hash', 'null'],
    ['selection_log', '[]']
  ];

  return {
    result: { status: 'entered', blueprint: input.blueprint, phase: entry.phase.name, phaseIndex: entry.phaseIndex, enteredAt, receiptPath },
    write: (c: string) => {
      const split = splitFrontmatter(c);
      const frontmatter = split
        ? managedFields.reduce((fm, [key, value]) => upsertProgressionField(fm, key, value), split.frontmatter)
        : managedFields.map(([key, value]) => renderProgressionField(key, value)).join('\n');
      const body = split ? split.body : `\n${c}`;
      const rewritten = `---\n${frontmatter}\n---${body}`;
      return armed
        ? applyPendingCheckpointToStateContent(rewritten, armed)
        : clearPendingCheckpointFromStateContent(rewritten);
    }
  };
}

// ============================================================================
// CHECKED PHASE RECONCILE (stale tuple repair)
// ============================================================================

/**
 * Checked reconcile of a stale phase tuple: resolves the saved phase name to
 * its index in the effective sequence and writes current_phase_index (plus a
 * fresh phase_entered_at when the saved one is absent) in one transition.
 * Live references remap by their own name: checkpoint_gate.phaseIndex and
 * checkpoint_gate.phase_entered_at, cohort_tracker.slotIndex (a tracker no
 * slot covers is dropped). History stays untouched: checkpoint_outcomes keys
 * embed the old index and dispatch records are never rewritten or deleted.
 *
 * Every refusal runs before the first mutation, so a refusal writes nothing.
 * Runs only inside withProgression.
 */
export function reconcileChecked(
  state: HookStateData,
  snapshot: WorkspaceStateSnapshot,
  content: string
): ProgressionOutcome<ReconcilePhaseResult> {
  const refuse = (message: string): ProgressionOutcome<ReconcilePhaseResult> => ({
    result: { status: 'refused', message },
    write: null
  });
  const indicesOf = (name: string, phases: ParsedPhase[]): number[] => phases
    .map((phase, index) => (phase.name === name ? index : -1))
    .filter((index) => index >= 0);

  const resolution = parseEffectivePhases(snapshot);
  if (resolution.status !== 'resolved') {
    return { result: resolution, write: null };
  }
  const phases = resolution.phases;
  const blueprint = resolution.blueprint;
  const candidates = phases.map((phase) => phase.name);

  const savedPhase = snapshot.phase;
  if (savedPhase === null || savedPhase === '') {
    return refuse(`State file ${snapshot.path} names no phase to reconcile (candidates: ${candidates.join(', ')}); run .claude/workflow/scripts/enter-blueprint.ts to enter a phase`);
  }
  const matches = indicesOf(savedPhase, phases);
  if (matches.length === 0) {
    return refuse(`saved phase "${savedPhase}" is absent from the effective ${blueprint} sequence (candidates: ${candidates.join(', ')}); re-enter with .claude/workflow/scripts/enter-blueprint.ts --at <phase>`);
  }
  if (matches.length > 1) {
    return refuse(`saved phase "${savedPhase}" is ambiguous in the effective ${blueprint} sequence: it appears at indices ${matches.join(', ')} (candidates: ${candidates.join(', ')})`);
  }
  const phaseIndex = matches[0];
  const freshEntry = snapshot.phaseEnteredAt === null;
  const enteredAt = snapshot.phaseEnteredAt === null ? Date.now() : snapshot.phaseEnteredAt;

  if (freshEntry) {
    const unfinished = Object.entries(state.skill_dispatches ?? {})
      .filter(([, record]) => {
        const handoff = blueprintHandoffForRecord(record);
        return handoff !== null && handoff.blueprint !== undefined && sameBlueprintIdentity(handoff.blueprint, blueprint) &&
          handoff.phase === savedPhase && record.completed_at === undefined;
      })
      .map(([key]) => key);
    if (unfinished.length > 0) {
      return refuse(`fresh entry for phase "${savedPhase}" refused: unfinished blueprint-mode records remain open: ${unfinished.join(', ')}`);
    }
  }

  // Live references resolve by name before anything is mutated.
  const liveGate = state.checkpoint_gate;
  const gateIndices = liveGate && liveGate.blueprint === blueprint
    ? indicesOf(liveGate.phase, phases)
    : null;
  if (liveGate && gateIndices !== null && gateIndices.length !== 1) {
    return refuse(`checkpoint gate ${liveGate.blueprint}:${liveGate.phaseIndex}:${liveGate.phase} names a phase ${gateIndices.length === 0 ? 'absent from' : 'held twice by'} the effective sequence; resolve or re-enter the gate first`);
  }
  const tracker = state.cohort_tracker;
  const trackerSlot = tracker === undefined || tracker === null
    ? undefined
    : computePhaseSlots(phases).find((slot) =>
        tracker.phases.every((name) => slot.phases.some((phase) => phase.name === name)));

  const changes: string[] = [];
  if (snapshot.currentPhaseIndex !== phaseIndex) {
    changes.push(`phase ${savedPhase}: current_phase_index ${snapshot.currentPhaseIndex ?? 'unset'} -> ${phaseIndex}`);
  }
  if (freshEntry) {
    changes.push(`phase ${savedPhase}: phase_entered_at ${enteredAt}`);
  }
  if (liveGate && gateIndices !== null && gateIndices.length === 1) {
    if (liveGate.phaseIndex !== gateIndices[0]) {
      changes.push(`checkpoint_gate.phaseIndex ${liveGate.phaseIndex} -> ${gateIndices[0]}`);
      liveGate.phaseIndex = gateIndices[0];
    }
    if (liveGate.phase === savedPhase && liveGate.phase_entered_at !== enteredAt) {
      changes.push(`checkpoint_gate.phase_entered_at ${liveGate.phase_entered_at ?? 'unbound'} -> ${enteredAt}`);
      liveGate.phase_entered_at = enteredAt;
    }
  }
  if (tracker !== undefined && tracker !== null) {
    if (trackerSlot === undefined) {
      changes.push(`cohort_tracker dropped: no slot covers ${tracker.phases.join(', ')}`);
      delete state.cohort_tracker;
    } else if (freshEntry && tracker.blueprint === blueprint && trackerSlot.phaseIndices.includes(phaseIndex)) {
      changes.push('cohort_tracker cleared for fresh entry');
      delete state.cohort_tracker;
    } else if (tracker.slotIndex !== trackerSlot.index) {
      changes.push(`cohort_tracker.slotIndex ${tracker.slotIndex} -> ${trackerSlot.index}`);
      tracker.slotIndex = trackerSlot.index;
    }
  }
  const armed = state.checkpoint_gate === undefined
    ? armManualCheckpointGateForPhase(state, blueprint, phases[phaseIndex], phaseIndex, enteredAt)
    : null;
  if (armed !== null) {
    changes.push(`armed manual checkpoint gate for phase ${armed.phase} at index ${armed.phaseIndex}`);
  }

  if (changes.length === 0) {
    return { result: { status: 'noop' }, write: null };
  }

  return {
    result: { status: 'realigned', changes, freshEntry, armed: armed === null ? null : armed.phase },
    write: (c: string) => {
      const rewritten = rewriteFrontmatter(c, (frontmatter) => {
        const withIndex = upsertProgressionField(frontmatter, 'current_phase_index', String(phaseIndex));
        return freshEntry
          ? upsertProgressionField(withIndex, 'phase_entered_at', String(enteredAt))
          : withIndex;
      });
      if (rewritten === null) return null;
      return armed === null ? rewritten : applyPendingCheckpointToStateContent(rewritten, armed);
    }
  };
}

// ============================================================================
// CHECKED PHASE REWIND (walk-rewind)
// ============================================================================

/**
 * Checked rewind to an earlier phase of the active blueprint walk. Moves the
 * saved tuple back to the target with a fresh phase_entered_at, prunes every
 * record class attributed to phases at or after the target (dispatch and
 * attempt records by handoff attribution, the rest by their own phase
 * field), clears checkpoint_gate, and re-arms the manual checkpoint gate
 * when the target is a manual checkpoint phase.
 *
 * Every refusal runs before the first mutation, so a refusal writes nothing.
 * Runs only inside withProgression.
 */
export function rewindChecked(
  state: HookStateData,
  snapshot: WorkspaceStateSnapshot,
  content: string,
  targetPhase: string
): ProgressionOutcome<RewindResult> {
  const refuse = (message: string): ProgressionOutcome<RewindResult> => ({
    result: { status: 'refused', message },
    write: null
  });
  const indicesOf = (name: string, phaseList: ParsedPhase[]): number[] => phaseList
    .map((phase, index) => (phase.name === name ? index : -1))
    .filter((index) => index >= 0);

  const resolution = parseEffectivePhases(snapshot);
  if (resolution.status !== 'resolved') {
    return { result: resolution, write: null };
  }
  const phases = resolution.phases;
  const blueprint = resolution.blueprint;
  const candidates = phases.map((phase) => phase.name);

  const savedPhase = snapshot.phase;
  const savedIndex = snapshot.currentPhaseIndex;
  if (savedPhase === null || savedPhase === '' || savedIndex === null ||
      savedIndex < 0 || savedIndex >= phases.length) {
    return refuse(`State file ${snapshot.path} names no valid saved phase tuple (phase: ${savedPhase ?? 'unset'}, current_phase_index: ${savedIndex ?? 'unset'}) to rewind from; run .claude/workflow/scripts/enter-blueprint.ts to enter a phase`);
  }
  const indexedName = phases[savedIndex]?.name;
  if (indexedName !== savedPhase) {
    return refuse(`Saved phase "${savedPhase}" does not match current_phase_index ${savedIndex} (${indexedName ? '"' + indexedName + '"' : 'out of range'}) in blueprint ${blueprint}; run .claude/workflow/scripts/reconcile-phase.ts to realign the saved phase`);
  }

  const matches = indicesOf(targetPhase, phases);
  if (matches.length === 0) {
    return refuse(`rewind target "${targetPhase}" is absent from the effective ${blueprint} sequence (candidates: ${candidates.join(', ')})`);
  }
  if (matches.length > 1) {
    return refuse(`rewind target "${targetPhase}" is ambiguous in the effective ${blueprint} sequence: it appears at indices ${matches.join(', ')} (candidates: ${candidates.join(', ')})`);
  }
  const targetIndex = matches[0];
  if (targetIndex >= savedIndex) {
    return refuse(`rewind target "${targetPhase}" at index ${targetIndex} is not earlier than the current phase "${savedPhase}" at index ${savedIndex}`);
  }

  const unfinishedKeys = Object.entries(state.skill_dispatches ?? {})
    .filter(([, record]) => {
      const handoff = blueprintHandoffForRecord(record);
      return handoff !== null && handoff.blueprint !== undefined && sameBlueprintIdentity(handoff.blueprint, blueprint) &&
        record.completed_at === undefined;
    })
    .map(([key]) => key);
  if (unfinishedKeys.length > 0) {
    return refuse(`unfinished blueprint-mode records remain open: ${unfinishedKeys.join(', ')}`);
  }

  // An open blueprint_call frame this walk called must close before the walk
  // goes back: the callee is mid-excursion and the frame names the caller's
  // parked phase. The frame lives on the root sentinel, never the workspace
  // state file; a missing, unparseable, null, or foreign frame does not refuse.
  const sentinelPath = rootSpecPath('orchestrator', 'state.md');
  if (fs.existsSync(sentinelPath)) {
    const sentinel = extractFrontmatter(fs.readFileSync(sentinelPath, 'utf8'));
    const frame = sentinel !== null && !isFrontmatterError(sentinel) ? sentinel.blueprint_call : null;
    if (typeof frame === 'object' && frame !== null && !Array.isArray(frame)) {
      const call = frame as { caller_workspace?: unknown; caller_blueprint?: unknown; caller_phase?: unknown };
      if (call.caller_workspace === activeWorkspace() &&
          typeof call.caller_blueprint === 'string' &&
          sameBlueprintIdentity(call.caller_blueprint, blueprint)) {
        return refuse(`rewind refused: an open blueprint_call frame in ${sentinelPath} names this walk as caller (caller phase ${String(call.caller_phase ?? 'unknown')}); resolve the call or clear the frame first`);
      }
    }
  }

  // Past this point the transition mutates: every refusal is done.
  const targetSet = new Set(phases.slice(targetIndex).map((phase) => phase.name));
  const inTarget = (phase: string | undefined): boolean => phase !== undefined && targetSet.has(phase);
  const attributedToTarget = (handoff: ParsedHandoff | null): boolean =>
    handoff !== null
    && handoff.mode === 'blueprint'
    && handoff.blueprint !== undefined
    && sameBlueprintIdentity(handoff.blueprint, blueprint)
    && inTarget(handoff.phase);
  let pruned = 0;

  const records = state.skill_dispatches ?? {};
  for (const [key, record] of Object.entries(records)) {
    const handoff = blueprintHandoffForRecord(record);
    if (handoff === null || !attributedToTarget(handoff)) continue;
    stageDeletedDispatchFiles(state, record, handoff, 'commit pending at rewind', `rewind:${key}:${record.opened_at}`);
    delete records[key];
    pruned += 1;
  }
  if (Object.keys(records).length === 0) {
    delete state.skill_dispatches;
  }

  const attempts = state.attempt_records ?? {};
  for (const [key, attempt] of Object.entries(attempts)) {
    // Rewind drops the attempt history of pruned phases including failed
    // attempts: the forward path's failure_evidence retention does not apply
    // to a walk that is going back.
    if (attributedToTarget(parseHandoffFile(attempt.handoff_path)?.handoff ?? null)) {
      delete attempts[key];
      pruned += 1;
    }
  }
  if (Object.keys(attempts).length === 0) {
    delete state.attempt_records;
  }

  const deferred = state.deferred_progressions ?? {};
  for (const [key, entry] of Object.entries(deferred)) {
    if (entry.handoff_path === null) continue;
    if (attributedToTarget(parseHandoffFile(entry.handoff_path)?.handoff ?? null)) {
      delete deferred[key];
      pruned += 1;
    }
  }

  const problems = state.triage_problems ?? {};
  for (const [id, problem] of Object.entries(problems)) {
    if (inTarget(problem.phase)) {
      delete problems[id];
      pruned += 1;
    }
  }
  const acceptances = state.residue_acceptances ?? {};
  for (const [id, acceptance] of Object.entries(acceptances)) {
    if (inTarget(acceptance.phase) || problems[acceptance.problem_id] === undefined) {
      delete acceptances[id];
      pruned += 1;
    }
  }
  const breaks = state.hard_breaks ?? {};
  for (const [key, fact] of Object.entries(breaks)) {
    if (inTarget(fact.phase)) {
      delete breaks[key];
      pruned += 1;
    }
  }
  const failures = state.effort_failures ?? {};
  for (const [key, failure] of Object.entries(failures)) {
    if (inTarget(failure.phase)) {
      delete failures[key];
      pruned += 1;
    }
  }
  const gates = state.pending_verification_gates ?? {};
  for (const [key, gate] of Object.entries(gates)) {
    if (inTarget(gate.phase)) {
      delete gates[key];
      pruned += 1;
    }
  }
  const runs = state.gate_runs ?? {};
  for (const [key, run] of Object.entries(runs)) {
    if (inTarget(run.phase)) {
      delete runs[key];
      pruned += 1;
    }
  }
  if (state.pending_verification_gate && inTarget(state.pending_verification_gate.phase)) {
    delete state.pending_verification_gate;
    pruned += 1;
  }

  const outcomes = state.checkpoint_outcomes ?? {};
  for (const [key, outcome] of Object.entries(outcomes)) {
    if (sameBlueprintIdentity(outcome.blueprint, blueprint) &&
        outcome.phaseIndex >= targetIndex &&
        phases[outcome.phaseIndex]?.name === outcome.phase) {
      delete outcomes[key];
      pruned += 1;
    }
  }

  const tracker = state.cohort_tracker;
  if (tracker !== undefined && tracker !== null) {
    const slots = computePhaseSlots(phases);
    const coveringSlot = slots.find((slot) =>
      tracker.phases.every((name) => slot.phases.some((phase) => phase.name === name)));
    const targetSlot = getSlotForPhaseIndex(slots, targetIndex);
    if (coveringSlot !== undefined && targetSlot !== null && coveringSlot.index >= targetSlot.index) {
      delete state.cohort_tracker;
    }
  }

  delete state.checkpoint_gate;

  const enteredAt = Date.now();
  const armed = armManualCheckpointGateForPhase(state, blueprint, phases[targetIndex], targetIndex, enteredAt);

  return {
    result: { status: 'rewound', from: savedPhase, to: targetPhase, phaseIndex: targetIndex, enteredAt, pruned },
    write: (c: string) => {
      const rewritten = rewriteFrontmatter(c, (frontmatter) => {
        let next = upsertProgressionField(frontmatter, 'current_phase_index', String(targetIndex));
        next = upsertProgressionField(next, 'phase', String(targetPhase));
        next = upsertProgressionField(next, 'active_skill', '');
        return upsertProgressionField(next, 'phase_entered_at', String(enteredAt));
      });
      if (rewritten === null) return null;
      return armed
        ? applyPendingCheckpointToStateContent(rewritten, armed)
        : clearPendingCheckpointFromStateContent(rewritten);
    }
  };
}

// ============================================================================
// DETERMINISTIC PHASE ADVANCEMENT
// ============================================================================

/**
 * Advance state.md frontmatter to the next phase after completion.
 *
 * Idempotency: only advances if state.phase names a member of the current
 * slot; writes current_phase_index and a fresh phase_entered_at together.
 *
 * Called from:
 * - posttool hooks - non-checkpoint phases (pre-withProgression path)
 */
export function advancePhaseFromSnapshot(
  snapshot: WorkspaceStateSnapshot,
  phases: ParsedPhase[],
  content: string
): PhaseAdvanceResult {
  const result = advanceFromChecked(snapshot.phase || '', phases, snapshot, content);
  if (result.status === 'advanced' && result.write) {
    const newContent = result.write(content);
    if (newContent === null) return { status: 'noop' };
    fs.writeFileSync(snapshot.path, newContent, 'utf8');
  }
  return result;
}

export function advancePhase(): PhaseAdvanceResult {
  const statePath = getStateMdPath();
  if (!fs.existsSync(statePath)) {
    return { status: 'unavailable', reason: 'missing-state' };
  }
  const content = normalizeNewlines(fs.readFileSync(statePath, 'utf8'));
  const snapshot = parseWorkspaceStateSnapshot(content, statePath);
  if (!snapshot) {
    return { status: 'unavailable', reason: 'missing-state' };
  }
  const phaseResolution = parseEffectivePhases(snapshot);
  if (phaseResolution.status !== 'resolved') {
    return phaseResolution;
  }
  return advancePhaseFromSnapshot(snapshot, phaseResolution.phases, content);
}
