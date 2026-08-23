#!/usr/bin/env bun

// A pi pane is registry-invisible once its agent dies: the shell stays, the pane stays, and no
// snapshot or binding tier ever re-seats it. Recovery relaunches the configured implementer seat
// into the recorded pane, repairs the pair-file slot with the new session, and lets the normal
// bootstrap path re-dispatch from the ledger. Budgets are deliberately small: a second
// corroborating pass before the first attempt, two relaunches per pane per host run, two
// attempts per pass.

import { agentStartName, launchCommandLine, roleNativeArguments } from '../launch-agent';
import type { IssuesOrchestrator } from '../lifecycle';
import { stageTextVerified } from '../pane-send';
import { activePairTargetRef, notifyOnce } from './adoption-evidence';
import type { PaneListEntry } from './command-boundaries';
import { CommandExecutionError, OrchestratorRefusalError } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { targetLabel } from './diagnostics-rendering';
import type { Slot } from './driver-model';
import type { PairIterationResult } from './iteration-context';
import { emitOperationalNarration } from './narration';
import type { DeclaredPairEntry } from './pair-adoption';
import { targetSlotKey, writePairFileQueued } from './pair-adoption';
import { mergeDriverPairFileUpdate, pairFileReleased } from './pair-file-codec';
import type { PairFile, PairLocationRecord, PairRecord } from './postcondition-policy';
import { pairRecordLocation } from './postcondition-policy';
import { readControlHead } from './session-lock';

const PASS_CAP = 2;
const RELAUNCH_BUDGET = 2;
const AGENT_START_TIMEOUT_MS = 30_000;
const STAGE_TIMEOUT_MS = 10_000;
const RECOGNITION_TIMEOUT_MS = 60_000;
const POLL_MS = 1_000;

export function paneRecoveryKey(pairFilePath: string, paneId: string): string {
  return `${pairFilePath}|${paneId}`;
}

class PaneRecoveryAttemptError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PaneRecoveryAttemptError';
  }
}

type PaneCondition = 'pane-missing' | 'agent-dead' | 'alive' | 'foreign-runtime';

interface PiSlotObservation {
  slot: Slot;
  location: PairLocationRecord;
  role: PairRecord['role'];
  condition: PaneCondition;
}

export interface PaneRecoveryRequest {
  entries: readonly DeclaredPairEntry[];
  panes: readonly PaneListEntry[];
  config: IssuesOrchestrator;
  connector: HerdrConnector;
  effects: HostEffects;
  operational: OperationalState;
}

interface PassBudget {
  attempts: number;
}

interface SlotRecoveryContext {
  entry: DeclaredPairEntry;
  observed: PiSlotObservation;
  key: string;
  request: PaneRecoveryRequest;
  pass: PassBudget;
}

type SlotOutcome = { kind: 'keep'; entry: DeclaredPairEntry } | { kind: 'drop'; result: PairIterationResult };

function paneCondition(pane: PaneListEntry | undefined): PaneCondition {
  if (pane === undefined) return 'pane-missing';
  if (pane.runtime === undefined) return 'agent-dead';
  return pane.runtime === 'pi' ? 'alive' : 'foreign-runtime';
}

function observePiSlots(pairFile: PairFile, panes: readonly PaneListEntry[]): readonly PiSlotObservation[] {
  const { a, b } = pairFile;
  if (pairFileReleased(pairFile) || a === undefined || b === undefined) return [];
  return (
    [
      ['a', a],
      ['b', b]
    ] as const
  ).flatMap(([slot, record]) => {
    // A bootstrap_pending pane is mid-launch and may not be herdr-recognized yet; the bootstrap
    // path owns it until the record completes, so recovery only watches complete-bound slots.
    if (record.runtime !== 'pi' || 'bootstrap_pending' in record) return [];
    const location = pairRecordLocation(record);
    if (location === undefined) return [];
    const pane = panes.find((candidate) => candidate.paneId === location.pane_id);
    return [{ slot, location, role: record.role, condition: paneCondition(pane) }];
  });
}

function entryLabel(entry: DeclaredPairEntry): string {
  return targetLabel(activePairTargetRef(entry.target));
}

function narrateRecovery(context: SlotRecoveryContext, reason: string): void {
  const label = entryLabel(context.entry);
  emitOperationalNarration(context.request.operational, context.request.effects, label, {
    channel: 'log',
    kind: 'state',
    target: label,
    reason
  });
}

export async function recoverDeadPiPanes(
  request: PaneRecoveryRequest
): Promise<{ entries: readonly DeclaredPairEntry[]; results: readonly PairIterationResult[] }> {
  const pass: PassBudget = { attempts: 0 };
  const entries: DeclaredPairEntry[] = [];
  const results: PairIterationResult[] = [];
  for (const entry of request.entries) {
    const outcome = await recoverEntry(entry, request, pass);
    if (outcome.kind === 'keep') entries.push(outcome.entry);
    else results.push(outcome.result);
  }
  return { entries, results };
}

async function recoverEntry(
  entry: DeclaredPairEntry,
  request: PaneRecoveryRequest,
  pass: PassBudget
): Promise<SlotOutcome> {
  let current = entry;
  for (const observed of observePiSlots(entry.pairFile, request.panes)) {
    const outcome = await recoverSlot({
      entry: current,
      observed,
      key: paneRecoveryKey(current.target.pairFilePath, observed.location.pane_id),
      request,
      pass
    });
    if (outcome.kind === 'drop') return outcome;
    current = outcome.entry;
  }
  return { kind: 'keep', entry: current };
}

async function recoverSlot(context: SlotRecoveryContext): Promise<SlotOutcome> {
  const { operational } = context.request;
  switch (context.observed.condition) {
    case 'alive':
      operational.paneRecoveries.delete(context.key);
      return { kind: 'keep', entry: context.entry };
    case 'foreign-runtime':
      // A pane running a non-pi agent is a binding defect, not a death; binding refusals own it.
      return { kind: 'keep', entry: context.entry };
    case 'pane-missing':
      await notifyPaneMissing(context);
      return { kind: 'drop', result: 'idle' };
    case 'agent-dead':
      return recoverDeadSlot(context);
  }
}

async function notifyPaneMissing(context: SlotRecoveryContext): Promise<void> {
  const label = entryLabel(context.entry);
  const paneId = context.observed.location.pane_id;
  await notifyOnce(context.request.operational, context.request.connector, context.request.effects, {
    key: `pane-recovery|pane-missing|${paneId}`,
    title: `Pair pane missing: ${label}`,
    body: `recorded pi pane ${paneId} is absent from the pane list; rebind the pair or release it`,
    pair: label,
    event: {
      channel: 'warn',
      kind: 'bench',
      target: label,
      reason: `recorded pane ${paneId} missing; relaunch has no pane to target`
    }
  });
}

async function recoverDeadSlot(context: SlotRecoveryContext): Promise<SlotOutcome> {
  const { operational } = context.request;
  const paneId = context.observed.location.pane_id;
  const memory = operational.paneRecoveries.get(context.key) ?? { observations: 0, relaunches: 0 };
  if (memory.observations < 1) {
    operational.paneRecoveries.set(context.key, {
      observations: memory.observations + 1,
      relaunches: memory.relaunches
    });
    narrateRecovery(context, `pi pane ${paneId} observed agent-dead (1/2); corroborating before relaunch`);
    return { kind: 'drop', result: 'idle' };
  }
  if (memory.relaunches >= RELAUNCH_BUDGET) {
    await benchRecovery(context, {
      keyKind: 'budget-spent',
      recordReason: 'pane-recovery-budget-spent',
      body: `pi pane ${paneId} spent its ${RELAUNCH_BUDGET} relaunches this host run; operator restart required`,
      reason: `pane recovery budget spent for pane ${paneId}`
    });
    return { kind: 'drop', result: 'stop' };
  }
  if (context.pass.attempts >= PASS_CAP) {
    narrateRecovery(context, `pi pane ${paneId} agent-dead; per-pass relaunch cap reached, deferred to next pass`);
    return { kind: 'drop', result: 'idle' };
  }
  context.pass.attempts += 1;
  operational.paneRecoveries.set(context.key, { observations: memory.observations, relaunches: memory.relaunches + 1 });
  return attemptRelaunch(context);
}

async function attemptRelaunch(context: SlotRecoveryContext): Promise<SlotOutcome> {
  let args: readonly string[];
  try {
    args = roleNativeArguments({ orchestrator: context.request.config, agentKind: 'pi', role: 'implementer' });
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    await benchRecovery(context, {
      keyKind: 'config-defect',
      recordReason: 'pane-recovery-config-defect',
      body: error.message.slice(0, 200),
      reason: 'relaunch recipe unavailable; orchestrator model_roles or grammar config is incomplete'
    });
    return { kind: 'drop', result: 'stop' };
  }
  try {
    return await repairSlot(context, await launchAndRecognize(context, args));
  } catch (error) {
    if (
      !(error instanceof CommandExecutionError) &&
      !(error instanceof OrchestratorRefusalError) &&
      !(error instanceof PaneRecoveryAttemptError)
    )
      throw error;
    await notifyAttemptFailed(context, error);
    return { kind: 'drop', result: 'idle' };
  }
}

async function notifyAttemptFailed(context: SlotRecoveryContext, error: Error): Promise<void> {
  const label = entryLabel(context.entry);
  const paneId = context.observed.location.pane_id;
  await notifyOnce(context.request.operational, context.request.connector, context.request.effects, {
    key: `pane-recovery|attempt-failed|${paneId}`,
    title: `Pane relaunch failed: ${label}`,
    body: error.message.slice(0, 200),
    pair: label,
    event: {
      channel: 'warn',
      kind: 'bench',
      target: label,
      reason: `pane ${paneId} relaunch failed; retrying on a later pass`
    }
  });
}

async function launchAndRecognize(context: SlotRecoveryContext, args: readonly string[]): Promise<string> {
  const { effects } = context.request;
  const paneId = context.observed.location.pane_id;
  try {
    await effects.execute({
      command: effects.herdrBinPath,
      args: ['agent', 'start', agentStartName(paneId), '--kind', 'pi', '--pane', paneId, '--', ...args],
      cwd: context.entry.target.controlRoot,
      timeoutMs: AGENT_START_TIMEOUT_MS
    });
  } catch (error) {
    if (
      !(error instanceof CommandExecutionError) ||
      !(error.stdout.includes('agent_pane_busy') || error.stderr.includes('agent_pane_busy'))
    )
      throw error;
    await stageTypedLaunch(context, args);
  }
  return waitForPiRecognition(context);
}

// `herdr agent start` refuses panes holding a live shell with agent_pane_busy; the fallback is the
// same verified typed launch launch-agent.ts uses: stage the exact command line, verify the
// composer shows it, then submit.
async function stageTypedLaunch(context: SlotRecoveryContext, args: readonly string[]): Promise<void> {
  const { effects, connector } = context.request;
  const paneId = context.observed.location.pane_id;
  const staged = await stageTextVerified(
    { paneId, text: launchCommandLine('pi', args), label: 'pane-recovery', timeoutMs: STAGE_TIMEOUT_MS },
    {
      execute: (request) => effects.execute({ ...request, command: effects.herdrBinPath }),
      writeStderr: (line) => effects.warn(line)
    },
    context.entry.target.controlRoot
  );
  if (staged.outcome !== 'staged') {
    throw new PaneRecoveryAttemptError(`typed launch staging ${staged.outcome} in pane ${paneId}`);
  }
  await connector.sendKeys(paneId, 'enter');
}

async function waitForPiRecognition(context: SlotRecoveryContext): Promise<string> {
  const { connector, effects } = context.request;
  const paneId = context.observed.location.pane_id;
  for (let elapsedMs = 0; elapsedMs < RECOGNITION_TIMEOUT_MS; elapsedMs += POLL_MS) {
    const pane = (await connector.listPanes()).find((candidate) => candidate.paneId === paneId);
    if (pane?.runtime === 'pi' && pane.sessionId !== undefined) return pane.sessionId;
    await effects.sleep(POLL_MS);
  }
  throw new PaneRecoveryAttemptError(
    `no recognized pi agent in pane ${paneId} within ${RECOGNITION_TIMEOUT_MS} ms; inspect the pane before releasing the pair`
  );
}

async function repairSlot(context: SlotRecoveryContext, sessionId: string): Promise<SlotOutcome> {
  const { effects, operational } = context.request;
  const { slot, location, role } = context.observed;
  const repaired: PairRecord = {
    runtime: 'pi',
    tab_id: location.tab_id,
    workspace_id: location.workspace_id,
    pane_id: location.pane_id,
    session_id: sessionId,
    bootstrap_pending: true,
    role
  };
  const proposed = { ...context.entry.pairFile, [slot]: repaired } as Required<PairFile>;
  const written = await writePairFileQueued(context.entry.pairPath, effects, operational, (current) =>
    mergeDriverPairFileUpdate(current, context.entry.pairFile, proposed)
  );
  const slotKey = targetSlotKey(context.entry.pairPath, slot);
  operational.sessionCandidates.delete(slotKey);
  operational.pendingClears.delete(slotKey);
  operational.paneRecoveries.set(context.key, {
    observations: 0,
    relaunches: operational.paneRecoveries.get(context.key)?.relaunches ?? 1
  });
  narrateRecovery(
    context,
    `pi pane ${location.pane_id} relaunched into session ${sessionId}; slot ${slot} repaired, bootstrap pending`
  );
  return { kind: 'keep', entry: { ...context.entry, pairFile: written } };
}

async function benchRecovery(
  context: SlotRecoveryContext,
  spec: { keyKind: 'budget-spent' | 'config-defect'; recordReason: string; body: string; reason: string }
): Promise<void> {
  const { operational, connector, effects } = context.request;
  const label = entryLabel(context.entry);
  const paneId = context.observed.location.pane_id;
  const key = `pane-recovery|${spec.keyKind}|${paneId}`;
  await notifyOnce(operational, connector, effects, {
    key,
    title: `Pane recovery ${spec.keyKind}: ${label}`,
    body: spec.body,
    pair: label,
    event: { channel: 'warn', kind: 'bench', target: label, reason: spec.reason }
  });
  const head = await readControlHead(context.entry.target.controlRoot, effects);
  operational.benched.set(context.observed.location.tab_id, {
    key,
    recordReason: spec.recordReason,
    resume: { kind: 'pair-context', value: `error|${key}` },
    kind: 'error',
    headAtBench: head.head,
    retryable: false,
    benchedAt: Date.parse(effects.now()),
    retries: 0
  });
}
