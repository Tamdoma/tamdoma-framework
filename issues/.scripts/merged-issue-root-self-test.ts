import * as fs from 'fs';
import * as path from 'path';
import { assertSeriesMatchesPhysical, normalizeAbsolutePath, parseIssueRootName, parseSeriesState } from './lifecycle';
import { createFixtureRepo, execGitText, type FixtureRepo } from './lifecycle/self-test-support';
import {
  classifyIssueRoot,
  classifyIssueRootEntry,
  classifyRootSeed,
  classifySeriesContainer,
  issuePlanCandidates,
  parseDeliverablePaths,
  type DeliverableProof,
  type IssueRootSignals
} from './merged-issue-root-classifier';
import { collectIssueRootSignals, resolveIssuePlanPath } from './merged-issue-root-discovery';
import { recordMergeReplayProvenance } from './merge-replay-provenance';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertThrows(action: () => void, expected: string): void {
  let message = '';
  try {
    action();
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  }
  assert(message.includes(expected), `expected rejection containing ${expected}`);
}

function testIssueRootVerdicts(): void {
  const present: DeliverableProof = { kind: 'declared-present', paths: ['src/feature.txt'] };
  const absent: DeliverableProof = {
    kind: 'declared-absent',
    paths: ['src/feature.txt'],
    missingPaths: ['src/feature.txt']
  };
  const base: Omit<
    IssueRootSignals,
    'branchPresent' | 'branchIsAncestorOfHead' | 'liveWorktreePresent' | 'worktreeAheadCount' | 'deliverableProof'
  > = {
    path: 'issues/open/D-merge-foo',
    slug: 'foo'
  };
  const classify = (
    signals: Pick<
      IssueRootSignals,
      'branchPresent' | 'branchIsAncestorOfHead' | 'liveWorktreePresent' | 'worktreeAheadCount'
    >,
    proof: DeliverableProof = present
  ) => classifyIssueRoot({ ...base, ...signals, deliverableProof: proof });
  assert(
    classify({ branchPresent: false, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0 })
      .verdict === 'merged',
    'expected gone branch merged'
  );
  assert(
    classify({ branchPresent: true, branchIsAncestorOfHead: true, liveWorktreePresent: false, worktreeAheadCount: 0 })
      .verdict === 'merged',
    'expected ancestor merged'
  );
  assert(
    classify({ branchPresent: true, branchIsAncestorOfHead: false, liveWorktreePresent: true, worktreeAheadCount: 3 })
      .verdict === 'pending',
    'expected ahead worktree pending'
  );
  assert(
    classify({ branchPresent: true, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0 })
      .verdict === 'unknown',
    'expected unmerged branch unknown'
  );
  assert(
    classify(
      { branchPresent: false, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0 },
      absent
    ).verdict === 'pending',
    'expected missing deliverable pending'
  );
}

function testContainerAndSeedVerdicts(): void {
  const seriesBase = {
    path: 'issues/open/bar',
    series: 'bar',
    anyLeafWorktreeLive: false,
    allLeafBranchesGoneOrAncestor: true
  };
  assert(
    classifySeriesContainer({ ...seriesBase, anyLeafNonTerminal: true, anyLeafBranchPresentNotAncestor: false })
      .verdict === 'pending',
    'expected active series pending'
  );
  assert(
    classifySeriesContainer({ ...seriesBase, anyLeafNonTerminal: false, anyLeafBranchPresentNotAncestor: false })
      .verdict === 'merged',
    'expected terminal series merged'
  );
  assert(
    classifySeriesContainer({ ...seriesBase, anyLeafNonTerminal: false, anyLeafBranchPresentNotAncestor: true })
      .verdict === 'unknown',
    'expected unmerged leaf unknown'
  );
  assert(
    classifyRootSeed({
      path: 'issues/open/bar.md',
      slug: 'bar',
      workPresentInHead: true,
      folderPresent: false,
      liveWorktreePresent: false
    }).verdict === 'merged',
    'expected orphan seed merged'
  );
  assert(
    classifyRootSeed({
      path: 'issues/open/bar.md',
      slug: 'bar',
      seriesParent: true,
      anyLeafNonTerminal: false,
      workPresentInHead: false,
      folderPresent: true,
      liveWorktreePresent: false
    }).verdict === 'merged',
    'expected terminal series seed merged'
  );
}

function testParsing(): void {
  const extracted = parseDeliverablePaths(
    '## Deliverables\n\n1. Harden `.claude/workflow/a.ts` and `issues/open/foo/plan.md`.\n'
  );
  assert(extracted.length === 2 && extracted[0] === '.claude/workflow/a.ts', 'expected deliverable paths');
  assert(parseDeliverablePaths('## Deliverables\n\nShip it.\n').length === 0, 'expected prose ignored');
  assert(issuePlanCandidates('issues/open/D-merge-foo')[0].endsWith('/implementation/plan.md'), 'expected plan first');
  assert(
    issuePlanCandidates('issues/open/series/01-sample')[1] ===
      'issues/open/series/01-sample/implementation/agreement.md',
    'expected legacy agreement second'
  );
  assert(parseIssueRootName('D-merge-01p-foo')?.slug === '01p-foo', 'expected prefixed slug');
  const seed = classifyIssueRootEntry({ name: 'bar.md', isDirectory: false, hasStateYaml: false });
  assert(seed.kind === 'root-seed' && seed.slug === 'bar', 'expected seed discovery');
  assertThrows(
    () => classifyIssueRootEntry({ name: 'D-merge-stranded', isDirectory: true, hasStateYaml: false }),
    'Stranded prefixed migration input'
  );
}

function testSharedRootResolution(fixture: FixtureRepo): void {
  const planFor = (rootPath: string): string =>
    normalizeAbsolutePath(path.relative(fixture.root, resolveIssuePlanPath(fixture.root, rootPath)));
  assert(
    planFor('issues/open/series/01-sample/01s-sample.md') === 'issues/open/series/01-sample/implementation/plan.md',
    'expected a marker file to resolve its plan beside itself'
  );
  assert(
    planFor('issues/open/series/02-folder/02p-folder') ===
      'issues/open/series/02-folder/02p-folder/implementation/plan.md',
    'expected a directory root to resolve its plan inside itself'
  );
}

// Discovery walked the series tree with a private copy of the marker codec that omitted the guard,
// so the two walks disagreed about the same tree. They are one walk now; this pins that they are.
function testDurableReplayInventory(fixture: FixtureRepo): void {
  const base = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  fs.writeFileSync(path.join(fixture.root, 'src-retired.txt'), 'retired work\n', 'utf8');
  execGitText(fixture.root, ['add', 'src-retired.txt']);
  execGitText(fixture.root, ['commit', '-m', 'retired work']);
  const head = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  const patch = execGitText(fixture.root, ['diff', '--binary', '--full-index', base, head]);
  recordMergeReplayProvenance({
    execRoot: fixture.root,
    target: { target: 'issue', slug: 'retired' },
    rootPath: 'issues/open/retired',
    branch: execGitText(fixture.root, ['rev-parse', '--abbrev-ref', 'HEAD']),
    sourceCommit: head,
    baseCommit: base,
    headCommit: head,
    patch,
    recordedAt: '2026-08-14T00:00:00.000Z'
  });
  const replay = collectIssueRootSignals(fixture.root).find((entry) => entry.slug === 'retired');
  assert(
    replay?.verdict === 'merged' &&
      replay.replay?.target.target === 'issue' &&
      replay.replay.target.slug === 'retired' &&
      replay.signals.includes('durable-merge-provenance'),
    'expected durable replay provenance to populate merged-root inventory after cleanup'
  );
}

function testStrayPrefixRejection(fixture: FixtureRepo): void {
  const strayRoot = path.join(fixture.root, 'issues', 'open', 'series', '03-marker', 'P-draft-03s-stray');
  fs.mkdirSync(strayRoot, { recursive: true });
  const seriesState = parseSeriesState(
    fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'series', 'state.yaml'), 'utf8'),
    'issues/open/series/state.yaml'
  );
  const expected = 'Stray prefixed migration artifact issues/open/series/03-marker/P-draft-03s-stray';
  assertThrows(() => assertSeriesMatchesPhysical(fixture.root, fixture.config, seriesState), expected);
  assertThrows(() => collectIssueRootSignals(fixture.root), expected);
  fs.rmSync(strayRoot, { recursive: true, force: true });
}

export function runMergedIssueRootSelfTest(): void {
  testIssueRootVerdicts();
  testContainerAndSeedVerdicts();
  testParsing();
  const fixture = createFixtureRepo();
  testSharedRootResolution(fixture);
  testDurableReplayInventory(fixture);
  testStrayPrefixRejection(fixture);
  console.log('classify-merged-issue-roots: self-test ok');
}
