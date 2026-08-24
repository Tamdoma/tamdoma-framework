#!/usr/bin/env bun

import type { RunStatusBlockEnvironmentalProbe } from '../lifecycle-model';
import type { RunStatusJudgeContext } from '../run-status-model';
import type { YamlNode } from '../run-status-protocol';
import { assertRunStatusExactKeys, runStatusAsMap, throwRunStatusContentError } from '../run-status-boundaries';

function runStatusBlockSeconds(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): number {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value;
  return throwRunStatusContentError(
    runStatusFilePath,
    context,
    field,
    `Expected ${field} to be a non-negative number of seconds`,
    value
  );
}

// The open-time measurement an environmental route carries: how long the recorded check ran and the
// cutoff it ran against, both as numbers so a reader can audit the claim rather than take the prose
// for it. Absent on every ledger written before the probe existed, which replay must keep parsing.
export function parseRunStatusBlockProbe(
  value: YamlNode,
  field: string,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): RunStatusBlockEnvironmentalProbe {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, ['duration_seconds', 'cutoff_seconds'], field, runStatusFilePath, context);
  return {
    duration_seconds: runStatusBlockSeconds(
      record.duration_seconds,
      `${field}.duration_seconds`,
      runStatusFilePath,
      context
    ),
    cutoff_seconds: runStatusBlockSeconds(record.cutoff_seconds, `${field}.cutoff_seconds`, runStatusFilePath, context)
  };
}
