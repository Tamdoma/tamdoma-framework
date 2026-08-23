#!/usr/bin/env bun

// Pure parsing and rendering: no filesystem, no process, no clock. This module is the code form of
// `consult-issue/lanes/align.md`, so "may the rebuttal round be skipped?" is answered by a parsed
// artifact rather than by absence of evidence.
//
// Fail-toward-fork throughout: every verdict but `agree` costs one scoped round, and a file this
// codec refuses is worth exactly as much as no file at all — the caller runs the full round.

import * as yaml from 'js-yaml';
import type { DecisionForkId, DecisionTable } from './decision-table-codec';
import { DecisionTableError, isDecisionForkId, parseDecisionTable } from './decision-table-codec';
import type { RunStatusSlot } from './lifecycle-model';

export const ALIGNMENT_PROTOCOL = 'alignment/v1';

export const ALIGNMENT_FILE_NAME = 'alignment.yaml';

export const ALIGNMENT_ROW_VERDICTS = ['agree', 'conflict', 'unmatched'] as const;

export const ALIGNMENT_ESCALATION_VERDICTS = ['none', 'split'] as const;

// What the peer slot owes an unmatched row in its scoped rebuttal. The synthesis blocks until every
// unmatched row carries one, so silence never reads as agreement.
export const ALIGNMENT_RESPONSES = ['adopt', 'contest', 'out-of-scope'] as const;

const ROW_ID_PATTERN = /^A\d+$/;

const ALIGNMENT_SLOTS: readonly RunStatusSlot[] = ['a', 'b'];

export type AlignmentRowId = `A${number}`;

export type AlignmentRowVerdict = (typeof ALIGNMENT_ROW_VERDICTS)[number];

export type AlignmentEscalationVerdict = (typeof ALIGNMENT_ESCALATION_VERDICTS)[number];

export type AlignmentResponse = (typeof ALIGNMENT_RESPONSES)[number];

// A row the matcher paired across both tables. `agree` requires both the choice and the rationale to
// align; anything less confident is a `conflict`.
export interface AlignmentMatchedRow {
  id: AlignmentRowId;
  verdict: 'agree' | 'conflict';
  a: DecisionForkId;
  b: DecisionForkId;
}

// A row one table carries and the other does not. Its source is either that table's fork id or the
// owning position's substantive `## Outside Frame`; the peer answers either form.
export type AlignmentUnmatchedSource = { kind: 'fork'; fork: DecisionForkId } | { kind: 'outside-frame' };

export interface AlignmentUnmatchedRow {
  id: AlignmentRowId;
  verdict: 'unmatched';
  slot: RunStatusSlot;
  source: AlignmentUnmatchedSource;
  response?: AlignmentResponse;
}

export type AlignmentRow = AlignmentMatchedRow | AlignmentUnmatchedRow;

export interface AlignmentEscalation {
  verdict: AlignmentEscalationVerdict;
  reason: string;
}

export interface Alignment {
  protocol: typeof ALIGNMENT_PROTOCOL;
  rows: readonly AlignmentRow[];
  escalation: AlignmentEscalation;
}

// The run-status vocabulary the artifact resolves to: what the recorded verdict must say, derived
// from the file rather than asserted beside it.
export type AlignmentVerdict = 'agree' | 'contested' | 'split';

export class AlignmentError extends Error {
  readonly label: string;

  constructor(label: string, detail: string) {
    super(`Expected ${label} ${detail}`);
    this.name = 'AlignmentError';
    this.label = label;
  }
}

type YamlRecord = Record<string, unknown>;

function asRecord(value: unknown, label: string, field: string): YamlRecord {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) return value as YamlRecord;
  throw new AlignmentError(label, `${field} to be a mapping`);
}

function assertExactFields(record: YamlRecord, allowed: readonly string[], label: string, field: string): void {
  const unexpected = Object.keys(record).find((key) => !allowed.includes(key));
  if (unexpected !== undefined) throw new AlignmentError(label, `${field} to carry only ${allowed.join(', ')}`);
}

function asNonEmptyString(value: unknown, label: string, field: string): string {
  if (typeof value === 'string' && value.trim().length > 0) return value.trim();
  throw new AlignmentError(label, `${field} to be a non-empty string`);
}

function asClosed<T extends string>(value: unknown, label: string, field: string, allowed: readonly T[]): T {
  const raw = asNonEmptyString(value, label, field);
  if ((allowed as readonly string[]).includes(raw)) return raw as T;
  throw new AlignmentError(label, `${field} to be one of ${allowed.join(', ')}, got ${raw}`);
}

function asForkId(value: unknown, label: string, field: string): DecisionForkId {
  const raw = asNonEmptyString(value, label, field);
  if (isDecisionForkId(raw)) return raw;
  throw new AlignmentError(label, `${field} to name a fork id F<n>, got ${raw}`);
}

function parseUnmatchedSource(record: YamlRecord, label: string, id: string): AlignmentUnmatchedSource {
  if (record.fork === undefined) {
    assertExactFields(record, ['id', 'verdict', 'slot', 'source', 'response'], label, id);
    asClosed(record.source, label, `${id}.source`, ['outside-frame'] as const);
    return { kind: 'outside-frame' };
  }
  assertExactFields(record, ['id', 'verdict', 'slot', 'fork', 'response'], label, id);
  return { kind: 'fork', fork: asForkId(record.fork, label, `${id}.fork`) };
}

function parseRow(value: unknown, label: string, index: number): AlignmentRow {
  const field = `row ${index + 1}`;
  const record = asRecord(value, label, field);
  const id = asNonEmptyString(record.id, label, `${field}.id`);
  const expectedId = `A${index + 1}`;
  if (!ROW_ID_PATTERN.test(id) || id !== expectedId)
    throw new AlignmentError(label, `to number rows contiguously from A1, expected ${expectedId}, got ${id}`);
  const verdict = asClosed(record.verdict, label, `${id}.verdict`, ALIGNMENT_ROW_VERDICTS);
  if (verdict === 'unmatched') {
    const slot = asClosed(record.slot, label, `${id}.slot`, ALIGNMENT_SLOTS);
    return {
      id: id as AlignmentRowId,
      verdict,
      slot,
      source: parseUnmatchedSource(record, label, id),
      ...(record.response === undefined
        ? {}
        : { response: asClosed(record.response, label, `${id}.response`, ALIGNMENT_RESPONSES) })
    };
  }
  assertExactFields(record, ['id', 'verdict', 'a', 'b'], label, id);
  return {
    id: id as AlignmentRowId,
    verdict,
    a: asForkId(record.a, label, `${id}.a`),
    b: asForkId(record.b, label, `${id}.b`)
  };
}

function parseEscalation(value: unknown, label: string): AlignmentEscalation {
  const record = asRecord(value, label, 'escalation');
  assertExactFields(record, ['verdict', 'reason'], label, 'escalation');
  return {
    verdict: asClosed(record.verdict, label, 'escalation.verdict', ALIGNMENT_ESCALATION_VERDICTS),
    // Stated for `none` as well as for `split`: the reason is the matcher's evidence either way.
    reason: asNonEmptyString(record.reason, label, 'escalation.reason')
  };
}

// Syntax failures arrive as the codec's own error, so one consumer catch covers "this file does not
// answer the alignment question" whatever the reason.
function loadAlignmentYaml(raw: string, label: string): unknown {
  try {
    return yaml.load(raw);
  } catch (error) {
    if (error instanceof yaml.YAMLException) throw new AlignmentError(label, `to parse as YAML: ${error.message}`);
    throw error;
  }
}

// One pass over the artifact. `label` names the file in every error, because a codec failure is
// always a repair instruction for one written artifact.
export function parseAlignment(raw: string, label: string): Alignment {
  const record = asRecord(loadAlignmentYaml(raw, label), label, 'the alignment artifact');
  assertExactFields(record, ['protocol', 'rows', 'escalation'], label, 'the alignment artifact');
  if (record.protocol !== ALIGNMENT_PROTOCOL)
    throw new AlignmentError(label, `protocol to be ${ALIGNMENT_PROTOCOL}, got ${String(record.protocol)}`);
  if (!Array.isArray(record.rows)) throw new AlignmentError(label, 'rows to be a list');
  // An alignment that classified nothing is not evidence of agreement, so it is refused rather than
  // read as an empty agreeing set.
  if (record.rows.length === 0) throw new AlignmentError(label, 'rows to classify at least one row pair');
  return {
    protocol: ALIGNMENT_PROTOCOL,
    rows: record.rows.map((row, index) => parseRow(row, label, index)),
    escalation: parseEscalation(record.escalation, label)
  };
}

// Deterministic render: the same alignment renders byte-identically however it was parsed, which is
// what lets the rebuttal round rewrite one row's response without rewriting the artifact's meaning.
export function renderAlignment(alignment: Alignment): string {
  return [
    `protocol: ${alignment.protocol}`,
    ...renderAlignmentRowLines('rows', alignment.rows),
    'escalation:',
    `  verdict: ${alignment.escalation.verdict}`,
    `  reason: ${JSON.stringify(alignment.escalation.reason)}`,
    ''
  ].join('\n');
}

function renderAlignmentRowLines(field: string, rows: readonly AlignmentRow[]): readonly string[] {
  if (rows.length === 0) return [`${field}: []`];
  return [
    `${field}:`,
    ...rows.flatMap((row) =>
      row.verdict === 'unmatched'
        ? [
            `  - id: ${row.id}`,
            `    verdict: ${row.verdict}`,
            `    slot: ${row.slot}`,
            ...(row.source.kind === 'fork' ? [`    fork: ${row.source.fork}`] : ['    source: outside-frame']),
            ...(row.response === undefined ? [] : [`    response: ${row.response}`])
          ]
        : [`  - id: ${row.id}`, `    verdict: ${row.verdict}`, `    a: ${row.a}`, `    b: ${row.b}`]
    )
  ];
}

export function renderAlignmentRows(field: string, rows: readonly AlignmentRow[]): string {
  return renderAlignmentRowLines(field, rows).join('\n');
}

function tableSourceKeys(slot: RunStatusSlot, table: DecisionTable, label: string): readonly string[] {
  if (!table.present) throw new AlignmentError(label, `to reference a present decision table for slot ${slot}`);
  return [
    ...table.rows.map((row) => `${slot}:fork:${row.id}`),
    ...(table.outsideFrame === null || table.outsideFrame.length === 0 ? [] : [`${slot}:outside-frame`])
  ];
}

function alignmentSourceKeys(alignment: Alignment): readonly string[] {
  return alignment.rows.flatMap((row) =>
    row.verdict === 'unmatched'
      ? [row.source.kind === 'fork' ? `${row.slot}:fork:${row.source.fork}` : `${row.slot}:outside-frame`]
      : [`a:fork:${row.a}`, `b:fork:${row.b}`]
  );
}

// Cross-file referential integrity is part of the positive evidence that buys a rebuttal skip. Every
// table row and every substantive Outside Frame appears exactly once; stale, invented, duplicated,
// or omitted sources make the alignment worth the same as no artifact.
export function assertAlignmentSources(
  alignment: Alignment,
  tables: Readonly<Record<RunStatusSlot, DecisionTable>>,
  label: string
): void {
  const expected = ALIGNMENT_SLOTS.flatMap((slot) => tableSourceKeys(slot, tables[slot], label)).sort();
  const actual = [...alignmentSourceKeys(alignment)].sort();
  if (JSON.stringify(actual) !== JSON.stringify(expected))
    throw new AlignmentError(
      label,
      `sources to cover each decision-table row and substantive Outside Frame exactly once; expected ${expected.join(', ')}, got ${actual.join(', ')}`
    );
}

export function parseAlignmentAgainstPositions(
  raw: string,
  label: string,
  positions: Readonly<Record<RunStatusSlot, string>>
): Alignment {
  const alignment = parseAlignment(raw, label);
  try {
    assertAlignmentSources(
      alignment,
      {
        a: parseDecisionTable(positions.a, 'planning/a.md'),
        b: parseDecisionTable(positions.b, 'planning/b.md')
      },
      label
    );
    return alignment;
  } catch (error) {
    if (error instanceof DecisionTableError)
      throw new AlignmentError(label, `source tables to parse: ${error.message}`);
    throw error;
  }
}

export function alignmentContestedRows(alignment: Alignment): readonly AlignmentRow[] {
  return alignment.rows.filter((row) => row.verdict !== 'agree');
}

// The verdict the run-status record must carry. Escalation wins over contest: a split lane runs its
// own rounds, so the unified round would be paid twice.
export function alignmentVerdict(alignment: Alignment): AlignmentVerdict {
  if (alignment.escalation.verdict === 'split') return 'split';
  return alignmentContestedRows(alignment).length === 0 ? 'agree' : 'contested';
}

// Whether a further rebuttal round is owed, answered from the artifact alone. This is the classify
// step's whole question, and where the alignment already carries the answer mechanically the step
// costs a model turn to restate a fact the file states.
//
// Fail-toward-the-model-turn, on the same terms the rest of this codec fails toward the fork: a
// derivation is offered only when every contested row is an unmatched row carrying a recorded
// response. A `conflict` row has no response field at all — the two tables disagree and only a
// reader can say whether the disagreement survived — so one conflict row makes the whole census
// non-derivable rather than making the answer a guess.
export type AlignmentRoundVerdict = 'required' | 'not-required';

export type AlignmentRoundDerivation =
  { outcome: 'derived'; verdict: AlignmentRoundVerdict; reason: string } | { outcome: 'not-derivable'; reason: string };

export function deriveAlignmentRoundVerdict(alignment: Alignment): AlignmentRoundDerivation {
  const contested = alignmentContestedRows(alignment);
  const conflicts = contested.filter((row) => row.verdict === 'conflict');
  if (conflicts.length > 0)
    return {
      outcome: 'not-derivable',
      reason: `conflict row(s) ${conflicts.map((row) => row.id).join(', ')} carry no recorded response`
    };
  const unanswered = alignmentUnansweredRowIds(alignment);
  if (unanswered.length > 0)
    return { outcome: 'not-derivable', reason: `unmatched row(s) ${unanswered.join(', ')} record no response` };
  const survived = contested.filter(
    (row): row is AlignmentUnmatchedRow => row.verdict === 'unmatched' && row.response === 'contest'
  );
  return survived.length === 0
    ? {
        outcome: 'derived',
        verdict: 'not-required',
        reason:
          contested.length === 0
            ? 'every alignment row agrees'
            : `every contested row was adopted or ruled out of scope (${contested.map((row) => row.id).join(', ')})`
      }
    : {
        outcome: 'derived',
        verdict: 'required',
        reason: `contested row(s) ${survived.map((row) => row.id).join(', ')} recorded contest`
      };
}

// The rows the peer slot still owes an answer. Synthesis blocks on a non-empty list.
export function alignmentUnansweredRowIds(alignment: Alignment): readonly AlignmentRowId[] {
  return alignment.rows
    .filter((row): row is AlignmentUnmatchedRow => row.verdict === 'unmatched' && row.response === undefined)
    .map((row) => row.id);
}
