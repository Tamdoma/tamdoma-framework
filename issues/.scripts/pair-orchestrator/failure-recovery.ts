#!/usr/bin/env bun

import * as path from 'path';
import type { ActivePairTarget, IssuesOrchestrator } from '../lifecycle';
import { RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS as BLOCK_NOTIFICATION_MAX_CODEPOINTS } from '../lifecycle';
import { activePairTargetRef, notifyOnce, notifyUtilityPaneComposition } from './adoption-evidence';
import type { PaneLayoutObservation, PaneListEntry } from './command-boundaries';
import { CommandExecutionError, OrchestratorRefusalError } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { emitCommandFailureNarration, persistDiagnosticsRecord } from './connector-contract';
import {
  malformedBenchNotificationBody,
  normalizeNarrationReason,
  summarizeCommandFailure,
  targetLabel
} from './diagnostics-rendering';
import { PairIterationInvariantError, notifyOnceAfterNarration } from './dispatch';
import type {
  CommandFailureNarrationContext,
  PairInvariantBoundary,
  PairInvariantDiagnosticsRecord
} from './driver-model';
import { BENCH_RETRY_COOLDOWN_MS } from './driver-model';
import type { PairIterationResult, ReconciliationOptions } from './iteration-context';
import { adoptDeclaredPairTarget } from './iteration-context';
import { targetKey, truncateCodePoints } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import { autoHoldReason, notifyAutoHold, requiredPairFile } from './pair-adoption';
import { pairFileReleased } from './pair-file-codec';
import { runPairIteration } from './pair-iteration';
import type { AdoptedPair, BenchRecord, BenchResumeFingerprint, PairFile } from './postcondition-policy';
import { benchRetryBudget, pairRecordLocation } from './postcondition-policy';
import { readControlHead } from './session-lock';

interface DeclaredPairIterationRequest {
  target: ActivePairTarget;
  pairPath: string;
  pairFile: PairFile;
  panes: readonly PaneListEntry[];
  layouts: ReadonlyMap<string, PaneLayoutObservation>;
  config: IssuesOrchestrator;
  options: ReconciliationOptions;
  connector: HerdrConnector;
  effects: HostEffects;
  operational: OperationalState;
}

async function runAdoptedDeclaredPairIteration(
  request: DeclaredPairIterationRequest,
  adopted: AdoptedPair
): Promise<PairIterationResult> {
  if (adopted.released) return 'idle';
  try {
    return await runPairIteration(
      adopted,
      request.config,
      { ...request.options, execRoot: request.target.controlRoot },
      request.connector,
      request.effects,
      request.operational
    );
  } catch (error) {
    if (!(error instanceof PairIterationInvariantError)) throw error;
    return benchPairInvariant({
      context: {
        tabId: adopted.pair.tabId,
        label: targetLabel(activePairTargetRef(request.target)),
        target: targetKey(activePairTargetRef(request.target)),
        boundary: 'runDeclaredPairIteration',
        resume: error.resume
      },
      error: error.original,
      execRoot: request.target.controlRoot,
      effects: request.effects,
      operational: request.operational
    });
  }
}

export async function runDeclaredPairIteration(request: DeclaredPairIterationRequest): Promise<PairIterationResult> {
  try {
    if (pairFileReleased(request.pairFile)) return 'idle';
    const pairFile = requiredPairFile(request.pairFile, request.target.pairFilePath);
    if (pairRecordLocation(pairFile.a) !== undefined && pairRecordLocation(pairFile.b) !== undefined) {
      await notifyUtilityPaneComposition({
        target: request.target,
        pairFile,
        layouts: request.layouts,
        connector: request.connector,
        effects: request.effects,
        operational: request.operational
      });
    }
    const adopted = await adoptDeclaredPairTarget({ ...request, pairFile });
    return await runAdoptedDeclaredPairIteration(request, adopted);
  } catch (error) {
    if (error instanceof OrchestratorRefusalError && autoHoldReason(error.reason)) {
      const refusalHoldReason = `${error.reason}: ${error.message}`;
      return notifyAutoHold({
        operational: request.operational,
        connector: request.connector,
        effects: request.effects,
        key: `${request.target.pairFilePath}|${error.reason}|${error.message}`,
        label: targetLabel(activePairTargetRef(request.target)),
        reason: refusalHoldReason
      });
    }
    if (!(error instanceof OrchestratorRefusalError || error instanceof CommandExecutionError)) throw error;
    return benchOnError(
      request.target.pairFilePath,
      targetLabel(activePairTargetRef(request.target)),
      error,
      request.target.controlRoot,
      request.connector,
      request.effects,
      request.operational
    );
  }
}

export function benchErrorKey(tabId: string, error: OrchestratorRefusalError | CommandExecutionError): string {
  const reason = error instanceof OrchestratorRefusalError ? error.reason : 'command-transport';
  const malformedField = error instanceof OrchestratorRefusalError ? error.details.field : undefined;
  const malformedBlockId = error instanceof OrchestratorRefusalError ? error.details.block_id : undefined;
  const malformedTarget = error instanceof OrchestratorRefusalError ? error.details.target : undefined;
  const malformedDiagnostic = truncateCodePoints(error.message, BLOCK_NOTIFICATION_MAX_CODEPOINTS);
  if (reason === 'pair-count') return `error|${reason}`;
  return reason === 'run-status-malformed' && typeof malformedField === 'string'
    ? `${typeof malformedTarget === 'string' ? malformedTarget : tabId}|error|${reason}|${malformedField}|${malformedDiagnostic}|${typeof malformedBlockId === 'string' ? malformedBlockId : 'malformed-block'}`
    : `error|${reason}|${error.message}`;
}

export interface PairInvariantBenchContext {
  tabId: string;
  label: string;
  target: string;
  boundary: PairInvariantBoundary;
  resume: BenchResumeFingerprint;
}

export interface PairInvariantBenchRequest {
  context: PairInvariantBenchContext;
  error: Error;
  execRoot: string;
  effects: HostEffects;
  operational: OperationalState;
}

export function pairInvariantBenchKey(context: PairInvariantBenchContext, error: Error): string {
  return `${context.target}|pair-invariant|${context.boundary}|${error.name}|${error.message}`;
}

export function renderPairInvariantNarrationReason(
  context: PairInvariantBenchContext,
  error: Error,
  reference: string
): string {
  return `pair-invariant ${context.boundary} ${error.name}: ${normalizeNarrationReason(error.message)} diag=${reference}`;
}

interface BenchNotificationRequest {
  tabId: string;
  label: string;
  reason: string;
  key: string;
  connector: HerdrConnector;
  effects: HostEffects;
  operational: OperationalState;
}

async function notifyCommandFailureBench(
  request: BenchNotificationRequest,
  commandFailure: CommandExecutionError
): Promise<void> {
  const failureContext: CommandFailureNarrationContext = {
    channel: 'log',
    kind: 'bench',
    target: request.label,
    pair: request.label,
    slot: null,
    action: `${commandFailure.request.args[0] ?? 'command'}:${commandFailure.request.args[1] ?? 'run'}`,
    subject: request.reason,
    disposition: 'pair benched'
  };
  await emitCommandFailureNarration(request.operational, request.effects, commandFailure, failureContext);
  await notifyOnceAfterNarration(request.operational, request.connector, {
    key: request.reason === 'run-status-malformed' ? request.key : `${request.tabId}|${request.key}`,
    title: `Pair benched: ${request.label}`,
    body: truncateCodePoints(summarizeCommandFailure(commandFailure, failureContext), BLOCK_NOTIFICATION_MAX_CODEPOINTS)
  });
}

async function notifyRefusalBench(request: BenchNotificationRequest, error: OrchestratorRefusalError): Promise<void> {
  const body =
    error.reason === 'run-status-malformed' && typeof error.details.field === 'string'
      ? malformedBenchNotificationBody(error.details, error.message)
      : truncateCodePoints(`${request.reason}: ${error.message}`, BLOCK_NOTIFICATION_MAX_CODEPOINTS);
  await notifyOnce(request.operational, request.connector, request.effects, {
    key: request.reason === 'run-status-malformed' ? request.key : `${request.tabId}|${request.key}`,
    title: `Pair benched: ${request.label}`,
    body,
    pair: request.label,
    event: { channel: 'log', kind: 'bench', target: request.label, reason: request.reason }
  });
}

// A reference whose lifecycle target does not resolve is re-tried once the control head moves, which
// is right for a target being seeded and wrong for a merged one: the folder is gone for good, and
// every later head advance pays another `lifecycle.ts resolve` for the same refusal. The second
// identical refusal reaps it, next to the stale footprint the same merge leaves behind.
export function reapsDeadReference(reason: string, key: string, prior: BenchRecord | undefined): boolean {
  // A series root tab is a consult container that can never become a pair lane, and its bench
  // carries no reference paths that could materialize — so it reaps terminally on first sight
  // rather than paying the head-advance retry a seedable no-binding earns.
  if (reason === 'series-root-tab') return true;
  return reason === 'no-binding' && prior?.key === key && prior.retries >= 1;
}

function missingReferencePaths(error: OrchestratorRefusalError | CommandExecutionError): readonly string[] {
  if (!(error instanceof OrchestratorRefusalError) || error.reason !== 'no-binding') return [];
  const failure = error.commandFailure;
  if (failure === null) return [];
  const match = /Expected .+ at (.+?) or as a leaf/.exec(`${failure.stdout}\n${failure.stderr}`);
  if (match === null) return [];
  const statePath = match[1].trim();
  const normalized = statePath.replace(/\\/g, '/');
  const seedPath = normalized.endsWith('/state.yaml') ? `${normalized.slice(0, -'/state.yaml'.length)}.md` : undefined;
  return seedPath === undefined ? [statePath] : [statePath, seedPath];
}

async function reapedReferenceMaterialized(
  record: BenchRecord,
  controlRoot: string,
  effects: Pick<HostEffects, 'fileExists'>
): Promise<boolean> {
  const candidates = record.referencePaths ?? [];
  const results = await Promise.all(
    candidates.map((candidate) =>
      effects.fileExists(path.isAbsolute(candidate) ? candidate : path.join(controlRoot, candidate))
    )
  );
  return results.some(Boolean);
}

function isRetryableBenchError(error: OrchestratorRefusalError | CommandExecutionError, reason: string): boolean {
  return error instanceof CommandExecutionError || reason === 'pair-evidence-absent' || reason === 'pair-count';
}

// Reaped dead references live in `operational.benched`, which every worker reload and host restart
// resets — so a tab whose label names no lifecycle target (a merged issue, an operator utility tab)
// re-paid its full resolve-and-bench dance on every host instance. Persisting exactly the reaped
// records lets a fresh host inherit the terminal verdicts; the materialization re-check in
// `errorBenchHolds` still releases a record the moment its reference paths appear.
interface PersistedReapedReference {
  tabId: string;
  key: string;
  recordReason: string;
  label?: string;
  referencePaths: readonly string[];
}

function reapedReferencesStorePath(execRoot: string): string {
  return path.join(execRoot, 'issues', 'run', 'pair-orchestrator', 'reaped-references.json');
}

function parsePersistedReapedReferences(raw: string, storePath: string): readonly PersistedReapedReference[] {
  const parsed = JSON.parse(raw) as { version?: unknown; records?: unknown };
  if (parsed.version !== 1 || !Array.isArray(parsed.records))
    throw new Error(`Malformed reaped-reference store at ${storePath}: expected version 1 with a records array`);
  return parsed.records.map((record, index): PersistedReapedReference => {
    const entry = record as Partial<PersistedReapedReference>;
    if (
      typeof entry.tabId !== 'string' ||
      typeof entry.key !== 'string' ||
      typeof entry.recordReason !== 'string' ||
      (entry.label !== undefined && typeof entry.label !== 'string') ||
      !Array.isArray(entry.referencePaths) ||
      entry.referencePaths.some((candidate) => typeof candidate !== 'string')
    )
      throw new Error(`Malformed reaped-reference store at ${storePath}: records[${index}]`);
    return {
      tabId: entry.tabId,
      key: entry.key,
      recordReason: entry.recordReason,
      ...(entry.label === undefined ? {} : { label: entry.label }),
      referencePaths: entry.referencePaths
    };
  });
}

export async function loadPersistedReapedBenches(
  execRoot: string,
  effects: Pick<HostEffects, 'fileExists' | 'readText' | 'warn'>,
  operational: OperationalState
): Promise<void> {
  const storePath = reapedReferencesStorePath(execRoot);
  if (!(await effects.fileExists(storePath))) return;
  let records: readonly PersistedReapedReference[];
  try {
    records = parsePersistedReapedReferences(await effects.readText(storePath), storePath);
  } catch (error) {
    const parseFailure = error instanceof Error ? error.message : String(error);
    effects.warn(JSON.stringify({ event: 'reaped-reference-store-discarded', storePath, reason: parseFailure }));
    return;
  }
  for (const record of records) {
    if (operational.benched.has(record.tabId)) continue;
    operational.benched.set(record.tabId, {
      key: record.key,
      recordReason: record.recordReason,
      ...(record.label === undefined ? {} : { label: record.label }),
      resume: { kind: 'pair-context', value: `error|${record.key}` },
      kind: 'error',
      headAtBench: 'persisted-reap',
      reaped: true,
      referencePaths: record.referencePaths,
      retryable: false,
      benchedAt: 0,
      retries: 2
    });
  }
}

async function persistReapedBenches(
  execRoot: string,
  effects: Pick<HostEffects, 'writeTextAtomic'>,
  operational: OperationalState
): Promise<void> {
  const records = [...operational.benched.entries()]
    .filter(([, record]) => record.reaped === true)
    .map(([tabId, record]): PersistedReapedReference => ({
      tabId,
      key: record.key,
      recordReason: record.recordReason,
      ...(record.label === undefined ? {} : { label: record.label }),
      referencePaths: record.referencePaths ?? []
    }));
  await effects.writeTextAtomic(
    reapedReferencesStorePath(execRoot),
    `${JSON.stringify({ version: 1, records }, null, 2)}\n`
  );
}

export async function benchOnError(
  ...[tabId, label, error, execRoot, connector, effects, operational]: [
    string,
    string,
    OrchestratorRefusalError | CommandExecutionError,
    string,
    HerdrConnector,
    HostEffects,
    OperationalState
  ]
): Promise<'stop'> {
  const reason = error instanceof OrchestratorRefusalError ? error.reason : 'command-transport';
  const key = benchErrorKey(tabId, error);
  const notificationRequest = { tabId, label, reason, key, connector, effects, operational };
  if (error instanceof CommandExecutionError) {
    await notifyCommandFailureBench(notificationRequest, error);
  } else if (error.commandFailure !== null) {
    await notifyCommandFailureBench(notificationRequest, error.commandFailure);
  } else {
    await notifyRefusalBench(notificationRequest, error);
  }
  const headAtBench = (await readControlHead(execRoot, effects)).head;
  const prior = operational.benched.get(tabId);
  const reaped = reapsDeadReference(reason, key, prior);
  operational.benched.set(tabId, {
    key,
    recordReason: reason,
    label,
    resume: { kind: 'pair-context', value: `error|${key}` },
    kind: 'error',
    headAtBench,
    ...(reaped ? { reaped: true as const } : {}),
    ...(reason === 'no-binding' ? { referencePaths: missingReferencePaths(error) } : {}),
    // pair-evidence-absent and pair-count read live registry state that can blip for seconds (e.g. a
    // claude pane mid-clear has no registered agent_session, or registration lags); without the
    // cooldown retry such a bench holds until the control-root head moves, which on a quiet main is
    // indefinite.
    retryable: isRetryableBenchError(error, reason),
    ...(reason === 'pair-count' ? { reprobe: true as const } : {}),
    benchedAt: Date.parse(effects.now()),
    retries: prior !== undefined && prior.key === key ? prior.retries : 0
  });
  if (reaped) await persistReapedBenches(execRoot, effects, operational);
  return 'stop';
}

function markSpentErrorBenchRetryBudget(tabId: string, record: BenchRecord, operational: OperationalState): boolean {
  if (record.retries < benchRetryBudget(record)) return false;
  if (record.reprobe === true && record.retryTerminal === undefined)
    operational.benched.set(tabId, { ...record, retryTerminal: 'retry-exhausted' });
  return true;
}

export function nextErrorBenchRetryDeadline(
  benched: ReadonlyMap<string, BenchRecord>,
  nowMs: number
): number | undefined {
  let earliest: number | undefined;
  for (const record of benched.values()) {
    if (
      record.kind !== 'error' ||
      !record.retryable ||
      record.retries >= benchRetryBudget(record) ||
      record.retryTerminal !== undefined
    )
      continue;
    const deadline = Math.max(nowMs, record.benchedAt + BENCH_RETRY_COOLDOWN_MS);
    if (earliest === undefined || deadline < earliest) earliest = deadline;
  }
  return earliest;
}

async function reapedBenchHolds(
  ...[tabId, record, roots, effects, operational, currentLabel]: [
    string,
    BenchRecord,
    { execRoot: string; controlRoot: string },
    Pick<HostEffects, 'fileExists' | 'writeTextAtomic'>,
    OperationalState,
    string?
  ]
): Promise<boolean> {
  // A reap's terminal verdict belongs to the label that refused to resolve, not to the tab: a tab
  // retargeted to a different label is a fresh reference and must not inherit the dead one's hold.
  const retargeted = currentLabel !== undefined && record.label !== undefined && currentLabel !== record.label;
  if (!retargeted && !(await reapedReferenceMaterialized(record, roots.controlRoot, effects))) return true;
  operational.benched.delete(tabId);
  await persistReapedBenches(roots.execRoot, effects, operational);
  return false;
}

export async function errorBenchHolds(
  ...[tabId, execRoot, effects, operational, currentLabel]: [
    string,
    string,
    Pick<HostEffects, 'execute' | 'fileExists' | 'now' | 'writeTextAtomic'>,
    OperationalState,
    string?
  ]
): Promise<boolean> {
  const record = operational.benched.get(tabId);
  if (record === undefined || record.kind !== 'error') return false;
  const controlHead = await readControlHead(execRoot, effects);
  if (record.reaped === true)
    return reapedBenchHolds(
      tabId,
      record,
      { execRoot, controlRoot: controlHead.root },
      effects,
      operational,
      currentLabel
    );
  const head = controlHead.head;
  if (head !== record.headAtBench) {
    // A dead lifecycle reference is re-resolved once, in case the head advance is the very commit
    // that seeded the issue. The attempt is remembered rather than forgotten with the record, so a
    // second identical refusal can reap it instead of re-resolving forever.
    if (record.recordReason === 'no-binding')
      operational.benched.set(tabId, { ...record, headAtBench: head, retries: record.retries + 1 });
    else operational.benched.delete(tabId);
    return false;
  }
  if (!record.retryable || markSpentErrorBenchRetryBudget(tabId, record, operational)) return true;
  const nowMs = Date.parse(effects.now());
  if (nowMs - record.benchedAt < BENCH_RETRY_COOLDOWN_MS) return true;
  operational.benched.set(tabId, { ...record, retries: record.retries + 1, benchedAt: nowMs });
  return false;
}

export async function benchPairInvariant(request: PairInvariantBenchRequest): Promise<'stop'> {
  const { context, error, execRoot, effects, operational } = request;
  const occurredAt = effects.now();
  const operation = operational.narration.failureSequence.then(async (): Promise<void> => {
    const reference = await persistDiagnosticsRecord(
      operational,
      effects,
      diagnosticsRecordFromPairInvariant(occurredAt, error, context)
    );
    emitOperationalNarration(operational, effects, context.label, {
      channel: 'warn',
      kind: 'bench',
      target: context.label,
      reason: renderPairInvariantNarrationReason(context, error, reference)
    });
  });
  operational.narration.failureSequence = operation.then(
    (): void => undefined,
    (): void => undefined
  );
  await operation;
  const headAtBench = (await readControlHead(execRoot, effects)).head;
  operational.benched.set(context.tabId, {
    key: pairInvariantBenchKey(context, error),
    recordReason: error.message,
    resume: context.resume,
    kind: 'error',
    headAtBench,
    retryable: false,
    benchedAt: Date.parse(occurredAt),
    retries: 0
  });
  return 'stop';
}

export function diagnosticsRecordFromPairInvariant(
  timestamp: string,
  error: Error,
  context: PairInvariantBenchContext
): PairInvariantDiagnosticsRecord {
  return {
    reference: 'pending',
    kind: 'pair-invariant',
    timestamp,
    narrationKind: 'bench',
    pair: context.label,
    tabId: context.tabId,
    target: context.target,
    boundary: context.boundary,
    errorName: error.name,
    errorMessage: error.message,
    errorStack: error.stack ?? null
  };
}
