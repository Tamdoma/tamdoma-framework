#!/usr/bin/env bun

import { auditReferenceIndexDriftFromInputs, type DiffEntry } from '../../workflow/scripts/audit-reference-index-drift';
import { classifyMergeForDocsReview } from '../../workflow/scripts/classify-merge-for-docs-review';
import { checkMergeRecipeCoverageContent } from '../../workflow/scripts/check-merge-recipe-coverage';

let passed = 0;
let failed = 0;
const testPromises: Promise<void>[] = [];

function test(name: string, fn: () => void | Promise<void>): void {
  testPromises.push(Promise.resolve()
    .then(fn)
    .then(() => {
      passed++;
      console.log(`  [PASS] ${name}`);
    })
    .catch((e) => {
      failed++;
      console.log(`  [FAIL] ${name}`);
      console.log(`    ${(e as Error).message}`);
    }));
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function referenceIndex(): string {
  return [
    '| Path | Purpose | Related Docs |',
    '|---|---|---|',
    '| `.claude/workflow/scripts/` | Workflow scripts. | `---` |',
    '| `.claude/workflow/scripts/contracts-verify.ts` | Verifies contracts. | `.claude/docs/validation.md` |',
    '| `.claude/hooks/tests/test-contracts-verify.ts` | Tests contracts. | `.claude/docs/validation.md` |',
    '| `.claude/workflow/fixtures/tamdoma-merge-issue/` | Merge fixtures. | `.claude/docs/validation.md` |',
    '| `.claude/docs/reference-index.md` | Lookup map. | `---` |'
  ].join('\n');
}

test('audit drift marks sibling-backed added workflow script as inline repair eligible', () => {
  const report = auditReferenceIndexDriftFromInputs('base', 'head', referenceIndex(), [
    { changeKind: 'added', path: '.claude/workflow/scripts/audit-reference-index-drift.ts', oldPath: null }
  ]);
  assert(report.rows.length === 1, `expected 1 drift row, got ${report.rows.length}`);
  assert(report.rows[0].scriptable_verdict === 'inline-repair-eligible', `unexpected verdict ${report.rows[0].scriptable_verdict}`);
  assert(report.unscriptable_reasons.length === 0, 'inline rows must not create unscriptable reasons');
});

test('audit drift skips reference-index self changes', () => {
  const report = auditReferenceIndexDriftFromInputs('base', 'head', referenceIndex(), [
    { changeKind: 'modified', path: '.claude/docs/reference-index.md', oldPath: null }
  ]);
  assert(report.rows.length === 0, `expected no drift rows, got ${report.rows.length}`);
});

test('audit drift treats indexed directory row as descendant coverage', () => {
  const report = auditReferenceIndexDriftFromInputs('base', 'head', referenceIndex(), [
    { changeKind: 'added', path: '.claude/workflow/fixtures/tamdoma-merge-issue/new.transcript.md', oldPath: null }
  ]);
  assert(report.rows.length === 0, `expected indexed directory row to cover descendant, got ${report.rows.length}`);
});

test('audit drift keeps unindexed rename ambiguous for LLM judgement', () => {
  const report = auditReferenceIndexDriftFromInputs('base', 'head', referenceIndex(), [
    { changeKind: 'renamed', path: '.claude/shared/new/file.md', oldPath: '.claude/shared/old/file.md' }
  ]);
  assert(report.rows.length === 1, `expected 1 drift row, got ${report.rows.length}`);
  assert(report.rows[0].scriptable_verdict === 'ambiguous', `unexpected verdict ${report.rows[0].scriptable_verdict}`);
  assert(report.unscriptable_reasons.length === 1, 'ambiguous rows must be summarized');
});

test('audit drift handles rename from framework path to non-framework path', () => {
  const report = auditReferenceIndexDriftFromInputs('base', 'head', referenceIndex(), [
    { changeKind: 'renamed', path: 'archive/contracts-verify.ts', oldPath: '.claude/workflow/scripts/contracts-verify.ts' }
  ]);
  assert(report.rows.length === 1, `expected 1 drift row, got ${report.rows.length}`);
  assert(report.rows[0].path === '.claude/workflow/scripts/contracts-verify.ts', `unexpected path ${report.rows[0].path}`);
  assert(report.rows[0].scriptable_verdict === 'inline-repair-eligible', `unexpected verdict ${report.rows[0].scriptable_verdict}`);
});

test('docs review classifier triggers on framework path changes', () => {
  const entries: DiffEntry[] = [
    { changeKind: 'modified', path: '.claude/workflow/orchestrator.md', oldPath: null }
  ];
  const report = classifyMergeForDocsReview(entries, ['Update orchestrator']);
  assert(report.trigger, 'expected framework path trigger');
  assert(report.reasons.some((reason) => reason.startsWith('path:.claude/workflow/')), `unexpected reasons ${report.reasons.join(', ')}`);
});

test('docs review classifier triggers on old framework path in renames', () => {
  const entries: DiffEntry[] = [
    { changeKind: 'renamed', path: 'archive/validation.md', oldPath: '.claude/docs/validation.md' }
  ];
  const report = classifyMergeForDocsReview(entries, ['Archive validation doc']);
  assert(report.trigger, 'expected old framework path to trigger docs review');
  assert(report.reasons.includes('path:.claude/docs/validation.md'), `unexpected reasons ${report.reasons.join(', ')}`);
});

test('docs review classifier triggers on commit-message documentation terms', () => {
  const report = classifyMergeForDocsReview([
    { changeKind: 'modified', path: 'README.md', oldPath: null }
  ], ['Refresh reference index contract']);
  assert(report.trigger, 'expected message trigger');
  assert(report.reasons.some((reason) => reason.startsWith('commit-message:')), `unexpected reasons ${report.reasons.join(', ')}`);
});

test('docs review classifier stays quiet on unrelated runtime changes', () => {
  const report = classifyMergeForDocsReview([
    { changeKind: 'modified', path: 'website/src/main.ts', oldPath: null }
  ], ['Update website runtime']);
  assert(!report.trigger, `expected no trigger, got ${report.reasons.join(', ')}`);
});

test('recipe coverage accepts D recipes and prescribed sequence tokens', () => {
  const fixture = [
    '# Clean fixture',
    '',
    '## Operator Actions',
    '',
    '| action | covered_by |',
    '|---|---|',
    '| resolve worktree | happy:resolve-worktree |',
    '| reconcile prefix drift | D3 |',
    '| push merged branch | happy:push |',
    '| stop on conflict | conflict:stop |'
  ].join('\n');
  const skill = [
    '# Skill',
    '',
    '## Merge Workflow',
    '',
    'Run resolve-worktree.ts, then git push.',
    'On conflict, stop and report.',
    '',
    '## Edge cases',
    '',
    '- **D3** (three-way-prefix-drift).'
  ].join('\n');
  const result = checkMergeRecipeCoverageContent('fixture.md', fixture, skill);
  assert(result.passed, `expected fixture pass, got ${result.unmatched_operator_actions.join(', ')}`);
});

test('recipe coverage reports unmatched operator actions', () => {
  const fixture = [
    '# Drift fixture',
    '',
    '## Operator Actions',
    '',
    '| action | covered_by |',
    '|---|---|',
    '| capture patch | D7 |'
  ].join('\n');
  const result = checkMergeRecipeCoverageContent('fixture.md', fixture, '# Skill\n');
  assert(!result.passed, 'expected fixture to fail');
  assert(result.unmatched_operator_actions[0].includes('capture patch'), 'expected failed action name in report');
});

test('recipe coverage rejects incidental D-token mentions outside named recipes', () => {
  const fixture = [
    '# Drift fixture',
    '',
    '## Operator Actions',
    '',
    '| action | covered_by |',
    '|---|---|',
    '| capture patch | D7 |'
  ].join('\n');
  const skill = [
    '# Skill',
    '',
    '## Edge cases',
    '',
    'D7 is not implemented yet.'
  ].join('\n');
  const result = checkMergeRecipeCoverageContent('fixture.md', fixture, skill);
  assert(!result.passed, 'expected incidental token mention to fail');
});

async function finish(): Promise<void> {
  await Promise.all(testPromises);
  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

finish();
