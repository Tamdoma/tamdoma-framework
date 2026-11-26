#!/usr/bin/env bun
/**
 * PRETOOL SKILL HOOK (CC2.x Skill Tool Enforcement)
 *
 * Validates Skill tool invocations using the v2 consolidated enforcement engine.
 * Uses structured inputs (handoff JSON) for clean enforcement:
 * - No prompt text parsing (uses tool_input.skill and tool_input.args)
 * - Handoff JSON provides all context (phase, inputs, outputs)
 * - Same enforcement behaviors: checkpoint, log read, and phase sequence
 */

import * as fs from 'fs';
import * as path from 'path';
import { blockLine, emit, readRequiredHookStdinJson, exitAllow, exitBlock, writeHookSpecificOutput } from '../infrastructure/hook-logger';
import { classifyBrowserSkillName } from '../infrastructure/browser-policy';
import { getSkillByName, getSkillEffortPin, isInlineSkill } from '../infrastructure/skill-registry';
import { normalizeRepoRelative, repoRoot, resolveRepoPathField, specPath } from '../infrastructure/paths';
import { normalizeBatchScratchDir } from '../infrastructure/path-security';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { readLogFacts } from '../infrastructure/log-facts';
import { captureHookStdin } from '../posttool/dispatch-costs';
import {
  abandonDeclaredOutputWindow,
  buildSignalOrigin,
  claimSlotDispatch,
  clearMatchingEffortFailures,
  isSlotSkillName,
  mutateHookStateStrict,
  openPendingInlineCompletion,
  readHookState,
  reconcileDeniedDispatches,
  releaseSlotDispatch,
  replayCommand,
  resolveDispatchByWindowKey,
  resolveDispatchIdentity,
  setEffortFailure,
  signalOriginRetired,
  takeCompletionNotices,
  takePendingInlineCompletion
} from '../infrastructure/hook-state';
import type { PendingInlineCompletion } from '../infrastructure/hook-state';
import { evaluateDispatch, evaluateHostVersion, LIVE_SKILL_HOST_VERSION_FLOOR } from '../infrastructure/effort-guard';
import type { EffortPin, GuardReason } from '../infrastructure/effort-guard';
import { readEffortSettings } from '../infrastructure/effort-settings';
import { isLeaseScoped, leaseNow, refreshLease, withLeaseAdmission } from '../infrastructure/session-lease';
import type { AdmissionOutcome, HeldLease } from '../infrastructure/session-lease';
import { appendEvidence, buildInlineEvidence, findInlineInterval, latestVersionStamp } from '../infrastructure/effort-evidence';
import { admissionStartedAt, warnAdmissionTiming } from '../infrastructure/admission-timing';
import type { EvidenceMeta, InlineObservationInput } from '../infrastructure/effort-evidence';
import { parseHandoffFile } from '../infrastructure/handoff';
import type { EnforcementResult, NormalizedInvocation } from '../types';

const DONE_LOG_RESULTS: ReadonlySet<string> = new Set(['done', 'partial']);
const DONE_LOG_STATUSES: ReadonlySet<string> = new Set(['success', 'partial']);

interface GuardDecisionRecord {
  schema: 'effort-guard-decision/v1';
  recorded_at: string;
  session_id: string | null;
  tool_use_id: string | null;
  skill: string;
  worker: string | null;
  decision: 'allow' | 'block';
  reason: GuardReason | null;
  detail: string;
  slot_claimed: boolean;
}

function guardBlock(rule: string, record: GuardDecisionRecord, reason: GuardReason, file: string | null): AdmissionOutcome {
  appendGuardDecision(record);
  return {
    decision: 'block',
    message: '[tamdoma][BLOCK][' + reason + '] ' + record.detail + ' \u2014 ' + GUARD_FIX_LINES[reason],
    rule,
    code: reason,
    file,
    diagnostic: path.resolve(specPath('orchestrator', 'effort-guard-decisions.jsonl')) + '#recorded_at=' + record.recorded_at + '&tool_use_id=' + record.tool_use_id
  };
}

function appendGuardDecision(record: GuardDecisionRecord): void {
  const filePath = specPath('orchestrator', 'effort-guard-decisions.jsonl');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.appendFileSync(filePath, JSON.stringify(record) + '\n');
}

const GUARD_FIX_LINES: Record<GuardReason, string> = {
  'effort-override-mismatch': 'unset CLAUDE_CODE_EFFORT_LEVEL or match the pinned effort',
  'effort-cap-below-pin': 'raise the maxEffortLevel cap or lower the pinned effort',
  'model-not-available': 'add the pinned model to availableModels or repin the skill',
  'slot-worker-pin-mismatch': 'dispatch a worker pinned to the same model and effort as the slot',
  'effort-pin-missing': 'add model and effort frontmatter to the skill',
  'host-version-below-floor': 'upgrade Claude Code to ' + LIVE_SKILL_HOST_VERSION_FLOOR + ' or newer',
  'host-version-unreadable': 'start the session on Claude Code ' + LIVE_SKILL_HOST_VERSION_FLOOR + ' or newer'
};

// Result lines of record-less inline completions reconciled by this call;
// record-bound lines stay queued on their records for the taker.
const recordlessNotices: string[] = [];

// Delivers this session's queued result lines plus the record-less ones on
// an allow exit; a block exit leaves the queued lines for the next drain.
function deliverCompletionNotices(sessionId: string | null): void {
  const lines = [...(sessionId === null ? [] : takeCompletionNotices(sessionId)), ...recordlessNotices];
  if (lines.length > 0) {
    writeHookSpecificOutput('PreToolUse', { additionalContext: lines.join('\n') });
  }
}

// Reconcile pending inline completions for this session. This call's own
// tool_use_id is the interval's closing boundary; an interval still open
// stays pending.
function reconcilePendingInline(sessionId: string, toolUseId: string | null, held: HeldLease | null = null): void {
  const pending = readHookState(true).pending_inline_completions ?? {};
  const entries = Object.entries(pending).filter(([, entry]) => entry.session_id === sessionId);
  if (entries.length === 0) return;
  const { completeDispatchResult, formatCompletionNotice } = require('../posttool/skill-completion') as typeof import('../posttool/skill-completion');
  for (const [dispatchId, entry] of entries) {
    try {
      const line = reconcileOneInline(dispatchId, entry, toolUseId, held, { completeDispatchResult, formatCompletionNotice });
      if (line !== null) {
        recordlessNotices.push(line);
      }
    } catch (error) {
      emit('WARN', 'inline-reconcile-failed', 'Pending inline completion reconcile failed; entry left pending', {
        dispatch_id: dispatchId,
        error: (error as Error).message
      });
    }
  }
}

function reconcileOneInline(
  dispatchId: string,
  entry: PendingInlineCompletion,
  closingToolUseId: string | null,
  held: HeldLease | null,
  completer: Pick<typeof import('../posttool/skill-completion'), 'completeDispatchResult' | 'formatCompletionNotice'>
): string | null {
  if (findInlineInterval(entry.transcript_path, entry.start_tool_use_id, entry.start_position).end === null) return null;

  const taken = takePendingInlineCompletion(dispatchId);
  if (taken === null) return null;
  // An unrun-gates block keeps the retained-identity entry pending so the
  // named recovery (the reconcile script, which executes the gates under
  // the same attempt) can drain it; identity-less legacy entries stay
  // taken and their notice names rerun skill.
  const restorerUnrun = (code: string | undefined): void => {
    if (code === 'GATE_UNRUN' && taken.gate_attempt !== undefined) {
      openPendingInlineCompletion(dispatchId, taken);
    }
  };
  const retainedGateCtx = taken.gate_attempt !== undefined
    ? { gateAttempt: taken.gate_attempt, gateRecovery: 'reconcile' as const }
    : {};

  const input: InlineObservationInput = {
    kind: 'inline',
    transcriptPath: taken.transcript_path,
    startToolUseId: taken.start_tool_use_id,
    endToolUseId: closingToolUseId,
    operatorPromptUuid: null,
    startPosition: taken.start_position
  };
  const dispatch = resolveDispatchByWindowKey(normalizeRepoRelative(taken.ctx.argsPath));
  if (dispatch === null || dispatch.claimed_at !== undefined) {
    // Dispatch record pruned or already claimed: persist the evidence directly
    // so it is not lost and no second completion claims the record.
    const meta: EvidenceMeta = {
      session_id: taken.session_id,
      skill: taken.skill,
      worker: isSlotSkillName(taken.skill) ? resolveDispatchIdentity(taken.skill, taken.ctx.argsPath) : null,
      handoff_path: taken.ctx.argsPath !== '' ? taken.ctx.argsPath : null,
      tool_use_id: taken.start_tool_use_id,
      agent_id: null,
      source: 'inline-reconcile',
      supersedes: null
    };
    const record = buildInlineEvidence(taken.expected, input, meta);
    record.dispatch_id = dispatchId;
    appendEvidence(record);
    const handoff = parseHandoffFile(taken.ctx.argsPath)?.handoff ?? null;
    if (record.status === 'verified' || record.status === 'no-model-request') {
      if (record.status === 'verified') {
        clearMatchingEffortFailures(
          dispatchId,
          taken.skill,
          typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode',
          taken.ctx.argsPath !== '' ? taken.ctx.argsPath : null
        );
      }
      const result = completer.completeDispatchResult(null, { ...taken.ctx, handoff, ...retainedGateCtx }, held);
      if (result.outcome === 'blocked') restorerUnrun(result.code);
      return completer.formatCompletionNotice(result);
    } else if (record.status === 'mismatch') {
      const { readRetiredPathSet } = require('../../skills/_shared/scripts/active-set') as {
        readRetiredPathSet: (args?: { statePath?: string }) => Set<string>;
      };
      const origin = buildSignalOrigin(dispatch, handoff, taken.ctx.argsPath);
      setEffortFailure(dispatchId, {
        skill: taken.skill,
        phase: typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode',
        handoff_path: record.handoff_path,
        status: 'mismatch',
        record_id: record.record_id
      }, origin === null ? undefined : { origin, isRetired: () => signalOriginRetired(origin, readRetiredPathSet()) });
    }
    return null;
  }

  const completed = completer.completeDispatchResult(dispatch, {
    ...taken.ctx,
    handoff: parseHandoffFile(taken.ctx.argsPath)?.handoff ?? null,
    effortEvidence: input,
    evidenceSource: 'inline-reconcile',
    ...retainedGateCtx
  }, held);
  if (completed !== null && completed.outcome === 'blocked') restorerUnrun(completed.code);
  return null;
}

interface GuardContext {
  sessionId: string;
  toolUseId: string;
  workerName: string | null;
  expectedPin: EffortPin | null;
  slotPin: EffortPin | null;
  pinRequired: boolean;
}

// The guard needs an attributable call: session_id and tool_use_id. Without
// them the guard does not run at all (fixture and non-hook invocations).
function buildGuardContext(
  raw: Record<string, unknown>,
  sessionId: string | null,
  skillName: string,
  invocation: NormalizedInvocation
): GuardContext | null {
  const toolUseId = typeof raw.tool_use_id === 'string' && raw.tool_use_id !== '' ? raw.tool_use_id : null;
  if (sessionId === null || toolUseId === null) {
    return null;
  }
  const slotPin = getSkillEffortPin(skillName);
  let workerName: string | null = null;
  let expectedPin = slotPin;
  // Inline skills run under the session's settings and need no pin; a slot
  // always hands its worker a pin, whatever the worker's own context.
  let pinRequired = !isInlineSkill(skillName);
  if (isSlotSkillName(skillName) && invocation.handoff) {
    workerName = typeof invocation.handoff.skill === 'string' && invocation.handoff.skill !== ''
      ? invocation.handoff.skill
      : null;
    expectedPin = workerName !== null ? getSkillEffortPin(workerName) : null;
    pinRequired = true;
  }
  return { sessionId, toolUseId, workerName, expectedPin, slotPin, pinRequired };
}

function storeExpectedPin(windowKey: string, pin: EffortPin): void {
  mutateHookStateStrict((state) => {
    const dispatch = state.skill_dispatches?.[windowKey];
    if (dispatch) {
      dispatch.expected_pin = pin;
    }
  });
}

// Admission-time reconcile inputs: the calling lane's transcript and agent id
// as the pretool event reports them.
function rawTranscriptPath(raw: Record<string, unknown>): string | null {
  const value = raw.transcript_path;
  return typeof value === 'string' && value !== '' ? value : null;
}

function rawAgentId(raw: Record<string, unknown>): string | null {
  const value = raw.agent_id ?? raw.agentId;
  return typeof value === 'string' && value !== '' ? value : null;
}

interface AdmissionInput {
  raw: Record<string, unknown>;
  sessionId: string | null;
  skillName: string;
  skillKnown: boolean;
  invocation: NormalizedInvocation;
}

function createBatchScratchDir(target: string): void {
  const scratchDir: string | null = normalizeBatchScratchDir(target);
  if (scratchDir === null) {
    throw new Error(`Invalid batch scratch directory: ${target}`);
  }
  let current: string = fs.realpathSync(repoRoot());
  for (const component of scratchDir.split('/')) {
    current = path.join(current, component);
    const entry: fs.Stats | undefined = fs.lstatSync(current, { throwIfNoEntry: false });
    if (entry === undefined) {
      fs.mkdirSync(current);
    } else if (!entry.isDirectory()) {
      throw new Error(`Batch scratch path is redirected or not a directory: ${current}`);
    }
  }
}

// Admission body: pending-inline reconcile through declared-output window.
// Returns the outcome instead of exiting so a lease wrapper can release its
// lock before pretool exits on the returned decision.
async function runAdmission(input: AdmissionInput, held: HeldLease | null): Promise<AdmissionOutcome> {
  const { raw, sessionId, skillName, invocation } = input;
  const transcriptPath = input.skillKnown ? rawTranscriptPath(raw) : null;
  const agentId = rawAgentId(raw);

  // Reconcile pending inline completions for this session before anything
  // else; this call's tool_use_id closes their transcript interval.
  if (sessionId !== null) {
    const rawToolUse = raw.tool_use_id;
    reconcilePendingInline(sessionId, typeof rawToolUse === 'string' ? rawToolUse : null, held);
    // A host-denied attempt retires here, before the unfinished-record refusal,
    // the slot occupancy check and the claim count can see it.
    reconcileDeniedDispatches(sessionId, { transcriptPath, agentId });
  }

  const { runEnforcement, formatResult } = require('../infrastructure/enforcement');

  // Effort dispatch guard: runs before slot claim and enforcement so a
  // block leaves no slot record. Skipped when the call is unattributable.
  const guard = !input.skillKnown ? null : buildGuardContext(raw, sessionId, skillName, invocation);
  if (guard !== null) {
    const settings = readEffortSettings(repoRoot());
    const decision = evaluateDispatch({
      pin: guard.expectedPin,
      pinRequired: guard.pinRequired,
      slotPin: guard.workerName !== null ? guard.slotPin : null,
      envOverride: settings.envOverride,
      caps: settings.caps,
      availableModels: settings.availableModels
    });
    // Prevents a skill from launching under a model or effort other than its
    // frontmatter pin, as when CLAUDE_CODE_EFFORT_LEVEL, a maxEffortLevel cap
    // or availableModels overrides it, or a slot hands its worker a different
    // pin. Accepts an inline skill with no pin, which runs under session settings.
    if (!decision.allow) {
      return guardBlock('effort-guard', {
        schema: 'effort-guard-decision/v1',
        recorded_at: new Date().toISOString(),
        session_id: guard.sessionId,
        tool_use_id: guard.toolUseId,
        skill: skillName,
        worker: guard.workerName,
        decision: 'block',
        reason: decision.reason,
        detail: decision.detail,
        slot_claimed: false
      }, decision.reason, invocation.handoffPath);
    }
  }

  // Live Skill dispatch requires a host that can block on hook failure.
  // Synthetic invocations can omit the transcript.
  if (transcriptPath !== null) {
    const decision = evaluateHostVersion(latestVersionStamp(transcriptPath), transcriptPath);
    if (!decision.allow) {
      return guardBlock('host-version', {
        schema: 'effort-guard-decision/v1',
        recorded_at: new Date().toISOString(),
        session_id: typeof raw.session_id === 'string' ? raw.session_id : null,
        tool_use_id: typeof raw.tool_use_id === 'string' ? raw.tool_use_id : null,
        skill: skillName,
        worker: guard === null ? null : guard.workerName,
        decision: 'block',
        reason: decision.reason,
        detail: decision.detail,
        slot_claimed: false
      }, decision.reason, invocation.handoffPath);
    }
  }

  const { validateResumeDispatch } = require('../validation/validate-orchestrator-work');
  const resumeDispatchResult = validateResumeDispatch(invocation.handoffPath, skillName);
  // Prevents work from being dispatched after a compaction while the workspace
  // awaits operator resume and resume-state.md is missing, stale, or names a
  // parked handoff whose path or digest no longer matches. Accepts
  // admin-create-resume-state, which writes that artifact, and any dispatch
  // once workflow_state is no longer awaiting_operator_resume.
  if (!resumeDispatchResult.allowed) {
    const message: string = resumeDispatchResult.message || '[tamdoma][BLOCK][resume-dispatch] Skill dispatch blocked by Workspace Resume State freshness gate';
    return { decision: 'block', message, rule: 'resume-dispatch', code: 'resume-dispatch', file: invocation.handoffPath, diagnostic: message };
  }

  const { validateRetiredDispatch } = require('../validation/validate-orchestrator-work');
  const retiredDispatchResult = validateRetiredDispatch(invocation.handoffPath, invocation.handoff);
  // Prevents a handoff from writing (create output_path or repair path) a
  // design that the mockup selection retired, so later phases never build on
  // a variant the selection passed over. Accepts a handoff that writes the
  // selected artifact or any path outside the retired set.
  if (!retiredDispatchResult.allowed) {
    const message: string = retiredDispatchResult.message || '[tamdoma][BLOCK][retired-dispatch] Skill dispatch blocked: writes a retired design';
    return { decision: 'block', message, rule: 'retired-dispatch', code: 'retired-dispatch', file: invocation.handoffPath, diagnostic: message };
  }

  // Reject dispatch when the declared log path already holds a DONE log.
  const declaredLogPath = invocation.handoff?.outputs?.log_path;
  if (typeof declaredLogPath === 'string' && declaredLogPath.trim() !== '') {
    const resolvedLogPath = resolveRepoPathField(declaredLogPath);
    if (fs.existsSync(resolvedLogPath)) {
      // The finished outcome lives in the log facts: a sidecar beside the
      // log is the script outcome home and parses through the same reader.
      // The guard runs before any dispatch exists, so the null context is
      // correct and no id comparison applies. A read throw (unresolved,
      // malformed, mismatched) falls back to the raw-frontmatter check so a
      // legacy partial/success log without parseable coverage still
      // collides exactly as before.
      let done: boolean;
      try {
        const outcome = readLogFacts(resolvedLogPath, null).outcome;
        done = outcome === 'DONE' || outcome === 'PARTIAL';
      } catch {
        const frontmatter = extractFrontmatter(fs.readFileSync(resolvedLogPath, 'utf8'));
        done = frontmatter !== null && !isFrontmatterError(frontmatter)
          && (DONE_LOG_RESULTS.has(String(frontmatter.result ?? '').toLowerCase())
            || DONE_LOG_STATUSES.has(String(frontmatter.status ?? '').toLowerCase()));
      }
      // Prevents a second dispatch from overwriting a finished run's log, the
      // record posttool reads to complete the dispatch and advance the phase.
      // Accepts a declared log path that holds a log with any other result,
      // such as a failed run being retried.
      if (done) {
        // The finished run the declared log belongs to: replay that exact
        // attempt, never a rerun that overwrites its DONE log. Advanced
        // phases delete their records, so the retired notice carries the
        // selector fields when the live record is gone.
        const state = readHookState(true);
        const owner = Object.values(state.skill_dispatches ?? {}).find((record) =>
          record.log_path === declaredLogPath && record.completed_at !== undefined);
        // A run that wrote DONE but whose completion verdict was blocked
        // (a gate rejected its outputs) was never accepted: the retry
        // supersedes that attempt's log, so the collision rule stays out.
        if (owner !== undefined && owner.completion_outcome === 'blocked') {
          // fall through to admission
        } else {
        const replayHint = owner !== undefined
          ? ` recheck with ${replayCommand(owner)}`
          : (() => {
              const notice = Object.values(state.retired_completion_notices ?? {}).find((record) =>
                record.log_path === declaredLogPath);
              return notice === undefined
                ? ''
                : ` recheck with bun .claude/hooks/scripts/recheck-completion.ts --session ${notice.session_id} --window ${notice.window_key} --opened_at ${notice.opened_at}`;
            })();
        emit('BLOCK', 'log-collision', 'Declared log path already holds a DONE log' + replayHint, {
          script: 'pretool-skill.ts',
          path: declaredLogPath
        });
        return {
          decision: 'block',
          message: '',
          rule: 'log-collision',
          code: 'log-collision',
          file: declaredLogPath,
          diagnostic: 'pretool-skill.ts runAdmission log-collision: declared log path already holds a DONE log path=' + declaredLogPath + replayHint
        };
        }
      }
    }
  }

  let claimedSlot = false;
  let windowKey: string | null = null;
  const rawToolUseId = raw.tool_use_id;
  const toolUseId = typeof rawToolUseId === 'string' ? rawToolUseId : undefined;
  try {
    // A slot dispatch with no session is refused outright: identity resolves
    // from the handoff now, so the schema mismatch that used to catch this
    // shape is gone, and admitting it would bypass the claim and the session
    // cap. Real dispatches always carry session_id.
    if (isSlotSkillName(skillName) && sessionId === null) {
      return {
        decision: 'block',
        message: `[tamdoma][BLOCK][slot-unattributable] Skill dispatch blocked: slot dispatch ${skillName} carries no session_id`,
        rule: 'slot-unattributable',
        code: 'slot-unattributable',
        file: invocation.handoffPath,
        diagnostic: `pretool-skill.ts runAdmission slot-unattributable: slot dispatch ${skillName} carries no session_id`
      };
    }
    if (isSlotSkillName(skillName) && invocation.handoff && invocation.handoffPath && sessionId !== null) {
      claimSlotDispatch({
        session_id: sessionId,
        slot: skillName,
        handoff_path: invocation.handoffPath,
        tool_use_id: toolUseId,
        transcript_path: transcriptPath ?? undefined,
        agent_id: agentId ?? undefined
      });
      claimedSlot = true;
    }
    if (guard !== null) {
      appendGuardDecision({
        schema: 'effort-guard-decision/v1',
        recorded_at: new Date().toISOString(),
        session_id: guard.sessionId,
        tool_use_id: guard.toolUseId,
        skill: skillName,
        worker: guard.workerName,
        decision: 'allow',
        reason: null,
        detail: guard.expectedPin ? guard.expectedPin.model + '/' + guard.expectedPin.effort : '',
        slot_claimed: claimedSlot
      });
    }
    const result: EnforcementResult = await runEnforcement(invocation, { phase: 'pre', sessionId });

    // Handle blocks
    if (!result.allowed) {
      if (claimedSlot && sessionId !== null) {
        releaseSlotDispatch(sessionId, skillName, toolUseId);
      }
      const message: string = formatResult(result);
      return {
        decision: 'block',
        message,
        rule: result.blockedBy ?? 'enforcement',
        code: result.blocks[0].code,
        file: invocation.handoffPath,
        diagnostic: message
      };
    }

    // Forked skill workers write declared outputs directly; grant the Skill lane its declared-output window.
    if (invocation.handoffPath && invocation.handoff) {
      const { openDeclaredOutputAuthority } = require('./declared-output-window') as typeof import('./declared-output-window');
      openDeclaredOutputAuthority(invocation.handoffPath, invocation.handoff, {
        sessionId,
        skillName,
        toolUseId,
        callerAgentId: agentId ?? undefined,
        callerTranscriptPath: transcriptPath ?? undefined
      });
      windowKey = normalizeRepoRelative(invocation.handoffPath);

      // Create declared output dirs after admission and the declared-output window, so the worker can write into them.
      const outputs = invocation.handoff.outputs;
      const scratchDir: string | undefined = outputs?.scratch_dir;
      if (scratchDir !== undefined) {
        createBatchScratchDir(scratchDir);
      }
      for (const target of [outputs?.deliverable_dir, outputs?.log_path ? path.posix.dirname(outputs.log_path) : undefined]) {
        if (typeof target !== 'string' || target.trim() === '') continue;
        const resolved = resolveRepoPathField(target);
        const relative = path.relative(repoRoot(), resolved);
        if (relative.startsWith('..') || path.isAbsolute(relative)) {
          emit('WARN', 'handoff-output-dir-escapes-repo', 'Declared output directory resolves outside the repo root; skipping creation', {
            script: 'pretool-skill.ts',
            path: target
          });
          continue;
        }
        try {
          fs.mkdirSync(resolved, { recursive: true });
        } catch (mkdirError) {
          throw new Error(`Could not create declared output directory ${target}: ${(mkdirError as Error).message}`);
        }
      }

      if (guard !== null && guard.expectedPin !== null) {
        storeExpectedPin(windowKey, guard.expectedPin);
      }
    }

    return { decision: 'allow' };
  } catch (enforcementErr) {
    if (claimedSlot && sessionId !== null) {
      releaseSlotDispatch(sessionId, skillName, toolUseId);
    }
    if (windowKey !== null) {
      abandonDeclaredOutputWindow(windowKey);
    }
    // Enforcement errors (including state write failures) fail closed
    // Prevents a skill from launching unchecked, or with no slot record, guard
    // decision or declared-output window, when enforcement or a hook-state
    // write or output-directory creation throws. Accepts a declared output
    // directory outside the repo root, whose creation is skipped with a warning.
    console.error(`[pretool-skill] Enforcement error, blocking: ${(enforcementErr as Error).message}`);
    return {
      decision: 'block',
      message: '',
      rule: 'fail-closed',
      code: 'enforcement-error',
      file: invocation.handoffPath,
      diagnostic: 'pretool-skill.ts runAdmission enforcement-error: ' + (enforcementErr as Error).message
    };
  }
}

async function main(): Promise<void> {
  // Wall-clock start of this admission; the timing warning fires on return
  // paths that crossed 75% of the configured Skill timeout.
  const startedAt = admissionStartedAt();
  const marks: Array<readonly [string, number]> = [];
  const mark = (stage: string): void => { marks.push([stage, Date.now()] as const); };
  const timingWarn = (): void => warnAdmissionTiming({ startedAt, now: Date.now(), marks });
  const stdinResult = await readRequiredHookStdinJson();
  // Prevents a framework Skill call from running with every admission check
  // skipped because the hook could not parse its stdin. Accepts valid input
  // for any tool, since non-Skill tools and non-framework skills exit allow.
  if (!stdinResult.ok) {
    const meta: Record<string, unknown> = { script: 'pretool-skill.ts', error: stdinResult.error.message };
    emit('BLOCK', 'hook-input-invalid', 'Skill enforcement hook received invalid stdin JSON', meta);
    exitBlock({
      rule: 'hook-input',
      code: 'hook-input-invalid',
      skill: null,
      session: null,
      attempt: null,
      file: null,
      diagnostic: blockLine('hook-input-invalid', 'Skill enforcement hook received invalid stdin JSON', meta)
    });
  }

  try {
    const { toolName, toolInput, sessionId } = stdinResult.data;
    mark('stdin');
    captureHookStdin('pretool', stdinResult.data.raw);

    if (sessionId !== null) {
      try { refreshLease(sessionId, leaseNow()); } catch {}
    }

    // Only validate Skill tool
    if (toolName !== 'Skill') {
      exitAllow();
    }

    const skillName: string = (toolInput.skill as string) || '';
    const browserDecision = classifyBrowserSkillName(skillName);

    // Must be a framework skill (registry-based check)
    const skill = getSkillByName(skillName);
    mark('registry');
    if (!skill && browserDecision.status !== 'blocked') {
      // Non-framework calls still reconcile this session's pending inline
      // completions and host-denied dispatches; no lease context exists on
      // this path.
      if (sessionId !== null) {
        const rawToolUse = stdinResult.data.raw.tool_use_id;
        reconcilePendingInline(sessionId, typeof rawToolUse === 'string' ? rawToolUse : null);
        reconcileDeniedDispatches(sessionId, {
          transcriptPath: rawTranscriptPath(stdinResult.data.raw),
          agentId: rawAgentId(stdinResult.data.raw)
        });
      }
      deliverCompletionNotices(sessionId);
      timingWarn();
      exitAllow(); // Allow non-framework skills without enforcement
    }

    const { normalizeInvocation } = require('../infrastructure/enforcement');
    const invocation: NormalizedInvocation = normalizeInvocation(toolName, toolInput);

    const input: AdmissionInput = {
      raw: stdinResult.data.raw,
      sessionId,
      skillName,
      skillKnown: skill !== null,
      invocation
    };

    // Lease-scoped Skills take-or-refuse the orchestration lease and hold it
    // through admission; exit happens only after the lock is released.
    const outcome: AdmissionOutcome = sessionId !== null && isLeaseScoped(skillName, invocation.handoff !== null)
      ? await leaseAdmission(sessionId, input)
      : await runAdmission(input, null);
    mark('admission');
    if (outcome.decision === 'block') {
      timingWarn();
      const rawToolUseId = stdinResult.data.raw.tool_use_id;
      exitBlock({
        rule: outcome.rule,
        code: outcome.code,
        skill: skillName,
        session: sessionId,
        attempt: typeof rawToolUseId === 'string' ? rawToolUseId : null,
        file: outcome.file,
        diagnostic: outcome.diagnostic
      }, outcome.message);
    }
    deliverCompletionNotices(sessionId);
    timingWarn();
    exitAllow();
  } catch (error) {
    // Prevents a framework skill from launching unchecked when the registry,
    // invocation normalizing or lease admission throws. Accepts a failed lease
    // refresh, which is swallowed above.
    if (stdinResult.data.toolName === 'Skill') {
      mark('error');
      timingWarn();
    }
    const meta: Record<string, unknown> = { script: 'pretool-skill.ts', error: (error as Error).message };
    emit('BLOCK', 'pretool-skill-error', 'Skill pre-enforcement error, blocking', meta);
    const rawToolUseId = stdinResult.data.raw.tool_use_id;
    exitBlock({
      rule: 'fail-closed',
      code: 'pretool-skill-error',
      skill: null,
      session: stdinResult.data.sessionId,
      attempt: typeof rawToolUseId === 'string' ? rawToolUseId : null,
      file: null,
      diagnostic: blockLine('pretool-skill-error', 'Skill pre-enforcement error, blocking', meta)
    });
  }
}

async function leaseAdmission(sessionId: string, input: AdmissionInput): Promise<AdmissionOutcome> {
  const result = await withLeaseAdmission(sessionId, leaseNow(), (held) => runAdmission(input, held));
  if (result.status === 'owner') {
    return result.value;
  }
  // Prevents a second session from dispatching framework skills while another
  // session orchestrates the same workspace, so two orchestrators advance the
  // same phase state. Accepts a takeover once the owner's last_seen is older
  // than LEASE_IDLE_MS, and the owning session's own dispatches.
  if (result.reason === 'owned-by-other') {
    const message: string = `[tamdoma][BLOCK][session-lease] Session ${result.owner} holds the orchestration lease (last seen ${new Date(result.last_seen).toISOString()}); run bun .claude/workflow/scripts/release-session-lease.ts to release it`;
    return { decision: 'block', message, rule: 'session-lease', code: 'owned-by-other', file: input.invocation.handoffPath, diagnostic: message };
  }
  // No recorded defect: withLeaseAdmission takes a free lease and never
  // returns unowned, so this refusal only closes the LeaseResult union.
  const message: string = '[tamdoma][BLOCK][session-lease] No session owns the orchestration lease';
  return { decision: 'block', message, rule: 'session-lease', code: 'no-owner', file: input.invocation.handoffPath, diagnostic: message };
}

main();
