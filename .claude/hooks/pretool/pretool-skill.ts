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
import { emit, readRequiredHookStdinJson, exitAllow, exitBlock } from '../infrastructure/hook-logger';
import { classifyBrowserSkillName } from '../infrastructure/browser-policy';
import { getSkillByName, getSkillEffortPin, isInlineSkill } from '../infrastructure/skill-registry';
import { normalizeRepoRelative, repoRoot, resolveRepoPathField, specPath } from '../infrastructure/paths';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { captureHookStdin } from '../posttool/dispatch-costs';
import {
  abandonDeclaredOutputWindow,
  buildSignalOrigin,
  claimSlotDispatch,
  isSlotSkillName,
  mutateHookStateStrict,
  readHookState,
  releaseSlotDispatch,
  resolveDispatchByWindowKey,
  resolveDispatchIdentity,
  setEffortFailure,
  signalOriginRetired,
  takePendingInlineCompletion
} from '../infrastructure/hook-state';
import type { PendingInlineCompletion } from '../infrastructure/hook-state';
import { evaluateDispatch, evaluateHostVersion } from '../infrastructure/effort-guard';
import type { EffortPin, GuardReason } from '../infrastructure/effort-guard';
import { readEffortSettings } from '../infrastructure/effort-settings';
import { isLeaseScoped, leaseNow, refreshLease, withLeaseAdmission } from '../infrastructure/session-lease';
import type { AdmissionOutcome, HeldLease } from '../infrastructure/session-lease';
import { appendEvidence, buildInlineEvidence, findInlineInterval, latestVersionStamp } from '../infrastructure/effort-evidence';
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
  'host-version-below-floor': 'upgrade Claude Code to 2.1.280 or newer',
  'host-version-unreadable': 'start the session on Claude Code 2.1.280 or newer'
};

// Reconcile pending inline completions for this session. This call's own
// tool_use_id is the interval's closing boundary; an interval still open
// stays pending.
function reconcilePendingInline(sessionId: string, toolUseId: string | null, held: HeldLease | null = null): void {
  const pending = readHookState(true).pending_inline_completions ?? {};
  const entries = Object.entries(pending).filter(([, entry]) => entry.session_id === sessionId);
  if (entries.length === 0) return;
  const { completeDispatch } = require('../posttool/skill-completion') as typeof import('../posttool/skill-completion');
  for (const [dispatchId, entry] of entries) {
    try {
      reconcileOneInline(dispatchId, entry, toolUseId, held, completeDispatch);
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
  completeDispatch: typeof import('../posttool/skill-completion').completeDispatch
): void {
  if (findInlineInterval(entry.transcript_path, entry.start_tool_use_id).end === null) return;

  const taken = takePendingInlineCompletion(dispatchId);
  if (taken === null) return;

  const input: InlineObservationInput = {
    kind: 'inline',
    transcriptPath: taken.transcript_path,
    startToolUseId: taken.start_tool_use_id,
    endToolUseId: closingToolUseId,
    operatorPromptUuid: null
  };
  const dispatch = resolveDispatchByWindowKey(normalizeRepoRelative(taken.ctx.argsPath));
  if (dispatch === null || dispatch.claimed_at !== undefined) {
    // Dispatch record pruned or already claimed: persist the evidence directly
    // so it is not lost and no second completion claims the record.
    const meta: EvidenceMeta = {
      session_id: taken.session_id,
      skill: taken.skill,
      worker: isSlotSkillName(taken.skill) ? resolveDispatchIdentity(taken.session_id, taken.skill) : null,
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
      completeDispatch(null, { ...taken.ctx, handoff }, held);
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
    return;
  }

  completeDispatch(dispatch, {
    ...taken.ctx,
    handoff: parseHandoffFile(taken.ctx.argsPath)?.handoff ?? null,
    effortEvidence: input,
    evidenceSource: 'inline-reconcile'
  }, held);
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

interface AdmissionInput {
  raw: Record<string, unknown>;
  sessionId: string | null;
  skillName: string;
  skillKnown: boolean;
  invocation: NormalizedInvocation;
}

// Admission body: pending-inline reconcile through declared-output window.
// Returns the outcome instead of exiting so a lease wrapper can release its
// lock before pretool exits on the returned decision.
async function runAdmission(input: AdmissionInput, held: HeldLease | null): Promise<AdmissionOutcome> {
  const { raw, sessionId, skillName, invocation } = input;

  // Reconcile pending inline completions for this session before anything
  // else; this call's tool_use_id closes their transcript interval.
  if (sessionId !== null) {
    const rawToolUse = raw.tool_use_id;
    reconcilePendingInline(sessionId, typeof rawToolUse === 'string' ? rawToolUse : null, held);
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
    if (!decision.allow) {
      appendGuardDecision({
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
      });
      return { decision: 'block', message: '[tamdoma][BLOCK][' + decision.reason + '] ' + decision.detail + ' \u2014 ' + GUARD_FIX_LINES[decision.reason] };
    }
  }

  // Host-version floor: a framework skill call with a transcript is refused
  // before the slot claim when the running version is unreadable or below
  // the floor. Skipped when stdin carries no transcript_path (synthetic
  // or test invocations).
  const transcriptPath = input.skillKnown && typeof raw.transcript_path === 'string' && raw.transcript_path !== ''
    ? raw.transcript_path
    : null;
  if (transcriptPath !== null) {
    const decision = evaluateHostVersion(latestVersionStamp(transcriptPath), transcriptPath);
    if (!decision.allow) {
      appendGuardDecision({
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
      });
      return { decision: 'block', message: '[tamdoma][BLOCK][' + decision.reason + '] ' + decision.detail + ' \u2014 ' + GUARD_FIX_LINES[decision.reason] };
    }
  }

  const { validateResumeDispatch } = require('../validation/validate-orchestrator-work');
  const resumeDispatchResult = validateResumeDispatch(invocation.handoffPath, skillName);
  if (!resumeDispatchResult.allowed) {
    return { decision: 'block', message: resumeDispatchResult.message || '[tamdoma][BLOCK][resume-dispatch] Skill dispatch blocked by Workspace Resume State freshness gate' };
  }

  const { validateRetiredDispatch } = require('../validation/validate-orchestrator-work');
  const retiredDispatchResult = validateRetiredDispatch(invocation.handoffPath, invocation.handoff);
  if (!retiredDispatchResult.allowed) {
    return { decision: 'block', message: retiredDispatchResult.message || '[tamdoma][BLOCK][retired-dispatch] Skill dispatch blocked: writes a retired design' };
  }

  // Reject dispatch when the declared log path already holds a DONE log.
  const declaredLogPath = invocation.handoff?.outputs?.log_path;
  if (typeof declaredLogPath === 'string' && declaredLogPath.trim() !== '') {
    const resolvedLogPath = resolveRepoPathField(declaredLogPath);
    if (fs.existsSync(resolvedLogPath)) {
      const frontmatter = extractFrontmatter(fs.readFileSync(resolvedLogPath, 'utf8'));
      const done = frontmatter !== null && !isFrontmatterError(frontmatter)
        && (DONE_LOG_RESULTS.has(String(frontmatter.result ?? '').toLowerCase())
          || DONE_LOG_STATUSES.has(String(frontmatter.status ?? '').toLowerCase()));
      if (done) {
        emit('BLOCK', 'log-collision', 'Declared log path already holds a DONE log', {
          script: 'pretool-skill.ts',
          path: declaredLogPath
        });
        return { decision: 'block', message: '' };
      }
    }
  }

  let claimedSlot = false;
  let windowKey: string | null = null;
  try {
    const rawToolUseId = raw.tool_use_id;
    const toolUseId = typeof rawToolUseId === 'string' ? rawToolUseId : undefined;
    if (isSlotSkillName(skillName) && invocation.handoff && invocation.handoffPath && sessionId !== null) {
      claimSlotDispatch({
        session_id: sessionId,
        slot: skillName,
        worker: invocation.handoff.skill ?? '',
        handoff_path: invocation.handoffPath,
        tool_use_id: toolUseId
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
        releaseSlotDispatch(sessionId, skillName);
      }
      return { decision: 'block', message: formatResult(result) };
    }

    // Forked skill workers write declared outputs directly; grant the Skill lane its declared-output window.
    if (invocation.handoffPath && invocation.handoff) {
      const { openDeclaredOutputAuthority } = require('./declared-output-window') as typeof import('./declared-output-window');
      openDeclaredOutputAuthority(invocation.handoffPath, invocation.handoff, {
        sessionId,
        skillName,
        toolUseId
      });
      windowKey = normalizeRepoRelative(invocation.handoffPath);

      // Create declared output dirs after admission and the declared-output window, so the worker can write into them.
      const outputs = invocation.handoff.outputs;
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
      releaseSlotDispatch(sessionId, skillName);
    }
    if (windowKey !== null) {
      abandonDeclaredOutputWindow(windowKey);
    }
    // Enforcement errors (including state write failures) fail closed
    console.error(`[pretool-skill] Enforcement error, blocking: ${(enforcementErr as Error).message}`);
    return { decision: 'block', message: '' };
  }
}

async function main(): Promise<void> {
  const stdinResult = await readRequiredHookStdinJson();
  if (!stdinResult.ok) {
    emit('BLOCK', 'hook-input-invalid', 'Skill enforcement hook received invalid stdin JSON', {
      script: 'pretool-skill.ts',
      error: stdinResult.error.message
    });
    exitBlock();
  }

  try {
    const { toolName, toolInput, sessionId } = stdinResult.data;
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
    if (!skill && browserDecision.status !== 'blocked') {
      // Non-framework calls still reconcile this session's pending inline
      // completions; no lease context exists on this path.
      if (sessionId !== null) {
        const rawToolUse = stdinResult.data.raw.tool_use_id;
        reconcilePendingInline(sessionId, typeof rawToolUse === 'string' ? rawToolUse : null);
      }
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
    if (outcome.decision === 'block') {
      exitBlock(outcome.message);
    }
    exitAllow();
  } catch (error) {
    emit('BLOCK', 'pretool-skill-error', 'Skill pre-enforcement error, blocking', {
      script: 'pretool-skill.ts',
      error: (error as Error).message
    });
    exitBlock();
  }
}

async function leaseAdmission(sessionId: string, input: AdmissionInput): Promise<AdmissionOutcome> {
  const result = await withLeaseAdmission(sessionId, leaseNow(), (held) => runAdmission(input, held));
  if (result.status === 'owner') {
    return result.value;
  }
  if (result.reason === 'owned-by-other') {
    return {
      decision: 'block',
      message: `[tamdoma][BLOCK][session-lease] Session ${result.owner} holds the orchestration lease (last seen ${new Date(result.last_seen).toISOString()}); run bun .claude/workflow/scripts/release-session-lease.ts to release it`
    };
  }
  return { decision: 'block', message: '[tamdoma][BLOCK][session-lease] No session owns the orchestration lease' };
}

main();
