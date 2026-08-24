import { processIsLive, runSpawnSync } from '../child-process';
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
  type CurrentDiagnosticsRunMatch,
  type DiagnosticsRecord,
  type SessionLockEvidence
} from '../pair-orchestrator';

import type {
  CommandExecutor,
  CommandRequest,
  DiagnosticsCoverageEntry,
  DiagnosticsReadResult,
  DriverCoverageSummary,
  DriverOutcomeSummary,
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
import { pauseFlagPath } from '../lifecycle/repository-discovery';
import { structuredWarning } from './liveness-policy';
import { normalizePath } from './path-normalization';
import { encodeSessionRegistrySegment } from './session-registry-codec';

export function commandResult(request: CommandRequest): string {
  const result = runSpawnSync(request.command, request.args, {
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
  if (!processIsLive(pid)) return undefined;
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

export function readLockOwnerFile(ownerPath: string): string | null {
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

type RetainedTail = { lines: Buffer[]; bytes: number };

function retainLine(tail: RetainedTail, rawLine: Buffer, rawByteCount: number): 'blank' | 'overflow' | 'retained' {
  const line = rawLine.at(-1) === 0x0d ? rawLine.subarray(0, rawLine.length - 1) : rawLine;
  if (line.toString('utf8').trim().length === 0) return 'blank';
  tail.bytes += rawByteCount;
  if (tail.bytes > CURRENT_RUN_DIAGNOSTICS_BYTE_LIMIT) return 'overflow';
  tail.lines.push(Buffer.from(line));
  return 'retained';
}

// Splits complete lines off the end of the chunk, newest first, until the limit fills. Returns the
// unconsumed prefix, or null on byte overflow.
function consumeCompleteLines(tail: RetainedTail, bytes: Buffer, limit: number): Buffer | null {
  let rest = bytes;
  for (
    let newline = rest.lastIndexOf(0x0a);
    newline >= 0 && tail.lines.length < limit;
    newline = rest.lastIndexOf(0x0a)
  ) {
    const rawLine = rest.subarray(newline + 1);
    rest = rest.subarray(0, newline);
    if (retainLine(tail, rawLine, rawLine.length + 1) === 'overflow') return null;
  }
  return rest;
}

type ChunkOutcome = { kind: 'continue'; carry: Buffer; finalBoundaryFound: boolean } | { kind: 'overflow' };

// The writer terminates records with a newline, so bytes after the last newline are a potentially
// torn concurrent append: they are dropped rather than classified.
function consumeChunk(tail: RetainedTail, chunk: Buffer, limit: number, finalBoundaryFound: boolean): ChunkOutcome {
  let bytes = chunk;
  if (!finalBoundaryFound) {
    const finalNewline = bytes.lastIndexOf(0x0a);
    if (finalNewline === -1) return { kind: 'continue', carry: Buffer.alloc(0), finalBoundaryFound: false };
    bytes = bytes.subarray(0, finalNewline);
  }
  const remaining = consumeCompleteLines(tail, bytes, limit);
  if (remaining === null) return { kind: 'overflow' };
  if (tail.lines.length < limit && remaining.length + tail.bytes > CURRENT_RUN_DIAGNOSTICS_BYTE_LIMIT)
    return { kind: 'overflow' };
  return { kind: 'continue', carry: remaining, finalBoundaryFound: true };
}

function readReverseTail(descriptor: number, limit: number): DiagnosticsReadResult {
  const buffer = Buffer.alloc(4_096);
  const tail: RetainedTail = { lines: [], bytes: 0 };
  let position = fs.fstatSync(descriptor).size;
  let carry: Buffer = Buffer.alloc(0);
  let finalBoundaryFound = false;
  while (position > 0 && tail.lines.length < limit) {
    const chunkStart = Math.max(0, position - buffer.length);
    const bytesRead = fs.readSync(descriptor, buffer, 0, position - chunkStart, chunkStart);
    position = chunkStart;
    const chunk = Buffer.concat([buffer.subarray(0, bytesRead), carry]);
    const outcome = consumeChunk(tail, chunk, limit, finalBoundaryFound);
    if (outcome.kind === 'overflow') return { kind: 'overflow', raw: null };
    carry = outcome.carry;
    finalBoundaryFound = outcome.finalBoundaryFound;
  }
  const oldestLineRetainable = position === 0 && finalBoundaryFound && tail.lines.length < limit;
  if (oldestLineRetainable && retainLine(tail, carry, carry.length) === 'overflow')
    return { kind: 'overflow', raw: null };
  return {
    kind: 'available',
    raw: tail.lines
      .reverse()
      .map((line) => line.toString('utf8'))
      .join('\n')
  };
}

export function readDiagnosticsWithinBoundary(filePath: string, limit: number): DiagnosticsReadResult {
  if (!fs.existsSync(filePath)) return { kind: 'unavailable', raw: null };
  const descriptor = fs.openSync(filePath, 'r');
  try {
    return readReverseTail(descriptor, limit);
  } finally {
    fs.closeSync(descriptor);
  }
}

export function latestCoverage(records: readonly DiagnosticsRecord[]): {
  coverage: readonly DriverCoverageSummary[];
  outcomes: readonly DriverOutcomeSummary[];
  cursor: string | null;
} {
  const current = new Map<string, DiagnosticsCoverageEntry>();
  const outcomes = new Map<string, DriverOutcomeSummary>();
  let cursor: string | null = null;
  for (const record of records) {
    cursor = record.reference;
    if ('kind' in record && record.kind === 'decision-outcome') {
      outcomes.set(
        record.target,
        record.outcome === 'suppressed'
          ? {
              targetKey: record.target,
              phase: record.phase,
              nextStep: record.nextStep,
              exitClass: record.exitClass,
              outcome: record.outcome,
              reason: record.reason,
              reference: record.reference,
              repeatCount: record.repeatCount,
              observedAt: record.timestamp
            }
          : {
              targetKey: record.target,
              phase: record.phase,
              nextStep: record.nextStep,
              exitClass: record.exitClass,
              outcome: record.outcome,
              startEvidence: record.startEvidence,
              reference: record.reference,
              repeatCount: record.repeatCount,
              observedAt: record.timestamp
            }
      );
      continue;
    }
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
    outcomes: [...outcomes.values()].sort((left, right) => left.targetKey.localeCompare(right.targetKey)),
    cursor
  };
}

function degradedDriver(reason: string, match: { pid: number | null; runId: string | null }): DriverObservation {
  return { kind: 'degraded', coverage: [], outcomes: [], cursor: null, pid: match.pid, reason, runId: match.runId };
}

const NO_DRIVER_MATCH = { pid: null, runId: null };

function absentDriver(): DriverObservation {
  return {
    kind: 'absent',
    coverage: [],
    outcomes: [],
    cursor: null,
    pid: null,
    reason: 'watch-process-missing',
    runId: null
  };
}

type DriverLockVerdict =
  | { readonly kind: 'continue'; readonly evidence: Extract<SessionLockEvidence, { kind: 'live' }> }
  | { readonly kind: 'observed'; readonly observation: DriverObservation };

function classifyDriverLock(evidence: SessionLockEvidence, controlRoot: string): DriverLockVerdict {
  if (evidence.kind === 'absent') return { kind: 'observed', observation: absentDriver() };
  if (evidence.kind === 'unreadable')
    return { kind: 'observed', observation: degradedDriver('driver-lock-unreadable', NO_DRIVER_MATCH) };
  if (evidence.kind === 'legacy')
    return { kind: 'observed', observation: degradedDriver('driver-lock-legacy', NO_DRIVER_MATCH) };
  if (normalizePath(evidence.owner.execRoot ?? '') !== normalizePath(controlRoot))
    return { kind: 'observed', observation: degradedDriver('driver-lock-foreign-owner', NO_DRIVER_MATCH) };
  if (evidence.kind === 'live' && evidence.owner.pairHostKind === 'wake')
    return {
      kind: 'observed',
      observation: degradedDriver('wake-pass-owner', { pid: evidence.owner.pid, runId: null })
    };
  return evidence.kind === 'stale' ? { kind: 'observed', observation: absentDriver() } : { kind: 'continue', evidence };
}

function driverPauseFlagObserved(controlRoot: string): boolean {
  const configDirectory = runHerdr(controlRoot, ['plugin', 'config-dir', 'tamdoma-issue-lifecycle']).trim();
  return fs.existsSync(pauseFlagPath(configDirectory, controlRoot));
}

export function observeDriver(
  controlRoot: string,
  workspaceId: string,
  pauseFlagObserved: (controlRoot: string) => boolean = driverPauseFlagObserved
): DriverObservation {
  const socketPath = process.env.HERDR_SOCKET_PATH;
  if (socketPath === undefined || socketPath.length === 0)
    return degradedDriver('socket-path-missing', NO_DRIVER_MATCH);
  const lockEvidence = resolveSessionLockEvidence({
    socketPath,
    temporaryDirectory: os.tmpdir(),
    workspaceId,
    readOwner: readLockOwnerFile,
    processStartedAt
  });
  const lockVerdict = classifyDriverLock(lockEvidence, controlRoot);
  if (lockVerdict.kind === 'observed') return lockVerdict.observation;
  // A paused watch host keeps its live lock while dispatching nothing, so the pause flag must read
  // as its own degraded reason rather than a live driver. Flag expiry stays the driver's concern:
  // a stale flag reads paused until the flag is removed.
  if (pauseFlagObserved(controlRoot))
    return degradedDriver('driver-paused', { pid: lockVerdict.evidence.owner.pid, runId: null });
  const selection = selectDriverEvidence(
    lockVerdict.evidence,
    controlRoot,
    currentDiagnosticsPaths(controlRoot, workspaceId)
  );
  if (selection.kind === 'degraded') {
    return selection.reason === 'watch-process-missing'
      ? absentDriver()
      : degradedDriver(selection.reason, NO_DRIVER_MATCH);
  }
  return observeMatchedDriver(selection.match);
}

function observeMatchedDriver(match: CurrentDiagnosticsRunMatch): DriverObservation {
  const diagnostics = readDiagnosticsWithinBoundary(match.filePath, CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT);
  if (diagnostics.kind === 'unavailable') return degradedDriver('diagnostics-unavailable', match);
  if (diagnostics.kind === 'overflow') return degradedDriver('diagnostics-overflow', match);
  const evidence = parseCurrentDiagnosticsRunEvidence(match, diagnostics.raw, CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT);
  if (evidence.kind === 'degraded') return degradedDriver(evidence.reason, match);
  const summarized = latestCoverage(evidence.records);
  return {
    kind: 'live',
    coverage: summarized.coverage,
    outcomes: summarized.outcomes,
    cursor: summarized.cursor,
    pid: match.pid,
    runId: match.runId
  };
}
