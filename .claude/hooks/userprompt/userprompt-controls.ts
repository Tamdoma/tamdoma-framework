#!/usr/bin/env bun
/**
 * USERPROMPT CONTROLS HOOK
 *
 * UserPromptSubmit hook that handles framework control tokens and checkpoint
 * responses without performing arbitrary semantic matching or skill suggestion
 * behavior; compact-class operator language is the one narrow literal-match
 * exception, see ## Compact Boundary Detection below.
 */

import { emit, readHookStdinJsonResult, writeHookSpecificOutput, exitAllow } from '../infrastructure/hook-logger';
import * as fs from 'fs';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { activeWorkspace, specPath } from '../infrastructure/paths';
import { evaluateResumeReadiness, type WorkspaceStateFrontmatter } from '../validation/freshness-predicates';
import { formatInvalidSelection } from '../infrastructure/phase-actor';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';

type HookStateControls = typeof import('../infrastructure/hook-state');
type HookReadResult = Awaited<ReturnType<typeof readHookStdinJsonResult>>;

/**
 * ## Compact Boundary Detection
 *
 * This literal matcher is the only prompt-language exception in this hook. It
 * warns before operator-initiated compaction when the active workspace is not
 * already parked with a fresh Workspace Resume State. No further literal-match
 * exceptions without an issue authorizing the addition.
 */
function isCompactBoundaryPrompt(prompt: string): boolean {
  return /\bcompact\b/i.test(prompt)
    || /\bcompact the (conversation|context)\b/i.test(prompt)
    || /\bcompact now\b/i.test(prompt)
    || /\blet's compact\b/i.test(prompt);
}

function loadWorkspaceState(): WorkspaceStateFrontmatter | null {
  if (!activeWorkspace()) {
    return null;
  }
  const statePath = specPath('orchestrator', 'state.md');
  if (!fs.existsSync(statePath)) {
    return null;
  }
  const frontmatter = extractFrontmatter(fs.readFileSync(statePath, 'utf8'));
  return !frontmatter || isFrontmatterError(frontmatter)
    ? null
    : frontmatter as WorkspaceStateFrontmatter;
}

function rejectInvalidInput(result: Extract<HookReadResult, { ok: false }>): never {
  emit('WARN', 'hook-input-invalid', 'UserPromptSubmit hook input rejected', {
    error: result.error.message
  });
  writeHookSpecificOutput('UserPromptSubmit', {
    additionalContext: `Hook input was rejected: ${result.error.message}`
  });
  exitAllow();
}

function handleCompactBoundary(prompt: string): boolean {
  const workspaceState = loadWorkspaceState();
  if (!workspaceState || !isCompactBoundaryPrompt(prompt)) {
    return false;
  }
  const readiness = workspaceState.workflow_state === 'awaiting_operator_resume'
    ? evaluateResumeReadiness(workspaceState)
    : { ok: false, failed: { predicate: 'workflow_state', message: 'workspace is not awaiting_operator_resume' } };
  if (readiness.ok) {
    return false;
  }
  emit('WARN', 'compact-boundary', 'Compact-class prompt before fresh Workspace Resume State', {
    predicate: readiness.failed?.predicate,
    workspace: activeWorkspace()
  });
  writeHookSpecificOutput('UserPromptSubmit', {
    additionalContext: 'Before compacting this workspace, run admin-create-resume-state so the next session can resume from a fresh Workspace Resume State.'
  });
  return true;
}

function handleResume(prompt: string, controls: HookStateControls): boolean {
  if (!/^RESUME[.!]?$/i.test(prompt)) {
    return false;
  }
  const gate = controls.getCheckpointGate();
  if (gate?.status === 'stopped') {
    controls.resumeCheckpoint();
    emit('INFO', 'checkpoint-resumed', 'User resumed stopped workflow', {
      phase: gate.phase,
      skill: gate.skill
    });
    writeHookSpecificOutput('UserPromptSubmit', {
      additionalContext: `Workflow resumed from stopped state for "${gate.phase}". Checkpoint cleared.`
    });
  }
  return true;
}

function handleCheckpointOverride(prompt: string, controls: HookStateControls): boolean {
  if (!/^\s*CHECKPOINT OVERRIDE:\s*SKIP\s*$/im.test(prompt)) {
    return false;
  }
  const gate = controls.getCheckpointGate();
  if (gate?.status === 'approved') {
    const reason = 'CHECKPOINT OVERRIDE: SKIP refused: no live checkpoint gate to skip.';
    emit('BLOCK', 'checkpoint-override-refused', reason);
    writeHookSpecificOutput('UserPromptSubmit', { additionalContext: reason });
    return true;
  }
  if (gate?.status === 'stopped') {
    const reason = `CHECKPOINT OVERRIDE: SKIP refused: the checkpoint gate for "${gate.phase}" is stopped. Type RESUME to continue the workflow, or leave it stopped.`;
    emit('BLOCK', 'checkpoint-override-refused', reason, {
      phase: gate.phase,
      skill: gate.skill
    });
    writeHookSpecificOutput('UserPromptSubmit', { additionalContext: reason });
    return true;
  }
  const resolution = controls.resolveCheckpointGate({ action: 'skip' });
  if (resolution.status !== 'resolved') {
    const failureMessage = resolution.status === 'invalid-selection'
      ? formatInvalidSelection(resolution)
      : resolution.status === 'invalid-gate'
        ? resolution.message
        : `Checkpoint could not be skipped: ${resolution.reason}`;
    emit('BLOCK', 'checkpoint-resolution-blocked', failureMessage, {
      phase: gate?.phase,
      skill: gate?.skill,
      action: 'skip'
    });
    writeHookSpecificOutput('UserPromptSubmit', { additionalContext: failureMessage });
    return true;
  }
  const message = resolution.advancement?.status === 'advanced'
    ? `Checkpoint skipped for "${resolution.advancement.from}" — advanced to "${resolution.advancement.to}".`
    : `Checkpoint skipped for "${resolution.gate?.phase ?? 'checkpoint'}".`;
  emit('INFO', 'checkpoint-skipped', 'User skipped checkpoint through the checked transition', {
    phase: resolution.gate?.phase,
    skill: resolution.gate?.skill
  });
  const heldLines = controls.renderHeldPrint(controls.readLiveHeldFiles().entries);
  writeHookSpecificOutput('UserPromptSubmit', {
    additionalContext: heldLines.length ? message + '\n' + heldLines.join('\n') : message
  });
  return true;
}

function handleParallelOverride(prompt: string, controls: HookStateControls): boolean {
  if (!/^\s*PARALLEL OVERRIDE:\s*ALLOW_SEQUENTIAL\s*$/im.test(prompt)) {
    return false;
  }
  controls.setParallelOverride('allow_sequential');
  emit('INFO', 'parallel-override', 'User explicitly allowed sequential execution');
  writeHookSpecificOutput('UserPromptSubmit', {
    additionalContext: 'PARALLEL OVERRIDE accepted. Sequential execution allowed for next spawn.'
  });
  return true;
}

// Log-path patterns for batch worker completion notifications; kept local
// because the patterns are only needed for the summary line.
const TASK_NOTIFICATION_LOG_PATTERNS: RegExp[] = [
  /Log:\s*([\/\\]?.spec[\/\\][^\s]+\.md)/i,
  /Log written to:\s*([\/\\]?.spec[\/\\][^\s]+\.md)/i,
  /Execution log:\s*([\/\\]?.spec[\/\\][^\s]+\.md)/i,
  /Change log:\s*([\/\\]?.spec[\/\\][^\s]+\.md)/i,
  /([\/\\]?.spec[\/\\][^\s]*logs[\/\\][^\/\\]+[\/\\][\d-]+[^\/\\\s]+\.md)/i,
  /(logs[\/\\][^\/\\]+[\/\\][\d-]+[^\/\\]+\.md)/i,
];

export function batchCompletionLine(prompt: string): string | null {
  const notification = prompt.match(/<task-notification>([\s\S]*?)<\/task-notification>/i);
  if (!notification) {
    return null;
  }
  const body = notification[1];
  const logPath = TASK_NOTIFICATION_LOG_PATTERNS
    .map((pattern) => body.match(pattern)?.[1])
    .find((match): match is string => Boolean(match));
  if (logPath) {
    const label = logPath.replace(/\\/g, '/').split('/').pop()!.replace(/\.md$/i, '');
    return `Batch ${label} complete \u2014 log: ${logPath}`;
  }
  const taskId = body.match(/task[_\s-]?id:\s*(\S+)/i)?.[1];
  return taskId ? `Batch ${taskId} complete` : null;
}

export function drainCompletionNotices(sessionId: string | null, controls: HookStateControls): boolean {
  if (!sessionId) {
    return false;
  }
  // Read before the mutation: takeCompletionNotices persists unconditionally,
  // and a prompt with nothing pending must leave hook state byte-identical.
  const hasPending = controls.completionNoticeRecords(controls.readHookState(true))
    .some((record) => record.session_id === sessionId && record.notice_pending);
  if (!hasPending) {
    return false;
  }
  const lines = controls.takeCompletionNotices(sessionId);
  if (lines.length === 0) {
    return false;
  }
  const additionalContext = lines.join('\n');
  emit('INFO', 'batch-complete', additionalContext);
  writeHookSpecificOutput('UserPromptSubmit', { additionalContext });
  return true;
}

function normalizeNoticeLogPath(value: string): string {
  return value.replace(/\\/g, '/').replace(/^\/+/, '');
}

type LogNoticeMatch =
  | { kind: 'pending'; lines: string[] }
  | { kind: 'drained' }
  | { kind: 'none' };

// Takes the pending notice lines of the records written to one log path; a
// record already drained reports 'drained' so the notification is suppressed.
function takePendingNoticeForLog(logPath: string, controls: HookStateControls): LogNoticeMatch {
  const target = normalizeNoticeLogPath(logPath);
  return controls.mutateHookStateStrict((state): LogNoticeMatch => {
    const matches = controls.completionNoticeRecords(state)
      .filter((record) => record.log_path !== '' && normalizeNoticeLogPath(record.log_path) === target);
    if (matches.some((record) => record.notice_pending)) {
      const lines: string[] = matches.filter((record) => record.notice_pending).map((record) => {
        delete record.notice_pending;
        record.notice_emitted = true;
        return record.notice_line!;
      });
      return { kind: 'pending', lines };
    }
    return matches.some((record) => record.notice_emitted === true) ? { kind: 'drained' } : { kind: 'none' };
  });
}

function handleTaskNotification(prompt: string, controls: HookStateControls, sessionId: string | null): boolean {
  const generic = batchCompletionLine(prompt);
  if (!generic) {
    return false;
  }
  const logPath = generic.match(/log:\s*(\S+)/i)?.[1];
  const match: LogNoticeMatch = logPath ? takePendingNoticeForLog(logPath, controls) : { kind: 'none' };
  // The session's other still-pending lines drain after the log-matched
  // read so a record it already claimed can never emit twice.
  const sessionLines = sessionId !== null ? controls.takeCompletionNotices(sessionId) : [];
  if (match.kind === 'drained') {
    emit('INFO', 'batch-complete-dedup', 'Task notification suppressed; queued notice already drained', { log: logPath });
    if (sessionLines.length === 0) {
      return true;
    }
    emit('INFO', 'batch-complete', sessionLines.join('\n'));
    writeHookSpecificOutput('UserPromptSubmit', { additionalContext: sessionLines.join('\n') });
    return true;
  }
  const lines = [...sessionLines, ...(match.kind === 'pending' && match.lines.length > 0 ? match.lines : [generic])];
  emit('INFO', 'batch-complete', lines.join('\n'));
  writeHookSpecificOutput('UserPromptSubmit', { additionalContext: lines.join('\n') });
  return true;
}

/**
 * Stamp the operator prompt onto the awaiting checkpoint gate. The stamp is
 * the approval record the approve-checkpoint script reads; no prompt resolves
 * a gate from here. Non-exiting: a gate that stops awaiting inside the lock
 * simply keeps its state.
 */
function stampCheckpointPrompt(prompt: string, controls: HookStateControls, sessionId: string | null): void {
  if (prompt.includes('<task-notification')) {
    return;
  }
  const gate = controls.getCheckpointGate();
  if (!gate || gate.status !== 'awaiting_user') {
    return;
  }
  const now = Date.now();
  controls.mutateHookStateStrict((state) => {
    const live = state.checkpoint_gate;
    if (!live || live.status !== 'awaiting_user' || !controls.sameCheckpointGateEntry(gate, live)) {
      return;
    }
    if (live.prompt_stamp && live.prompt_stamp.at > now) {
      return;
    }
    live.prompt_stamp = {
      key: 'prompt:' + (sessionId ?? 'none') + ':' + now,
      at: now,
      text: prompt
    };
  });
}

function dispatchPrompt(prompt: string, controls: HookStateControls, sessionId: string | null): void {
  if (handleTaskNotification(prompt, controls, sessionId)) exitAllow();
  stampCheckpointPrompt(prompt, controls, sessionId);
  if (handleCompactBoundary(prompt)) exitAllow();
  if (handleResume(prompt, controls)) exitAllow();
  if (handleCheckpointOverride(prompt, controls)) exitAllow();
  if (handleParallelOverride(prompt, controls)) exitAllow();
  if (drainCompletionNotices(sessionId, controls)) exitAllow();
  exitAllow();
}

function reportHookError(error: unknown): never {
  try {
    emit('WARN', 'userprompt-controls-error', `Hook error: ${(error as Error).message}`);
  } catch {
    console.error(`[userprompt-controls] Error: ${(error as Error).message}`);
  }
  exitAllow();
}

async function main(): Promise<void> {
  const result = await readHookStdinJsonResult();
  if (!result.ok) {
    rejectInvalidInput(result);
  }
  try {
    const prompt = String(result.data.raw.prompt || '').trim();
    if (!prompt) {
      exitAllow();
    }
    const controls = require('../infrastructure/hook-state') as HookStateControls;
    if (result.data.sessionId !== null) {
      try { refreshLease(result.data.sessionId, leaseNow()); } catch {}
    }
    dispatchPrompt(prompt, controls, result.data.sessionId);
  } catch (error) {
    reportHookError(error);
  }
}

if (require.main === module) {
  main();
}
