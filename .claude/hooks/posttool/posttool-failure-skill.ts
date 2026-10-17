#!/usr/bin/env bun
/**
 * POSTTOOL FAILURE SKILL HOOK (PostToolUseFailure, matcher Skill)
 *
 * Observational infrastructure only. Completes the Skill dispatch whose agent
 * never launched through the shared completeDispatch path, with the failure
 * text as terminal evidence. A failure for a dispatch that already has a
 * bound agent records the evidence and defers to the worker's SubagentStop,
 * which still owns completion.
 *
 * Always exits 0: a failure hook never blocks the pipeline.
 */

import { exitAllow, readHookStdinJson, writeHookSpecificOutput } from '../infrastructure/hook-logger';
import { captureHookStdin } from './dispatch-costs';
import { parseHandoffFile } from '../infrastructure/handoff';
import { normalizeRepoRelative } from '../infrastructure/paths';
import { recordDispatchFailure, resolveDispatchByToolUse, resolveDispatchByWindowKey, takeCompletionNotices } from '../infrastructure/hook-state';
import { completeDispatch } from './skill-completion';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';

function extractFailureText(raw: Record<string, unknown>): string {
  const response = raw.tool_response;
  if (typeof response === 'string' && response !== '') {
    return response;
  }
  if (typeof response === 'object' && response !== null && !Array.isArray(response)) {
    const nested = (response as Record<string, unknown>).error;
    if (typeof nested === 'string' && nested !== '') {
      return nested;
    }
  }
  for (const candidate of [raw.tool_output, raw.error, raw.message]) {
    if (typeof candidate === 'string' && candidate !== '') {
      return candidate;
    }
  }
  return 'status: failed (unparsed PostToolUseFailure payload)';
}

// Keeps the host's actual error text; appends the diagnosed cause only when
// the text itself shows it: a page-line permission refusal names the
// Bash(bun:*) allow rule, an untrusted-workspace refusal names workspace
// trust. Plain errors (spawn ENOENT) pass through unchanged.
export function classifySkillFailureText(text: string): string {
  let evidence = text;
  if (/permission check failed|requires approval/.test(text)) {
    evidence += ' (permissions.allow needs Bash(bun:*) for page lines)';
  }
  if (/has not been trusted|untrusted workspace/.test(text)) {
    evidence += ' (workspace trust required for settings allow rules)';
  }
  return evidence;
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  const raw = hookData.raw;
  captureHookStdin('posttool-failure', raw);

  if (hookData.sessionId !== null) {
    try { refreshLease(hookData.sessionId, leaseNow()); } catch {}
  }
  const toolUseId = typeof raw.tool_use_id === 'string' && raw.tool_use_id !== ''
    ? raw.tool_use_id
    : (typeof raw.toolUseId === 'string' && raw.toolUseId !== '' ? raw.toolUseId : null);
  const args = typeof hookData.toolInput?.args === 'string' && hookData.toolInput.args !== ''
    ? hookData.toolInput.args
    : null;

  const dispatch = (toolUseId ? resolveDispatchByToolUse(toolUseId, hookData.sessionId) : null)
    ?? (args ? resolveDispatchByWindowKey(normalizeRepoRelative(args)) : null);
  if (!dispatch) exitAllow();

  const evidence = classifySkillFailureText(extractFailureText(raw));
  if (dispatch.agent_id) {
    try {
      recordDispatchFailure(dispatch.window_key, evidence);
    } catch (error) {
      console.error(`[posttool-failure-skill] Evidence warning: ${(error as Error).message}`);
    }
    exitAllow();
  }

  const argsPath = dispatch.handoff_path !== '' ? dispatch.handoff_path : (args ?? '');
  const parsed = argsPath ? parseHandoffFile(argsPath) : null;
  const inputSkill = hookData.toolInput?.skill;
  try {
    completeDispatch(dispatch, {
      skillName: dispatch.skill !== '' ? dispatch.skill : (typeof inputSkill === 'string' ? inputSkill : ''),
      argsPath,
      handoff: parsed ? parsed.handoff : null,
      terminalEvidence: evidence,
      skillFailure: evidence
    });
    const lines = takeCompletionNotices(hookData.sessionId ?? dispatch.session_id);
    if (lines.length > 0) {
      writeHookSpecificOutput('PostToolUseFailure', { additionalContext: lines.join('\n') });
    }
  } catch (error) {
    console.error(`[posttool-failure-skill] Completion warning: ${(error as Error).message}`);
  }
  exitAllow();
}

main();
