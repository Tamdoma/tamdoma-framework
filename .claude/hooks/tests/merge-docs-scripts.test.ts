
import * as fs from 'fs';
import * as path from 'path';
import { auditReferenceIndexDriftFromInputs, buildWorktreeAuditPlan, parseWorktreeList, selectWorktreeRoot, type DiffEntry } from '../../../issues/.scripts/audit-reference-index-drift';
import { classifyMergeForDocsReview } from '../../workflow/scripts/classify-merge-for-docs-review';
import { checkMergeRecipeCoverageContent } from '../../workflow/scripts/check-merge-recipe-coverage';
import { classifyIssueRoot, classifyIssueRootEntry, classifyRootSeed, issuePlanCandidates, parseDeliverablePaths, type DeliverableProof } from '../../../issues/.scripts/classify-merged-issue-roots';
import { expect, test } from 'bun:test';

const ISSUE_FIXTURE_CONFIG = {
  issues_root: 'issues',
  scripts_dir: 'issues/.scripts',
  worktree_root: 'issues/worktrees',
  branch_prefix: 'worktree-'
};
const REPO_ROOT = path.resolve(__dirname, '../../..');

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
  ], ['.claude/workflow/', '.claude/shared/', '.claude/hooks/', '.claude/docs/']);
  expect(report.rows.length === 1, `expected 1 drift row, got ${report.rows.length}`).toBeTruthy();
  expect(report.rows[0].scriptable_verdict === 'inline-repair-eligible', `unexpected verdict ${report.rows[0].scriptable_verdict}`).toBeTruthy();
  expect(report.unscriptable_reasons.length === 0, 'inline rows must not create unscriptable reasons').toBeTruthy();
});

test('audit drift skips reference-index self changes', () => {
  const report = auditReferenceIndexDriftFromInputs('base', 'head', referenceIndex(), [
    { changeKind: 'modified', path: '.claude/docs/reference-index.md', oldPath: null }
  ], ['.claude/workflow/', '.claude/shared/', '.claude/hooks/', '.claude/docs/']);
  expect(report.rows.length === 0, `expected no drift rows, got ${report.rows.length}`).toBeTruthy();
});

test('audit drift treats indexed directory row as descendant coverage', () => {
  const report = auditReferenceIndexDriftFromInputs('base', 'head', referenceIndex(), [
    { changeKind: 'added', path: '.claude/workflow/fixtures/tamdoma-merge-issue/new.transcript.md', oldPath: null }
  ], ['.claude/workflow/', '.claude/shared/', '.claude/hooks/', '.claude/docs/']);
  expect(report.rows.length === 0, `expected indexed directory row to cover descendant, got ${report.rows.length}`).toBeTruthy();
});

test('audit drift keeps unindexed rename ambiguous for LLM judgement', () => {
  const report = auditReferenceIndexDriftFromInputs('base', 'head', referenceIndex(), [
    { changeKind: 'renamed', path: '.claude/shared/new/file.md', oldPath: '.claude/shared/old/file.md' }
  ], ['.claude/workflow/', '.claude/shared/', '.claude/hooks/', '.claude/docs/']);
  expect(report.rows.length === 1, `expected 1 drift row, got ${report.rows.length}`).toBeTruthy();
  expect(report.rows[0].scriptable_verdict === 'ambiguous', `unexpected verdict ${report.rows[0].scriptable_verdict}`).toBeTruthy();
  expect(report.unscriptable_reasons.length === 1, 'ambiguous rows must be summarized').toBeTruthy();
});

test('audit drift handles rename from framework path to non-framework path', () => {
  const report = auditReferenceIndexDriftFromInputs('base', 'head', referenceIndex(), [
    { changeKind: 'renamed', path: 'archive/contracts-verify.ts', oldPath: '.claude/workflow/scripts/contracts-verify.ts' }
  ], ['.claude/workflow/', '.claude/shared/', '.claude/hooks/', '.claude/docs/']);
  expect(report.rows.length === 1, `expected 1 drift row, got ${report.rows.length}`).toBeTruthy();
  expect(report.rows[0].path === '.claude/workflow/scripts/contracts-verify.ts', `unexpected path ${report.rows[0].path}`).toBeTruthy();
  expect(report.rows[0].scriptable_verdict === 'inline-repair-eligible', `unexpected verdict ${report.rows[0].scriptable_verdict}`).toBeTruthy();
});

test('verify-wired scripts do not read live issue data', () => {
  const verifyWiredScripts = [
    '.claude/workflow/scripts/contracts-verify.ts',
    'issues/.scripts/audit-reference-index-drift.ts',
    '.claude/workflow/scripts/classify-merge-for-docs-review.ts',
    '.claude/workflow/scripts/check-merge-recipe-coverage.ts'
  ];
  const forbiddenPatterns = [/state\.yaml/, /SERIES\.md/];
  for (const repoPath of verifyWiredScripts) {
    const content = readRepoFile(repoPath);
    for (const pattern of forbiddenPatterns) {
      expect(!pattern.test(content), `${repoPath} contains live issue data read token ${pattern}`).toBeTruthy();
    }
  }
});

test('workflow scripts do not derive lifecycle state from issue names', () => {
  const workflowScripts = [
    'issues/.scripts/classify-merged-issue-roots.ts',
    'issues/.scripts/audit-reference-index-drift.ts',
    '.claude/workflow/scripts/contracts-verify.ts',
    '.claude/workflow/scripts/classify-merge-for-docs-review.ts',
    '.claude/workflow/scripts/check-merge-recipe-coverage.ts'
  ];
  const forbiddenPatterns = [/named\.state\s*[!=]==/, /worktree-\$\{slug\}/, /WORKTREE_BRANCH_PREFIX/];
  for (const repoPath of workflowScripts) {
    const content = readRepoFile(repoPath);
    for (const pattern of forbiddenPatterns) {
      expect(!pattern.test(content), `${repoPath} contains stale lifecycle/branch derivation ${pattern}`).toBeTruthy();
    }
  }
});

test('docs review classifier triggers on framework path changes', () => {
  const entries: DiffEntry[] = [
    { changeKind: 'modified', path: '.claude/workflow/orchestrator.md', oldPath: null }
  ];
  const report = classifyMergeForDocsReview(entries, ['Update orchestrator']);
  expect(report.trigger, 'expected framework path trigger').toBeTruthy();
  expect(report.reasons.some((reason) => reason.startsWith('path:.claude/workflow/')), `unexpected reasons ${report.reasons.join(', ')}`).toBeTruthy();
});

test('docs review classifier triggers on old framework path in renames', () => {
  const entries: DiffEntry[] = [
    { changeKind: 'renamed', path: 'archive/validation.md', oldPath: '.claude/docs/validation.md' }
  ];
  const report = classifyMergeForDocsReview(entries, ['Archive validation doc']);
  expect(report.trigger, 'expected old framework path to trigger docs review').toBeTruthy();
  expect(report.reasons.includes('path:.claude/docs/validation.md'), `unexpected reasons ${report.reasons.join(', ')}`).toBeTruthy();
});

test('docs review classifier triggers on commit-message documentation terms', () => {
  const report = classifyMergeForDocsReview([
    { changeKind: 'modified', path: 'README.md', oldPath: null }
  ], ['Refresh reference index contract']);
  expect(report.trigger, 'expected message trigger').toBeTruthy();
  expect(report.reasons.some((reason) => reason.startsWith('commit-message:')), `unexpected reasons ${report.reasons.join(', ')}`).toBeTruthy();
});

test('docs review classifier stays quiet on unrelated runtime changes', () => {
  const report = classifyMergeForDocsReview([
    { changeKind: 'modified', path: 'website/src/main.ts', oldPath: null }
  ], ['Update website runtime']);
  expect(!report.trigger, `expected no trigger, got ${report.reasons.join(', ')}`).toBeTruthy();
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
    '| filter CRLF stderr | D6 |',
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
    '- **D6** (Windows CRLF stderr noise).'
  ].join('\n');
  const result = checkMergeRecipeCoverageContent('fixture.md', fixture, skill);
  expect(result.passed, `expected fixture pass, got ${result.unmatched_operator_actions.join(', ')}`).toBeTruthy();
});

test('recipe coverage reports unmatched operator actions', () => {
  const fixture = [
    '# Drift fixture',
    '',
    '## Operator Actions',
    '',
    '| action | covered_by |',
    '|---|---|',
    '| split broadcast | D8 |'
  ].join('\n');
  const result = checkMergeRecipeCoverageContent('fixture.md', fixture, '# Skill\n');
  expect(!result.passed, 'expected fixture to fail').toBeTruthy();
  expect(result.unmatched_operator_actions[0].includes('split broadcast'), 'expected failed action name in report').toBeTruthy();
});

test('recipe coverage rejects incidental D-token mentions outside named recipes', () => {
  const fixture = [
    '# Drift fixture',
    '',
    '## Operator Actions',
    '',
    '| action | covered_by |',
    '|---|---|',
    '| split broadcast | D8 |'
  ].join('\n');
  const skill = [
    '# Skill',
    '',
    '## Edge cases',
    '',
    'D8 is not implemented yet.'
  ].join('\n');
  const result = checkMergeRecipeCoverageContent('fixture.md', fixture, skill);
  expect(!result.passed, 'expected incidental token mention to fail').toBeTruthy();
});

const ISSUE_ROOT_BASE = { path: 'issues/D-merge-foo', slug: 'foo' };
const DECLARED_PRESENT_PROOF: DeliverableProof = { kind: 'declared-present', paths: ['src/feature.txt'] };
const DECLARED_ABSENT_PROOF: DeliverableProof = { kind: 'declared-absent', paths: ['src/feature.txt'], missingPaths: ['src/feature.txt'] };

test('classifier marks branch-gone root with deliverables in HEAD as merged', () => {
  const result = classifyIssueRoot({ ...ISSUE_ROOT_BASE, branchPresent: false, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0, deliverableProof: DECLARED_PRESENT_PROOF });
  expect(result.verdict === 'merged', `unexpected verdict ${result.verdict}`).toBeTruthy();
});

test('classifier marks ancestor branch with deliverables in HEAD as merged', () => {
  const result = classifyIssueRoot({ ...ISSUE_ROOT_BASE, branchPresent: true, branchIsAncestorOfHead: true, liveWorktreePresent: false, worktreeAheadCount: 0, deliverableProof: DECLARED_PRESENT_PROOF });
  expect(result.verdict === 'merged', `unexpected verdict ${result.verdict}`).toBeTruthy();
});

test('classifier marks a live worktree ahead of HEAD as pending', () => {
  const result = classifyIssueRoot({ ...ISSUE_ROOT_BASE, branchPresent: true, branchIsAncestorOfHead: false, liveWorktreePresent: true, worktreeAheadCount: 2, deliverableProof: DECLARED_PRESENT_PROOF });
  expect(result.verdict === 'pending', `unexpected verdict ${result.verdict}`).toBeTruthy();
});

test('classifier treats deliverables absent from HEAD as pending, never merged', () => {
  const merged = classifyIssueRoot({ ...ISSUE_ROOT_BASE, branchPresent: false, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0, deliverableProof: DECLARED_PRESENT_PROOF });
  const pending = classifyIssueRoot({ ...ISSUE_ROOT_BASE, branchPresent: false, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0, deliverableProof: DECLARED_ABSENT_PROOF });
  expect(merged.verdict === 'merged', `expected HEAD-present deliverables to be merged, got ${merged.verdict}`).toBeTruthy();
  expect(pending.verdict === 'pending', `expected HEAD-absent deliverables to flip to pending, got ${pending.verdict}`).toBeTruthy();
});

test('classifier keeps a present-but-unmerged branch as unknown', () => {
  const result = classifyIssueRoot({ ...ISSUE_ROOT_BASE, branchPresent: true, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0, deliverableProof: DECLARED_PRESENT_PROOF });
  expect(result.verdict === 'unknown', `unexpected verdict ${result.verdict}`).toBeTruthy();
});

test('classifier keeps an active series parent seed pending and sweeps a fully terminal one', () => {
  const active = classifyRootSeed({ path: 'issues/P-draft-bar.md', slug: 'bar', seriesParent: true, anyLeafNonTerminal: true, workPresentInHead: false, folderPresent: true, liveWorktreePresent: false });
  const done = classifyRootSeed({ path: 'issues/P-draft-bar.md', slug: 'bar', seriesParent: true, anyLeafNonTerminal: false, workPresentInHead: false, folderPresent: true, liveWorktreePresent: false });
  expect(active.verdict === 'pending', `expected active series parent to be pending, got ${active.verdict}`).toBeTruthy();
  expect(done.verdict === 'merged', `expected fully terminal series parent to be merged, got ${done.verdict}`).toBeTruthy();
});

test('classifier marks a standalone merged-orphan seed merged but keeps a still-materialized seed', () => {
  const orphan = classifyRootSeed({ path: 'issues/bar.md', slug: 'bar', seriesParent: false, anyLeafNonTerminal: false, workPresentInHead: true, folderPresent: false, liveWorktreePresent: false });
  const kept = classifyRootSeed({ path: 'issues/bar.md', slug: 'bar', seriesParent: false, anyLeafNonTerminal: false, workPresentInHead: true, folderPresent: true, liveWorktreePresent: false });
  expect(orphan.verdict === 'merged', `expected merged-orphan seed to be merged, got ${orphan.verdict}`).toBeTruthy();
  expect(kept.verdict === 'pending', `expected still-materialized seed to be pending, got ${kept.verdict}`).toBeTruthy();
});

test('classifier discovers slug-only root seeds from top-level markdown files', () => {
  const decision = classifyIssueRootEntry({ name: 'bar.md', isDirectory: false, hasStateYaml: false });
  if (decision.kind !== 'root-seed') throw new Error(`expected root-seed decision, got ${decision.kind}`);
  expect(decision.slug === 'bar', `unexpected seed slug ${decision.slug}`).toBeTruthy();
});

test('classifier throws on a stranded prefixed top-level directory without state', () => {
  let threw = false;
  try {
    classifyIssueRootEntry({ name: 'D-merge-stranded', isDirectory: true, hasStateYaml: false });
  } catch (error) {
    threw = error instanceof Error && error.message.includes('Stranded prefixed migration input');
  }
  expect(threw, 'expected stranded prefixed directory to throw').toBeTruthy();
});

test('parseDeliverablePaths extracts slashed repo paths and ignores prose-only deliverables', () => {
  const paths = parseDeliverablePaths('## Deliverables\n\n1. `.claude/workflow/scripts/classify-merged-issue-roots.ts` and `issues/foo/plan.md`.\n\n## Next\n\n`ignored/elsewhere.ts`');
  expect(paths.length === 2, `expected two deliverable paths, got ${paths.join(', ')}`).toBeTruthy();
  expect(paths.includes('.claude/workflow/scripts/classify-merged-issue-roots.ts'), `unexpected paths ${paths.join(', ')}`).toBeTruthy();
  const prose = parseDeliverablePaths('## Deliverables\n\n1. Harden the audit script and add a classifier called `classifier.ts`.\n');
  expect(prose.length === 0, `expected prose-only deliverables to parse to no paths, got ${prose.join(', ')}`).toBeTruthy();
});

test('classifier resolves a D-merge root plan under implementation/, never the bare root path', () => {
  const candidates = issuePlanCandidates('issues/D-merge-02p-pr-artifact-contracts');
  expect(candidates[0] === 'issues/D-merge-02p-pr-artifact-contracts/implementation/plan.md', `expected canonical implementation plan first, got ${candidates[0]}`).toBeTruthy();
  expect(candidates.includes('issues/D-merge-02p-pr-artifact-contracts/implementation/agreement.md'), `expected legacy implementation agreement fallback, got ${candidates.join(', ')}`).toBeTruthy();
  expect(!candidates.includes('issues/D-merge-02p-pr-artifact-contracts/plan.md'), `expected no bare root plan candidate, got ${candidates.join(', ')}`).toBeTruthy();
});

test('buildWorktreeAuditPlan derives head ref and merge-base args from one slug', () => {
  const plan = buildWorktreeAuditPlan('fix-merge-skills', ISSUE_FIXTURE_CONFIG);
  expect(plan.headRef === 'worktree-fix-merge-skills', `unexpected head ref ${plan.headRef}`).toBeTruthy();
  expect(plan.mergeBaseArgs.join(' ') === 'merge-base main worktree-fix-merge-skills', `unexpected merge-base args ${plan.mergeBaseArgs.join(' ')}`).toBeTruthy();
});

test('parseWorktreeList maps managed worktree branches to slugs and paths', () => {
  const entries = parseWorktreeList([
    'worktree /repo/main',
    'HEAD 1111111111111111111111111111111111111111',
    'branch refs/heads/main',
    '',
    'worktree /repo/issues/worktrees/fix-merge-skills',
    'HEAD 2222222222222222222222222222222222222222',
    'branch refs/heads/worktree-fix-merge-skills',
    ''
  ].join('\n'), ISSUE_FIXTURE_CONFIG);
  expect(entries.length === 1, `expected only managed worktree branches, got ${entries.length}`).toBeTruthy();
  expect(entries[0].slug === 'fix-merge-skills' && entries[0].path === '/repo/issues/worktrees/fix-merge-skills', `unexpected entry ${JSON.stringify(entries[0])}`).toBeTruthy();
});

test('selectWorktreeRoot resolves the slug path and rejects a missing slug', () => {
  const entries = [{ slug: 'fix-merge-skills', path: '/repo/issues/worktrees/fix-merge-skills' }];
  expect(selectWorktreeRoot(entries, 'fix-merge-skills', ISSUE_FIXTURE_CONFIG) === '/repo/issues/worktrees/fix-merge-skills', 'expected slug to resolve to its worktree path').toBeTruthy();
  let threw = false;
  try {
    selectWorktreeRoot(entries, 'absent-slug', ISSUE_FIXTURE_CONFIG);
  } catch {
    threw = true;
  }
  expect(threw, 'expected missing slug to throw').toBeTruthy();
});

const MERGE_SKILL_WITH_NEW_RECIPES = [
  '# Skill',
  '',
  '## Merge Workflow',
  '',
  'NORMALIZE: if the primary checkout carries foreign (other-issue) uncommitted or untracked changes outside issue-owned paths, ignore the path-disjoint foreign work and proceed; stop only when a foreign change overlaps the full run write set, naming the offending path.',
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
  '| tolerate foreign-dirty main | normalize:foreign-tolerated |',
  '| stop overlapping foreign work | normalize:overlap-stop |',
  '| resolve by file class | merge:file-class |',
  '| ban blanket strategy | merge:ban-x-theirs |',
  '| inline cleanup | finalize:cleanup-commit |',
  '| sweep merged residue | sweep:merged-residue |',
  '| reconcile series row | series:reconcile |'
].join('\n');

test('recipe coverage accepts the new merge recipe tokens against skill prose that defines them', () => {
  const result = checkMergeRecipeCoverageContent('fixture.md', NEW_RECIPE_FIXTURE, MERGE_SKILL_WITH_NEW_RECIPES);
  expect(result.passed, `expected new-recipe fixture to pass: ${result.unmatched_operator_actions.join(', ')}`).toBeTruthy();
});

test('recipe coverage rejects new tokens when the skill omits the anchoring prose', () => {
  const skill = ['# Skill', '', '## Merge Workflow', '', 'Merge and clean up.'].join('\n');
  const result = checkMergeRecipeCoverageContent('fixture.md', NEW_RECIPE_FIXTURE, skill);
  expect(!result.passed, 'expected fixture to fail against a skill missing the new recipes').toBeTruthy();
  expect(result.unmatched_operator_actions.length === 7, `expected all seven new tokens unmatched, got ${result.unmatched_operator_actions.length}`).toBeTruthy();
});


