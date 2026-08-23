#!/usr/bin/env bun

import * as fs from 'fs';
import { runCliCore } from '../cli/cli-core';
import { clonedFixtureRepo, writeFixtureFile } from '../self-test-support';
import {
  ARTIFACT_BUDGET_BYTES,
  ARTIFACT_BUDGET_DECLARATION_PREFIX,
  ARTIFACT_BUDGET_LINES,
  countArtifactBudgetOverflows,
  measurePhasePlan,
  measureSlotFile,
  phasePlanNarrative
} from '../artifact-budget';
import { checkArtifactBudgets } from '../artifact-budget-store';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function throws(operation: () => void, message: string): void {
  try {
    operation();
  } catch {
    return;
  }
  throw new Error(message);
}

function claims(count: number, first = 1): readonly string[] {
  return Array.from({ length: count }, (_, index) => `C${first + index}: anchored at \`lifecycle.ts:runCliCore\`.`);
}

// The width the line unit cannot see: few lines, many bytes, which is the shape every live artifact
// has (`findings/w2-line-budgets-vs-artifact-width.md` §2).
function wideClaims(count: number, bytesPerLine: number, first = 1): readonly string[] {
  return claims(count, first).map((claim) => `${claim} ${'restated evidence. '.repeat(Math.ceil(bytesPerLine / 19))}`);
}

function decisionTable(rows: number): readonly string[] {
  return [
    '# Checklist',
    '',
    '## Decision Table',
    '',
    '| Fork | Decision | Choice | Why | Risk | Claims |',
    '| --- | --- | --- | --- | --- | --- |',
    ...Array.from({ length: rows }, (_, index) => `| F${index + 1} | Which | This | Because | X breaks | C1 |`),
    '',
    '## Outside Frame',
    '',
    'One line of unframed narrative.',
    ''
  ];
}

function slotFile(request: {
  positionClaims: number;
  declared?: boolean;
  rebuttal?: readonly string[];
  claimBytes?: number;
  tableRows?: number;
}): string {
  return [
    '# Position',
    '',
    ...(request.declared === true ? [`${ARTIFACT_BUDGET_DECLARATION_PREFIX} four independent regressions.`] : []),
    ...(request.claimBytes === undefined
      ? claims(request.positionClaims)
      : wideClaims(request.positionClaims, request.claimBytes)),
    '',
    '# Recommended Direction',
    '',
    'Take C1.',
    '',
    ...(request.tableRows === undefined ? [] : decisionTable(request.tableRows)),
    ...(request.rebuttal === undefined ? [] : ['## Rebuttal Addendum', '', ...request.rebuttal, '']),
    '## Addendum Log',
    '',
    '- 2026-08-09 opened.',
    ''
  ].join('\n');
}

function runPositionSelfTests(): void {
  const within = measureSlotFile('planning/a.md', slotFile({ positionClaims: 10 }));
  assert(within.length === 1 && within[0].kind === 'position', 'expected one position measurement');
  assert(within[0].budget === ARTIFACT_BUDGET_LINES.position, 'expected the position budget on the measurement');
  assert(within[0].lines === 15, `expected headings and blank lines counted, got ${within[0].lines}`);
  assert(within[0].outcome === 'within-budget', 'expected a short position to be within budget');

  const over = measureSlotFile('planning/a.md', slotFile({ positionClaims: 200 }));
  assert(over[0].outcome === 'undeclared-overflow', 'expected an undeclared overflow to be named');

  const declared = measureSlotFile('planning/a.md', slotFile({ positionClaims: 200, declared: true }));
  assert(declared[0].outcome === 'declared-overflow', 'expected the valve to make an overflow legal');
  assert(
    declared[0].lines === over[0].lines,
    'expected the declaration line itself to be excluded from the counted lines'
  );
}

// `## Decision Table` rows are contract, exempt on the same terms as a plan's checklist lines; the
// free-text `## Outside Frame` that follows is narrative and pays the cap.
function runDecisionTableExemptionSelfTests(): void {
  const base = measureSlotFile('planning/a.md', slotFile({ positionClaims: 10 }));
  const framed = measureSlotFile('planning/a.md', slotFile({ positionClaims: 10, tableRows: 0 }));
  assert(
    // Heading, blank, header, divider: the section's own trailing blank belongs to no section since
    // the table became a heading section in its own right (W2).
    framed[0].exemptLines === 4,
    `expected the table heading and header rows exempt, got ${framed[0].exemptLines}`
  );
  const wide = measureSlotFile('planning/a.md', slotFile({ positionClaims: 10, tableRows: 400 }));
  assert(
    wide[0].lines === framed[0].lines && wide[0].bytes === framed[0].bytes,
    `expected 400 table rows to cost the position nothing, got ${wide[0].lines} lines / ${wide[0].bytes} bytes`
  );
  assert(wide[0].outcome === 'within-budget', 'expected the exemption to keep a long table inside the position cap');
  assert(
    wide[0].exemptLines === framed[0].exemptLines + 400,
    `expected every table row counted as exempt, got ${wide[0].exemptLines}`
  );
  // The sections around the table still pay: `# Checklist`, `## Outside Frame` and its prose are the
  // difference between the plain fixture and the framed one.
  assert(
    framed[0].lines === base[0].lines + 5,
    `expected the unexempt table surroundings to be counted, got ${framed[0].lines} against ${base[0].lines}`
  );
}

// One span, two units. Every assertion here is about a section the line unit calls fine.
function runByteBudgetSelfTests(): void {
  const wide = measureSlotFile('planning/a.md', slotFile({ positionClaims: 20, claimBytes: 1_500 }));
  assert(wide[0].byteBudget === ARTIFACT_BUDGET_BYTES.position, 'expected the position byte budget on the measurement');
  assert(wide[0].outcome === 'within-budget', 'expected 20 wide claims to sit inside the 150-line cap');
  assert(
    wide[0].bytes > ARTIFACT_BUDGET_BYTES.position && wide[0].byteOutcome === 'undeclared-overflow',
    `expected width the line unit cannot see, got ${wide[0].lines} lines / ${wide[0].bytes} bytes`
  );

  const declared = measureSlotFile(
    'planning/a.md',
    slotFile({ positionClaims: 20, claimBytes: 1_500, declared: true })
  );
  assert(declared[0].byteOutcome === 'declared-overflow', 'expected one valve to cover both units');
  assert(
    declared[0].bytes === wide[0].bytes,
    'expected the declaration line excluded from the byte count as it is from the line count'
  );

  const narrow = measureSlotFile('planning/a.md', slotFile({ positionClaims: 200 }));
  assert(
    narrow[0].outcome === 'undeclared-overflow' && narrow[0].byteOutcome === 'within-budget',
    `expected a long-but-narrow position to overflow lines only, got ${narrow[0].bytes} bytes`
  );

  const split = countArtifactBudgetOverflows([...wide, ...declared, ...narrow]);
  assert(
    JSON.stringify(split) ===
      JSON.stringify({ lines: { declared: 0, undeclared: 1 }, bytes: { declared: 1, undeclared: 1 } }),
    `expected overflows counted per unit, got ${JSON.stringify(split)}`
  );

  const widePlan = ['# Plan', '', ...wideClaims(40, 1_500), ''].join('\n');
  const measuredPlan = measurePhasePlan('planning/plan.md', widePlan);
  assert(
    measuredPlan.outcome === 'within-budget' && measuredPlan.byteOutcome === 'undeclared-overflow',
    `expected a wide narrative inside the 400-line cap to report bytes, got ${JSON.stringify(measuredPlan)}`
  );
  const wideContract = [
    '# Plan',
    '',
    '## Detailed Checklist',
    '',
    ...wideClaims(40, 1_500).map((c) => `- [ ] ${c}`),
    ''
  ];
  assert(
    measurePhasePlan('planning/plan.md', wideContract.join('\n')).byteOutcome === 'within-budget',
    'expected the contract exemption to exempt bytes as it exempts lines'
  );
}

function runRebuttalSelfTests(): void {
  const rounds = measureSlotFile(
    'planning/b.md',
    slotFile({
      positionClaims: 2,
      rebuttal: ['Concede C1.', '', '### Rebuttal Round 2', '', ...claims(60, 3)]
    })
  );
  const rebuttals = rounds.filter((entry) => entry.kind === 'rebuttal-round');
  assert(rebuttals.length === 2, `expected round 1 plus round 2 measured separately, got ${rebuttals.length}`);
  assert(rebuttals[0].section === '## Rebuttal Addendum (round 1)', 'expected the pre-subheading body to be round 1');
  assert(rebuttals[0].outcome === 'within-budget', 'expected a delta-only round 1 to fit');
  assert(
    rebuttals[1].section === '### Rebuttal Round 2' && rebuttals[1].outcome === 'undeclared-overflow',
    'expected each numbered round to carry its own budget'
  );
  assert(
    measureSlotFile('planning/b.md', slotFile({ positionClaims: 2 })).every((entry) => entry.kind !== 'rebuttal-round'),
    'expected an absent rebuttal addendum to measure nothing'
  );
}

function runFidelityAuditSelfTests(): void {
  const audit = measureSlotFile(
    'implementation/a.md',
    ['# Position', '', 'C1: anchored.', '', '## Fidelity Audit', '', ...claims(50), ''].join('\n')
  );
  const measured = audit.find((entry) => entry.kind === 'fidelity-audit');
  assert(measured !== undefined && measured.budget === ARTIFACT_BUDGET_LINES['fidelity-audit'], 'expected the audit');
  assert(measured.outcome === 'undeclared-overflow', 'expected a 50-line audit to exceed its 40-line budget');
}

const EXEMPT_PLAN = [
  '# Plan',
  '',
  'Narrative sentence.',
  '',
  '## Detailed Checklist',
  '',
  '- [ ] Item one',
  '  - [ ] Sub-item',
  'Contract prose inside the checklist section.',
  '',
  '## Regression Sub-Checklists',
  '',
  '- [ ] No regression.',
  '',
  '## Verification Steps',
  '',
  'Run the quality script.',
  '',
  '## Decision',
  '',
  'Second narrative sentence.',
  ''
].join('\n');

function runPhasePlanSelfTests(): void {
  const { narrative, exemptLines } = phasePlanNarrative(EXEMPT_PLAN);
  const counted = narrative.filter((line) => line.trim().length > 0);
  assert(
    counted.join('|') === '# Plan|Narrative sentence.|## Decision|Second narrative sentence.',
    `expected contract sections exempt from the narrative, got ${counted.join('|')}`
  );
  assert(exemptLines === 14, `expected every exempt line counted separately, got ${exemptLines}`);
  const measured = measurePhasePlan('planning/plan.md', EXEMPT_PLAN);
  assert(measured.lines === 8 && measured.exemptLines === 14, 'expected the measurement to report both counts');
  assert(measured.outcome === 'within-budget', 'expected a small plan to be within budget');

  const narrativeHeavy = ['# Plan', '', ...claims(500), ''].join('\n');
  assert(
    measurePhasePlan('planning/plan.md', narrativeHeavy).outcome === 'undeclared-overflow',
    'expected 500 narrative lines to exceed the 400-line plan cap'
  );
  const checklistHeavy = ['# Plan', '', '## Detailed Checklist', '', ...claims(500).map((c) => `- [ ] ${c}`), ''].join(
    '\n'
  );
  assert(
    measurePhasePlan('planning/plan.md', checklistHeavy).outcome === 'within-budget',
    'expected the execution contract to stay exempt however long it is'
  );
}

function runCliSelfTests(root: string): void {
  writeFixtureFile(root, 'issues/open/sample/planning/plan.md', EXEMPT_PLAN);
  writeFixtureFile(root, 'issues/open/sample/planning/a.md', slotFile({ positionClaims: 200 }));
  writeFixtureFile(root, 'issues/open/sample/planning/b.md', slotFile({ positionClaims: 200, declared: true }));
  writeFixtureFile(root, 'issues/open/sample/implementation/a.md', slotFile({ positionClaims: 20, claimBytes: 1_500 }));
  const report = checkArtifactBudgets({ execRoot: root, locator: { target: 'issue', slug: 'sample' } });
  assert(report.targetKey === 'issue:sample', 'expected the resolved target key on the report');
  assert(
    JSON.stringify(report.overflows) ===
      JSON.stringify({ lines: { declared: 1, undeclared: 1 }, bytes: { declared: 0, undeclared: 1 } }),
    `expected both units reported with their own declared/undeclared split, got ${JSON.stringify(report.overflows)}`
  );
  // `history.md` is outside every step's read rules, so eviction removes cost without moving either
  // budget — the comparison below is over the whole report, bytes included.
  writeFixtureFile(root, 'issues/open/sample/planning/history.md', ['# History', '', ...claims(500), ''].join('\n'));
  assert(
    JSON.stringify(checkArtifactBudgets({ execRoot: root, locator: { target: 'issue', slug: 'sample' } })) ===
      JSON.stringify(report),
    'expected evicted history to be outside the measured surface'
  );

  const logs: string[] = [];
  const log = (message: string): void => {
    logs.push(message);
  };
  assert(runCliCore(['budget-check', 'issue', 'sample'], root, log) === 0, 'expected the report-don-t-fail exit 0');
  assert(
    logs[0].includes('"outcome":"undeclared-overflow"') && logs[0].includes('"outcome":"declared-overflow"'),
    `expected both overflows in ${logs[0]}`
  );
  assert(
    logs[0].includes('"byteOutcome":"undeclared-overflow"') && logs[0].includes('"byteBudget":'),
    `expected the byte column on the verb output, got ${logs[0]}`
  );
  throws(() => runCliCore(['budget-check'], root, log), 'expected usage rejection without a target');
}

export function runArtifactBudgetSelfTests(): void {
  runPositionSelfTests();
  runDecisionTableExemptionSelfTests();
  runByteBudgetSelfTests();
  runRebuttalSelfTests();
  runFidelityAuditSelfTests();
  runPhasePlanSelfTests();
  const { root } = clonedFixtureRepo();
  try {
    runCliSelfTests(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
