#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { renameAtomicSync } from '../atomic-rename';
import type { FileLockRequest } from '../lifecycle';
import { normalizeRepoPath, pauseForRunStatusHook, withFileLock } from '../lifecycle';
import { parseTaskRecoveryPacket, renderTaskRecoveryPacket } from './recovery-codec';
import type { RecoveryEvidenceEffects } from './recovery-fingerprint';
import { observeRecoveryEvidence } from './recovery-fingerprint';
import type {
  TaskRecoveryIdentity,
  TaskRecoveryNarrative,
  TaskRecoveryPacket,
  TaskRecoveryStatus
} from './recovery-model';
import {
  TASK_RECOVERY_DIRECTORY,
  TASK_RECOVERY_PACKET_EXTENSION,
  taskRecoveryPacketFileName,
  taskRecoveryPacket,
  taskRecoveryTargetSegment
} from './recovery-model';

export interface TaskRecoveryWrite {
  packet: TaskRecoveryPacket;
  filePath: string;
}

export function taskRecoveryDirectory(controlRoot: string): string {
  return path.join(controlRoot, ...TASK_RECOVERY_DIRECTORY.split('/'));
}

export function taskRecoveryTargetDirectory(controlRoot: string, targetKey: string): string {
  return path.join(taskRecoveryDirectory(controlRoot), taskRecoveryTargetSegment(targetKey));
}

export function taskRecoveryPacketPath(controlRoot: string, identity: TaskRecoveryIdentity): string {
  return path.join(
    taskRecoveryTargetDirectory(controlRoot, identity.targetKey),
    taskRecoveryPacketFileName(identity.semanticStep)
  );
}

export interface TaskRecoveryClearResult {
  outcome: 'cleared' | 'absent';
  targetKey: string;
  removed: readonly string[];
}

// The semantic steps a target directory currently holds, named the way a packet path names them.
// An absent directory holds none; a caller that needs to tell absence from emptiness checks the
// directory itself.
export function taskRecoveryPacketSteps(directory: string): readonly string[] {
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory)
    .filter((entry) => entry.endsWith(TASK_RECOVERY_PACKET_EXTENSION))
    .map((entry) => entry.slice(0, -TASK_RECOVERY_PACKET_EXTENSION.length))
    .sort();
}

// Packets are per-target operational state, so they are consumed the way the token ledger is: the
// merge that removes the issue folder clears the target's directory. Every target — including each
// series leaf — owns its own directory, so a clear can never reach a sibling's packets. Without it a
// reused slug would resume at a predecessor's next action.
export function clearTaskRecoveryPackets(request: { controlRoot: string; targetKey: string }): TaskRecoveryClearResult {
  const directory = taskRecoveryTargetDirectory(request.controlRoot, request.targetKey);
  if (!fs.existsSync(directory)) return { outcome: 'absent', targetKey: request.targetKey, removed: [] };
  const removed = taskRecoveryPacketSteps(directory);
  fs.rmSync(directory, { recursive: true, force: true });
  return { outcome: 'cleared', targetKey: request.targetKey, removed };
}

export function readTaskRecoveryPacket(request: {
  controlRoot: string;
  identity: TaskRecoveryIdentity;
}): TaskRecoveryPacket | undefined {
  const filePath = taskRecoveryPacketPath(request.controlRoot, request.identity);
  if (!fs.existsSync(filePath)) return undefined;
  const packet = parseTaskRecoveryPacket(fs.readFileSync(filePath, 'utf8'), path.basename(filePath));
  if (packet.targetKey !== request.identity.targetKey || packet.semanticStep !== request.identity.semanticStep)
    throw new Error(
      `Task recovery packet identity conflict ${JSON.stringify({ filePath, stored: { targetKey: packet.targetKey, semanticStep: packet.semanticStep }, requested: request.identity })}`
    );
  return packet;
}

// `withFileLock` creates its lock directory non-recursively, so the packet's parent directory has to
// exist before the lock is acquired rather than at write time.
function ensurePacketDirectory(filePath: string): string {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return filePath;
}

// The lock is per packet file, so two targets — and two semantic steps of one target — never block
// each other. Lock directories land beside the packet under the gitignored run root.
function packetLockRequest(controlRoot: string, filePath: string): FileLockRequest {
  return {
    filePath,
    displayPath: normalizeRepoPath(path.relative(controlRoot, filePath)),
    purpose: 'task-recovery'
  };
}

// The seam the cross-process concurrency self-test pauses at: inside the lock, after the read and
// the observation, before the write.
export const TASK_RECOVERY_WRITE_HOOK_STAGE = 'task-recovery-before-write';

// The unconditional write. A temp file plus rename never leaves a reader a half-written packet;
// arbitration between writers belongs to the callers below, which hold the packet lock.
export function writeTaskRecoveryPacket(request: {
  controlRoot: string;
  packet: TaskRecoveryPacket;
}): TaskRecoveryWrite {
  const identity: TaskRecoveryIdentity = {
    targetKey: request.packet.targetKey,
    semanticStep: request.packet.semanticStep
  };
  const filePath = ensurePacketDirectory(taskRecoveryPacketPath(request.controlRoot, identity));
  const temporaryPath = `${filePath}.write-${process.pid}`;
  fs.writeFileSync(temporaryPath, renderTaskRecoveryPacket(request.packet), 'utf8');
  renameAtomicSync(temporaryPath, filePath);
  return { packet: request.packet, filePath };
}

export interface TaskRecoveryRefreshRequest {
  controlRoot: string;
  worktreePath: string;
  identity: TaskRecoveryIdentity;
  narrative: TaskRecoveryNarrative;
  effects: RecoveryEvidenceEffects;
}

// A refresh re-observes the worktree and rewrites the packet. It is the only narrative write path
// for a live step: the caller states the narrative, the script states the evidence. Read, observe,
// and write run under the packet lock, so two refreshes serialize instead of silently discarding one
// narrative through interleaved read-modify-write.
export function refreshTaskRecoveryPacket(request: TaskRecoveryRefreshRequest): TaskRecoveryWrite {
  const filePath = ensurePacketDirectory(taskRecoveryPacketPath(request.controlRoot, request.identity));
  return withFileLock(packetLockRequest(request.controlRoot, filePath), () => {
    const existing = readTaskRecoveryPacket({ controlRoot: request.controlRoot, identity: request.identity });
    const evidence = observeRecoveryEvidence({
      worktreePath: request.worktreePath,
      planPath: request.narrative.planPath,
      effects: request.effects
    });
    pauseForRunStatusHook(TASK_RECOVERY_WRITE_HOOK_STAGE);
    return writeTaskRecoveryPacket({
      controlRoot: request.controlRoot,
      packet: taskRecoveryPacket({
        ...(existing === undefined ? {} : { existing }),
        identity: request.identity,
        narrative: request.narrative,
        evidence
      })
    });
  });
}

export type TaskRecoveryMarkResult =
  | { outcome: 'marked'; packet: TaskRecoveryPacket; filePath: string }
  | { outcome: 'absent'; identity: TaskRecoveryIdentity };

// The status-only transition, beside `refreshTaskRecoveryPacket` the way the lifecycle's
// `status-write` sits beside `status-record`. An observer outside the step — the pair driver, an
// operator — may restate the status; narrative, evidence, fingerprint, and commits stay owned by the
// agent holding the step. An agent that died before its first refresh leaves no packet, which is a
// legitimate case, so an absent packet is reported rather than raised and the recovery decision
// falls through to `reconstruct`.
export function markTaskRecoveryPacket(request: {
  controlRoot: string;
  identity: TaskRecoveryIdentity;
  status: TaskRecoveryStatus;
  now: () => string;
}): TaskRecoveryMarkResult {
  const filePath = taskRecoveryPacketPath(request.controlRoot, request.identity);
  if (!fs.existsSync(path.dirname(filePath))) return { outcome: 'absent', identity: request.identity };
  return withFileLock(packetLockRequest(request.controlRoot, filePath), () => {
    const existing = readTaskRecoveryPacket({ controlRoot: request.controlRoot, identity: request.identity });
    if (existing === undefined) return { outcome: 'absent', identity: request.identity };
    const write = writeTaskRecoveryPacket({
      controlRoot: request.controlRoot,
      packet: { ...existing, status: request.status, updatedAt: request.now() }
    });
    return { outcome: 'marked', packet: write.packet, filePath: write.filePath };
  });
}
