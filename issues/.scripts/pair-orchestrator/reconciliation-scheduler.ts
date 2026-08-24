#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { readConfig, resolveControlRoot } from '../lifecycle';
import type { IssuesOrchestrator, OrchestratorMergeGate } from '../lifecycle';
import { notifyOnce } from './adoption-evidence';
import { ReleaseLaunchError } from './adoption-lock-policy';
import type { SessionSnapshot } from './command-boundaries';
import { BoundaryParseError, CommandExecutionError, OrchestratorRefusalError } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { emitCommandFailureNarration, flushFailureNarrationTail } from './connector-contract';
import { DiagnosticsOperationError, maxDiagnosticsReferenceNumber } from './diagnostics-boundaries';
import { emitNarration, summarizeCommandFailure } from './diagnostics-rendering';
import { PairIterationInvariantError } from './dispatch';
import type {
  CommandFailureNarrationContext,
  DiagnosticsState,
  DriverNarrationState,
  WatchDiagnosticsWorkerOptions
} from './driver-model';
import { MERGE_RELEASE_COMMAND, OPERATOR_RELEASE_NOTICE_TITLE } from './driver-model';
import { benchOnError, benchPairInvariant, errorBenchHolds } from './failure-recovery';
import type { PairIterationResult } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import { adoptPair } from './pair-adoption';
import type { DiscoveredPair, DiscoveryOutcome } from './pair-discovery';
import { discoverPairOutcomes, discoveryOutcomeIdentity, normalizeFilesystemPath } from './pair-discovery';
import { runPairIteration } from './pair-iteration';
import { reconcileImplementationFootprints } from './implementation-footprint-store';
import type { AdoptedPair } from './postcondition-policy';
import type { RepositoryReconciliationRequest } from './reconciliation-contract';
import {
  buildReleaseSpawnRequest,
  mergerAllowsRelease,
  mergeReleaseKey,
  renderOperatorReleaseNotice,
  runIteration
} from './reconciliation-contract';
import { consumePendingWakeToken, ordinaryWakeRequested, recordBlockCapReleases } from './session-lock';
import * as triggerSource from './supervision-trigger-source';

async function notifyWakeFailure(root: string, error: Error, connector: HerdrConnector): Promise<void> {
  if (!(
    error instanceof OrchestratorRefusalError ||
    error instanceof BoundaryParseError ||
    error instanceof CommandExecutionError
  ))
    throw error;
  await connector.notify('Pair wake failed', `${root}: ${error.message.slice(0, 300)}`);
}

function configuredMergeGate(config: IssuesOrchestrator): OrchestratorMergeGate {
  const gate = config.gates?.merge;
  if (gate === undefined)
    throw new BoundaryParseError(
      'config',
      'orchestrator.gates.merge',
      'enabled orchestrator is missing its merge gate'
    );
  return gate;
}

async function notifyOperatorRelease(
  request: RepositoryReconciliationRequest,
  summary: Awaited<ReturnType<HostEffects['discoverMergeQueueSummary']>>
): Promise<void> {
  request.operational.autoReleaseLaunchKey = null;
  await notifyOnce(request.operational, request.connector, request.effects, {
    key: mergeReleaseKey(request.options.execRoot, summary),
    title: OPERATOR_RELEASE_NOTICE_TITLE,
    body: renderOperatorReleaseNotice(summary),
    pair: 'merge-release',
    event: {
      channel: 'log',
      kind: 'gate',
      target: 'merge-release',
      reason: renderOperatorReleaseNotice(summary)
    }
  });
}

async function launchAutoRelease(
  request: RepositoryReconciliationRequest,
  summary: Awaited<ReturnType<HostEffects['discoverMergeQueueSummary']>>,
  launchKey: string
): Promise<void> {
  const spawnRequest = buildReleaseSpawnRequest(request.options.execRoot);
  try {
    const launch = await request.effects.spawnRelease(spawnRequest);
    request.operational.autoReleaseLaunchKey = launchKey;
    emitOperationalNarration(request.operational, request.effects, 'watch', {
      channel: 'log',
      kind: 'dispatch',
      target: 'merge-release',
      reason: `launched auto-drain pid=${launch.pid} target=${summary.eligibleIdentities[0]} depth=${summary.eligibleCount} command=${MERGE_RELEASE_COMMAND}`
    });
  } catch (error) {
    request.operational.autoReleaseLaunchKey = null;
    if (error instanceof ReleaseLaunchError) throw error;
    if (!(error instanceof Error)) throw error;
    throw new ReleaseLaunchError(request.options.execRoot, spawnRequest, summary, error);
  }
}

export async function reconcileMergeRelease(request: RepositoryReconciliationRequest): Promise<void> {
  const summary = await request.effects.discoverMergeQueueSummary(request.options.execRoot);
  const gate = configuredMergeGate(request.config);
  const launchKey = summary.eligibleCount === 0 ? null : mergeReleaseKey(request.options.execRoot, summary);
  if (request.operational.autoReleaseLaunchKey !== null && request.operational.autoReleaseLaunchKey !== launchKey) {
    request.operational.autoReleaseLaunchKey = null;
  }
  if (!(await mergerAllowsRelease(gate, request, summary))) return;
  if (summary.eligibleCount === 0) {
    request.operational.gateKeys.delete(OPERATOR_RELEASE_NOTICE_TITLE);
    return;
  }
  const eligibleLaunchKey = mergeReleaseKey(request.options.execRoot, summary);
  if (gate !== 'operator-release') request.operational.gateKeys.delete(OPERATOR_RELEASE_NOTICE_TITLE);
  if (gate === 'operator-release') {
    await notifyOperatorRelease(request, summary);
    return;
  }
  if (request.operational.autoReleaseLaunchKey === eligibleLaunchKey) return;
  await launchAutoRelease(request, summary, eligibleLaunchKey);
}

// A ghost footprint — a record whose lifecycle state is gone — must be retired by the live wake
// pass, not only by this composed entry: a WIP-guarded pass queued behind one waits for a release
// that can never happen. The registry lives on the real filesystem, so a root whose config is not
// on it (an in-memory harness root) has nothing to reconcile.
export function retireStaleImplementationFootprints(
  execRoot: string,
  operational: OperationalState,
  effects: HostEffects
): void {
  if (!fs.existsSync(path.join(execRoot, 'issues', 'config.yaml'))) return;
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const config = readConfig(controlRoot);
  for (const result of reconcileImplementationFootprints({ controlRoot, config })) {
    emitOperationalNarration(operational, effects, 'watch', {
      channel: 'log',
      kind: 'state',
      target: result.targetKey,
      reason: 'retired stale implementation footprint'
    });
  }
}

export async function reconcileRepositoryOnce(request: RepositoryReconciliationRequest): Promise<PairIterationResult> {
  const outcome = await runIteration(request);
  retireStaleImplementationFootprints(request.options.execRoot, request.operational, request.effects);
  await reconcileMergeRelease(request);
  return outcome;
}

export interface PairReconciliationScheduler {
  registry: Map<string, Promise<void>>;
  results: PairIterationResult[];
  fatal: Error[];
}

export function createPairReconciliationScheduler(): PairReconciliationScheduler {
  return { registry: new Map(), results: [], fatal: [] };
}

async function runScheduledAdoptedPair(
  request: RepositoryReconciliationRequest,
  pair: DiscoveredPair,
  adopted: AdoptedPair
): Promise<PairIterationResult> {
  if (adopted.released) return 'idle';
  try {
    return await runPairIteration(
      adopted,
      request.config,
      request.options,
      request.connector,
      request.effects,
      request.operational
    );
  } catch (error) {
    if (!(error instanceof PairIterationInvariantError)) throw error;
    return benchPairInvariant({
      context: {
        tabId: pair.tabId,
        label: pair.label,
        target: targetKey(adopted.target),
        boundary: 'schedulePairReconciliations',
        resume: error.resume
      },
      error: error.original,
      execRoot: request.options.execRoot,
      effects: request.effects,
      operational: request.operational
    });
  }
}

async function reconcileScheduledOutcome(
  request: RepositoryReconciliationRequest,
  outcome: DiscoveryOutcome
): Promise<PairIterationResult> {
  const discovered = discoveryOutcomeIdentity(outcome);
  if (
    await errorBenchHolds(
      discovered.tabId,
      request.options.execRoot,
      request.effects,
      request.operational,
      discovered.label
    )
  ) {
    return 'idle';
  }
  if (outcome.kind === 'refusal')
    return benchOnError(
      outcome.tabId,
      outcome.label,
      outcome.error,
      request.options.execRoot,
      request.connector,
      request.effects,
      request.operational
    );
  try {
    const adopted = await adoptPair(
      outcome.pair,
      request.config,
      request.options.execRoot,
      request.effects,
      request.operational
    );
    return await runScheduledAdoptedPair(request, outcome.pair, adopted);
  } catch (error) {
    if (error instanceof OrchestratorRefusalError || error instanceof CommandExecutionError)
      return benchOnError(
        outcome.pair.tabId,
        outcome.pair.label,
        error,
        request.options.execRoot,
        request.connector,
        request.effects,
        request.operational
      );
    if (error instanceof BoundaryParseError) {
      await notifyWakeFailure(request.options.execRoot, error, request.connector);
      return 'idle';
    }
    throw error;
  }
}

function trackPairReconciliation(
  tabId: string,
  reconciliation: Promise<PairIterationResult>,
  scheduler: PairReconciliationScheduler
): void {
  const tracked = reconciliation
    .then(
      (result) => {
        scheduler.results.push(result);
      },
      (error: unknown) => {
        scheduler.fatal.push(
          error instanceof Error ? error : new TypeError(`Pair reconciliation rejected with ${String(error)}`)
        );
      }
    )
    .finally(() => {
      scheduler.registry.delete(tabId);
    });
  scheduler.registry.set(tabId, tracked);
}

// Pairs advance independently: a discovered pair with no loop in flight starts one
// immediately, while a pair still reconciling is left alone. No cross-pair join exists
// between scheduling rounds, so a fast pair is never held behind a slow pair's settle.
export function schedulePairReconciliations(
  request: RepositoryReconciliationRequest & { readonly snapshot: SessionSnapshot },
  scheduler: PairReconciliationScheduler
): void {
  for (const outcome of discoverPairOutcomes(request.snapshot, request.options.execRoot, request.options.workspaceId)) {
    const tabId = outcome.kind === 'pair' ? outcome.pair.tabId : outcome.tabId;
    if (scheduler.registry.has(tabId)) continue;
    trackPairReconciliation(tabId, reconcileScheduledOutcome(request, outcome), scheduler);
  }
}

const REPOSITORY_RECONCILIATION_KEY = '<repository-iteration>';

// Declared-aware scheduling: snapshot discovery alone cannot see a claude+pi pair (the
// registry never reports a pi agent_session), so the wake path must run the composed
// runIteration lane — declared pair targets, declaration-driven binding, then automatic
// discovery with bound tabs excluded. One tracked iteration per root at a time; an
// iteration already in flight is left alone, matching the per-tab in-flight rule above.
export function scheduleRepositoryReconciliation(
  request: RepositoryReconciliationRequest & { readonly snapshot: SessionSnapshot },
  scheduler: PairReconciliationScheduler
): void {
  if (scheduler.registry.has(REPOSITORY_RECONCILIATION_KEY)) return;
  trackPairReconciliation(REPOSITORY_RECONCILIATION_KEY, runIteration(request), scheduler);
}

export async function drainPairReconciliations(scheduler: PairReconciliationScheduler): Promise<PairIterationResult> {
  while (scheduler.registry.size > 0) await Promise.all([...scheduler.registry.values()]);
  const [fatal] = scheduler.fatal;
  if (fatal !== undefined) throw fatal;
  const results = scheduler.results.splice(0);
  return results.includes('progress') ? 'progress' : results.includes('stop') ? 'stop' : 'idle';
}

export async function waitForReconciliationsOrWake(request: {
  lockDirectory: string;
  schedulers: Iterable<PairReconciliationScheduler>;
  effects: HostEffects;
  operational: OperationalState;
  triggers: triggerSource.SupervisionTriggerSource;
  settleDeadlineAtMs?: number;
}): Promise<'wake' | 'drained' | 'stale-settle'> {
  const { lockDirectory, schedulers, effects, operational } = request;
  for (;;) {
    const active = [...schedulers].flatMap((scheduler) => [...scheduler.registry.values()]);
    if (active.length === 0)
      return ordinaryWakeRequested(
        recordBlockCapReleases(operational, await consumePendingWakeToken(lockDirectory, effects))
      )
        ? 'wake'
        : 'drained';
    if (request.settleDeadlineAtMs !== undefined && Date.parse(effects.now()) >= request.settleDeadlineAtMs) {
      return 'stale-settle';
    }
    const deadline =
      request.settleDeadlineAtMs === undefined
        ? undefined
        : { atMs: request.settleDeadlineAtMs, kind: 'staleness-deadline' as const };
    const result = await triggerSource.raceSupervisionTrigger(active, request.triggers, deadline);
    if (result.kind === 'triggered') return triggerSource.triggeredWakeResult(result.trigger);
  }
}

export function readPauseFlag(pauseFilePath: string, effects: Pick<HostEffects, 'fileExists'>): Promise<boolean> {
  return Promise.resolve().then(() => {
    return effects.fileExists(pauseFilePath);
  });
}

export async function pauseWithFlag(
  pauseFilePath: string,
  effects: Pick<HostEffects, 'createTextExclusive' | 'now'>
): Promise<'paused' | 'already-paused'> {
  return (await effects.createTextExclusive(pauseFilePath, `paused ${effects.now()}\n`)) ? 'paused' : 'already-paused';
}

export async function resumeWithFlag(
  pauseFilePath: string,
  effects: Pick<HostEffects, 'fileExists' | 'removeFile'>
): Promise<'resumed' | 'already-running'> {
  if (!(await effects.fileExists(pauseFilePath))) return 'already-running';
  await effects.removeFile(pauseFilePath);
  return 'resumed';
}

export function createDriverNarrationState(
  diagnostics: DiagnosticsState = { kind: 'unavailable', run: null }
): DriverNarrationState {
  return { diagnostics, failureTails: new Map(), failureSequence: Promise.resolve(), repeats: new Map() };
}

export async function initializeWorkerDiagnosticsState(
  options: WatchDiagnosticsWorkerOptions,
  effects: Pick<HostEffects, 'readText'>
): Promise<DiagnosticsState> {
  if (!options.available) return { kind: 'unavailable', run: options.run };
  try {
    const nextReferenceNumber =
      maxDiagnosticsReferenceNumber(await effects.readText(options.run.filePath), options.run.filePath) + 1;
    return { kind: 'available', run: options.run, nextReferenceNumber };
  } catch (error) {
    if (error instanceof Error && (error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { kind: 'available', run: options.run, nextReferenceNumber: 1 };
    }
    if (error instanceof DiagnosticsOperationError) throw error;
    if (error instanceof Error)
      throw new DiagnosticsOperationError('parse active diagnostics file', options.run.filePath, error);
    throw error;
  }
}

export function flushAllFailureNarrationTails(
  state: OperationalState,
  effects: Pick<HostEffects, 'log' | 'warn'>
): void {
  [...state.narration.failureTails.keys()].forEach((pair) => flushFailureNarrationTail(state, effects, pair));
}

export function createOperationalState(
  diagnostics: DiagnosticsState = { kind: 'unavailable', run: null },
  narration: DriverNarrationState = createDriverNarrationState(diagnostics),
  shared: Pick<OperationalState, 'blockCapReleases' | 'blockCapRevocations' | 'passCounters'> = {
    blockCapReleases: new Map(),
    blockCapRevocations: new Set(),
    passCounters: { targetsEvaluated: 0, actionsAuthorized: 0, dispatchesMade: 0, suppressions: 0 }
  }
): OperationalState {
  return {
    paused: false,
    inFlight: new Map(),
    gateKeys: new Map(),
    outcomeCounters: new Map(),
    cFix: new Map(),
    blockCounters: new Map(),
    blockCapReleases: shared.blockCapReleases,
    blockCapRevocations: shared.blockCapRevocations,
    passCounters: shared.passCounters,
    benched: new Map(),
    noProgressDispatches: new Map(),
    pairFileWrites: new Map(),
    sessionCandidates: new Map(),
    paneRecoveries: new Map(),
    pendingClears: new Map(),
    stagedClears: new Map(),
    settledSemanticKeys: new Map(),
    paneModels: new Map(),
    operatorStalls: new Set(),
    pendingDeliveries: new Map(),
    autoReleaseLaunchKey: null,
    mergerHealth: { kind: 'unchecked' },
    narration
  };
}

export function initializeStandaloneNarration(
  execRoot: string,
  effects: Pick<HostEffects, 'initializeDiagnosticsRun' | 'log' | 'warn'>
): DriverNarrationState {
  const run = effects.initializeDiagnosticsRun(execRoot);
  const narration = createDriverNarrationState({ kind: 'available', run, nextReferenceNumber: 1 });
  emitNarration(effects, { channel: 'log', kind: 'driver', target: 'watch', reason: `diagnostics at ${run.filePath}` });
  return narration;
}

export function candidateControlRoots(
  snapshot: SessionSnapshot,
  execRoot: string,
  workspaceId: string
): readonly string[] {
  const byNormalized = new Map<string, string>();
  byNormalized.set(normalizeFilesystemPath(path.resolve(execRoot)), path.resolve(execRoot));
  for (const agent of snapshot.agents) {
    if (agent.workspaceId !== workspaceId) continue;
    const resolved = path.resolve(agent.cwd);
    byNormalized.set(normalizeFilesystemPath(resolved), resolved);
  }
  return [...byNormalized.values()].sort((left, right) =>
    normalizeFilesystemPath(left).localeCompare(normalizeFilesystemPath(right))
  );
}

export type ControlRootEligibility =
  { kind: 'eligible'; root: string; config: IssuesOrchestrator } | { kind: 'failure'; root: string; error: Error };

export async function eligibleControlRoots(
  snapshot: SessionSnapshot,
  execRoot: string,
  workspaceId: string,
  effects: HostEffects
): Promise<readonly ControlRootEligibility[]> {
  const entries: ControlRootEligibility[] = [];
  for (const root of candidateControlRoots(snapshot, execRoot, workspaceId)) {
    if (!(await effects.fileExists(path.join(root, 'issues', 'config.yaml')))) continue;
    try {
      const config = await effects.readOrchestratorConfig(root);
      if (config?.enabled === true) entries.push({ kind: 'eligible', root, config });
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      entries.push({ kind: 'failure', root, error });
    }
  }
  return entries;
}

export type WakePassFailureRequest = {
  root: string;
  error: OrchestratorRefusalError | BoundaryParseError | CommandExecutionError;
  operational: OperationalState;
  connector: HerdrConnector;
  effects: HostEffects;
};

export async function handleWakePassFailure(request: WakePassFailureRequest): Promise<void> {
  const commandFailure =
    request.error instanceof CommandExecutionError
      ? request.error
      : request.error instanceof OrchestratorRefusalError
        ? request.error.commandFailure
        : null;
  if (commandFailure === null) {
    await request.connector.notify('Pair wake failed', `${request.root}: ${request.error.message.slice(0, 300)}`);
    return;
  }
  const failureContext: CommandFailureNarrationContext = {
    channel: 'warn',
    kind: 'bench',
    target: 'watch',
    pair: 'watch',
    slot: null,
    action: `${commandFailure.request.args[0] ?? 'command'}:${commandFailure.request.args[1] ?? 'run'}`,
    subject: 'wake pass',
    disposition: 'root skipped'
  };
  await emitCommandFailureNarration(request.operational, request.effects, commandFailure, failureContext);
  await request.connector.notify(
    'Pair wake failed',
    `${request.root}: ${summarizeCommandFailure(commandFailure, failureContext)}`
  );
}
