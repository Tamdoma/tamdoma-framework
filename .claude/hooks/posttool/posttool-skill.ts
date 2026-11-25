#!/usr/bin/env bun
/**
 * POSTTOOL SKILL HOOK (CC2.x Skill Tool Enforcement)
 *
 * Observational infrastructure only. See
 * `.claude/workflow/orchestrator/invoke-contract.md`.
 *
 * Registry-inline skills keep their dispatch and output window open for
 * their Return recheck, without completing or producing their own notice.
 * Forked receipts bind the worker identity; SubagentStop completes through
 * the shared path. A pinned fork-context skill the host ran inline defers
 * until its transcript interval closes. Shared completion checks log facts
 * and recorded gates, then arms a checkpoint or advances the phase.
 */

import { normalizeRepoRelative } from '../infrastructure/paths';
import { parseHandoffFile } from '../infrastructure/handoff';
import { emit, exitAllow, readHookStdinJson, writeHookSpecificOutput } from '../infrastructure/hook-logger';
import { getSkillByName, getSkillEffortPin, isInlineSkill } from '../infrastructure/skill-registry';
import { bindDispatchAgent, isSlotSkillName, lifecycleEventPosition, noStartAfterStop, queueShellStallNotice, queueSuspensionNotice, readLedgerEntry, openPendingInlineCompletion, persistForkedSkillReceipt, readHookState, recordSuspendedStop, releaseSlotDispatch, replayCommand, resolveDispatchByWindowKey, stampDispatchForked, takeCompletionNotices } from '../infrastructure/hook-state';
import { waitForForkComplete } from '../infrastructure/effort-evidence';
import { rejudgeSuspendedWorkerStop } from '../infrastructure/absent-child-proof';
import { captureHookStdin, captureSkillResponse } from './dispatch-costs';
import { isLeaseScoped, leaseNow, refreshLease, withLeaseOwner } from '../infrastructure/session-lease';
import { completeDispatch } from './skill-completion';
import type { GateAttempt, StopCondition } from '../infrastructure/hook-state';
import type { ParsedHandoff } from '../types';

function parseHandoff(argsPath: string): ParsedHandoff | null {
  const parsed = parseHandoffFile(argsPath);
  return parsed ? parsed.handoff : null;
}

interface ForkedReceipt {
  status: 'forked';
  background?: boolean;
  agentId: string;
  taskId?: unknown;
  task_id?: unknown;
}

function asForkedReceipt(value: unknown): ForkedReceipt | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }
  const receipt = value as Record<string, unknown>;
  if (receipt.status !== 'forked') {
    return null;
  }
  if (typeof receipt.agentId !== 'string' || receipt.agentId === '') {
    return null;
  }
  return receipt as unknown as ForkedReceipt;
}

function receiptTaskId(receipt: ForkedReceipt): string | undefined {
  if (typeof receipt.taskId === 'string' && receipt.taskId !== '') {
    return receipt.taskId;
  }
  if (typeof receipt.task_id === 'string' && receipt.task_id !== '') {
    return receipt.task_id;
  }
  return undefined;
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  try {
    const { toolName, toolInput, toolOutput } = hookData;
    captureHookStdin('posttool', hookData.raw);

    if (hookData.sessionId) {
      try { refreshLease(hookData.sessionId, leaseNow()); } catch {}
    }

    if (toolName !== 'Skill') {
      exitAllow();
    }

    captureSkillResponse(hookData.raw);

    const skillName = typeof toolInput?.skill === 'string' ? toolInput.skill : '';
    const argsPath = typeof toolInput?.args === 'string' ? toolInput.args : '';
    const toolUseId = typeof hookData.raw.tool_use_id === 'string' && hookData.raw.tool_use_id !== ''
      ? hookData.raw.tool_use_id
      : null;

    const skill = getSkillByName(skillName);
    const forkedReceipt = asForkedReceipt(hookData.raw.tool_response);
    // A slot claim never outlives its call: the tool_result that fired this
    // hook already proves the call ended, so the claim is released before
    // receipt binding, deferral, the unknown-skill exit and completion —
    // including when a later step throws or returns without completing. A
    // forked receipt for a known skill releases inside the receipt write
    // below instead of taking a second lock here.
    if (isSlotSkillName(skillName) && hookData.sessionId && toolUseId && !(forkedReceipt !== null && skill !== null)) {
      releaseSlotDispatch(hookData.sessionId, skillName, toolUseId);
    }

    if (!skill) {
      exitAllow();
    }

    const handoff = skill.argumentKind === 'handoff' ? parseHandoff(argsPath) : null;

    if (forkedReceipt) {
      const windowKey = normalizeRepoRelative(argsPath);
      const receiptInput = {
        agent_id: forkedReceipt.agentId,
        task_id: receiptTaskId(forkedReceipt),
        session_id: hookData.sessionId ?? undefined,
        skill: skillName,
        tool_use_id: toolUseId ?? undefined,
        expected_pin: getSkillEffortPin(skillName) ?? undefined,
        slot: isSlotSkillName(skillName) ? skillName : undefined
      };
      // Lease-scoped receipts bind only while this session owns the lease;
      // refusal leaves the record and any held stop untouched. Non-lease-
      // scoped receipts bind directly, including under another session's lease.
      let bind: ReturnType<typeof bindDispatchAgent> | null = null;
      let held: ReturnType<typeof persistForkedSkillReceipt>['held'] = null;
      if (isLeaseScoped(skillName, argsPath !== '')) {
        const receiptSession = hookData.sessionId ?? null;
        if (receiptSession !== null) {
          const leaseResult = withLeaseOwner(receiptSession, leaseNow(), null, () =>
            persistForkedSkillReceipt(windowKey, { ...receiptInput, session_id: receiptSession, bind_permitted: true }));
          if (leaseResult.status === 'owner') {
            bind = leaseResult.value.bind;
            held = leaseResult.value.held;
          } else {
            // The forked response arrives at worker completion, so a chunked
            // lane that released the lease after admission sees its own
            // receipt land under a successor's lease. Bind anyway when the
            // admission record proves this session and tool_use_id; anything
            // else keeps the unbound ids for a later stop resolution.
            const admission = readHookState(true).skill_dispatches?.[windowKey];
            const permitted = admission?.session_id === receiptSession && toolUseId !== null && admission.tool_use_id === toolUseId;
            if (!permitted) {
              emit('INFO', 'session-lease-refused', 'Skipping forked-receipt bind: session does not hold the lease', {
                session_id: receiptSession,
                reason: leaseResult.reason
              });
            }
            const write = persistForkedSkillReceipt(windowKey, { ...receiptInput, session_id: receiptSession, bind_permitted: permitted });
            bind = write.bind;
            held = write.held;
          }
        } else {
          const write = persistForkedSkillReceipt(windowKey, { ...receiptInput, bind_permitted: false });
          bind = write.bind;
          held = write.held;
        }
      } else {
        const write = persistForkedSkillReceipt(windowKey, { ...receiptInput, bind_permitted: true });
        bind = write.bind;
        held = write.held;
      }
      if (bind !== null && bind.status === 'bound') {
        // A rejected blueprint bind never completes the held stop: no claim,
        // no progression, no mutation beyond the bound record's identity.
        const sessionId = hookData.sessionId ?? bind.record.session_id ?? null;
        if (held) {
          // The drain judges the held stop by the same terminal rule it was
          // evaluated with at arrival: a held suspended stop keeps the
          // record open, and a held terminal stop completes only while no
          // SubagentStart superseded it before this receipt.
          const freshState = sessionId !== null ? readHookState(true) : null;
          const ledgerEntry = sessionId !== null && freshState !== null
            ? readLedgerEntry(freshState, sessionId, forkedReceipt.agentId)
            : undefined;
          const stillLatest = sessionId !== null && freshState !== null
            ? noStartAfterStop(freshState, sessionId, forkedReceipt.agentId, held.stop_event_index)
            : false;
          if (held.rule_outcome === 'terminal' && stillLatest) {
            // The stop raced ahead of this receipt; the child transcript may
            // still be mid-flush. Wait for the closing entry so evidence
            // verifies instead of recording unverified and poisoning the
            // skill pool.
            if (held.agent_transcript_path && sessionId) {
              try {
                waitForForkComplete(held.agent_transcript_path, forkedReceipt.agentId, sessionId, held.last_assistant_message ?? null);
              } catch (waitError) {
                emit('WARN', 'early-stop-evidence-wait', 'Fork completion wait failed; proceeding with drained evidence', {
                  error: (waitError as Error).message
                });
              }
            }
            completeDispatch(bind.record, {
              skillName,
              argsPath,
              handoff,
              // Same report a live terminal stop would pass: the recorded
              // handback message, else the stop's last assistant message.
              terminalEvidence: ledgerEntry?.handback?.message ?? held.last_assistant_message,
              effortEvidence: {
                kind: 'fork',
                transcriptPath: held.agent_transcript_path ?? null,
                agentId: forkedReceipt.agentId,
                sessionId: sessionId ?? '',
                lastAssistantMessage: held.last_assistant_message ?? null
              },
              evidenceSource: 'early-stop'
            });
          } else {
            // A held stop that suspended on children alone earns one
            // re-judge at receipt: the same absent-child transcript proof
            // the replay runs, frozen at the held stop's own ledger event
            // so a transcript that grew since the stop never changes the
            // judgment. Any other suspension shape keeps its recorded
            // conditions.
            const childOnly = held.rule_outcome === 'suspended' && stillLatest
              && held.conditions !== undefined
              && held.conditions.every((condition) => condition.kind === 'child-not-terminal')
              && !held.conditions.some((condition) =>
                (held.background_tasks ?? []).some((task) => task.id === condition.id));
            const stopFact = childOnly
              ? ledgerEntry?.events.map((event, index) => ({ event, position: lifecycleEventPosition(ledgerEntry, index) }))
                  .find((fact) => fact.event.kind === 'stop' && fact.position === held.stop_event_index)
              : undefined;
            const verdict = stopFact !== undefined && freshState !== null && sessionId !== null
              ? rejudgeSuspendedWorkerStop(freshState, sessionId, forkedReceipt.agentId, {
                  offer: stopFact.event.offer,
                  background_tasks: held.background_tasks,
                  at: stopFact.event.at,
                  position: stopFact.position,
                  child_positions: stopFact.event.child_positions
                }, held.agent_transcript_path ?? null)
              : null;
            if (verdict !== null && verdict.outcome === 'terminal') {
              const recovered = verdict.recovered_children ?? [];
              if (held.agent_transcript_path && sessionId) {
                try {
                  waitForForkComplete(held.agent_transcript_path, forkedReceipt.agentId, sessionId, held.last_assistant_message ?? null);
                } catch (waitError) {
                  emit('WARN', 'early-stop-evidence-wait', 'Fork completion wait failed; proceeding with drained evidence', {
                    error: (waitError as Error).message
                  });
                }
              }
              completeDispatch(bind.record, {
                skillName,
                argsPath,
                handoff,
                terminalEvidence: ledgerEntry?.handback?.message ?? held.last_assistant_message,
                effortEvidence: {
                  kind: 'fork',
                  transcriptPath: held.agent_transcript_path ?? null,
                  agentId: forkedReceipt.agentId,
                  sessionId: sessionId ?? '',
                  lastAssistantMessage: held.last_assistant_message ?? null
                },
                evidenceSource: 'early-stop',
                ...(recovered.length > 0 ? { recovered_children: recovered } : {})
              });
            } else {
              const conditions: StopCondition[] = verdict !== null
                ? verdict.conditions
                : held.conditions ?? (stillLatest ? [] : [{ kind: 'child-not-terminal', detail: 'held stop superseded by a later SubagentStart' }]);
              recordSuspendedStop(bind.record.window_key, {
                at: held.received_at,
                agent_transcript_path: held.agent_transcript_path,
                last_assistant_message: held.last_assistant_message,
                background_tasks: held.background_tasks,
                permission_mode: held.permission_mode,
                conditions
              });
              // The same shell branch the live stop runs: a handed-back
              // worker's held stop on its own running shells queues the
              // notice. handed_back and the judged conditions are both
              // frozen at the held stop, so a stop judged before its
              // handback and a superseded one stay silent.
              if (stillLatest === true && held.handed_back === true) {
                queueShellStallNotice(bind.record, conditions, held.background_tasks);
              }
              // Only a re-judged suspension that still stands on children
              // alone notifies the orchestrator — and not when the child's
              // own transcript owes an Agent launch (live work).
              if (verdict !== null
                && verdict.conditions.every((condition) => condition.kind === 'child-not-terminal'
                  && held.conditions?.some((original) => original.id === condition.id)
                  && !condition.detail.includes('Agent child'))) {
                queueSuspensionNotice(
                  bind.record.window_key,
                  'Skill ' + skillName + ' stop suspended: ' + verdict.conditions.map((condition) => condition.detail).join('; ') + '; recheck with ' + replayCommand(bind.record),
                  JSON.stringify(verdict.conditions.map((condition) => [condition.kind, condition.id ?? '', condition.detail]))
                );
              }
            }
          }
        }
      }
      exitAllow();
    }

    const dispatch = argsPath ? resolveDispatchByWindowKey(normalizeRepoRelative(argsPath)) : null;
    if (dispatch !== null) {
      // No forked receipt on this response: the harness forked no worker.
      stampDispatchForked(dispatch.window_key, false);
    }
    // Inline skills (registry context !== 'fork') own their finish through
    // their recheck step: no completion runs here, the dispatch record and
    // declared-output window stay open, and the call prints nothing unless
    // other dispatches queued notices for this lane.
    if (isInlineSkill(skillName)) {
      const inlineSession = hookData.sessionId ?? dispatch?.session_id ?? null;
      const inlineNotices = inlineSession === null ? [] : takeCompletionNotices(inlineSession);
      if (inlineNotices.length > 0) {
        writeHookSpecificOutput('PostToolUse', { additionalContext: inlineNotices.join('\n') });
      }
      exitAllow();
    }
    const transcriptPath = typeof hookData.raw.transcript_path === 'string' && hookData.raw.transcript_path !== ''
      ? hookData.raw.transcript_path
      : null;
    // Inline pinned dispatches defer completion until the transcript interval
    // closes; the next Skill PreToolUse or the reconcile CLI completes them.
    // Positional skills have no dispatch record, so the pin falls back to the
    // skill's own frontmatter.
    const expected = dispatch?.expected_pin ?? (skillName !== '' ? getSkillEffortPin(skillName) : null);
    const windowKey: string = normalizeRepoRelative(argsPath);
    const gateSession: string = hookData.sessionId ?? '';
    const recordlessAttempt: GateAttempt | undefined = dispatch === null
      ? Object.values(readHookState(true).triage_problems ?? {})
        .find((problem) => problem.kind === 'unknown'
          && problem.gate_attempt?.session === gateSession
          && problem.gate_attempt.window_key === windowKey)?.gate_attempt
        ?? { session: gateSession, window_key: windowKey, opened_at: Date.now() }
      : undefined;
    if (expected !== null && hookData.sessionId && toolUseId && transcriptPath) {
      const deferSession = hookData.sessionId;
      // Retained gate-attempt identity: the live record's own triple, else
      // a fabricated selector a recordless reconcile can still consume
      // attempt-bound runs under (and name as its recovery command).
      const gateAttempt = dispatch !== null
        ? { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at }
        : recordlessAttempt!;
      openPendingInlineCompletion(deferSession + ':' + toolUseId, {
        session_id: deferSession,
        skill: dispatch?.skill || skillName,
        start_tool_use_id: toolUseId,
        transcript_path: transcriptPath,
        // The record's admission stamp, never its advancing scan watermark:
        // the interval locate must reopen at the call, not where the denial
        // reconcile last consumed.
        start_position: dispatch?.admission_position ?? null,
        expected,
        gate_attempt: gateAttempt,
        ctx: {
          skillName,
          argsPath,
          toolOutput: typeof toolOutput === 'string' ? toolOutput : undefined,
          // halt-record round 3: the drain completes without the record when
          // it has been pruned, so the run's admission time must ride the
          // retained context — without it the drain can never prove the log
          // is this run's product and never passes. Recordless deferrals
          // carry nothing because no truthful time exists.
          ...(dispatch !== null ? { opened_at: dispatch.opened_at } : {})
        }
      });
      exitAllow();
    }

    const line = completeDispatch(dispatch, {
      skillName,
      argsPath,
      handoff,
      gateAttempt: recordlessAttempt,
      toolOutput: typeof toolOutput === 'string' ? toolOutput : undefined
    });
    const noticeSession = hookData.sessionId ?? dispatch?.session_id ?? null;
    const taken = noticeSession === null ? [] : takeCompletionNotices(noticeSession);
    const lines = dispatch === null && line !== null ? [...taken, line] : taken;
    if (lines.length > 0) {
      writeHookSpecificOutput('PostToolUse', { additionalContext: lines.join('\n') });
    }
  } catch (error) {
    emit('ERROR', 'posttool-skill', `Hook error: ${(error as Error).message}`, { stack: (error as Error).stack });
  }

  exitAllow();
}

main();
