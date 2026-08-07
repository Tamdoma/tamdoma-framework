import { parseIssueRootName } from './lifecycle';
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
    issuePlanCandidates('issues/open/series/D-merge-leaf.md')[0] === 'issues/open/series/implementation/plan.md',
    'expected file parent plan'
  );
  assert(parseIssueRootName('D-merge-01p-foo')?.slug === '01p-foo', 'expected prefixed slug');
  const seed = classifyIssueRootEntry({ name: 'bar.md', isDirectory: false, hasStateYaml: false });
  assert(seed.kind === 'root-seed' && seed.slug === 'bar', 'expected seed discovery');
  assertThrows(
    () => classifyIssueRootEntry({ name: 'D-merge-stranded', isDirectory: true, hasStateYaml: false }),
    'Stranded prefixed migration input'
  );
}

export function runMergedIssueRootSelfTest(): void {
  testIssueRootVerdicts();
  testContainerAndSeedVerdicts();
  testParsing();
  console.log('classify-merged-issue-roots: self-test ok');
}
