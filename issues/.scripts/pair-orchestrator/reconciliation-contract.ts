#!/usr/bin/env bun

import type { IssuesOrchestrator, OrchestratorMergeGate } from '../lifecycle';
import { MergerResolutionError } from '../merge-drain';
import type { MergeQueueSummary } from '../merge-drain';
import type { ReleaseSpawnRequest } from './adoption-lock-policy';
import { runAutomaticAdoption } from './automatic-adoption';
import type { SessionSnapshot } from './command-boundaries';
import { CommandExecutionError } from './command-boundaries';
import type {
  DedicatedMergerOwnershipResult,
  HerdrConnector,
  HostEffects,
  OperationalState
} from './connector-contract';
import { emitCommandFailureNarration } from './connector-contract';
import { deliveryActionIdentity } from './delivery-context';
import { runDeclaredPairBinding } from './declared-pair-binding';
import { runDeclaredPairTargets } from './declared-reconciliation';
import type { DiagnosticsRun, WatchDiagnosticsWorkerOptions } from './driver-model';
import type { HostDeathRecord } from './host-death-log';
import { MERGE_RELEASE_COMMAND, MERGE_RELEASE_SCRIPT_PATH } from './driver-model';
import type { PairIterationResult, ReconciliationOptions, WatchHostOptions } from './iteration-context';
import { combinePairIterationResults } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import { normalizeFilesystemPath } from './pair-discovery';
import type { AdoptedPair } from './postcondition-policy';
import type { DriveAction } from './reducer-model';
import { readActivePairTargets } from './session-lock';
import type { PostconditionCapture } from './transcript-policy';
import { actionArtifactFingerprint } from './transcript-policy';

export { runAutomaticAdoption } from './automatic-adoption';
export { runDeclaredPairTargets } from './declared-reconciliation';
export type { WatchSourceFile, WatchSourceSnapshot } from './watch-source-model';

export function buildReleaseSpawnRequest(controlRoot: string): ReleaseSpawnRequest {
  return { command: 'bun', args: [MERGE_RELEASE_SCRIPT_PATH, 'release'], cwd: controlRoot };
}

export function mergeReleaseKey(controlRoot: string, summary: MergeQueueSummary): string {
  return `${normalizeFilesystemPath(controlRoot)}|${summary.signature}`;
}

export function renderOperatorReleaseNotice(summary: MergeQueueSummary): string {
  return `Target ${summary.eligibleIdentities[0]}; queue depth ${summary.eligibleCount}. Run ${MERGE_RELEASE_COMMAND}`;
}

const MERGER_HEALTH_INTERVAL_MS = 30_000;
const MERGER_HEALTH_TIMEOUT_MS = 10_000;

function mergerResultNarrationReason(
  result: DedicatedMergerOwnershipResult,
  previousKind: OperationalState['mergerHealth']['kind']
): string | null {
  if (result.kind === 'retired' || result.kind === 'not-owner') return result.kind;
  if (result.kind === 'idle') return previousKind === 'idle' ? null : 'idle merger host torn down or absent';
  if (result.kind === 'deferred' || (result.kind !== 'repaired' && previousKind !== 'failed')) return null;
  return `${result.kind} pane=${result.merger.paneId}`;
}

function recordMergerResult(
  request: RepositoryReconciliationRequest,
  result: DedicatedMergerOwnershipResult,
  checkedAtMs: number
): void {
  const previous = request.operational.mergerHealth;
  request.operational.mergerHealth = { kind: result.kind, checkedAtMs };
  const reason = mergerResultNarrationReason(result, previous.kind);
  if (reason === null) return;
  emitOperationalNarration(request.operational, request.effects, 'merger-health', {
    channel: 'log',
    kind: 'state',
    target: 'merger-health',
    reason
  });
}

async function reconcileMergerHealth(
  request: RepositoryReconciliationRequest,
  summary: MergeQueueSummary
): Promise<DedicatedMergerOwnershipResult['kind']> {
  const checkedAtMs = Date.parse(request.effects.now());
  const previous = request.operational.mergerHealth;
  if (
    summary.eligibleCount === 0 &&
    previous.kind !== 'unchecked' &&
    checkedAtMs - previous.checkedAtMs < MERGER_HEALTH_INTERVAL_MS
  )
    return 'healthy';
  try {
    const result = await request.effects.reconcileDedicatedMergerOwnership(
      request.options.execRoot,
      MERGER_HEALTH_TIMEOUT_MS,
      summary.eligibleCount > 0
    );
    recordMergerResult(request, result, checkedAtMs);
    return result.kind;
  } catch (error) {
    if (!(error instanceof MergerResolutionError)) throw error;
    request.operational.mergerHealth = { kind: 'failed', checkedAtMs, reason: error.evidence };
    emitOperationalNarration(request.operational, request.effects, 'merger-health', {
      channel: 'warn',
      kind: 'state',
      target: 'merger-health',
      reason: `failed ${JSON.stringify(error.evidence)}`
    });
    return 'deferred';
  }
}

export async function mergerAllowsRelease(
  gate: OrchestratorMergeGate,
  request: RepositoryReconciliationRequest,
  summary: MergeQueueSummary
): Promise<boolean> {
  if (gate !== 'auto-drain') return true;
  const merger = await reconcileMergerHealth(request, summary);
  return merger === 'healthy' || merger === 'repaired';
}

export interface WatchWorkerOptions extends WatchHostOptions {
  diagnostics: WatchDiagnosticsWorkerOptions;
}

export type WatchHostOutcome =
  'completed' | 'handover-retired' | 'reload' | 'reload-diagnostics-unavailable' | 'stale-settle';

export interface WatchWorkerSpawnRequest {
  command: string;
  argv: readonly string[];
  cwd: string;
  stdio: 'inherit';
  stderrPath: string;
}

export type WatchWorkerSpawnResult =
  | { kind: 'status'; status: number }
  | { kind: 'signal'; status: null; signal: NodeJS.Signals }
  | { kind: 'null-status'; status: null; signal: null }
  | { kind: 'launch-error'; status: number | null; signal: NodeJS.Signals | null; cause: Error };

export interface WatchSupervisorEffects {
  initializeDiagnosticsRun(execRoot: string, workspaceId: string): DiagnosticsRun;
  spawnWatchWorker(request: WatchWorkerSpawnRequest): WatchWorkerSpawnResult;
  recordWorkerDeath(execRoot: string, record: HostDeathRecord): void;
}

export class WatchWorkerLaunchError extends Error {
  readonly request: WatchWorkerSpawnRequest;
  readonly status: number | null;
  readonly signal: NodeJS.Signals | null;
  override readonly cause: Error;

  constructor(request: WatchWorkerSpawnRequest, result: Extract<WatchWorkerSpawnResult, { kind: 'launch-error' }>) {
    super(
      `Watch worker launch failed: ${JSON.stringify({ command: request.command, argv: request.argv, cwd: request.cwd, stdio: request.stdio, status: result.status, signal: result.signal, cause: result.cause.message })}`
    );
    this.name = 'WatchWorkerLaunchError';
    this.request = request;
    this.status = result.status;
    this.signal = result.signal;
    this.cause = result.cause;
  }
}

export function deliveryFingerprint(capture: PostconditionCapture, action: DriveAction): string {
  return [
    capture.phase,
    capture.status.next_step,
    deliveryActionIdentity(action),
    actionArtifactFingerprint(action, capture.artifacts)
  ].join('|');
}

export function pendingDeliveryKey(request: {
  adopted: AdoptedPair;
  action: DriveAction;
  sessionId: string;
  before: PostconditionCapture;
}): string {
  return `${targetKey(request.adopted.target)}|${deliveryActionIdentity(request.action)}|${request.action.slot}|${request.sessionId}|${deliveryFingerprint(request.before, request.action)}`;
}

async function runDeclaredAndAutomatic(
  request: RepositoryReconciliationRequest,
  activeTargets: Awaited<ReturnType<typeof readActivePairTargets>>
): Promise<PairIterationResult> {
  const declared = await runDeclaredPairTargets({ ...request, targets: activeTargets });
  if (!declared.automaticDiscoveryRequired) return declared.result;
  try {
    const snapshot = request.snapshot ?? (await request.connector.snapshot());
    const binding = await runDeclaredPairBinding({
      entries: declared.bindable,
      tabs: snapshot.tabs.filter((tab) => tab.workspaceId === request.options.workspaceId),
      panes: declared.panes,
      connector: request.connector,
      effects: request.effects,
      operational: request.operational
    });
    const adopted = await runAutomaticAdoption({
      ...request,
      snapshot,
      excludedTabIds: new Set([...declared.boundTabIds, ...binding.boundTabIds])
    });
    return combinePairIterationResults([declared.result, binding.result, adopted]);
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    await emitCommandFailureNarration(request.operational, request.effects, error, {
      channel: 'warn',
      kind: 'bench',
      target: 'watch',
      pair: 'watch',
      slot: null,
      action: `${error.request.args[0] ?? 'command'}:${error.request.args[1] ?? 'run'}`,
      subject: 'registry snapshot',
      disposition: 'legacy unbound records remain held'
    });
    return declared.result;
  }
}

export async function runIteration(request: RepositoryReconciliationRequest): Promise<PairIterationResult> {
  const activeTargets = await readActivePairTargets(request.options.execRoot, request.effects);
  if (activeTargets.length > 0) return runDeclaredAndAutomatic(request, activeTargets);
  return runAutomaticAdoption({
    ...request,
    snapshot: request.snapshot ?? (await request.connector.snapshot()),
    excludedTabIds: new Set()
  });
}

export interface RepositoryReconciliationRequest {
  config: IssuesOrchestrator;
  options: ReconciliationOptions;
  connector: HerdrConnector;
  effects: HostEffects;
  operational: OperationalState;
  snapshot?: SessionSnapshot;
}
