#!/usr/bin/env bun
// Meta row edit applier: the only writer of meta-mapping.md on the targeted/apply-change route. Each edit
// rewrites the route's Quick Reference cell, the matching Page-by-Page row's value cell and its character
// count (the first digit run in the Notes cell), and the route's Summary row cells under a header naming the
// edited field (a pure number becomes the new length, the old H1 text becomes the new H1, anything else
// stays byte-identical). A file without a `## Summary` section gets no summary edit. Rows are rebuilt as
// `| ` + cells.join(' | ') + ` |` so only targeted cell contents change; every other byte stays.
//
// Usage:
//   apply-meta-row-edits.ts --mapping <path> --edits <path-to-json-edits-file>
//   edits file JSON: [{ "route": string, "field": "title"|"description"|"h1", "value": string }]
//
// On success stdout prints a `plan_violations:` heading then one `<route>: <codes or none>` line per edited
// route, in edit order, from a post-write re-parse. Exit 0 applied, 1 edit failure (stderr names the route),
// 2 unreadable input. All validation runs before any write; one bad edit writes nothing.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { parseArgs } from 'node:util';

type Field = 'title' | 'description' | 'h1';
type Edit = { route: string; field: Field; value: string };
type MetaRecord = { route: string; title: string; description: string; h1: string; primary_keyword: string };

const requireJs = createRequire(import.meta.url);
const metaMapping = requireJs('../../_shared/libraries/meta-slice/meta-mapping.js') as {
  parseMetaMapping: (markdown: string) => Map<string, MetaRecord>;
  normalizeRouteKey: (route: string) => string;
};
const metaPlanSummary = requireJs('../../test-verify/scripts/meta-plan-summary.js') as {
  planViolations: (records: MetaRecord[]) => string[];
};
const { normalizeRouteKey } = metaMapping;

const FIELD_LABEL: Record<Field, string> = { title: 'title tag', description: 'meta description', h1: 'h1' };

class EditError extends Error {}

// Split a table row into trimmed cell contents, preserving escape bytes. A pipe preceded by an odd-length
// backslash run is escaped, not a delimiter — mirrors splitMarkdownRow's delimiter scan.
function rowCells(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let cell = '';
  let backslashes = 0;
  for (const char of trimmed) {
    if (char === '|' && backslashes % 2 === 0) {
      cells.push(cell.trim());
      cell = '';
      backslashes = 0;
      continue;
    }
    cell += char;
    backslashes = char === '\\' ? backslashes + 1 : 0;
  }
  cells.push(cell.trim());
  return cells;
}

const rebuildRow = (cells: string[]): string => `| ${cells.join(' | ')} |`;

function replaceCell(line: string, cellIndex: number, next: string): string {
  const cells = rowCells(line);
  cells[cellIndex] = next;
  return rebuildRow(cells);
}

function quickReference(lines: string[]): { headerIndex: number; headerCells: string[]; dataIndices: number[] } | null {
  const headerIndex = lines.findIndex((line: string) => {
    const normalized = line.toLowerCase();
    return normalized.includes('| page url |') && normalized.includes('| title tag |') && normalized.includes('| meta description |');
  });
  if (headerIndex === -1) return null;
  const dataIndices: number[] = [];
  for (let index = headerIndex + 2; index < lines.length; index += 1) {
    if (!lines[index]!.trim().startsWith('|')) break;
    dataIndices.push(index);
  }
  return { headerIndex, headerCells: rowCells(lines[headerIndex]!), dataIndices };
}

function quickReferenceRow(lines: string[], routeKey: string): number | null {
  const table = quickReference(lines);
  if (table === null) return null;
  return table.dataIndices.find((index: number) => normalizeRouteKey(rowCells(lines[index]!)[0] ?? '') === routeKey) ?? null;
}

function quickReferenceColumn(lines: string[], field: Field): number {
  const table = quickReference(lines);
  if (table === null) return -1;
  return table.headerCells.findIndex((cell: string) => cell.toLowerCase() === FIELD_LABEL[field]);
}

const cleanLabel = (cell: string): string => cell.replace(/\*/g, '').trim().toLowerCase();

// Scan `### ` sections for the block whose URL row normalizes to the edit route; within it, the row whose
// first cell stripped of `*` and lowercased is the field label.
function pageBlockRow(lines: string[], routeKey: string, field: Field): number | null {
  for (let start = 0; start < lines.length; start += 1) {
    if (!lines[start]!.startsWith('### ')) continue;
    const next = lines.findIndex((line: string, index: number) => index > start && line.startsWith('### '));
    const end = next === -1 ? lines.length : next;
    const inBlock = lines.slice(start + 1, end).map((line: string, offset: number) => ({ line, index: start + 1 + offset }));
    const urlRow = inBlock.find(({ line }: { line: string }) => line.trim().startsWith('|') && cleanLabel(rowCells(line)[0] ?? '') === 'url');
    if (urlRow === undefined || normalizeRouteKey(rowCells(urlRow.line)[1] ?? '') !== routeKey) continue;
    const labelRow = inBlock.find(({ line }: { line: string }) => line.trim().startsWith('|') && cleanLabel(rowCells(line)[0] ?? '') === FIELD_LABEL[field]);
    return labelRow === undefined ? null : labelRow.index;
  }
  return null;
}

function summaryTable(lines: string[]): { headerCells: string[]; dataIndices: number[] } | null {
  const heading = lines.findIndex((line: string) => /^##\s+Summary\s*$/.test(line.trim()));
  if (heading === -1) return null;
  const headerIndex = lines.findIndex((line: string, index: number) => index > heading && line.trim().startsWith('|'));
  if (headerIndex === -1) return null;
  const dataIndices: number[] = [];
  for (let index = headerIndex + 2; index < lines.length; index += 1) {
    if (!lines[index]!.trim().startsWith('|')) break;
    dataIndices.push(index);
  }
  return { headerCells: rowCells(lines[headerIndex]!), dataIndices };
}

function summaryRow(lines: string[], routeKey: string): number | null {
  const table = summaryTable(lines);
  if (table === null) return null;
  return table.dataIndices.find((index: number) => normalizeRouteKey(rowCells(lines[index]!)[0] ?? '') === routeKey) ?? null;
}

// A summary table is per-route when at least one data row's first cell normalizes to a mapping route;
// one matching no route is an aggregate (counts, not routes) and carries no per-route cells.
function perRouteSummary(lines: string[], summary: { headerCells: string[]; dataIndices: number[] }, records: Map<string, MetaRecord>): boolean {
  return summary.dataIndices.some((index: number) => records.has(normalizeRouteKey(rowCells(lines[index]!)[0] ?? '')));
}

// Validate every edit against the pre-edit lines: the route parses, every write target exists, no value
// holds a pipe or newline. Throws EditError naming the route before any write.
function validate(lines: string[], edits: Edit[], records: Map<string, MetaRecord>): void {
  const summary = summaryTable(lines);
  const perRoute = summary !== null && perRouteSummary(lines, summary, records);
  for (const edit of edits) {
    const routeKey = normalizeRouteKey(edit.route);
    if (!records.has(routeKey)) throw new EditError(`${edit.route}: route is not in the mapping`);
    if (edit.value.includes('|') || edit.value.includes('\n')) throw new EditError(`${edit.route}: ${edit.field} value must not hold a pipe or newline`);
    const qrRowIndex = quickReferenceRow(lines, routeKey);
    const qrColumn = quickReferenceColumn(lines, edit.field);
    if (qrRowIndex === null || qrColumn === -1 || rowCells(lines[qrRowIndex]!).length <= qrColumn)
      throw new EditError(`${edit.route}: no Quick Reference row or ${edit.field} column`);
    const pageRowIndex = pageBlockRow(lines, routeKey, edit.field);
    if (pageRowIndex === null) throw new EditError(`${edit.route}: no Page-by-Page ${FIELD_LABEL[edit.field]} row`);
    const pageCells = rowCells(lines[pageRowIndex]!);
    if (edit.field !== 'h1' && !/\d/.test(pageCells[2] ?? '')) throw new EditError(`${edit.route}: Page-by-Page Notes cell holds no character count`);
    if (perRoute) {
      const rowIndex = summaryRow(lines, routeKey);
      if (rowIndex === null) throw new EditError(`${edit.route}: no Summary row`);
      const width = rowCells(lines[rowIndex]!).length;
      summary.headerCells.forEach((header: string, column: number) => {
        if (header.toLowerCase().includes(edit.field) && column >= width) throw new EditError(`${edit.route}: Summary row lacks the ${edit.field} column`);
      });
    }
  }
}

// Apply splitMarkdownRow's unescape rule (a backslash yields the character it precedes) so a cell holding
// `\|` compares equal to the parsed value, which holds `|`.
function unescapeCell(cell: string): string {
  let out = '';
  for (let index = 0; index < cell.length; index += 1) {
    if (cell[index] === '\\' && index + 1 < cell.length) {
      out += cell[index + 1];
      index += 1;
      continue;
    }
    out += cell[index];
  }
  return out;
}

// Apply one edit to the in-memory line array. currentH1 holds each route's h1 immediately before this edit,
// matching a re-parse of the file at this point.
function applyEdit(lines: string[], edit: Edit, currentH1: Map<string, string>): void {
  const routeKey = normalizeRouteKey(edit.route);
  const newLength = String(edit.value.length);

  const qrRowIndex = quickReferenceRow(lines, routeKey)!;
  lines[qrRowIndex] = replaceCell(lines[qrRowIndex]!, quickReferenceColumn(lines, edit.field), edit.value);

  const pageRowIndex = pageBlockRow(lines, routeKey, edit.field)!;
  lines[pageRowIndex] = replaceCell(lines[pageRowIndex]!, 1, edit.value);
  if (edit.field !== 'h1') {
    const cells = rowCells(lines[pageRowIndex]!);
    cells[2] = cells[2]!.replace(/\d+/, newLength);
    lines[pageRowIndex] = rebuildRow(cells);
  }

  const summary = summaryTable(lines);
  const rowIndex = summary === null ? null : summaryRow(lines, routeKey);
  if (summary !== null && rowIndex !== null) {
    summary.headerCells.forEach((header: string, column: number) => {
      if (!header.toLowerCase().includes(edit.field)) return;
      const cells = rowCells(lines[rowIndex]!);
      const cell = cells[column]!;
      if (/^\d+$/.test(cell)) {
        lines[rowIndex] = replaceCell(lines[rowIndex]!, column, newLength);
        return;
      }
      if (edit.field === 'h1' && unescapeCell(cell) === (currentH1.get(routeKey) ?? '')) lines[rowIndex] = replaceCell(lines[rowIndex]!, column, edit.value);
    });
  }
  if (edit.field === 'h1') currentH1.set(routeKey, edit.value);
}

// Violation strings are CODE:route or CODE:route,route (the overcap form appends :length). The route count
// for a violation is every comma-separated entry of the first segment after the code.
function violationRoutes(violation: string): string[] {
  const firstColon = violation.indexOf(':');
  const rest = violation.slice(firstColon + 1);
  const segment = rest.split(':', 1)[0]!;
  return segment.split(',').map((route: string) => normalizeRouteKey(route));
}

const violationCode = (violation: string): string => violation.slice(0, violation.indexOf(':'));

function readEdits(path: string): Edit[] {
  const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(parsed)) throw new EditError('edits file must hold a JSON array of {route, field, value}');
  return parsed.map((entry: unknown): Edit => {
    if (typeof entry !== 'object' || entry === null) throw new EditError('each edit must be an object');
    const { route, field, value } = entry as { route?: unknown; field?: unknown; value?: unknown };
    if (typeof route !== 'string' || typeof value !== 'string' || (field !== 'title' && field !== 'description' && field !== 'h1'))
      throw new EditError('each edit must be { "route": string, "field": "title"|"description"|"h1", "value": string }');
    return { route, field, value };
  });
}

const { values } = parseArgs({
  options: { mapping: { type: 'string' }, edits: { type: 'string' } },
  strict: true
});

if (values.mapping === undefined || values.edits === undefined) {
  process.stderr.write('usage: apply-meta-row-edits.ts --mapping <path> --edits <path-to-json-edits-file>\n');
  process.exit(2);
}

let original: string;
let edits: Edit[];
try {
  original = readFileSync(values.mapping, 'utf8');
  edits = readEdits(values.edits);
} catch (error) {
  if (error instanceof EditError) {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(2);
}

let records: Map<string, MetaRecord>;
try {
  records = metaMapping.parseMetaMapping(original);
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(2);
}

const lines = original.split('\n');
try {
  validate(lines, edits, records);
} catch (error) {
  if (!(error instanceof EditError)) throw error;
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}

const currentH1 = new Map<string, string>(Array.from(records.entries(), ([key, record]: [string, MetaRecord]) => [key, record.h1]));
for (const edit of edits) applyEdit(lines, edit, currentH1);
writeFileSync(values.mapping, `${lines.join('\n')}`, 'utf8');

const postRecords = metaMapping.parseMetaMapping(readFileSync(values.mapping, 'utf8'));
const violations = metaPlanSummary.planViolations(Array.from(postRecords.values()));
const out = ['plan_violations:'];
const printed: string[] = [];
for (const edit of edits) {
  if (printed.includes(edit.route)) continue;
  printed.push(edit.route);
  const routeKey = normalizeRouteKey(edit.route);
  const codes = violations.filter((violation: string) => violationRoutes(violation).includes(routeKey)).map(violationCode);
  out.push(`${edit.route}: ${codes.length === 0 ? 'none' : codes.join(',')}`);
}
process.stdout.write(`${out.join('\n')}\n`);
process.exit(0);
