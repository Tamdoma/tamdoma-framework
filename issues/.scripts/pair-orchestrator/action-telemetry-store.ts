#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { readConfig } from '../lifecycle';
import type { ActionTelemetryRecord, UsageGroupField, UsageReport } from './action-telemetry-model';
import {
  ACTION_TELEMETRY_FILE_NAME,
  ACTION_TELEMETRY_ROLLED_FILE_NAME,
  ACTION_TELEMETRY_ROTATION_BYTES,
  summarizeUsageReport
} from './action-telemetry-model';
import { parseActionTelemetryLines, renderActionTelemetryRecord } from './action-telemetry-codec';

export interface ActionTelemetryPaths {
  directory: string;
  current: string;
  rolled: string;
}

// Declared structurally rather than as a `Pick<HostEffects, ...>` so this instrumentation module
// stays off the connector contract, whose own import chain reaches the supervisor domain.
export interface ActionTelemetryWriteEffects {
  appendText(filePath: string, content: string): Promise<void>;
  createTextExclusive(filePath: string, content: string): Promise<boolean>;
  fileExists(filePath: string): Promise<boolean>;
  readText(filePath: string): Promise<string>;
  removeFile(filePath: string): Promise<void>;
  writeTextAtomic(filePath: string, content: string): Promise<void>;
}

export function actionTelemetryPaths(execRoot: string): ActionTelemetryPaths {
  const directory = path.join(execRoot, readConfig(execRoot).issues_root, 'run', 'orchestrator-telemetry');
  return {
    directory,
    current: path.join(directory, ACTION_TELEMETRY_FILE_NAME),
    rolled: path.join(directory, ACTION_TELEMETRY_ROLLED_FILE_NAME)
  };
}

// The current file is rolled over the previous rolled file once it would exceed the cap, so the
// store keeps at most two files and never grows without bound across driver runs. Every write goes
// through the host effects rather than `fs` directly: the driver's own loops are the only writers,
// and their self-tests substitute an in-memory store for the filesystem.
export async function appendActionTelemetryRecord(request: {
  execRoot: string;
  record: ActionTelemetryRecord;
  effects: ActionTelemetryWriteEffects;
  rotationBytes?: number;
}): Promise<void> {
  const paths = actionTelemetryPaths(request.execRoot);
  const line = renderActionTelemetryRecord(request.record);
  const existing = (await request.effects.fileExists(paths.current))
    ? await request.effects.readText(paths.current)
    : '';
  if (
    Buffer.byteLength(existing, 'utf8') + Buffer.byteLength(line, 'utf8') >
    (request.rotationBytes ?? ACTION_TELEMETRY_ROTATION_BYTES)
  ) {
    await request.effects.writeTextAtomic(paths.rolled, existing);
    await request.effects.removeFile(paths.current);
  }
  await request.effects.createTextExclusive(paths.current, '');
  await request.effects.appendText(paths.current, line);
}

function readIfPresent(filePath: string): Promise<string> {
  return fs.promises.readFile(filePath, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return '';
    throw error;
  });
}

// The reporting side reads the filesystem directly: `usage-report` is an operator verb with no
// Herdr socket, so it never constructs the host effects the driver writes through.
export async function readActionTelemetryRecords(execRoot: string): Promise<readonly ActionTelemetryRecord[]> {
  const paths = actionTelemetryPaths(execRoot);
  const rolled = await readIfPresent(paths.rolled);
  const current = await readIfPresent(paths.current);
  return [
    ...parseActionTelemetryLines(rolled, ACTION_TELEMETRY_ROLLED_FILE_NAME),
    ...parseActionTelemetryLines(current, ACTION_TELEMETRY_FILE_NAME)
  ];
}

export async function reportActionTelemetry(request: {
  execRoot: string;
  groupBy: readonly UsageGroupField[];
  since?: string;
}): Promise<UsageReport> {
  return summarizeUsageReport(await readActionTelemetryRecords(request.execRoot), {
    groupBy: request.groupBy,
    ...(request.since === undefined ? {} : { since: request.since })
  });
}
