#!/usr/bin/env bun

import {
  BoundaryParseError,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  parseJson,
  required
} from './command-boundaries';
import type { ConfiguredPromptKey } from './diagnostics-boundaries';
import type { DriverRunStatusToken, JsonValue } from './driver-model';
import { DRIVER_RUN_STATUS_TOKENS } from './driver-model';
import type { ChildRole, SemanticExecutionPolicy } from '../lifecycle/execution-policy';
import { resolveExecutionPolicy } from '../lifecycle/execution-policy';
import { semanticStepToken } from './step-tokens';

export const CHILD_REGISTRY_PROTOCOL = 'child-registry/v1' as const;

export const CHILD_REGISTRY_DIRECTORY = 'issues/run/child-registry';

export const CHILD_REGISTRY_STATUSES = ['live', 'completed', 'failed'] as const;

export type ChildRegistryStatus = (typeof CHILD_REGISTRY_STATUSES)[number];

export interface ChildRegistryIdentity {
  targetKey: string;
  semanticStep: DriverRunStatusToken;
  diffFingerprint: string;
  childRole: ChildRole;
}

// `<target>|<semantic-step>|<diff-fingerprint>|<child-role>`, exactly as the plan states it. The
// fingerprint is the worktree diff fingerprint the `task-recovery.ts` facade defines, so a spawn
// identity, a recovery packet, and a verification entry all name the same worktree revision — and a
// changed worktree therefore yields a new identity rather than a duplicate of the old one.
export function childRegistryIdentity(identity: ChildRegistryIdentity): string {
  return [identity.targetKey, identity.semanticStep, identity.diffFingerprint, identity.childRole].join('|');
}

export interface ChildRegistryRecord {
  protocol: typeof CHILD_REGISTRY_PROTOCOL;
  identity: string;
  targetKey: string;
  semanticStep: DriverRunStatusToken;
  diffFingerprint: string;
  childRole: ChildRole;
  status: ChildRegistryStatus;
  // Where the finished child's result lives — a `bounded-qa/v1` document path, a transcript
  // locator. The registry never carries the result itself: reuse means reading the pointer.
  resultPointer?: string;
  startedAt: string;
  updatedAt: string;
}

const RECORD_KEYS: readonly string[] = [
  'protocol',
  'identity',
  'targetKey',
  'semanticStep',
  'diffFingerprint',
  'childRole',
  'status',
  'resultPointer',
  'startedAt',
  'updatedAt'
];

export const CHILD_ROLES: readonly ChildRole[] = ['bounded-qa', 'bounded-delta-verifier', 'bounded-judgment'];

export function parseChildRegistryRecord(raw: string, source: string): ChildRegistryRecord {
  const record = asObject(parseJson(raw, source), source);
  assertExactKeys(record, RECORD_KEYS, source);
  const text = (key: string): string => asString(required(record, key, source), `${source}.${key}`);
  if (text('protocol') !== CHILD_REGISTRY_PROTOCOL)
    throw new BoundaryParseError('JSON', `${source}.protocol`, `expected ${CHILD_REGISTRY_PROTOCOL}`);
  const identity: ChildRegistryIdentity = {
    targetKey: text('targetKey'),
    semanticStep: assertOneOf(text('semanticStep'), DRIVER_RUN_STATUS_TOKENS, `${source}.semanticStep`),
    diffFingerprint: text('diffFingerprint'),
    childRole: assertOneOf(text('childRole'), CHILD_ROLES, `${source}.childRole`)
  };
  const declared = text('identity');
  if (declared !== childRegistryIdentity(identity))
    throw new BoundaryParseError('JSON', `${source}.identity`, 'does not match its own identity fields');
  const resultPointer = record.resultPointer === undefined ? undefined : text('resultPointer');
  return {
    protocol: CHILD_REGISTRY_PROTOCOL,
    identity: declared,
    ...identity,
    status: assertOneOf(text('status'), CHILD_REGISTRY_STATUSES, `${source}.status`),
    ...(resultPointer === undefined ? {} : { resultPointer }),
    startedAt: text('startedAt'),
    updatedAt: text('updatedAt')
  };
}

// Fixed key order, so a re-render of a parsed record is byte-identical to the file it came from.
export function renderChildRegistryRecord(record: ChildRegistryRecord): string {
  const ordered = RECORD_KEYS.flatMap((key): readonly (readonly [string, JsonValue])[] => {
    const value = record[key as keyof ChildRegistryRecord];
    return value === undefined ? [] : [[key, value]];
  });
  return `${JSON.stringify(Object.fromEntries(ordered), null, 2)}\n`;
}

export function childRegistryRecord(request: {
  identity: ChildRegistryIdentity;
  status: ChildRegistryStatus;
  resultPointer?: string;
  startedAt: string;
  updatedAt: string;
}): ChildRegistryRecord {
  return {
    protocol: CHILD_REGISTRY_PROTOCOL,
    identity: childRegistryIdentity(request.identity),
    ...request.identity,
    status: request.status,
    ...(request.resultPointer === undefined ? {} : { resultPointer: request.resultPointer }),
    startedAt: request.startedAt,
    updatedAt: request.updatedAt
  };
}

export type ChildSpawnRefusal = 'zero-child-budget' | 'role-not-allowed' | 'child-budget-exhausted';

// Every outcome is either a spawn of a genuinely new identity or something other than a spawn.
// There is deliberately no branch that starts a second child for an identity that already exists,
// and none that replaces a failed child: a failed identity yields a recovery decision the parent
// makes, which is where the observed several-QA-attempts-in-seconds failure was manufactured.
export type ChildSpawnDecision =
  | { kind: 'spawn'; identity: string }
  | { kind: 'reuse-result'; record: ChildRegistryRecord }
  | { kind: 'query-existing'; record: ChildRegistryRecord }
  | { kind: 'require-recovery-decision'; record: ChildRegistryRecord }
  | { kind: 'parent-performs'; reason: 'no-spawn-capability' }
  | { kind: 'refuse'; reason: ChildSpawnRefusal };

export interface ChildSpawnRequest {
  policy: SemanticExecutionPolicy;
  identity: ChildRegistryIdentity;
  // The record stored under this exact identity, and every record already stored for this target
  // and semantic step under any identity — the budget is per step, not per revision.
  existing: ChildRegistryRecord | undefined;
  stepRecords: readonly ChildRegistryRecord[];
  spawnCapability: 'available' | 'absent';
}

// Pure. It reads no file, starts nothing, and writes nothing: a CLI or integrator caller must apply
// the answer through the lifecycle bounded-child path (`docs/execution-policy-contract.md`).
export function decideChildSpawn(request: ChildSpawnRequest): ChildSpawnDecision {
  const { existing, identity, policy } = request;
  // An identity that already exists is answered before capability and budget: reusing a finished
  // result or querying a live child costs no new child either way.
  if (existing?.status === 'completed') return { kind: 'reuse-result', record: existing };
  if (existing?.status === 'live') return { kind: 'query-existing', record: existing };
  if (existing !== undefined) return { kind: 'require-recovery-decision', record: existing };
  if (request.spawnCapability === 'absent') return { kind: 'parent-performs', reason: 'no-spawn-capability' };
  if (policy.maxChildren === 0) return { kind: 'refuse', reason: 'zero-child-budget' };
  if (!policy.allowedChildRoles.includes(identity.childRole)) return { kind: 'refuse', reason: 'role-not-allowed' };
  const occupied = request.stepRecords.filter((record) => record.status !== 'failed').length;
  return occupied >= policy.maxChildren
    ? { kind: 'refuse', reason: 'child-budget-exhausted' }
    : { kind: 'spawn', identity: childRegistryIdentity(identity) };
}

export interface ChildActivityWindow {
  startedAt: string;
  completedAt: string;
}

export interface ChildActivitySummary {
  spawnCount: number;
  failureCount: number;
  // An identity that already existed when the window opened and was touched inside it: an explicit caller
  // reused or queried a child instead of starting one, which is the whole point of the registry.
  reusedCount: number;
  // Failed identities standing at the end of the window. A non-zero count means the next spawn for
  // this step must go through a recovery decision rather than a fresh child.
  pendingRecoveryCount: number;
}

function insideWindow(timestamp: string, window: ChildActivityWindow): boolean {
  return timestamp >= window.startedAt && timestamp <= window.completedAt;
}

// ISO-8601 timestamps compare correctly as strings, which is what every store in `issues/run/`
// already relies on for its `since` filters.
export function summarizeChildActivity(
  records: readonly ChildRegistryRecord[],
  window: ChildActivityWindow
): ChildActivitySummary {
  const touched = records.filter((record) => insideWindow(record.updatedAt, window));
  return {
    spawnCount: records.filter((record) => insideWindow(record.startedAt, window)).length,
    failureCount: touched.filter((record) => record.status === 'failed').length,
    reusedCount: touched.filter((record) => record.startedAt < window.startedAt).length,
    pendingRecoveryCount: records.filter(
      (record) => record.status === 'failed' && record.updatedAt <= window.completedAt
    ).length
  };
}

// The run-status token a dispatched semantic key writes its registry records under. A key whose
// policy forbids children owns no registry step at all, so a zero-budget action never pays for a
// registry read it could only ever find empty.
export function childRegistryStep(semanticKey: ConfiguredPromptKey): DriverRunStatusToken | undefined {
  return resolveExecutionPolicy(semanticKey).maxChildren === 0 ? undefined : semanticStepToken(semanticKey);
}
