#!/usr/bin/env bun
/**
 * PRETOOL AGENT LAUNCH HOOK
 *
 * PreToolUse hook for the Agent tool. Refuses a launch made inside a running
 * fork skill whose SKILL.md declared tools do not list Agent.
 *
 * Running skill: no caller agent_id is the main thread (allowed). A caller id
 * bound to a dispatch uses that dispatch. An unbound caller id uses the
 * session's open fork dispatches with no agent id yet: a foreground fork binds
 * only at completion, and under `claude -p` a background fork does too. None
 * is a non-skill subagent (allowed); several are refused naming each.
 */

import { readRequiredHookStdinJson, exitAllow, exitBlock } from '../infrastructure/hook-logger';
import type { HookStateData, SkillDispatch } from '../infrastructure/hook-state-core';

function refuse(code: string, message: string, skill: string | null, session: string | null): never {
  exitBlock({ rule: 'agent-launch', code, skill, session, attempt: null, file: null, diagnostic: message }, message);
}

// The lookup modules load here, inside main, so a load failure (for example a
// missing dependency) reaches the refusal in main's catch.
async function runningDispatches(sessionId: string, agentId: string): Promise<SkillDispatch[]> {
  const { readHookState } = await import('../infrastructure/hook-state-core');
  const { resolveDispatchByAgent } = await import('../infrastructure/hook-state-tracking');
  const { isInlineSkill } = await import('../infrastructure/skill-registry');
  const state: HookStateData = readHookState(true);
  const bound: SkillDispatch | null = resolveDispatchByAgent(sessionId, agentId, state);
  if (bound !== null) return [bound];
  return Object.values(state.skill_dispatches ?? {}).filter((dispatch: SkillDispatch) =>
    dispatch.session_id === sessionId
    && dispatch.completed_at === undefined
    && dispatch.agent_id === undefined
    && !isInlineSkill(dispatch.skill));
}

async function main(): Promise<void> {
  const res = await readRequiredHookStdinJson();
  if (!res.ok) {
    refuse('agent-lookup-failed', `[tamdoma][BLOCK][agent-lookup-failed] Agent launch refused: invalid hook payload: ${res.error.message}`, null, null);
  }
  const data = res.data;
  if (data.agentId === null) exitAllow();
  if (data.sessionId === null) {
    refuse('agent-lookup-failed', `[tamdoma][BLOCK][agent-lookup-failed] Agent launch refused: caller ${data.agentId} has no session_id, so the running skill cannot be found.`, null, null);
  }

  const running: SkillDispatch[] = await runningDispatches(data.sessionId, data.agentId);
  if (running.length === 0) exitAllow();
  if (running.length > 1) {
    const names: string = running.map((dispatch: SkillDispatch) => dispatch.skill).join(', ');
    refuse('ambiguous-running-skill', `[tamdoma][BLOCK][ambiguous-running-skill] Agent launch refused: several fork skills are running in this session (${names}), so the caller's skill is unknown.`, null, data.sessionId);
  }

  const skill: string = running[0].skill;
  const { getSkillDeclaredTools } = await import('../infrastructure/skill-registry');
  const tools: string[] | null = getSkillDeclaredTools(skill);
  if (tools === null || !tools.includes(data.toolName)) {
    const declared: string = tools === null ? 'unreadable SKILL.md frontmatter' : tools.length === 0 ? 'none' : tools.join(', ');
    refuse('undeclared-agent', `[tamdoma][BLOCK][undeclared-agent] Agent launch refused: skill ${skill} does not declare ${data.toolName}; declared tools: ${declared}. Do the work with the declared tools.`, skill, data.sessionId);
  }
  exitAllow();
}

// Hosts below 2.1.295 ignore `onFailure: "block"` and treat exit 1 as allow,
// so a throwing lookup refuses here instead of crashing.
main().catch((error: Error) => {
  refuse('agent-lookup-failed', `[tamdoma][BLOCK][agent-lookup-failed] Agent launch refused: running-skill lookup failed: ${error.message}`, null, null);
});
