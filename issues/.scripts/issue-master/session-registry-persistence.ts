import * as fs from 'node:fs';
import * as path from 'node:path';
import { randomUUID } from 'node:crypto';
import { renameAtomicSync } from '../atomic-rename';
import {
  encodeSessionRegistrySegment,
  parseSessionDeclaration,
  parseSessionRegistrationJournalEntry,
  renderSessionDeclaration,
  renderSessionRegistrationJournalEntry
} from './session-registry-codec';
import { BoundaryParseError } from './liveness-model';
import {
  SESSION_REGISTRATION_JOURNAL_FILENAME,
  SESSION_REGISTRATION_JOURNAL_MAX_ENTRIES,
  SESSION_REGISTRY_DIRECTORY,
  type ClaimantProcess,
  type SessionDeclaration,
  type SessionRegistrationJournalEntry,
  type SessionRegistryVerdict,
  type SessionTuple
} from './session-registry-model';

export interface RegistryFileSystem {
  readonly claimDirectory: (directory: string) => void;
  readonly directoryExists: (directory: string) => boolean;
  readonly makeDirectory: (directory: string) => void;
  readonly isDirectory: (filePath: string) => boolean;
  readonly now: () => number;
  readonly readDirectory: (directory: string) => readonly string[];
  readonly readText: (filePath: string) => string;
  readonly rename: (from: string, to: string) => void;
  readonly removeDirectory: (directory: string) => void;
  readonly sleep: (milliseconds: number) => void;
  readonly writeText: (filePath: string, raw: string) => void;
}

export interface AppendSessionRegistrationJournalEntryRequest {
  readonly controlRoot: string;
  readonly entry: SessionRegistrationJournalEntry;
  readonly timeoutMs: number;
  readonly filesystem?: RegistryFileSystem;
}

export interface ReadSessionRegistrationJournalRequest {
  readonly controlRoot: string;
  readonly tuple: SessionTuple;
  readonly filesystem?: RegistryFileSystem;
}

interface ReleaseSessionRegistrationJournalLockRequest {
  readonly directory: string;
  readonly tuple: SessionTuple;
  readonly filesystem: RegistryFileSystem;
  readonly journalPath: string;
}

function defaultFileSystem(): RegistryFileSystem {
  return {
    claimDirectory: (directory: string): void => fs.mkdirSync(directory),
    directoryExists: (directory: string): boolean => fs.existsSync(directory),
    makeDirectory: (directory: string): void => {
      fs.mkdirSync(directory, { recursive: true });
    },
    isDirectory: (filePath: string): boolean => fs.statSync(filePath).isDirectory(),
    now: (): number => Date.now(),
    readDirectory: (directory: string): readonly string[] => fs.readdirSync(directory),
    readText: (filePath: string): string => fs.readFileSync(filePath, 'utf8'),
    rename: (from: string, to: string): void => renameAtomicSync(from, to),
    removeDirectory: (directory: string): void => {
      fs.rmdirSync(directory);
    },
    sleep: (milliseconds: number): void => {
      const signal = new Int32Array(new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT));
      Atomics.wait(signal, 0, 0, milliseconds);
    },
    writeText: (filePath: string, raw: string): void => fs.writeFileSync(filePath, raw, 'utf8')
  };
}

export class SessionRegistryWriteError extends Error {
  readonly operation: 'lock' | 'write';
  readonly tuple: SessionTuple;

  constructor(operation: 'lock' | 'write', tuple: SessionTuple, message: string, cause?: Error) {
    super(`Session registry ${operation} failed for ${JSON.stringify(tuple)}: ${message}`, { cause });
    this.name = 'SessionRegistryWriteError';
    this.operation = operation;
    this.tuple = tuple;
  }
}

export class SessionRegistrationJournalError extends Error {
  readonly path: string;

  constructor(journalPath: string, message: string, cause?: Error) {
    super(`Session registration journal failed for ${journalPath}: ${message}`, { cause });
    this.name = 'SessionRegistrationJournalError';
    this.path = journalPath;
  }
}

export function sessionRegistryRoot(controlRoot: string): string {
  return path.join(controlRoot, SESSION_REGISTRY_DIRECTORY);
}

export function sessionTupleDirectory(controlRoot: string, tuple: SessionTuple): string {
  return path.join(
    sessionRegistryRoot(controlRoot),
    encodeSessionRegistrySegment(tuple.workspaceId),
    encodeSessionRegistrySegment(tuple.paneId)
  );
}

export function sessionRegistrationJournalPath(controlRoot: string, tuple: SessionTuple): string {
  return path.join(sessionTupleDirectory(controlRoot, tuple), SESSION_REGISTRATION_JOURNAL_FILENAME);
}

function declarationPath(directory: string, declaration: SessionDeclaration): string {
  return path.join(
    directory,
    `${encodeSessionRegistrySegment(declaration.sessionId)}-${encodeSessionRegistrySegment(declaration.declaredAt)}-${randomUUID()}.json`
  );
}

function lockPath(directory: string): string {
  return path.join(directory, '.lock');
}

function acquireTupleLock(
  directory: string,
  tuple: SessionTuple,
  deadlineAt: number,
  filesystem: RegistryFileSystem
): void {
  try {
    filesystem.makeDirectory(directory);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new SessionRegistryWriteError('lock', tuple, `could not create ${directory}`, error);
  }
  const lock = lockPath(directory);
  while (true) {
    try {
      filesystem.claimDirectory(lock);
      return;
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST')
        throw new SessionRegistryWriteError('lock', tuple, `could not claim ${lock}`, error);
      if (filesystem.now() >= deadlineAt)
        throw new SessionRegistryWriteError('lock', tuple, `timed out acquiring ${lock}`);
      filesystem.sleep(10);
    }
  }
}

function releaseTupleLock(directory: string, tuple: SessionTuple, filesystem: RegistryFileSystem): void {
  const lock = lockPath(directory);
  try {
    filesystem.removeDirectory(lock);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new SessionRegistryWriteError('lock', tuple, `could not release ${lock}`, error);
  }
}

function releaseSessionRegistrationJournalLock(request: ReleaseSessionRegistrationJournalLockRequest): void {
  try {
    releaseTupleLock(request.directory, request.tuple, request.filesystem);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new SessionRegistrationJournalError(request.journalPath, error.message, error);
  }
}

export function writeSessionDeclaration(
  controlRoot: string,
  declaration: SessionDeclaration,
  timeoutMs: number,
  filesystem: RegistryFileSystem = defaultFileSystem()
): void {
  const directory = sessionTupleDirectory(controlRoot, declaration);
  acquireTupleLock(directory, declaration, filesystem.now() + timeoutMs, filesystem);
  try {
    const target = declarationPath(directory, declaration);
    const temporary = `${target}.tmp-${process.pid}-${filesystem.now()}`;
    try {
      filesystem.writeText(temporary, renderSessionDeclaration(declaration));
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      throw new SessionRegistryWriteError('write', declaration, `could not write ${temporary}`, error);
    }
    try {
      filesystem.rename(temporary, target);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      throw new SessionRegistryWriteError('write', declaration, `could not publish ${target}`, error);
    }
  } finally {
    releaseTupleLock(directory, declaration, filesystem);
  }
}

export function appendSessionRegistrationJournalEntry(request: AppendSessionRegistrationJournalEntryRequest): void {
  const filesystem = request.filesystem ?? defaultFileSystem();
  const directory = sessionTupleDirectory(request.controlRoot, request.entry);
  const target = sessionRegistrationJournalPath(request.controlRoot, request.entry);
  try {
    acquireTupleLock(directory, request.entry, filesystem.now() + request.timeoutMs, filesystem);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new SessionRegistrationJournalError(target, error.message, error);
  }
  try {
    const existing = filesystem.directoryExists(target) ? filesystem.readText(target) : '';
    const lines = existing.split(/\r?\n/).filter((line) => line.length > 0);
    const bounded = [...lines, renderSessionRegistrationJournalEntry(request.entry)].slice(
      -SESSION_REGISTRATION_JOURNAL_MAX_ENTRIES
    );
    const temporary = `${target}.tmp-${process.pid}-${filesystem.now()}`;
    filesystem.writeText(temporary, bounded.join('\n'));
    filesystem.rename(temporary, target);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new SessionRegistrationJournalError(target, error.message, error);
  } finally {
    releaseSessionRegistrationJournalLock({ directory, tuple: request.entry, filesystem, journalPath: target });
  }
}

export function readSessionRegistrationJournal(
  request: ReadSessionRegistrationJournalRequest
): readonly SessionRegistrationJournalEntry[] {
  const filesystem = request.filesystem ?? defaultFileSystem();
  const target = sessionRegistrationJournalPath(request.controlRoot, request.tuple);
  if (!filesystem.directoryExists(target)) return [];
  return filesystem
    .readText(target)
    .split(/\r?\n/)
    .filter((line) => line.length > 0)
    .map((line, index) => parseSessionRegistrationJournalEntry(line, `${target}:${index + 1}`));
}

export function readSessionDeclarations(
  controlRoot: string,
  tuple: SessionTuple,
  filesystem: RegistryFileSystem = defaultFileSystem()
): readonly SessionDeclaration[] {
  const directory = sessionTupleDirectory(controlRoot, tuple);
  if (!filesystem.directoryExists(directory)) return [];
  return filesystem
    .readDirectory(directory)
    .filter((entry) => entry.endsWith('.json'))
    .sort()
    .map((entry) =>
      parseSessionDeclaration(filesystem.readText(path.join(directory, entry)), path.join(directory, entry))
    )
    .map((entry) => {
      if (entry.workspaceId !== tuple.workspaceId || entry.paneId !== tuple.paneId)
        throw new BoundaryParseError(
          'session-registry',
          directory,
          `candidate tuple ${JSON.stringify({ workspaceId: entry.workspaceId, paneId: entry.paneId })} does not match directory tuple ${JSON.stringify(tuple)}`
        );
      return entry;
    });
}

function claimantKey(declaration: SessionDeclaration): string {
  return `${declaration.claimantPid}\u0000${declaration.claimantStartedAt}\u0000${declaration.claimantExecutable}`;
}

function latestClaim(declarations: readonly SessionDeclaration[]): SessionDeclaration | null {
  const latest = [...declarations].sort((left, right) => right.declaredAt.localeCompare(left.declaredAt));
  if (latest.length === 0) return null;
  const newest = latest.filter((candidate) => candidate.declaredAt === latest[0].declaredAt);
  return new Set(newest.map((candidate) => candidate.sessionId)).size === 1 ? newest[0] : null;
}

export function classifySessionDeclarations(
  declarations: readonly SessionDeclaration[],
  claimantMatches: (declaration: SessionDeclaration) => boolean
): SessionRegistryVerdict {
  if (declarations.length === 0) return { kind: 'absent' };
  const live = declarations.filter(claimantMatches);
  if (live.length === 0) return { kind: 'claimant-mismatch' };
  const groups = new Map<string, SessionDeclaration[]>();
  for (const declaration of live) {
    const existing = groups.get(claimantKey(declaration)) ?? [];
    groups.set(claimantKey(declaration), [...existing, declaration]);
  }
  const collapsed = [...groups.values()].map(latestClaim);
  if (collapsed.some((candidate) => candidate === null)) return { kind: 'ambiguous-claimant', candidates: live };
  const candidates = collapsed.filter((candidate): candidate is SessionDeclaration => candidate !== null);
  const selected = candidates[0];
  return candidates.length === 1 && selected !== undefined
    ? { kind: 'selected', declaration: selected }
    : { kind: 'ambiguous-claimant', candidates };
}

// A dead recorded claimant process does not disprove the session: the pid was only a proxy
// for "this session occupies this pane", and Herdr's own agent recognition at the pane is a
// stronger live witness. Without this fallback, a host-process restart leaves the lane
// permanently claimant-mismatched — no wakes, no context bridge, no rotation dispatch —
// until a fresh SessionStart happens to rewrite the declaration.
export function classifyWithRecognitionFallback(
  declarations: readonly SessionDeclaration[],
  claimantMatches: (declaration: SessionDeclaration) => boolean,
  recognizedSessionId: string | null
): SessionRegistryVerdict {
  const byProcess = classifySessionDeclarations(declarations, claimantMatches);
  if (byProcess.kind !== 'claimant-mismatch' || recognizedSessionId === null) return byProcess;
  const recognized = declarations.filter((declaration) => declaration.sessionId === recognizedSessionId);
  const latest = latestClaim(recognized);
  return latest === null ? byProcess : { kind: 'selected', declaration: latest };
}

export function claimantMatchesProcess(declaration: SessionDeclaration, process: ClaimantProcess | undefined): boolean {
  return (
    process !== undefined &&
    process.pid === declaration.claimantPid &&
    process.startedAt === declaration.claimantStartedAt &&
    process.executable === declaration.claimantExecutable
  );
}
