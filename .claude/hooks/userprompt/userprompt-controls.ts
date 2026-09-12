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

type ProceedPromptResult =
  | { kind: 'accepted'; alias: string | null }
  | { kind: 'near-miss'; token: string }
  | { kind: 'unrelated' };

function stripTokenPunctuation(token: string): string {
  return token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

function damerauLevenshteinDistance(left: string, right: string): number {
  const distances: number[][] = Array.from(
    { length: left.length + 1 },
    (_, row) => Array.from({ length: right.length + 1 }, (_, column) => row === 0 ? column : row)
  );
  for (let row = 1; row <= left.length; row++) {
    for (let column = 1; column <= right.length; column++) {
      const substitutionCost = left[row - 1] === right[column - 1] ? 0 : 1;
      distances[row][column] = Math.min(
        distances[row - 1][column] + 1,
        distances[row][column - 1] + 1,
        distances[row - 1][column - 1] + substitutionCost
      );
      if (
        row > 1 &&
        column > 1 &&
        left[row - 1] === right[column - 2] &&
        left[row - 2] === right[column - 1]
      ) {
        distances[row][column] = Math.min(
          distances[row][column],
          distances[row - 2][column - 2] + 1
        );
      }
    }
  }
  return distances[left.length][right.length];
}

export function parseProceedPrompt(prompt: string): ProceedPromptResult {
  const tokens = prompt.trim().split(/\s+/);
  const firstToken = stripTokenPunctuation(tokens[0] || '').toLowerCase();
  const distance = damerauLevenshteinDistance(firstToken, 'proceed');
  if (distance <= 1) {
    const secondToken = stripTokenPunctuation(tokens[1] || '');
    return {
      kind: 'accepted',
      alias: /^B\d+$/i.test(secondToken) ? secondToken.toUpperCase() : null
    };
  }
  return distance === 2
    ? { kind: 'near-miss', token: firstToken }
    : { kind: 'unrelated' };
}

function rejectInvalidInput(result: Extract<HookReadResult, { ok: false }>): never {
  const prompt = typeof result.raw?.prompt === 'string' ? result.raw.prompt.trim() : '';
  emit('WARN', 'hook-input-invalid', 'UserPromptSubmit hook input rejected', {
    error: result.error.message
  });
  writeHookSpecificOutput('UserPromptSubmit', {
    additionalContext: /^SPAWN GRANT:\s*ON$/i.test(prompt)
      ? 'SPAWN GRANT: ON was not applied because session identity was malformed.'
      : `Hook input was rejected: ${result.error.message}`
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

function handleSpawnGrant(
  prompt: string,
  sessionId: string | null,
  controls: HookStateControls
): boolean {
  if (/^SPAWN GRANT:\s*OFF$/i.test(prompt)) {
    controls.clearSpawnGrant();
    emit('INFO', 'spawn-grant-off', 'Session-bound spawn grant disabled');
    writeHookSpecificOutput('UserPromptSubmit', { additionalContext: 'SPAWN GRANT disabled.' });
    return true;
  }
  if (!/^SPAWN GRANT:\s*ON$/i.test(prompt)) {
    return false;
  }
  if (!sessionId) {
    emit('WARN', 'spawn-grant-missing-session', 'Spawn grant not created because session identity is unavailable');
    writeHookSpecificOutput('UserPromptSubmit', {
      additionalContext: 'SPAWN GRANT: ON was not applied because this hook input has no session identity.'
    });
    return true;
  }
  controls.setSpawnGrant(sessionId);
  emit('INFO', 'spawn-grant-on', 'Session-bound spawn grant enabled', { sessionId });
  writeHookSpecificOutput('UserPromptSubmit', {
    additionalContext: 'SPAWN GRANT enabled for this session.'
  });
  return true;
}

function handleSpawnOverride(prompt: string, controls: HookStateControls): boolean {
  if (!/^SPAWN OVERRIDE:\s*NO PROCEED$/i.test(prompt)) {
    return false;
  }
  controls.setSpawnOverride('no_proceed');
  emit('INFO', 'spawn-override', 'User explicitly bypassed spawn confirmation');
  writeHookSpecificOutput('UserPromptSubmit', {
    additionalContext: 'SPAWN OVERRIDE accepted. The next eligible default spawn will bypass confirmation.'
  });
  return true;
}

function handleAcceptedProceed(
  result: Extract<ProceedPromptResult, { kind: 'accepted' }>,
  controls: HookStateControls
): void {
  const intentResult = controls.confirmIntentGate({ alias: result.alias || undefined });
  if (intentResult.ok) {
    const description = result.alias ? `batch ${result.alias}` : intentResult.gate.scope.skill || 'spawn';
    emit('INFO', 'intent-gate-confirmed', 'User confirmed intent gate', {
      gateId: intentResult.gate.id,
      alias: intentResult.gate.alias,
      skill: intentResult.gate.scope.skill,
      batchId: intentResult.gate.scope.batchId
    });
    writeHookSpecificOutput('UserPromptSubmit', {
      additionalContext: `PROCEED confirmed for ${description}. Spawn authorized.`
    });
  } else if (!result.alias && intentResult.reason === 'ambiguous_pending_gates') {
    emit('WARN', 'proceed-ambiguous-gates', 'PROCEED could not select one of multiple pending spawn gates');
    writeHookSpecificOutput('UserPromptSubmit', {
      additionalContext: 'PROCEED matched multiple pending spawns. Re-attempt the intended spawn to re-arm its confirmation, then type PROCEED again.'
    });
  } else if (!result.alias) {
    emit('INFO', 'proceed-no-gate', 'PROCEED typed but no pending spawn gate', {});
    writeHookSpecificOutput('UserPromptSubmit', {
      additionalContext: 'PROCEED acknowledged but no pending spawn. Continue normally.'
    });
  } else {
    emit('WARN', 'proceed-invalid-alias', `PROCEED ${result.alias} did not match any pending batch`, {
      alias: result.alias
    });
    writeHookSpecificOutput('UserPromptSubmit', {
      additionalContext: `PROCEED ${result.alias} did not match any pending batch. Check batch ID.`
    });
  }
}

function handleProceed(prompt: string, controls: HookStateControls): boolean {
  const result = parseProceedPrompt(prompt);
  if (result.kind === 'accepted') {
    handleAcceptedProceed(result, controls);
    return true;
  }
  if (result.kind !== 'near-miss' || !controls.getDefaultPendingIntentGate()) {
    return false;
  }
  emit('WARN', 'proceed-near-miss', 'Spawn confirmation token was not accepted', {
    token: result.token,
    expected: 'PROCEED'
  });
  writeHookSpecificOutput('UserPromptSubmit', {
    additionalContext: `"${result.token}" did not confirm the pending spawn. Type PROCEED, optionally followed by its B<n> alias.`
  });
  return true;
}

type CheckpointDecision = {
  action: 'approve' | 'review' | 'changes' | 'stop';
  message: string;
};

function checkpointDecision(prompt: string, phase: string): CheckpointDecision | null {
  if (/^(A|APPROVE|APPROVED?)[.!]?$/i.test(prompt)) {
    return { action: 'approve', message: `Checkpoint approved for "${phase}"; next phase may proceed.` };
  }
  if (/^(B|REVIEW)[.!]?$/i.test(prompt)) {
    return { action: 'review', message: `Checkpoint set to reviewing for "${phase}"; show deliverables to user.` };
  }
  if (/^(C|CHANGES?|REVISE|REVISION)[.!]?$/i.test(prompt)) {
    return { action: 'changes', message: `Checkpoint set to changes_requested for "${phase}"; respawn skill for revisions.` };
  }
  return /^(D|STOP)[.!]?$/i.test(prompt)
    ? { action: 'stop', message: `Checkpoint stopped for "${phase}"; workflow paused.` }
    : null;
}

function handleCheckpoint(prompt: string, controls: HookStateControls): boolean {
  const gate = controls.getCheckpointGate();
  const actionable = gate && ['awaiting_user', 'reviewing', 'changes_requested'].includes(gate.status);
  if (!actionable) {
    return false;
  }
  const decision = checkpointDecision(prompt, gate.phase);
  if (!decision) {
    return false;
  }
  const resolution = controls.resolveCheckpointGate({ action: decision.action });
  if (resolution.status !== 'resolved') {
    const failureMessage = resolution.status === 'invalid-selection'
      ? formatInvalidSelection(resolution)
      : resolution.status === 'invalid-gate'
        ? resolution.message
        : `Checkpoint could not be resolved: ${resolution.reason}`;
    emit('BLOCK', 'checkpoint-resolution-blocked', failureMessage, {
      phase: gate.phase,
      skill: gate.skill,
      action: decision.action
    });
    writeHookSpecificOutput('UserPromptSubmit', { additionalContext: failureMessage });
    return true;
  }
  emit('INFO', 'checkpoint-resolved', `User responded with ${decision.action.toUpperCase()} for checkpoint`, {
    phase: gate.phase,
    skill: gate.skill,
    action: decision.action
  });
  writeHookSpecificOutput('UserPromptSubmit', { additionalContext: decision.message });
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
  if (gate && gate.status !== 'approved') {
    controls.setCheckpointOverride('skip');
    emit('INFO', 'checkpoint-override', 'User explicitly skipped checkpoint', {
      phase: gate.phase,
      skill: gate.skill
    });
    writeHookSpecificOutput('UserPromptSubmit', {
      additionalContext: `Checkpoint override accepted for "${gate.phase}". Next phase may proceed.`
    });
  }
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

// Mirrors LOG_PATH_PATTERNS in posttool/posttool-agent.ts; copied because
// importing that module would run its top-level main().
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

function handleTaskNotification(prompt: string): boolean {
  const line = batchCompletionLine(prompt);
  if (!line) {
    return false;
  }
  emit('INFO', 'batch-complete', line);
  writeHookSpecificOutput('UserPromptSubmit', { additionalContext: line });
  return true;
}

function dispatchPrompt(prompt: string, sessionId: string | null, controls: HookStateControls): void {
  if (handleTaskNotification(prompt)) exitAllow();
  if (handleCompactBoundary(prompt)) exitAllow();
  if (handleSpawnGrant(prompt, sessionId, controls)) exitAllow();
  if (handleSpawnOverride(prompt, controls)) exitAllow();
  if (handleProceed(prompt, controls)) exitAllow();
  if (handleCheckpoint(prompt, controls)) exitAllow();
  if (handleResume(prompt, controls)) exitAllow();
  if (handleCheckpointOverride(prompt, controls)) exitAllow();
  if (handleParallelOverride(prompt, controls)) exitAllow();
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
    dispatchPrompt(prompt, result.data.sessionId, controls);
  } catch (error) {
    reportHookError(error);
  }
}

if (require.main === module) {
  main();
}
