#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as path from 'node:path';
import { BoundaryParseError } from '../lifecycle/boundary-error';
import { issueMasterWorkspaceDirectory } from './liveness-persistence';
import type { OperatorClearMarker } from './session-rotation-model';

// The marker lives beside liveness.json rather than inside it: the watchdog owns that file and
// rewrites it every poll cycle, while this record is written by a SessionStart hook running in a
// different process at an arbitrary moment. A separate file keeps the hook off the watchdog's
// write path, so recording a clear can never lose a rotation update or be lost by one.
const OPERATOR_CLEAR_FILE_NAME = 'operator-clear.json';

export function operatorClearMarkerPath(controlRoot: string, workspaceId: string): string {
  return path.join(issueMasterWorkspaceDirectory(controlRoot, workspaceId), OPERATOR_CLEAR_FILE_NAME);
}

const OPERATOR_CLEAR_BOUNDARY = 'operator-clear';

function asString(record: Record<string, unknown>, key: string, filePath: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.length === 0)
    throw new BoundaryParseError(OPERATOR_CLEAR_BOUNDARY, `${filePath}.${key}`, 'expected a non-empty string');
  return value;
}

export function parseOperatorClearMarker(raw: string, filePath: string): OperatorClearMarker {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    if (error instanceof SyntaxError) throw new BoundaryParseError(OPERATOR_CLEAR_BOUNDARY, filePath, error.message);
    throw error;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
    throw new BoundaryParseError(OPERATOR_CLEAR_BOUNDARY, filePath, 'expected an object');
  const record = parsed as Record<string, unknown>;
  return {
    paneId: asString(record, 'paneId', filePath),
    recordedAt: asString(record, 'recordedAt', filePath),
    sessionId: asString(record, 'sessionId', filePath),
    workspaceId: asString(record, 'workspaceId', filePath)
  };
}

export function writeOperatorClearMarker(controlRoot: string, marker: OperatorClearMarker): void {
  const filePath = operatorClearMarkerPath(controlRoot, marker.workspaceId);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(marker, null, 2)}\n`, 'utf8');
}

export function readOperatorClearMarker(controlRoot: string, workspaceId: string): OperatorClearMarker | null {
  const filePath = operatorClearMarkerPath(controlRoot, workspaceId);
  if (!fs.existsSync(filePath)) return null;
  return parseOperatorClearMarker(fs.readFileSync(filePath, 'utf8'), filePath);
}

export function clearOperatorClearMarker(controlRoot: string, workspaceId: string): void {
  fs.rmSync(operatorClearMarkerPath(controlRoot, workspaceId), { force: true });
}
