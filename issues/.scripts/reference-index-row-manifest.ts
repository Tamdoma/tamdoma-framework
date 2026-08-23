import { parseReferenceIndexRows } from './reference-index-change-classifier';

export const REFERENCE_INDEX_ROW_MANIFEST_PROTOCOL = 'reference-index-rows/v1' as const;

export interface AddRowOperation {
  kind: 'add';
  key: string;
  after: string;
  anchorKey: string;
  placement: 'before' | 'after';
}

export interface ReplaceRowOperation {
  kind: 'replace';
  key: string;
  before: string;
  after: string;
}

export interface RemoveRowOperation {
  kind: 'remove';
  key: string;
  before: string;
}

export type RowOperation = AddRowOperation | ReplaceRowOperation | RemoveRowOperation;

export interface RowManifest {
  protocol: typeof REFERENCE_INDEX_ROW_MANIFEST_PROTOCOL;
  message: string;
  operations: RowOperation[];
}

type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
type JsonRecord = { [key: string]: JsonValue };

interface ContentLine {
  text: string;
  ending: string;
}

function fail(key: string, message: string): never {
  throw new TypeError(`Invalid reference-index row manifest entry ${key}: ${message}`);
}

function recordValue(value: JsonValue, key: string): JsonRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(key, 'expected an object');
  return value;
}

function stringField(record: JsonRecord, field: string, key: string): string {
  const value = record[field];
  if (typeof value !== 'string') fail(key, `malformed entry: ${field} must be a string`);
  return value;
}

function fields(record: JsonRecord, expected: string[], key: string): void {
  const unexpected = Object.keys(record).filter((field) => !expected.includes(field));
  if (unexpected.length !== 0) fail(key, `malformed entry: unexpected field ${unexpected[0]}`);
}

function rowField(row: string, key: string, field: string): void {
  const parsed = parseReferenceIndexRows(row);
  if (parsed.length !== 1) fail(key, `malformed entry: ${field} must be one reference-index row`);
  if (parsed[0].path !== key) fail(key, `malformed entry: ${field} first cell disagrees with key`);
}

function parseAddOperation(record: JsonRecord, key: string): AddRowOperation {
  fields(record, ['kind', 'key', 'after', 'anchorKey', 'placement'], key);
  const after = stringField(record, 'after', key);
  const anchorKey = stringField(record, 'anchorKey', key);
  const placement = record.placement;
  if (anchorKey.length === 0 || (placement !== 'before' && placement !== 'after'))
    fail(key, 'malformed entry: add anchorKey or placement is invalid');
  rowField(after, key, 'after');
  return { kind: 'add', key, after, anchorKey, placement };
}

function parseReplaceOperation(record: JsonRecord, key: string): ReplaceRowOperation {
  fields(record, ['kind', 'key', 'before', 'after'], key);
  const before = stringField(record, 'before', key);
  const after = stringField(record, 'after', key);
  rowField(before, key, 'before');
  rowField(after, key, 'after');
  return { kind: 'replace', key, before, after };
}

function parseRemoveOperation(record: JsonRecord, key: string): RemoveRowOperation {
  fields(record, ['kind', 'key', 'before'], key);
  const before = stringField(record, 'before', key);
  rowField(before, key, 'before');
  return { kind: 'remove', key, before };
}

function parseOperation(value: JsonValue, index: number): RowOperation {
  const operationKey = `operations[${index}].key`;
  const record = recordValue(value, `operations[${index}]`);
  const statedKey = record.key;
  const key = typeof statedKey === 'string' && statedKey.length !== 0 ? statedKey : operationKey;
  if (typeof statedKey !== 'string' || statedKey.length === 0)
    fail(key, 'malformed entry: key must be a non-empty string');

  const kind = record.kind;
  if (typeof kind !== 'string') fail(key, 'malformed entry: kind must be a string');
  if (kind === 'add') return parseAddOperation(record, key);
  if (kind === 'replace') return parseReplaceOperation(record, key);
  if (kind === 'remove') return parseRemoveOperation(record, key);
  fail(key, `malformed entry: unsupported kind ${kind}`);
}

export function parseRowManifest(json: string): RowManifest {
  const parsed: JsonValue = JSON.parse(json) as JsonValue;
  const record = recordValue(parsed, 'manifest');
  if (record.protocol !== REFERENCE_INDEX_ROW_MANIFEST_PROTOCOL)
    fail('protocol', `expected ${REFERENCE_INDEX_ROW_MANIFEST_PROTOCOL}`);
  fields(record, ['protocol', 'message', 'operations'], 'manifest');
  const message = stringField(record, 'message', 'message');
  const operationValues = record.operations;
  if (!Array.isArray(operationValues)) fail('operations', 'expected an array');

  const operations = operationValues.map((value, index) => parseOperation(value, index));
  const keys = new Set<string>();
  for (const operation of operations) {
    if (keys.has(operation.key)) fail(operation.key, 'duplicate key across operations');
    keys.add(operation.key);
  }

  return { protocol: REFERENCE_INDEX_ROW_MANIFEST_PROTOCOL, message, operations };
}

function contentLines(content: string): ContentLine[] {
  const lines: ContentLine[] = [];
  let start = 0;
  for (let index = 0; index < content.length; index += 1) {
    const character = content[index];
    if (character === '\n') {
      const ending = index > 0 && content[index - 1] === '\r' ? '\r\n' : '\n';
      const textEnd = ending === '\r\n' ? index - 1 : index;
      lines.push({ text: content.slice(start, textEnd), ending });
      start = index + 1;
    } else if (character === '\r' && content[index + 1] !== '\n') {
      lines.push({ text: content.slice(start, index), ending: '\r' });
      start = index + 1;
    }
  }
  lines.push({ text: content.slice(start), ending: '' });
  return lines;
}

function renderLines(lines: ContentLine[]): string {
  return lines.map((line) => `${line.text}${line.ending}`).join('');
}

function lineCount(lines: ContentLine[], text: string): number {
  return lines.filter((line) => line.text === text).length;
}

function rowLineIndexes(lines: ContentLine[], key: string): number[] {
  return lines.flatMap((line, index) =>
    parseReferenceIndexRows(line.text).some((row) => row.path === key) ? [index] : []
  );
}

function newlineFor(lines: ContentLine[]): string {
  return lines.find((line) => line.ending !== '')?.ending ?? '\n';
}

function insertRow(lines: ContentLine[], index: number, row: string, placement: 'before' | 'after'): void {
  const newline = newlineFor(lines);
  if (placement === 'before') {
    const ending = index === 0 ? lines[index].ending || newline : lines[index - 1].ending || newline;
    lines.splice(index, 0, { text: row, ending });
    return;
  }

  const anchor = lines[index];
  if (anchor.ending === '') {
    anchor.ending = newline;
    lines.splice(index + 1, 0, { text: row, ending: '' });
    return;
  }
  lines.splice(index + 1, 0, { text: row, ending: anchor.ending });
}

interface ClaimSources {
  headContent: string;
  headLines: ContentLine[];
  worktreeContent: string;
}

function assertRowClaim(sources: ClaimSources, operation: RowOperation): void {
  if (operation.kind === 'add') {
    const anchorCount = parseReferenceIndexRows(sources.headContent).filter(
      (row) => row.path === operation.anchorKey
    ).length;
    if (anchorCount !== 1)
      throw new Error(`Reference-index row claim failed for ${operation.anchorKey}: anchor row is absent or ambiguous`);
  }
  if ('before' in operation) {
    if (!sources.headContent.includes(operation.before) || lineCount(sources.headLines, operation.before) !== 1)
      throw new Error(`Reference-index row claim failed for ${operation.key}: before row is absent or ambiguous`);
  }
  if ('after' in operation && !sources.worktreeContent.includes(operation.after))
    throw new Error(`Reference-index row claim failed for ${operation.key}: after row is absent`);
}

function beforeRowIndex(lines: ContentLine[], operation: ReplaceRowOperation | RemoveRowOperation): number {
  const indexes = lines.flatMap((line, index) => (line.text === operation.before ? [index] : []));
  if (indexes.length !== 1) throw new Error(`Reference-index row claim failed for ${operation.key}: before row moved`);
  return indexes[0];
}

function applyOperation(lines: ContentLine[], operation: RowOperation): void {
  if (operation.kind === 'replace') {
    lines[beforeRowIndex(lines, operation)].text = operation.after;
    return;
  }
  if (operation.kind === 'remove') {
    lines.splice(beforeRowIndex(lines, operation), 1);
    return;
  }

  const indexes = rowLineIndexes(lines, operation.anchorKey);
  if (indexes.length !== 1)
    throw new Error(`Reference-index row claim failed for ${operation.anchorKey}: anchor row moved`);
  insertRow(lines, indexes[0], operation.after, operation.placement);
}

export function applyRowOperations(headContent: string, worktreeContent: string, manifest: RowManifest): string {
  const headLines = contentLines(headContent);
  for (const operation of manifest.operations) assertRowClaim({ headContent, headLines, worktreeContent }, operation);

  const lines = headLines.map((line) => ({ ...line }));
  for (const operation of manifest.operations) applyOperation(lines, operation);
  return renderLines(lines);
}
