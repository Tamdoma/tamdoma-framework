#!/usr/bin/env bun

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { readConfig } from '../lifecycle';
import { discoverMergeQueueSummary, type MergeQueueSummary } from '../merge-drain';
import type { ReleaseLaunch } from './adoption-lock-policy';
import type { HostEffects } from './connector-contract';
import type { DiagnosticsRun } from './driver-model';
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
import { captureWatchSourceSnapshot } from './watch-sources';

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
    appendText: (filePath, content): Promise<void> => fs.promises.appendFile(filePath, content, 'utf8'),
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
      const temporaryPath = `${filePath}.pair-orchestrator-${process.pid}`;
      await fs.promises.writeFile(temporaryPath, content, 'utf8');
      await fs.promises.rename(temporaryPath, filePath);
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
    removeDirectory: (directory): Promise<void> => fs.promises.rm(directory, { recursive: true }),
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
    log: console.log,
    warn: console.warn
  };
}

export function spawnWatchWorker(request: WatchWorkerSpawnRequest): WatchWorkerSpawnResult {
  const child = spawnSync(request.command, [...request.argv], { cwd: request.cwd, stdio: request.stdio });
  if (child.error !== undefined)
    return { kind: 'launch-error', status: child.status, signal: child.signal, cause: child.error };
  if (child.status !== null) return { kind: 'status', status: child.status };
  return child.signal !== null
    ? { kind: 'signal', status: null, signal: child.signal }
    : { kind: 'null-status', status: null, signal: null };
}

export function createNodeWatchSupervisorEffects(): WatchSupervisorEffects {
  return { initializeDiagnosticsRun, spawnWatchWorker };
}
