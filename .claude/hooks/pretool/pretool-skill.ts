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
import { getSkillByName } from '../infrastructure/skill-registry';
import { normalizeRepoRelative, repoRoot, resolveRepoPathField, specPath } from '../infrastructure/paths';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { captureHookStdin } from '../posttool/dispatch-costs';
import {
  claimSlotDispatch,
  isSlotSkillName,
  mutateHookStateStrict,
  readHookState,
  releaseSlotDispatch,
  resolveDispatchByWindowKey,
  resolveDispatchIdentity,
  setEffortFailure,
  takePendingInlineCompletion
} from '../infrastructure/hook-state';
import type { PendingInlineCompletion } from '../infrastructure/hook-state';
import { evaluateDispatch } from '../infrastructure/effort-guard';
import type { EffortPin, GuardReason } from '../infrastructure/effort-guard';
import { readEffortSettings } from '../infrastructure/effort-settings';
import { findRunningVersion } from '../infrastructure/transcript-host';
import { appendEvidence, buildInlineEvidence, findInlineInterval } from '../infrastructure/effort-evidence';
import type { EvidenceMeta, InlineObservationInput } from '../infrastructure/effort-evidence';
import { parseHandoffFile } from '../infrastructure/handoff';
import type { EnforcementResult, NormalizedInvocation } from '../types';

const DONE_LOG_RESULTS: ReadonlySet<string> = new Set(['done', 'partial']);
const DONE_LOG_STATUSES: ReadonlySet<string> = new Set(['success', 'partial']);

const INLINE_RECONCILE_WAIT_MS = 3000;
const INLINE_RECONCILE_POLL_MS = 50;

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function effortPinFromFrontmatter(skillPath: string | undefined): EffortPin | null {
  if (!skillPath) return null;
  let content: string;
  try {
    content = fs.readFileSync(path.isAbsolute(skillPath) ? skillPath : path.join(repoRoot(), skillPath), 'utf8');
  } catch {
    return null;
  }
  const frontmatter = extractFrontmatter(content);
  if (frontmatter === null || isFrontmatterError(frontmatter)) return null;
  const model = frontmatter.model;
  const effort = frontmatter.effort;
  if (typeof model !== 'string' || model === '' || typeof effort !== 'string' || effort === '') {
    return null;
  }
  return { model, effort };
}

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
  'host-version-below-floor': 'restart the Claude Code session',
  'host-version-unknown': 'restart the Claude Code session',
  'effort-override-mismatch': 'unset CLAUDE_CODE_EFFORT_LEVEL or match the pinned effort',
  'effort-cap-below-pin': 'raise the maxEffortLevel cap or lower the pinned effort',
  'model-not-available': 'add the pinned model to availableModels or repin the skill',
  'slot-worker-pin-mismatch': 'dispatch a worker pinned to the same model and effort as the slot',
  'effort-pin-missing': 'add model and effort frontmatter to the skill'
};

// Reconcile pending inline completions for this session. This call's own
// tool_use_id is the interval's closing boundary; the transcript lags, so the
// scan polls briefly. An interval still open after the wait stays pending.
function reconcilePendingInline(sessionId: string, toolUseId: string | null): void {
  const pending = readHookState(true).pending_inline_completions ?? {};
  const entries = Object.entries(pending).filter(([, entry]) => entry.session_id === sessionId);
  if (entries.length === 0) return;
  const { completeDispatch } = require('../posttool/skill-completion') as typeof import('../posttool/skill-completion');
  for (const [dispatchId, entry] of entries) {
    try {
      reconcileOneInline(dispatchId, entry, toolUseId, completeDispatch);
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
  completeDispatch: typeof import('../posttool/skill-completion').completeDispatch
): void {
  const deadline = Date.now() + INLINE_RECONCILE_WAIT_MS;
  let interval = findInlineInterval(entry.transcript_path, entry.start_tool_use_id);
  while (interval.end === null) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) return;
    sleepSync(Math.min(INLINE_RECONCILE_POLL_MS, remaining));
    interval = findInlineInterval(entry.transcript_path, entry.start_tool_use_id);
  }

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
  if (dispatch === null) {
    // Dispatch record pruned: persist the evidence directly so it is not lost.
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
      completeDispatch(null, { ...taken.ctx, handoff });
    } else {
      setEffortFailure(dispatchId, {
        skill: taken.skill,
        phase: typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode',
        handoff_path: record.handoff_path,
        status: record.status === 'mismatch' ? 'mismatch' : 'unverified',
        record_id: record.record_id
      });
    }
    return;
  }

  completeDispatch(dispatch, {
    ...taken.ctx,
    handoff: parseHandoffFile(taken.ctx.argsPath)?.handoff ?? null,
    effortEvidence: input,
    evidenceSource: 'inline-reconcile'
  });
}

interface GuardContext {
  sessionId: string;
  toolUseId: string;
  transcriptPath: string;
  workerName: string | null;
  expectedPin: EffortPin | null;
  slotPin: EffortPin | null;
}

// The guard needs an attributable call: session_id, tool_use_id and
// transcript_path. Without them the running version can never be attributed,
// so the guard does not run at all (fixture and non-hook invocations).
function buildGuardContext(
  raw: Record<string, unknown>,
  sessionId: string | null,
  skillName: string,
  skillPath: string | undefined,
  invocation: NormalizedInvocation
): GuardContext | null {
  const toolUseId = typeof raw.tool_use_id === 'string' && raw.tool_use_id !== '' ? raw.tool_use_id : null;
  const transcriptPath = typeof raw.transcript_path === 'string' && raw.transcript_path !== '' ? raw.transcript_path : null;
  if (sessionId === null || toolUseId === null || transcriptPath === null) {
    return null;
  }
  const slotPin = effortPinFromFrontmatter(skillPath);
  let workerName: string | null = null;
  let expectedPin = slotPin;
  if (isSlotSkillName(skillName) && invocation.handoff) {
    workerName = typeof invocation.handoff.skill === 'string' && invocation.handoff.skill !== ''
      ? invocation.handoff.skill
      : null;
    expectedPin = workerName !== null ? effortPinFromFrontmatter(getSkillByName(workerName)?.path) : null;
  }
  return { sessionId, toolUseId, transcriptPath, workerName, expectedPin, slotPin };
}

function storeExpectedPin(windowKey: string, pin: EffortPin): void {
  mutateHookStateStrict((state) => {
    const dispatch = state.skill_dispatches?.[windowKey];
    if (dispatch) {
      dispatch.expected_pin = pin;
    }
  });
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

    // Only validate Skill tool
    if (toolName !== 'Skill') {
      exitAllow();
    }

    // Reconcile pending inline completions for this session before anything
    // else; this call's tool_use_id closes their transcript interval.
    if (typeof sessionId === 'string' && sessionId !== '') {
      const rawToolUse = stdinResult.data.raw.tool_use_id;
      reconcilePendingInline(sessionId, typeof rawToolUse === 'string' ? rawToolUse : null);
    }

    const skillName: string = (toolInput.skill as string) || '';
    const browserDecision = classifyBrowserSkillName(skillName);

    // Must be a framework skill (registry-based check)
    const skill = getSkillByName(skillName);
    if (!skill && browserDecision.status !== 'blocked') {
      exitAllow(); // Allow non-framework skills without enforcement
    }

    const { normalizeInvocation, runEnforcement, formatResult } = require('../infrastructure/enforcement');

    const invocation: NormalizedInvocation = normalizeInvocation(toolName, toolInput);

    // Effort dispatch guard: runs before slot claim and enforcement so a
    // block leaves no slot record. Skipped when the call is unattributable.
    const guard = skill === null ? null : buildGuardContext(stdinResult.data.raw, sessionId, skillName, skill.path, invocation);
    if (guard !== null) {
      const settings = readEffortSettings(repoRoot());
      const runningVersion = findRunningVersion(guard.transcriptPath, guard.sessionId, guard.toolUseId);
      const decision = evaluateDispatch({
        pin: guard.expectedPin,
        slotPin: guard.workerName !== null ? guard.slotPin : null,
        envOverride: settings.envOverride,
        caps: settings.caps,
        runningVersion: runningVersion === 'unknown' ? null : runningVersion,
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
        exitBlock('[tamdoma][BLOCK][' + decision.reason + '] ' + decision.detail + ' — ' + GUARD_FIX_LINES[decision.reason]);
      }
    }

    const { validateResumeDispatch } = require('../validation/validate-orchestrator-work');
    const resumeDispatchResult = validateResumeDispatch(invocation.handoffPath, skillName);
    if (!resumeDispatchResult.allowed) {
      console.error(resumeDispatchResult.message || '[tamdoma][BLOCK][resume-dispatch] Skill dispatch blocked by Workspace Resume State freshness gate');
      exitBlock();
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
          exitBlock();
        }
      }
    }

    // Create declared output dirs before enforcement so skills can write into them.
    if (invocation.handoff) {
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
          emit('WARN', 'handoff-output-dir-create-failed', 'Could not create declared output directory', {
            script: 'pretool-skill.ts',
            path: target,
            error: (mkdirError as Error).message
          });
        }
      }
    }

    let claimedSlot = false;
    try {
      const rawToolUseId = stdinResult.data.raw.tool_use_id;
      const toolUseId = typeof rawToolUseId === 'string' ? rawToolUseId : undefined;
      if (isSlotSkillName(skillName) && invocation.handoff && invocation.handoffPath && typeof sessionId === 'string' && sessionId !== '') {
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
        if (claimedSlot && typeof sessionId === 'string' && sessionId !== '') {
          releaseSlotDispatch(sessionId, skillName);
        }
        exitBlock(formatResult(result));
      }

      // Forked skill workers write declared outputs directly; grant the Skill lane its declared-output window.
      if (invocation.handoffPath && invocation.handoff) {
        const { openDeclaredOutputAuthority } = require('./declared-output-window') as typeof import('./declared-output-window');
        openDeclaredOutputAuthority(invocation.handoffPath, invocation.handoff, {
          sessionId,
          skillName,
          toolUseId
        });
        if (guard !== null && guard.expectedPin !== null) {
          storeExpectedPin(normalizeRepoRelative(invocation.handoffPath), guard.expectedPin);
        }
      }

      exitAllow();
    } catch (enforcementErr) {
      if (claimedSlot && typeof sessionId === 'string' && sessionId !== '') {
        releaseSlotDispatch(sessionId, skillName);
      }
      // Enforcement errors (including state write failures) fail closed
      console.error(`[pretool-skill] Enforcement error, blocking: ${(enforcementErr as Error).message}`);
      exitBlock();
    }

  } catch (error) {
    emit('BLOCK', 'pretool-skill-error', 'Skill pre-enforcement error, blocking', {
      script: 'pretool-skill.ts',
      error: (error as Error).message
    });
    exitBlock();
  }
}

main();
