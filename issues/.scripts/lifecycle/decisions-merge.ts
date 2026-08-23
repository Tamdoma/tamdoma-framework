#!/usr/bin/env bun

// Pure merging and rendering: no filesystem, no process, no clock. This module is the script half of
// the coherence judge (`consult-issue/lanes/unified.md` `## Coherence Judge`): the content both
// positions already agreed on enters `implementation/plan.md` mechanically, so no paid pass ever
// authors it a second time.
//
// Only `agree` rows merge. A `conflict` row is a fork the judge must rule on, and an `unmatched` row
// is one slot's decision the peer answered in its scoped round — both are rulings with a rationale,
// which is model work. Silence here is never agreement: every row the merge omits is a row the judge
// still owes an entry for.

import type { Alignment, AlignmentMatchedRow } from './alignment-codec';
import type { DecisionForkId, DecisionTable, DecisionTableRow } from './decision-table-codec';
import type { RunStatusSlot } from './lifecycle-model';

export const MERGED_DECISIONS_HEADING = '## Decisions';

// The empty-merge body. A plan whose `## Decisions` section is blank is indistinguishable from one
// whose merge never ran, so the absence is stated rather than left as whitespace.
export const MERGED_DECISIONS_EMPTY_BODY =
  'No decision-table row was agreed by the alignment matcher; every decision below the merge is a judge ruling.';

const MERGED_DECISION_COLUMNS = ['Source', 'Decision', 'Choice', 'Why', 'Risk'] as const;

export type MergedDecisionId = `D${number}`;

export interface MergedDecisionSource {
  slot: RunStatusSlot;
  row: DecisionTableRow;
}

export interface MergedDecision {
  id: MergedDecisionId;
  // The question the decision answers, taken verbatim from slot A's row. Both slots' wordings are
  // rendered in the table below it, so nothing is lost by naming one of them in the heading.
  question: string;
  sources: readonly MergedDecisionSource[];
}

export class DecisionsMergeError extends Error {
  readonly label: string;

  constructor(label: string, detail: string) {
    super(`Expected ${label} ${detail}`);
    this.name = 'DecisionsMergeError';
    this.label = label;
  }
}

export function resolveDecisionRow(
  table: DecisionTable,
  slot: RunStatusSlot,
  fork: DecisionForkId,
  label: string
): DecisionTableRow {
  const row = table.present ? table.rows.find((candidate) => candidate.id === fork) : undefined;
  if (row === undefined)
    throw new DecisionsMergeError(label, `${slot}-${fork} to name a row of slot ${slot}'s decision table`);
  return row;
}

// `D1..Dn` in alignment row order, so the same alignment always yields the same ids and the judge
// continues the sequence rather than renumbering it.
export function mergeAgreedDecisions(
  alignment: Alignment,
  tables: Readonly<Record<RunStatusSlot, DecisionTable>>,
  label: string
): readonly MergedDecision[] {
  return alignment.rows
    .filter((row): row is AlignmentMatchedRow => row.verdict === 'agree')
    .map((row, index): MergedDecision => {
      const a = resolveDecisionRow(tables.a, 'a', row.a, label);
      const b = resolveDecisionRow(tables.b, 'b', row.b, label);
      return {
        id: `D${index + 1}`,
        question: a.decision,
        sources: [
          { slot: 'a', row: a },
          { slot: 'b', row: b }
        ]
      };
    });
}

function sourceLine(source: MergedDecisionSource): string {
  const { slot, row } = source;
  return `| ${[`${slot}-${row.id}`, row.decision, row.choice, row.why, row.risk].join(' | ')} |`;
}

function decisionLines(decision: MergedDecision): readonly string[] {
  return [
    '',
    `### ${decision.id} — ${decision.question}`,
    '',
    `| ${MERGED_DECISION_COLUMNS.join(' | ')} |`,
    `| ${MERGED_DECISION_COLUMNS.map(() => '---').join(' | ')} |`,
    ...decision.sources.map(sourceLine)
  ];
}

// The section body without its heading, for a consumer that carries the heading itself — a context
// packet section, where the heading is a field rather than a line of the body.
export function renderMergedDecisionBody(decisions: readonly MergedDecision[]): string {
  return decisions.length === 0
    ? MERGED_DECISIONS_EMPTY_BODY
    : decisions.flatMap(decisionLines).join('\n').replace(/^\n/, '');
}

// Deterministic render: the same alignment and the same two tables render byte-identically on every
// run, which is what makes re-running the merge safe on a plan that already carries its output.
export function renderMergedDecisions(decisions: readonly MergedDecision[]): string {
  return [MERGED_DECISIONS_HEADING, '', renderMergedDecisionBody(decisions), ''].join('\n');
}
