#!/usr/bin/env bun

import { parseAlignment } from '../alignment-codec';
import type { DecisionTable } from '../decision-table-codec';
import { parseDecisionTable } from '../decision-table-codec';
import type { RunStatusSlot } from '../lifecycle-model';
import { MERGED_DECISIONS_EMPTY_BODY, mergeAgreedDecisions, renderMergedDecisions } from '../decisions-merge';
import { assert, createIssueState } from '../repository-discovery';
import { assertThrowsContaining } from './fixture-repository';
import type { FixtureRepo } from '../self-test-support';
import { writeFixtureFile } from '../self-test-support';
import { runCliCore } from '../cli/cli-core';

// Two positions that fork the same way on one row and differently on another, so the merge has one
// agreed row to render and one conflict to leave for the judge.
function position(rows: readonly string[]): string {
  return [
    '# Position',
    '',
    '### C1 — Patch the hook entrypoints',
    '',
    '### C2 — Fence the rest',
    '',
    '## Decision Table',
    '',
    '| Fork | Decision | Choice | Why | Risk | Claims |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows,
    ''
  ].join('\n');
}

const SLOT_A = position([
  '| F1 | Which sites get the flag | The three console-less entrypoints | Parent console state is the discriminator | If scoped by shell, two argv sites stay defective | C1 |',
  '| F2 | How wide the guard runs | Scoped to the hook files | A repository-wide rule fires on compliant sites | If widened, the fence contradicts the guard | C2 |'
]);

const SLOT_B = position([
  '| F1 | How wide the guard runs | Repository-wide | One rule is cheaper to keep true | If scoped, a new entrypoint escapes it | C2 |',
  '| F2 | Which sites take the flag | The three console-less entrypoints | The parent console is what differs | If scoped by shell, the argv sites stay broken | C1 |'
]);

const ALIGNMENT = [
  'protocol: alignment/v1',
  'rows:',
  '  - id: A1',
  '    verdict: agree',
  '    a: F1',
  '    b: F2',
  '  - id: A2',
  '    verdict: conflict',
  '    a: F2',
  '    b: F1',
  'escalation:',
  '  verdict: none',
  '  reason: "One row conflicts; the judge rules on it."',
  ''
].join('\n');

const EXPECTED = [
  '## Decisions',
  '',
  '### D1 — Which sites get the flag',
  '',
  '| Source | Decision | Choice | Why | Risk |',
  '| --- | --- | --- | --- | --- |',
  '| a-F1 | Which sites get the flag | The three console-less entrypoints | Parent console state is the discriminator | If scoped by shell, two argv sites stay defective |',
  '| b-F2 | Which sites take the flag | The three console-less entrypoints | The parent console is what differs | If scoped by shell, the argv sites stay broken |',
  ''
].join('\n');

function tables(a: string, b: string): Readonly<Record<RunStatusSlot, DecisionTable>> {
  return { a: parseDecisionTable(a, 'planning/a.md'), b: parseDecisionTable(b, 'planning/b.md') };
}

export function runDecisionsMergeSelfTests(): void {
  runAgreedRowSelfTests();
  runByteStabilitySelfTests();
  runRefusalSelfTests();
}

// Only `agree` rows merge, and each one names both slots' fork ids as its provenance. The conflict
// row contributes nothing: it is a fork the judge rules on, with a rationale no script can author.
function runAgreedRowSelfTests(): void {
  const alignment = parseAlignment(ALIGNMENT, 'planning/alignment.yaml');
  const decisions = mergeAgreedDecisions(alignment, tables(SLOT_A, SLOT_B), 'planning/alignment.yaml');
  assert(decisions.length === 1, `expected only the agreed row to merge, got ${decisions.length}`);
  assert(decisions[0].id === 'D1', `expected contiguous ids from D1, got ${decisions[0].id}`);
  assert(
    decisions[0].sources.map((source) => `${source.slot}-${source.row.id}`).join(', ') === 'a-F1, b-F2',
    "expected the entry to cite both slots' fork ids as provenance"
  );
  assert(
    renderMergedDecisions(decisions) === EXPECTED,
    `expected the fixture render, got\n${renderMergedDecisions(decisions)}`
  );
}

// Byte-stable for unchanged inputs: the same alignment and tables render identically however many
// times the verb runs, which is what makes re-running it safe on a plan that already carries it.
function runByteStabilitySelfTests(): void {
  const alignment = parseAlignment(ALIGNMENT, 'planning/alignment.yaml');
  const first = renderMergedDecisions(mergeAgreedDecisions(alignment, tables(SLOT_A, SLOT_B), 'label'));
  const second = renderMergedDecisions(
    mergeAgreedDecisions(parseAlignment(ALIGNMENT, 'planning/alignment.yaml'), tables(SLOT_A, SLOT_B), 'label')
  );
  assert(first === second, 'expected a byte-stable render for unchanged inputs');
  const noAgreement = parseAlignment(ALIGNMENT.replace('verdict: agree', 'verdict: conflict'), 'label');
  const empty = renderMergedDecisions(mergeAgreedDecisions(noAgreement, tables(SLOT_A, SLOT_B), 'label'));
  assert(
    empty === `## Decisions\n\n${MERGED_DECISIONS_EMPTY_BODY}\n`,
    `expected an all-conflict alignment to state the absence, got\n${empty}`
  );
}

// A fork id the alignment names and the table does not is a stale artifact, not an empty decision:
// the merge refuses by name rather than rendering a row it cannot resolve.
function runRefusalSelfTests(): void {
  const stale = parseAlignment(ALIGNMENT.replace('    b: F2', '    b: F9'), 'planning/alignment.yaml');
  assertThrowsContaining(
    () => mergeAgreedDecisions(stale, tables(SLOT_A, SLOT_B), 'planning/alignment.yaml'),
    ['planning/alignment.yaml', 'b-F9']
  );
}

// The verb end to end on a fixture target: the same three files the judge's packet reads, resolved
// through the lifecycle locator, rendering the same bytes the pure merge does.
export function runDecisionsMergeCliSelfTest(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'decisions-merge-walk', fixture.created);
  writeFixtureFile(fixture.root, 'issues/open/decisions-merge-walk/planning/a.md', SLOT_A);
  writeFixtureFile(fixture.root, 'issues/open/decisions-merge-walk/planning/b.md', SLOT_B);
  writeFixtureFile(fixture.root, 'issues/open/decisions-merge-walk/planning/alignment.yaml', ALIGNMENT);
  let rendered = '';
  runCliCore(['decisions-merge', 'issue', 'decisions-merge-walk'], fixture.root, (message) => {
    rendered = message;
  });
  assert(rendered === EXPECTED, `expected the verb to render the merged decisions, got ${rendered}`);
  writeFixtureFile(
    fixture.root,
    'issues/open/decisions-merge-walk/planning/alignment.yaml',
    'protocol: alignment/v0\nrows: []\n'
  );
  assertThrowsContaining(
    () => runCliCore(['decisions-merge', 'issue', 'decisions-merge-walk'], fixture.root, () => undefined),
    ['planning/alignment.yaml', 'alignment/v1']
  );
}
