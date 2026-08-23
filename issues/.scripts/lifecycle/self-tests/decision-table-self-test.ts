#!/usr/bin/env bun

import {
  DECISION_TABLE_HEADING,
  DECISION_TABLE_OUTSIDE_FRAME_HEADING,
  declaredClaimIds,
  parseDecisionTable,
  renderDecisionTable
} from '../decision-table-codec';
import { measureSlotFile } from '../artifact-budget';
import { assert } from '../repository-discovery';
import { assertThrowsContaining } from './fixture-repository';

const CLAIMS = [
  '# Position',
  '',
  'Interview scan: all five surfaces scanned; material fuzz: none.',
  '',
  '### C1 — Patch the hook entrypoints',
  '',
  '### C2 — Fence the rest',
  '',
  '# Recommended Direction',
  '',
  'Patch the three entrypoints and keep the guard scoped.',
  '',
  '# Simpler Alternative',
  '',
  'Patch one entrypoint; rejected because two live defects remain.',
  '',
  '# Checklist',
  '',
  '- Ground first: hook entrypoints and their self-tests.',
  '- Smallest safe change: patch the three entrypoints. Basis: C1',
  '- Smallest safe change: keep the guard scoped. Basis: C2',
  ''
];

function position(table: readonly string[]): string {
  return [...CLAIMS, ...table].join('\n');
}

const VALID_TABLE = [
  DECISION_TABLE_HEADING,
  '',
  '| Fork | Decision | Choice | Why | Risk | Claims |',
  '| --- | --- | --- | --- | --- | --- |',
  '| F1 | Which sites get the flag | The three console-less entrypoints | Parent console state is the discriminator | If scoped by shell, two argv-form sites stay defective | C1 |',
  '| F2 | How wide the guard runs | Scoped to the hook files | A repository-wide rule fires on compliant sites | If widened, the fence contradicts the guard | C1, C2 |',
  '',
  DECISION_TABLE_OUTSIDE_FRAME_HEADING,
  '',
  'The manual Windows observation has no fork; it is evidence, not a decision.',
  ''
];

export function runDecisionTableSelfTests(): void {
  runAbsentTableSelfTests();
  runValidTableSelfTests();
  runValidationSelfTests();
  runEmptyTableSelfTests();
}

// A pre-table position is a typed absent result, never a throw: the format landed after positions
// already existed and every reader must be able to say "no table".
function runAbsentTableSelfTests(): void {
  const legacy = parseDecisionTable(position([]), 'planning/a.md');
  assert(
    !legacy.present && legacy.rows.length === 0 && legacy.outsideFrame === null,
    'expected a position without the section to parse as an absent table'
  );
  assert(renderDecisionTable(legacy) === '', 'expected an absent table to render nothing');
  assertThrowsContaining(
    () => parseDecisionTable(position([DECISION_TABLE_OUTSIDE_FRAME_HEADING, '', 'Unframed.', '']), 'planning/a.md'),
    ['planning/a.md', DECISION_TABLE_HEADING]
  );
}

function runValidTableSelfTests(): void {
  assert(
    declaredClaimIds(position(VALID_TABLE)).join(',') === 'C1,C2',
    "expected the claim ids to come from the position's own claim declarations"
  );
  const parsed = parseDecisionTable(position(VALID_TABLE), 'planning/a.md');
  assert(parsed.present && parsed.rows.length === 2, 'expected both rows parsed');
  assert(
    parsed.rows[0].id === 'F1' && parsed.rows[0].choice === 'The three console-less entrypoints',
    'expected the row fields in column order'
  );
  assert(
    parsed.rows[1].claims.join('|') === 'C1|C2',
    `expected a multi-claim row to carry every id, got ${parsed.rows[1].claims.join('|')}`
  );
  assert(
    parsed.outsideFrame === 'The manual Windows observation has no fork; it is evidence, not a decision.',
    'expected the outside frame carried as free text'
  );
  // Byte-stable round trip: the render is the canonical form the fixture is authored in, so a table
  // survives parse and render without an author having to re-normalize it.
  const rendered = renderDecisionTable(parsed);
  assert(rendered === VALID_TABLE.join('\n'), `expected a byte-stable round trip, got\n${rendered}`);
  assert(
    renderDecisionTable(parseDecisionTable(position(rendered.split('\n')), 'planning/a.md')) === rendered,
    'expected the render to be a fixed point'
  );
  const budget = measureSlotFile('planning/a.md', position(VALID_TABLE));
  assert(
    budget[0].exemptLines === 6,
    `expected the integrated new-format fixture's complete table section exempt, got ${budget[0].exemptLines}`
  );
}

function runValidationSelfTests(): void {
  const withRow = (row: string): string =>
    position([
      DECISION_TABLE_HEADING,
      '',
      '| Fork | Decision | Choice | Why | Risk | Claims |',
      '| --- | --- | --- | --- | --- | --- |',
      row,
      ''
    ]);
  assertThrowsContaining(
    () =>
      parseDecisionTable(withRow('| F1 | Which sites |  | Because | If otherwise, X breaks | C1 |'), 'planning/b.md'),
    ['planning/b.md', 'F1', 'Choice']
  );
  assertThrowsContaining(
    () => parseDecisionTable(withRow('| F1 | Which sites | Three | Because |  | C1 |'), 'planning/b.md'),
    ['F1', 'Risk']
  );
  assertThrowsContaining(
    () => parseDecisionTable(withRow('| F1 | Which sites | Three | Because | X breaks | C9 |'), 'planning/b.md'),
    ['C9', 'resolve against a claim this file declares']
  );
  assertThrowsContaining(
    () => parseDecisionTable(withRow('| 1 | Which sites | Three | Because | X breaks | C1 |'), 'planning/b.md'),
    ['fork id F<n>']
  );
  assertThrowsContaining(
    () => parseDecisionTable(withRow('| F1 | Which sites | Three | Because | X breaks |  |'), 'planning/b.md'),
    ['at least one claim id']
  );
  assertThrowsContaining(
    () =>
      parseDecisionTable(withRow('| F1 | Which sites | Three | Because | X breaks | C1 | extra |'), 'planning/b.md'),
    ['Fork, Decision, Choice, Why, Risk, Claims']
  );
  assertThrowsContaining(
    () => parseDecisionTable(`${withRow('| F1 | A | B | C | D | C1 |')}| F1 | E | F | G | H | C2 |\n`, 'planning/b.md'),
    ['expected F2', 'got F1']
  );
  assertThrowsContaining(
    () =>
      parseDecisionTable(position([DECISION_TABLE_HEADING, '', '| F1 | A | B | C | D | C1 |', '']), 'planning/b.md'),
    ['exact Fork, Decision, Choice, Why, Risk, Claims header']
  );
  assertThrowsContaining(
    () => parseDecisionTable(withRow('| F0 | A | B | C | D | C1 |'), 'planning/b.md'),
    ['expected F1', 'got F0']
  );
  assertThrowsContaining(
    () => parseDecisionTable(`${withRow('| F1 | A | B | C | D | C1 |')}| F3 | E | F | G | H | C2 |\n`, 'planning/b.md'),
    ['expected F2', 'got F3']
  );
  assertThrowsContaining(
    () =>
      parseDecisionTable(
        [
          '# Position',
          '',
          'No numbered claims.',
          '',
          '# Checklist',
          '',
          ...VALID_TABLE.slice(0, 4),
          '| F1 | A | B | C | D | C9 |',
          '',
          DECISION_TABLE_OUTSIDE_FRAME_HEADING,
          '',
          '### C9 — This is not a numbered claim',
          ''
        ].join('\n'),
        'planning/b.md'
      ),
    ['C9', 'resolve against a claim this file declares']
  );
}

// An empty table plus outside-frame prose is the legal shape for a position that decided nothing it
// could frame; an empty table alone is indistinguishable from a forgotten section.
function runEmptyTableSelfTests(): void {
  const empty = [
    DECISION_TABLE_HEADING,
    '',
    '| Fork | Decision | Choice | Why | Risk | Claims |',
    '| --- | --- | --- | --- | --- | --- |',
    '',
    DECISION_TABLE_OUTSIDE_FRAME_HEADING,
    '',
    'The brief names one option and the codebase admits no other; there is nothing to fork on.',
    ''
  ];
  const parsed = parseDecisionTable(position(empty), 'planning/a.md');
  assert(parsed.present && parsed.rows.length === 0, 'expected an empty table to parse as present with no rows');
  assert(renderDecisionTable(parsed) === empty.join('\n'), 'expected an empty table to round-trip byte-stably');
  assertThrowsContaining(
    () => parseDecisionTable(position(empty.slice(0, 4)), 'planning/a.md'),
    [DECISION_TABLE_OUTSIDE_FRAME_HEADING, 'prose']
  );
}
