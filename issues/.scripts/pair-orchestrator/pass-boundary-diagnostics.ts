#!/usr/bin/env bun

import { asNumber, asObject, asString, assertExactKeys, assertOneOf, optional, required } from './command-boundaries';
import type {
  JsonObject,
  JsonValue,
  PassBoundaryBlocker,
  PassBoundaryCounts,
  PassBoundaryDiagnosticsRecord
} from './driver-model';

function parsePassBoundaryCounts(value: JsonValue, source: string): PassBoundaryCounts {
  const record = asObject(value, source);
  assertExactKeys(record, ['targetsEvaluated', 'actionsAuthorized', 'dispatchesMade', 'suppressions'], source);
  return {
    targetsEvaluated: asNumber(required(record, 'targetsEvaluated', source), `${source}.targetsEvaluated`),
    actionsAuthorized: asNumber(required(record, 'actionsAuthorized', source), `${source}.actionsAuthorized`),
    dispatchesMade: asNumber(required(record, 'dispatchesMade', source), `${source}.dispatchesMade`),
    suppressions: asNumber(required(record, 'suppressions', source), `${source}.suppressions`)
  };
}

function parsePassBoundaryBlocker(value: JsonValue, source: string): PassBoundaryBlocker {
  const record = asObject(value, source);
  assertExactKeys(record, ['pid', 'startedAt', 'sessionName', 'workspaceId', 'execRoot', 'paneId'], source);
  const workspaceId = required(record, 'workspaceId', source);
  const execRoot = required(record, 'execRoot', source);
  const paneId = required(record, 'paneId', source);
  return {
    pid: asNumber(required(record, 'pid', source), `${source}.pid`),
    startedAt: asString(required(record, 'startedAt', source), `${source}.startedAt`),
    sessionName: asString(required(record, 'sessionName', source), `${source}.sessionName`),
    workspaceId: workspaceId === null ? null : asString(workspaceId, `${source}.workspaceId`),
    execRoot: execRoot === null ? null : asString(execRoot, `${source}.execRoot`),
    paneId: paneId === null ? null : asString(paneId, `${source}.paneId`)
  };
}

export function parsePassBoundaryDiagnosticsRecord(value: JsonObject, source: string): PassBoundaryDiagnosticsRecord {
  assertExactKeys(value, ['reference', 'kind', 'timestamp', 'host', 'outcome', 'counts', 'blocker'], source);
  const blocker = optional(value, 'blocker');
  return {
    reference: asString(required(value, 'reference', source), `${source}.reference`),
    kind: assertOneOf(
      asString(required(value, 'kind', source), `${source}.kind`),
      ['pass-boundary'] as const,
      `${source}.kind`
    ),
    timestamp: asString(required(value, 'timestamp', source), `${source}.timestamp`),
    host: assertOneOf(
      asString(required(value, 'host', source), `${source}.host`),
      ['wake', 'watch'] as const,
      `${source}.host`
    ),
    outcome: asString(required(value, 'outcome', source), `${source}.outcome`),
    counts: parsePassBoundaryCounts(required(value, 'counts', source), `${source}.counts`),
    ...(blocker === undefined ? {} : { blocker: parsePassBoundaryBlocker(blocker, `${source}.blocker`) })
  };
}
