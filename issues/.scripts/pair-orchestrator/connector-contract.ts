#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import type { HerdrAgent, MergeQueueSummary, MergerResolutionEvidence } from '../merge-drain';
import type {
  BlockCounterState,
  CFixCounter,
  DeliveredPendingStart,
  EndObservation,
  PromptSurface,
  ReleaseLaunch,
  ReleaseSpawnRequest,
  StartObservation,
  WatchControls
} from './adoption-lock-policy';
import type {
  AgentStatus,
  CommandRequest,
  PaneLayoutObservation,
  PaneListEntry,
  SessionSnapshot
} from './command-boundaries';
import type { AuthorizationGrantState } from './authorization-scope';
import { CommandExecutionError } from './command-boundaries';
import type { StagedDeliveryCompletion } from './delivery-contract';
import type { BootstrapActionId, ConfiguredPromptKey, DriveActionId } from './diagnostics-boundaries';
import { DiagnosticsOperationError, RawDeliveryAttemptError, UnsafePromptSurfaceError } from './diagnostics-boundaries';
import type { CommandResult } from './diagnostics-rendering';
import { emitNarration, renderFailureNarrationReason, summarizeCommandFailure } from './diagnostics-rendering';
import type {
  CommandDiagnosticsRecord,
  CommandFailureNarrationContext,
  CommandFailureNarrationTail,
  DiagnosticsRecord,
  DiagnosticsRun,
  DecisionOutcomeDiagnosticsRecord,
  DriverNarrationState,
  PassBoundaryCounts,
  RuntimeKind,
  Slot
} from './driver-model';
import { FAILURE_COALESCE_WINDOW_MS, RETRY_BACKOFF_MS } from './driver-model';
import type { PairPane } from './pair-discovery';
import type { BenchRecord, StartedDelivery } from './postcondition-policy';
import type { WatchSourceSnapshot } from './watch-source-model';
import type { DriveAction } from './reducer-model';
import type { PostconditionCapture, TranscriptSource } from './transcript-policy';
import type { HerdrEventWarning, SupervisionTriggerSource } from './supervision-trigger-source';

export interface HostEffects {
  execute(request: CommandRequest): Promise<CommandResult>;
  spawnRelease(request: ReleaseSpawnRequest): Promise<ReleaseLaunch>;
  readText(filePath: string): Promise<string>;
  listDirectory(directory: string): Promise<readonly string[]>;
  readWatchSources(): Promise<WatchSourceSnapshot>;
  readUncommittedSourcePaths(): Promise<readonly string[]>;
  appendText(filePath: string, content: string): Promise<void>;
  fileExists(filePath: string): Promise<boolean>;
  createTextExclusive(filePath: string, content: string): Promise<boolean>;
  writeTextAtomic(filePath: string, content: string): Promise<void>;
  removeFile(filePath: string): Promise<void>;
  findTranscript(runtime: RuntimeKind, sessionId: string): Promise<TranscriptSource | undefined>;
  resolveContextWindow(runtime: RuntimeKind, model: string, sessionId: string): Promise<number>;
  readOrchestratorConfig(execRoot: string): Promise<IssuesOrchestrator | undefined>;
  discoverMergeQueueSummary(controlRoot: string): Promise<MergeQueueSummary>;
  reconcileDedicatedMergerOwnership(
    controlRoot: string,
    timeoutMs: number,
    provision: boolean
  ): Promise<DedicatedMergerOwnershipResult>;
  initializeDiagnosticsRun(execRoot: string): DiagnosticsRun;
  makeDirectoryExclusive(directory: string): Promise<boolean>;
  removeDirectory(directory: string): Promise<void>;
  processStartedAt(pid: number): Promise<string | undefined>;
  sleep(milliseconds: number): Promise<void>;
  now(): string;
  pid: number;
  herdrBinPath: string;
  homeDirectory: string;
  temporaryDirectory: string;
  socketPath: string;
  workspaceId: string;
  paneId: string;
  execRoot: string;
  subscribeControls(controls: WatchControls): () => void;
  openTriggerSource(
    filePaths: readonly string[],
    sourcePaths: readonly string[],
    refresh: () => Promise<void>,
    warn: (record: HerdrEventWarning) => void
  ): SupervisionTriggerSource;
  log(message: string): void;
  warn(message: string): void;
}

export type DedicatedMergerOwnershipResult =
  | { readonly kind: 'healthy'; readonly merger: HerdrAgent }
  | { readonly kind: 'repaired'; readonly merger: HerdrAgent }
  | { readonly kind: 'retired' }
  | { readonly kind: 'deferred' }
  | { readonly kind: 'not-owner' }
  | { readonly kind: 'idle' };

// 'start' expects the runtime to begin a working turn; 'clear' expects no turn at all (claude
// rotates its session, pi resets context in place), so delivery must not wait for working.
export type PromptExpectation = 'start' | 'clear';

export interface PaneNarrationContext {
  pair: string;
  slot: Slot | null;
  target: string;
  action: string;
}

export function paneNarrationContext(pair: string, slot: Slot, action: string): PaneNarrationContext {
  return { pair, slot, target: `${pair}:${slot}`, action };
}

export interface SubmitPromptOptions {
  signal?: AbortSignal;
  narration?: PaneNarrationContext;
  expectation?: PromptExpectation;
}

export interface HerdrConnector {
  snapshot(signal?: AbortSignal, narration?: PaneNarrationContext): Promise<SessionSnapshot>;
  listPanes(): Promise<readonly PaneListEntry[]>;
  layout(paneId: string): Promise<PaneLayoutObservation>;
  readPane(paneId: string): Promise<string>;
  sendText(paneId: string, text: string): Promise<void>;
  sendKeys(paneId: string, keys: string): Promise<void>;
  waitForSettled(paneId: string, signal?: AbortSignal, narration?: PaneNarrationContext): Promise<AgentStatus>;
  submitPrompt(pane: PairPane, text: string, options?: SubmitPromptOptions): Promise<DeliveredPendingStart>;
  completeStagedDelivery(pane: PairPane): Promise<StagedDeliveryCompletion>;
  observeStart(
    pending: DeliveredPendingStart,
    signal?: AbortSignal,
    narration?: PaneNarrationContext
  ): Promise<StartObservation>;
  observeEnd(started: StartedDelivery, signal?: AbortSignal, narration?: PaneNarrationContext): Promise<EndObservation>;
  notify(title: string, body: string): Promise<void>;
}

export function resolveHerdrBinaryPath(env: NodeJS.ProcessEnv): string {
  const configured = env.HERDR_BIN_PATH;
  return configured === undefined || configured.trim().length === 0 ? 'herdr' : configured;
}

export async function retryReadOnlyHerdrCommand(
  ...[
    execute,
    request,
    effects,
    operational,
    narration = {
      pair: 'watch',
      slot: null,
      target: 'watch',
      action: `${request.args[0] ?? 'command'}:${request.args[1] ?? 'run'}`
    }
  ]: [
    HostEffects['execute'],
    CommandRequest,
    Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now' | 'sleep'>,
    OperationalState,
    PaneNarrationContext?
  ]
): Promise<CommandResult> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await execute(request);
    } catch (error) {
      if (!(error instanceof CommandExecutionError)) throw error;
      const decision = decideTransportRetry(attempt, error);
      if (decision.kind === 'raise') throw error;
      await emitCommandFailureNarration(operational, effects, error, {
        channel: 'warn',
        kind: 'retry',
        target: narration.target,
        pair: narration.pair,
        slot: narration.slot,
        action: narration.action,
        subject: narration.action,
        disposition: `retrying ${decision.nextAttempt}/${TRANSPORT_READ_RETRY_LIMIT} after ${decision.delayMs} ms`
      });
      await effects.sleep(decision.delayMs);
    }
  }
}

function nonSgrEscapeLength(tail: string): number {
  const other = /^(\[[0-9;?]*[ -/]*[@-~]|[@-~])/.exec(tail);
  return other === null ? 1 : other[0].length + 1;
}

function parseSgrCodes(parameters: string): readonly number[] {
  return parameters.length === 0 ? [0] : parameters.split(';').map((code) => Number(code));
}

function faintAfterSgrCodes(codes: readonly number[], initial: boolean): boolean {
  let faint = initial;
  for (let position = 0; position < codes.length; position += 1) {
    const code = codes[position];
    if (code === 0 || code === 22) faint = false;
    else if (code === 2) faint = true;
    else if (code === 38 || code === 48 || code === 58)
      position += codes[position + 1] === 2 ? 4 : codes[position + 1] === 5 ? 2 : 0;
  }
  return faint;
}

// Claude Code renders history-autosuggest ghost text in the composer with the SGR faint
// attribute (ESC[2m); genuinely staged operator or driver text never renders faint. An
// ANSI-formatted pane read therefore lets surface classification ignore suggestions that
// a plain-text read would misreport as staged composer input. Characters inside faint
// spans are dropped, every other escape sequence is stripped, and the remaining plain
// text is returned for the plain-text classifiers.
export function stripFaintGhostText(raw: string): string {
  const ESCAPE = '\u001b';
  let faint = false;
  let plain = '';
  let index = 0;
  while (index < raw.length) {
    if (raw[index] !== ESCAPE) {
      if (!faint) plain += raw[index];
      index += 1;
      continue;
    }
    const tail = raw.slice(index + 1);
    const sgr = /^\[([0-9;]*)m/.exec(tail);
    if (sgr === null) {
      index += nonSgrEscapeLength(tail);
      continue;
    }
    faint = faintAfterSgrCodes(parseSgrCodes(sgr[1]), faint);
    index += sgr[0].length + 1;
  }
  return plain;
}

// A composer divider is a run of at least ten divider characters, optionally carrying one
// space-delimited inline label (Claude Code embeds the tab label in the top divider).
export function isComposerDivider(line: string): boolean {
  const trimmed = line.trim();
  return (trimmed.match(/[─━═-]/g) ?? []).length >= 10 && /^[─━═-]+(?: [^─━═]+ [─━═-]+)?$/.test(trimmed);
}

export function composerBody(raw: string): string | undefined {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const dividers = lines.map((line, index) => (isComposerDivider(line) ? index : -1)).filter((index) => index >= 0);
  if (dividers.length < 2) return undefined;
  return lines
    .slice(dividers[dividers.length - 2] + 1, dividers[dividers.length - 1])
    .join('\n')
    .replace(/^\s*[❯>]\s?/, '')
    .trim();
}

// A registry-invisible agent (pi never reports an agent_session, so parseSnapshotAgent drops
// it) has no snapshot status; callers supply one read from the pane list instead.
export function classifyPromptSurface(
  snapshot: SessionSnapshot,
  paneId: string,
  paneText: string,
  registryInvisibleStatus?: AgentStatus
): PromptSurface {
  const status = snapshot.agents.find((agent) => agent.paneId === paneId)?.status ?? registryInvisibleStatus;
  if (status !== 'idle' && status !== 'done') return { kind: 'non-input', reason: 'unsettled-pane' };
  const body = composerBody(paneText);
  if (body === undefined) return { kind: 'non-input', reason: 'unrecognized-surface' };
  return body.length === 0 ? { kind: 'empty-input' } : { kind: 'occupied-input', body };
}

export interface BlockCapReleaseGrantState extends AuthorizationGrantState {
  permitsNextAction?: true;
}

export interface OperationalState {
  paused: boolean;
  inFlight: Map<string, InFlightDescriptor>;
  gateKeys: Map<string, string>;
  outcomeCounters: Map<string, OutcomeCounter>;
  cFix: Map<string, CFixCounter>;
  blockCounters: Map<string, BlockCounterState>;
  // The live operator grants, keyed by control root and target. A grant stays until its scope ends
  // it, so the map records what was granted rather than only that something was.
  blockCapReleases: Map<string, BlockCapReleaseGrantState>;
  blockCapRevocations: Set<string>;
  passCounters: PassBoundaryCounts;
  benched: Map<string, BenchRecord>;
  // Target key -> how many times the driver has dispatched a step at one unmet postcondition
  // surface. One entry per target: a surface the step moves retires the count with it.
  noProgressDispatches: Map<string, { surfaceKey: string; count: number }>;
  pairFileWrites: Map<string, Promise<void>>;
  autoReleaseLaunchKey: string | null;
  mergerHealth: MergerHealth;
  sessionCandidates: Map<string, { sessionId: string; observations: number }>;
  // Pane-recovery corroboration and budget memory, keyed `${pairFilePath}|${paneId}`. A pi pane is
  // relaunched only on the second consecutive pass observing it agent-dead, and `relaunches` caps
  // the attempts per host run so a pane that dies on arrival cannot be relaunched forever.
  paneRecoveries: Map<string, { observations: number; relaunches: number }>;
  pendingClears: Map<string, string>;
  // Pane id -> the normalized reset-context command the driver submitted and has not yet seen
  // acknowledged. A composer still holding exactly that text is the driver's own unacknowledged
  // submission, not foreign operator input, so prompt-surface preparation may reclaim it.
  stagedClears: Map<string, string>;
  // In-flight endpoint key -> the semantic key of the last dispatch that pane settled, so the
  // execution policy's `contextBoundaryAfter` can be honoured before the pane's next prompt.
  settledSemanticKeys: Map<string, ConfiguredPromptKey>;
  // In-flight endpoint key -> the `model|effort` state this driver run last switched that pane to.
  // A pane the driver has no memory of is switched again rather than assumed: the cost is one extra
  // switch command per pane per run, and the alternative is a pass silently running on whatever the
  // pane happened to be left on.
  paneModels: Map<string, string>;
  // Target-and-slot keys of the panes that have sat at an operator-gated stall since their last
  // dispatch, so the pane that resumes one resumes from a reset context instead of a transcript the
  // operator's decision has already superseded.
  operatorStalls: Set<string>;
  pendingDeliveries: Map<string, PendingDelivery>;
  narration: DriverNarrationState;
}

export type MergerHealth =
  | { kind: 'unchecked' }
  | { kind: DedicatedMergerOwnershipResult['kind']; checkedAtMs: number }
  | { kind: 'failed'; checkedAtMs: number; reason: MergerResolutionEvidence };

export interface OutcomeCounter {
  identity: string;
  count: number;
  lastEmittedCount: number;
}

export interface PendingDelivery {
  key: string;
  action: DriveAction;
  sessionId: string;
  beforeTurnSequence: number;
  before: PostconditionCapture;
}

export interface InFlightDescriptor {
  key: string;
  deliveryId: string;
  tabId: string;
  label: string;
  slot: Slot;
  paneId: string;
  sessionId: string;
  actionId: DriveActionId | BootstrapActionId;
  blockId?: string;
  promptHead: string;
  submittedAt: string;
  phase: 'submitting' | 'pending-start' | 'started' | 'settling';
  attempt: number;
}

export function flushFailureNarrationTail(
  state: OperationalState,
  effects: Pick<HostEffects, 'log' | 'warn'>,
  pair: string
): void {
  const tail = state.narration.failureTails.get(pair);
  if (tail === undefined) return;
  if (tail.count > tail.displayedCount) {
    emitNarration(effects, {
      channel: tail.context.channel,
      kind: tail.context.kind,
      target: tail.context.target,
      reason: renderFailureNarrationReason(
        tail.summary,
        tail.count - tail.displayedCount,
        tail.firstUndisplayedReference ?? tail.latestReference,
        tail.latestReference
      )
    });
  }
  state.narration.failureTails.delete(pair);
}

export function diagnosticsRecordFromFailure(
  timestamp: string,
  error: CommandExecutionError,
  context: CommandFailureNarrationContext
): CommandDiagnosticsRecord {
  return {
    reference: 'pending',
    timestamp,
    narrationKind: context.kind,
    pair: context.pair,
    slot: context.slot,
    action: context.action,
    argv: [error.request.command, ...error.request.args],
    cwd: error.request.cwd,
    timeoutMs: error.request.timeoutMs,
    failureClass: error.failureClass,
    exitStatus: error.exitStatus,
    stdout: error.stdout,
    stderr: error.stderr
  };
}

type DiagnosticsAppendResult =
  { kind: 'persisted'; reference: string } | { kind: 'disabled' } | { kind: 'failed'; path: string; cause: Error };

async function appendDiagnosticsRecord(
  state: OperationalState,
  effects: Pick<HostEffects, 'appendText' | 'log' | 'warn'>,
  record: DiagnosticsRecord
): Promise<DiagnosticsAppendResult> {
  const diagnostics = state.narration.diagnostics;
  if (diagnostics.kind === 'unavailable') return { kind: 'disabled' };
  const reference = `d${diagnostics.nextReferenceNumber}`;
  const persistedRecord: DiagnosticsRecord = { ...record, reference };
  try {
    await effects.appendText(diagnostics.run.filePath, `${JSON.stringify(persistedRecord)}\n`);
    state.narration.diagnostics = { ...diagnostics, nextReferenceNumber: diagnostics.nextReferenceNumber + 1 };
    return { kind: 'persisted', reference };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    state.narration.diagnostics = { kind: 'unavailable', run: diagnostics.run };
    emitNarration(effects, {
      channel: 'warn',
      kind: 'driver',
      target: 'watch',
      reason: `diagnostics append failed at ${diagnostics.run.filePath}; diag=unavailable`
    });
    return { kind: 'failed', path: diagnostics.run.filePath, cause: error };
  }
}

export async function persistDiagnosticsRecord(
  state: OperationalState,
  effects: Pick<HostEffects, 'appendText' | 'log' | 'warn'>,
  record: DiagnosticsRecord
): Promise<string> {
  const result = await appendDiagnosticsRecord(state, effects, record);
  return result.kind === 'persisted' ? result.reference : 'unavailable';
}

export async function persistRequiredOutcome(
  state: OperationalState,
  effects: Pick<HostEffects, 'appendText' | 'log' | 'warn'>,
  record: DecisionOutcomeDiagnosticsRecord
): Promise<void> {
  return persistRequiredDiagnosticsRecord(state, effects, record);
}

export async function persistRequiredDiagnosticsRecord(
  state: OperationalState,
  effects: Pick<HostEffects, 'appendText' | 'log' | 'warn'>,
  record: DiagnosticsRecord
): Promise<void> {
  const result = await appendDiagnosticsRecord(state, effects, record);
  if (result.kind !== 'failed') return;
  throw new DiagnosticsOperationError('append required outcome', result.path, result.cause);
}

export function emitCommandFailureNarration(
  state: OperationalState,
  effects: Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now'>,
  error: CommandExecutionError,
  context: CommandFailureNarrationContext
): Promise<void> {
  return Promise.resolve().then(() => {
    const occurredAt = effects.now();
    const operation = state.narration.failureSequence.then(async (): Promise<void> => {
      const summary = summarizeCommandFailure(error, context);
      const reference = await persistDiagnosticsRecord(
        state,
        effects,
        diagnosticsRecordFromFailure(occurredAt, error, context)
      );
      const tail = state.narration.failureTails.get(context.pair);
      const nowMs = Date.parse(occurredAt);
      if (tail !== undefined && (tail.context.action !== context.action || tail.failureClass !== error.failureClass)) {
        flushFailureNarrationTail(state, effects, context.pair);
      }
      const current = state.narration.failureTails.get(context.pair);
      if (current === undefined) {
        emitNarration(effects, {
          channel: context.channel,
          kind: context.kind,
          target: context.target,
          reason: renderFailureNarrationReason(summary, 1, reference, reference)
        });
        state.narration.failureTails.set(context.pair, {
          context,
          failureClass: error.failureClass,
          summary,
          count: 1,
          displayedCount: 1,
          firstReference: reference,
          firstUndisplayedReference: null,
          latestReference: reference,
          lastDisplayAtMs: nowMs
        });
        return;
      }
      const nextTail: CommandFailureNarrationTail = {
        ...current,
        context,
        summary,
        count: current.count + 1,
        firstUndisplayedReference: current.firstUndisplayedReference ?? reference,
        latestReference: reference
      };
      if (nowMs - current.lastDisplayAtMs >= FAILURE_COALESCE_WINDOW_MS) {
        emitNarration(effects, {
          channel: context.channel,
          kind: context.kind,
          target: context.target,
          reason: renderFailureNarrationReason(
            summary,
            nextTail.count,
            nextTail.firstReference,
            nextTail.latestReference
          )
        });
        state.narration.failureTails.set(context.pair, {
          ...nextTail,
          displayedCount: nextTail.count,
          firstUndisplayedReference: null,
          lastDisplayAtMs: nowMs
        });
        return;
      }
      state.narration.failureTails.set(context.pair, nextTail);
    });
    state.narration.failureSequence = operation.then(
      (): void => undefined,
      (): void => undefined
    );
    return operation;
  });
}

// A pane streaming gate output keeps failing the 10 s read window for as long as it streams, so one
// immediate retry lands inside the same burst and benches a healthy lane. The retry is bounded and
// paced instead: the same read verbs, several attempts, a widening wait between them.
export const TRANSPORT_READ_RETRY_LIMIT = 3;

export type TransportRetryDecision = { kind: 'retry'; nextAttempt: number; delayMs: number } | { kind: 'raise' };

export function isHerdrTransportCommand(command: string): boolean {
  const configured = resolveHerdrBinaryPath(process.env);
  const base = path.basename(command).toLowerCase();
  return command === configured || base === 'herdr' || base === 'herdr.exe';
}

export function isRetryableHerdrRead(request: CommandRequest): boolean {
  const [group, verb] = request.args;
  return (
    (group === 'api' && verb === 'snapshot') ||
    (group === 'agent' && verb === 'wait') ||
    (group === 'pane' && verb === 'read') ||
    (group === 'notification' && verb === 'show')
  );
}

export function decideTransportRetry(attempt: number, error: CommandExecutionError): TransportRetryDecision {
  if (error instanceof RawDeliveryAttemptError || error instanceof UnsafePromptSurfaceError) return { kind: 'raise' };
  const herdrTransport =
    isHerdrTransportCommand(error.request.command) && (error.exitStatus === null || error.exitStatus !== 0);
  return attempt < TRANSPORT_READ_RETRY_LIMIT && herdrTransport && isRetryableHerdrRead(error.request)
    ? { kind: 'retry', nextAttempt: attempt + 1, delayMs: RETRY_BACKOFF_MS * (attempt + 1) }
    : { kind: 'raise' };
}
