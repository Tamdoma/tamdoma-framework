#!/usr/bin/env bun

import {
  ALIGNMENT_PROTOCOL,
  alignmentUnansweredRowIds,
  alignmentVerdict,
  assertAlignmentSources,
  deriveAlignmentRoundVerdict,
  parseAlignment,
  renderAlignment
} from '../alignment-codec';
import { parseDecisionTable } from '../decision-table-codec';
import { assert } from '../repository-discovery';
import { assertThrowsContaining } from './fixture-repository';

const LABEL = 'planning/alignment.yaml';

const AGREEING = [
  `protocol: ${ALIGNMENT_PROTOCOL}`,
  'rows:',
  '  - id: A1',
  '    verdict: agree',
  '    a: F1',
  '    b: F1',
  'escalation:',
  '  verdict: none',
  '  reason: "Both tables decide the same thing for the same reason."',
  ''
].join('\n');

const CONTESTED = [
  `protocol: ${ALIGNMENT_PROTOCOL}`,
  'rows:',
  '  - id: A1',
  '    verdict: agree',
  '    a: F1',
  '    b: F2',
  '  - id: A2',
  '    verdict: conflict',
  '    a: F2',
  '    b: F1',
  '  - id: A3',
  '    verdict: unmatched',
  '    slot: b',
  '    fork: F3',
  'escalation:',
  '  verdict: none',
  '  reason: "One conflict inside one module cluster; no grill-locked answer contested."',
  ''
].join('\n');

export function runAlignmentSelfTests(): void {
  runAgreementSelfTests();
  runContestSelfTests();
  runEscalationSelfTests();
  runSourceValidationSelfTests();
  runValidationSelfTests();
  runRoundDerivationSelfTests();
}

// Chunk 10 deliverable 4. The round-2 gate's whole question is "did a decision-level fork survive?",
// and the artifact answers it wherever every contested row is an unmatched row carrying a response.
// Anything less certain is handed back to the model turn rather than guessed.
function runRoundDerivationSelfTests(): void {
  const agreed = deriveAlignmentRoundVerdict(parseAlignment(AGREEING, LABEL));
  assert(
    agreed.outcome === 'derived' && agreed.verdict === 'not-required',
    `expected a fully agreeing alignment to settle the round mechanically, got ${JSON.stringify(agreed)}`
  );
  // A `conflict` row carries no response field at all, so the census cannot say whether the two
  // tables still disagree; one is enough to hand the whole question back.
  const conflicted = deriveAlignmentRoundVerdict(parseAlignment(CONTESTED, LABEL));
  assert(
    conflicted.outcome === 'not-derivable' && conflicted.reason.includes('A2'),
    `expected a conflict row to block the derivation, got ${JSON.stringify(conflicted)}`
  );
  const unmatchedOnly = CONTESTED.replace(
    ['    verdict: conflict', '    a: F2', '    b: F1'].join('\n'),
    ['    verdict: unmatched', '    slot: a', '    fork: F2'].join('\n')
  );
  const unanswered = deriveAlignmentRoundVerdict(parseAlignment(unmatchedOnly, LABEL));
  assert(
    unanswered.outcome === 'not-derivable' && unanswered.reason.includes('A2') && unanswered.reason.includes('A3'),
    `expected unanswered unmatched rows to block the derivation, got ${JSON.stringify(unanswered)}`
  );
  const settled = unmatchedOnly
    .replace('    fork: F2\n', '    fork: F2\n    response: adopt\n')
    .replace('    fork: F3\n', '    fork: F3\n    response: out-of-scope\n');
  const noFork = deriveAlignmentRoundVerdict(parseAlignment(settled, LABEL));
  assert(
    noFork.outcome === 'derived' && noFork.verdict === 'not-required',
    `expected adopted and out-of-scope rows to settle as not-required, got ${JSON.stringify(noFork)}`
  );
  const survived = deriveAlignmentRoundVerdict(
    parseAlignment(settled.replace('    response: adopt', '    response: contest'), LABEL)
  );
  assert(
    survived.outcome === 'derived' && survived.verdict === 'required' && survived.reason.includes('A2'),
    `expected a recorded contest to settle as required, got ${JSON.stringify(survived)}`
  );
}

function runAgreementSelfTests(): void {
  const alignment = parseAlignment(AGREEING, LABEL);
  assert(alignmentVerdict(alignment) === 'agree', 'expected a fully matched alignment to record agree');
  assert(alignmentUnansweredRowIds(alignment).length === 0, 'expected no unanswered rows on an agreeing alignment');
  // Byte-stable round trip: the render is the canonical form, so a rebuttal that answers one row
  // rewrites that row and nothing else.
  assert(
    renderAlignment(alignment) === AGREEING,
    `expected a byte-stable round trip, got\n${renderAlignment(alignment)}`
  );
  assert(
    renderAlignment(parseAlignment(renderAlignment(alignment), LABEL)) === AGREEING,
    'expected the render to be a fixed point'
  );
}

function runContestSelfTests(): void {
  const alignment = parseAlignment(CONTESTED, LABEL);
  assert(alignmentVerdict(alignment) === 'contested', 'expected a conflicting row to record contested');
  assert(
    alignmentUnansweredRowIds(alignment).join(',') === 'A3',
    `expected the unmatched row to be owed an answer, got ${alignmentUnansweredRowIds(alignment).join(',')}`
  );
  const answered = parseAlignment(
    CONTESTED.replace('    fork: F3\n', '    fork: F3\n    response: out-of-scope\n'),
    LABEL
  );
  assert(alignmentUnansweredRowIds(answered).length === 0, 'expected a recorded response to clear the unanswered row');
  assert(alignmentVerdict(answered) === 'contested', 'expected an answered unmatched row to stay contested');
  assert(
    renderAlignment(answered).includes('    response: out-of-scope'),
    'expected the response to render on its row'
  );
}

// Escalation outranks contest: a split debate owes its round to the lane it escalated into.
function runEscalationSelfTests(): void {
  const escalated = parseAlignment(
    AGREEING.replace('  verdict: none', '  verdict: split').replace(
      'Both tables decide the same thing for the same reason.',
      'Conflicts span the driver and the codec, and contest a grill-locked answer.'
    ),
    LABEL
  );
  assert(alignmentVerdict(escalated) === 'split', 'expected a split escalation to outrank an agreeing row set');
}

function position(rows: readonly string[], outsideFrame?: string): string {
  return [
    '# Position',
    '',
    '### C1 — Source claim',
    'Evidence.',
    '',
    '## Decision Table',
    '',
    '| Fork | Decision | Choice | Why | Risk | Claims |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows,
    ...(outsideFrame === undefined ? [] : ['', '## Outside Frame', '', outsideFrame]),
    ''
  ].join('\n');
}

function runSourceValidationSelfTests(): void {
  const oneRowTables = {
    a: parseDecisionTable(position(['| F1 | A | one | because | risk | C1 |']), 'planning/a.md'),
    b: parseDecisionTable(position(['| F1 | B | one | because | risk | C1 |']), 'planning/b.md')
  };
  const agreeing = parseAlignment(AGREEING, LABEL);
  assertAlignmentSources(agreeing, oneRowTables, LABEL);
  assertThrowsContaining(
    () =>
      assertAlignmentSources(parseAlignment(AGREEING.replace('    b: F1', '    b: F99'), LABEL), oneRowTables, LABEL),
    [LABEL, 'expected a:fork:F1, b:fork:F1', 'b:fork:F99']
  );
  const duplicateSource = parseAlignment(
    AGREEING.replace(
      '  - id: A1\n    verdict: agree\n    a: F1\n    b: F1',
      '  - id: A1\n    verdict: agree\n    a: F1\n    b: F1\n  - id: A2\n    verdict: conflict\n    a: F1\n    b: F1'
    ),
    LABEL
  );
  assertThrowsContaining(() => assertAlignmentSources(duplicateSource, oneRowTables, LABEL), [LABEL, 'exactly once']);
  const omittedSource = parseAlignment(
    AGREEING.replace('    verdict: agree\n    a: F1\n    b: F1', '    verdict: unmatched\n    slot: a\n    fork: F1'),
    LABEL
  );
  assertThrowsContaining(() => assertAlignmentSources(omittedSource, oneRowTables, LABEL), [LABEL, 'exactly once']);

  const outsideSource = [
    `protocol: ${ALIGNMENT_PROTOCOL}`,
    'rows:',
    '  - id: A1',
    '    verdict: agree',
    '    a: F1',
    '    b: F1',
    '  - id: A2',
    '    verdict: unmatched',
    '    slot: a',
    '    source: outside-frame',
    'escalation:',
    '  verdict: none',
    '  reason: "Slot A carries one conclusion outside the table frame."',
    ''
  ].join('\n');
  const outsideAlignment = parseAlignment(outsideSource, LABEL);
  assertAlignmentSources(
    outsideAlignment,
    {
      ...oneRowTables,
      a: parseDecisionTable(
        position(['| F1 | A | one | because | risk | C1 |'], 'One conclusion does not fit the table.'),
        'planning/a.md'
      )
    },
    LABEL
  );
  assert(renderAlignment(outsideAlignment) === outsideSource, 'expected an Outside Frame source to round-trip');
  assert(
    alignmentUnansweredRowIds(outsideAlignment).join(',') === 'A2',
    'expected an Outside Frame unmatched row to require a response'
  );
}

function runValidationSelfTests(): void {
  assertThrowsContaining(() => parseAlignment('rows: [\n', LABEL), [LABEL, 'YAML']);
  assertThrowsContaining(
    () => parseAlignment(AGREEING.replace(ALIGNMENT_PROTOCOL, 'alignment/v2'), LABEL),
    [LABEL, ALIGNMENT_PROTOCOL]
  );
  assertThrowsContaining(
    () =>
      parseAlignment(
        `protocol: ${ALIGNMENT_PROTOCOL}\nrows: []\nescalation:\n  verdict: none\n  reason: "Nothing."\n`,
        LABEL
      ),
    [LABEL, 'at least one row pair']
  );
  assertThrowsContaining(() => parseAlignment(AGREEING.replace('  - id: A1', '  - id: A2'), LABEL), [LABEL, 'A1']);
  assertThrowsContaining(
    () => parseAlignment(AGREEING.replace('    verdict: agree', '    verdict: maybe'), LABEL),
    [LABEL, 'agree, conflict, unmatched']
  );
  assertThrowsContaining(() => parseAlignment(AGREEING.replace('    b: F1', '    b: X2'), LABEL), [LABEL, 'F<n>']);
  // An unmatched row without its owning slot cannot be answered by anyone, so it is refused.
  assertThrowsContaining(
    () =>
      parseAlignment(
        AGREEING.replace('    verdict: agree\n    a: F1\n    b: F1', '    verdict: unmatched\n    fork: F1'),
        LABEL
      ),
    [LABEL, 'A1.slot']
  );
  assertThrowsContaining(
    () =>
      parseAlignment(
        AGREEING.replace('  reason: "Both tables decide the same thing for the same reason."', '  reason: ""'),
        LABEL
      ),
    [LABEL, 'escalation.reason']
  );
  assertThrowsContaining(() => parseAlignment(`${AGREEING}extra: 1\n`, LABEL), [LABEL, 'protocol, rows, escalation']);
}
