#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { activeIssuesRoot, artifactTargetKey, parseArtifactTargetKey, readConfig, withFileLock } from '../lifecycle';
import type { ArtifactTarget, FileLockRequest } from '../lifecycle';
import {
  DRILL_MUTATIONS,
  DRILL_RESULT_CLASSES,
  DRILL_RESULT_PROTOCOL,
  DRILL_SEATS,
  type DrillResultEvent,
  type DrillResultsDocument
} from './drill-model';

export const DRILL_RUN_DIRECTORY_SEGMENTS = ['run', 'drill'] as const;
export const DRILL_RESULTS_FILE_NAME = 'results.json';
export const DRILL_HISTORY_FILE_NAME = 'history.json';
export const DRILL_IDENTITY_FILE_NAME = 'identity.json';
export const DRILL_HISTORY_PROTOCOL = 'drill-history/v1' as const;
export const DRILL_IDENTITY_PROTOCOL = 'drill-identity/v1' as const;

type JsonValue = string | number | boolean | null | JsonValue[] | { readonly [key: string]: JsonValue };
type JsonObject = { readonly [key: string]: JsonValue };

export interface DrillHistoryDocument {
  protocol: typeof DRILL_HISTORY_PROTOCOL;
  events: readonly DrillResultEvent[];
}

interface DrillIdentityDocument {
  protocol: typeof DRILL_IDENTITY_PROTOCOL;
  next: number;
}

function jsonValue(value: unknown, field: string): JsonValue {
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
    return value;
  if (Array.isArray(value)) return value.map((entry, index) => jsonValue(entry, `${field}[${index}]`));
  if (typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, jsonValue(entry, `${field}.${key}`)]));
  }
  throw new Error(`Expected ${field} JSON value`);
}

function object(value: JsonValue, field: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`Expected ${field} object`);
  return value;
}

function exactKeys(record: JsonObject, allowed: readonly string[], field: string): void {
  const unexpected = Object.keys(record).filter((key) => !allowed.includes(key));
  const missing = allowed.filter((key) => record[key] === undefined);
  if (unexpected.length > 0 || missing.length > 0)
    throw new Error(`Unexpected or missing ${field} keys ${JSON.stringify({ unexpected, missing })}`);
}

function string(value: JsonValue | undefined, field: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`Expected ${field} non-empty string`);
  return value;
}

function integer(value: JsonValue | undefined, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0)
    throw new Error(`Expected ${field} non-negative integer`);
  return value;
}

function nonNegativeNumber(value: JsonValue | undefined, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
    throw new Error(`Expected ${field} non-negative number`);
  return value;
}

function isoDate(value: JsonValue | undefined, field: string): string {
  const candidate = string(value, field);
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/.test(candidate) ||
    Number.isNaN(Date.parse(candidate))
  )
    throw new Error(`Expected ${field} ISO date`);
  return candidate;
}

function oneOf<Value extends string>(value: JsonValue | undefined, values: readonly Value[], field: string): Value {
  const candidate = string(value, field);
  if (values.includes(candidate as Value)) return candidate as Value;
  throw new Error(`Expected ${field} to be one of ${values.join(', ')}`);
}

function parseEvent(value: JsonValue, field: string): DrillResultEvent {
  const record = object(value, field);
  exactKeys(
    record,
    [
      'eventId',
      'targetKey',
      'mutation',
      'actionId',
      'slot',
      'seat',
      'role',
      'class',
      'model',
      'boundModel',
      'effort',
      'dispatchContextTokens',
      'verdict',
      'findingCount',
      'recordedAt'
    ],
    field
  );
  return {
    eventId: string(record.eventId, `${field}.eventId`),
    targetKey: string(record.targetKey, `${field}.targetKey`),
    mutation: oneOf(record.mutation, DRILL_MUTATIONS, `${field}.mutation`),
    actionId: string(record.actionId, `${field}.actionId`),
    slot: oneOf(record.slot, ['a', 'b'] as const, `${field}.slot`),
    seat: oneOf(record.seat, DRILL_SEATS, `${field}.seat`),
    role: oneOf(record.role, ['implementer', 'consultant', 'judge'] as const, `${field}.role`),
    class: oneOf(record.class, DRILL_RESULT_CLASSES, `${field}.class`),
    model: string(record.model, `${field}.model`),
    boundModel: string(record.boundModel, `${field}.boundModel`),
    effort: oneOf(record.effort, ['low', 'medium', 'high', 'xhigh', 'max'] as const, `${field}.effort`),
    dispatchContextTokens: nonNegativeNumber(record.dispatchContextTokens, `${field}.dispatchContextTokens`),
    verdict: oneOf(record.verdict, ['merge-ready', 'not-yet-merge-ready'] as const, `${field}.verdict`),
    findingCount: integer(record.findingCount, `${field}.findingCount`),
    recordedAt: isoDate(record.recordedAt, `${field}.recordedAt`)
  };
}

export function parseDrillResults(raw: string, filePath: string): DrillResultsDocument {
  const parsed: unknown = JSON.parse(raw);
  const record = object(jsonValue(parsed, filePath), filePath);
  exactKeys(record, ['protocol', 'targetKey', 'events'], filePath);
  const targetKey = string(record.targetKey, `${filePath}.targetKey`);
  const parsedTargetKey = parseArtifactTargetKey(targetKey);
  if (parsedTargetKey === undefined || artifactTargetKey(parsedTargetKey) !== targetKey)
    throw new Error(`Expected ${filePath}.targetKey canonical artifact target`);
  const events = record.events;
  if (!Array.isArray(events)) throw new Error(`Expected ${filePath}.events array`);
  const parsedEvents = events.map((event, index) => parseEvent(event, `${filePath}.events[${index}]`));
  if (parsedEvents.some((event) => event.targetKey !== targetKey))
    throw new Error(`Drill result event target conflicts with ${filePath}.targetKey`);
  const ids = parsedEvents.map((event) => event.eventId);
  if (new Set(ids).size !== ids.length) throw new Error(`Duplicate drill result event identity in ${filePath}`);
  return {
    protocol: oneOf(record.protocol, [DRILL_RESULT_PROTOCOL] as const, `${filePath}.protocol`),
    targetKey,
    events: parsedEvents
  };
}

function parseDrillHistory(raw: string, filePath: string): DrillHistoryDocument {
  const parsed: unknown = JSON.parse(raw);
  const record = object(jsonValue(parsed, filePath), filePath);
  exactKeys(record, ['protocol', 'events'], filePath);
  const events = record.events;
  if (!Array.isArray(events)) throw new Error(`Expected ${filePath}.events array`);
  const parsedEvents = events.map((event, index) => parseEvent(event, `${filePath}.events[${index}]`));
  const ids = parsedEvents.map((event) => event.eventId);
  if (new Set(ids).size !== ids.length) throw new Error(`Duplicate drill history event identity in ${filePath}`);
  return {
    protocol: oneOf(record.protocol, [DRILL_HISTORY_PROTOCOL] as const, `${filePath}.protocol`),
    events: parsedEvents
  };
}

function parseIdentity(raw: string, filePath: string): DrillIdentityDocument {
  const parsed: unknown = JSON.parse(raw);
  const record = object(jsonValue(parsed, filePath), filePath);
  exactKeys(record, ['protocol', 'next'], filePath);
  const next = integer(record.next, `${filePath}.next`);
  if (next < 1) throw new Error(`Expected ${filePath}.next positive integer`);
  return { protocol: oneOf(record.protocol, [DRILL_IDENTITY_PROTOCOL] as const, `${filePath}.protocol`), next };
}

function renderHistory(document: DrillHistoryDocument): string {
  return `${JSON.stringify(document, null, 2)}
`;
}

function renderIdentity(document: DrillIdentityDocument): string {
  return `${JSON.stringify(document, null, 2)}
`;
}

function render(document: DrillResultsDocument): string {
  return `${JSON.stringify(document, null, 2)}\n`;
}

function targetSegment(targetKey: string): string {
  if (targetKey.length === 0) throw new Error('Drill target key must be non-empty');
  return encodeURIComponent(targetKey);
}

export function drillDirectory(controlRoot: string): string {
  return path.join(controlRoot, readConfig(controlRoot).issues_root, ...DRILL_RUN_DIRECTORY_SEGMENTS);
}

export function drillTargetDirectory(controlRoot: string, targetKey: string): string {
  return path.join(drillDirectory(controlRoot), targetSegment(targetKey));
}

export function drillResultsPath(controlRoot: string, targetKey: string): string {
  return path.join(drillTargetDirectory(controlRoot, targetKey), DRILL_RESULTS_FILE_NAME);
}

export function drillHistoryPath(controlRoot: string): string {
  return path.join(drillDirectory(controlRoot), DRILL_HISTORY_FILE_NAME);
}

export function drillIdentityPath(controlRoot: string): string {
  return path.join(drillDirectory(controlRoot), DRILL_IDENTITY_FILE_NAME);
}

function lockRequest(controlRoot: string, filePath: string): FileLockRequest {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return {
    filePath,
    displayPath: path.relative(controlRoot, filePath).replace(/\\/g, '/'),
    purpose: 'verification'
  };
}

export function readDrillResults(request: { controlRoot: string; targetKey: string }): DrillResultsDocument {
  const filePath = drillResultsPath(request.controlRoot, request.targetKey);
  if (!fs.existsSync(filePath)) return { protocol: DRILL_RESULT_PROTOCOL, targetKey: request.targetKey, events: [] };
  const document = parseDrillResults(fs.readFileSync(filePath, 'utf8'), filePath);
  if (document.targetKey !== request.targetKey) throw new Error(`Drill result target identity conflict at ${filePath}`);
  return document;
}

export function readDrillHistory(controlRoot: string): DrillHistoryDocument {
  const filePath = drillHistoryPath(controlRoot);
  if (!fs.existsSync(filePath)) return { protocol: DRILL_HISTORY_PROTOCOL, events: [] };
  return parseDrillHistory(fs.readFileSync(filePath, 'utf8'), filePath);
}

function appendHistoryEvents(controlRoot: string, events: readonly DrillResultEvent[]): DrillHistoryDocument {
  const filePath = drillHistoryPath(controlRoot);
  const current = readDrillHistory(controlRoot);
  const byId = new Map(current.events.map((event) => [event.eventId, event]));
  events.forEach((event) => {
    const existing = byId.get(event.eventId);
    if (existing !== undefined && JSON.stringify(existing) !== JSON.stringify(event))
      throw new Error(`Drill history event identity conflict ${event.eventId}`);
    byId.set(event.eventId, event);
  });
  const next: DrillHistoryDocument = {
    protocol: DRILL_HISTORY_PROTOCOL,
    events: [...byId.values()].sort(
      (left, right) => left.recordedAt.localeCompare(right.recordedAt) || left.eventId.localeCompare(right.eventId)
    )
  };
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, renderHistory(next), 'utf8');
  return next;
}

export function archiveDrillResults(request: { controlRoot: string; targetKey: string }): DrillHistoryDocument {
  const results = readDrillResults(request);
  const filePath = drillHistoryPath(request.controlRoot);
  return withFileLock(lockRequest(request.controlRoot, filePath), () =>
    appendHistoryEvents(request.controlRoot, results.events)
  );
}

export function nextDrillRunIdentity(controlRoot: string): number {
  const filePath = drillIdentityPath(controlRoot);
  return withFileLock(lockRequest(controlRoot, filePath), () => {
    const current = fs.existsSync(filePath)
      ? parseIdentity(fs.readFileSync(filePath, 'utf8'), filePath)
      : { protocol: DRILL_IDENTITY_PROTOCOL, next: 0 };
    const next = current.next + 1;
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, renderIdentity({ protocol: DRILL_IDENTITY_PROTOCOL, next }), 'utf8');
    return next;
  });
}

export function allDrillEvents(controlRoot: string): readonly DrillResultEvent[] {
  const directory = drillDirectory(controlRoot);
  const active = !fs.existsSync(directory)
    ? []
    : fs
        .readdirSync(directory, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .flatMap((entry) => readDrillResults({ controlRoot, targetKey: decodeURIComponent(entry.name) }).events);
  const byId = new Map(readDrillHistory(controlRoot).events.map((event) => [event.eventId, event]));
  [...active].forEach((event) => {
    const existing = byId.get(event.eventId);
    if (existing !== undefined && JSON.stringify(existing) !== JSON.stringify(event))
      throw new Error(`Drill event identity conflict ${event.eventId}`);
    byId.set(event.eventId, event);
  });
  return [...byId.values()].sort(
    (left, right) => left.recordedAt.localeCompare(right.recordedAt) || left.eventId.localeCompare(right.eventId)
  );
}

export function appendDrillResult(request: {
  controlRoot: string;
  target: ArtifactTarget;
  event: DrillResultEvent;
}): DrillResultsDocument {
  const targetKey = artifactTargetKey(request.target);
  if (request.event.targetKey !== targetKey)
    throw new Error(`Drill result target mismatch ${request.event.targetKey} != ${targetKey}`);
  const filePath = drillResultsPath(request.controlRoot, targetKey);
  return withFileLock(lockRequest(request.controlRoot, filePath), () => {
    const current = readDrillResults({ controlRoot: request.controlRoot, targetKey });
    if (current.events.some((event) => event.eventId === request.event.eventId))
      throw new Error(`Duplicate drill result event ${request.event.eventId}`);
    const next = { ...current, events: [...current.events, request.event] };
    fs.writeFileSync(filePath, render(next), 'utf8');
    return next;
  });
}

export function drillEntries(directory: string): readonly string[] {
  return fs.existsSync(path.join(directory, DRILL_RESULTS_FILE_NAME)) ? ['results'] : [];
}

export interface DrillResultsClearResult {
  outcome: 'cleared' | 'absent';
  targetKey: string;
  removed: readonly string[];
}

export function clearDrillResults(request: { controlRoot: string; targetKey: string }): DrillResultsClearResult {
  const directory = drillTargetDirectory(request.controlRoot, request.targetKey);
  if (!fs.existsSync(directory)) return { outcome: 'absent', targetKey: request.targetKey, removed: [] };
  const removed = drillEntries(directory);
  fs.rmSync(directory, { recursive: true, force: true });
  return { outcome: 'cleared', targetKey: request.targetKey, removed };
}

export function clearDrillShadowTarget(controlRoot: string, target: ArtifactTarget): void {
  if (target.target !== 'issue')
    throw new Error(`Drill shadow cleanup requires an issue target ${JSON.stringify(target)}`);
  const config = readConfig(controlRoot);
  const root = path.join(controlRoot, activeIssuesRoot(config));
  fs.rmSync(path.join(root, target.slug), { recursive: true, force: true });
  fs.rmSync(path.join(root, `${target.slug}.md`), { force: true });
}
