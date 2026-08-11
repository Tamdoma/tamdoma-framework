#!/usr/bin/env bun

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
import type { AdoptedPair, BenchResumeFingerprint, PairFile } from './postcondition-policy';
import { pairRecordLocation } from './postcondition-policy';
import type { TemplateValidation } from './reducer-policy';
import { readControlHead } from './session-lock';

interface DeclaredPairIterationRequest {
  target: ActivePairTarget;
  pairPath: string;
  pairFile: PairFile;
  panes: readonly PaneListEntry[];
  layouts: ReadonlyMap<string, PaneLayoutObservation>;
  config: IssuesOrchestrator;
  validation: TemplateValidation;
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
      request.validation,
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
  operational.benched.set(tabId, {
    key,
    resume: { kind: 'pair-context', value: `error|${key}` },
    kind: 'error',
    headAtBench,
    // pair-evidence-absent reads live registry state that can blip for seconds (e.g. a claude
    // pane mid-clear has no registered agent_session); without the cooldown retry such a bench
    // holds until the control-root head moves, which on a quiet main is indefinite.
    retryable: error instanceof CommandExecutionError || reason === 'pair-evidence-absent',
    benchedAt: Date.parse(effects.now()),
    retries: prior !== undefined && prior.key === key ? prior.retries : 0
  });
  return 'stop';
}

export async function errorBenchHolds(
  tabId: string,
  execRoot: string,
  effects: Pick<HostEffects, 'execute' | 'now'>,
  operational: OperationalState
): Promise<boolean> {
  const record = operational.benched.get(tabId);
  if (record === undefined || record.kind !== 'error') return false;
  if ((await readControlHead(execRoot, effects)).head !== record.headAtBench) {
    operational.benched.delete(tabId);
    return false;
  }
  if (!record.retryable || record.retries >= 1) return true;
  if (Date.parse(effects.now()) - record.benchedAt < BENCH_RETRY_COOLDOWN_MS) return true;
  operational.benched.set(tabId, { ...record, retries: 1 });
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
