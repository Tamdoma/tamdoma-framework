#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { auditReferenceIndexDriftFromInputs, buildWorktreeAuditPlan, parseWorktreeList, selectWorktreeRoot, type DiffEntry } from '../../workflow/scripts/audit-reference-index-drift';
import { classifyMergeForDocsReview } from '../../workflow/scripts/classify-merge-for-docs-review';
import { checkMergeRecipeCoverageContent } from '../../workflow/scripts/check-merge-recipe-coverage';
import { classifyIssueRoot, classifyRootSeed, issuePlanCandidates, parseDeliverablePaths } from '../../workflow/scripts/classify-merged-issue-roots';

let passed = 0;
let failed = 0;
const testPromises: Promise<void>[] = [];
const ISSUE_FIXTURE_CONFIG = {
  issues_root: 'issues',
  scripts_dir: 'issues/.scripts',
  worktree_root: '.claude/worktrees',
  branch_prefix: 'worktree-'
};
const REPO_ROOT = path.resolve(__dirname, '../../..');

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

function readRepoFile(repoPath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, repoPath), 'utf8');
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

test('verify-wired scripts do not read live issue data', () => {
  const verifyWiredScripts = [
    '.claude/workflow/scripts/contracts-verify.ts',
    '.claude/workflow/scripts/audit-reference-index-drift.ts',
    '.claude/workflow/scripts/classify-merge-for-docs-review.ts',
    '.claude/workflow/scripts/check-merge-recipe-coverage.ts'
  ];
  const forbiddenPatterns = [/state\.yaml/, /SERIES\.md/];
  for (const repoPath of verifyWiredScripts) {
    const content = readRepoFile(repoPath);
    for (const pattern of forbiddenPatterns) {
      assert(!pattern.test(content), `${repoPath} contains live issue data read token ${pattern}`);
    }
  }
});

test('workflow scripts do not derive lifecycle state from issue names', () => {
  const workflowScripts = [
    '.claude/workflow/scripts/classify-merged-issue-roots.ts',
    '.claude/workflow/scripts/audit-reference-index-drift.ts',
    '.claude/workflow/scripts/contracts-verify.ts',
    '.claude/workflow/scripts/classify-merge-for-docs-review.ts',
    '.claude/workflow/scripts/check-merge-recipe-coverage.ts'
  ];
  const forbiddenPatterns = [/named\.state\s*[!=]==/, /worktree-\$\{slug\}/, /WORKTREE_BRANCH_PREFIX/];
  for (const repoPath of workflowScripts) {
    const content = readRepoFile(repoPath);
    for (const pattern of forbiddenPatterns) {
      assert(!pattern.test(content), `${repoPath} contains stale lifecycle/branch derivation ${pattern}`);
    }
  }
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

const ISSUE_ROOT_BASE = { path: 'issues/D-merge-foo', slug: 'foo' };

test('classifier marks branch-gone root with deliverables in HEAD as merged', () => {
  const result = classifyIssueRoot({ ...ISSUE_ROOT_BASE, branchPresent: false, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0, deliverablesPresentInHead: true });
  assert(result.verdict === 'merged', `unexpected verdict ${result.verdict}`);
});

test('classifier marks ancestor branch with deliverables in HEAD as merged', () => {
  const result = classifyIssueRoot({ ...ISSUE_ROOT_BASE, branchPresent: true, branchIsAncestorOfHead: true, liveWorktreePresent: false, worktreeAheadCount: 0, deliverablesPresentInHead: true });
  assert(result.verdict === 'merged', `unexpected verdict ${result.verdict}`);
});

test('classifier marks a live worktree ahead of HEAD as pending', () => {
  const result = classifyIssueRoot({ ...ISSUE_ROOT_BASE, branchPresent: true, branchIsAncestorOfHead: false, liveWorktreePresent: true, worktreeAheadCount: 2, deliverablesPresentInHead: true });
  assert(result.verdict === 'pending', `unexpected verdict ${result.verdict}`);
});

test('classifier treats deliverables absent from HEAD as pending, never merged', () => {
  const merged = classifyIssueRoot({ ...ISSUE_ROOT_BASE, branchPresent: false, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0, deliverablesPresentInHead: true });
  const pending = classifyIssueRoot({ ...ISSUE_ROOT_BASE, branchPresent: false, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0, deliverablesPresentInHead: false });
  assert(merged.verdict === 'merged', `expected HEAD-present deliverables to be merged, got ${merged.verdict}`);
  assert(pending.verdict === 'pending', `expected HEAD-absent deliverables to flip to pending, got ${pending.verdict}`);
});

test('classifier keeps a present-but-unmerged branch as unknown', () => {
  const result = classifyIssueRoot({ ...ISSUE_ROOT_BASE, branchPresent: true, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0, deliverablesPresentInHead: true });
  assert(result.verdict === 'unknown', `unexpected verdict ${result.verdict}`);
});

test('classifier keeps an active series parent seed pending and sweeps a fully terminal one', () => {
  const active = classifyRootSeed({ path: 'issues/P-draft-bar.md', slug: 'bar', seriesParent: true, anyLeafNonTerminal: true, workPresentInHead: false, folderPresent: true, liveWorktreePresent: false });
  const done = classifyRootSeed({ path: 'issues/P-draft-bar.md', slug: 'bar', seriesParent: true, anyLeafNonTerminal: false, workPresentInHead: false, folderPresent: true, liveWorktreePresent: false });
  assert(active.verdict === 'pending', `expected active series parent to be pending, got ${active.verdict}`);
  assert(done.verdict === 'merged', `expected fully terminal series parent to be merged, got ${done.verdict}`);
});

test('classifier marks a standalone merged-orphan seed merged but keeps a still-materialized seed', () => {
  const orphan = classifyRootSeed({ path: 'issues/bar.md', slug: 'bar', seriesParent: false, anyLeafNonTerminal: false, workPresentInHead: true, folderPresent: false, liveWorktreePresent: false });
  const kept = classifyRootSeed({ path: 'issues/bar.md', slug: 'bar', seriesParent: false, anyLeafNonTerminal: false, workPresentInHead: true, folderPresent: true, liveWorktreePresent: false });
  assert(orphan.verdict === 'merged', `expected merged-orphan seed to be merged, got ${orphan.verdict}`);
  assert(kept.verdict === 'pending', `expected still-materialized seed to be pending, got ${kept.verdict}`);
});

test('parseDeliverablePaths extracts slashed repo paths and ignores prose-only deliverables', () => {
  const paths = parseDeliverablePaths('## Deliverables\n\n1. `.claude/workflow/scripts/classify-merged-issue-roots.ts` and `issues/foo/plan.md`.\n\n## Next\n\n`ignored/elsewhere.ts`');
  assert(paths.length === 2, `expected two deliverable paths, got ${paths.join(', ')}`);
  assert(paths.includes('.claude/workflow/scripts/classify-merged-issue-roots.ts'), `unexpected paths ${paths.join(', ')}`);
  const prose = parseDeliverablePaths('## Deliverables\n\n1. Harden the audit script and add a classifier called `classifier.ts`.\n');
  assert(prose.length === 0, `expected prose-only deliverables to parse to no paths, got ${prose.join(', ')}`);
});

test('classifier resolves a D-merge root plan under implementation/, never the bare root path', () => {
  const candidates = issuePlanCandidates('issues/D-merge-02p-pr-artifact-contracts');
  assert(candidates[0] === 'issues/D-merge-02p-pr-artifact-contracts/implementation/plan.md', `expected canonical implementation plan first, got ${candidates[0]}`);
  assert(candidates.includes('issues/D-merge-02p-pr-artifact-contracts/implementation/agreement.md'), `expected legacy implementation agreement fallback, got ${candidates.join(', ')}`);
  assert(!candidates.includes('issues/D-merge-02p-pr-artifact-contracts/plan.md'), `expected no bare root plan candidate, got ${candidates.join(', ')}`);

  const fileArtifactCandidates = issuePlanCandidates('issues/series/02-leaf/D-merge-02s-leaf.md');
  assert(fileArtifactCandidates[0] === 'issues/series/02-leaf/implementation/plan.md', `expected series artifact parent plan first, got ${fileArtifactCandidates[0]}`);
});

test('buildWorktreeAuditPlan derives head ref and merge-base args from one slug', () => {
  const plan = buildWorktreeAuditPlan('fix-merge-skills', ISSUE_FIXTURE_CONFIG);
  assert(plan.headRef === 'worktree-fix-merge-skills', `unexpected head ref ${plan.headRef}`);
  assert(plan.mergeBaseArgs.join(' ') === 'merge-base main worktree-fix-merge-skills', `unexpected merge-base args ${plan.mergeBaseArgs.join(' ')}`);
});

test('parseWorktreeList maps managed worktree branches to slugs and paths', () => {
  const entries = parseWorktreeList([
    'worktree /repo/main',
    'HEAD 1111111111111111111111111111111111111111',
    'branch refs/heads/main',
    '',
    'worktree /repo/.claude/worktrees/fix-merge-skills',
    'HEAD 2222222222222222222222222222222222222222',
    'branch refs/heads/worktree-fix-merge-skills',
    ''
  ].join('\n'), ISSUE_FIXTURE_CONFIG);
  assert(entries.length === 1, `expected only managed worktree branches, got ${entries.length}`);
  assert(entries[0].slug === 'fix-merge-skills' && entries[0].path === '/repo/.claude/worktrees/fix-merge-skills', `unexpected entry ${JSON.stringify(entries[0])}`);
});

test('selectWorktreeRoot resolves the slug path and rejects a missing slug', () => {
  const entries = [{ slug: 'fix-merge-skills', path: '/repo/.claude/worktrees/fix-merge-skills' }];
  assert(selectWorktreeRoot(entries, 'fix-merge-skills', ISSUE_FIXTURE_CONFIG) === '/repo/.claude/worktrees/fix-merge-skills', 'expected slug to resolve to its worktree path');
  let threw = false;
  try {
    selectWorktreeRoot(entries, 'absent-slug', ISSUE_FIXTURE_CONFIG);
  } catch {
    threw = true;
  }
  assert(threw, 'expected missing slug to throw');
});

const MERGE_SKILL_WITH_NEW_RECIPES = [
  '# Skill',
  '',
  '## Merge Workflow',
  '',
  'NORMALIZE: if the primary checkout carries foreign (other-issue) uncommitted changes, stop and print the exact remedy.',
  'NORMALIZE: if the primary checkout staged change is a pure rename to D-merge-<slug>, run git restore --source=HEAD -- <that slug paths> and continue.',
  'NORMALIZE: if the staged rename has a content delta, names a different slug, or spans multiple slugs, stop and emit git -C <main-checkout> stash push -m "<owning-issue>" -- <exact offending paths> without auto-running it.',
  'Resolve conflicts by file class: OWNED takes theirs, SHARED-REGISTRY unions by row, SHARED-LOGIC stops.',
  '`git merge -X theirs` is banned.',
  'Finalize ordering: the merge commit, then an optional docs: commit, then chore(<slug>): remove merged issue folder.',
  'Run bun .claude/workflow/scripts/classify-merged-issue-roots.ts; delete only MERGED residue and keep/log PENDING or UNKNOWN roots.',
  'Reconcile the merged leaf row in SERIES.md.'
].join('\n');

const NEW_RECIPE_FIXTURE = [
  '# new recipe fixture',
  '',
  '## Operator Actions',
  '',
  '| action | covered_by |',
  '|---|---|',
  '| stop foreign-dirty | normalize:foreign-dirty-stop |',
  '| reconcile staged rename or stop with evidence | normalize:staged-rename-reconcile |',
  '| resolve by file class | merge:file-class |',
  '| ban blanket strategy | merge:ban-x-theirs |',
  '| inline cleanup | finalize:cleanup-commit |',
  '| sweep merged residue | sweep:merged-residue |',
  '| reconcile series row | series:reconcile |'
].join('\n');

test('recipe coverage accepts the new merge recipe tokens against skill prose that defines them', () => {
  const result = checkMergeRecipeCoverageContent('fixture.md', NEW_RECIPE_FIXTURE, MERGE_SKILL_WITH_NEW_RECIPES);
  assert(result.passed, `expected new-recipe fixture to pass: ${result.unmatched_operator_actions.join(', ')}`);
});

test('recipe coverage rejects staged rename reconcile prose without the stop remedy', () => {
  const fixture = [
    '# staged rename fixture',
    '',
    '## Operator Actions',
    '',
    '| action | covered_by |',
    '|---|---|',
    '| reconcile staged rename or stop with evidence | normalize:staged-rename-reconcile |'
  ].join('\n');
  const skill = [
    '# Skill',
    '',
    '## Merge Workflow',
    '',
    'NORMALIZE: if the primary checkout staged change is a pure rename to D-merge-<slug>, run git restore --source=HEAD -- <that slug paths> and continue.'
  ].join('\n');
  const result = checkMergeRecipeCoverageContent('fixture.md', fixture, skill);
  assert(!result.passed, 'expected staged rename reconcile token to require the stop remedy');
  assert(result.unmatched_operator_actions[0].includes('reconcile staged rename'), 'expected staged rename action to be unmatched');
});

test('recipe coverage rejects staged rename reconcile prose when only foreign-dirty stop is present', () => {
  const fixture = [
    '# staged rename fixture',
    '',
    '## Operator Actions',
    '',
    '| action | covered_by |',
    '|---|---|',
    '| reconcile staged rename or stop with evidence | normalize:staged-rename-reconcile |'
  ].join('\n');
  const skill = [
    '# Skill',
    '',
    '## Merge Workflow',
    '',
    'NORMALIZE: if the primary checkout carries foreign (other-issue) uncommitted changes, stop and print git -C <main-checkout> stash push -m "<owning-issue>" -- <exact offending paths>.',
    'NORMALIZE: if the primary checkout staged change is a pure rename (R100 / zero content delta) to D-merge-<slug>, run git restore --source=HEAD -- <that slug paths> and continue.'
  ].join('\n');
  const result = checkMergeRecipeCoverageContent('fixture.md', fixture, skill);
  assert(!result.passed, 'expected foreign-dirty stop prose not to cover the staged rename stop branch');
  assert(result.unmatched_operator_actions[0].includes('reconcile staged rename'), 'expected staged rename action to be unmatched');
});

test('recipe coverage rejects new tokens when the skill omits the anchoring prose', () => {
  const skill = ['# Skill', '', '## Merge Workflow', '', 'Merge and clean up.'].join('\n');
  const result = checkMergeRecipeCoverageContent('fixture.md', NEW_RECIPE_FIXTURE, skill);
  assert(!result.passed, 'expected fixture to fail against a skill missing the new recipes');
  assert(result.unmatched_operator_actions.length === 7, `expected all seven new tokens unmatched, got ${result.unmatched_operator_actions.length}`);
});

async function finish(): Promise<void> {
  await Promise.all(testPromises);
  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

finish();
