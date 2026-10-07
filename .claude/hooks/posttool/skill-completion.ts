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
 * clearing, pending-log record, residue/HALT/failed veto, verification
 * gates, verified completion, HALT record); (4) finalize completed_at, plus
 * a queued operator notice for background (agent-bound) completions.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { normalizeRepoRelative, resolveInRepo, resolveRepoPathField } from '../infrastructure/paths';
import { emit } from '../infrastructure/hook-logger';
import { getSkillByName } from '../infrastructure/skill-registry';
import { readEffectivePhaseSnapshot, resolvePhaseActor } from '../infrastructure/phase-actor';
import type { EffectivePhasesResult } from '../infrastructure/phase-actor';
import {
  claimDispatch,
  clearEffortFailure,
  clearPendingLogRead,
  closeDeclaredOutputWindow,
  finalizeDispatch,
  getPendingVerificationGate,
  isSlotSkillName,
  listEffortFailures,
  putDeferredProgression,
  recordDispatchFailure,
  releaseSlotDispatch,
  resolveDispatchIdentity,
  resolveVerificationGate,
  setEffortFailure,
  setPendingHalt,
  setPendingLogReadUnlessAcknowledged,
  setPendingVerificationGate,
  shouldEmitNotice,
  takeDeferredProgressionsForRerun
} from '../infrastructure/hook-state';
import type { EffortFailure, SkillDispatch } from '../infrastructure/hook-state';
import {
  appendEvidence,
  buildForkEvidence,
  buildInlineEvidence
} from '../infrastructure/effort-evidence';
import { checkContextDelivery } from '../infrastructure/context-delivery';
import type {
  EffortEvidenceRecord,
  EffortObservationInput,
  EvidenceSource
} from '../infrastructure/effort-evidence';
import type { EvidenceStatus } from '../infrastructure/effort-guard';
import { evaluateVerificationDisposition, processProgression, analyzeToolOutput } from './posttool-core';
import { isLeaseScoped } from '../infrastructure/session-lease';
import type { HeldLease } from '../infrastructure/session-lease';
import type { ProgressionLeaseScope } from './posttool-core';
import { contextFromHandoff, readLogFacts, UnresolvedLogFacts } from '../infrastructure/log-facts';
import { commitStepOutputs, resolveStepOutputs } from '../infrastructure/step-commit';
import type { ParsedHandoff } from '../types';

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
}

interface EffortCompletionEvidence {
  status: EvidenceStatus;
  dispatchId: string;
  handoffPath: string | null;
  guarded: boolean;
}

export function completeDispatch(dispatch: SkillDispatch | null, ctx: CompleteDispatchContext, held?: HeldLease | null): void {
  if (dispatch) {
    if (!claimDispatch(dispatch.window_key)) {
      return;
    }
  }

  let { skillName, argsPath, handoff } = ctx;
  skillName = resolveDispatchIdentity(dispatch?.session_id ?? null, dispatch?.skill || skillName);
  const toolOutput = ctx.toolOutput;
  const evidence = toolOutput ?? ctx.terminalEvidence;
  const openedAt = dispatch?.opened_at ?? ctx.opened_at ?? null;
  const effort = dispatch ? recordEffortEvidence(dispatch, ctx, skillName) : null;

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
  if (!logPath && (resolvedLogPath || typeof handoff?.outputs?.log_path === 'string')) {
    // Terminal return with no log on disk: the worker was killed. Clear any
    // stale pending entries for both candidate paths and skip gates and
    // progression — there is nothing to verify or advance.
    recordDispatchSkillFailure(dispatch, deliveryEvidence ?? ctx.skillFailure ?? `killed run: no log on disk (resolved ${resolvedLogPath ?? 'none'}, declared ${typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : 'none'})`);
    clearKilledSkillRun(resolvedLogPath, handoff);
    finalizeDispatchRecord(dispatch, null, skillName);
    return;
  }

  recordSkillLog(logPath, skillName);

  // A residue log (coverage: residue) means the run did not finish its
  // route; an unresolved-facts read, a HALT, or a status: failed signal means
  // the same. Verification gates run only when neither veto fired, then a
  // failed gate records the third failure class.
  let hasResidueCoverage = false;
  let unresolvedFactsEvidence: string | null = null;
  if (logPath !== null) {
    try {
      hasResidueCoverage = readLogFacts(logPath, handoff ? contextFromHandoff(handoff, skillName) : null).coverage.kind === 'residue';
    } catch (e) {
      if (!(e instanceof UnresolvedLogFacts)) {
        throw e;
      }
      hasResidueCoverage = true;
      unresolvedFactsEvidence = 'log-facts unresolved: ' + e.repair;
    }
  }
  const haltOrFailedMatch = typeof evidence === 'string' ? evidence.match(/HALT:[^\n]*|status:\s*failed/i) : null;
  const verificationGatesFailed = !hasResidueCoverage && haltOrFailedMatch === null && deliveryEvidence === null && ctx.skillFailure === undefined && skill
    ? runVerificationGates(skill, skillName, handoff, typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode')
    : false;
  const failedGateId = verificationGatesFailed ? getPendingVerificationGate()?.gateId ?? 'unknown' : null;
  const failureEvidence = deliveryEvidence ?? ctx.skillFailure ?? (unresolvedFactsEvidence !== null
    ? unresolvedFactsEvidence
    : hasResidueCoverage
      ? 'residue coverage in log: ' + logPath
      : haltOrFailedMatch !== null
        ? haltOrFailedMatch[0]
        : failedGateId !== null
        ? 'verification gate failed: ' + failedGateId
        : null);
  recordDispatchSkillFailure(dispatch, failureEvidence);

  if (deliveryEvidence === null && effort && effort.guarded && effort.status === 'unverified' && logPath) {
    putDeferredProgression(effort.dispatchId, { skillName, logPath, handoff_path: effort.handoffPath, opened_at: dispatch!.opened_at });
  }
  const effortEligible = effort === null || !effort.guarded || effort.status === 'verified' || effort.status === 'no-model-request';

  if (logPath && failureEvidence === null) {
    if (effortEligible) {
      const leaseScope: ProgressionLeaseScope | undefined = dispatch
        ? { sessionId: dispatch.session_id, leaseScoped: isLeaseScoped(dispatch.skill, dispatch.handoff_path !== ''), held: held ?? null }
        : undefined;
      processVerifiedSkillCompletion({ skillName, logPath, handoff, handoffPath: isHandoffSkill ? argsPath : null, opened_at: openedAt, commitDispatch: dispatch, commitArgsPath: argsPath }, leaseScope);
    }
  }

  recordSkillHalt(typeof evidence === 'string' ? evidence : undefined, skillName);

  finalizeDispatchRecord(dispatch, logPath, skillName);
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

  commitStepOutputs({
    blueprint: position.blueprint,
    skill: skillName,
    step: position.step,
    index: position.index,
    total: position.total,
    outputPaths: resolveStepOutputs(handoff),
    commitKey: dispatch
      ? `dispatch:${dispatch.window_key}:${dispatch.opened_at}`
      : `inline:${argsPath}:${openedAt ?? 'none'}`
  });
}

function recordDispatchSkillFailure(dispatch: SkillDispatch | null, evidence: string | null): void {
  if (!dispatch || evidence === null) {
    return;
  }
  recordDispatchFailure(dispatch.window_key, evidence);
}

// A verified record clears the failure for its own dispatch_id plus any
// failure whose skill, phase and handoff path this completion re-ran.
function clearMatchingEffortFailures(dispatchId: string, skill: string, phase: string, handoffPath: string | null): void {
  for (const [id, failure] of Object.entries(listEffortFailures())) {
    if (id === dispatchId || effortFailureRerunMatch(failure, skill, phase, handoffPath)) {
      clearEffortFailure(id);
    }
  }
}

function effortFailureRerunMatch(failure: EffortFailure, skill: string, phase: string, handoffPath: string | null): boolean {
  if (failure.skill.toLowerCase() !== skill.toLowerCase()) return false;
  if (failure.phase !== phase) return false;
  if (failure.handoff_path !== null && failure.handoff_path !== handoffPath) return false;
  return true;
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
function recordEffortEvidence(dispatch: SkillDispatch, ctx: CompleteDispatchContext, skillName: string): EffortCompletionEvidence {
  const dispatchId = dispatch.session_id + ':' + (dispatch.tool_use_id ?? dispatch.window_key);
  const expected = dispatch.expected_pin ?? ctx.expectedPin ?? null;
  const input = ctx.effortEvidence;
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
  appendEvidence(record);

  const guarded = expected !== null;
  if (guarded && record.status === 'mismatch') {
    setEffortFailure(dispatchId, {
      skill: dispatch.skill || skillName,
      phase,
      handoff_path: handoffPath,
      status: record.status,
      record_id: record.record_id
    });
  } else if (guarded && record.status === 'verified') {
    clearMatchingEffortFailures(dispatchId, dispatch.skill || skillName, phase, handoffPath);
    takeDeferredProgressionsForRerun(skillName, phase, handoffPath, dispatchId);
  }
  return { status: record.status, dispatchId, handoffPath, guarded };
}

function finalizeDispatchRecord(dispatch: SkillDispatch | null, logPath: string | null, skillName: string): void {
  if (!dispatch) {
    return;
  }
  if (dispatch.agent_id) {
    const noticePath = logPath ?? (dispatch.log_path !== '' ? dispatch.log_path : null);
    finalizeDispatch(dispatch.window_key, { notice_line: formatBackgroundNoticeLine(skillName, noticePath) });
  } else {
    finalizeDispatch(dispatch.window_key);
  }
  if (isSlotSkillName(dispatch.skill)) {
    releaseSlotDispatch(dispatch.session_id, dispatch.skill);
  }
}

function formatBackgroundNoticeLine(skillName: string, logPath: string | null): string {
  if (!logPath) {
    return `Batch ${skillName} complete`;
  }
  const label = logPath.replace(/\\/g, '/').split('/').pop()!.replace(/\.md$/i, '');
  return `Batch ${label} complete \u2014 log: ${logPath}`;
}

function resolveSkillLogPath(handoff: ParsedHandoff | null, toolOutput: string | undefined): string | null {
  return toolOutput?.match(/Log:\s*(\/?.spec\/[^\s]+\.md)/i)?.[1]
    || (typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null);
}

function recordSkillLog(logPath: string | null, skillName: string): void {
  if (logPath) {
    const registered = setPendingLogReadUnlessAcknowledged(logPath);
    if (registered) {
      if (shouldEmitNotice('pending-log', 15000)) {
        emit('NOTICE', 'pending-log', 'Read execution log before invoking next Skill', { path: logPath });
      }
    } else {
      emit('INFO', 'pending-log-acknowledged', 'Log already acknowledged; skipping pending registration', { path: logPath });
    }
    return;
  }
  if (shouldEmitNotice('missing-log', 30000)) {
    emit('WARN', 'missing-log', 'Skill output did not include a log path; universal logs expected', { skill: skillName });
  }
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

function processDirectSkillCompletion(input: SkillCompletionInput, leaseScope?: ProgressionLeaseScope): void {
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
      console.log(`[skill-completion] step commit warning: ${(error as Error).message}`);
    }
  }
  processProgression({
    skillName: input.skillName.toLowerCase(),
    logPath: input.logPath,
    mode: 'direct',
    opened_at: input.opened_at,
    verificationDisposition: verificationResult.disposition
  }, leaseScope);
}

function processVerifiedSkillCompletion(input: SkillCompletionInput, leaseScope?: ProgressionLeaseScope): void {
  if (input.handoff?.mode !== 'blueprint') {
    processDirectSkillCompletion(input, leaseScope);
    return;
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
    return;
  }
  // F1: a blocked disposition commits nothing and leaves the key unmarked;
  // position resolves from the same snapshot inside the fail-open boundary.
  if (verificationResult.disposition !== 'blocked') {
    try {
      commitVerifiedStepOutputs(input.commitDispatch, input.skillName, input.commitArgsPath, input.handoff, input.opened_at, blueprintCommitPosition(input.handoff, phaseRead.resolution));
    } catch (error) {
      console.log(`[skill-completion] step commit warning: ${(error as Error).message}`);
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
    verificationDisposition: verificationResult.disposition
  }, leaseScope);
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

function recordSkillHalt(toolOutput: string | undefined, skillName: string): void {
  if (!toolOutput) {
    return;
  }
  const analysis = analyzeToolOutput(toolOutput, skillName);
  if (!analysis.halt) {
    return;
  }
  setPendingHalt({
    skill: analysis.halt.skill,
    missingInputs: analysis.halt.missingInputs,
    reason: analysis.halt.reason
  });
}

function resolveTemplateValue(template: string, handoff: ParsedHandoff | null): string {
  let resolved = template;
  resolved = resolved.replace(/\$\{(\w+)\}/g, (_: string, key: string) => {
    if (handoff?.inputs && typeof handoff.inputs[key] === 'string') {
      return handoff.inputs[key];
    }
    if (key === 'log_path' && typeof handoff?.outputs?.log_path === 'string') {
      return handoff.outputs.log_path;
    }
    if (key === 'deliverable_dir' && typeof handoff?.outputs?.deliverable_dir === 'string') {
      return handoff.outputs.deliverable_dir;
    }
    return '';
  });
  return resolved;
}

function failGate(skillName: string, gateId: string, script: string, phase: string, output: string): true {
  setPendingVerificationGate({
    skill: skillName,
    gateId,
    script,
    phase,
    output: output.slice(0, 2000)
  });
  return true;
}

function runVerificationGates(
  skill: { path: string },
  skillName: string,
  handoff: ParsedHandoff | null,
  currentPhase: string
): boolean {
  try {
    const skillDir = path.dirname(skill.path);
    const gatesFile = path.join(skillDir, 'verification-gates.json');

    if (!fs.existsSync(gatesFile)) return false;

    let gatesConfig: unknown;
    try {
      gatesConfig = JSON.parse(fs.readFileSync(gatesFile, 'utf8'));
    } catch (parseError) {
      setPendingVerificationGate({
        skill: skillName,
        gateId: 'parse-error',
        script: gatesFile,
        phase: currentPhase,
        output: `Failed to parse verification-gates.json: ${(parseError as Error).message}`
      });
      emit('WARN', 'verification-gate-parse-error', `Could not parse ${gatesFile}`, { skill: skillName });
      return true;
    }

    const gates = Array.isArray((gatesConfig as { gates?: unknown }).gates)
      ? (gatesConfig as { gates: Array<Record<string, unknown>> }).gates
      : [];

    for (const gate of gates) {
      if (gate.blocking !== true) continue;
      const gateType = typeof gate.type === 'string' ? gate.type : 'script';

      if (Array.isArray(gate.phases)) {
        if (!gate.phases.includes(currentPhase) && !gate.phases.includes('*')) continue;
      } else if (typeof gate.phase === 'string') {
        if (gate.phase !== currentPhase && gate.phase !== '*') continue;
      }

      if (gateType !== 'script' && gateType !== 'evidence') {
        emit(
          'WARN',
          'verification-gate-invalid-type',
          `Gate "${String(gate.id || 'unknown')}" has unsupported type "${gateType}"`,
          { gateId: gate.id, skill: skillName, gateType }
        );
        return failGate(
          skillName,
          typeof gate.id === 'string' ? gate.id : 'invalid-type',
          typeof gate.script === 'string' ? gate.script : 'verification-gates.json',
          currentPhase,
          `Unsupported gate type "${gateType}" in verification-gates.json`
        );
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
        const sourcePathRaw = typeof evidence.path === 'string'
          ? resolveTemplateValue(evidence.path, handoff)
          : handoff?.outputs?.log_path;

        if (!sourcePathRaw) {
          emit(
            'WARN',
            'verification-gate-evidence-missing-path',
            `Evidence gate "${String(gate.id || 'unknown')}" has no source path`,
            { gateId: gate.id, skill: skillName }
          );
          return failGate(
            skillName,
            typeof gate.id === 'string' ? gate.id : 'unknown',
            'evidence',
            currentPhase,
            `Evidence gate "${String(gate.id || 'unknown')}" missing evidence.path and no handoff.outputs.log_path available`
          );
        }

        const sourcePath = resolveInRepo(sourcePathRaw.replace(/^[/\\]+/, ''));
        if (!fs.existsSync(sourcePath)) {
          emit(
            'WARN',
            'verification-gate-evidence-file-missing',
            `Evidence file not found for gate "${String(gate.id || 'unknown')}"`,
            { gateId: gate.id, skill: skillName, sourcePath }
          );
          return failGate(
            skillName,
            typeof gate.id === 'string' ? gate.id : 'unknown',
            'evidence',
            currentPhase,
            `Evidence file not found: ${sourcePath}`
          );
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
          return failGate(
            skillName,
            typeof gate.id === 'string' ? gate.id : 'unknown',
            'evidence',
            currentPhase,
            `Could not read evidence file: ${(error as Error).message}`
          );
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
            { gateId: gate.id, skill: skillName, output: output.slice(0, 500) }
          );
          return failGate(
            skillName,
            typeof gate.id === 'string' ? gate.id : 'unknown',
            'evidence',
            currentPhase,
            output
          );
        }

        const pendingGate = getPendingVerificationGate();
        if (pendingGate && pendingGate.gateId === gate.id && pendingGate.skill === skillName) {
          resolveVerificationGate();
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
        return failGate(
          skillName,
          typeof gate.id === 'string' ? gate.id : 'unknown',
          typeof gate.script === 'string' ? gate.script : '',
          currentPhase,
          `Gate script not found: ${scriptPath}`
        );
      }

      const rawArgs = Array.isArray(gate.args)
        ? gate.args.filter((value): value is string => typeof value === 'string')
        : [];
      const resolvedArgs = rawArgs.map((arg) => resolveTemplateValue(arg, handoff)).filter((value) => value !== '');
      const timeout = typeof gate.timeout_ms === 'number' ? gate.timeout_ms : 30000;
      const result = spawnSync(process.execPath, [scriptPath, ...resolvedArgs], {
        timeout,
        stdio: 'pipe',
        cwd: resolveInRepo('.'),
        shell: false
      });

      if (result.status !== 0) {
        const output = ((result.stderr?.toString() || '') + (result.stdout?.toString() || '')).slice(0, 2000);
        emit('WARN', 'verification-gate-fail', `Gate "${String(gate.id || 'unknown')}" FAILED for ${skillName}. Fix issues before proceeding.`, {
          gateId: gate.id,
          skill: skillName,
          output: output.slice(0, 500)
        });
        return failGate(
          skillName,
          typeof gate.id === 'string' ? gate.id : 'unknown',
          typeof gate.script === 'string' ? gate.script : '',
          currentPhase,
          output
        );
      }

      const pendingGate = getPendingVerificationGate();
      if (pendingGate && pendingGate.gateId === gate.id && pendingGate.skill === skillName) {
        resolveVerificationGate();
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

    return false;
  } catch (gateLoadError) {
    setPendingVerificationGate({
      skill: skillName,
      gateId: 'runner-error',
      script: 'verification-gates.json',
      phase: currentPhase,
      output: `Verification gate runner error: ${(gateLoadError as Error).message}`
    });
    emit(
      'WARN',
      'verification-gate-error',
      `Verification gate runner error (fail-closed): ${(gateLoadError as Error).message}`,
      { skill: skillName }
    );
    return true;
  }
}

function closeSkillDeclaredOutputWindow(argsPath: string): void {
  if (!argsPath) return;
  try {
    closeDeclaredOutputWindow(normalizeRepoRelative(argsPath));
  } catch (error) {
    console.log(`[posttool-skill] Declared-output window close warning: ${(error as Error).message}`);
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
  for (const candidate of [logPath, declared]) {
    if (candidate) {
      clearPendingLogRead(candidate);
    }
  }
  emit('INFO', 'pending-log-cleared-missing', 'Skill returned without writing its log; treating the run as killed', {
    resolvedPath: logPath,
    declaredPath: declared
  });
}
