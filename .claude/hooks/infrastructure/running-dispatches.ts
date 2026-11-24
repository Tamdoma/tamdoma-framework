/**
 * RUNNING SKILL DISPATCHES (shared)
 *
 * The live dispatch lookup pretool-agent.ts and pretool-read.ts share: a
 * caller agent id bound to a dispatch uses that dispatch; an unbound caller
 * id uses the session's open fork dispatches with no agent id yet. None is a
 * non-skill subagent; several are the caller's problem to resolve.
 */

import type { HookStateData, SkillDispatch } from './hook-state-core';

export async function runningDispatches(sessionId: string, agentId: string): Promise<SkillDispatch[]> {
  const { readHookState } = await import('./hook-state-core');
  const { resolveDispatchByAgent } = await import('./hook-state-tracking');
  const { isInlineSkill } = await import('./skill-registry');
  const state: HookStateData = readHookState(true);
  const bound: SkillDispatch | null = resolveDispatchByAgent(sessionId, agentId, state);
  if (bound !== null) return [bound];
  return Object.values(state.skill_dispatches ?? {}).filter((dispatch: SkillDispatch) =>
    dispatch.session_id === sessionId
    && dispatch.completed_at === undefined
    && dispatch.agent_id === undefined
    && !isInlineSkill(dispatch.skill));
}
