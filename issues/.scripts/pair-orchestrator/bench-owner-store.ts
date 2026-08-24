#!/usr/bin/env bun

import path from 'path';
import {
  asArray,
  asNumber,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  optional,
  parseJson,
  required
} from './command-boundaries';
import type { JsonValue } from './driver-model';
import type { HostEffects, OperationalState } from './connector-contract';
import type {
  BenchActionRef,
  BenchOwnerDelivery,
  BenchRecord,
  BenchResumeFingerprint,
  StartEvidence
} from './postcondition-policy';
import type { TranscriptBaseline } from './prompt-templates';
import { POSTCONDITION_SUCCESS_REASONS } from './transcript-policy';

// An owned bench is the driver's own memory that it dispatched an action and has not observed it
// finish. Held only in `operational.benched`, that memory died with the run that recorded it, and
// the successor re-derived a ready target and dispatched a second copy of a pass already running
// (run 20260824T012122114Z -> 20260824T020944968Z, two leaves re-dispatched inside 90 seconds).
// Persisting exactly the owned records lets a fresh run inherit the outstanding dispatches; the
// resume checks in `resumeOwnedBench` still release a record whose slot session was replaced or
// whose action the fresh decision no longer names.
const STORE_VERSION = 1;

const RECORD_KEYS = [
  'tabId',
  'key',
  'recordReason',
  'resume',
  'kind',
  'headAtBench',
  'retryable',
  'benchedAt',
  'retries',
  'owner',
  'ownerSessionId',
  'ownerDelivery',
  'ownerReobservations',
  'ownerHeartbeat'
] as const;

const RESUME_KINDS = ['adopted-state', 'pair-context', 'postcondition-surface'] as const;
const BENCH_KINDS = ['state', 'error', 'bootstrap'] as const;
const SLOTS = ['a', 'b'] as const;
const DELIVERY_CHANNELS = ['agent-prompt', 'raw-pane'] as const;
const START_EVIDENCE_KINDS = ['pane-working', 'transcript-turn', 'durable-outcome'] as const;

const DELIVERY_KEYS = [
  'paneId',
  'sessionId',
  'text',
  'promptHead',
  'channel',
  'transcriptBaseline',
  'startEvidence'
] as const;

type PersistedOwnedBench = { tabId: string; record: BenchRecord & { owner: BenchActionRef } };

function benchOwnerStorePath(execRoot: string): string {
  return path.join(execRoot, 'issues', 'run', 'pair-orchestrator', 'benched-owners.json');
}

function parseResume(value: JsonValue, field: string): BenchResumeFingerprint {
  const record = asObject(value, field);
  assertExactKeys(record, ['kind', 'value'], field);
  return {
    kind: assertOneOf(asString(required(record, 'kind', field), `${field}.kind`), RESUME_KINDS, `${field}.kind`),
    value: asString(required(record, 'value', field), `${field}.value`)
  };
}

function parseOwner(value: JsonValue, field: string): BenchActionRef {
  const record = asObject(value, field);
  const kind = assertOneOf(
    asString(required(record, 'kind', field), `${field}.kind`),
    ['standard', 'recovery'] as const,
    `${field}.kind`
  );
  assertExactKeys(record, kind === 'recovery' ? ['kind', 'id', 'slot', 'blockId'] : ['kind', 'id', 'slot'], field);
  const id = asString(required(record, 'id', field), `${field}.id`);
  const slot = assertOneOf(asString(required(record, 'slot', field), `${field}.slot`), SLOTS, `${field}.slot`);
  return kind === 'recovery'
    ? { kind, id, slot, blockId: asString(required(record, 'blockId', field), `${field}.blockId`) }
    : { kind, id, slot };
}

function parseTranscriptBaseline(value: JsonValue, field: string): TranscriptBaseline {
  const record = asObject(value, field);
  assertExactKeys(record, ['sourcePath', 'recordCount'], field);
  return {
    sourcePath: asString(required(record, 'sourcePath', field), `${field}.sourcePath`),
    recordCount: asNumber(required(record, 'recordCount', field), `${field}.recordCount`)
  };
}

function parseStartEvidence(value: JsonValue, field: string): StartEvidence {
  const record = asObject(value, field);
  const kind = assertOneOf(
    asString(required(record, 'kind', field), `${field}.kind`),
    START_EVIDENCE_KINDS,
    `${field}.kind`
  );
  if (kind === 'pane-working') {
    assertExactKeys(record, ['kind'], field);
    return { kind };
  }
  if (kind === 'durable-outcome') {
    assertExactKeys(record, ['kind', 'reason'], field);
    return {
      kind,
      reason: assertOneOf(
        asString(required(record, 'reason', field), `${field}.reason`),
        POSTCONDITION_SUCCESS_REASONS,
        `${field}.reason`
      )
    };
  }
  assertExactKeys(record, ['kind', 'turn'], field);
  const turn = asObject(required(record, 'turn', field), `${field}.turn`);
  assertExactKeys(turn, ['sourcePath', 'userLine'], `${field}.turn`);
  return {
    kind,
    turn: {
      sourcePath: asString(required(turn, 'sourcePath', `${field}.turn`), `${field}.turn.sourcePath`),
      userLine: asNumber(required(turn, 'userLine', `${field}.turn`), `${field}.turn.userLine`)
    }
  };
}

function parseOwnerDelivery(value: JsonValue, field: string): BenchOwnerDelivery {
  const record = asObject(value, field);
  assertExactKeys(record, DELIVERY_KEYS, field);
  const transcriptBaseline = optional(record, 'transcriptBaseline');
  return {
    paneId: asString(required(record, 'paneId', field), `${field}.paneId`),
    sessionId: asString(required(record, 'sessionId', field), `${field}.sessionId`),
    text: asString(required(record, 'text', field), `${field}.text`),
    promptHead: asString(required(record, 'promptHead', field), `${field}.promptHead`),
    channel: assertOneOf(
      asString(required(record, 'channel', field), `${field}.channel`),
      DELIVERY_CHANNELS,
      `${field}.channel`
    ),
    ...(transcriptBaseline === undefined
      ? {}
      : { transcriptBaseline: parseTranscriptBaseline(transcriptBaseline, `${field}.transcriptBaseline`) }),
    startEvidence: parseStartEvidence(required(record, 'startEvidence', field), `${field}.startEvidence`)
  };
}

function parsePersistedOwnedBench(value: JsonValue, field: string): PersistedOwnedBench {
  const record = asObject(value, field);
  assertExactKeys(record, RECORD_KEYS, field);
  const ownerSessionId = optional(record, 'ownerSessionId');
  const ownerDelivery = optional(record, 'ownerDelivery');
  const ownerReobservations = optional(record, 'ownerReobservations');
  const ownerHeartbeat = optional(record, 'ownerHeartbeat');
  return {
    tabId: asString(required(record, 'tabId', field), `${field}.tabId`),
    record: {
      key: asString(required(record, 'key', field), `${field}.key`),
      recordReason: asString(required(record, 'recordReason', field), `${field}.recordReason`),
      resume: parseResume(required(record, 'resume', field), `${field}.resume`),
      kind: assertOneOf(asString(required(record, 'kind', field), `${field}.kind`), BENCH_KINDS, `${field}.kind`),
      headAtBench: asString(required(record, 'headAtBench', field), `${field}.headAtBench`),
      retryable: required(record, 'retryable', field) === true,
      benchedAt: asNumber(required(record, 'benchedAt', field), `${field}.benchedAt`),
      retries: asNumber(required(record, 'retries', field), `${field}.retries`),
      owner: parseOwner(required(record, 'owner', field), `${field}.owner`),
      ...(ownerSessionId === undefined ? {} : { ownerSessionId: asString(ownerSessionId, `${field}.ownerSessionId`) }),
      ...(ownerDelivery === undefined
        ? {}
        : { ownerDelivery: parseOwnerDelivery(ownerDelivery, `${field}.ownerDelivery`) }),
      ...(ownerReobservations === undefined
        ? {}
        : { ownerReobservations: asNumber(ownerReobservations, `${field}.ownerReobservations`) }),
      ...(ownerHeartbeat === undefined ? {} : { ownerHeartbeat: asNumber(ownerHeartbeat, `${field}.ownerHeartbeat`) })
    }
  };
}

function parseBenchOwnerStore(raw: string, storePath: string): readonly PersistedOwnedBench[] {
  const store = asObject(parseJson(raw, storePath), storePath);
  assertExactKeys(store, ['version', 'records'], storePath);
  const version = asNumber(required(store, 'version', storePath), `${storePath}.version`);
  if (version !== STORE_VERSION) throw new Error(`Unsupported bench-owner store version ${version} at ${storePath}`);
  return asArray(required(store, 'records', storePath), `${storePath}.records`).map((record, index) =>
    parsePersistedOwnedBench(record, `${storePath}.records[${index}]`)
  );
}

// The persisted row is flat — `tabId` beside the record's own fields — because that is what
// `parsePersistedOwnedBench` reads back, and a writer that nests the record under a `record` key
// produces a store every load discards.
type SerializedOwnedBench = Pick<
  BenchRecord,
  'key' | 'recordReason' | 'resume' | 'kind' | 'headAtBench' | 'retryable' | 'benchedAt' | 'retries'
> & {
  tabId: string;
  owner: BenchActionRef;
  ownerSessionId?: string;
  ownerDelivery?: BenchOwnerDelivery;
  ownerReobservations?: number;
  ownerHeartbeat?: number;
};

function ownedBenches(operational: OperationalState): readonly SerializedOwnedBench[] {
  return [...operational.benched.entries()]
    .filter((entry): entry is [string, BenchRecord & { owner: BenchActionRef }] => entry[1].owner !== undefined)
    .map(([tabId, record]) => ({
      tabId,
      key: record.key,
      recordReason: record.recordReason,
      resume: record.resume,
      kind: record.kind,
      headAtBench: record.headAtBench,
      retryable: record.retryable,
      benchedAt: record.benchedAt,
      retries: record.retries,
      owner: record.owner,
      ...(record.ownerSessionId === undefined ? {} : { ownerSessionId: record.ownerSessionId }),
      ...(record.ownerDelivery === undefined ? {} : { ownerDelivery: record.ownerDelivery }),
      ...(record.ownerReobservations === undefined ? {} : { ownerReobservations: record.ownerReobservations }),
      ...(record.ownerHeartbeat === undefined ? {} : { ownerHeartbeat: record.ownerHeartbeat })
    }));
}

export async function loadPersistedOwnedBenches(
  execRoot: string,
  effects: Pick<HostEffects, 'fileExists' | 'readText' | 'warn'>,
  operational: OperationalState
): Promise<void> {
  const storePath = benchOwnerStorePath(execRoot);
  if (!(await effects.fileExists(storePath))) return;
  let records: readonly PersistedOwnedBench[];
  try {
    records = parseBenchOwnerStore(await effects.readText(storePath), storePath);
  } catch (error) {
    const parseFailure = error instanceof Error ? error.message : String(error);
    effects.warn(JSON.stringify({ event: 'bench-owner-store-discarded', storePath, reason: parseFailure }));
    return;
  }
  for (const persisted of records) {
    if (operational.benched.has(persisted.tabId)) continue;
    operational.benched.set(persisted.tabId, persisted.record);
  }
}

// Written from the two transitions an owned bench has — the dispatch that records it and the resume
// that releases it — rather than from every `benched` mutation. The whole owned set is rewritten
// each time, so whichever transition fires last leaves the file truthful, and a record left behind
// by some other path is released by the same resume checks a live record is.
export function persistOwnedBenches(
  execRoot: string,
  effects: Pick<HostEffects, 'writeTextAtomic'>,
  operational: OperationalState
): Promise<void> {
  return effects.writeTextAtomic(
    benchOwnerStorePath(execRoot),
    `${JSON.stringify({ version: STORE_VERSION, records: ownedBenches(operational) }, null, 2)}\n`
  );
}
