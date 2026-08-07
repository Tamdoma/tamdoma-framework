import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { type ActivePairTarget } from '../lifecycle';
import {
  BoundaryParseError as PairBoundaryParseError,
  CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT,
  isNonCurrentStatusRead,
  parseCurrentDiagnosticsRunEvidence,
  parseLifecycleStatusJson,
  processStartedAtCommand,
  resolveSessionLockEvidence,
  selectDriverEvidence,
  type DiagnosticsRecord
} from '../pair-orchestrator';

import type {
  CommandExecutor,
  CommandRequest,
  DiagnosticsCoverageEntry,
  DiagnosticsReadResult,
  DriverCoverageSummary,
  DriverObservation,
  ObservedTargetStatusRead,
  WarningRecord,
  WarningSink
} from './liveness-model';
import {
  CURRENT_RUN_DIAGNOSTICS_BYTE_LIMIT,
  CommandExecutionError,
  GIT_TIMEOUT_MS,
  HERDR_TIMEOUT_MS,
  LIFECYCLE_TIMEOUT_MS
} from './liveness-model';
import { structuredWarning } from './liveness-policy';
import { normalizePath } from './path-normalization';
import { encodeSessionRegistrySegment } from './session-registry-codec';

export function commandResult(request: CommandRequest): string {
  const result = spawnSync(request.command, request.args, {
    cwd: request.cwd,
    encoding: 'utf8',
    timeout: request.timeoutMs
  });
  if (result.error !== undefined)
    throw new CommandExecutionError(
      request,
      result.status,
      result.stdout ?? '',
      result.stderr ?? '',
      result.error.message
    );
  if (result.status !== 0)
    throw new CommandExecutionError(request, result.status, result.stdout ?? '', result.stderr ?? '', 'non-zero exit');
  return result.stdout ?? '';
}

export function commandResultWithRetry(
  request: CommandRequest,
  boundary: WarningRecord['boundary'],
  execute: CommandExecutor = commandResult,
  warn: WarningSink = structuredWarning
): string {
  try {
    return execute(request);
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    warn({
      boundary,
      command: request.command,
      args: request.args,
      cwd: request.cwd,
      timeoutMs: request.timeoutMs,
      status: error.status,
      stdout: error.stdout,
      stderr: error.stderr
    });
    return execute(request);
  }
}

export function runHerdr(execRoot: string, args: readonly string[]): string {
  return commandResultWithRetry(
    { command: process.env.HERDR_BIN_PATH ?? 'herdr', args, cwd: execRoot, timeoutMs: HERDR_TIMEOUT_MS },
    'herdr'
  );
}

export function gitRoot(cwd: string): string {
  const stdout = commandResultWithRetry(
    { command: 'git', args: ['-C', cwd, 'rev-parse', '--show-toplevel'], cwd, timeoutMs: GIT_TIMEOUT_MS },
    'git'
  );
  return normalizePath(stdout.trim());
}

// A gone process is the routine case for a lock owner, not a command failure. The win32 branch of
// the shared matrix already reports it as empty stdout (its null guard prints nothing); `ps -p`
// reports it by exiting 1. Normalizing that exit into the same empty-stdout signal keeps a dead
// owner off the retry-and-warn path, which would throw out of observeDriver and warn every cycle.
export function executeProcessStartedAt(
  request: CommandRequest,
  platform: string = process.platform,
  execute: CommandExecutor = commandResult
): string {
  try {
    return execute(request);
  } catch (error) {
    if (error instanceof CommandExecutionError && platform !== 'win32' && error.status === 1) return '';
    throw error;
  }
}

export function processStartedAt(pid: number): string | undefined {
  const value = commandResultWithRetry(processStartedAtCommand(pid), 'process', executeProcessStartedAt).trim();
  return value.length === 0 ? undefined : value;
}

export function executeTargetStatusRead(request: CommandRequest, execute: CommandExecutor = commandResult): string {
  try {
    return execute(request);
  } catch (error) {
    if (!(error instanceof CommandExecutionError) || error.status !== 1) throw error;
    try {
      if (isNonCurrentStatusRead(parseLifecycleStatusJson(error.stdout, 'status-read'))) return error.stdout;
    } catch (parseError) {
      if (parseError instanceof PairBoundaryParseError) throw error;
      throw parseError;
    }
    throw error;
  }
}

function readLockOwnerFile(ownerPath: string): string | null {
  try {
    return fs.readFileSync(ownerPath, 'utf8');
  } catch (error) {
    // The lock directory can vanish mid-read while a driver shuts down; an absent lock is absence,
    // not an observation failure that should crash the watchdog cycle.
    if (error instanceof Error && (error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

// Live foreground-process working directory for a pane, from the multiplexer's
// per-pane process query. Returns null when the query fails, reports no foreground
// process, or reports processes whose working directories disagree — all inconclusive
// for root ownership, which must not convert missing evidence into a confident
// wrong-root verdict.
export function processCwdOrNull(execRoot: string, paneId: string): string | null {
  let stdout: string;
  try {
    stdout = runHerdr(execRoot, ['pane', 'process-info', '--pane', paneId]);
  } catch (error) {
    if (error instanceof CommandExecutionError) return null;
    throw error;
  }
  const envelope: unknown = JSON.parse(stdout);
  if (typeof envelope !== 'object' || envelope === null) return null;
  const result = (envelope as { result?: { process_info?: { foreground_processes?: unknown } } }).result;
  const processes = result?.process_info?.foreground_processes;
  if (!Array.isArray(processes) || processes.length === 0) return null;
  const cwds = [
    ...new Set(
      processes.flatMap((entry: unknown): string[] => {
        const cwd = (entry as { cwd?: unknown }).cwd;
        return typeof cwd === 'string' && cwd.length > 0 ? [normalizePath(cwd)] : [];
      })
    )
  ];
  return cwds.length === 1 ? cwds[0] : null;
}

export function gitRootOrNull(cwd: string): string | null {
  try {
    return gitRoot(cwd);
  } catch (error) {
    if (
      error instanceof CommandExecutionError &&
      error.status === 128 &&
      /not a git repository|cannot change to/i.test(error.stderr)
    )
      return null;
    throw error;
  }
}

export function readTargetStatus(controlRoot: string, target: ActivePairTarget): ObservedTargetStatusRead {
  const args =
    target.target === 'issue'
      ? ['issues/.scripts/lifecycle.ts', 'status-read', 'issue', target.slug]
      : ['issues/.scripts/lifecycle.ts', 'status-read', 'series', target.series, target.leaf];
  const raw = commandResultWithRetry(
    { command: 'bun', args, cwd: controlRoot, timeoutMs: LIFECYCLE_TIMEOUT_MS },
    'lifecycle',
    executeTargetStatusRead
  );
  return parseRunStatusRead(raw, 'status-read');
}

export function parseRunStatusRead(raw: string, source: string): ObservedTargetStatusRead {
  const parsed = parseLifecycleStatusJson(raw, source);
  if (!('statusState' in parsed)) return parsed;
  return parsed.statusState === 'absent' ? null : parsed;
}

export function diagnosticsDirectory(controlRoot: string, workspaceId: string): string {
  return path.join(controlRoot, 'issues', 'run', 'pair-orchestrator', encodeSessionRegistrySegment(workspaceId));
}

export function currentDiagnosticsPaths(controlRoot: string, workspaceId: string): readonly string[] {
  const directory = diagnosticsDirectory(controlRoot, workspaceId);
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory)
    .filter((entry) => entry.endsWith('.jsonl'))
    .map((entry) => path.join(directory, entry))
    .sort();
}

interface DiagnosticsScanState {
  nonEmptyLines: number;
  remainder: string;
  segments: readonly string[];
}

function scanDiagnosticsChunk(state: DiagnosticsScanState, chunk: string, limit: number): DiagnosticsScanState | null {
  const lines = `${state.remainder}${chunk}`.split(/\r?\n/);
  const remainder = lines.pop() ?? '';
  const nonEmptyLines = state.nonEmptyLines + lines.filter((line) => line.trim().length > 0).length;
  if (nonEmptyLines > limit) return null;
  return {
    nonEmptyLines,
    remainder,
    segments: lines.length === 0 ? state.segments : [...state.segments, `${lines.join('\n')}\n`]
  };
}

export function readDiagnosticsWithinBoundary(filePath: string, limit: number): DiagnosticsReadResult {
  if (!fs.existsSync(filePath)) return { kind: 'unavailable', raw: null };
  const descriptor = fs.openSync(filePath, 'r');
  const buffer = Buffer.alloc(4_096);
  let scan: DiagnosticsScanState = { nonEmptyLines: 0, remainder: '', segments: [] };
  let position = 0;
  try {
    while (true) {
      const bytesRead = fs.readSync(descriptor, buffer, 0, buffer.length, position);
      if (bytesRead === 0) break;
      position += bytesRead;
      if (position > CURRENT_RUN_DIAGNOSTICS_BYTE_LIMIT) return { kind: 'overflow', raw: null };
      const next = scanDiagnosticsChunk(scan, buffer.toString('utf8', 0, bytesRead), limit);
      if (next === null) return { kind: 'overflow', raw: null };
      scan = next;
    }
    if (scan.remainder.trim().length > 0 && scan.nonEmptyLines === limit) return { kind: 'overflow', raw: null };
    return { kind: 'available', raw: `${scan.segments.join('')}${scan.remainder}` };
  } finally {
    fs.closeSync(descriptor);
  }
}

export function latestCoverage(records: readonly DiagnosticsRecord[]): {
  coverage: readonly DriverCoverageSummary[];
  cursor: string | null;
} {
  const current = new Map<string, DiagnosticsCoverageEntry>();
  let cursor: string | null = null;
  for (const record of records) {
    cursor = record.reference;
    if (!('kind' in record) || (record.kind !== 'bench' && record.kind !== 'resume')) continue;
    const benchRecord = record;
    current.set(benchRecord.target, {
      targetKey: benchRecord.target,
      kind: benchRecord.kind,
      benchStateKeyFingerprint: benchRecord.benchStateKeyFingerprint,
      reference: benchRecord.reference,
      resumePolicy: benchRecord.resumePolicy
    });
  }
  return {
    coverage: [...current.values()]
      .filter((entry) => entry.kind === 'bench')
      .map((entry) => ({
        targetKey: entry.targetKey,
        benchStateKeyFingerprint: entry.benchStateKeyFingerprint,
        reference: entry.reference,
        resumePolicy: entry.resumePolicy
      }))
      .sort((left, right) => left.targetKey.localeCompare(right.targetKey)),
    cursor
  };
}

export function observeDriver(controlRoot: string, workspaceId: string): DriverObservation {
  const socketPath = process.env.HERDR_SOCKET_PATH;
  if (socketPath === undefined || socketPath.length === 0)
    return { kind: 'degraded', coverage: [], cursor: null, pid: null, reason: 'socket-path-missing', runId: null };
  const lockEvidence = resolveSessionLockEvidence({
    socketPath,
    temporaryDirectory: os.tmpdir(),
    workspaceId,
    readOwner: readLockOwnerFile,
    processStartedAt
  });
  const selection = selectDriverEvidence(lockEvidence, controlRoot, currentDiagnosticsPaths(controlRoot, workspaceId));
  if (selection.kind === 'degraded') {
    return selection.reason === 'watch-process-missing'
      ? { kind: 'absent', coverage: [], cursor: null, pid: null, reason: 'watch-process-missing', runId: null }
      : { kind: 'degraded', coverage: [], cursor: null, pid: null, reason: selection.reason, runId: null };
  }
  const diagnostics = readDiagnosticsWithinBoundary(selection.match.filePath, CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT);
  if (diagnostics.kind === 'unavailable')
    return {
      kind: 'degraded',
      coverage: [],
      cursor: null,
      pid: selection.match.pid,
      reason: 'diagnostics-unavailable',
      runId: selection.match.runId
    };
  if (diagnostics.kind === 'overflow')
    return {
      kind: 'degraded',
      coverage: [],
      cursor: null,
      pid: selection.match.pid,
      reason: 'diagnostics-overflow',
      runId: selection.match.runId
    };
  const evidence = parseCurrentDiagnosticsRunEvidence(
    selection.match,
    diagnostics.raw,
    CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT
  );
  if (evidence.kind === 'degraded')
    return {
      kind: 'degraded',
      coverage: [],
      cursor: null,
      pid: selection.match.pid,
      reason: evidence.reason,
      runId: selection.match.runId
    };
  const summarized = latestCoverage(evidence.records);
  return {
    kind: 'live',
    coverage: summarized.coverage,
    cursor: summarized.cursor,
    pid: selection.match.pid,
    runId: selection.match.runId
  };
}
