/**
 * SKILL COMPLETION (shared Skill dispatch completion path)
 *
 * Single claimed, idempotent completion path for Skill dispatches, shared by
 * the synchronous PostToolUse return, the forked worker's SubagentStop, and
 * pre-agent launch failures. The terminal block below the claim is extracted
 * verbatim from posttool-skill.ts: behavior for synchronous returns is
 * unchanged.
 *
 * Order: (1) claim the dispatch record (already claimed -> return); (2) close
 * the declared-output window; (3) terminal logic (log resolve, killed-run
 * report, residue/HALT/failed veto, verification
 * gates, verified completion, HALT record); (4) finalize completed_at and
 * queue one result notice line on the record, returned to the caller.
 * Terminal bookkeeping rides finalize: a blocked result captures the
 * attempt's terminal output snapshot, a passed result carries the units its
 * log marked done so a same-identity retry can own the pages it left.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { normalizeRepoRelative, repoRoot, resolveRepoPathField } from '../infrastructure/paths';
import { BATCH_SCRATCH_ROOT, normalizeBatchScratchDir } from '../infrastructure/path-security';
import { emit } from '../infrastructure/hook-logger';
import { matchHaltSignal } from '../infrastructure/halt-signal';
import { getSkillByName } from '../infrastructure/skill-registry';
import type { SkillInfo } from '../infrastructure/skill-registry';
import { readEffectivePhaseSnapshot, resolvePhaseActor } from '../infrastructure/phase-actor';
import type { EffectivePhasesResult } from '../infrastructure/phase-actor';
import {
  buildSignalOrigin,
  claimDispatch,
  clearMatchingEffortFailures,
  closeDeclaredOutputWindow,
  consumeGateRunSideEffects,
  finalizeDispatch,
  mutateHookStateStrict,
  recordDeclaredRoots,
  isSlotSkillName,
  listPendingVerificationGates,
  putDeferredProgression,
  readHookState,
  recordDispatchFailure,
  releaseSlotDispatch,
  replayCommand,
  resolveDispatchByWindowKey,
  resolveDispatchIdentity,
  setEffortFailure,
  setPendingVerificationGate,
  signalOriginRetired,
  takeDeferredProgressionsForRerun
} from '../infrastructure/hook-state';
import type { SignalOrigin, SkillDispatch } from '../infrastructure/hook-state';
import {
  bindingsFor,
  gateBindingMatches,
  gateRunCurrent,
  problemRecordContext,
  resolveDispatchRoute,
  resolveGateApplicability
} from '../infrastructure/verification-gates';
import type { ProblemRecordContext } from '../infrastructure/verification-gates';
import {
  appendEvidence,
  buildForkEvidence,
  buildInlineEvidence
} from '../infrastructure/effort-evidence';
import { checkContextDelivery } from '../infrastructure/context-delivery';
import { buildTriageProblems, checkerProblemId, clearLogLeftovers, gateFindingId, gateRunDrift, readTriageProblems, readResidueFreshness, recordHardBreak, residueDisposition, saveTriageProblems } from '../infrastructure/residue-triage';
import type { TriageBindings, TriageProblem } from '../infrastructure/residue-triage';
import type { FindingGate, GateAttempt, RecoveredChildProof, TriageBuildBinding } from '../infrastructure/hook-state-core';
import type { LogFacts } from '../infrastructure/log-facts';
import type {
  EffortEvidenceRecord,
  EffortObservationInput,
  EvidenceSource
} from '../infrastructure/effort-evidence';
import type { EvidenceStatus } from '../infrastructure/effort-guard';
import { evaluateVerificationDisposition, processProgression, analyzeToolOutput } from './posttool-core';
import type { DeliverableVerificationResult } from '../infrastructure/deliverable-verification';
import { isLeaseScoped } from '../infrastructure/session-lease';
import type { HeldLease } from '../infrastructure/session-lease';
import type { ProgressionContext, ProgressionLeaseScope, VerificationDisposition } from './posttool-core';
import { contextFromHandoff, readLogFacts, sidecarPathFor, UnresolvedLogFacts } from '../infrastructure/log-facts';
import { removeFrontmatter } from '../infrastructure/frontmatter-utils';
import { commitStepOutputs, freezeStepOutputs, resolveStepOutputs } from '../infrastructure/step-commit';
import { captureTerminalSnapshot, commitSourcesFor } from '../infrastructure/step-baseline';
import type { ParsedHandoff } from '../types';

// Untyped require: unit-outcomes sits under skills/_shared/scripts, outside
// the hooks tsconfig's checked set; a static import would pull that module's
// pending type errors into this program. Same precedent as
// validate-handoff-schema.ts and context-delivery.ts.
const { evaluateAttempt, isUnitDispatch, supersedeReviewedArtifacts } = require('../../skills/_shared/scripts/unit-outcomes') as {
  evaluateAttempt: (handoffPath: string, logPath: string | null) => Array<{ unit_id: string; disposition: string; evidence?: { missing?: string[]; outputs?: string[] } }>;
  isUnitDispatch: (handoff: Record<string, unknown> | null | undefined) => boolean;
  supersedeReviewedArtifacts: (manifestDir: string, preReview: ReadonlyMap<string, string>, review: { attempt_id: string; log_path: string }) => string[];
};

// Untyped require: active-set sits under skills/_shared/scripts, outside the
// hooks tsconfig's checked set (same precedent as unit-outcomes above).
const { readRetiredPathSet } = require('../../skills/_shared/scripts/active-set') as {
  readRetiredPathSet: (args?: { statePath?: string }) => Set<string>;
};

// Signal origin for this completion's writers, resolved once from the
// completing dispatch. The isRetired callback reads the retired set fresh
// inside each state mutation so a concurrent selection lands on one side.
export interface SignalOriginContext {
  origin: SignalOrigin | null;
  isRetired?: () => boolean;
}

function signalOriginContext(dispatch: SkillDispatch | null, handoff: ParsedHandoff | null, argsPath: string): SignalOriginContext {
  const origin = buildSignalOrigin(dispatch, handoff, argsPath);
  return origin === null
    ? { origin: null }
    : { origin, isRetired: () => signalOriginRetired(origin, readRetiredPathSet()) };
}

export interface CompleteDispatchContext {
  skillName: string;
  argsPath: string;
  handoff: ParsedHandoff | null;
  toolOutput?: string;
  terminalEvidence?: string;
  effortEvidence?: EffortObservationInput;
  expectedPin?: { model: string; effort: string };
  evidenceSource?: EvidenceSource;
  effortEvidenceSupersedes?: string | null;
  // Skill failure text supplied by posttool-failure-skill.ts, or by
  // posttool-taskstop-skill.ts for a stopped positional run; kept ahead of
  // every computed failure class.
  skillFailure?: string;
  // Admission time replayed by callers completing without a dispatch record
  // (deferred progression after effort verification). Live dispatches carry
  // their own opened_at; null leaves the checked completion unable to pass.
  opened_at?: number;
  // Transcript proofs for children a replay recovered without lifecycle
  // entries (pruned-child-replay): set by the recheck script only when the
  // re-judge reached a terminal verdict on child transcript proof, carried
  // onto the effort-evidence record this completion writes.
  recovered_children?: RecoveredChildProof[];
  // Set by the recheck script: the record's claim stands, no new effort
  // evidence is appended, and progression runs unscoped to a session lease
  // (the script holds the lease lock but owns no session lease).
  recheck?: boolean;
  // Retained gate-attempt identity for recordless completions (pending
  // inline entries and deferred progressions carry it); live dispatches
  // bind their own record triple instead.
  gateAttempt?: GateAttempt;
  // Set by recovery callers draining retained entries: names
  // effort-evidence-reconcile as the unrun recovery command.
  gateRecovery?: 'reconcile';
}

interface EffortCompletionEvidence {
  status: EvidenceStatus;
  reason: string | null;
  record_id: string;
  dispatchId: string;
  handoffPath: string | null;
  guarded: boolean;
}

export type CompletionFailureCode =
  | 'CONTEXT_DELIVERY_FAILED' | 'SKILL_FAILURE' | 'NO_LOG' | 'LOG_RESULT_FAILED'
  | 'LOG_RESIDUE' | 'LOG_FACTS_UNRESOLVED' | 'HALT' | 'STATUS_FAILED' | 'UNIT_OUTCOMES'
  | 'GATE_FAILED' | 'GATE_UNRUN' | 'VERIFICATION_FAILED' | 'PROGRESSION_BLOCKED' | 'EFFORT_UNVERIFIED' | 'EFFORT_MISMATCH';

export type CompletionResult =
  | { outcome: 'passed'; skill: string; log: string | null }
  | { outcome: 'blocked'; skill: string; code: CompletionFailureCode; file: string | null; field: string | null; detail: string; log: string | null };

function blockedResult(skill: string, code: CompletionFailureCode, file: string | null, field: string | null, detail: string, log: string | null): CompletionResult {
  return { outcome: 'blocked', skill, code, file, field, detail, log };
}

// Detail prints verbatim: a blocked line is marked by its outcome word, so
// the formatter changes nothing inside it (K3b).
export function formatCompletionNotice(result: CompletionResult): string {
  if (result.outcome === 'passed') {
    return `Skill ${result.skill} passed \u2014 log: ${result.log ?? 'none'}`;
  }
  return `Skill ${result.skill} blocked: ${result.code} \u2014 file: ${result.file ?? 'none'}, field: ${result.field ?? 'none'} \u2014 ${result.detail}. Log: ${result.log ?? 'none'}`;
}

interface LogFailure {
  code: 'LOG_RESULT_FAILED' | 'LOG_RESIDUE' | 'LOG_FACTS_UNRESOLVED' | 'HALT';
  field: string;
  evidence: string;
  detail: string;
}

export function completeDispatch(dispatch: SkillDispatch | null, ctx: CompleteDispatchContext, held?: HeldLease | null): string | null {
  const result = completeDispatchResult(dispatch, ctx, held);
  return result === null ? null : formatCompletionNotice(result);
}

export function completeDispatchResult(dispatch: null, ctx: CompleteDispatchContext, held?: HeldLease | null): CompletionResult;
export function completeDispatchResult(dispatch: SkillDispatch | null, ctx: CompleteDispatchContext, held?: HeldLease | null): CompletionResult | null;
export function completeDispatchResult(dispatch: SkillDispatch | null, ctx: CompleteDispatchContext, held?: HeldLease | null): CompletionResult | null {
  if (dispatch) {
    // The recheck path re-enters only a claimed record; every other caller
    // must win the claim.
    if (ctx.recheck === true ? dispatch.claimed_at === undefined : !claimDispatch(dispatch.window_key)) {
      return null;
    }
  }

  let { skillName, argsPath, handoff } = ctx;
  skillName = resolveDispatchIdentity(dispatch?.skill || skillName, handoff ?? dispatch?.handoff_path ?? null);
  const originCtx = signalOriginContext(dispatch, handoff, argsPath);
  const toolOutput = ctx.toolOutput;
  const evidence = toolOutput ?? ctx.terminalEvidence;
  const openedAt = dispatch?.opened_at ?? ctx.opened_at ?? null;
  // A recheck replays the claim unscoped; it still rebuilds effort evidence
  // whenever the replay supplies an observation input, so a deferral or a
  // killed run re-verifies the worker transcript instead of skipping effort.
  const effort = dispatch && (ctx.recheck !== true || ctx.effortEvidence !== undefined) ? recordEffortEvidence(dispatch, ctx, skillName, originCtx) : null;

  const skill = getSkillByName(skillName);
  const isHandoffSkill = skill?.argumentKind === 'handoff';
  const isPositionalSkill: boolean = skill?.argumentKind === 'positional';
  const currentPhase = typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode';
  // The attempt this completion consumes: a live record's own triple, else
  // the retained identity a recordless caller carries; null means no run
  // can bind (unknowns still record, side effects skip).
  const gateAttempt: GateAttempt | null = dispatch !== null
    ? { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at }
    : ctx.gateAttempt ?? null;
  // Every unrun/skipped notice names the same executable recovery.
  const recoveryCommand = gateRecoveryCommand({
    dispatch,
    gateAttempt,
    gateRecovery: ctx.gateRecovery,
    skillName,
    step: currentPhase !== 'direct-mode' ? currentPhase : skillName
  });

  if (isHandoffSkill) closeSkillDeclaredOutputWindow(dispatch ? dispatch.window_key : argsPath);

  // A forked handoff run must have received its paged context whole: the
  // check reads the child's first prompt from the transcript the completer
  // carries (fork evidence is the only carrier of transcriptPath, so the
  // sync path and agent-less calls never reach it). A failed verdict or a
  // thrown check records deliveryEvidence and skips gates plus progression
  // like the other failure classes; it never becomes a pass.
  let deliveryEvidence: string | null = null;
  if (dispatch !== null && isHandoffSkill && ctx.effortEvidence?.kind === 'fork') {
    try {
      const verdict = checkContextDelivery({
        transcriptPath: ctx.effortEvidence.transcriptPath,
        agentId: ctx.effortEvidence.agentId ?? dispatch.agent_id ?? null
      });
      if (verdict.status === 'fail') deliveryEvidence = verdict.evidence;
    } catch (error) {
      deliveryEvidence = `context-delivery check-error (${(error as Error).message})`;
    }
    if (deliveryEvidence !== null) {
      recordHardBreak('context-delivery', {
        category: 'context-delivery-failure',
        detail: deliveryEvidence,
        phase: typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode',
        dispatch: dispatch.window_key
      });
    }
  }

  // One ordered outcome evaluator; each failure class records
  // failure_evidence via recordDispatchFailure and skips gates plus
  // progression:
  //   0. failed context delivery (forked runs) or Skill failure text
  //   1. missing log (killed run)
  //   2. residue coverage, HALT:, or status: failed (a HALT: line
  //      outranks residue coverage; triage filing is unchanged)
  //   3. failed verification gate
  const resolvedLogPath = resolveSkillLogPath(handoff, isPositionalSkill ? evidence : toolOutput);
  const existingLogPath = resolveExistingSkillLogPath(resolvedLogPath, handoff);
  // halt-record (criterion 1): a log this completion cannot prove was
  // written in the current run is evidence of nothing — never of success
  // and never of failure. A retry over a read-only prior log would
  // otherwise read the earlier attempt's DONE as its pass, the earlier
  // attempt's halt as its block, and the earlier attempt's unit outcomes
  // as current dispositions. The reference is the live dispatch's own
  // opened_at or the admission time a recordless caller retained; without
  // either, no file can be proven this run's product and the completion
  // can never pass off one.
  const unprovenLog = existingLogPath !== null && (openedAt === null || isStaleLog(existingLogPath, openedAt));
  const logPath = unprovenLog ? null : existingLogPath;
  const unprovenLogEvidence = unprovenLog
    ? openedAt === null
      ? `NO_LOG: log at ${existingLogPath} cannot be verified as this run's (no admission time)`
      : `NO_LOG: log at ${existingLogPath} predates this run`
    : null;
  // Unit outcomes evaluate off the resolved log before the failure classes
  // below: a killed run (missing log) still records every dispatched unit
  // unresolved, and an evaluator error joins failure_evidence without
  // reordering the classes.
  // A throw or a non-complete unit is evidence, never a hard break: the
  // verdict blocks on UNIT_OUTCOMES below and the blocked record stays
  // replayable, so recheck or a re-dispatch closes the same attempt.
  const unitOutcomeEvidence: string[] = [];
  let unitOutcomes: Array<{ unit_id: string; disposition: string; evidence?: { missing?: string[]; outputs?: string[] } }> = [];
  if (isHandoffSkill && isUnitDispatch(handoff)) {
    try {
      unitOutcomes = evaluateAttempt(argsPath, logPath);
    } catch (error) {
      unitOutcomeEvidence.push('unit-outcomes eval error: ' + (error instanceof Error ? error.message : String(error)));
    }
  }
  const declaredLogPath = typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null;
  // halt-record rounds 4-5: the terminal signal is read before the
  // missing-log ruling because a run can halt and still lose its log — a
  // retry over a read-only prior log is exactly that shape. Both facts
  // survive: the record keeps the NO_LOG evidence with its recheck recovery
  // (readers key on the prefix), while the notice surfaces the halt the
  // operator must act on, never collapsing one fact into the other.
  const signal = typeof evidence === 'string' ? matchHaltSignal(evidence) : null;
  // A recordless handoff can reconcile gates by its retained selector while
  // the file stays unavailable as evidence for completion.
  const reconcileRecordlessGates = isHandoffSkill && existingLogPath !== null && openedAt === null && gateAttempt !== null;
  if (!logPath && !reconcileRecordlessGates && (resolvedLogPath || declaredLogPath !== null)) {
    // Terminal return with no log on disk: the worker was killed. Report both
    // candidate paths and skip gates and progression — there is nothing to
    // verify or advance.
    // halt-record (Q1.3): a returned-without-log run records NO_LOG; "killed
    // run" stays only for dead-session closes. The diagnostic paths keep
    // riding the record behind the fixed prefix.
    const killedEvidence = unprovenLogEvidence
      ?? `NO_LOG: returned without its log (resolved ${resolvedLogPath ?? 'none'}, declared ${declaredLogPath ?? 'none'})`;
    recordUnattributedFailureProblem(dispatch, deliveryEvidence ?? ctx.skillFailure ?? killedEvidence, currentPhase);
    recordDispatchSkillFailure(dispatch, deliveryEvidence ?? ctx.skillFailure ?? killedEvidence, deliveryEvidence === null);
    if (skill) {
      try {
        recordSkippedUnknowns(skill, skillName, handoff, currentPhase, dispatch?.window_key ?? null, 'NO_LOG: returned without its log', recoveryCommand, gateAttempt);
      } catch (error) {
        emit('WARN', 'triage-record', `Skipped-check triage record failed: ${(error as Error).message}`, { skill: skillName });
      }
    }
    clearKilledSkillRun(resolvedLogPath, handoff);
    return finalizeDispatchRecord(dispatch, deliveryEvidence !== null
      ? blockedResult(skillName, 'CONTEXT_DELIVERY_FAILED', null, null, deliveryEvidence, null)
      : ctx.skillFailure !== undefined
        ? blockedResult(skillName, 'SKILL_FAILURE', null, null, ctx.skillFailure, null)
        : signal !== null && signal.kind === 'halt'
          ? (() => {
              const missingInputs = recordSkillHalt(typeof evidence === 'string' ? evidence : undefined, skillName);
              return blockedResult(skillName, 'HALT', missingInputs === null || argsPath === '' ? null : argsPath, missingInputs === null ? null : missingInputs.join(', '), signal.line, null);
            })()
          : blockedResult(skillName, 'NO_LOG', declaredLogPath ?? resolvedLogPath, 'outputs.log_path', killedEvidence, null));
  }

  // A residue log (coverage: residue) means the run did not finish its
  // route; an unresolved-facts read, a HALT, or a status: failed signal means
  // the same. Verification gates run only when neither veto fired, then a
  // failed gate records the third failure class. A HALT: line outranks
  // residue coverage in the reported code and failure evidence, since it
  // names the operator action; the residue still files as triage problems.
  let logFailure: LogFailure | null = null;
  // Units the log's own facts mark done; stamped on the record only when the
  // completion passes, where a retry's page-transfer coverage reads them.
  let doneUnits: string[] = [];
  // An accepted-and-current residue excuses this attempt's LOG_RESIDUE: the
  // log stays the evidence, gates still run, and the close proceeds.
  let residueExcused = false;
  if (logPath !== null) {
    try {
      const facts = readLogFacts(logPath, handoff ? contextFromHandoff(handoff, skillName) : null);
      doneUnits = facts.units.filter((unit) => unit.result === 'done').map((unit) => unit.unit_id);
      // Every unit the log marks done whose returned outcome is not complete
      // joins the failure evidence with the missing entries the evaluator
      // recorded; a unit the log does not claim done carries no defect.
      for (const outcome of unitOutcomes) {
        if (!doneUnits.includes(outcome.unit_id) || outcome.disposition === 'complete') continue;
        const missing = outcome.evidence?.missing ?? [];
        unitOutcomeEvidence.push(
          `unit ${outcome.unit_id} not complete (${outcome.disposition}): missing ${missing.length > 0 ? missing.join('; ') : 'no missing entries recorded'}`,
        );
      }
      // halt-record: a FAILED log carrying the halt fact surfaces the halt
      // itself — the code the operator needs travels in the detail — instead
      // of the generic LOG_RESULT_FAILED wording. FAILED without the fact
      // keeps the generic leg.
      logFailure = facts.outcome === 'FAILED' && facts.halt !== undefined
        ? {
            code: 'HALT',
            field: 'halt',
            evidence: 'halt ' + facts.halt + ' in log: ' + logPath,
            detail: 'HALT: ' + facts.halt + ': ' + removeFrontmatter(fs.readFileSync(resolveRepoPathField(logPath), 'utf8')).trim()
          }
        : facts.outcome === 'FAILED'
        ? { code: 'LOG_RESULT_FAILED', field: 'result', evidence: 'FAILED result in log: ' + logPath, detail: 'FAILED result in log: ' + logPath }
        : facts.coverage.kind === 'residue'
          ? { code: 'LOG_RESIDUE', field: 'coverage', evidence: 'residue coverage in log: ' + logPath, detail: 'residue coverage in log: ' + logPath + ': ' + facts.coverage.obligations.join(', ') }
          : null;
      try {
        const residueProblems: TriageProblem[] = recordLeftoverProblems(logPath, facts, typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode', { dispatchKey: dispatch?.window_key ?? null, attempt: gateAttempt, handoff, handoffPath: argsPath });
        if (logFailure?.code === 'LOG_RESIDUE') {
          const residueState = readHookState(true);
          const residueFresh = readResidueFreshness();
          residueExcused = residueProblems.length > 0 && residueProblems.every((problem) => {
            const disposition = residueDisposition(residueState, problem.problem_id, residueFresh);
            return disposition.status === 'accepted' && disposition.current;
          });
        }
      } catch (error) {
        emit('WARN', 'triage-record', `Leftover triage record failed: ${(error as Error).message}`, { skill: skillName });
      }
    } catch (e) {
      if (!(e instanceof UnresolvedLogFacts)) {
        throw e;
      }
      logFailure = { code: 'LOG_FACTS_UNRESOLVED', field: e.fact, evidence: 'log-facts unresolved: ' + e.repair, detail: 'log-facts unresolved: ' + e.repair };
    }
  }
  const logFailureEvidence = logFailure?.evidence ?? null;
  const haltOutranksResidue = logFailure?.code === 'LOG_RESIDUE' && signal?.kind === 'halt';
  // Unit evidence never suppresses gate execution on its own — a unit defect
  // blocks the verdict through UNIT_OUTCOMES while the gates still consume
  // their findings — but when a primary defect already skips the gates, the
  // unit evidence joins the recorded reason so the skipped-unknowns name
  // everything unverified.
  const primarySkipReason = deliveryEvidence !== null ? `failed context delivery: ${deliveryEvidence}`
    : ctx.skillFailure !== undefined ? `skill failure: ${ctx.skillFailure}`
    : logFailureEvidence !== null && !residueExcused ? logFailureEvidence
    : signal !== null ? `worker signal: ${signal.line}`
    : null;
  const gateSkipReason = primarySkipReason !== null && unitOutcomeEvidence.length > 0
    ? primarySkipReason + '. ' + unitOutcomeEvidence.join('. ')
    : primarySkipReason;
  const gateConsume = gateSkipReason === null && skill
    ? consumeVerificationGates(skill, skillName, handoff, currentPhase, gateAttempt,
      { dispatchKey: dispatch?.window_key ?? null, handoffPath: argsPath, recoveryCommand }, originCtx)
    : { produced: [], failedGate: null, unrun: [] };
  const verificationGatesFailed = gateConsume.produced.length > 0;
  if (gateSkipReason !== null && skill) {
    try {
      recordSkippedUnknowns(skill, skillName, handoff, currentPhase, dispatch?.window_key ?? null, gateSkipReason, recoveryCommand, gateAttempt);
    } catch (error) {
      emit('WARN', 'triage-record', `Skipped-check triage record failed: ${(error as Error).message}`, { skill: skillName });
    }
  }
  const failedGate = verificationGatesFailed
    ? gateConsume.failedGate ?? listPendingVerificationGates()[gateConsume.produced[0]] ?? null
    : null;
  const failedGateId = verificationGatesFailed ? failedGate?.gateId ?? 'unknown' : null;
  const unrunDetail = gateConsume.unrun.length > 0
    ? 'verification gates unrun: ' + gateConsume.unrun.map((unrun) => unrun.gateId).join(', ')
      + '; run ' + gateConsume.unrun[0].detail
    : null;
  // The unit evidence survives a primary or signal line: the failure classes
  // keep their ordering ahead of UNIT_OUTCOMES, but the record still names
  // the unit defect beside them. Behind a primary or a signal only the unit
  // evidence appends — gate evidence never rode those legs and does not now.
  const unitAndGateEvidence = [
    ...unitOutcomeEvidence,
    ...(failedGateId !== null ? ['verification gate failed: ' + failedGateId] : []),
    ...(unrunDetail !== null ? [unrunDetail] : []),
  ].join('. ');
  const primaryEvidence = deliveryEvidence ?? ctx.skillFailure ?? (residueExcused || haltOutranksResidue ? null : logFailureEvidence) ?? (signal !== null ? signal.line : null);
  const failureEvidence = primaryEvidence !== null && unitOutcomeEvidence.length > 0
    ? primaryEvidence + '. ' + unitOutcomeEvidence.join('. ')
    : primaryEvidence ?? (unitAndGateEvidence || null);
  // Every finding this dispatch produced is already accepted-current: the
  // residue is operator-acknowledged, so the gate run does not block the
  // completion (the accepted findings stay live until a rerun retires or
  // the acceptance voids).
  const gateExcused = unitOutcomeEvidence.length === 0
    && gateConsume.produced.length > 0
    && gateConsume.produced.every((key) => {
      const disposition = residueDisposition(readHookState(true), checkerProblemId(key.split('::')[0], key.split('::').slice(1).join('::'), currentPhase), readResidueFreshness());
      return disposition.status === 'accepted' && disposition.current;
    });
  recordDispatchSkillFailure(dispatch, failureEvidence, deliveryEvidence === null && ctx.skillFailure !== undefined);
  if (failedGateId === null) {
    recordUnattributedFailureProblem(dispatch, failureEvidence, currentPhase);
  }

  const deferProgression = deliveryEvidence === null && effort !== null && effort.guarded
    && (effort.status === 'unverified' || effort.status === 'mismatch') && logPath !== null;
  if (deferProgression) {
    putDeferredProgression(effort.dispatchId, {
      skillName,
      logPath,
      handoff_path: effort.handoffPath,
      session_id: dispatch!.session_id,
      opened_at: dispatch!.opened_at,
      // A mismatch defers too: the stored stop message re-judges the
      // transcript tail at the re-read without a rerun.
      last_assistant_message: ctx.effortEvidence?.kind === 'fork' ? ctx.effortEvidence.lastAssistantMessage : null
    }, originCtx);
  }
  const effortEligible = effort === null || !effort.guarded || effort.status === 'verified' || effort.status === 'no-model-request';
  const mismatchDetail: string | null = effort?.guarded && effort.status === 'mismatch'
    ? `effort evidence mismatch (${effort.reason ?? 'unclassified'})`
    : null;

  const completion: VerifiedCompletion | null = logPath && (failureEvidence === null || gateExcused) && effortEligible
    ? evaluateSkillCompletion(skillName, logPath, handoff, isHandoffSkill ? argsPath : null, openedAt)
    : null;

  const haltMissingInputs = recordSkillHalt(typeof evidence === 'string' ? evidence : undefined, skillName);

  const verdict: CompletionResult = deliveryEvidence !== null ? blockedResult(skillName, 'CONTEXT_DELIVERY_FAILED', null, null, deliveryEvidence, logPath)
    : ctx.skillFailure !== undefined ? blockedResult(skillName, 'SKILL_FAILURE', null, null, ctx.skillFailure, logPath)
    : logFailure !== null && !(logFailure.code === 'LOG_RESIDUE' && (residueExcused || haltOutranksResidue)) ? blockedResult(skillName, logFailure.code, logPath, logFailure.field, logFailure.detail, logPath)
    : signal !== null && signal.kind === 'halt'
      ? blockedResult(skillName, 'HALT', haltMissingInputs === null || argsPath === '' ? null : argsPath, haltMissingInputs === null ? null : haltMissingInputs.join(', '), signal.line, logPath)
    : signal !== null ? blockedResult(skillName, 'STATUS_FAILED', null, null, signal.line, logPath)
    : unitOutcomeEvidence.length > 0
      ? blockedResult(skillName, 'UNIT_OUTCOMES', logPath, null, unitOutcomeEvidence.join('. '), logPath)
    : failedGateId !== null && !gateExcused ? blockedResult(skillName, 'GATE_FAILED', failedGate?.script ?? null, null, 'verification gate failed: ' + failedGateId, logPath)
    : unrunDetail !== null
      ? blockedResult(skillName, 'GATE_UNRUN', null, null, mismatchDetail === null ? unrunDetail : mismatchDetail + '; ' + unrunDetail, logPath)
    // A positional skill can pass without naming a log after the failure
    // checks above and effort verification.
    : logPath === null && isPositionalSkill
      ? effortEligible ? { outcome: 'passed', skill: skillName, log: null }
        : mismatchDetail !== null
          ? blockedResult(skillName, 'EFFORT_MISMATCH', null, null, mismatchDetail + '; recheck with ' + recoveryCommand, null)
          : blockedResult(skillName, 'EFFORT_UNVERIFIED', null, null, 'effort evidence unverified', null)
    : logPath === null ? blockedResult(skillName, 'NO_LOG', existingLogPath, 'outputs.log_path', unprovenLogEvidence ?? 'skill output and handoff name no log path', null)
    : mismatchDetail !== null
      ? blockedResult(skillName, 'EFFORT_MISMATCH', logPath, null, mismatchDetail + '; recheck with ' + recoveryCommand, logPath)
    : completion === null ? blockedResult(skillName, 'EFFORT_UNVERIFIED', logPath, null, 'effort evidence unverified; progression deferred', logPath)
    : completion.verification !== null && !completion.verification.passed
      ? verificationFailedResult(skillName, typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode', completion.verification, logPath)
    : completion.disposition === 'blocked'
      ? blockedResult(skillName, 'PROGRESSION_BLOCKED', null, completion.blockedReason?.startsWith('handoff-blueprint-mismatch') ? 'handoff.blueprint' : null, completion.blockedReason ?? 'progression blocked', logPath)
    : { outcome: 'passed', skill: skillName, log: logPath };
  const supersedeFailure: CompletionResult | null = verdict.outcome === 'passed' && skillName === 'write-review-copy' && handoff && verdict.log !== null
    ? supersedeReviewedPages(dispatch, skillName, handoff, verdict.log)
    : null;
  if (supersedeFailure !== null) {
    return finalizeDispatchRecord(dispatch, supersedeFailure);
  }
  if (completion !== null) {
    // The step commit freezes outputs using the verified-unit coverage.
    if (dispatch !== null) {
      stampVerifiedUnits(dispatch.window_key, doneUnits);
    }
    if (completion.disposition !== 'blocked' && completion.commitPosition !== null) {
      try {
        commitVerifiedStepOutputs(dispatch, skillName, argsPath, handoff, openedAt, completion.commitPosition);
      } catch (error) {
        console.error(`[skill-completion] step commit warning: ${(error as Error).message}`);
      }
    }
    if (completion.progression !== null) {
      const leaseScope: ProgressionLeaseScope | undefined = dispatch
        ? { sessionId: dispatch.session_id, leaseScoped: ctx.recheck !== true && isLeaseScoped(dispatch.skill, dispatch.handoff_path !== ''), held: held ?? null }
        : undefined;
      processProgression(completion.progression, leaseScope);
    }
  }
  return finalizeDispatchRecord(dispatch, verdict, doneUnits);
}

interface ReviewBeforeRecord {
  lane: string;
  pages: Record<string, { kind: string; sha256?: unknown }>;
}

// A passing website review keeps the writer records of the pages it edited
// current: each page's pre-review sha256 from the review's before file lets
// the unit-outcome store supersede records whose revision the review moved.
// Any error blocks the pass instead of hiding behind it.
function supersedeReviewedPages(dispatch: SkillDispatch | null, skillName: string, handoff: ParsedHandoff, logPath: string): CompletionResult | null {
  const resolvedLog: string = resolveRepoPathField(logPath);
  const beforePath: string = resolvedLog.slice(0, resolvedLog.length - path.extname(resolvedLog).length) + '.before.json';
  try {
    const before: ReviewBeforeRecord = JSON.parse(fs.readFileSync(beforePath, 'utf8')) as ReviewBeforeRecord;
    if (before.lane !== 'website') return null;
    const deliverableDir: string | undefined = handoff.outputs.deliverable_dir;
    if (deliverableDir === undefined) throw new Error('website review handoff ' + handoff.id + ' names no outputs.deliverable_dir');
    const pagesDir: string = resolveRepoPathField(deliverableDir);
    const preReview: Map<string, string> = new Map(
      Object.entries(before.pages).flatMap(([page, entry]): [string, string][] =>
        entry.kind === 'website' && typeof entry.sha256 === 'string' ? [[path.join(pagesDir, page), entry.sha256]] : []),
    );
    supersedeReviewedArtifacts(pagesDir, preReview, { attempt_id: String(handoff.id), log_path: logPath });
    return null;
  } catch (error) {
    const detail: string = 'review supersede error: ' + (error instanceof Error ? error.message : String(error));
    recordDispatchSkillFailure(dispatch, detail, true);
    return blockedResult(skillName, 'SKILL_FAILURE', beforePath, null, detail, logPath);
  }
}

interface VerifiedCompletion {
  verification: DeliverableVerificationResult | null;
  disposition: VerificationDisposition;
  blockedReason: string | null;
  commitPosition: CommitPosition | null;
  progression: ProgressionContext | null;
}

function verificationFailedResult(skillName: string, phase: string, verification: DeliverableVerificationResult, logPath: string): CompletionResult {
  const names = [
    ...verification.failed.map((item) => item.path),
    ...verification.unknown.map((item) => item.reason)
  ];
  const failedChecks = verification.checks.filter((check) => !check.passed);
  if (names.length === 0) {
    names.push(...failedChecks.map((check) => `${check.name}: ${check.detail}`));
  }
  const failedPaths = verification.failed.map((item) => item.path);
  return blockedResult(
    skillName,
    'VERIFICATION_FAILED',
    failedPaths.length === 0 ? null : failedPaths.join(', '),
    failedChecks.length === 0 ? null : failedChecks.map((check) => check.name).join(', '),
    `verification failed in phase ${phase} skill ${skillName}: ${names.join('; ')}`,
    logPath
  );
}

interface CommitPosition {
  blueprint: string | null;
  step: string;
  index: number;
  total: number;
}

/**
 * Scoped step commit for a verified completion (fail-open at the call site).
 * The caller supplies the already-resolved position: blueprint callers reuse
 * their snapshot read (this file resolves one state snapshot), direct
 * callers pass blueprint null with the skill as step, and null skips.
 * Manual/internal skills never commit.
 */
function commitVerifiedStepOutputs(
  dispatch: SkillDispatch | null,
  skillName: string,
  argsPath: string,
  handoff: ParsedHandoff | null,
  openedAt: number | null,
  position: CommitPosition | null
): void {
  const normalizedSkill = skillName.toLowerCase();
  if (normalizedSkill === 'manual' || normalizedSkill === 'internal' || position === null) {
    return;
  }

  // Freeze before reading: the passed dispatch is a stale snapshot, so the
  // record is re-read after the freeze writes.
  if (dispatch !== null) {
    freezeStepOutputs(dispatch.window_key);
  }
  const sources = commitSourcesFor(
    dispatch === null ? null : resolveDispatchByWindowKey(dispatch.window_key),
    resolveStepOutputs(handoff));

  commitStepOutputs({
    blueprint: position.blueprint,
    skill: skillName,
    step: position.step,
    index: position.index,
    total: position.total,
    files: sources.files,
    unproven: sources.unproven,
    commitKey: dispatch
      ? `dispatch:${dispatch.window_key}:${dispatch.opened_at}`
      : `inline:${argsPath}:${openedAt ?? 'none'}`
  });
}

// Stamp the units the parsed log marks done ahead of the verified
// completion path: freezeStepOutputs inside the step commit reads
// verified_units before finalize runs, so coverage must land first.
function stampVerifiedUnits(windowKey: string, units: string[]): void {
  mutateHookStateStrict((state) => {
    const rec = state.skill_dispatches?.[windowKey];
    if (rec !== undefined) {
      rec.verified_units = units;
    }
  });
}

function recordDispatchSkillFailure(dispatch: SkillDispatch | null, evidence: string | null, hardBreak: boolean): void {
  if (!dispatch || evidence === null) {
    return;
  }
  recordDispatchFailure(dispatch.window_key, evidence, Date.now(), hardBreak);
}

// A failure with no attributed triage problem (a HALT or a loader stop) gets
// one acceptable problem keyed by the dispatch, so the operator can accept it.
// Gate failures are left to the gate runner, which owns their problems and
// retirement.
function recordUnattributedFailureProblem(dispatch: SkillDispatch | null, evidence: string | null, phase: string): void {
  if (!dispatch || evidence === null) {
    return;
  }
  if (readTriageProblems().some((problem) => problem.dispatch === dispatch.window_key)) {
    return;
  }
  let evidenceRevision: string;
  try {
    evidenceRevision = crypto.createHash('sha256').update(fs.readFileSync(resolveRepoPathField(dispatch.log_path))).digest('hex');
  } catch {
    evidenceRevision = `log:${dispatch.log_path}`;
  }
  const [problem]: TriageProblem[] = buildTriageProblems({
    // halt-record (D8): the recheck hint rides both the retired and the
    // current record prefix.
    leftovers: [{ location: dispatch.log_path, obligation: 'dispatch-failure', effect: 'dispatch failed', evidence: /^(killed run:|NO_LOG:)/.test(evidence) ? evidence + '; recheck with ' + replayCommand(dispatch) : evidence, uncertainty: '', evidence_revision: evidenceRevision }],
    gateFindings: [],
    unrunChecks: [],
    hardBreaks: []
  }, { phase });
  saveTriageProblems([{ ...problem, dispatch: dispatch.window_key }]);
}

/**
 * Persist leftover triage problems from a successfully read log: one per
 * residue obligation plus one per unit carrying findings. Logs are the
 * evidence, so the log bytes are the evidence revision. Never claims
 * harmlessness: worker prose is the problem statement, not proof.
 */
export function recordLeftoverProblems(logPath: string, facts: LogFacts, phase: string, extra?: { dispatchKey: string | null; attempt?: GateAttempt | null; handoff: ParsedHandoff | null; handoffPath: string | null }): TriageProblem[] {
  let evidenceRevision: string;
  try {
    evidenceRevision = crypto.createHash('sha256').update(fs.readFileSync(resolveRepoPathField(logPath))).digest('hex');
  } catch {
    evidenceRevision = `log:${logPath}`;
  }
  const leftovers = [
    ...(facts.coverage.kind === 'residue' ? facts.coverage.obligations : []).map((obligation) => ({
      location: logPath,
      obligation,
      effect: 'obligation open at step end',
      evidence: `log ${logPath}: ${obligation}`,
      uncertainty: '',
      evidence_revision: evidenceRevision
    })),
    ...facts.units.filter((unit) => unit.findings.length > 0).map((unit) => ({
      location: logPath,
      obligation: unit.unit_id,
      effect: `unit ${unit.result} with findings`,
      evidence: unit.findings.join('; '),
      uncertainty: '',
      evidence_revision: evidenceRevision
    }))
  ];
  if (leftovers.length === 0) {
    clearLogLeftovers(logPath);
    return [];
  }
  const ctx = extra === undefined ? null : problemRecordContext(extra.handoff, extra.handoffPath, extra.dispatchKey);
  const attempt: GateAttempt | null = extra?.attempt ?? null;
  const problems = buildTriageProblems({ leftovers, gateFindings: [], unrunChecks: [], hardBreaks: [] }, { phase });
  if (ctx !== null) {
    for (const problem of problems) {
      problem.dispatch = ctx.dispatchKey;
      problem.skill = facts.skill;
      const unitArtifacts = ctx.perUnitArtifacts.get(problem.obligation);
      const bindings = bindingsFor(ctx, unitArtifacts ?? {}, unitArtifacts === undefined ? undefined : { unitIds: [problem.obligation] });
      if (attempt !== null) problem.bindings = { ...(bindings ?? { artifacts: {} }), dispatch: attempt };
      else if (bindings !== undefined) problem.bindings = bindings;
    }
  }
  saveTriageProblems(problems);
  return problems;
}

const SKIP_REASON_MAX = 300;

/**
 * Record unknown problems for applicable checks the runner never executed
 * because terminal failure skipped it. Binding-skipped gates are not
 * applicable and record nothing; route-bound gates with an unresolvable
 * route are unknown rather than skipped. Identity is stable per gate so
 * repeated skips merge and a later consume clears them via
 * consumeGateRunSideEffects. Every skipped detail also names the
 * executable recovery command for this attempt.
 */
export function recordSkippedUnknowns(
  skill: SkillInfo,
  skillName: string,
  handoff: ParsedHandoff | null,
  currentPhase: string,
  dispatchKey: string | null,
  reason: string,
  recoveryCommand: string,
  attempt: GateAttempt | null = null
): void {
  const gatesFile = path.join(path.dirname(skill.path), 'verification-gates.json');
  if (!fs.existsSync(gatesFile)) return;
  let gates: Array<Record<string, unknown>>;
  try {
    const config = JSON.parse(fs.readFileSync(gatesFile, 'utf8')) as { gates?: unknown };
    gates = Array.isArray(config.gates) ? config.gates as Array<Record<string, unknown>> : [];
  } catch {
    return;
  }
  let route: string | null = null;
  if (gates.some((gate) => gate.enabled !== false && gate.blocking === true && Array.isArray(gate.routes))) {
    try {
      route = resolveDispatchRoute(handoff, skillName, skill).route;
    } catch {
      route = null;
    }
  }
  const summary = reason.length > SKIP_REASON_MAX ? reason.slice(0, SKIP_REASON_MAX) + '...' : reason;
  const unrunChecks: Array<{ gateId: string; location: string; obligation: string; evidence_revision: string; detail: string }> = [];
  for (const gate of gates) {
    if (gate.enabled === false || gate.blocking !== true) continue;
    if (typeof gate.id !== 'string') continue;
    if (Array.isArray(gate.routes)) {
      if (route !== null && !gate.routes.includes(route)) continue;
    } else if (!gateBindingMatches(gate, currentPhase, route === null ? null : { route })) continue;
    unrunChecks.push({
      gateId: gate.id,
      location: `unknown:${skillName}:${gate.id}:${currentPhase}`,
      obligation: currentPhase,
      evidence_revision: `unrun:${skillName}:${gate.id}:${currentPhase}`,
      detail: `skipped: ${summary}; unrun: ${recoveryCommand}`
    });
  }
  if (unrunChecks.length === 0) return;
  const problems = buildTriageProblems({ leftovers: [], gateFindings: [], unrunChecks, hardBreaks: [] }, { phase: currentPhase });
  for (const problem of problems) {
    problem.dispatch = dispatchKey;
    if (attempt !== null) problem.gate_attempt = attempt;
  }
  saveTriageProblems(problems);
}

function buildUnclassifiableRecord(
  dispatch: SkillDispatch,
  ctx: CompleteDispatchContext,
  skillName: string,
  dispatchId: string,
  input: EffortObservationInput | undefined
): EffortEvidenceRecord {
  return {
    schema: 'effort-evidence/v1',
    record_id: crypto.randomUUID(),
    dispatch_id: dispatchId,
    session_id: dispatch.session_id,
    dispatch_kind: input?.kind ?? (dispatch.agent_id ? 'fork' : 'inline'),
    skill: dispatch.skill || skillName,
    worker: isSlotSkillName(dispatch.skill) ? skillName : null,
    handoff_path: dispatch.handoff_path !== '' ? dispatch.handoff_path : null,
    tool_use_id: dispatch.tool_use_id ?? null,
    agent_id: dispatch.agent_id ?? null,
    transcript_path: input?.transcriptPath ?? null,
    interval: input?.kind === 'inline' ? { start_tool_use_id: input.startToolUseId, end: null } : null,
    expected: { model: '', effort: '' },
    observed: { models: [], efforts: [], host_versions: [], assistant_messages: 0 },
    status: 'unverified',
    reason: input === undefined ? 'missing-evidence-input' : 'missing-expected-pin',
    source: ctx.evidenceSource ?? (input?.kind === 'inline' ? 'inline-reconcile' : 'subagentstop'),
    supersedes: null,
    recorded_at: new Date().toISOString()
  };
}

/**
 * Classify and persist the effort evidence record for a claimed dispatch.
 * Runs before every terminal branch so a missing log still leaves a record.
 * Enforcement (failure write, deferral, progression gate) applies only when a
 * launch-time expected pin exists; pin-less dispatches still persist an
 * unverified record for observability.
 */
function recordEffortEvidence(dispatch: SkillDispatch, ctx: CompleteDispatchContext, skillName: string, originCtx: SignalOriginContext): EffortCompletionEvidence {
  const dispatchId = dispatch.session_id + ':' + (dispatch.tool_use_id ?? dispatch.window_key);
  const expected = dispatch.expected_pin ?? ctx.expectedPin ?? null;
  const input: CompleteDispatchContext['effortEvidence'] = ctx.effortEvidence?.kind === 'inline'
    ? { ...ctx.effortEvidence, startPosition: ctx.effortEvidence.startPosition ?? dispatch.admission_position ?? null }
    : ctx.effortEvidence;
  const phase = typeof ctx.handoff?.phase === 'string' ? ctx.handoff.phase : 'direct-mode';
  const handoffPath = dispatch.handoff_path !== '' ? dispatch.handoff_path : null;

  let record: EffortEvidenceRecord;
  if (expected !== null && input !== undefined) {
    const meta = {
      session_id: dispatch.session_id,
      skill: dispatch.skill || skillName,
      worker: isSlotSkillName(dispatch.skill) ? skillName : null,
      handoff_path: handoffPath,
      tool_use_id: dispatch.tool_use_id ?? null,
      agent_id: dispatch.agent_id ?? null,
      source: ctx.evidenceSource ?? (input.kind === 'inline' ? 'inline-reconcile' : 'subagentstop'),
      supersedes: ctx.effortEvidenceSupersedes ?? null
    };
    record = input.kind === 'fork'
      ? buildForkEvidence(expected, input, meta)
      : buildInlineEvidence(expected, input, meta);
    record.dispatch_id = dispatchId;
  } else {
    record = buildUnclassifiableRecord(dispatch, ctx, skillName, dispatchId, input);
  }
  if (ctx.recovered_children !== undefined) {
    record.recovered_children = ctx.recovered_children;
  }
  appendEvidence(record);

  const guarded = expected !== null;
  if (guarded && record.status === 'mismatch') {
    setEffortFailure(dispatchId, {
      skill: dispatch.skill || skillName,
      phase,
      handoff_path: handoffPath,
      status: record.status,
      record_id: record.record_id
    }, originCtx);
  } else if (guarded && record.status === 'verified') {
    // A verified record clears this dispatch's failure plus any stored
    // failure the shared rerun-identity match says this completion re-ran.
    clearMatchingEffortFailures(dispatchId, dispatch.skill || skillName, phase, handoffPath);
    takeDeferredProgressionsForRerun(skillName, phase, handoffPath, dispatchId);
  }
  return { status: record.status, reason: record.reason, record_id: record.record_id, dispatchId, handoffPath, guarded };
}

function removeBatchScratchDir(declared: string | undefined): void {
  if (declared === undefined) return;
  try {
    const scratchDir: string | null = typeof declared === 'string' ? normalizeBatchScratchDir(declared) : null;
    if (scratchDir === null) {
      emit('WARN', 'batch-scratch-cleanup-refused', 'Invalid scratch directory declaration', { path: declared });
      return;
    }

    const root: string = fs.realpathSync(repoRoot());
    const scratchRoot: string = path.join(root, BATCH_SCRATCH_ROOT);
    const target: string = path.join(root, scratchDir);
    const stat: fs.Stats | undefined = fs.lstatSync(target, { throwIfNoEntry: false });
    if (stat === undefined) return;
    if (!stat.isDirectory() || fs.realpathSync(scratchRoot) !== scratchRoot || fs.realpathSync(target) !== target) {
      emit('WARN', 'batch-scratch-cleanup-refused', 'Scratch path is redirected or not a directory', { path: target });
      return;
    }
    fs.rmSync(target, { recursive: true, force: true });
  } catch (error) {
    emit('WARN', 'batch-scratch-cleanup-failed', 'Could not remove batch scratch directory', { path: declared, error: (error as Error).message });
  }
}

function finalizeDispatchRecord(dispatch: SkillDispatch | null, result: CompletionResult, doneUnits: string[] = []): CompletionResult {
  const line = formatCompletionNotice(result);
  if (dispatch) {
    if (dispatch.completed_at === undefined) {
      removeBatchScratchDir(dispatch.work_identity?.scratch_dir);
    }
    // The blocked attempt's terminal output snapshot: the bytes the
    // completer sees under its declared roots, kept for a later retry's
    // ownership transfer. Passed completions need none; their outputs froze.
    const terminalSnapshot = result.outcome === 'blocked'
      ? captureTerminalSnapshot(recordDeclaredRoots(dispatch))
      : undefined;
    finalizeDispatch(
      dispatch.window_key,
      { notice_line: line, dispatch },
      Date.now(),
      result.outcome,
      {
        ...(terminalSnapshot !== undefined ? { terminal_snapshot: terminalSnapshot } : {}),
        // A blocked result clears the speculative coverage stamp.
        verified_units: result.outcome === 'passed' ? doneUnits : []
      });
    if (isSlotSkillName(dispatch.skill)) {
      releaseSlotDispatch(dispatch.session_id, dispatch.skill, dispatch.tool_use_id);
    }
  }
  return result;
}

function resolveSkillLogPath(handoff: ParsedHandoff | null, toolOutput: string | undefined): string | null {
  return toolOutput?.match(/Log:\s*(\/?.spec\/[^\s]+\.md)/i)?.[1]
    || (typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null);
}

function evaluateSkillCompletion(
  skillName: string,
  logPath: string,
  handoff: ParsedHandoff | null,
  handoffPath: string | null,
  openedAt: number | null
): VerifiedCompletion {
  const phaseRead = handoff?.mode === 'blueprint' ? readEffectivePhaseSnapshot() : null;
  const verificationResult = evaluateVerificationDisposition({
    skillName: skillName.toLowerCase(),
    logPath,
    handoff,
    handoffPath: handoffPath || null,
    phaseResolution: phaseRead?.resolution
  });
  const completion: VerifiedCompletion = {
    verification: verificationResult.verification ?? null,
    disposition: verificationResult.disposition,
    blockedReason: verificationResult.blockedReason ?? null,
    commitPosition: null,
    progression: null
  };
  if (phaseRead === null) {
    return { ...completion, commitPosition: { blueprint: null, step: skillName, index: 0, total: 0 } };
  }
  if (phaseRead.kind === 'missing-state' || phaseRead.resolution.status !== 'resolved') {
    return completion;
  }
  return {
    ...completion,
    commitPosition: blueprintCommitPosition(handoff, phaseRead.resolution),
    progression: {
      skillName: skillName.toLowerCase(),
      logPath,
      mode: 'blueprint',
      blueprintName: phaseRead.resolution.blueprint,
      phaseName: typeof handoff?.phase === 'string' ? handoff.phase : undefined,
      scope: typeof handoff?.scope === 'string' ? handoff.scope : undefined,
      blueprintPhases: verificationResult.blueprintPhases,
      phaseResolution: phaseRead.resolution,
      phaseSnapshot: phaseRead.snapshot,
      phaseStateContent: phaseRead.content,
      opened_at: openedAt,
      verificationDisposition: verificationResult.disposition,
      verificationFailed: verificationResult.verification !== undefined && !verificationResult.verification.passed
    }
  };
}

function blueprintCommitPosition(handoff: ParsedHandoff | null, resolution: EffectivePhasesResult): CommitPosition | null {
  if (handoff?.mode !== 'blueprint' || resolution.status !== 'resolved') {
    return null;
  }
  const matchedIdx = resolution.phases.findIndex((phase) => phase.name === handoff.phase);
  if (matchedIdx < 0) {
    return null;
  }
  const matchedPhase = resolution.phases[matchedIdx];
  const actor = resolvePhaseActor(matchedPhase);
  if (actor === 'user' || actor === 'system') {
    return null;
  }
  return { blueprint: resolution.blueprint, step: matchedPhase.name, index: matchedIdx + 1, total: resolution.phases.length };
}

// Returns a HALT: MISSING_INPUT signal's missing input names, or null when
// the output carries none.
function recordSkillHalt(toolOutput: string | undefined, skillName: string): string[] | null {
  if (!toolOutput) {
    return null;
  }
  const analysis = analyzeToolOutput(toolOutput, skillName);
  if (!analysis.halt) {
    return null;
  }
  return analysis.halt.missingInputs;
}

function closeSkillDeclaredOutputWindow(argsPath: string): void {
  if (!argsPath) return;
  try {
    closeDeclaredOutputWindow(normalizeRepoRelative(argsPath));
  } catch (error) {
    console.error(`[posttool-skill] Declared-output window close warning: ${(error as Error).message}`);
  }
}

// A log file is stale when its modification time predates the moment this
// dispatch opened: nothing this run did can have written it, so reading its
// verdict would judge an earlier run. Filesystem clocks quantize writes onto
// a millisecond grid that can stamp a same-instant fresh write fractionally
// behind opened_at, so the comparison carries a tolerance far below any real
// run's duration: a genuinely stale log is a previous run's product and
// predates this dispatch by seconds at minimum, never by sub-second noise.
const STALE_LOG_TOLERANCE_MS = 100;
function isStaleLog(logPath: string, openedAt: number): boolean {
  try {
    if (fs.statSync(resolveRepoPathField(logPath)).mtimeMs < openedAt - STALE_LOG_TOLERANCE_MS) {
      return true;
    }
    // A script outcome lives in the sidecar, and a same-handoff retry carries
    // the same handoff id, so the sidecar's mtime is the only staleness
    // signal for the outcome itself: an agent touch refreshing the log body
    // cannot make an old sidecar this run's product.
    const sidecarPath = sidecarPathFor(logPath);
    if (fs.existsSync(sidecarPath) && fs.statSync(sidecarPath).mtimeMs < openedAt - STALE_LOG_TOLERANCE_MS) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function resolveExistingSkillLogPath(logPath: string | null, handoff: ParsedHandoff | null): string | null {
  const declared = typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null;
  if (logPath && fs.existsSync(resolveRepoPathField(logPath))) {
    return logPath;
  }
  if (declared && fs.existsSync(resolveRepoPathField(declared))) {
    return declared;
  }
  return null;
}

function clearKilledSkillRun(logPath: string | null, handoff: ParsedHandoff | null): void {
  const declared = typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null;
  // halt-record (Q1.3 correction): the emit code and message rename with
  // the record — nothing treats the run as killed anymore; it returned
  // without its log.
  emit('INFO', 'returned-no-log', 'Skill returned without writing its log', {
    resolvedPath: logPath,
    declaredPath: declared
  });
}


/**
 * The executable recovery every unrun/skipped notice names, in precedence
 * order: a live dispatch record replays through recheck-completion (which
 * executes the missing gates itself); a retained-entry drain names
 * effort-evidence-reconcile; a retained attempt selector names the gate
 * runner; a bare recordless completion can only name rerun skill.
 */
export function gateRecoveryCommand(input: {
  dispatch: SkillDispatch | null;
  gateAttempt: GateAttempt | null;
  gateRecovery?: 'reconcile';
  skillName: string;
  step: string;
}): string {
  if (input.dispatch !== null) {
    return replayCommand(input.dispatch);
  }
  if (input.gateRecovery === 'reconcile') {
    return 'bun .claude/hooks/scripts/effort-evidence-reconcile.ts';
  }
  if (input.gateAttempt !== null) {
    return ['bun', '.claude/hooks/scripts/run-verification-gates.ts', '--step', input.step,
      '--session', input.gateAttempt.session, '--window', input.gateAttempt.window_key,
      '--opened_at', String(input.gateAttempt.opened_at)]
      .map((arg: string): string => /^[A-Za-z0-9_./:-]+$/.test(arg) ? arg : "'" + arg.replace(/'/g, "'\\''") + "'")
      .join(' ');
  }
  return 'rerun skill ' + input.skillName;
}

function failGate(
  skillName: string,
  gateId: string,
  script: string,
  phase: string,
  output: string,
  ctx: ProblemRecordContext | null,
  signalOrigin: SignalOriginContext,
  opts?: { scope?: { entered_at: number | null; unit_ids: string[] | null }; build?: TriageBuildBinding }
): string {
  const enteredAt = opts?.scope !== undefined ? opts.scope.entered_at : ctx?.enteredAt ?? null;
  const unitIds = opts?.scope !== undefined
    ? (opts.scope.unit_ids === null ? null : [...opts.scope.unit_ids].sort())
    : ctx !== null && ctx.units.length > 0 ? [...ctx.units].sort() : null;
  const finding_id: string = gateFindingId(skillName, phase, enteredAt, unitIds, output);
  const problems: TriageProblem[] = buildTriageProblems({
    leftovers: [],
    gateFindings: [{
      gateId,
      finding_id,
      skill: skillName,
      location: `checker:${gateId}:${finding_id}`,
      obligation: phase,
      effect: `gate ${gateId} failed for ${skillName}`,
      evidence: output,
      uncertainty: '',
      evidence_revision: finding_id
    }],
    unrunChecks: [],
    hardBreaks: []
  }, { phase });
  if (ctx !== null) {
    problems[0].dispatch = ctx.dispatchKey;
    const bindings: TriageBindings | undefined = bindingsFor(ctx, ctx.artifacts, { unitIds: ctx.units, build: opts?.build });
    if (bindings !== undefined) problems[0].bindings = bindings;
  }
  setPendingVerificationGate({ skill: skillName, gateId, script, phase, output, finding_id, origin: signalOrigin.origin, isRetired: signalOrigin.isRetired, unit_ids: unitIds }, problems);
  return `${gateId}::${finding_id}`;
}

/**
 * Read-only gate consumption: the completer never executes a gate. Per
 * applicable enabled blocking gate it reads the runs recorded under this
 * attempt's identity triple — a current failed run derives the pending
 * finding and checker problem with the unchanged recipe (work scope from
 * the run), a current passed or outcome-less run counts, and a missing or
 * stale run joins the unrun list with an unknown problem naming the
 * recovery command. After the loop the attempt's own runs apply their
 * side effects (unknown clears, same-work finding retirement); a null
 * attempt writes unknowns but touches nothing else.
 */
export function consumeVerificationGates(
  skill: SkillInfo,
  skillName: string,
  handoff: ParsedHandoff | null,
  phase: string,
  attempt: GateAttempt | null,
  recordCtx: { dispatchKey: string | null; handoffPath: string | null; recoveryCommand: string },
  signalOrigin: SignalOriginContext
): { produced: string[]; failedGate: FindingGate | null; unrun: { gateId: string; detail: string }[] } {
  const produced: string[] = [];
  const unrun: { gateId: string; detail: string }[] = [];
  const applicability = resolveGateApplicability(skill, skillName, handoff, phase);
  const problemCtx = problemRecordContext(handoff, recordCtx.handoffPath, recordCtx.dispatchKey);
  let failedGate: FindingGate | null = null;
  if (!applicability.ok) {
    const producedKey = failGate(skillName, applicability.gateId, 'verification-gates.json', phase, applicability.detail, problemCtx, signalOrigin);
    produced.push(producedKey);
    failedGate = listPendingVerificationGates()[producedKey] ?? null;
    return { produced, failedGate, unrun };
  }
  const unrunChecks: Array<{ gateId: string; location: string; obligation: string; evidence_revision: string; detail: string }> = [];
  for (const gate of applicability.gates) {
    if (gate.enabled === false || gate.blocking !== true) continue;
    if (!gateBindingMatches(gate, phase, applicability.dispatchRoute)) continue;
    if (typeof gate.id !== 'string') continue;
    const gateId = gate.id;
    const runs = Object.values(readHookState(true).gate_runs ?? {}).filter((candidate) =>
      candidate.skill.toLowerCase() === skillName.toLowerCase()
      && candidate.gateId === gateId && candidate.phase === phase);
    const run = runs.find((candidate) => gateRunCurrent(candidate, attempt));
    if (run === undefined) {
      // A same-attempt run that went stale names which bound path changed;
      // missing and failed runs report unrun as before.
      const stale = runs.find((candidate) =>
        attempt !== null
        && candidate.session === attempt.session
        && candidate.window_key === attempt.window_key
        && candidate.opened_at === attempt.opened_at
        && candidate.outcome?.kind !== 'failed');
      const detail = stale !== undefined
        ? `stale: changed ${gateRunDrift(stale).join(', ')}; unrun: ${recordCtx.recoveryCommand}`
        : `unrun: ${recordCtx.recoveryCommand}`;
      unrun.push({ gateId, detail: stale === undefined ? recordCtx.recoveryCommand : detail });
      unrunChecks.push({
        gateId,
        location: `unknown:${skillName}:${gateId}:${phase}`,
        obligation: phase,
        evidence_revision: `unrun:${skillName}:${gateId}:${phase}`,
        detail
      });
      continue;
    }
    if (run.outcome?.kind === 'failed') {
      const producedKey = failGate(
        skillName,
        gateId,
        typeof gate.script === 'string' ? gate.script : 'verification-gates.json',
        phase,
        run.outcome.output,
        problemCtx,
        signalOrigin,
        { scope: { entered_at: run.entered_at ?? null, unit_ids: run.unit_ids ?? null }, build: run.build }
      );
      produced.push(producedKey);
      if (failedGate === null) {
        failedGate = listPendingVerificationGates()[producedKey] ?? null;
      }
      continue;
    }
    // Passed or outcome-less current run: counted, nothing to record.
  }
  if (unrunChecks.length > 0) {
    const problems = buildTriageProblems({ leftovers: [], gateFindings: [], unrunChecks, hardBreaks: [] }, { phase });
    for (const problem of problems) {
      problem.dispatch = recordCtx.dispatchKey;
      if (attempt !== null) problem.gate_attempt = attempt;
    }
    saveTriageProblems(problems);
  }
  if (attempt !== null) {
    consumeGateRunSideEffects(attempt, produced);
  }
  return { produced, failedGate, unrun };
}
