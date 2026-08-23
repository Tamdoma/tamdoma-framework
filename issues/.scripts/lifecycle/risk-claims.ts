#!/usr/bin/env bun

// Pure collection and rendering: no filesystem, no process, no clock. The check phase's inspector 1
// is armed with the risks the debate itself recorded (W5), and this is the whole of how they get
// there: every decision-table `risk` cell that survived alignment and the scoped rebuttal, carried
// into the check packet with its fork id and the ruling it survived under.
//
// Nothing here is authored by a model. A row's ruling is read off the alignment artifact, and a row
// the peer answered `out-of-scope` did not survive, so it is omitted rather than carried with a
// caveat.

import type { Alignment, AlignmentRow } from './alignment-codec';
import type { DecisionTable } from './decision-table-codec';
import { resolveDecisionRow } from './decisions-merge';
import type { RunStatusSlot } from './lifecycle-model';

export const RISK_CLAIMS_HEADING = '## Risk Claims';

// Stated rather than left blank, for the same reason the merged-decisions body states its absence: a
// blank section reads as a section nobody wrote.
export const RISK_CLAIMS_EMPTY_BODY =
  'No decision-table risk survived alignment: every row was ruled out of scope or carried no fork of its own.';

const RISK_CLAIM_COLUMNS = ['Fork', 'Ruling', 'Risk'] as const;

// How the row reached the check phase. `agreed` and `conflict` are the matcher's own verdicts;
// `adopted` and `contested` are the peer's recorded response to an unmatched row; `unanswered` is an
// unmatched row the scoped round never answered, which the synthesis blocks on and the inspector is
// told about rather than left to infer.
export const RISK_CLAIM_RULINGS = ['agreed', 'conflict', 'adopted', 'contested', 'unanswered'] as const;

export type RiskClaimRuling = (typeof RISK_CLAIM_RULINGS)[number];

export interface RiskClaim {
  // The alignment row the claim came from, so a finding can cite the fork and the row together.
  row: string;
  fork: string;
  ruling: RiskClaimRuling;
  risk: string;
}

function matchedClaims(
  row: Extract<AlignmentRow, { verdict: 'agree' | 'conflict' }>,
  tables: Readonly<Record<RunStatusSlot, DecisionTable>>,
  label: string
): readonly RiskClaim[] {
  const ruling: RiskClaimRuling = row.verdict === 'agree' ? 'agreed' : 'conflict';
  return [
    { slot: 'a' as const, fork: row.a },
    { slot: 'b' as const, fork: row.b }
  ].map((source) => ({
    row: row.id,
    fork: `${source.slot}-${source.fork}`,
    ruling,
    risk: resolveDecisionRow(tables[source.slot], source.slot, source.fork, label).risk
  }));
}

function unmatchedClaims(
  row: Extract<AlignmentRow, { verdict: 'unmatched' }>,
  tables: Readonly<Record<RunStatusSlot, DecisionTable>>,
  label: string
): readonly RiskClaim[] {
  // An outside-frame row names no fork and therefore no risk cell; an out-of-scope answer is the one
  // recorded ruling that ends a row rather than carrying it.
  if (row.source.kind !== 'fork' || row.response === 'out-of-scope') return [];
  return [
    {
      row: row.id,
      fork: `${row.slot}-${row.source.fork}`,
      ruling: row.response === undefined ? 'unanswered' : row.response === 'adopt' ? 'adopted' : 'contested',
      risk: resolveDecisionRow(tables[row.slot], row.slot, row.source.fork, label).risk
    }
  ];
}

// Alignment row order throughout, so the same alignment and the same two tables always produce the
// same block.
export function collectRiskClaims(
  alignment: Alignment,
  tables: Readonly<Record<RunStatusSlot, DecisionTable>>,
  label: string
): readonly RiskClaim[] {
  return alignment.rows.flatMap((row) =>
    row.verdict === 'unmatched' ? unmatchedClaims(row, tables, label) : matchedClaims(row, tables, label)
  );
}

// The section body without its heading, for a consumer that carries the heading as a field.
export function renderRiskClaimsBody(claims: readonly RiskClaim[]): string {
  if (claims.length === 0) return RISK_CLAIMS_EMPTY_BODY;
  return [
    `| ${RISK_CLAIM_COLUMNS.join(' | ')} |`,
    `| ${RISK_CLAIM_COLUMNS.map(() => '---').join(' | ')} |`,
    ...claims.map((claim) => `| ${[`${claim.row} ${claim.fork}`, claim.ruling, claim.risk].join(' | ')} |`)
  ].join('\n');
}
