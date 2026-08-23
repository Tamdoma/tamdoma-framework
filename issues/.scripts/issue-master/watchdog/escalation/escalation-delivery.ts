#!/usr/bin/env bun

import { runSpawnSync, type SpawnSyncReturns } from '../../../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { ESCALATION_HOLD_MS, ESCALATION_REPEAT_MS } from '../../../issue-master-liveness';
import { listActivePairTargets, readActivePairTargetRunStatus, readConfig } from '../../../lifecycle';
import { ACTION_CLASSIFICATION, targetKey } from '../../../pair-orchestrator';
import { activePairTargetRef } from '../watchdog-contract';
import type {
  EscalationAction,
  EscalationDeliveryRequest,
  EscalationDeliveryResult,
  EscalationKnobs,
  EscalationWarningRecord
} from './escalation-model';
import { ESCALATION_DELIVERY_TIMEOUT_MS } from './escalation-model';

const ESCALATION_SENDER_SEGMENTS = ['broadcast-issue', 'scripts', 'discord-send.js'];
const ESCALATION_INSTALL_ROOTS = [
  ['.claude', 'skills'],
  ['.codex', 'skills'],
  ['.pi', 'agent', 'skills']
];

export function escalationSenderCandidates(controlRoot: string, homeDirectory: string): readonly string[] {
  return [
    path.join(controlRoot, 'skills', ...ESCALATION_SENDER_SEGMENTS),
    ...ESCALATION_INSTALL_ROOTS.map((root) => path.join(homeDirectory, ...root, ...ESCALATION_SENDER_SEGMENTS))
  ];
}

export function readEscalationConfig(controlRoot: string): EscalationKnobs {
  const escalation = readConfig(controlRoot).orchestrator?.escalation;
  return escalation === undefined
    ? { holdMs: ESCALATION_HOLD_MS, repeatMs: ESCALATION_REPEAT_MS }
    : { holdMs: escalation.hold_minutes * 60_000, repeatMs: escalation.repeat_minutes * 60_000 };
}

export function readHeldOperatorGates(controlRoot: string): readonly string[] {
  return listActivePairTargets(controlRoot, 'watchdog-escalation').flatMap((target): readonly string[] => {
    const statusRead = readActivePairTargetRunStatus(controlRoot, target);
    if (!('statusState' in statusRead) || statusRead.statusState === 'absent') return [];
    const token = statusRead.status.next_step;
    return ACTION_CLASSIFICATION[token].kind === 'operator-gate'
      ? [`${targetKey(activePairTargetRef(target))} ${token}`]
      : [];
  });
}

export function senderSecretStorePath(senderPath: string): string {
  return path.join(path.dirname(path.dirname(senderPath)), '.env');
}

export function resolveEscalationSender(
  controlRoot: string,
  homeDirectory: string
): { kind: 'resolved'; senderPath: string } | { kind: 'unresolved'; probedPaths: readonly string[] } {
  const candidates = escalationSenderCandidates(controlRoot, homeDirectory);
  const present = candidates.filter((candidate) => fs.existsSync(candidate));
  const senderPath = present.find((candidate) => fs.existsSync(senderSecretStorePath(candidate))) ?? present[0];
  return senderPath === undefined ? { kind: 'unresolved', probedPaths: candidates } : { kind: 'resolved', senderPath };
}

export function escalationSpawnRequest(
  senderPath: string,
  request: EscalationDeliveryRequest
): {
  args: readonly string[];
  command: string;
  options: { cwd: string; encoding: 'utf8'; input: string; timeout: number };
} {
  return {
    args: [senderPath, '--non-lifecycle'],
    command: 'bun',
    options: {
      cwd: request.controlRoot,
      encoding: 'utf8',
      input: JSON.stringify(request.payload),
      timeout: ESCALATION_DELIVERY_TIMEOUT_MS
    }
  };
}

export function classifyEscalationSpawn(
  senderPath: string,
  result: SpawnSyncReturns<string>
): EscalationDeliveryResult {
  if (result.error !== undefined)
    return {
      kind: 'delivery-failed',
      reason: result.error.message,
      status: result.status,
      stderr: result.stderr ?? ''
    };
  if (result.status !== 0)
    return {
      kind: 'delivery-failed',
      reason: `non-zero exit from ${senderPath}`,
      status: result.status,
      stderr: result.stderr ?? ''
    };
  return { kind: 'delivered' };
}

export function deliverEscalationPayload(request: EscalationDeliveryRequest): EscalationDeliveryResult {
  const resolution = resolveEscalationSender(request.controlRoot, os.homedir());
  if (resolution.kind === 'unresolved') return { kind: 'spawn-unresolvable', probedPaths: resolution.probedPaths };
  const spawnRequest = escalationSpawnRequest(resolution.senderPath, request);
  return classifyEscalationSpawn(
    resolution.senderPath,
    runSpawnSync(spawnRequest.command, spawnRequest.args, spawnRequest.options)
  );
}

export function escalationWarning(
  action: EscalationAction,
  result: Exclude<EscalationDeliveryResult, { kind: 'delivered' }>
): EscalationWarningRecord {
  return result.kind === 'spawn-unresolvable'
    ? { action, boundary: 'escalation', kind: 'spawn-unresolvable', probedPaths: result.probedPaths }
    : {
        action,
        boundary: 'escalation',
        kind: 'delivery-failed',
        reason: result.reason,
        status: result.status,
        stderr: result.stderr
      };
}
