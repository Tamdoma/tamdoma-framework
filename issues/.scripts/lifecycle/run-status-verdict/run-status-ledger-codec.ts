#!/usr/bin/env bun

import type {
  IssuePhase,
  OpenedRunStatusBlockEvent,
  ResolvedRunStatusBlockEvent,
  RunStatusBlockEvent,
  RunStatusBlockRoute,
  RunStatusBlockVocabulary,
  RunStatusBlockedLedger,
  RunStatusToken
} from '../lifecycle-model';
import {
  RUN_STATUS_BLOCK_RECOVERY_STEPS,
  RUN_STATUS_BLOCK_SOURCE_STEPS,
  RUN_STATUS_BLOCK_VOCABULARY_PRE_V6,
  RUN_STATUS_BLOCK_VOCABULARY_V6,
  RUN_STATUS_BLOCK_VOCABULARY_V7,
  RUN_STATUS_BLOCK_VOCABULARY_V8,
  RUN_STATUS_BLOCK_VOCABULARY_V9
} from '../lifecycle-model';
import type {
  JsonYamlValue,
  LegacyRunStatus,
  RunStatusJudgeContext,
  RunStatusMergeVerdicts,
  RunStatusRecordKey,
  RunStatusRecords,
  RunStatusV3Records,
  RunStatusV4Records,
  RunStatusV5Records,
  RunStatusV6Records,
  VersionedRunStatus
} from '../run-status-model';
import type { YamlMap, YamlNode } from '../run-status-protocol';
import {
  RUN_STATUS_PRE_V4_RECORD_KEYS,
  RUN_STATUS_PRE_V5_RECORD_KEYS,
  RUN_STATUS_PRE_V6_RECORD_KEYS,
  RUN_STATUS_RECORD_KEYS,
  RUN_STATUS_SLOTS,
  legalRunStatusSuccessors
} from '../run-status-protocol';
import type { RunStatusBlockLedgerReduction } from '../run-status-boundaries';
import {
  RUN_STATUS_BLOCK_SOURCE_RESUMING_ACTIONS,
  assertRunStatusBlockResolution,
  assertRunStatusExactKeys,
  runStatusAsMap,
  runStatusBlockClosedString,
  runStatusBlockId,
  runStatusBlockRouteTarget,
  runStatusBlockSourceStep,
  runStatusBlockText,
  runStatusBlockTimestamp,
  runStatusBlockedLedger,
  runStatusClosedString,
  runStatusMergeVerdict,
  runStatusRecordValue,
  runStatusToken,
  throwRunStatusContentError
} from '../run-status-boundaries';
import { parseRunStatusBlockProbe } from './run-status-block-probe-codec';

export function reduceRunStatusBlockLedger(
  events: RunStatusBlockEvent[],
  onError: (field: string, message: string, observed?: JsonYamlValue, allowed?: readonly string[]) => never
): RunStatusBlockLedgerReduction {
  const openedById = new Map<string, OpenedRunStatusBlockEvent>();
  const unresolvedById = new Set<string>();
  let latestAmendmentRecovery: RunStatusBlockLedgerReduction['latestAmendmentRecovery'];
  for (const [eventIndex, event] of events.entries()) {
    const field = `${eventIndex}`;
    if (event.event === 'opened') {
      if (openedById.has(event.block_id)) {
        onError(field, 'Duplicate block_id in blocked ledger', event.block_id);
      }
      openedById.set(event.block_id, event);
      unresolvedById.add(event.block_id);
      continue;
    }
    const opened = openedById.get(event.block_id);
    if (opened === undefined) {
      onError(field, 'Resolved block event requires a prior opening', event.block_id);
    }
    if (!unresolvedById.has(event.block_id)) {
      onError(field, 'Resolved block event cannot resolve the same block twice', event.block_id);
    }
    unresolvedById.delete(event.block_id);
    // Only the two plan amendments open a recovery fence. The source-resuming actions close where
    // they opened, so none of them invalidates a record or holds a successor.
    if (!(RUN_STATUS_BLOCK_SOURCE_RESUMING_ACTIONS as readonly string[]).includes(event.resolution_action)) {
      latestAmendmentRecovery = { opened, resolved: event };
    }
  }
  return {
    openedById,
    unresolvedOpenedEvents: events.filter(
      (event): event is OpenedRunStatusBlockEvent => event.event === 'opened' && unresolvedById.has(event.block_id)
    ),
    ...(latestAmendmentRecovery === undefined ? {} : { latestAmendmentRecovery })
  };
}

export function parseRunStatusBlockRouteForJudge(
  ...[value, field, vocabulary, runStatusFilePath, context]: [
    YamlNode,
    string,
    RunStatusBlockVocabulary,
    string,
    RunStatusJudgeContext
  ]
): RunStatusBlockRoute {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  const kind = runStatusBlockClosedString(
    record.kind,
    `${field}.kind`,
    vocabulary.routeKinds,
    runStatusFilePath,
    context
  );
  if (kind === 'operator-decision') {
    assertRunStatusExactKeys(record, ['kind', 'necessity'], field, runStatusFilePath, context);
    return { kind, necessity: runStatusBlockText(record.necessity, `${field}.necessity`, runStatusFilePath, context) };
  }
  if (kind === 'pre-existing-quality-failure') {
    assertRunStatusExactKeys(record, ['kind'], field, runStatusFilePath, context);
    return { kind };
  }
  if (kind === 'environmental') {
    assertRunStatusExactKeys(record, ['kind', 'wall', 'failing_check', 'probe'], field, runStatusFilePath, context);
    return {
      kind,
      wall: runStatusBlockText(record.wall, `${field}.wall`, runStatusFilePath, context),
      failing_check: runStatusBlockText(record.failing_check, `${field}.failing_check`, runStatusFilePath, context),
      // Absent on every ledger written before the open-time probe existed; those replay untouched.
      ...(record.probe === undefined
        ? {}
        : { probe: parseRunStatusBlockProbe(record.probe, `${field}.probe`, runStatusFilePath, context) })
    };
  }
  assertRunStatusExactKeys(record, ['kind', 'route_target'], field, runStatusFilePath, context);
  return {
    kind,
    route_target: runStatusBlockRouteTarget(record.route_target, `${field}.route_target`, runStatusFilePath, context)
  };
}

export function parseOpenedRunStatusBlockEventForJudge(
  ...[value, field, vocabulary, runStatusFilePath, context]: [
    YamlNode,
    string,
    RunStatusBlockVocabulary,
    string,
    RunStatusJudgeContext
  ]
): OpenedRunStatusBlockEvent {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(
    record,
    ['event', 'block_id', 'source_step', 'slot', 'recorded_at', 'blocking_clause', 'evidence', 'route'],
    field,
    runStatusFilePath,
    context
  );
  return {
    event: 'opened',
    block_id: runStatusBlockId(record.block_id, `${field}.block_id`, runStatusFilePath, context),
    source_step: runStatusBlockSourceStep(record.source_step, `${field}.source_step`, runStatusFilePath, context),
    slot: runStatusClosedString(record.slot, `${field}.slot`, RUN_STATUS_SLOTS, runStatusFilePath, context),
    recorded_at: runStatusBlockTimestamp(record.recorded_at, `${field}.recorded_at`, runStatusFilePath, context),
    blocking_clause: runStatusBlockText(record.blocking_clause, `${field}.blocking_clause`, runStatusFilePath, context),
    evidence: runStatusBlockText(record.evidence, `${field}.evidence`, runStatusFilePath, context),
    route: parseRunStatusBlockRouteForJudge(record.route, `${field}.route`, vocabulary, runStatusFilePath, context)
  };
}

export function parseResolvedRunStatusBlockEventForJudge(
  ...[value, field, vocabulary, runStatusFilePath, context]: [
    YamlNode,
    string,
    RunStatusBlockVocabulary,
    string,
    RunStatusJudgeContext
  ]
): ResolvedRunStatusBlockEvent {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(
    record,
    ['event', 'block_id', 'slot', 'recorded_at', 'resolution_action', 'resume_step'],
    field,
    runStatusFilePath,
    context
  );
  return {
    event: 'resolved',
    block_id: runStatusBlockId(record.block_id, `${field}.block_id`, runStatusFilePath, context),
    slot: runStatusClosedString(record.slot, `${field}.slot`, RUN_STATUS_SLOTS, runStatusFilePath, context),
    recorded_at: runStatusBlockTimestamp(record.recorded_at, `${field}.recorded_at`, runStatusFilePath, context),
    resolution_action: runStatusBlockClosedString(
      record.resolution_action,
      `${field}.resolution_action`,
      vocabulary.resolutionActions,
      runStatusFilePath,
      context
    ),
    resume_step: runStatusBlockClosedString(
      record.resume_step,
      `${field}.resume_step`,
      [...RUN_STATUS_BLOCK_SOURCE_STEPS, ...RUN_STATUS_BLOCK_RECOVERY_STEPS] as const,
      runStatusFilePath,
      context
    )
  };
}

export function parseRunStatusBlockedLedgerForJudge(
  ...[value, field, vocabulary, runStatusFilePath, context]: [
    YamlNode,
    string,
    RunStatusBlockVocabulary,
    string,
    RunStatusJudgeContext
  ]
): RunStatusBlockedLedger {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, ['events'], field, runStatusFilePath, context);
  if (!Array.isArray(record.events)) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      `${field}.events`,
      `Expected ${field}.events to be an array`,
      record.events
    );
  }
  const events = record.events.map((entry, eventIndex) => {
    const eventField = `${field}.events.${eventIndex}`;
    const eventRecord = runStatusAsMap(entry, eventField, runStatusFilePath, context);
    const eventName = runStatusClosedString(
      eventRecord.event,
      `${eventField}.event`,
      ['opened', 'resolved'] as const,
      runStatusFilePath,
      context
    );
    return eventName === 'opened'
      ? parseOpenedRunStatusBlockEventForJudge(eventRecord, eventField, vocabulary, runStatusFilePath, context)
      : parseResolvedRunStatusBlockEventForJudge(eventRecord, eventField, vocabulary, runStatusFilePath, context);
  });
  const reduction = reduceRunStatusBlockLedger(events, (eventIndex, message, observed, allowed) =>
    throwRunStatusContentError(runStatusFilePath, context, `${field}.events.${eventIndex}`, message, observed, allowed)
  );
  for (const [eventIndex, event] of events.entries()) {
    if (event.event === 'resolved') {
      const opened = reduction.openedById.get(event.block_id);
      if (opened === undefined) throw new Error(`Missing opened block event for ${event.block_id}`);
      assertRunStatusBlockResolution(
        opened,
        event,
        `${field}.events.${eventIndex}`,
        runStatusFilePath,
        context,
        'replay'
      );
    }
  }
  return { events };
}

export function latestResolvedBlockRecovery(
  status: VersionedRunStatus
): RunStatusBlockLedgerReduction['latestAmendmentRecovery'] {
  const blocked = runStatusBlockedLedger(status);
  if (blocked === undefined) return undefined;
  return reduceRunStatusBlockLedger(blocked.events, (field, message) => {
    throw new Error(`Unexpected invalid blocked ledger ${JSON.stringify({ field, message })}`);
  }).latestAmendmentRecovery;
}

export function pendingResolvedBlockRecovery(
  status: VersionedRunStatus
): { opened: OpenedRunStatusBlockEvent; allowedNextSteps: readonly RunStatusToken[] } | undefined {
  const recovery = latestResolvedBlockRecovery(status);
  if (recovery === undefined) return undefined;
  // The fidelity branches are the dead-key path: the audit is retired (W3), but a status that already
  // carries its records still walks the sequence it was written under.
  if (status.records['fidelity.audit'] === 'faithful') return undefined;
  if (status.records['fidelity.audit'] === 'drift') {
    return { opened: recovery.opened, allowedNextSteps: ['fidelity.repair', 'fidelity.operator-direction'] };
  }
  // The live path. Both amendment actions resume at the implementation synthesis, and recording it
  // complete is what consumes the recovery and returns the target to its source step.
  if (status.records['implementation.synthesize'] === 'complete') return undefined;
  return { opened: recovery.opened, allowedNextSteps: ['implementation.synthesize'] };
}

export function parseRunStatusMergeVerdictsForJudge(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusMergeVerdicts {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, RUN_STATUS_SLOTS, field, runStatusFilePath, context);
  return {
    ...(record.a === undefined ? {} : { a: runStatusMergeVerdict(record.a, `${field}.a`, runStatusFilePath, context) }),
    ...(record.b === undefined ? {} : { b: runStatusMergeVerdict(record.b, `${field}.b`, runStatusFilePath, context) })
  };
}

export function parseRunStatusRecordsForJudge(
  ...[value, field, allowedKeys, runStatusFilePath, context]: [
    YamlNode,
    string,
    readonly RunStatusRecordKey[],
    string,
    RunStatusJudgeContext
  ]
): RunStatusRecords {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, allowedKeys, field, runStatusFilePath, context);
  return allowedKeys.reduce<RunStatusRecords>((records, key) => {
    const entry = record[key];
    return entry === undefined
      ? records
      : { ...records, [key]: runStatusRecordValue(key, entry, `${field}.${key}`, runStatusFilePath, context) };
  }, {});
}

export function parseRunStatusV3RecordsForJudge(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusV3Records {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, [...RUN_STATUS_PRE_V4_RECORD_KEYS, 'blocked'], field, runStatusFilePath, context);
  if (record.blocked === undefined) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      `${field}.blocked`,
      `Expected ${field}.blocked to be present`
    );
  }
  return {
    ...RUN_STATUS_PRE_V4_RECORD_KEYS.reduce<RunStatusRecords>((records, key) => {
      const entry = record[key];
      return entry === undefined
        ? records
        : { ...records, [key]: runStatusRecordValue(key, entry, `${field}.${key}`, runStatusFilePath, context) };
    }, {}),
    blocked: parseRunStatusBlockedLedgerForJudge(
      record.blocked,
      `${field}.blocked`,
      RUN_STATUS_BLOCK_VOCABULARY_PRE_V6,
      runStatusFilePath,
      context
    )
  };
}

// v4, v5, and v6 all carry their whole record vocabulary plus an optional blocked ledger, so they
// supersede every predecessor rather than branching the shape again. Two allowed lists separate them:
// the record keys — a v4 file may not carry a unified-lane key, and a v5 file may not carry an
// alignment key — and the blocked-ledger vocabulary, which is where W4's house-rule words are v6-only.
function parseRunStatusOptionallyBlockedRecordsForJudge(
  ...[value, field, allowed, runStatusFilePath, context]: [
    YamlNode,
    string,
    { keys: readonly RunStatusRecordKey[]; blockVocabulary: RunStatusBlockVocabulary },
    string,
    RunStatusJudgeContext
  ]
): RunStatusV4Records {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, [...allowed.keys, 'blocked'], field, runStatusFilePath, context);
  return {
    ...allowed.keys.reduce<RunStatusRecords>((records, key) => {
      const entry = record[key];
      return entry === undefined
        ? records
        : { ...records, [key]: runStatusRecordValue(key, entry, `${field}.${key}`, runStatusFilePath, context) };
    }, {}),
    ...(record.blocked === undefined
      ? {}
      : {
          blocked: parseRunStatusBlockedLedgerForJudge(
            record.blocked,
            `${field}.blocked`,
            allowed.blockVocabulary,
            runStatusFilePath,
            context
          )
        })
  };
}

export function parseRunStatusV4RecordsForJudge(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusV4Records {
  return parseRunStatusOptionallyBlockedRecordsForJudge(
    value,
    field,
    { keys: RUN_STATUS_PRE_V5_RECORD_KEYS, blockVocabulary: RUN_STATUS_BLOCK_VOCABULARY_PRE_V6 },
    runStatusFilePath,
    context
  );
}

export function parseRunStatusV5RecordsForJudge(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusV5Records {
  return parseRunStatusOptionallyBlockedRecordsForJudge(
    value,
    field,
    { keys: RUN_STATUS_PRE_V6_RECORD_KEYS, blockVocabulary: RUN_STATUS_BLOCK_VOCABULARY_PRE_V6 },
    runStatusFilePath,
    context
  );
}

export function parseRunStatusV6RecordsForJudge(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusV6Records {
  return parseRunStatusOptionallyBlockedRecordsForJudge(
    value,
    field,
    { keys: RUN_STATUS_RECORD_KEYS, blockVocabulary: RUN_STATUS_BLOCK_VOCABULARY_V6 },
    runStatusFilePath,
    context
  );
}

// v7, v8, and v9 all share v6's record vocabulary in full; each only widens the blocked-ledger
// vocabulary — v7 with the environmental words, v8 with the mechanical-amendment resolution action,
// v9 with the prior-packet fence-exemption resolution action.
function widenedRunStatusRecordsParserForJudge(blockVocabulary: RunStatusBlockVocabulary) {
  return (
    value: YamlNode,
    field: string,
    runStatusFilePath: string,
    context: RunStatusJudgeContext
  ): RunStatusV6Records =>
    parseRunStatusOptionallyBlockedRecordsForJudge(
      value,
      field,
      { keys: RUN_STATUS_RECORD_KEYS, blockVocabulary },
      runStatusFilePath,
      context
    );
}

export const parseRunStatusV7RecordsForJudge = widenedRunStatusRecordsParserForJudge(RUN_STATUS_BLOCK_VOCABULARY_V7);

export const parseRunStatusV8RecordsForJudge = widenedRunStatusRecordsParserForJudge(RUN_STATUS_BLOCK_VOCABULARY_V8);

export const parseRunStatusV9RecordsForJudge = widenedRunStatusRecordsParserForJudge(RUN_STATUS_BLOCK_VOCABULARY_V9);

export function parseLegacyRunStatusForJudge(
  record: YamlMap,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): LegacyRunStatus {
  assertRunStatusExactKeys(record, ['next_step', 'merge_verdicts'], runStatusFilePath, runStatusFilePath, context);
  const nextStep = runStatusToken(record.next_step, `${runStatusFilePath}.next_step`, runStatusFilePath, context);
  assertLegalRunStatusTokenForPhase(
    context.phase,
    nextStep,
    `${runStatusFilePath}.next_step`,
    runStatusFilePath,
    context
  );
  return {
    next_step: nextStep,
    ...(record.merge_verdicts === undefined
      ? {}
      : {
          merge_verdicts: parseRunStatusMergeVerdictsForJudge(
            record.merge_verdicts,
            `${runStatusFilePath}.merge_verdicts`,
            runStatusFilePath,
            context
          )
        })
  };
}

export function assertLegalRunStatusTokenForPhase(
  ...[phase, nextStep, field, runStatusFilePath, context]: [
    IssuePhase,
    RunStatusToken,
    string,
    string,
    RunStatusJudgeContext
  ]
): void {
  if (legalRunStatusSuccessors[phase].includes(nextStep) && nextStep !== 'block.resolve') return;
  throwRunStatusContentError(
    runStatusFilePath,
    context,
    field,
    'Illegal run-status successor',
    nextStep,
    legalRunStatusSuccessors[phase]
  );
}
