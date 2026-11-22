#!/usr/bin/env bun
/**
 * EFFORT EVIDENCE RECONCILE - upgrade unverified records from persisted sources
 *
 * Usage: bun .claude/hooks/scripts/effort-evidence-reconcile.ts
 *
 * Reads specPath('orchestrator','effort-evidence.jsonl'), targets each
 * dispatch_id with an open pending_inline_completions or
 * deferred_progressions entry, re-reads the persisted transcript_path or
 * inline interval, and appends a superseding record with source
 * 'cli-reconcile'. On verified it clears that dispatch_id's
 * effort_failures entry plus every stored failure matching the shared
 * rerun identity, and applies its deferred progression or pending
 * inline completion exactly once. A target whose evidence still rebuilds
 * unverified appends nothing, writes no failure and keeps its entry; a
 * cleared dispatch with a legacy unverified record is untouched.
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
  buildSignalOrigin,
  clearEffortFailure,
  clearMatchingEffortFailures,
  isSlotSkillName,
  openPendingInlineCompletion,
  putDeferredProgression,
  readHookState,
  resolveDispatchByWindowKey,
  resolveDispatchIdentity,
  setEffortFailure,
  signalOriginRetired,
  takeDeferredProgression,
  takePendingInlineCompletion
} from '../infrastructure/hook-state';
import type { HookStateData } from '../infrastructure/hook-state';
import { effortProblemId, phaseIsHistory, readResidueFreshness, residueDisposition } from '../infrastructure/residue-triage';
import type { GateAttempt, PendingInlineCompletion } from '../infrastructure/hook-state';
import { executeVerificationGates } from '../infrastructure/verification-gates';
import { completeDispatchResult } from '../posttool/skill-completion';
import type { ParsedHandoff } from '../types';

// Untyped require: active-set sits under skills/_shared/scripts, outside the
// hooks tsconfig's checked set.
const { readRetiredPathSet } = require('../../skills/_shared/scripts/active-set') as {
  readRetiredPathSet: (args?: { statePath?: string }) => Set<string>;
};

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
    worker: isSlotSkillName(entry.skill) ? resolveDispatchIdentity(entry.skill, entry.ctx.argsPath) : null,
    handoff_path: entry.ctx.argsPath !== '' ? entry.ctx.argsPath : null,
    tool_use_id: entry.start_tool_use_id,
    agent_id: null,
    source: 'cli-reconcile',
    supersedes
  };
}

function rebuildInput(record: EffortEvidenceRecord, lastAssistantMessage: string | null = null): EffortObservationInput | null {
  if (record.interval !== null) {
    const end = record.interval.end;
    return {
      kind: 'inline',
      transcriptPath: record.transcript_path ?? '',
      startToolUseId: record.interval.start_tool_use_id,
      startPosition: null,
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
      // The deferred entry carries the stop's last message so a plain-text
      // tail re-verifies without a rerun; pre-ledger records carry none and
      // verify only on the handback-result tail.
      lastAssistantMessage: lastAssistantMessage
    };
  }
  return null;
}

function rebuildRecord(record: EffortEvidenceRecord, lastAssistantMessage: string | null = null): EffortEvidenceRecord | null {
  const input = rebuildInput(record, lastAssistantMessage);
  if (input === null) return null;
  const meta = metaFromRecord(record);
  const next = input.kind === 'fork'
    ? buildForkEvidence(record.expected, input, meta)
    : buildInlineEvidence(record.expected, input, meta);
  next.dispatch_id = record.dispatch_id;
  return next;
}

export function writeFailure(dispatchId: string, skill: string, handoffPath: string | null, record: EffortEvidenceRecord): void {
  if (record.status !== 'mismatch') return;
  const origin = handoffPath !== null && handoffPath !== ''
    ? buildSignalOrigin(resolveDispatchByWindowKey(normalizeRepoRelative(handoffPath)), parseHandoff(handoffPath), handoffPath)
    : null;
  setEffortFailure(dispatchId, {
    skill,
    phase: phaseOf(handoffPath),
    handoff_path: handoffPath,
    status: record.status,
    record_id: record.record_id
  }, origin === null ? undefined : { origin, isRetired: () => signalOriginRetired(origin, readRetiredPathSet()) });
}

/**
 * The disposition verdict for one reconcile target: its effort problem (when
 * a failure stands) plus leftover problems recorded against its log must
 * all be accepted-current, else the progression waits for triage.
 */
export function reconcileBlocked(state: HookStateData, dispatchId: string, logPath: string | null, target: { skill: string; phase: string }): string | null {
  const fresh = readResidueFreshness();
  const failure = state.effort_failures?.[dispatchId];
  if (failure !== undefined && !phaseIsHistory(failure.phase, fresh)) {
    const disposition = residueDisposition(state, effortProblemId(dispatchId, failure), fresh);
    if (!(disposition.status === 'accepted' && disposition.current)) {
      return `effort ${dispatchId} blocked (disposition: ${disposition.status})`;
    }
  }
  for (const problem of Object.values(state.triage_problems ?? {})) {
    if (problem.kind !== 'checker' || problem.skill !== target.skill || problem.phase !== target.phase) continue;
    if (phaseIsHistory(problem.phase, fresh)) continue;
    const disposition = residueDisposition(state, problem.problem_id, fresh);
    if (!(disposition.status === 'accepted' && disposition.current)) {
      return `checker ${problem.location} blocked (disposition: ${disposition.status})`;
    }
  }
  if (logPath !== null) {
    const norm = normalizeRepoRelative(logPath);
    const problems = Object.values(state.triage_problems ?? {})
      .filter((problem) => normalizeRepoRelative(problem.location) === norm && !phaseIsHistory(problem.phase, fresh))
      .sort((a, b) => a.problem_id.localeCompare(b.problem_id));
    for (const problem of problems) {
      const disposition = residueDisposition(state, problem.problem_id, fresh);
      if (!(disposition.status === 'accepted' && disposition.current)) {
        return `log ${logPath} problem ${problem.problem_id} blocked (disposition: ${disposition.status})`;
      }
    }
  }
  return null;
}

function applyDeferredProgression(dispatchId: string, input: EffortObservationInput | null): void {
  const stored = readHookState(true).deferred_progressions?.[dispatchId];
  // The drain consumes runs bound to the completing dispatch's attempt;
  // entries predating opened_at carry no consumable identity and drain
  // without a gate pass.
  const attempt: GateAttempt | null = stored !== undefined && typeof stored.opened_at === 'number'
    ? {
        session: stored.session_id ?? dispatchId.split(':')[0],
        window_key: stored.handoff_path ?? '',
        opened_at: stored.opened_at
      }
    : null;
  if (attempt !== null && stored !== undefined) {
    const handoff = parseHandoff(stored.handoff_path);
    executeVerificationGates({
      skillName: stored.skillName,
      handoff,
      phase: typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode',
      attempt
    });
  }
  const deferred = takeDeferredProgression(dispatchId);
  if (deferred === null) return;
  const handoff = parseHandoff(deferred.handoff_path);
  // A live dispatch drains through the completer on its own record so the
  // deferred completion finalizes it (completion_outcome passed); a pruned
  // record takes the dispatch-less drain. Unlike a pending inline entry,
  // a deferred progression only exists because its completion blocked, so
  // a claimed record re-finalizes rather than skipping the drain.
  const liveDispatch = deferred.handoff_path !== null
    ? resolveDispatchByWindowKey(normalizeRepoRelative(deferred.handoff_path))
    : null;
  const result = liveDispatch !== null
    ? completeDispatchResult(liveDispatch, {
        skillName: deferred.skillName,
        argsPath: liveDispatch.window_key,
        handoff,
        toolOutput: 'Log: ' + deferred.logPath,
        opened_at: deferred.opened_at,
        // A blocked completion claimed the record before it deferred, so
        // the drain replays that claim (recheck) and the recorder stays
        // off — reconcile already appended the superseding record. An
        // unclaimed record claims itself through the plain path and
        // records the same rebuilt evidence instead.
        ...(liveDispatch.claimed_at !== undefined
          ? { recheck: true as const }
          : input !== null ? { effortEvidence: input } : {})
      })
    : completeDispatchResult(null, {
        skillName: deferred.skillName,
        argsPath: deferred.handoff_path ?? '',
        handoff,
        toolOutput: 'Log: ' + deferred.logPath,
        opened_at: deferred.opened_at,
        ...(attempt !== null ? { gateAttempt: attempt, gateRecovery: 'reconcile' as const } : {})
      });
  // Unrun gates keep the entry for the next sweep, which executes them
  // under this same retained identity before draining again.
  if (result !== null && result.outcome === 'blocked' && result.code === 'GATE_UNRUN' && attempt !== null) {
    putDeferredProgression(dispatchId, deferred);
  }
}

function reconcilePendingEntry(dispatchId: string, entry: PendingInlineCompletion, supersedes: string | null): string {
  const input: EffortObservationInput = {
    kind: 'inline',
    transcriptPath: entry.transcript_path,
    startToolUseId: entry.start_tool_use_id,
    startPosition: entry.start_position ?? null,
    endToolUseId: null,
    operatorPromptUuid: null
  };
  const probe = buildInlineEvidence(entry.expected, input, metaFromPending(entry, supersedes));
  probe.dispatch_id = dispatchId;

  if (probe.status === 'unverified') {
    // Never-closed interval: append nothing, flag nothing, leave the entry
    // pending so a later run retries the same obligation.
    return 'still-unverified';
  }

  if (probe.status === 'verified' || probe.status === 'no-model-request') {
    // A verified rebuild reran the run: clear the shared identity's
    // failures. A no-model-request record re-ran nothing, own-id only.
    if (probe.status === 'verified') {
      clearMatchingEffortFailures(dispatchId, entry.skill, phaseOf(entry.ctx.argsPath), entry.ctx.argsPath !== '' ? entry.ctx.argsPath : null);
    } else {
      clearEffortFailure(dispatchId);
    }
    const logPath = parseHandoff(entry.ctx.argsPath)?.outputs?.log_path;
    const blocked = reconcileBlocked(readHookState(true), dispatchId, typeof logPath === 'string' ? logPath : null, { skill: entry.ctx.skillName, phase: phaseOf(entry.ctx.argsPath) });
    if (blocked !== null) return 'blocked:' + blocked;
  }

  // The drain consumes runs bound to the entry's retained attempt; the
  // executor records any still-missing gates under it first, outside any
  // lease lock. Identity-less legacy entries drain without a gate pass.
  if (entry.gate_attempt !== undefined) {
    const handoff = parseHandoff(entry.ctx.argsPath);
    executeVerificationGates({
      skillName: resolveDispatchIdentity(entry.ctx.skillName, handoff),
      handoff,
      phase: typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode',
      attempt: entry.gate_attempt
    });
  }

  const taken = takePendingInlineCompletion(dispatchId);
  if (taken === null) return 'already-taken';
  // An unrun-gates block re-stores a retained-identity entry so the next
  // sweep re-executes and drains it; identity-less entries stay taken.
  const restorerUnrun = (code: string | undefined): void => {
    if (code === 'GATE_UNRUN' && taken.gate_attempt !== undefined) {
      openPendingInlineCompletion(dispatchId, taken);
    }
  };
  const retainedGateCtx = taken.gate_attempt !== undefined
    ? { gateAttempt: taken.gate_attempt, gateRecovery: 'reconcile' as const }
    : {};

  const dispatch = resolveDispatchByWindowKey(normalizeRepoRelative(taken.ctx.argsPath));
  if (dispatch === null || dispatch.claimed_at !== undefined) {
    // Dispatch record pruned or already claimed: persist the evidence directly
    // and apply the completion effects only when the evidence clears.
    appendEvidence(probe);
    if (probe.status === 'verified' || probe.status === 'no-model-request') {
      const result = completeDispatchResult(null, { ...taken.ctx, handoff: parseHandoff(taken.ctx.argsPath), ...retainedGateCtx });
      if (result.outcome === 'blocked') restorerUnrun(result.code);
    } else {
      writeFailure(dispatchId, entry.skill, probe.handoff_path, probe);
    }
    return probe.status;
  }

  clearEffortFailure(dispatchId);
  const completed = completeDispatchResult(dispatch, {
    ...taken.ctx,
    handoff: parseHandoff(taken.ctx.argsPath),
    effortEvidence: input,
    evidenceSource: 'cli-reconcile',
    ...retainedGateCtx
  });
  if (completed !== null && completed.outcome === 'blocked') restorerUnrun(completed.code);
  return probe.status;
}

function main(): void {
  const evidencePath = specPath('orchestrator', 'effort-evidence.jsonl');
  const records = readEvidenceRecords(evidencePath);
  const latestById = new Map<string, EffortEvidenceRecord>();
  for (const record of records) {
    latestById.set(record.dispatch_id, record);
  }

  const state = readHookState(true);
  const pending = state.pending_inline_completions ?? {};
  const deferred = state.deferred_progressions ?? {};
  const targets = new Set<string>([...Object.keys(pending), ...Object.keys(deferred)]);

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
      const next = rebuildRecord(latest, deferred[dispatchId]?.last_assistant_message ?? null);
      if (next === null) {
        summary[dispatchId] = 'skipped-unrebuildable';
        continue;
      }
      if (next.status === 'unverified') {
        // Still-incomplete source: append nothing, flag nothing, keep the
        // deferred entry so a later run retries the same obligation.
        summary[dispatchId] = 'still-unverified';
        continue;
      }
      appendEvidence(next);
      if (next.status === 'verified' || next.status === 'no-model-request') {
        if (next.status === 'verified') {
          clearMatchingEffortFailures(dispatchId, latest.skill, phaseOf(latest.handoff_path), latest.handoff_path);
        } else {
          clearEffortFailure(dispatchId);
        }
        const logPath = readHookState(true).deferred_progressions?.[dispatchId]?.logPath ?? null;
        const blocked = reconcileBlocked(readHookState(true), dispatchId, logPath, { skill: latest.worker ?? latest.skill, phase: phaseOf(latest.handoff_path) });
        if (blocked !== null) {
          summary[dispatchId] = 'blocked:' + blocked;
          continue;
        }
        applyDeferredProgression(dispatchId, rebuildInput(latest, deferred[dispatchId]?.last_assistant_message ?? null));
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

if (import.meta.main) {
  main();
  process.exit(0);
}
