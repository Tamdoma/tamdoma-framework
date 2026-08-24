#!/usr/bin/env bun

import { processIsLive, runSpawn, runSpawnSync } from '../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type {
  ReleaseLaunch,
  ReleaseSpawnRequest,
  SessionLockEvidence,
  SessionLockEvidenceInputs,
  WatchControls
} from './adoption-lock-policy';
import type { CommandRequest } from './command-boundaries';
import {
  BoundaryParseError,
  CommandExecutionError,
  asArray,
  asNumber,
  asObject,
  optional,
  parseJson,
  refuse,
  required
} from './command-boundaries';
import type { HostEffects } from './connector-contract';
import { resolveSessionLockEvidence } from './adoption-lock-policy';
import { CommandAbortedError, DiagnosticsOperationError } from './diagnostics-boundaries';
import type { CommandResult } from './diagnostics-rendering';
import {
  diagnosticsRunCandidateFromFilePath,
  diagnosticsRunDirectory,
  diagnosticsRunFileName,
  diagnosticsRunIdFromNow,
  emitNarration
} from './diagnostics-rendering';
import type { DiagnosticsDirectoryEntry, DiagnosticsRun, DiagnosticsRunFilesystem, RuntimeKind } from './driver-model';
import {
  DIAGNOSTICS_RUN_FILE_LIMIT,
  DIAGNOSTICS_RUN_FILE_PATTERN,
  LIFECYCLE_TIMEOUT_MS,
  WATCH_RELOAD_DIAGNOSTICS_UNAVAILABLE_EXIT_CODE,
  WATCH_RELOAD_EXIT_CODE
} from './driver-model';
import { normalizeFilesystemPath } from './pair-discovery';
import type { WatchHostOutcome, WatchWorkerOptions } from './reconciliation-contract';
import { SessionLockRefusalError } from './session-lock';
import type { TranscriptSource } from './transcript-policy';
import { runWatchHost } from './watch-supervisor';

export async function runWatchWorker(options: WatchWorkerOptions, effects: HostEffects): Promise<number> {
  let outcome: WatchHostOutcome;
  try {
    outcome = await runWatchHost(options, effects);
  } catch (error) {
    // A refused duplicate launch is success evidence against a live owner, not a failure — but the
    // supervisor reads the zero exit as clean, so this is the only place the yield gets narrated.
    if (!(error instanceof SessionLockRefusalError)) throw error;
    emitNarration(effects, {
      channel: 'log',
      kind: 'driver',
      target: 'watch',
      reason: `contended exit: live ${error.owner.pairHostKind ?? 'unattributed'} host pid ${error.owner.pid} owns the session lock`
    });
    effects.warn(error.message);
    return 0;
  }
  return outcome === 'reload'
    ? WATCH_RELOAD_EXIT_CODE
    : outcome === 'reload-diagnostics-unavailable'
      ? WATCH_RELOAD_DIAGNOSTICS_UNAVAILABLE_EXIT_CODE
      : 0;
}

export function errnoCode(error: Error): string | undefined {
  return (error as NodeJS.ErrnoException).code;
}

export function executeCommand(request: CommandRequest): Promise<CommandResult> {
  return Promise.resolve().then(() => {
    return new Promise((resolve, reject) => {
      if (request.signal?.aborted) {
        reject(new CommandAbortedError(request, '', ''));
        return;
      }
      const child = runSpawn(request.command, [...request.args], {
        cwd: request.cwd,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true
      });
      let stdout = '';
      let stderr = '';
      let timedOut = false;
      let aborted = false;
      let settled = false;
      child.stdout.setEncoding('utf8');
      child.stderr.setEncoding('utf8');
      child.stdout.on('data', (chunk: string) => {
        stdout += chunk;
      });
      child.stderr.on('data', (chunk: string) => {
        stderr += chunk;
      });
      const onAbort = (): void => {
        aborted = true;
        child.kill();
      };
      if (request.signal !== undefined) request.signal.addEventListener('abort', onAbort, { once: true });
      const finish = (result: () => void): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (request.signal !== undefined) request.signal.removeEventListener('abort', onAbort);
        result();
      };
      const timer = setTimeout(() => {
        timedOut = true;
        child.kill();
      }, request.timeoutMs);
      child.once('error', (error: Error) => {
        finish(() => {
          reject(
            aborted
              ? new CommandAbortedError(request, stdout, stderr)
              : new CommandExecutionError(
                  request,
                  'spawn',
                  null,
                  stdout,
                  stderr,
                  `Command spawn failed: ${error.message}`
                )
          );
        });
      });
      child.once('close', (code: number | null) => {
        finish(() => {
          if (aborted) {
            reject(new CommandAbortedError(request, stdout, stderr));
          } else if (timedOut) {
            reject(new CommandExecutionError(request, 'timeout', code, stdout, stderr, 'Command timed out'));
          } else if (code !== 0) {
            reject(new CommandExecutionError(request, 'nonzero-exit', code, stdout, stderr, 'Command failed'));
          } else {
            resolve({ exitStatus: code, stdout, stderr });
          }
        });
      });
    });
  });
}

export interface ReleaseChild {
  pid?: number;
  once(event: 'spawn', listener: () => void): ReleaseChild;
  once(event: 'error', listener: (error: Error) => void): ReleaseChild;
  unref(): void;
}

export interface ReleaseSpawnOptions {
  cwd: string;
  detached: true;
  windowsHide: true;
  stdio: readonly ['ignore', 'inherit', 'inherit'];
}

export type ReleaseSpawner = (command: string, args: readonly string[], options: ReleaseSpawnOptions) => ReleaseChild;

function spawnReleaseChild(command: string, args: readonly string[], options: ReleaseSpawnOptions): ReleaseChild {
  return runSpawn(command, [...args], {
    cwd: options.cwd,
    detached: options.detached,
    windowsHide: options.windowsHide,
    stdio: [...options.stdio]
  });
}

export function spawnReleaseProcess(
  request: ReleaseSpawnRequest,
  spawnChild: ReleaseSpawner = spawnReleaseChild
): Promise<ReleaseLaunch> {
  return new Promise((resolve, reject) => {
    const child = spawnChild(request.command, request.args, {
      cwd: request.cwd,
      detached: true,
      windowsHide: true,
      stdio: ['ignore', 'inherit', 'inherit']
    });
    child.once('error', (error: Error) => reject(error));
    child.once('spawn', () => {
      if (child.pid === undefined) {
        reject(new Error('spawn event fired without a pid'));
        return;
      }
      child.unref();
      resolve({ pid: child.pid });
    });
  });
}

// Single platform matrix for process creation time. Both the driver's lock-liveness check and the
// observer's detection read it, so the win32 branch renders ISO-8601: the locale-formatted default
// ("Sunday, August 2, 2026 18:14:19") is neither stable across locales nor reliably Date.parse-able,
// and the observer feeds this value to selectCurrentDiagnosticsRunFile, which parses it as a date.
// The null guard is load-bearing: lock owners are routinely dead, and calling a method on the
// null-valued lookup result would exit non-zero instead of reporting the process as gone.
export function processStartedAtCommand(pid: number): CommandRequest {
  return process.platform === 'win32'
    ? {
        command: 'powershell',
        args: [
          '-NoProfile',
          '-Command',
          `$process = Get-CimInstance Win32_Process -Filter "ProcessId = ${pid}"; if ($null -ne $process) { $process.CreationDate.ToUniversalTime().ToString("o") }`
        ],
        cwd: process.cwd(),
        timeoutMs: LIFECYCLE_TIMEOUT_MS
      }
    : {
        command: 'ps',
        args: ['-p', String(pid), '-o', 'lstart='],
        cwd: process.cwd(),
        timeoutMs: LIFECYCLE_TIMEOUT_MS
      };
}

export function processTableCommand(
  platform: NodeJS.Platform = process.platform,
  timeoutMs: number = LIFECYCLE_TIMEOUT_MS
): CommandRequest {
  return platform === 'win32'
    ? {
        command: 'powershell',
        args: [
          '-NoProfile',
          '-Command',
          '@(Get-CimInstance Win32_Process | ForEach-Object { [pscustomobject]@{ ProcessId = $_.ProcessId; ParentProcessId = $_.ParentProcessId; CreationDate = $_.CreationDate.ToUniversalTime().ToString("o"); Name = $_.Name } }) | ConvertTo-Json -Compress'
        ],
        cwd: process.cwd(),
        timeoutMs
      }
    : { command: 'ps', args: ['-eo', 'pid=,ppid=,lstart=,comm='], cwd: process.cwd(), timeoutMs };
}

export async function queryProcessStartedAt(pid: number): Promise<string | undefined> {
  if (!processIsLive(pid)) return undefined;
  const request = processStartedAtCommand(pid);
  try {
    const result = await executeCommand(request);
    const startedAt = result.stdout.trim();
    return startedAt.length === 0 ? undefined : startedAt;
  } catch (error) {
    if (error instanceof CommandExecutionError && process.platform !== 'win32' && error.exitStatus === 1)
      return undefined;
    throw error;
  }
}

export function walkFiles(directory: string): readonly string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry): readonly string[] => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walkFiles(entryPath) : entry.isFile() ? [entryPath] : [];
  });
}

export function findTranscriptSource(
  homeDirectory: string,
  runtime: RuntimeKind,
  sessionId: string
): TranscriptSource | undefined {
  const root =
    runtime === 'claude'
      ? path.join(homeDirectory, '.claude', 'projects')
      : path.join(homeDirectory, '.pi', 'agent', 'sessions');
  if (!fs.existsSync(root)) throw new BoundaryParseError('transcript', root, `missing transcript root for ${runtime}`);
  const matches = walkFiles(root).filter((filePath) => {
    const base = path.basename(filePath);
    return runtime === 'claude' ? base === `${sessionId}.jsonl` : base.endsWith(`_${sessionId}.jsonl`);
  });
  if (matches.length > 1) {
    throw new BoundaryParseError(
      'transcript',
      root,
      `expected at most one ${runtime} transcript for session ${sessionId}, got ${matches.length}`
    );
  }
  return matches.length === 0 ? undefined : { sourcePath: matches[0], raw: fs.readFileSync(matches[0], 'utf8') };
}

function requirePositiveContextWindow(window: number, message: string): number {
  if (!Number.isInteger(window) || window <= 0) refuse('context-boundary', message);
  return window;
}

function piContextWindow(homeDirectory: string, model: string): number {
  const storePath = path.join(homeDirectory, '.pi', 'agent', 'models-store.json');
  if (!fs.existsSync(storePath)) refuse('context-boundary', `Missing pi models store ${storePath}`);
  const store = asObject(parseJson(fs.readFileSync(storePath, 'utf8'), storePath), storePath);
  for (const [provider, providerValue] of Object.entries(store)) {
    const models = optional(asObject(providerValue, `${storePath}.${provider}`), 'models');
    if (models === undefined) continue;
    for (const candidate of asArray(models, `${storePath}.${provider}.models`)) {
      const record = asObject(candidate, `${storePath}.${provider}.models[]`);
      if (optional(record, 'id') !== model) continue;
      const window = asNumber(
        required(record, 'contextWindow', `${storePath}.${provider}.models[]`),
        `${storePath}.${provider}.models[].contextWindow`
      );
      return requirePositiveContextWindow(window, `Invalid contextWindow ${window} for pi model ${model}`);
    }
  }
  refuse('context-boundary', `Pi model ${model} is not present in ${storePath}`);
}

function claudeContextWindow(homeDirectory: string, sessionId: string): number {
  const sidecarPath = path.join(homeDirectory, '.claude', 'context-window', `${sessionId}.json`);
  if (!fs.existsSync(sidecarPath))
    refuse(
      'context-boundary',
      `Missing context-window sidecar ${sidecarPath}; the Claude statusline tee has not reported this session yet`
    );
  const sidecar = asObject(parseJson(fs.readFileSync(sidecarPath, 'utf8'), sidecarPath), sidecarPath);
  const window = asNumber(required(sidecar, 'context_window_size', sidecarPath), `${sidecarPath}.context_window_size`);
  return requirePositiveContextWindow(window, `Invalid context_window_size ${window} in ${sidecarPath}`);
}

export function resolveContextWindowSource(
  homeDirectory: string,
  runtime: RuntimeKind,
  model: string,
  sessionId: string
): number {
  try {
    return runtime === 'pi' ? piContextWindow(homeDirectory, model) : claudeContextWindow(homeDirectory, sessionId);
  } catch (error) {
    if (error instanceof BoundaryParseError) refuse('context-boundary', error.message);
    throw error;
  }
}

export function subscribeControls(controls: WatchControls): () => void {
  if (!process.stdin.isTTY) return () => undefined;
  process.stdin.setRawMode(true);
  process.stdin.resume();
  const listener = (chunk: Buffer): void => {
    const key = chunk.toString('utf8').toLowerCase();
    if (key === 'p') controls.pause();
    if (key === 'q' || key === String.fromCharCode(3)) controls.quit();
  };
  process.stdin.on('data', listener);
  return () => {
    process.stdin.off('data', listener);
    process.stdin.setRawMode(false);
    process.stdin.pause();
  };
}

function queryProcessStartedAtSync(pid: number): string | undefined {
  if (!processIsLive(pid)) return undefined;
  const request = processStartedAtCommand(pid);
  const result = runSpawnSync(request.command, [...request.args], {
    cwd: request.cwd,
    timeout: request.timeoutMs,
    encoding: 'utf8',
    windowsHide: true
  });
  if (result.error !== undefined) throw result.error;
  if (result.status !== 0) {
    if (process.platform !== 'win32' && result.status === 1) return undefined;
    throw new Error(
      `Process start-time query failed ${JSON.stringify({ pid, command: request.command, status: result.status, stderr: result.stderr })}`
    );
  }
  const startedAt = result.stdout.trim();
  return startedAt.length === 0 ? undefined : startedAt;
}

export interface DiagnosticsRunExemption {
  runId: string | null;
  pid: number;
  startedAtMs: number;
}

export function exemptFromDiagnosticsPruning(filePath: string, liveOwner: DiagnosticsRunExemption | null): boolean {
  if (liveOwner === null) return false;
  const candidate = diagnosticsRunCandidateFromFilePath(filePath);
  if (candidate === null) return false;
  // The lock owner is the worker while the run id carries the supervisor's pid, so the declared
  // run id is the only identity that survives the supervisor/worker split and worker restarts.
  if (liveOwner.runId !== null) return candidate.runId === liveOwner.runId;
  return candidate.pid === liveOwner.pid && candidate.startedAtMs >= liveOwner.startedAtMs;
}

function readLockOwnerFileSync(ownerPath: string): string | null {
  try {
    return fs.readFileSync(ownerPath, 'utf8');
  } catch (error) {
    if (error instanceof Error && (error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

// Pruning needs affirmative owner evidence: 'prune' carries the live owner's exemption (or none
// when no live owner exists for this root), while 'defer' means the lock read proved nothing and
// this pass must leave the directory alone.
export type DiagnosticsRetentionPosture =
  | { kind: 'prune'; exemption: DiagnosticsRunExemption | null; writerIsLive: (pid: number) => boolean }
  | { kind: 'defer' };

// Pruning cannot be expressed without a way to ask whether a run's writer is still alive, so the
// probe rides on the posture that pruning is declared with rather than on a separate argument that
// could go missing. `defer` prunes nothing and therefore carries none.
const PRUNE_WITHOUT_EXEMPTION: DiagnosticsRetentionPosture = {
  kind: 'prune',
  exemption: null,
  writerIsLive: processIsLive
};

// Resolved once per initialization and passed into the prune loop: the liveness probe spawns a
// subprocess, so it must never run per deletion candidate.
export function resolveDiagnosticsRetentionPosture(
  execRoot: string,
  workspaceId: string,
  probe: Pick<SessionLockEvidenceInputs, 'temporaryDirectory' | 'processStartedAt'> = {
    temporaryDirectory: os.tmpdir(),
    processStartedAt: queryProcessStartedAtSync
  }
): DiagnosticsRetentionPosture {
  const socketPath = process.env.HERDR_SOCKET_PATH;
  if (socketPath === undefined || socketPath.length === 0) return PRUNE_WITHOUT_EXEMPTION;
  const evidence = resolveSessionLockEvidence({
    socketPath,
    temporaryDirectory: probe.temporaryDirectory,
    workspaceId,
    readOwner: readLockOwnerFileSync,
    processStartedAt: probe.processStartedAt
  });
  // An absent or unparseable owner record is not proof the driver is dead: lock reclaim removes
  // the owner file before atomically rewriting it, so an initializer reading inside that window
  // must defer pruning rather than archive the live driver chain's journal out from under it.
  if (evidence.kind === 'absent' || evidence.kind === 'unreadable') return { kind: 'defer' };
  if (evidence.kind !== 'live' && evidence.kind !== 'stale') return PRUNE_WITHOUT_EXEMPTION;
  return { kind: 'prune', exemption: ownerRetentionExemption(evidence, execRoot), writerIsLive: processIsLive };
}

function ownerRetentionExemption(
  evidence: Extract<SessionLockEvidence, { kind: 'live' | 'stale' }>,
  execRoot: string
): DiagnosticsRunExemption | null {
  if (evidence.owner.execRoot !== normalizeFilesystemPath(execRoot)) return null;
  // Stale evidence usually means the liveness probe transiently failed, not that the driver is
  // dead; pruning its declared run then destroys live coverage. Exempt by run id, but never by
  // the pid fallback — a genuinely dead owner's pid may have been reused.
  if (evidence.kind === 'stale' && evidence.owner.diagnosticsRunId === null) return null;
  const startedAtMs = Date.parse(evidence.owner.startedAt);
  return Number.isFinite(startedAtMs)
    ? { runId: evidence.owner.diagnosticsRunId, pid: evidence.owner.pid, startedAtMs }
    : null;
}

// Aged-out runs move to archive/ instead of being deleted: a dead run's journal and stderr log
// are the only evidence of why its host died, and host-rotation churn must not destroy them.
//
// BEST-EFFORT BY CONTRACT — this function never throws. It runs inside host startup, so a failure
// it raises does not degrade diagnostics, it stops supervision from running at all. Failing to
// archive costs one stale file in the directory; failing to start costs the host. Writing the new
// run file is the step that must still be fatal, and it has its own catch in the caller.
function archiveAgedOutDiagnosticsRuns(request: {
  directory: string;
  activeFilePath: string;
  retention: Extract<DiagnosticsRetentionPosture, { kind: 'prune' }>;
  filesystem: DiagnosticsRunFilesystem;
}): void {
  const { directory, filesystem } = request;
  let entries: readonly DiagnosticsDirectoryEntry[];
  try {
    entries = filesystem.readdirSync(directory, { withFileTypes: true });
  } catch (error) {
    reportUnarchivedDiagnosticsRun('list diagnostics directory', directory, error);
    return;
  }
  const completedFiles = entries
    .filter(
      (entry) =>
        entry.isFile() &&
        DIAGNOSTICS_RUN_FILE_PATTERN.test(entry.name) &&
        path.join(directory, entry.name) !== request.activeFilePath
    )
    // A long-running watch host outlives the short-lived processes that churn this directory, so its
    // own run file must not age out of the newest-N window its workers keep refilling.
    .filter((entry) => !exemptFromDiagnosticsPruning(path.join(directory, entry.name), request.retention.exemption))
    .filter((entry) => !runIsStillBeingWritten(path.join(directory, entry.name), request.retention.writerIsLive))
    .map((entry) => entry.name)
    .sort((left, right) => (left < right ? 1 : left > right ? -1 : 0));
  const fileNames = new Set(entries.filter((entry) => entry.isFile()).map((entry) => entry.name));
  const archiveDirectory = path.join(directory, 'archive');
  const archivedFiles = completedFiles.slice(DIAGNOSTICS_RUN_FILE_LIMIT).flatMap((entry) => {
    const stderrName = entry.replace(/\.jsonl$/, '.stderr.log');
    return fileNames.has(stderrName) ? [entry, stderrName] : [entry];
  });
  archivedFiles.forEach((entry) => {
    const entryPath = path.join(directory, entry);
    const archivedPath = path.join(archiveDirectory, entry);
    try {
      filesystem.mkdirSync(archiveDirectory, { recursive: true });
      // renameSync overwrites its destination silently on every platform this runs on, and the
      // archive is the only surviving evidence of why a dead host died. A source sharing a name with
      // an existing archive entry is the mis-archive shape — a run moved while its writer still held
      // it, then re-created at its original path by the next writer — so completing the rename would
      // replace a full journal with the stub that succeeded it. Refuse through the same catch that
      // reports every other unarchivable source: keep both files, cost the tail nothing.
      if (filesystem.existsSync(archivedPath)) throw new Error(`archive already holds ${archivedPath}`);
      filesystem.renameSync(entryPath, archivedPath);
    } catch (error) {
      // Concurrent initializers race to archive the same aged-out tail; the loser's source is
      // already in archive/, so a vanished source is completion, not failure.
      if (error instanceof Error && errnoCode(error) === 'ENOENT') return;
      // Every other failure leaves this one source in place and moves on to the rest of the tail.
      // A single unmovable file must not cost the whole tail, and it must not cost the host:
      // Windows raises EPERM here for as long as any writer holds the archived destination open,
      // which is a condition no retry and no later startup clears.
      reportUnarchivedDiagnosticsRun('archive diagnostics file', entryPath, error);
    }
  });
}

// The exemption above covers one run: the session lock owner's. Every other host writing into this
// shared directory is invisible to it, and archiving a run its writer is still appending to is what
// made the EPERM permanent — on Windows a rename of an open file SUCCEEDS and the writer's handle
// follows the file into archive/, so the run keeps growing at its archived path while a fresh source
// re-appears at the original one, and every later startup then renames onto a destination that
// writer still holds. The run id carries its writer's pid, and asking whether that pid is alive
// costs a signal-free `process.kill` rather than a spawn.
//
// A recycled pid reads as live and leaves one dead run in place for another pass, which is the
// failure direction to prefer: retaining a dead run costs one file, moving a live one costs the
// host. Silent by design — the live host's own run is skipped on every pass, so reporting it would
// bury the archive failures this channel exists to surface.
function runIsStillBeingWritten(filePath: string, processIsLiveProbe: (pid: number) => boolean): boolean {
  const candidate = diagnosticsRunCandidateFromFilePath(filePath);
  return candidate === null ? false : processIsLiveProbe(candidate.pid);
}

// Surfaced rather than thrown: the caller cannot act on it, but a directory that stops archiving
// is a real condition and must not vanish silently.
function reportUnarchivedDiagnosticsRun(operation: string, targetPath: string, error: unknown): void {
  console.warn(
    error instanceof Error
      ? new DiagnosticsOperationError(operation, targetPath, error).message
      : `Diagnostics ${operation} failed at ${targetPath}: ${String(error)}`
  );
}

export function initializeDiagnosticsRunWithFilesystem(
  execRoot: string,
  workspaceId: string,
  filesystem: DiagnosticsRunFilesystem,
  retention: DiagnosticsRetentionPosture = PRUNE_WITHOUT_EXEMPTION
): DiagnosticsRun {
  const directory = diagnosticsRunDirectory(execRoot, workspaceId);
  try {
    filesystem.mkdirSync(directory, { recursive: true });
  } catch (error) {
    if (error instanceof Error) throw new DiagnosticsOperationError('create diagnostics directory', directory, error);
    throw error;
  }
  const runId = diagnosticsRunIdFromNow(new Date(), process.pid);
  const filePath = path.join(directory, diagnosticsRunFileName(runId));
  if (retention.kind === 'prune')
    archiveAgedOutDiagnosticsRuns({ directory, activeFilePath: filePath, retention, filesystem });
  try {
    filesystem.closeSync(filesystem.openSync(filePath, 'a'));
  } catch (error) {
    if (error instanceof Error) throw new DiagnosticsOperationError('open diagnostics file', filePath, error);
    throw error;
  }
  return { runId, filePath };
}

export function initializeDiagnosticsRun(execRoot: string, workspaceId: string): DiagnosticsRun {
  return initializeDiagnosticsRunWithFilesystem(
    execRoot,
    workspaceId,
    fs,
    resolveDiagnosticsRetentionPosture(execRoot, workspaceId)
  );
}
