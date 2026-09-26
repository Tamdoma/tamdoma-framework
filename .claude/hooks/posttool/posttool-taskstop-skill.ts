#!/usr/bin/env bun
/**
 * POSTTOOL TASKSTOP SKILL HOOK (PostToolUse, matcher TaskStop)
 *
 * Observational infrastructure only. Completes the Skill dispatch whose worker
 * was stopped via TaskStop through the shared completeDispatch path. TaskStop
 * fires no SubagentStop in 2.1.276, so without this hook the stopped dispatch
 * leaks to TTL. Non-Skill tasks (Bash/Task background jobs) never match a
 * dispatch and exit silently.
 *
 * Always exits 0: a stop hook never blocks the pipeline.
 */

import * as path from 'path';
import { exitAllow, readHookStdinJson } from '../infrastructure/hook-logger';
import { captureHookStdin } from './dispatch-costs';
import { parseHandoffFile } from '../infrastructure/handoff';
import { resolveDispatchByAgent, resolveDispatchByTaskId } from '../infrastructure/hook-state';
import { completeDispatch } from './skill-completion';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';

function firstNonEmptyString(values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value !== '') {
      return value;
    }
  }
  return null;
}

function extractIdsFromText(text: string): string[] {
  const ids: string[] = [];
  const patterns: RegExp[] = [
    /task:\s*([A-Za-z0-9._-]+)/g,
    /task[_-]?id["'\s:=]+([A-Za-z0-9._-]+)/gi,
    /agent[_-]?id["'\s:=]+([A-Za-z0-9._-]+)/gi
  ];
  for (const pattern of patterns) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      const id: string = match[1];
      if (id && !ids.includes(id)) {
        ids.push(id);
      }
    }
  }
  return ids;
}

function directIdFields(record: Record<string, unknown>): string[] {
  const ids: string[] = [];
  const keys: string[] = ['agent_id', 'agentId', 'task_id', 'taskId', 'task'];
  for (const key of keys) {
    const value: unknown = record[key];
    if (typeof value === 'string' && value !== '' && !ids.includes(value)) {
      ids.push(value);
    }
  }
  return ids;
}

function collectResponseTexts(value: unknown): string[] {
  const texts: string[] = [];
  if (typeof value === 'string') {
    if (value !== '') {
      texts.push(value);
    }
    return texts;
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return texts;
  }
  const record = value as Record<string, unknown>;
  for (const nested of Object.values(record)) {
    if (typeof nested === 'string' && nested !== '') {
      texts.push(nested);
    } else if (typeof nested === 'object' && nested !== null && !Array.isArray(nested)) {
      for (const leaf of Object.values(nested as Record<string, unknown>)) {
        if (typeof leaf === 'string' && leaf !== '') {
          texts.push(leaf);
        }
      }
    }
  }
  return texts;
}

function isBareId(text: string): boolean {
  const trimmed: string = text.trim();
  return trimmed !== '' && /^[A-Za-z0-9._-]{8,}$/.test(trimmed) && !/\s/.test(trimmed);
}

function effortLevelOf(raw: Record<string, unknown>): string | null {
  const effort = raw.effort;
  if (typeof effort !== 'object' || effort === null || Array.isArray(effort)) {
    return null;
  }
  const level = (effort as Record<string, unknown>).level;
  return typeof level === 'string' && level !== '' ? level : null;
}

// The worker transcript lives under the main transcript's directory:
// <dirname(transcript_path)>/<session_id>/subagents/agent-<agent_id>.jsonl
function deriveAgentTranscriptPath(transcriptPath: string | null, sessionId: string, agentId: string): string | null {
  if (transcriptPath === null) return null;
  return path.join(path.dirname(transcriptPath), sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  const raw: Record<string, unknown> = hookData.raw;
  captureHookStdin('taskstop', raw);
  const sessionId: string | null = firstNonEmptyString([raw.session_id, raw.sessionId]);
  if (sessionId !== null) {
    try { refreshLease(sessionId, leaseNow()); } catch {}
  }
  const transcriptPath: string | null = firstNonEmptyString([raw.transcript_path, raw.transcriptPath]);
  const effortLevel: string | null = effortLevelOf(raw);
  const candidates: string[] = [];
  const pushCandidate = (id: string | null | undefined): void => {
    if (id && !candidates.includes(id)) {
      candidates.push(id);
    }
  };

  const response: unknown = raw.tool_response;
  if (typeof response === 'string') {
    for (const id of extractIdsFromText(response)) {
      pushCandidate(id);
    }
    if (isBareId(response)) {
      pushCandidate(response.trim());
    }
  } else if (typeof response === 'object' && response !== null && !Array.isArray(response)) {
    const record = response as Record<string, unknown>;
    for (const id of directIdFields(record)) {
      pushCandidate(id);
    }
    for (const text of collectResponseTexts(record)) {
      for (const id of extractIdsFromText(text)) {
        pushCandidate(id);
      }
    }
  }
  const extraKeys: string[] = ['tool_output', 'toolOutput', 'result', 'output', 'message'];
  for (const key of extraKeys) {
    const value: unknown = raw[key];
    if (typeof value === 'string' && value !== '') {
      for (const id of extractIdsFromText(value)) {
        pushCandidate(id);
      }
    }
  }

  const input: Record<string, unknown> = hookData.toolInput ?? {};
  for (const id of directIdFields(input)) {
    pushCandidate(id);
  }

  for (const candidate of candidates) {
    const dispatch = (sessionId ? resolveDispatchByAgent(sessionId, candidate) : null)
      ?? resolveDispatchByTaskId(candidate, sessionId);
    if (!dispatch) {
      continue;
    }
    const parsed = dispatch.handoff_path ? parseHandoffFile(dispatch.handoff_path) : null;
    const agentId = dispatch.agent_id ?? candidate;
    const dispatchSession = dispatch.session_id !== '' ? dispatch.session_id : sessionId;
    try {
      completeDispatch(dispatch, {
        skillName: dispatch.skill,
        argsPath: dispatch.handoff_path,
        handoff: parsed ? parsed.handoff : null,
        terminalEvidence: 'stopped by TaskStop',
        effortEvidence: {
          kind: 'fork',
          transcriptPath: dispatchSession !== null
            ? deriveAgentTranscriptPath(transcriptPath, dispatchSession, agentId)
            : null,
          agentId,
          sessionId: dispatchSession ?? '',
          hookEffortLevel: effortLevel
        },
        evidenceSource: 'taskstop'
      });
    } catch (error) {
      console.log(`[posttool-taskstop-skill] Completion warning: ${(error as Error).message}`);
    }
    exitAllow();
  }
  exitAllow();
}

main();
