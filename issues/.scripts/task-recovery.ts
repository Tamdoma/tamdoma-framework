#!/usr/bin/env bun

import { runExecFileSync } from './child-process';
import * as fs from 'fs';
import { RUN_STATUS_TOKENS, artifactTargetKey, normalizeRepoPath, readConfig, resolveControlRoot } from './lifecycle';
import type { RunStatusToken } from './lifecycle';
import { parseTaskRecoveryFindings } from './task-recovery/recovery-codec';
import {
  diffFingerprint,
  nodeRecoveryEvidenceEffects,
  observeChangedFiles
} from './task-recovery/recovery-fingerprint';
import { TASK_RECOVERY_ROLES, TASK_RECOVERY_STATUSES } from './task-recovery/recovery-model';
import type { TaskRecoveryIdentity, TaskRecoveryNarrative } from './task-recovery/recovery-model';
import { decideTaskRecovery } from './task-recovery/recovery-policy';
import {
  clearTaskRecoveryPackets,
  markTaskRecoveryPacket,
  readTaskRecoveryPacket,
  refreshTaskRecoveryPacket
} from './task-recovery/recovery-store';

// Stable capability contract. Chunks 06, 13, and 17 consume the fingerprint and the packet through
// this entry module rather than deep-importing the domain.
export {
  ABSENT_CONTENT_DIGEST,
  DIFF_FINGERPRINT_ALGORITHM,
  contentDigest,
  diffFingerprint,
  nodeRecoveryEvidenceEffects,
  observeBaseChangedFiles,
  observeChangedFiles,
  observeRecoveryEvidence
} from './task-recovery/recovery-fingerprint';
export type {
  BaseChangedFilesObservation,
  ChangedFileDigest,
  RecoveryEvidenceEffects
} from './task-recovery/recovery-fingerprint';
export {
  TASK_RECOVERY_DIRECTORY,
  TASK_RECOVERY_FINDING_SEVERITIES,
  TASK_RECOVERY_PACKET_EXTENSION,
  TASK_RECOVERY_PROTOCOL,
  TASK_RECOVERY_ROLES,
  TASK_RECOVERY_STATUSES,
  taskRecoveryCommits,
  taskRecoveryPacket
} from './task-recovery/recovery-model';
export type {
  TaskRecoveryEvidence,
  TaskRecoveryFinding,
  TaskRecoveryFindingSeverity,
  TaskRecoveryIdentity,
  TaskRecoveryNarrative,
  TaskRecoveryPacket,
  TaskRecoveryRole,
  TaskRecoveryStatus
} from './task-recovery/recovery-model';
export {
  parseTaskRecoveryFindings,
  parseTaskRecoveryPacket,
  renderTaskRecoveryPacket
} from './task-recovery/recovery-codec';
export {
  TASK_RECOVERY_WRITE_HOOK_STAGE,
  clearTaskRecoveryPackets,
  markTaskRecoveryPacket,
  readTaskRecoveryPacket,
  refreshTaskRecoveryPacket,
  taskRecoveryDirectory,
  taskRecoveryPacketPath,
  taskRecoveryPacketSteps,
  taskRecoveryTargetDirectory,
  writeTaskRecoveryPacket
} from './task-recovery/recovery-store';
export type { TaskRecoveryClearResult, TaskRecoveryMarkResult } from './task-recovery/recovery-store';
export { decideTaskRecovery } from './task-recovery/recovery-policy';
export type { TaskRecoveryDecision } from './task-recovery/recovery-policy';

const USAGE =
  'Usage: task-recovery.ts <write|read|status|mark> <issue <slug>|series <series> <leaf>> <semantic-step> [flags] OR task-recovery.ts clear <issue <slug>|series <series> <leaf>>';

const SINGLE_FLAGS: readonly string[] = [
  '--role',
  '--status',
  '--worktree',
  '--plan',
  '--last-completed',
  '--next-action',
  '--parent-session',
  '--worker-session',
  '--findings'
];

const REPEATED_FLAGS: readonly string[] = ['--completed', '--open', '--verification'];

interface Flags {
  single: ReadonlyMap<string, string>;
  repeated: ReadonlyMap<string, readonly string[]>;
}

export function parseTaskRecoveryFlags(args: readonly string[]): Flags {
  const single = new Map<string, string>();
  const repeated = new Map<string, readonly string[]>();
  for (let index = 0; index < args.length; index += 2) {
    const flag = args[index];
    const value = args[index + 1];
    if (value === undefined) throw new Error(`Flag ${JSON.stringify(flag)} requires a value`);
    if (SINGLE_FLAGS.includes(flag)) {
      if (single.has(flag)) throw new Error(`Flag ${flag} may appear at most once`);
      single.set(flag, value);
    } else if (REPEATED_FLAGS.includes(flag)) {
      repeated.set(flag, [...(repeated.get(flag) ?? []), value]);
    } else throw new Error(`Unknown flag ${JSON.stringify(flag)}\n${USAGE}`);
  }
  return { single, repeated };
}

function requiredFlag(flags: Flags, name: string): string {
  const value = flags.single.get(name);
  if (value === undefined) throw new Error(`${name} is required\n${USAGE}`);
  return value;
}

function flagOneOf<Value extends string>(value: string, allowed: readonly Value[], name: string): Value {
  const match = allowed.find((option) => option === value);
  if (match === undefined) throw new Error(`${name} must be one of ${allowed.join(', ')}`);
  return match;
}

export function parseTaskRecoveryTarget(args: readonly string[]): { targetKey: string; rest: readonly string[] } {
  const [kind, ...tail] = args;
  if (kind === 'issue' && tail[0] !== undefined)
    return { targetKey: artifactTargetKey({ target: 'issue', slug: tail[0] }), rest: tail.slice(1) };
  if (kind === 'series' && tail[0] !== undefined && tail[1] !== undefined)
    return {
      targetKey: artifactTargetKey({ target: 'series', series: tail[0], leaf: tail[1] }),
      rest: tail.slice(2)
    };
  throw new Error(USAGE);
}

export function parseTaskRecoverySemanticStep(value: string | undefined): RunStatusToken {
  const token = RUN_STATUS_TOKENS.find((candidate) => candidate === value);
  if (token === undefined) throw new Error(`Unknown semantic step ${JSON.stringify(value)}\n${USAGE}`);
  return token;
}

function parseIdentity(args: readonly string[]): { identity: TaskRecoveryIdentity; flags: Flags } {
  const { targetKey, rest } = parseTaskRecoveryTarget(args);
  return {
    identity: { targetKey, semanticStep: parseTaskRecoverySemanticStep(rest[0]) },
    flags: parseTaskRecoveryFlags(rest.slice(1))
  };
}

function narrativeFrom(flags: Flags): TaskRecoveryNarrative {
  const parentSessionId = flags.single.get('--parent-session');
  const workerSessionId = flags.single.get('--worker-session');
  const findingsPath = flags.single.get('--findings');
  return {
    role: flagOneOf(requiredFlag(flags, '--role'), TASK_RECOVERY_ROLES, '--role'),
    status: flagOneOf(requiredFlag(flags, '--status'), TASK_RECOVERY_STATUSES, '--status'),
    planPath: requiredFlag(flags, '--plan'),
    ...(parentSessionId === undefined ? {} : { parentSessionId }),
    ...(workerSessionId === undefined ? {} : { workerSessionId }),
    completedChecklistIds: flags.repeated.get('--completed') ?? [],
    openChecklistIds: flags.repeated.get('--open') ?? [],
    verificationEntryIds: flags.repeated.get('--verification') ?? [],
    findings:
      findingsPath === undefined ? [] : parseTaskRecoveryFindings(fs.readFileSync(findingsPath, 'utf8'), findingsPath),
    lastCompletedAction: requiredFlag(flags, '--last-completed'),
    nextExactAction: requiredFlag(flags, '--next-action')
  };
}

function controlRootFromCwd(): string {
  const execRoot = runExecFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  return resolveControlRoot(execRoot, readConfig(execRoot));
}

function emit(payload: unknown): void {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

function runWrite(args: readonly string[]): void {
  const { identity, flags } = parseIdentity(args);
  const write = refreshTaskRecoveryPacket({
    controlRoot: controlRootFromCwd(),
    worktreePath: requiredFlag(flags, '--worktree'),
    identity,
    narrative: narrativeFrom(flags),
    effects: nodeRecoveryEvidenceEffects
  });
  emit({ outcome: 'written', filePath: normalizeRepoPath(write.filePath), packet: write.packet });
}

function runRead(args: readonly string[]): void {
  const { identity, flags } = parseIdentity(args);
  if (flags.single.size !== 0 || flags.repeated.size !== 0) throw new Error(`read accepts no flags\n${USAGE}`);
  const packet = readTaskRecoveryPacket({ controlRoot: controlRootFromCwd(), identity });
  emit(packet === undefined ? { outcome: 'absent', ...identity } : { outcome: 'present', packet });
}

function runStatus(args: readonly string[]): void {
  const { identity, flags } = parseIdentity(args);
  const worktreePath = requiredFlag(flags, '--worktree');
  const packet = readTaskRecoveryPacket({ controlRoot: controlRootFromCwd(), identity });
  const observedFingerprint = diffFingerprint(
    observeChangedFiles({ worktreePath, effects: nodeRecoveryEvidenceEffects })
  );
  emit({ ...identity, observedFingerprint, decision: decideTaskRecovery({ packet, observedFingerprint }) });
}

function runMark(args: readonly string[]): void {
  const { identity, flags } = parseIdentity(args);
  if (flags.single.size !== 1 || flags.repeated.size !== 0) throw new Error(`mark accepts --status only\n${USAGE}`);
  const result = markTaskRecoveryPacket({
    controlRoot: controlRootFromCwd(),
    identity,
    status: flagOneOf(requiredFlag(flags, '--status'), TASK_RECOVERY_STATUSES, '--status'),
    now: () => nodeRecoveryEvidenceEffects.now()
  });
  emit(
    result.outcome === 'absent'
      ? { outcome: 'absent', ...result.identity }
      : { outcome: 'marked', filePath: normalizeRepoPath(result.filePath), packet: result.packet }
  );
}

function runClear(args: readonly string[]): void {
  const { targetKey, rest } = parseTaskRecoveryTarget(args);
  if (rest.length !== 0) throw new Error(`clear takes a target only, with no semantic step\n${USAGE}`);
  emit(clearTaskRecoveryPackets({ controlRoot: controlRootFromCwd(), targetKey }));
}

export function runTaskRecoveryCli(argv: readonly string[]): void {
  const [verb, ...args] = argv;
  if (verb === 'write') return runWrite(args);
  if (verb === 'read') return runRead(args);
  if (verb === 'status') return runStatus(args);
  if (verb === 'mark') return runMark(args);
  if (verb === 'clear') return runClear(args);
  throw new Error(USAGE);
}

if (import.meta.main) {
  if (process.argv[2] === '--self-test' && process.argv.length === 3) {
    import('./task-recovery/recovery-self-test')
      .then(({ runTaskRecoverySelfTest }) => {
        runTaskRecoverySelfTest();
        console.log('task-recovery: self-test ok');
      })
      .catch((error: Error) => {
        process.stderr.write(`${error.message}\n`);
        process.exitCode = 1;
      });
  } else runTaskRecoveryCli(process.argv.slice(2));
}
