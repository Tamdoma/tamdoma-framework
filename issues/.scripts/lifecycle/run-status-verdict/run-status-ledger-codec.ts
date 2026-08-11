#!/usr/bin/env bun

import type {
  IssuePhase,
  OpenedRunStatusBlockEvent,
  ResolvedRunStatusBlockEvent,
  RunStatusBlockEvent,
  RunStatusBlockRoute,
  RunStatusBlockedLedger,
  RunStatusToken
} from '../lifecycle-model';
import {
  RUN_STATUS_BLOCK_RECOVERY_STEPS,
  RUN_STATUS_BLOCK_ROUTE_KINDS,
  RUN_STATUS_BLOCK_SOURCE_STEPS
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
  VersionedRunStatus
} from '../run-status-model';
import type { YamlMap, YamlNode } from '../run-status-protocol';
import {
  RUN_STATUS_PRE_V4_RECORD_KEYS,
  RUN_STATUS_PRE_V5_RECORD_KEYS,
  RUN_STATUS_RECORD_KEYS,
  RUN_STATUS_SLOTS,
  legalRunStatusSuccessors
} from '../run-status-protocol';
import type { RunStatusBlockLedgerReduction } from '../run-status-boundaries';
import {
  assertRunStatusBlockResolution,
  assertRunStatusExactKeys,
  runStatusAsMap,
  runStatusBlockClosedString,
  runStatusBlockId,
  runStatusBlockResolutionAction,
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
    if (event.resolution_action !== 'resume-source') {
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
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusBlockRoute {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  const kind = runStatusBlockClosedString(
    record.kind,
    `${field}.kind`,
    RUN_STATUS_BLOCK_ROUTE_KINDS,
    runStatusFilePath,
    context
  );
  if (kind === 'operator-decision') {
    assertRunStatusExactKeys(record, ['kind', 'necessity'], field, runStatusFilePath, context);
    return { kind, necessity: runStatusBlockText(record.necessity, `${field}.necessity`, runStatusFilePath, context) };
  }
  assertRunStatusExactKeys(record, ['kind', 'route_target'], field, runStatusFilePath, context);
  return {
    kind,
    route_target: runStatusBlockRouteTarget(record.route_target, `${field}.route_target`, runStatusFilePath, context)
  };
}

export function parseOpenedRunStatusBlockEventForJudge(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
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
    route: parseRunStatusBlockRouteForJudge(record.route, `${field}.route`, runStatusFilePath, context)
  };
}

export function parseResolvedRunStatusBlockEventForJudge(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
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
    resolution_action: runStatusBlockResolutionAction(
      record.resolution_action,
      `${field}.resolution_action`,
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
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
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
      ? parseOpenedRunStatusBlockEventForJudge(eventRecord, eventField, runStatusFilePath, context)
      : parseResolvedRunStatusBlockEventForJudge(eventRecord, eventField, runStatusFilePath, context);
  });
  const reduction = reduceRunStatusBlockLedger(events, (eventIndex, message, observed, allowed) =>
    throwRunStatusContentError(runStatusFilePath, context, `${field}.events.${eventIndex}`, message, observed, allowed)
  );
  for (const [eventIndex, event] of events.entries()) {
    if (event.event === 'resolved') {
      const opened = reduction.openedById.get(event.block_id);
      if (opened === undefined) throw new Error(`Missing opened block event for ${event.block_id}`);
      assertRunStatusBlockResolution(opened, event, `${field}.events.${eventIndex}`, runStatusFilePath, context);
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
  if (recovery === undefined || status.records['fidelity.audit'] === 'faithful') return undefined;
  if (status.records['fidelity.audit'] === 'drift') {
    return { opened: recovery.opened, allowedNextSteps: ['fidelity.repair', 'fidelity.operator-direction'] };
  }
  if (status.records['fidelity.repair'] === 'complete') {
    return { opened: recovery.opened, allowedNextSteps: ['implementation.synthesize'] };
  }
  const blocked = runStatusBlockedLedger(status);
  const planningAmendmentResolved =
    blocked !== undefined &&
    blocked.events.some((event) => event.event === 'resolved' && event.resolution_action === 'planning-plan-amended');
  if (planningAmendmentResolved && status.records['implementation.synthesize'] !== 'complete') {
    return { opened: recovery.opened, allowedNextSteps: ['implementation.synthesize'] };
  }
  return { opened: recovery.opened, allowedNextSteps: ['fidelity.audit'] };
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
    blocked: parseRunStatusBlockedLedgerForJudge(record.blocked, `${field}.blocked`, runStatusFilePath, context)
  };
}

// v4 and v5 both carry their whole record vocabulary plus an optional blocked ledger, so they
// supersede every predecessor rather than branching the shape again. Only the allowed key list
// separates them: a v4 file may not carry a unified-lane key.
function parseRunStatusOptionallyBlockedRecordsForJudge(
  ...[value, field, allowedKeys, runStatusFilePath, context]: [
    YamlNode,
    string,
    readonly RunStatusRecordKey[],
    string,
    RunStatusJudgeContext
  ]
): RunStatusV4Records {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, [...allowedKeys, 'blocked'], field, runStatusFilePath, context);
  return {
    ...allowedKeys.reduce<RunStatusRecords>((records, key) => {
      const entry = record[key];
      return entry === undefined
        ? records
        : { ...records, [key]: runStatusRecordValue(key, entry, `${field}.${key}`, runStatusFilePath, context) };
    }, {}),
    ...(record.blocked === undefined
      ? {}
      : {
          blocked: parseRunStatusBlockedLedgerForJudge(record.blocked, `${field}.blocked`, runStatusFilePath, context)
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
    RUN_STATUS_PRE_V5_RECORD_KEYS,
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
    RUN_STATUS_RECORD_KEYS,
    runStatusFilePath,
    context
  );
}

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
