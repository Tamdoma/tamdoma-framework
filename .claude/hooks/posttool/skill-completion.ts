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
import { spawnSync } from 'child_process';
import { normalizeRepoRelative, resolveDeclaredArtifact, resolveInRepo, resolveRepoPathField } from '../infrastructure/paths';
import { emit } from '../infrastructure/hook-logger';
import { getSkillByName } from '../infrastructure/skill-registry';
import type { SkillInfo } from '../infrastructure/skill-registry';
import { resolveHandoffPhaseDetailed } from '../infrastructure/handoff-route';
import { phaseRouteForSkill, readEffectivePhaseSnapshot, resolvePhaseActor } from '../infrastructure/phase-actor';
import type { EffectivePhasesResult } from '../infrastructure/phase-actor';
import {
  buildSignalOrigin,
  claimDispatch,
  clearMatchingEffortFailures,
  closeDeclaredOutputWindow,
  finalizeDispatch,
  mutateHookStateStrict,
  recordDeclaredRoots,
  recordGateRun,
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
  appendEvidence,
  buildForkEvidence,
  buildInlineEvidence
} from '../infrastructure/effort-evidence';
import { checkContextDelivery } from '../infrastructure/context-delivery';
import { readPublishedBuildRecord } from '../infrastructure/published-build';
import { loadDeclaredArgTypes } from '../infrastructure/subroutine-registry';
import { treeHashSync } from '../../skills/_shared/libraries/tree-hash';
import { load as loadYaml } from 'js-yaml';
import { buildTriageProblems, canonicalJson, checkerProblemId, clearLogLeftovers, readTriageProblems, readResidueFreshness, recordHardBreak, residueDisposition, saveTriageProblems } from '../infrastructure/residue-triage';
import type { TriageBindings, TriageProblem } from '../infrastructure/residue-triage';
import type { RecoveredChildProof, TriageBuildBinding } from '../infrastructure/hook-state-core';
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
import type { ProgressionLeaseScope, VerificationDisposition } from './posttool-core';
import { contextFromHandoff, readLogFacts, UnresolvedLogFacts } from '../infrastructure/log-facts';
import { commitStepOutputs, freezeStepOutputs, resolveStepOutputs } from '../infrastructure/step-commit';
import { captureTerminalSnapshot, commitSourcesFor } from '../infrastructure/step-baseline';
import type { ParsedHandoff } from '../types';

// Untyped require: unit-outcomes sits under skills/_shared/scripts, outside
// the hooks tsconfig's checked set; a static import would pull that module's
// pending type errors into this program. Same precedent as
// validate-handoff-schema.ts and context-delivery.ts.
const { evaluateAttempt, requestIdFor } = require('../../skills/_shared/scripts/unit-outcomes') as {
  evaluateAttempt: (handoffPath: string, logPath: string | null) => unknown[];
  requestIdFor: (manifest: { blueprint?: unknown; output_dir?: unknown; units?: unknown }) => string;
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

// Scoped origin for the verification-gate cluster: runVerificationGates and
// its failGate sites run synchronously inside one completion, so a scoped
// value avoids threading one parameter through a dozen binding-error sites
// (which keep blocking as unknown-origin when no scope is set).
let scopedSignalOrigin: SignalOriginContext | null = null;

function withSignalOrigin<T>(ctx: SignalOriginContext, fn: () => T): T {
  const previous = scopedSignalOrigin;
  scopedSignalOrigin = ctx;
  try {
    return fn();
  } finally {
    scopedSignalOrigin = previous;
  }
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
  // Skill failure text supplied by posttool-failure-skill.ts; present only
  // on that path and kept ahead of every computed failure class.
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
  | 'LOG_RESIDUE' | 'LOG_FACTS_UNRESOLVED' | 'HALT' | 'STATUS_FAILED'
  | 'GATE_FAILED' | 'VERIFICATION_FAILED' | 'PROGRESSION_BLOCKED' | 'EFFORT_UNVERIFIED';

export type CompletionResult =
  | { outcome: 'passed'; skill: string; log: string }
  | { outcome: 'blocked'; skill: string; code: CompletionFailureCode; file: string | null; field: string | null; detail: string; log: string | null };

function blockedResult(skill: string, code: CompletionFailureCode, file: string | null, field: string | null, detail: string, log: string | null): CompletionResult {
  return { outcome: 'blocked', skill, code, file, field, detail, log };
}

// A blocked line never says complete or passed, so detail drops those words.
export function formatCompletionNotice(result: CompletionResult): string {
  if (result.outcome === 'passed') {
    return `Skill ${result.skill} passed \u2014 log: ${result.log}`;
  }
  const detail = result.detail.replace(/\s*\b(?:complete|passed)\b/gi, '');
  return `Skill ${result.skill} blocked: ${result.code} \u2014 file: ${result.file ?? 'none'}, field: ${result.field ?? 'none'} \u2014 ${detail}. Log: ${result.log ?? 'none'}`;
}

interface LogFailure {
  code: 'LOG_RESULT_FAILED' | 'LOG_RESIDUE' | 'LOG_FACTS_UNRESOLVED';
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
  //   2. residue coverage, HALT:, or status: failed
  //   3. failed verification gate
  const resolvedLogPath = resolveSkillLogPath(handoff, toolOutput);
  const logPath = resolveExistingSkillLogPath(resolvedLogPath, handoff);
  // Unit outcomes evaluate off the resolved log before the failure classes
  // below: a killed run (missing log) still records every dispatched unit
  // unresolved, and an evaluator error joins failure_evidence without
  // reordering the classes.
  if (isHandoffSkill && typeof handoff?.inputs?.manifest_path === 'string') {
    try {
      evaluateAttempt(argsPath, logPath);
    } catch (error) {
      recordDispatchSkillFailure(dispatch, 'unit-outcomes eval error: ' + (error instanceof Error ? error.message : String(error)), true);
    }
  }
  const declaredLogPath = typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null;
  if (!logPath && (resolvedLogPath || declaredLogPath !== null)) {
    // Terminal return with no log on disk: the worker was killed. Report both
    // candidate paths and skip gates and progression — there is nothing to
    // verify or advance.
    const killedEvidence = `killed run: no log on disk (resolved ${resolvedLogPath ?? 'none'}, declared ${declaredLogPath ?? 'none'})`;
    recordDispatchSkillFailure(dispatch, deliveryEvidence ?? ctx.skillFailure ?? killedEvidence, deliveryEvidence === null);
    if (skill) {
      try {
        recordSkippedUnknowns(skill, skillName, handoff, typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode', dispatch?.window_key ?? null, 'killed run: no log on disk');
      } catch (error) {
        emit('WARN', 'triage-record', `Skipped-check triage record failed: ${(error as Error).message}`, { skill: skillName });
      }
    }
    clearKilledSkillRun(resolvedLogPath, handoff);
    return finalizeDispatchRecord(dispatch, skillName, deliveryEvidence !== null
      ? blockedResult(skillName, 'CONTEXT_DELIVERY_FAILED', null, null, deliveryEvidence, null)
      : ctx.skillFailure !== undefined
        ? blockedResult(skillName, 'SKILL_FAILURE', null, null, ctx.skillFailure, null)
        : blockedResult(skillName, 'NO_LOG', declaredLogPath ?? resolvedLogPath, 'outputs.log_path', killedEvidence, null));
  }

  // A residue log (coverage: residue) means the run did not finish its
  // route; an unresolved-facts read, a HALT, or a status: failed signal means
  // the same. Verification gates run only when neither veto fired, then a
  // failed gate records the third failure class.
  let logFailure: LogFailure | null = null;
  // Units the log's own facts mark done; stamped on the record only when the
  // completion passes, where a retry's page-transfer coverage reads them.
  let doneUnits: string[] = [];
  if (logPath !== null) {
    try {
      const facts = readLogFacts(logPath, handoff ? contextFromHandoff(handoff, skillName) : null);
      doneUnits = facts.units.filter((unit) => unit.result === 'done').map((unit) => unit.unit_id);
      logFailure = facts.outcome === 'FAILED'
        ? { code: 'LOG_RESULT_FAILED', field: 'result', evidence: 'FAILED result in log: ' + logPath, detail: 'FAILED result in log: ' + logPath }
        : facts.coverage.kind === 'residue'
          ? { code: 'LOG_RESIDUE', field: 'coverage', evidence: 'residue coverage in log: ' + logPath, detail: 'residue coverage in log: ' + logPath + ': ' + facts.coverage.obligations.join(', ') }
          : null;
      try {
        recordLeftoverProblems(logPath, facts, typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode', { dispatchKey: dispatch?.window_key ?? null, handoff, handoffPath: argsPath });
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
  const haltOrFailedMatch = typeof evidence === 'string' ? evidence.match(/HALT:[^\n]*|status:\s*failed/i) : null;
  const gateSkipReason = deliveryEvidence !== null ? `failed context delivery: ${deliveryEvidence}`
    : ctx.skillFailure !== undefined ? `skill failure: ${ctx.skillFailure}`
    : logFailureEvidence !== null ? logFailureEvidence
    : haltOrFailedMatch !== null ? `worker signal: ${haltOrFailedMatch[0]}`
    : null;
  const currentPhase = typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode';
  const gateRunResult = gateSkipReason === null && skill
    ? withSignalOrigin(originCtx, () => runVerificationGates(skill, skillName, handoff, currentPhase, openedAt, { dispatchKey: dispatch?.window_key ?? null, handoffPath: argsPath }))
    : { failed: false, produced: [] };
  const verificationGatesFailed = gateRunResult.failed;
  if (gateSkipReason !== null && skill) {
    try {
      recordSkippedUnknowns(skill, skillName, handoff, currentPhase, dispatch?.window_key ?? null, gateSkipReason);
    } catch (error) {
      emit('WARN', 'triage-record', `Skipped-check triage record failed: ${(error as Error).message}`, { skill: skillName });
    }
  }
  const failedGate = verificationGatesFailed && gateRunResult.produced.length > 0
    ? listPendingVerificationGates()[gateRunResult.produced[0]] ?? null
    : null;
  const failedGateId = verificationGatesFailed ? failedGate?.gateId ?? 'unknown' : null;
  const failureEvidence = deliveryEvidence ?? ctx.skillFailure ?? logFailureEvidence ?? (haltOrFailedMatch !== null
    ? haltOrFailedMatch[0]
    : failedGateId !== null
      ? 'verification gate failed: ' + failedGateId
      : null);
  // Every finding this dispatch produced is already accepted-current: the
  // residue is operator-acknowledged, so the gate run does not block the
  // completion (the accepted findings stay live until a rerun retires or
  // the acceptance voids).
  const gateExcused = gateRunResult.produced.length > 0
    && gateRunResult.produced.every((key) => {
      const disposition = residueDisposition(readHookState(true), checkerProblemId(key.split('::')[0], key.split('::').slice(1).join('::'), currentPhase), readResidueFreshness());
      return disposition.status === 'accepted' && disposition.current;
    });
  recordDispatchSkillFailure(dispatch, failureEvidence, deliveryEvidence === null && ctx.skillFailure !== undefined);
  if (failedGateId === null) {
    recordUnattributedFailureProblem(dispatch, failureEvidence, currentPhase);
  }

  if (deliveryEvidence === null && effort && effort.guarded && effort.status === 'unverified' && logPath) {
    putDeferredProgression(effort.dispatchId, { skillName, logPath, handoff_path: effort.handoffPath, opened_at: dispatch!.opened_at }, originCtx);
  }
  const effortEligible = effort === null || !effort.guarded || effort.status === 'verified' || effort.status === 'no-model-request';

  let completion: VerifiedCompletion | null = null;
  if (logPath && (failureEvidence === null || gateExcused)) {
    if (effortEligible) {
      const leaseScope: ProgressionLeaseScope | undefined = dispatch
        ? { sessionId: dispatch.session_id, leaseScoped: ctx.recheck === true ? false : isLeaseScoped(dispatch.skill, dispatch.handoff_path !== ''), held: held ?? null }
        : undefined;
      // Coverage the verified run proves, stamped before the freeze inside
      // the completion commit reads it; finalize keeps it only on a pass.
      if (dispatch !== null) {
        stampVerifiedUnits(dispatch.window_key, doneUnits);
      }
      completion = processVerifiedSkillCompletion({ skillName, logPath, handoff, handoffPath: isHandoffSkill ? argsPath : null, opened_at: openedAt, commitDispatch: dispatch, commitArgsPath: argsPath }, leaseScope);
    }
  }

  const haltMissingInputs = recordSkillHalt(typeof evidence === 'string' ? evidence : undefined, skillName);

  const result: CompletionResult = deliveryEvidence !== null ? blockedResult(skillName, 'CONTEXT_DELIVERY_FAILED', null, null, deliveryEvidence, logPath)
    : ctx.skillFailure !== undefined ? blockedResult(skillName, 'SKILL_FAILURE', null, null, ctx.skillFailure, logPath)
    : logFailure !== null ? blockedResult(skillName, logFailure.code, logPath, logFailure.field, logFailure.detail, logPath)
    : haltOrFailedMatch !== null && /^HALT:/i.test(haltOrFailedMatch[0])
      ? blockedResult(skillName, 'HALT', haltMissingInputs === null || argsPath === '' ? null : argsPath, haltMissingInputs === null ? null : haltMissingInputs.join(', '), haltOrFailedMatch[0], logPath)
    : haltOrFailedMatch !== null ? blockedResult(skillName, 'STATUS_FAILED', null, null, haltOrFailedMatch[0], logPath)
    : failedGateId !== null && !gateExcused ? blockedResult(skillName, 'GATE_FAILED', failedGate?.script ?? null, null, 'verification gate failed: ' + failedGateId, logPath)
    : logPath === null ? blockedResult(skillName, 'NO_LOG', null, 'outputs.log_path', 'skill output and handoff name no log path', null)
    : completion === null ? blockedResult(skillName, 'EFFORT_UNVERIFIED', logPath, null, 'effort evidence unverified; progression deferred', logPath)
    : completion.verification !== null && !completion.verification.passed
      ? verificationFailedResult(skillName, typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode', completion.verification, logPath)
    : completion.disposition === 'blocked'
      ? blockedResult(skillName, 'PROGRESSION_BLOCKED', null, completion.blockedReason?.startsWith('handoff-blueprint-mismatch') ? 'handoff.blueprint' : null, completion.blockedReason ?? 'progression blocked', logPath)
    : { outcome: 'passed', skill: skillName, log: logPath };
  return finalizeDispatchRecord(dispatch, skillName, result, doneUnits);
}

interface VerifiedCompletion {
  verification: DeliverableVerificationResult | null;
  disposition: VerificationDisposition;
  blockedReason: string | null;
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
    leftovers: [{ location: dispatch.log_path, obligation: 'dispatch-failure', effect: 'dispatch failed', evidence: evidence.startsWith('killed run:') ? evidence + '; recheck with ' + replayCommand(dispatch) : evidence, uncertainty: '', evidence_revision: evidenceRevision }],
    gateFindings: [],
    unrunChecks: [],
    hardBreaks: []
  }, { phase });
  saveTriageProblems([{ ...problem, dispatch: dispatch.window_key }]);
}

// Handoff unit ids, mirroring advance-phase handoffUnitIds (work.items,
// top-level unit_id, inputs.unit_id fallbacks).
function handoffUnitIdsLocal(handoff: ParsedHandoff | null): string[] {
  if (handoff === null) return [];
  const work = handoff.work;
  if (work && typeof work === 'object' && !Array.isArray(work)) {
    const items = (work as Record<string, unknown>).items;
    if (Array.isArray(items)) {
      const ids = items.flatMap((item): string[] => {
        const unitId = item && typeof item === 'object'
          ? (item as Record<string, unknown>).unit_id
          : undefined;
        return typeof unitId === 'string' && unitId !== '' ? [unitId] : [];
      });
      if (ids.length > 0) return ids;
    }
  }
  if (typeof handoff.unit_id === 'string' && handoff.unit_id !== '') return [handoff.unit_id];
  const inputUnit = handoff.inputs?.unit_id;
  return typeof inputUnit === 'string' && inputUnit !== '' ? [inputUnit] : [];
}

// Declared unit artifact paths from the outcomes store (authoritative keys)
// plus the handoff's own item outputs, per unit. Best-effort: unreadable
// stores contribute nothing.
function unitArtifactPaths(handoff: ParsedHandoff | null): Map<string, string[]> {
  const out = new Map<string, string[]>();
  if (handoff === null) return out;
  const units = handoffUnitIdsLocal(handoff);
  const manifestPath = typeof handoff.inputs?.manifest_path === 'string' ? handoff.inputs.manifest_path : null;
  if (manifestPath !== null) {
    const requests = readOutcomeUnits(path.dirname(resolveRepoPathField(manifestPath)));
    if (requests !== null) {
      for (const request of Object.values(requests)) {
        for (const unitId of units) {
          const revision = request.units[unitId]?.artifact_revision;
          if (revision !== undefined) {
            out.set(unitId, [...(out.get(unitId) ?? []), ...Object.keys(revision)]);
          }
        }
      }
    }
  }
  const work = handoff.work;
  const items = work && typeof work === 'object' && !Array.isArray(work)
    ? (work as Record<string, unknown>).items
    : undefined;
  if (Array.isArray(items)) {
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const record = item as Record<string, unknown>;
      if (typeof record.unit_id !== 'string' || record.unit_id === '') continue;
      const extra = [record.output_path, record.path].filter((value): value is string => typeof value === 'string' && value !== '');
      if (extra.length > 0) out.set(record.unit_id, [...(out.get(record.unit_id) ?? []), ...extra]);
    }
  }
  return out;
}

function hashArtifacts(paths: string[]): Record<string, string> {
  const hashed: Record<string, string> = {};
  for (const declared of [...new Set(paths)].sort()) {
    try {
      const abs = resolveDeclaredArtifact(declared);
      if (abs !== '' && fs.existsSync(abs) && fs.statSync(abs).isFile()) {
        hashed[declared] = crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
      }
    } catch {
      // Unreadable artifact: omitted, never trusted.
    }
  }
  return hashed;
}

// Shared record-time context for triage problems and gate runs: dispatch
// linkage plus artifact/request/attempt bindings. Identity (problem ids,
// finding keys) never depends on these bindings.
export interface ProblemRecordContext {
  dispatchKey: string | null;
  units: string[];
  artifacts: Record<string, string>;
  perUnitArtifacts: Map<string, Record<string, string>>;
  // state.md phase_entered_at the runs under this context execute under.
  enteredAt: number | null;
  manifest?: { path: string; sha: string };
  attempt?: { path: string | null; id: string; inputs_sha: string };
  evaluator?: { manifest_path: string; request_id: string; unit_revisions: Record<string, { attempt_id: string; input_revision: string }> };
}

// Minimal outcome-store read: unit artifact keys plus request existence.
// Unlike readOutcomes this skips the full currency computation, which the
// disposition recheck (not the recorder) owns.
function readOutcomeUnits(manifestDir: string): Record<string, { units: Record<string, { artifact_revision?: Record<string, string>; attempt_id: string; input_revision: string }> }> | null {
  try {
    const file = path.join(manifestDir, 'unit-outcomes.json');
    if (!fs.existsSync(file)) return null;
    const store = JSON.parse(fs.readFileSync(file, 'utf8')) as { requests?: unknown };
    if (store === null || typeof store !== 'object' || !('requests' in store)) return null;
    return (store as { requests: Record<string, { units: Record<string, { artifact_revision?: Record<string, string>; attempt_id: string; input_revision: string }> }> }).requests;
  } catch {
    return null;
  }
}

// The published build behind handoff project_path, resolved through the
// builder's own record: the revision the dist-inspecting gates executed on.
function resolveRunBuild(handoff: ParsedHandoff | null): TriageBuildBinding | undefined {
  const projectPath = typeof handoff?.inputs?.project_path === 'string' && handoff.inputs.project_path !== ''
    ? handoff.inputs.project_path
    : null;
  if (projectPath === null) return undefined;
  try {
    const record = readPublishedBuildRecord(projectPath);
    const root = typeof record?.built_root === 'string' && record.built_root !== '' ? record.built_root : null;
    if (root === null) return undefined;
    return {
      project_path: projectPath,
      root,
      tree_sha: treeHashSync(resolveRepoPathField(root), []),
      build_id: typeof record?.build_id === 'string' ? record.build_id : '',
      built_at: typeof record?.built_at === 'string' || typeof record?.built_at === 'number' ? String(record.built_at) : ''
    };
  } catch {
    return undefined;
  }
}

export function problemRecordContext(handoff: ParsedHandoff | null, handoffPath: string | null, dispatchKey: string | null): ProblemRecordContext {
  const units = handoffUnitIdsLocal(handoff);
  const perUnit = unitArtifactPaths(handoff);
  const perUnitArtifacts = new Map<string, Record<string, string>>();
  for (const [unitId, paths] of perUnit) perUnitArtifacts.set(unitId, hashArtifacts(paths));
  const artifacts: Record<string, string> = {};
  for (const hashed of perUnitArtifacts.values()) Object.assign(artifacts, hashed);
  const ctx: ProblemRecordContext = { dispatchKey, units, artifacts, perUnitArtifacts, enteredAt: readResidueFreshness().phaseEnteredAt };
  const manifestPath = typeof handoff?.inputs?.manifest_path === 'string' ? handoff.inputs.manifest_path : null;
  if (manifestPath !== null) {
    try {
      const abs = resolveRepoPathField(manifestPath);
      if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
        ctx.manifest = { path: normalizeRepoRelative(manifestPath), sha: crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex') };
        const manifest = loadYaml(fs.readFileSync(abs, 'utf8')) as { blueprint?: unknown; output_dir?: unknown; units?: unknown };
        const requestId = requestIdFor(manifest);
        const requests = readOutcomeUnits(path.dirname(abs));
        if (requests?.[requestId] !== undefined) {
          ctx.evaluator = {
            manifest_path: normalizeRepoRelative(manifestPath),
            request_id: requestId,
            unit_revisions: Object.fromEntries(Object.entries(requests[requestId].units).map(([unitId, unit]) =>
              [unitId, { attempt_id: unit.attempt_id, input_revision: unit.input_revision }]))
          };
        }
      }
    } catch {
      // Unreadable manifest or store: attempt bindings still apply.
    }
  }
  if (handoff !== null) {
    ctx.attempt = {
      path: handoffPath === null ? null : normalizeRepoRelative(handoffPath),
      id: typeof handoff.id === 'string' ? handoff.id : '',
      inputs_sha: crypto.createHash('sha256').update(canonicalJson(handoff.inputs ?? null)).digest('hex')
    };
  }
  return ctx;
}

function bindingsFor(ctx: ProblemRecordContext | null, artifacts: Record<string, string>, opts?: { unitIds?: string[]; build?: TriageBuildBinding }): TriageBindings | undefined {
  if (ctx === null) return undefined;
  const evaluator = ctx.evaluator !== undefined && opts?.unitIds !== undefined && opts.unitIds.length > 0
    ? { ...ctx.evaluator, unit_ids: opts.unitIds, unit_revisions: Object.fromEntries(Object.entries(ctx.evaluator.unit_revisions).filter(([unitId]) => opts.unitIds!.includes(unitId))) }
    : undefined;
  const build = opts?.build;
  if (ctx.attempt === undefined && ctx.manifest === undefined && evaluator === undefined && build === undefined && Object.keys(artifacts).length === 0) return undefined;
  const bindings: TriageBindings = { artifacts };
  if (ctx.manifest !== undefined) bindings.manifest = ctx.manifest;
  if (ctx.attempt !== undefined) bindings.attempt = ctx.attempt;
  if (evaluator !== undefined) bindings.evaluator = evaluator;
  if (build !== undefined) bindings.build = build;
  return bindings;
}

/**
 * Persist leftover triage problems from a successfully read log: one per
 * residue obligation plus one per unit carrying findings. Logs are the
 * evidence, so the log bytes are the evidence revision. Never claims
 * harmlessness: worker prose is the problem statement, not proof.
 */
export function recordLeftoverProblems(logPath: string, facts: LogFacts, phase: string, extra?: { dispatchKey: string | null; handoff: ParsedHandoff | null; handoffPath: string | null }): void {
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
    return;
  }
  const ctx = extra === undefined ? null : problemRecordContext(extra.handoff, extra.handoffPath, extra.dispatchKey);
  const problems = buildTriageProblems({ leftovers, gateFindings: [], unrunChecks: [], hardBreaks: [] }, { phase });
  if (ctx !== null) {
    for (const problem of problems) {
      problem.dispatch = ctx.dispatchKey;
      const unitArtifacts = ctx.perUnitArtifacts.get(problem.obligation);
      const bindings = bindingsFor(ctx, unitArtifacts ?? {}, unitArtifacts === undefined ? undefined : { unitIds: [problem.obligation] });
      if (bindings !== undefined) problem.bindings = bindings;
    }
  }
  saveTriageProblems(problems);
}

const RUNNER_ERROR_GATE_ID = 'runner-error';
const SKIP_REASON_MAX = 300;

/**
 * Record the unknown outcome when the gate runner itself errors before
 * producing check results.
 */
export function recordRunnerUnknown(skillName: string, phase: string, reason: string, dispatchKey: string | null = null): void {
  const problems = buildTriageProblems({
    leftovers: [],
    gateFindings: [],
    unrunChecks: [{ gateId: RUNNER_ERROR_GATE_ID, location: `unknown:${skillName}:runner:${phase}`, obligation: phase, evidence_revision: `run:${skillName}:${phase}`, detail: reason }],
    hardBreaks: []
  }, { phase });
  problems[0].dispatch = dispatchKey;
  saveTriageProblems(problems);
}

/**
 * Record unknown problems for applicable checks the runner never executed
 * because terminal failure skipped it. Binding-skipped gates are not
 * applicable and record nothing; route-bound gates with an unresolvable
 * route are unknown rather than skipped. Identity is stable per gate so
 * repeated skips merge and a later run clears them via recordGateRun.
 */
export function recordSkippedUnknowns(
  skill: SkillInfo,
  skillName: string,
  handoff: ParsedHandoff | null,
  currentPhase: string,
  dispatchKey: string | null,
  reason: string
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
      detail: `skipped: ${summary}`
    });
  }
  if (unrunChecks.length === 0) return;
  const problems = buildTriageProblems({ leftovers: [], gateFindings: [], unrunChecks, hardBreaks: [] }, { phase: currentPhase });
  for (const problem of problems) problem.dispatch = dispatchKey;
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
    observed: { models: [], efforts: [], hook_effort_level: null, host_versions: [], assistant_messages: 0 },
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
      supersedes: null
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

function finalizeDispatchRecord(dispatch: SkillDispatch | null, skillName: string, result: CompletionResult, doneUnits: string[] = []): CompletionResult {
  const line = formatCompletionNotice(result);
  if (dispatch) {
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

interface SkillCompletionInput {
  skillName: string;
  logPath: string;
  handoff: ParsedHandoff | null;
  handoffPath: string | null;
  // Admission time of the dispatch record; null when no record existed.
  // Copied nowhere else; the checked progression path consumes it.
  opened_at: number | null;
  commitDispatch: SkillDispatch | null;
  commitArgsPath: string;
}

function processDirectSkillCompletion(input: SkillCompletionInput, leaseScope?: ProgressionLeaseScope): VerifiedCompletion {
  const verificationResult = evaluateVerificationDisposition({
    skillName: input.skillName.toLowerCase(),
    logPath: input.logPath,
    handoff: input.handoff,
    handoffPath: input.handoffPath || null
  });
  // F1: a blocked disposition commits nothing; the commit key stays unmarked.
  if (verificationResult.disposition !== 'blocked') {
    try {
      commitVerifiedStepOutputs(input.commitDispatch, input.skillName, input.commitArgsPath, input.handoff, input.opened_at, {
        blueprint: null,
        step: input.skillName,
        index: 0,
        total: 0
      });
    } catch (error) {
      console.error(`[skill-completion] step commit warning: ${(error as Error).message}`);
    }
  }
  processProgression({
    skillName: input.skillName.toLowerCase(),
    logPath: input.logPath,
    mode: 'direct',
    opened_at: input.opened_at,
    verificationDisposition: verificationResult.disposition
  }, leaseScope);
  return { verification: verificationResult.verification ?? null, disposition: verificationResult.disposition, blockedReason: verificationResult.blockedReason ?? null };
}

function processVerifiedSkillCompletion(input: SkillCompletionInput, leaseScope?: ProgressionLeaseScope): VerifiedCompletion {
  if (input.handoff?.mode !== 'blueprint') {
    return processDirectSkillCompletion(input, leaseScope);
  }
  const phaseRead = readEffectivePhaseSnapshot();
  const verificationResult = evaluateVerificationDisposition({
    skillName: input.skillName.toLowerCase(),
    logPath: input.logPath,
    handoff: input.handoff,
    handoffPath: input.handoffPath || null,
    phaseResolution: phaseRead.resolution
  });
  if (phaseRead.kind === 'missing-state' || phaseRead.resolution.status !== 'resolved') {
    return { verification: verificationResult.verification ?? null, disposition: verificationResult.disposition, blockedReason: verificationResult.blockedReason ?? null };
  }
  // F1: a blocked disposition commits nothing and leaves the key unmarked;
  // position resolves from the same snapshot inside the fail-open boundary.
  if (verificationResult.disposition !== 'blocked') {
    try {
      commitVerifiedStepOutputs(input.commitDispatch, input.skillName, input.commitArgsPath, input.handoff, input.opened_at, blueprintCommitPosition(input.handoff, phaseRead.resolution));
    } catch (error) {
      console.error(`[skill-completion] step commit warning: ${(error as Error).message}`);
    }
  }
  processProgression({
    skillName: input.skillName.toLowerCase(),
    logPath: input.logPath,
    mode: 'blueprint',
    blueprintName: phaseRead.resolution.blueprint,
    phaseName: typeof input.handoff?.phase === 'string' ? input.handoff.phase : undefined,
    scope: typeof input.handoff?.scope === 'string' ? input.handoff.scope : undefined,
    blueprintPhases: verificationResult.blueprintPhases,
    phaseResolution: phaseRead.resolution,
    phaseSnapshot: phaseRead.snapshot,
    phaseStateContent: phaseRead.content,
    opened_at: input.opened_at,
    verificationDisposition: verificationResult.disposition,
    verificationFailed: verificationResult.verification !== undefined && !verificationResult.verification.passed
  }, leaseScope);
  return { verification: verificationResult.verification ?? null, disposition: verificationResult.disposition, blockedReason: verificationResult.blockedReason ?? null };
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

/**
 * Per-run cache for lazy gate-arg bindings: project_path resolves once, and
 * the published build record behind ${dist_root} is read at most once.
 */
interface GateArgBinding {
  handoff: ParsedHandoff | null;
  openedAt: number | null;
  types: Map<string, string | undefined>;
  projectPath?: GateArgResolution;
  distRoot?: GateArgResolution;
}

type GateArgResolution =
  | { ok: true; value: string }
  | { ok: false; code: 'GATE_INPUT_UNBOUND'; key: string; reason: string }
  | { ok: false; code: 'GATE_DIST_ROOT_FOREIGN_BUILD'; key: 'dist_root'; detail: string };

/**
 * Bind one key against the skill's declarations: undeclared and untyped keys
 * fail, a path-typed key resolves once to an absolute repo path, every other
 * type passes the carried string through unchanged.
 */
function bindDeclaredKey(key: string, binding: GateArgBinding): GateArgResolution {
  if (!binding.types.has(key)) {
    return { ok: false, code: 'GATE_INPUT_UNBOUND', key, reason: 'is undeclared' };
  }
  const type = binding.types.get(key);
  if (type === undefined) {
    return { ok: false, code: 'GATE_INPUT_UNBOUND', key, reason: 'is untyped' };
  }
  const outputs = binding.handoff?.outputs as Record<string, unknown> | undefined;
  const carried = binding.handoff?.inputs?.[key];
  const value = typeof carried === 'string' && carried !== ''
    ? carried
    : outputs?.[key];
  if (typeof value !== 'string' || value === '') {
    return { ok: false, code: 'GATE_INPUT_UNBOUND', key, reason: 'has no bound value' };
  }
  return { ok: true, value: type === 'path' ? resolveRepoPathField(value) : value };
}

function resolveGateProjectPath(binding: GateArgBinding): GateArgResolution {
  if (!binding.projectPath) {
    binding.projectPath = bindDeclaredKey('project_path', binding);
  }
  return binding.projectPath;
}

// ${dist_root} binds only the build record this dispatch published for the
// resolved project path; a handoff-carried dist_root input never substitutes.
function resolveGateDistRoot(binding: GateArgBinding): GateArgResolution {
  if (!binding.distRoot) {
    binding.distRoot = resolveGateDistRootUncached(binding);
  }
  return binding.distRoot;
}

function resolveGateDistRootUncached(binding: GateArgBinding): GateArgResolution {
  const projectPath = resolveGateProjectPath(binding);
  if (!projectPath.ok) return projectPath;

  const foreign = (reason: string): GateArgResolution => ({
    ok: false,
    code: 'GATE_DIST_ROOT_FOREIGN_BUILD',
    key: 'dist_root',
    detail: 'project ' + projectPath.value + ' ' + reason + ' (opened_at ' + (binding.openedAt ?? 'none') + ')'
  });

  if (binding.openedAt === null) {
    return foreign('cannot bind dist_root: no dispatch opened_at window');
  }
  const record = readPublishedBuildRecord(projectPath.value);
  if (record === null) {
    return foreign('has no .build-published.json record');
  }
  const builtAt = typeof record.built_at === 'number' && Number.isFinite(record.built_at)
    ? record.built_at
    : typeof record.built_at === 'string'
      ? Date.parse(record.built_at)
      : Number.NaN;
  if (!Number.isFinite(builtAt)) {
    return foreign('record has no numeric built_at');
  }
  if (builtAt < binding.openedAt) {
    return foreign('record built_at ' + builtAt + ' predates dispatch');
  }
  if (typeof record.built_root !== 'string' || record.built_root === '') {
    return foreign('record has no built_root');
  }
  return { ok: true, value: record.built_root };
}

/**
 * Bind every ${key} placeholder in one arg. Unbound keys and empty bindings
 * fail the gate before launch; the empty-string drop of unresolved args is
 * gone, so a launchable args list is fully resolved by construction.
 */
function resolveGateArg(template: string, binding: GateArgBinding): GateArgResolution {
  let failure: Exclude<GateArgResolution, { ok: true }> | null = null;
  const value = template.replace(/\$\{(\w+)\}/g, (_: string, key: string): string => {
    if (failure) return '';
    let result: GateArgResolution;
    if (key === 'dist_root') {
      result = resolveGateDistRoot(binding);
    } else {
      result = bindDeclaredKey(key, binding);
    }
    if (!result.ok) {
      failure = result;
      return '';
    }
    return result.value;
  });
  if (failure) return failure;
  return { ok: true, value };
}

/**
 * Resolve the route this completion dispatched on, mirroring buildContext's
 * resolveRouteName: a blueprint handoff must resolve its phase (unresolvable
 * phase means unresolvable route even when handoff.route is set), a resolved
 * phase with no route on a routed skill is unresolved, then a non-empty
 * handoff.route wins over the phase route. No blueprint: handoff.route or
 * unresolved.
 */
function resolveDispatchRoute(
  handoff: ParsedHandoff | null,
  skillName: string,
  skill: SkillInfo
): { route: string; reason?: undefined } | { route: null; reason: string } {
  if (handoff?.blueprint) {
    const resolution = resolveHandoffPhaseDetailed(handoff, skillName || handoff.skill);
    if (resolution.status !== 'resolved') {
      return { route: null, reason: resolution.reason };
    }
    const phaseRoute = phaseRouteForSkill(resolution.phase, skillName || handoff.skill || '');
    if (phaseRoute === undefined && !skill.batch && skill.routes && Object.keys(skill.routes).length > 0) {
      return {
        route: null,
        reason: 'phase ' + resolution.phase.name + ' in blueprint ' + handoff.blueprint + ' declares no route; add route: to the phase'
      };
    }
    const override = typeof handoff.route === 'string' ? handoff.route.trim() : '';
    if (override !== '') {
      return { route: override };
    }
    if (typeof phaseRoute === 'string') {
      return { route: phaseRoute };
    }
    return { route: null, reason: 'phase ' + resolution.phase.name + ' resolved no route' };
  }
  const directRoute = typeof handoff?.route === 'string' ? handoff.route.trim() : '';
  if (directRoute !== '') {
    return { route: directRoute };
  }
  return { route: null, reason: 'handoff carries no blueprint or route' };
}

// Shared gate applicability: the runner and the skip-unknown recorder read
// the same binding match. dispatchRoute null matches nothing route-bound;
// callers that cannot resolve a route treat route-bound gates as unknown
// rather than skipped.
function gateBindingMatches(gate: Record<string, unknown>, currentPhase: string, dispatchRoute: { route: string } | null): boolean {
  if (Array.isArray(gate.routes)) {
    return dispatchRoute !== null && gate.routes.includes(dispatchRoute.route);
  }
  if (Array.isArray(gate.phases)) {
    return gate.phases.includes(currentPhase) || gate.phases.includes('*');
  }
  if (typeof gate.phase === 'string') {
    return gate.phase === currentPhase || gate.phase === '*';
  }
  return true;
}

function failGate(skillName: string, gateId: string, script: string, phase: string, output: string, ctx: ProblemRecordContext | null = null, build?: TriageBuildBinding): string {
  const finding_id: string = crypto.createHash('sha256').update(canonicalJson({
    skill: skillName,
    phase,
    entered_at: ctx?.enteredAt ?? null,
    unit_ids: ctx === null ? [] : [...ctx.units].sort(),
    output
  })).digest('hex').slice(0, 16);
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
    const bindings: TriageBindings | undefined = bindingsFor(ctx, ctx.artifacts, { unitIds: ctx.units, build });
    if (bindings !== undefined) problems[0].bindings = bindings;
  }
  setPendingVerificationGate({ skill: skillName, gateId, script, phase, output, finding_id, origin: scopedSignalOrigin?.origin ?? null, isRetired: scopedSignalOrigin?.isRetired, unit_ids: ctx !== null && ctx.units.length > 0 ? [...ctx.units].sort() : null }, problems);
  return `${gateId}::${finding_id}`;
}

function runVerificationGates(
  skill: SkillInfo,
  skillName: string,
  handoff: ParsedHandoff | null,
  currentPhase: string,
  openedAt: number | null,
  recordCtx?: { dispatchKey: string | null; handoffPath: string | null }
): { failed: boolean; produced: string[] } {
  const problemCtx = problemRecordContext(handoff, recordCtx?.handoffPath ?? null, recordCtx?.dispatchKey ?? null);
  // The work this run finished: its phase entry plus unit scope, and the
  // findings it produced. recordGateRun retires earlier findings for the
  // same work.
  const produced: string[] = [];
  const runWork = (): { entered_at: number | null; unit_ids: string[] | null; produced: string[] } => ({
    entered_at: problemCtx.enteredAt,
    unit_ids: problemCtx.units.length > 0 ? [...problemCtx.units].sort() : null,
    produced
  });
  const gateRun = (gateId: string, build?: TriageBuildBinding): string[] =>
    recordGateRun(skillName, gateId, currentPhase, Date.now(), problemCtx.artifacts, build, runWork()).retired;
  // Dist-tree hashing runs at most once per gate run, and only when a gate
  // actually inspects the published build.
  let cachedBuild: TriageBuildBinding | undefined;
  let buildResolved = false;
  const gateBuild = (usesDist: boolean): TriageBuildBinding | undefined => {
    if (!usesDist) return undefined;
    if (!buildResolved) {
      buildResolved = true;
      cachedBuild = resolveRunBuild(handoff);
    }
    return cachedBuild;
  };
  try {
    const skillDir = path.dirname(skill.path);
    const gatesFile = path.join(skillDir, 'verification-gates.json');

    if (!fs.existsSync(gatesFile)) return { failed: false, produced };

    let gatesConfig: unknown;
    try {
      gatesConfig = JSON.parse(fs.readFileSync(gatesFile, 'utf8'));
    } catch (parseError) {
      produced.push(failGate(skillName, 'parse-error', gatesFile, currentPhase, `Failed to parse verification-gates.json: ${(parseError as Error).message}`, problemCtx));
      emit('WARN', 'verification-gate-parse-error', `Could not parse ${gatesFile}`, { skill: skillName });
      return { failed: true, produced };
    }

    const gates = Array.isArray((gatesConfig as { gates?: unknown }).gates)
      ? (gatesConfig as { gates: Array<Record<string, unknown>> }).gates
      : [];

    // Bind every launchable gate's routes: list against the skill's declared
    // routes before any matching or launch; undeclared names and malformed
    // bindings fail closed with nothing launched. The dispatch route resolves
    // once, only when the file carries a routes-bound gate, since blueprint
    // resolution reads orchestrator state.
    const routeBoundGates = gates.filter((gate) => gate.enabled !== false && gate.blocking === true && gate.routes !== undefined);
    for (const gate of routeBoundGates) {
      const routeGateId = typeof gate.id === 'string' ? gate.id : 'unknown';
      if (!Array.isArray(gate.routes) || gate.phases !== undefined || gate.phase !== undefined) {
        produced.push(failGate(
          skillName,
          routeGateId,
          typeof gate.script === 'string' ? gate.script : 'verification-gates.json',
          currentPhase,
          'GATE_BINDING_CONFLICT: gate "' + routeGateId + '" declares a malformed binding; a gate carries exactly one binding key: routes, or the legacy phases/phase', problemCtx
        ));
        return { failed: true, produced };
      }
      for (const routeName of gate.routes) {
        const declared = skill.routes !== null && Object.prototype.hasOwnProperty.call(skill.routes, routeName);
        if (!declared) {
          produced.push(failGate(
            skillName,
            routeGateId,
            typeof gate.script === 'string' ? gate.script : 'verification-gates.json',
            currentPhase,
            'GATE_ROUTE_UNDECLARED: gate "' + routeGateId + '" binds route "' + String(routeName) + '" which is not a key of ' + skillName + ' routes:', problemCtx
          ));
          return { failed: true, produced };
        }
      }
    }

    let dispatchRoute: { route: string } | null = null;
    if (routeBoundGates.length > 0) {
      const resolved = resolveDispatchRoute(handoff, skillName, skill);
      if (resolved.route === null) {
        const named = routeBoundGates.map((g) => (typeof g.id === 'string' ? g.id : 'unknown')).join(', ');
        produced.push(failGate(
          skillName,
          routeBoundGates.length === 1 && typeof routeBoundGates[0].id === 'string' ? routeBoundGates[0].id : 'route-unresolved',
          'verification-gates.json',
          currentPhase,
          'GATE_ROUTE_UNRESOLVED: skill ' + skillName + ' gates [' + named + '] are route-bound and the completion resolved no route: ' + resolved.reason, problemCtx
        ));
        return { failed: true, produced };
      }
      dispatchRoute = resolved;
    }

    const gateArgBinding: GateArgBinding = { handoff, openedAt, types: loadDeclaredArgTypes(skillDir) };
    let failed = false;

    gateLoop: for (const gate of gates) {
      if (gate.enabled === false) continue;
      if (gate.blocking !== true) continue;
      const gateType = typeof gate.type === 'string' ? gate.type : 'script';

      if (!gateBindingMatches(gate, currentPhase, dispatchRoute)) continue;

      if (gateType !== 'script' && gateType !== 'evidence') {
        emit(
          'WARN',
          'verification-gate-invalid-type',
          `Gate "${String(gate.id || 'unknown')}" has unsupported type "${gateType}"`,
          { gateId: gate.id, skill: skillName, gateType }
        );
        produced.push(failGate(
          skillName,
          typeof gate.id === 'string' ? gate.id : 'invalid-type',
          typeof gate.script === 'string' ? gate.script : 'verification-gates.json',
          currentPhase,
          `Unsupported gate type "${gateType}" in verification-gates.json`, problemCtx
        ));
        failed = true;
        continue;
      }

      if (gateType === 'evidence') {
        const evidence = typeof gate.evidence === 'object' && gate.evidence !== null
          ? gate.evidence as Record<string, unknown>
          : {};
        const mustContain = Array.isArray(evidence.mustContain)
          ? evidence.mustContain.filter((value): value is string => typeof value === 'string')
          : [];
        const mustNotContain = Array.isArray(evidence.mustNotContain)
          ? evidence.mustNotContain.filter((value): value is string => typeof value === 'string')
          : [];
        const mustMatch = Array.isArray(evidence.mustMatch)
          ? evidence.mustMatch.filter((value): value is string => typeof value === 'string')
          : [];
        const evidenceUsesDist = typeof evidence.path === 'string' && evidence.path.includes('${dist_root}');
        const evidenceBuild = gateBuild(evidenceUsesDist);
        let sourcePathRaw: string | undefined;
        if (typeof evidence.path === 'string') {
          const bound = resolveGateArg(evidence.path, gateArgBinding);
          if (!bound.ok) {
            emit(
              'WARN',
              'verification-gate-evidence-unbound-path',
              'Evidence gate "' + String(gate.id || 'unknown') + '" evidence.path failed binding',
              { gateId: gate.id, skill: skillName }
            );
            produced.push(failGate(
              skillName,
              typeof gate.id === 'string' ? gate.id : 'unknown',
              'evidence',
              currentPhase,
              bound.code === 'GATE_DIST_ROOT_FOREIGN_BUILD'
                ? bound.code + ': evidence gate "' + String(gate.id || 'unknown') + '" ' + bound.detail
                : 'GATE_INPUT_UNBOUND: evidence gate "' + String(gate.id || 'unknown') + '" evidence.path placeholder "' + bound.key + '" ' + bound.reason, problemCtx
            ));
            failed = true;
            continue;
          }
          sourcePathRaw = bound.value;
        } else {
          sourcePathRaw = handoff?.outputs?.log_path;
        }

        if (!sourcePathRaw) {
          emit(
            'WARN',
            'verification-gate-evidence-missing-path',
            `Evidence gate "${String(gate.id || 'unknown')}" has no source path`,
            { gateId: gate.id, skill: skillName }
          );
          produced.push(failGate(
            skillName,
            typeof gate.id === 'string' ? gate.id : 'unknown',
            'evidence',
            currentPhase,
            `Evidence gate "${String(gate.id || 'unknown')}" missing evidence.path and no handoff.outputs.log_path available`, problemCtx
          ));
          failed = true;
          continue;
        }

        const sourcePath = resolveRepoPathField(sourcePathRaw);
        if (!fs.existsSync(sourcePath)) {
          emit(
            'WARN',
            'verification-gate-evidence-file-missing',
            `Evidence file not found for gate "${String(gate.id || 'unknown')}"`,
            { gateId: gate.id, skill: skillName, sourcePath }
          );
          produced.push(failGate(
            skillName,
            typeof gate.id === 'string' ? gate.id : 'unknown',
            'evidence',
            currentPhase,
            `Evidence file not found: ${sourcePath}`, problemCtx
          ));
          failed = true;
          continue;
        }

        let evidenceContent = '';
        try {
          evidenceContent = fs.readFileSync(sourcePath, 'utf8');
        } catch (error) {
          emit(
            'WARN',
            'verification-gate-evidence-read-error',
            `Could not read evidence file for gate "${String(gate.id || 'unknown')}"`,
            { gateId: gate.id, skill: skillName }
          );
          produced.push(failGate(
            skillName,
            typeof gate.id === 'string' ? gate.id : 'unknown',
            'evidence',
            currentPhase,
            `Could not read evidence file: ${(error as Error).message}`, problemCtx
          ));
          failed = true;
          continue;
        }

        const violations: string[] = [];
        for (const needle of mustContain) {
          if (!evidenceContent.includes(needle)) {
            violations.push(`missing required evidence token: ${needle}`);
          }
        }
        for (const needle of mustNotContain) {
          if (evidenceContent.includes(needle)) {
            violations.push(`forbidden evidence token present: ${needle}`);
          }
        }
        for (const pattern of mustMatch) {
          try {
            const regex = new RegExp(pattern, 'm');
            if (!regex.test(evidenceContent)) {
              violations.push(`missing required evidence regex: ${pattern}`);
            }
          } catch {
            violations.push(`invalid regex in mustMatch: ${pattern}`);
          }
        }

        if (violations.length > 0) {
          const output = `Evidence gate "${String(gate.id || 'unknown')}" failed:\n- ${violations.join('\n- ')}`;
          emit(
            'WARN',
            'verification-gate-evidence-fail',
            `Evidence gate "${String(gate.id || 'unknown')}" FAILED for ${skillName}.`,
            { gateId: gate.id, skill: skillName, output }
          );
          produced.push(failGate(
            skillName,
            typeof gate.id === 'string' ? gate.id : 'unknown',
            'evidence',
            currentPhase,
            output, problemCtx, evidenceBuild
          ));
          if (typeof gate.id === 'string') gateRun(gate.id, evidenceBuild);
          failed = true;
          continue;
        }

        const retiredEvidence = typeof gate.id === 'string' ? gateRun(gate.id, evidenceBuild) : [];
        if (retiredEvidence.length > 0) {
          emit('INFO', 'verification-gate-resolved', `Previously failing gate "${String(gate.id)}" now passes - unblocked`, {
            gateId: gate.id,
            skill: skillName
          });
        } else {
          emit('INFO', 'verification-gate-pass', `Gate "${String(gate.id)}" passed`, {
            gateId: gate.id,
            skill: skillName
          });
        }
        continue;
      }

      const scriptPath = path.join(skillDir, typeof gate.script === 'string' ? gate.script : '');
      if (!fs.existsSync(scriptPath)) {
        emit('WARN', 'verification-gate-missing', `Gate script not found: ${String(gate.script || '')}`, {
          gateId: gate.id
        });
        produced.push(failGate(
          skillName,
          typeof gate.id === 'string' ? gate.id : 'unknown',
          typeof gate.script === 'string' ? gate.script : '',
          currentPhase,
          `Gate script not found: ${scriptPath}`, problemCtx
        ));
        failed = true;
        continue;
      }

      const rawArgs = Array.isArray(gate.args)
        ? gate.args.filter((value): value is string => typeof value === 'string')
        : [];
      const argsBuild = gateBuild(rawArgs.some((arg) => arg.includes('${dist_root}')));
      const resolvedArgs: string[] = [];
      for (let argIndex = 0; argIndex < rawArgs.length; argIndex += 1) {
        const bound = resolveGateArg(rawArgs[argIndex], gateArgBinding);
        if (!bound.ok) {
          produced.push(failGate(
            skillName,
            typeof gate.id === 'string' ? gate.id : 'unknown',
            typeof gate.script === 'string' ? gate.script : '',
            currentPhase,
            bound.code === 'GATE_DIST_ROOT_FOREIGN_BUILD'
              ? bound.code + ': gate "' + String(gate.id || 'unknown') + '" ' + bound.detail
              : 'GATE_INPUT_UNBOUND: gate "' + String(gate.id || 'unknown') + '" arg ' + argIndex + ' placeholder "' + bound.key + '" ' + bound.reason, problemCtx
          ));
          failed = true;
          continue gateLoop;
        }
        resolvedArgs.push(bound.value);
      }
      const timeout = typeof gate.timeout_ms === 'number' ? gate.timeout_ms : 30000;
      const result = spawnSync(process.execPath, [scriptPath, ...resolvedArgs], {
        timeout,
        stdio: 'pipe',
        cwd: resolveInRepo('.'),
        shell: false
      });

      if (result.status !== 0) {
        const output = (result.stderr?.toString() || '') + (result.stdout?.toString() || '');
        emit('WARN', 'verification-gate-fail', `Gate "${String(gate.id || 'unknown')}" FAILED for ${skillName}. Fix issues before proceeding.`, {
          gateId: gate.id,
          skill: skillName,
          output
        });
        produced.push(failGate(
          skillName,
          typeof gate.id === 'string' ? gate.id : 'unknown',
          typeof gate.script === 'string' ? gate.script : '',
          currentPhase,
          output, problemCtx, argsBuild
        ));
        if (typeof gate.id === 'string') gateRun(gate.id, argsBuild);
        failed = true;
        continue;
      }

      const retired = typeof gate.id === 'string' ? gateRun(gate.id, argsBuild) : [];
      if (retired.length > 0) {
        emit('INFO', 'verification-gate-resolved', `Previously failing gate "${String(gate.id)}" now passes - unblocked`, {
          gateId: gate.id,
          skill: skillName
        });
      } else {
        emit('INFO', 'verification-gate-pass', `Gate "${String(gate.id)}" passed`, {
          gateId: gate.id,
          skill: skillName
        });
      }
    }

    return { failed, produced };
  } catch (gateLoadError) {
    try {
      recordRunnerUnknown(skillName, currentPhase, (gateLoadError as Error).message, recordCtx?.dispatchKey ?? null);
    } catch {
      // Triage recording must not mask the fail-closed gate record.
    }
    setPendingVerificationGate({
      skill: skillName,
      gateId: 'runner-error',
      script: 'verification-gates.json',
      phase: currentPhase,
      output: `Verification gate runner error: ${(gateLoadError as Error).message}`,
      origin: scopedSignalOrigin?.origin ?? null,
      isRetired: scopedSignalOrigin?.isRetired
    });
    emit(
      'WARN',
      'verification-gate-error',
      `Verification gate runner error (fail-closed): ${(gateLoadError as Error).message}`,
      { skill: skillName }
    );
    return { failed: true, produced };
  }
}

function closeSkillDeclaredOutputWindow(argsPath: string): void {
  if (!argsPath) return;
  try {
    closeDeclaredOutputWindow(normalizeRepoRelative(argsPath));
  } catch (error) {
    console.error(`[posttool-skill] Declared-output window close warning: ${(error as Error).message}`);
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
  emit('INFO', 'killed-run-no-log', 'Skill returned without writing its log; treating the run as killed', {
    resolvedPath: logPath,
    declaredPath: declared
  });
}
