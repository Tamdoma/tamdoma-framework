#!/usr/bin/env bun

import { renameAtomic } from '../atomic-rename';
import { runSpawnSync } from '../child-process';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { readConfig } from '../lifecycle';
import {
  MergeLockHeldError,
  createMergeLockOwner,
  createRepositoryDrainEffects,
  createSpawnHerdrConnector,
  discoverMergeQueueSummary,
  provisionDedicatedMerger,
  teardownIdleMergerHost,
  type HerdrConnector as DrainHerdrConnector,
  type MergeDrainEffects,
  type MergeQueueSummary,
  type MergerProvisionResult
} from '../merge-drain';
import { controlRootMergerTabs } from '../merge-drain/herdr-boundaries';
import { retryHerdr } from '../merge-drain/herdr-retry';
import { mergerOwnershipSnapshot, resolveMergerOwnership } from '../issue-master-liveness';
import type { ClaimantProcess } from '../issue-master/session-registry-model';
import { observeProcessTable } from '../issue-master/session-registry-process';
import type { ReleaseLaunch } from './adoption-lock-policy';
import type { DedicatedMergerOwnershipResult, HostEffects } from './connector-contract';
import type { DiagnosticsRun } from './driver-model';
import { appendHostDeathRecord } from './host-death-log';
import { resolveHerdrBinaryPath } from './connector-contract';
import {
  errnoCode,
  executeCommand,
  findTranscriptSource,
  initializeDiagnosticsRun,
  queryProcessStartedAt,
  resolveContextWindowSource,
  spawnReleaseProcess,
  subscribeControls
} from './node-runtime';
import type {
  WatchSupervisorEffects,
  WatchWorkerSpawnRequest,
  WatchWorkerSpawnResult
} from './reconciliation-contract';
import type { TranscriptSource } from './transcript-policy';
import { captureUncommittedSourcePaths, captureWatchSourceSnapshot } from './watch-sources';
import { createSupervisionTriggerSource } from './supervision-trigger-source';

function nodeTriggerSourceOpener(socketPath: string): HostEffects['openTriggerSource'] {
  return (filePaths, sourcePaths, refresh, warn) =>
    createSupervisionTriggerSource({
      socketPath,
      filePaths,
      sourcePaths,
      acceptFileChange: () => true,
      refresh,
      warn,
      connectionState: (state): void => {
        if (state !== 'connected')
          process.emitWarning(JSON.stringify({ kind: 'herdr-event-state', state, socketPath }));
      }
    });
}

export interface DedicatedMergerOwnershipRequest {
  readonly claimantProcesses: readonly ClaimantProcess[];
  readonly connector: DrainHerdrConnector;
  readonly controlRoot: string;
  readonly drainEffects: MergeDrainEffects;
  // True while a merge is staged or in flight. Only an active reconcile provisions a merger host;
  // an inactive one reconciles ownership and tears down a settled idle host instead (on-demand
  // merger: the host exists only while there is merge work).
  readonly provision: boolean;
  readonly timeoutMs: number;
  readonly workspaceId: string;
}

async function ownedMergerResolution(
  request: DedicatedMergerOwnershipRequest
): Promise<DedicatedMergerOwnershipResult> {
  if (!request.provision) {
    return { kind: await teardownIdleMergerHost(request.controlRoot, request.drainEffects, request.timeoutMs) };
  }
  const provisioned: MergerProvisionResult = await provisionDedicatedMerger(
    request.controlRoot,
    request.drainEffects,
    request.timeoutMs
  );
  return {
    kind: provisioned.kind === 'repaired' ? 'repaired' : 'healthy',
    merger: provisioned.merger
  };
}

async function closeStaleMergers(
  tabs: ReturnType<typeof controlRootMergerTabs>,
  request: DedicatedMergerOwnershipRequest
): Promise<void> {
  for (const tab of tabs) await retryHerdr(() => request.connector.closeTab(tab.tabId), request.drainEffects);
}

export async function reconcileDedicatedMergerOwnership(
  request: DedicatedMergerOwnershipRequest
): Promise<DedicatedMergerOwnershipResult> {
  let handle: ReturnType<MergeDrainEffects['acquire']>;
  try {
    handle = request.drainEffects.acquire(
      createMergeLockOwner(
        process.pid,
        new Date().toISOString(),
        request.controlRoot,
        `reconcile:${request.workspaceId}`,
        `reconcile:${request.workspaceId}`,
        randomUUID()
      )
    );
  } catch (error) {
    if (error instanceof MergeLockHeldError) return { kind: 'deferred' };
    throw error;
  }
  try {
    const snapshot = await retryHerdr(() => request.connector.snapshot(), request.drainEffects);
    const ownership = resolveMergerOwnership(request.controlRoot, mergerOwnershipSnapshot(snapshot), {
      claimantProcesses: request.claimantProcesses
    });
    const mergers = controlRootMergerTabs(snapshot, request.controlRoot);
    const stale =
      ownership.kind === 'owner' ? mergers.filter((tab) => tab.workspaceId !== ownership.workspaceId) : mergers;
    if (stale.some((tab) => tab.working)) return { kind: 'deferred' };
    await closeStaleMergers(stale, request);
    if (ownership.kind === 'no-owner') return { kind: stale.length === 0 ? 'not-owner' : 'retired' };
    if (ownership.workspaceId !== request.workspaceId) return { kind: stale.length === 0 ? 'not-owner' : 'retired' };
    return ownedMergerResolution(request);
  } finally {
    request.drainEffects.release(handle);
  }
}

function nodeDedicatedMergerOwnershipEffect(workspaceId: string): HostEffects['reconcileDedicatedMergerOwnership'] {
  return async (controlRoot, timeoutMs, provision) => {
    const connector = createSpawnHerdrConnector(resolveHerdrBinaryPath(process.env), undefined, workspaceId);
    const drainEffects = createRepositoryDrainEffects(controlRoot, connector, (warning) =>
      process.emitWarning(JSON.stringify(warning))
    );
    return reconcileDedicatedMergerOwnership({
      claimantProcesses: observeProcessTable().rows,
      connector,
      controlRoot,
      drainEffects,
      provision,
      timeoutMs,
      workspaceId
    });
  };
}

export function createNodeHostEffects(
  socketPath: string,
  execRoot: string,
  workspaceId: string,
  paneId: string
): HostEffects {
  return {
    execute: executeCommand,
    spawnRelease: (request): Promise<ReleaseLaunch> => spawnReleaseProcess(request),
    readText: (filePath): Promise<string> => fs.promises.readFile(filePath, 'utf8'),
    listDirectory: (directory): Promise<readonly string[]> => fs.promises.readdir(directory),
    readWatchSources: captureWatchSourceSnapshot,
    readUncommittedSourcePaths: (): Promise<readonly string[]> =>
      Promise.resolve().then(() => captureUncommittedSourcePaths()),
    appendText: async (filePath, content): Promise<void> => {
      await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
      await fs.promises.appendFile(filePath, content, 'utf8');
    },
    fileExists: (filePath): Promise<boolean> => Promise.resolve().then(() => fs.existsSync(filePath)),
    async createTextExclusive(filePath: string, content: string): Promise<boolean> {
      await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
      try {
        const handle = await fs.promises.open(filePath, 'wx');
        try {
          await handle.writeFile(content, 'utf8');
        } finally {
          await handle.close();
        }
        return true;
      } catch (error) {
        if (error instanceof Error && errnoCode(error) === 'EEXIST') return false;
        throw error;
      }
    },
    async writeTextAtomic(filePath: string, content: string): Promise<void> {
      await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
      // The unique suffix keeps concurrent writes to the same path in one process on distinct temp
      // files: a pid-only suffix let the first rename consume the shared temp and the second die
      // ENOENT — the 11:44Z reaped-references worker death.
      const temporaryPath = `${filePath}.pair-orchestrator-${process.pid}-${randomUUID()}`;
      await fs.promises.writeFile(temporaryPath, content, 'utf8');
      await renameAtomic(temporaryPath, filePath);
    },
    removeFile: (filePath): Promise<void> => fs.promises.rm(filePath),
    findTranscript: (runtime, sessionId): Promise<TranscriptSource | undefined> =>
      Promise.resolve().then(() => findTranscriptSource(os.homedir(), runtime, sessionId)),
    resolveContextWindow: (runtime, model, sessionId): Promise<number> =>
      Promise.resolve().then(() => resolveContextWindowSource(os.homedir(), runtime, model, sessionId)),
    readOrchestratorConfig: (execRoot): Promise<IssuesOrchestrator | undefined> =>
      Promise.resolve().then(() => readConfig(execRoot).orchestrator),
    discoverMergeQueueSummary: (controlRoot): Promise<MergeQueueSummary> =>
      Promise.resolve().then(() => discoverMergeQueueSummary(controlRoot, readConfig(controlRoot))),
    reconcileDedicatedMergerOwnership: nodeDedicatedMergerOwnershipEffect(workspaceId),
    initializeDiagnosticsRun: (diagnosticsRoot): DiagnosticsRun =>
      initializeDiagnosticsRun(diagnosticsRoot, workspaceId),
    async makeDirectoryExclusive(directory: string): Promise<boolean> {
      try {
        await fs.promises.mkdir(directory);
        return true;
      } catch (error) {
        if (error instanceof Error && errnoCode(error) === 'EEXIST') return false;
        throw error;
      }
    },
    removeDirectory: (directory): Promise<void> => fs.promises.rm(directory, { recursive: true, force: true }),
    processStartedAt: queryProcessStartedAt,
    sleep: (milliseconds): Promise<void> => new Promise((resolve) => setTimeout(resolve, milliseconds)),
    now: (): string => new Date().toISOString(),
    pid: process.pid,
    herdrBinPath: resolveHerdrBinaryPath(process.env),
    homeDirectory: os.homedir(),
    temporaryDirectory: os.tmpdir(),
    socketPath,
    workspaceId,
    paneId,
    execRoot,
    subscribeControls,
    openTriggerSource: nodeTriggerSourceOpener(socketPath),
    log: console.log,
    warn: console.warn
  };
}

// Worker stderr goes to a durable per-run file instead of the supervisor's own stderr: a detached
// supervisor has no pane, so inherited stderr evaporates exactly when a crashing worker needs it.
export function spawnWatchWorker(request: WatchWorkerSpawnRequest): WatchWorkerSpawnResult {
  fs.mkdirSync(path.dirname(request.stderrPath), { recursive: true });
  const stderrFd = fs.openSync(request.stderrPath, 'a');
  try {
    const child = runSpawnSync(request.command, [...request.argv], {
      cwd: request.cwd,
      stdio: [request.stdio, request.stdio, stderrFd]
    });
    if (child.error !== undefined)
      return { kind: 'launch-error', status: child.status, signal: child.signal, cause: child.error };
    if (child.status !== null) return { kind: 'status', status: child.status };
    return child.signal !== null
      ? { kind: 'signal', status: null, signal: child.signal }
      : { kind: 'null-status', status: null, signal: null };
  } finally {
    fs.closeSync(stderrFd);
  }
}

export function createNodeWatchSupervisorEffects(): WatchSupervisorEffects {
  return { initializeDiagnosticsRun, spawnWatchWorker, recordWorkerDeath: appendHostDeathRecord };
}
