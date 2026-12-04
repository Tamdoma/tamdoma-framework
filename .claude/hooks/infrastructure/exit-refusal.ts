// EXIT REFUSAL - the one obligation rule both worker exits share
//
// Binding: the dispatch the stopping or handing-back worker is bound to,
// by agent id or by the single log_path its first prompt's ## Handoff
// sections declare. Obligations: the declared log written fresh (resolved
// exactly as completion resolves it, dropped when context delivery failed)
// and, at the handback gate only, every own background shell still open.
// The refusal text names each unmet obligation; the cap lives on the
// dispatch record (tryIncrementExitRefusal), incremented by the hooks.

import * as fs from 'fs';
import type { HookStateData, SkillDispatch } from './hook-state-core';
import { resolveDispatchByAgent } from './hook-state-tracking';
import { checkContextDelivery, firstWorkerPromptText } from './context-delivery';
import { scanWorkerShells } from './effort-evidence';
import { isStaleLog, resolveExistingSkillLogPath, resolveSkillLogPath } from './skill-log-resolution';
import { parseHandoffFile } from './handoff';
import { normalizeRepoRelative } from './paths';
import { isInlineSkill } from './skill-registry';

const EXIT_REFUSAL_CLOSE_STATUSES = new Set(['completed', 'failed', 'killed', 'stopped']);

// The distinct `"log_path": "..."` values across every ## Handoff section of
// the prompt, in first-appearance order. A section spans from a line
// matching /^## Handoff/ to the next line matching /^## (?!Handoff)/ or the
// end of the prompt; a first empty ## Handoff block followed by a real one
// contributes nothing, so the real one's value stands alone.
export function extractHandoffLogPaths(prompt: string): string[] {
  const sections: string[] = [];
  let current: string[] | null = null;
  for (const line of prompt.split('\n')) {
    if (/^## Handoff/.test(line)) {
      if (current !== null) sections.push(current.join('\n'));
      current = [line];
    } else if (/^## /.test(line)) {
      if (current !== null) sections.push(current.join('\n'));
      current = null;
    } else if (current !== null) {
      current.push(line);
    }
  }
  if (current !== null) sections.push(current.join('\n'));

  const values: string[] = [];
  for (const section of sections) {
    for (const match of section.matchAll(/"log_path"\s*:\s*"([^"]+)"/g)) {
      if (!values.includes(match[1])) values.push(match[1]);
    }
  }
  return values;
}

// The dispatch a stopping or handing-back worker is bound to: the record
// carrying its agent id wins whatever its state (the obligation and cap
// logic judges claimed and completed records). Otherwise the worker's first
// prompt must carry the skill-fork header and exactly one log_path across
// its ## Handoff sections, matching exactly one open, unbound, non-inline
// fork dispatch of the session. Never mutates state: a prompt-bound match
// returns a copy carrying the worker's agent id so the obligation check
// reads the worker's own transcript entries.
export function resolveExitBinding(
  sessionId: string,
  agentId: string,
  transcriptPath: string | null,
  state: HookStateData,
): SkillDispatch | null {
  const bound = resolveDispatchByAgent(sessionId, agentId, state);
  if (bound !== null) return bound;
  if (transcriptPath === null || !fs.existsSync(transcriptPath)) return null;
  let content: string;
  try {
    content = fs.readFileSync(transcriptPath, 'utf8');
  } catch {
    return null;
  }
  const first = firstWorkerPromptText(content, agentId);
  if ('verdict' in first) return null;
  if (!first.prompt.startsWith('Base directory for this skill')) return null;
  const values = extractHandoffLogPaths(first.prompt);
  if (values.length !== 1) return null;
  const wanted = normalizeRepoRelative(values[0]);

  const candidates = Object.values(state.skill_dispatches ?? {}).filter((dispatch) =>
    dispatch.session_id === sessionId
    && dispatch.completed_at === undefined
    && dispatch.agent_id === undefined
    && !isInlineSkill(dispatch.skill));
  const matches = candidates.filter((dispatch) => {
    const declared = parseHandoffFile(dispatch.handoff_path)?.handoff.outputs?.log_path;
    return normalizeRepoRelative(dispatch.log_path) === wanted
      || (typeof declared === 'string' && normalizeRepoRelative(declared) === wanted);
  });
  if (matches.length !== 1) return null;
  return { ...matches[0], agent_id: agentId };
}

export interface ExitObligations { unmetLogPath: string | null; openShellIds: string[] }

// The obligations a bound worker owes before its exit: the log its dispatch
// declares, written fresh by this run; and, only when includeShells (the
// handback gate), every background shell it launched still open. The log
// obligation drops entirely when context delivery failed or its check
// throws — never the shell one. The shell scan skips when the transcript
// path or the dispatch's agent id is missing, and an unreadable transcript
// scans empty rather than throwing.
export function checkExitObligations(dispatch: SkillDispatch, input: {
  transcriptPath: string | null; replyText: string | null; includeShells: boolean;
}): ExitObligations {
  let unmetLogPath: string | null = null;
  const handoff = parseHandoffFile(dispatch.handoff_path)?.handoff ?? null;
  const declared = typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null;
  if (declared !== null) {
    let deliveryPassed = false;
    try {
      deliveryPassed = checkContextDelivery({ transcriptPath: input.transcriptPath, agentId: dispatch.agent_id ?? null }).status === 'ok';
    } catch {
      deliveryPassed = false;
    }
    if (deliveryPassed) {
      const resolved = resolveSkillLogPath(handoff, input.replyText ?? undefined);
      const existing = resolveExistingSkillLogPath(resolved, handoff);
      if (existing !== null && isStaleLog(existing, dispatch.opened_at)) {
        unmetLogPath = normalizeRepoRelative(existing);
      } else if (existing === null) {
        unmetLogPath = normalizeRepoRelative(declared);
      }
    }
  }

  const openShellIds: string[] = [];
  if (input.includeShells && input.transcriptPath !== null && dispatch.agent_id !== undefined) {
    const scan = scanWorkerShells(input.transcriptPath, dispatch.agent_id, dispatch.session_id);
    for (const launch of scan.launches) {
      const noticed = scan.notices.some((notice) =>
        notice.index > launch.index
        && launch.toolUseId !== null
        && notice.toolUseId === launch.toolUseId
        && notice.status !== null
        && EXIT_REFUSAL_CLOSE_STATUSES.has(notice.status)
        && (launch.taskId === null || notice.taskId === launch.taskId));
      const stopped = launch.taskId !== null
        && scan.taskStops.some((stop) => stop.index > launch.index && stop.taskId === launch.taskId);
      if (noticed || stopped) continue;
      const id = launch.taskId ?? launch.toolUseId;
      if (id !== null && !openShellIds.includes(id)) openShellIds.push(id);
    }
  }

  return { unmetLogPath, openShellIds };
}

// One plain sentence per unmet obligation, joined: the log first, then each
// open shell naming its TaskStop instruction.
export function refusalReason(obligations: ExitObligations): string {
  const parts: string[] = [];
  if (obligations.unmetLogPath !== null) {
    parts.push(`Write your log to ${obligations.unmetLogPath} before ending your run.`);
  }
  for (const id of obligations.openShellIds) {
    parts.push(`background shell ${id} is still open; stop it with TaskStop ${id}`);
  }
  return parts.join(' ');
}
