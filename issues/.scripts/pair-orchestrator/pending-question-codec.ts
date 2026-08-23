import type { JsonValue } from './driver-model';
import { BoundaryParseError, asObject, asString, parseJson, required } from './command-boundaries';
import { BoundaryParseError as LifecycleBoundaryParseError } from '../lifecycle/boundary-error';
import { decodeSessionRegistrySegment, encodeSessionRegistrySegment } from '../lifecycle/path-segment-codec';

export const PENDING_QUESTION_PROTOCOL = 'pending-question/v1' as const;
export const PENDING_QUESTION_DIRECTORY = 'issues/open/.pending-questions';
export const PENDING_QUESTION_FILE_EXTENSION = '.json';

export interface PendingQuestionMarker {
  protocol: typeof PENDING_QUESTION_PROTOCOL;
  pane_id: string;
  question_id: string;
  opened_at: string;
}

const MARKER_KEYS = ['protocol', 'pane_id', 'question_id', 'opened_at'] as const;
const CANONICAL_TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function refusal(source: string, field: string, message: string): never {
  throw new BoundaryParseError('pending-question', `${source}.${field}`, message);
}

function sourceFileName(source: string): string {
  const separator = Math.max(source.lastIndexOf('/'), source.lastIndexOf('\\'));
  return source.slice(separator + 1);
}

function validIdentifier(value: string, source: string, field: 'pane_id' | 'question_id'): string {
  if (value.length === 0) refusal(source, field, 'expected a non-empty identifier');
  if ([...value].some((character) => character.charCodeAt(0) <= 0x1f || character.charCodeAt(0) === 0x7f))
    refusal(source, field, 'must not contain control characters');
  return value;
}

function identifier(record: ReturnType<typeof asObject>, key: 'pane_id' | 'question_id', source: string): string {
  return validIdentifier(asString(required(record, key, `${source}.${key}`), `${source}.${key}`), source, key);
}

function timestamp(value: string, source: string): string {
  const parsed = new Date(value);
  if (
    !CANONICAL_TIMESTAMP_PATTERN.test(value) ||
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString() !== value
  ) {
    refusal(source, 'opened_at', 'expected a canonical ISO timestamp');
  }
  return value;
}

function markerFilename(source: string, fileName: string | undefined): string {
  const actual = fileName === undefined ? sourceFileName(source) : sourceFileName(fileName);
  if (!actual.endsWith(PENDING_QUESTION_FILE_EXTENSION)) refusal(source, 'filename', 'expected a final .json marker');
  return actual;
}

function encodePaneId(paneId: string, source: string): string {
  try {
    return encodeSessionRegistrySegment(paneId);
  } catch (error) {
    if (error instanceof LifecycleBoundaryParseError) refusal(source, 'pane_id', error.message);
    throw error;
  }
}

function decodePaneId(fileName: string, source: string): string {
  const stem = fileName.slice(0, -PENDING_QUESTION_FILE_EXTENSION.length);
  try {
    return decodeSessionRegistrySegment(stem);
  } catch (error) {
    if (error instanceof LifecycleBoundaryParseError) refusal(source, 'pane_id', error.message);
    throw error;
  }
}

export function pendingQuestionFileName(paneId: string): string {
  return `${encodePaneId(
    validIdentifier(paneId, PENDING_QUESTION_DIRECTORY, 'pane_id'),
    PENDING_QUESTION_DIRECTORY
  )}${PENDING_QUESTION_FILE_EXTENSION}`;
}

export function pendingQuestionPaneId(fileName: string, source = fileName): string {
  const actual = sourceFileName(fileName);
  if (!actual.endsWith(PENDING_QUESTION_FILE_EXTENSION)) refusal(source, 'filename', 'expected a final .json marker');
  return decodePaneId(actual, source);
}

export function parsePendingQuestionMarker(raw: string, source: string, fileName?: string): PendingQuestionMarker {
  const record = asObject(parseJson(raw, `${source}.marker`), `${source}.marker`);
  const unexpected = Object.keys(record).filter((key) => !MARKER_KEYS.includes(key as (typeof MARKER_KEYS)[number]));
  if (unexpected.length > 0) refusal(source, 'marker', `unexpected key(s): ${unexpected.join(', ')}`);
  const protocol = asString(required(record, 'protocol', `${source}.protocol`), `${source}.protocol`);
  if (protocol !== PENDING_QUESTION_PROTOCOL) refusal(source, 'protocol', `expected ${PENDING_QUESTION_PROTOCOL}`);
  const paneId = identifier(record, 'pane_id', source);
  const questionId = identifier(record, 'question_id', source);
  const openedAt = timestamp(
    asString(required(record, 'opened_at', `${source}.opened_at`), `${source}.opened_at`),
    source
  );
  const expectedFileName = pendingQuestionFileName(paneId);
  if (markerFilename(source, fileName) !== expectedFileName)
    refusal(source, 'pane_id', `filename does not match pane_id; expected ${expectedFileName}`);
  return { protocol: PENDING_QUESTION_PROTOCOL, pane_id: paneId, question_id: questionId, opened_at: openedAt };
}

export function renderPendingQuestionMarker(marker: PendingQuestionMarker): string {
  const ordered: readonly (readonly [string, JsonValue])[] = [
    ['protocol', marker.protocol],
    ['pane_id', marker.pane_id],
    ['question_id', marker.question_id],
    ['opened_at', marker.opened_at]
  ];
  return `${JSON.stringify(Object.fromEntries(ordered), null, 2)}\n`;
}
