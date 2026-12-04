#!/usr/bin/env bun
/**
 * HANDBACK DENY HOOK (PreToolUse SubagentHandback)
 *
 * Denies a worker's SubagentHandback call while the exit obligations of the
 * dispatch it is bound to are unmet: the declared log absent or stale by
 * completion's own resolution, or one of its own background shells still
 * open. The denial names each unmet obligation and the shared two-refusal
 * counter on the dispatch caps it across both exits: a dispatch at the cap
 * passes silently. No binding or nothing unmet passes silently too; every
 * internal failure is a silent pass, so the only stdout this hook ever
 * writes is the one denial line.
 */

import { exitAllow, readHookStdinJson } from '../infrastructure/hook-logger';
import { readHookState } from '../infrastructure/hook-state-core';
import { deriveAgentTranscriptPath, tryIncrementExitRefusal } from '../infrastructure/hook-state';
import { checkExitObligations, refusalReason, resolveExitBinding } from '../infrastructure/exit-refusal';

function firstNonEmptyString(values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value !== '') {
      return value;
    }
  }
  return null;
}

export function handleHandbackPretool(raw: Record<string, unknown>): 'denied' | 'allowed' {
  const sessionId = firstNonEmptyString([raw.session_id, raw.sessionId]);
  const agentId = firstNonEmptyString([raw.agent_id, raw.agentId]);
  if (sessionId === null || agentId === null) return 'allowed';

  const baseTranscript = firstNonEmptyString([raw.transcript_path, raw.transcriptPath]);
  const derivedPath = deriveAgentTranscriptPath(baseTranscript, sessionId, agentId);

  const state = readHookState(true);
  const dispatch = resolveExitBinding(sessionId, agentId, derivedPath, state);
  if (dispatch === null) return 'allowed';

  const toolInput = raw.tool_input;
  const replyText = toolInput !== null && typeof toolInput === 'object' && !Array.isArray(toolInput)
    ? firstNonEmptyString([(toolInput as Record<string, unknown>).message])
    : null;
  const obligations = checkExitObligations(dispatch, {
    transcriptPath: derivedPath,
    replyText,
    includeShells: true
  });
  if (obligations.unmetLogPath === null && obligations.openShellIds.length === 0) return 'allowed';

  if (!tryIncrementExitRefusal(dispatch.window_key)) return 'allowed';

  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: refusalReason(obligations)
    }
  }) + '\n');
  return 'denied';
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  handleHandbackPretool(hookData.raw);
  exitAllow();
}

if (import.meta.main) {
  main();
}
