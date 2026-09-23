#!/usr/bin/env bun
/**
 * EFFORT EVIDENCE RECONCILE - upgrade unverified records from persisted sources
 *
 * Usage: bun .claude/hooks/scripts/effort-evidence-reconcile.ts
 *
 * Reads specPath('orchestrator','effort-evidence.jsonl'), finds each
 * dispatch_id whose latest record is unverified, re-reads the persisted
 * transcript_path or inline interval, and appends a superseding record with
 * source 'cli-reconcile'. On verified it clears only that dispatch_id's
 * effort_failures entry and applies its deferred progression or pending
 * inline completion exactly once. Pending inline completions whose interval
 * never closed are recorded unverified with interval.end null and left
 * pending; no completion effects apply.
 */

import * as fs from 'fs';
import { specPath, normalizeRepoRelative } from '../infrastructure/paths';
import { parseHandoffFile } from '../infrastructure/handoff';
import {
  appendEvidence,
  buildForkEvidence,
  buildInlineEvidence
} from '../infrastructure/effort-evidence';
import type {
  EffortEvidenceRecord,
  EffortObservationInput,
  EvidenceMeta
} from '../infrastructure/effort-evidence';
import {
  clearEffortFailure,
  isSlotSkillName,
  readHookState,
  resolveDispatchByWindowKey,
  resolveDispatchIdentity,
  setEffortFailure,
  takeDeferredProgression,
  takePendingInlineCompletion
} from '../infrastructure/hook-state';
import type { PendingInlineCompletion } from '../infrastructure/hook-state';
import { completeDispatch } from '../posttool/skill-completion';
import type { ParsedHandoff } from '../types';

function readEvidenceRecords(filePath: string): EffortEvidenceRecord[] {
  let content: string;
  try {
    content = fs.readFileSync(filePath, 'utf8');
  } catch {
    return [];
  }
  const records: EffortEvidenceRecord[] = [];
  for (const line of content.split('\n')) {
    if (line.trim() === '') continue;
    try {
      records.push(JSON.parse(line) as EffortEvidenceRecord);
    } catch {
      continue;
    }
  }
  return records;
}

function parseHandoff(handoffPath: string | null): ParsedHandoff | null {
  if (!handoffPath) return null;
  return parseHandoffFile(handoffPath)?.handoff ?? null;
}

function phaseOf(handoffPath: string | null): string {
  const handoff = parseHandoff(handoffPath);
  return typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode';
}

function metaFromRecord(record: EffortEvidenceRecord): EvidenceMeta {
  return {
    session_id: record.session_id,
    skill: record.skill,
    worker: record.worker,
    handoff_path: record.handoff_path,
    tool_use_id: record.tool_use_id,
    agent_id: record.agent_id,
    source: 'cli-reconcile',
    supersedes: record.record_id
  };
}

function metaFromPending(entry: PendingInlineCompletion, supersedes: string | null): EvidenceMeta {
  return {
    session_id: entry.session_id,
    skill: entry.skill,
    worker: isSlotSkillName(entry.skill) ? resolveDispatchIdentity(entry.session_id, entry.skill) : null,
    handoff_path: entry.ctx.argsPath !== '' ? entry.ctx.argsPath : null,
    tool_use_id: entry.start_tool_use_id,
    agent_id: null,
    source: 'cli-reconcile',
    supersedes
  };
}

function rebuildInput(record: EffortEvidenceRecord): EffortObservationInput | null {
  if (record.interval !== null) {
    const end = record.interval.end;
    return {
      kind: 'inline',
      transcriptPath: record.transcript_path ?? '',
      startToolUseId: record.interval.start_tool_use_id,
      endToolUseId: end !== null && end.kind === 'skill_tool_use' ? end.tool_use_id : null,
      operatorPromptUuid: end !== null && end.kind === 'operator_prompt' ? end.uuid : null
    };
  }
  if (record.dispatch_kind === 'fork') {
    return {
      kind: 'fork',
      transcriptPath: record.transcript_path,
      agentId: record.agent_id,
      sessionId: record.session_id,
      hookEffortLevel: record.observed.hook_effort_level
    };
  }
  return null;
}

function rebuildRecord(record: EffortEvidenceRecord): EffortEvidenceRecord | null {
  const input = rebuildInput(record);
  if (input === null) return null;
  const meta = metaFromRecord(record);
  const next = input.kind === 'fork'
    ? buildForkEvidence(record.expected, input, meta)
    : buildInlineEvidence(record.expected, input, meta);
  next.dispatch_id = record.dispatch_id;
  return next;
}

function writeFailure(dispatchId: string, skill: string, handoffPath: string | null, record: EffortEvidenceRecord): void {
  if (record.status !== 'mismatch' && record.status !== 'unverified') return;
  setEffortFailure(dispatchId, {
    skill,
    phase: phaseOf(handoffPath),
    handoff_path: handoffPath,
    status: record.status,
    record_id: record.record_id
  });
}

function applyDeferredProgression(dispatchId: string): void {
  const deferred = takeDeferredProgression(dispatchId);
  if (deferred === null) return;
  const handoff = parseHandoff(deferred.handoff_path);
  completeDispatch(null, {
    skillName: deferred.skillName,
    argsPath: deferred.handoff_path ?? '',
    handoff,
    toolOutput: 'Log: ' + deferred.logPath
  });
}

function reconcilePendingEntry(dispatchId: string, entry: PendingInlineCompletion, supersedes: string | null): string {
  const input: EffortObservationInput = {
    kind: 'inline',
    transcriptPath: entry.transcript_path,
    startToolUseId: entry.start_tool_use_id,
    endToolUseId: null,
    operatorPromptUuid: null
  };
  const probe = buildInlineEvidence(entry.expected, input, metaFromPending(entry, supersedes));
  probe.dispatch_id = dispatchId;

  if (probe.status === 'unverified') {
    // Never-closed interval: record it, flag the failure, leave the entry pending.
    appendEvidence(probe);
    writeFailure(dispatchId, entry.skill, probe.handoff_path, probe);
    return 'still-unverified';
  }

  const taken = takePendingInlineCompletion(dispatchId);
  if (taken === null) return 'already-taken';

  const dispatch = resolveDispatchByWindowKey(normalizeRepoRelative(taken.ctx.argsPath));
  if (dispatch === null) {
    // Dispatch record pruned: persist the evidence directly and apply the
    // completion effects only when the evidence clears.
    appendEvidence(probe);
    if (probe.status === 'verified' || probe.status === 'no-model-request') {
      clearEffortFailure(dispatchId);
      completeDispatch(null, { ...taken.ctx, handoff: parseHandoff(taken.ctx.argsPath) });
    } else {
      writeFailure(dispatchId, entry.skill, probe.handoff_path, probe);
    }
    return probe.status;
  }

  clearEffortFailure(dispatchId);
  completeDispatch(dispatch, {
    ...taken.ctx,
    handoff: parseHandoff(taken.ctx.argsPath),
    effortEvidence: input,
    evidenceSource: 'cli-reconcile'
  });
  return probe.status;
}

function main(): void {
  const evidencePath = specPath('orchestrator', 'effort-evidence.jsonl');
  const records = readEvidenceRecords(evidencePath);
  const latestById = new Map<string, EffortEvidenceRecord>();
  for (const record of records) {
    latestById.set(record.dispatch_id, record);
  }

  const pending = readHookState(true).pending_inline_completions ?? {};
  const targets = new Set<string>(Object.keys(pending));
  for (const [dispatchId, record] of latestById) {
    if (record.status === 'unverified') targets.add(dispatchId);
  }

  const summary: Record<string, string> = {};
  for (const dispatchId of targets) {
    const pendingEntry = pending[dispatchId];
    const latest = latestById.get(dispatchId);
    try {
      if (pendingEntry !== undefined) {
        summary[dispatchId] = reconcilePendingEntry(dispatchId, pendingEntry, latest?.record_id ?? null);
        continue;
      }
      if (latest === undefined) continue;
      if (latest.expected.model === '' || latest.expected.effort === '') {
        summary[dispatchId] = 'skipped-unclassifiable';
        continue;
      }
      const next = rebuildRecord(latest);
      if (next === null) {
        summary[dispatchId] = 'skipped-unrebuildable';
        continue;
      }
      appendEvidence(next);
      if (next.status === 'verified' || next.status === 'no-model-request') {
        clearEffortFailure(dispatchId);
        applyDeferredProgression(dispatchId);
        const pendingInline = takePendingInlineCompletion(dispatchId);
        if (pendingInline !== null) {
          const dispatch = resolveDispatchByWindowKey(normalizeRepoRelative(pendingInline.ctx.argsPath));
          completeDispatch(dispatch, { ...pendingInline.ctx, handoff: parseHandoff(pendingInline.ctx.argsPath) });
        }
      } else {
        writeFailure(dispatchId, latest.skill, latest.handoff_path, next);
      }
      summary[dispatchId] = next.status;
    } catch (error) {
      summary[dispatchId] = 'error: ' + (error as Error).message;
    }
  }

  console.log(JSON.stringify({ reconciled: Object.keys(summary).length, results: summary }, null, 2));
}

main();
process.exit(0);
