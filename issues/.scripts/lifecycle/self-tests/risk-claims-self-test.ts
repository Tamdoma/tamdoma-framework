#!/usr/bin/env bun

// W5: the claims block is mechanical. These tests pin what "survived" means — which rulings carry a
// row into the check phase and which end it — and that the render is byte-stable, because a block
// that moved between packets would break the review's prompt-cache prefix for no gain.

import { parseAlignment } from '../alignment-codec';
import type { DecisionTable } from '../decision-table-codec';
import { parseDecisionTable } from '../decision-table-codec';
import type { RunStatusSlot } from '../lifecycle-model';
import { RISK_CLAIMS_EMPTY_BODY, collectRiskClaims, renderRiskClaimsBody } from '../risk-claims';
import { assert } from '../repository-discovery';
import { assertThrowsContaining } from './fixture-repository';

function position(rows: readonly string[]): string {
  return [
    '# Position',
    '',
    '### C1 — First claim',
    '',
    '### C2 — Second claim',
    '',
    '## Decision Table',
    '',
    '| Fork | Decision | Choice | Why | Risk | Claims |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
    '## Outside Frame',
    'framed elsewhere',
    ''
  ].join('\n');
}

const SLOT_A = position([
  '| F1 | Where the guard sits | At the boundary | The caller cannot be trusted | An inner caller bypasses it | C1 |',
  '| F2 | What the codec refuses | Unknown keys | Silent drops hide drift | A legacy file stops parsing | C2 |'
]);

const SLOT_B = position([
  '| F1 | What the codec refuses | Unknown keys | Exact keys are the contract | An old artifact is refused | C2 |',
  '| F2 | Where the guard sits | In every caller | One boundary is easy to route around | Callers drift apart | C1 |'
]);

const ALIGNMENT = [
  'protocol: alignment/v1',
  'rows:',
  '  - id: A1',
  '    verdict: agree',
  '    a: F2',
  '    b: F1',
  '  - id: A2',
  '    verdict: conflict',
  '    a: F1',
  '    b: F2',
  'escalation:',
  '  verdict: none',
  '  reason: "One row conflicts; the judge rules on it."',
  ''
].join('\n');

const UNMATCHED_ALIGNMENT = [
  'protocol: alignment/v1',
  'rows:',
  '  - id: A1',
  '    verdict: unmatched',
  '    slot: a',
  '    fork: F1',
  '    response: adopt',
  '  - id: A2',
  '    verdict: unmatched',
  '    slot: a',
  '    fork: F2',
  '    response: out-of-scope',
  '  - id: A3',
  '    verdict: unmatched',
  '    slot: b',
  '    fork: F1',
  '  - id: A4',
  '    verdict: unmatched',
  '    slot: b',
  '    fork: F2',
  '    response: contest',
  '  - id: A5',
  '    verdict: unmatched',
  '    slot: a',
  '    source: outside-frame',
  '  - id: A6',
  '    verdict: unmatched',
  '    slot: b',
  '    source: outside-frame',
  'escalation:',
  '  verdict: none',
  '  reason: "Two tables that share no row."',
  ''
].join('\n');

const EXPECTED = [
  '| Fork | Ruling | Risk |',
  '| --- | --- | --- |',
  '| A1 a-F2 | agreed | A legacy file stops parsing |',
  '| A1 b-F1 | agreed | An old artifact is refused |',
  '| A2 a-F1 | conflict | An inner caller bypasses it |',
  '| A2 b-F2 | conflict | Callers drift apart |'
].join('\n');

function tables(): Readonly<Record<RunStatusSlot, DecisionTable>> {
  return { a: parseDecisionTable(SLOT_A, 'planning/a.md'), b: parseDecisionTable(SLOT_B, 'planning/b.md') };
}

function claimsFor(alignment: string): ReturnType<typeof collectRiskClaims> {
  return collectRiskClaims(parseAlignment(alignment, 'planning/alignment.yaml'), tables(), 'planning/alignment.yaml');
}

export function runRiskClaimsSelfTests(): void {
  const matched = claimsFor(ALIGNMENT);
  assert(
    renderRiskClaimsBody(matched) === EXPECTED,
    `expected the fixture render, got\n${renderRiskClaimsBody(matched)}`
  );
  assert(
    renderRiskClaimsBody(claimsFor(ALIGNMENT)) === renderRiskClaimsBody(matched),
    'expected a byte-stable render for unchanged inputs'
  );
  const unmatched = claimsFor(UNMATCHED_ALIGNMENT);
  assert(
    unmatched.map((claim) => `${claim.fork}:${claim.ruling}`).join(',') ===
      'a-F1:adopted,b-F1:unanswered,b-F2:contested',
    `expected an adopted, an unanswered, and a contested row to survive and nothing else, got ${unmatched.map((claim) => claim.fork).join(',')}`
  );
  assert(
    !unmatched.some((claim) => claim.fork === 'a-F2'),
    'expected an out-of-scope row not to have survived the rebuttal'
  );
  assert(
    renderRiskClaimsBody([]) === RISK_CLAIMS_EMPTY_BODY,
    'expected an empty claim set to state its absence rather than render a bare header'
  );
  // A stale fork id is a broken artifact, not an empty claim: the collector refuses it by name on the
  // same terms the decisions merge does, and the packet reads that refusal as "attach nothing".
  assertThrowsContaining(
    () => claimsFor(ALIGNMENT.replace('    b: F1', '    b: F9')),
    ['b-F9 to name a row of slot b']
  );
}
