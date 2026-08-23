import { runSpawnSync } from '../child-process';
import { processTableCommand, type CommandRequest } from '../pair-orchestrator';
import { BoundaryParseError, CommandExecutionError } from './liveness-model';
import {
  claimantMatchesProcess,
  classifySessionDeclarations,
  readSessionDeclarations
} from './session-registry-persistence';
import type { ClaimantProcess, SessionRegistryVerdict, SessionTuple } from './session-registry-model';

export interface ProcessRow extends ClaimantProcess {
  readonly parentPid: number;
}

export interface ProcessObservation {
  readonly rows: readonly ProcessRow[];
}

export interface ProcessObservationDependencies {
  readonly run: (request: CommandRequest) => string;
  readonly warn: (line: string) => void;
}

function defaultDependencies(): ProcessObservationDependencies {
  return {
    warn: (line: string): void => {
      process.stderr.write(`${line}\n`);
    },
    run: (request: CommandRequest): string => {
      const result = runSpawnSync(request.command, [...request.args], {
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
        throw new CommandExecutionError(
          request,
          result.status,
          result.stdout ?? '',
          result.stderr ?? '',
          'non-zero exit'
        );
      return result.stdout ?? '';
    }
  };
}

function parsePosixRows(raw: string): readonly ProcessRow[] {
  return raw
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const match = /^\s*(\d+)\s+(\d+)\s+(.{24})\s+(.+)$/.exec(line);
      if (match === null)
        throw new BoundaryParseError('process-table', 'ps stdout', `could not parse row ${JSON.stringify(line)}`);
      return {
        pid: Number(match[1]),
        parentPid: Number(match[2]),
        startedAt: match[3].trim(),
        executable: match[4].trim()
      };
    });
}

// A timed-out enumeration killed mid-write can flush a truncated stream whose exit still reads
// clean; that parse failure is the same transient class as the timeout itself, unlike a shape
// refusal, which is deterministic and must not be retried into.
class TornProcessTableError extends BoundaryParseError {}

function parseWindowsRows(raw: string): readonly ProcessRow[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch (error) {
    if (error instanceof SyntaxError)
      throw new TornProcessTableError('process-table', 'PowerShell stdout', error.message);
    throw error;
  }
  const records: readonly unknown[] = Array.isArray(parsed) ? parsed : [parsed];
  return records.map((record) => {
    if (typeof record !== 'object' || record === null || Array.isArray(record))
      throw new BoundaryParseError('process-table', 'PowerShell stdout', 'expected a process object');
    const row = record as Record<string, unknown>;
    if (Object.keys(row).sort().join('|') !== ['CreationDate', 'Name', 'ParentProcessId', 'ProcessId'].sort().join('|'))
      throw new BoundaryParseError('process-table', 'PowerShell stdout', 'expected exact process fields');
    if (
      typeof row.ProcessId !== 'number' ||
      typeof row.ParentProcessId !== 'number' ||
      typeof row.CreationDate !== 'string' ||
      typeof row.Name !== 'string'
    )
      throw new BoundaryParseError('process-table', 'PowerShell stdout', 'expected exact process fields');
    return { pid: row.ProcessId, parentPid: row.ParentProcessId, startedAt: row.CreationDate, executable: row.Name };
  });
}

export const PROCESS_OBSERVATION_ATTEMPTS = 3;

// A loaded machine can push one CIM/ps enumeration past its 5000ms bound or tear its output; a
// lone transient failure must not kill a supervising caller, so the whole observation attempt —
// spawn and parse — retries together and only the exhausted last error propagates.
export function observeProcessTable(
  dependencies: ProcessObservationDependencies = defaultDependencies(),
  platform: NodeJS.Platform = process.platform
): ProcessObservation {
  const request = processTableCommand(platform, 5_000);
  for (let attempt = 1; ; attempt += 1) {
    try {
      const raw = dependencies.run(request);
      return { rows: platform === 'win32' ? parseWindowsRows(raw) : parsePosixRows(raw) };
    } catch (error) {
      const transient = error instanceof CommandExecutionError || error instanceof TornProcessTableError;
      if (!transient || attempt === PROCESS_OBSERVATION_ATTEMPTS) throw error;
      dependencies.warn(
        JSON.stringify({
          boundary: 'process-table',
          attempt,
          attempts: PROCESS_OBSERVATION_ATTEMPTS,
          command: request.command,
          timeoutMs: request.timeoutMs,
          message: error.message
        })
      );
    }
  }
}

export function selectDurableClaudeClaimant(observation: ProcessObservation, hookPid: number): ClaimantProcess | null {
  const byPid = new Map(observation.rows.map((row) => [row.pid, row]));
  let current = byPid.get(hookPid);
  const visited = new Set<number>();
  while (current !== undefined) {
    if (visited.has(current.pid))
      throw new BoundaryParseError('process-table', 'claimant ancestry', `cycle at pid ${current.pid}`);
    visited.add(current.pid);
    current = byPid.get(current.parentPid);
    if (current !== undefined && /(?:^|[\\/])claude(?:\.exe)?$/i.test(current.executable))
      return { pid: current.pid, startedAt: current.startedAt, executable: current.executable };
  }
  return null;
}

export function observeSessionRegistryVerdict(
  controlRoot: string,
  tuple: SessionTuple,
  dependencies?: ProcessObservationDependencies,
  platform?: NodeJS.Platform
): SessionRegistryVerdict {
  const observation = observeProcessTable(dependencies, platform);
  const byPid = new Map(observation.rows.map((row) => [row.pid, row]));
  return classifySessionDeclarations(readSessionDeclarations(controlRoot, tuple), (declaration) =>
    claimantMatchesProcess(declaration, byPid.get(declaration.claimantPid))
  );
}
