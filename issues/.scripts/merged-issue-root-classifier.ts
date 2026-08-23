import * as path from 'path';
import { parseIssueRootName } from './lifecycle';
import type { MergeReplayProvenance } from './merge-replay-provenance';

export type RootVerdict = 'merged' | 'pending' | 'unknown';

export interface RootClassification {
  path: string;
  slug: string;
  verdict: RootVerdict;
  signals: string[];
  replay?: MergeReplayProvenance;
}

export type DeliverableProof =
  | { kind: 'declared-present'; paths: string[] }
  | { kind: 'declared-absent'; paths: string[]; missingPaths: string[] }
  | { kind: 'undeclared'; reason: 'missing-plan' | 'missing-heading' | 'no-parseable-paths' };

export interface IssueRootSignals {
  path: string;
  slug: string;
  branchPresent: boolean;
  branchIsAncestorOfHead: boolean;
  branchContainmentUnknown?: boolean;
  liveWorktreePresent: boolean;
  worktreeAheadCount: number;
  deliverableProof: DeliverableProof;
}

export interface RootSeedSignals {
  path: string;
  slug: string;
  seriesParent?: boolean;
  anyLeafNonTerminal?: boolean;
  anyLeafWorktreeLive?: boolean;
  workPresentInHead: boolean;
  folderPresent: boolean;
  liveWorktreePresent: boolean;
}

export interface SeriesContainerSignals {
  path: string;
  series: string;
  anyLeafNonTerminal: boolean;
  anyLeafWorktreeLive: boolean;
  anyLeafBranchPresentNotAncestor: boolean;
  anyLeafBranchContainmentUnknown?: boolean;
  allLeafBranchesGoneOrAncestor: boolean;
}

export type IssueRootEntryDecision =
  { kind: 'root-seed'; slug: string } | { kind: 'series-candidate' } | { kind: 'ignore' };

export interface IssueRootEntryInput {
  name: string;
  isDirectory: boolean;
  hasStateYaml: boolean;
}

const DELIVERABLE_PATH_PATTERN = /`([A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)+)`/g;

function normalizeRepoPath(value: string): string {
  return value.trim().replace(/\\/g, '/').replace(/^\/+/, '');
}

function sectionByHeading(content: string, headingText: string): string | null {
  const lines = content.split(/\r?\n/);
  const start = lines.findIndex((line) => {
    const match = /^(#{1,6})\s+(.+?)\s*$/.exec(line.trim());
    return match !== null && match[2].toLowerCase() === headingText.toLowerCase();
  });
  if (start < 0) return null;
  const startLevel = lines[start].trim().search(/\s/);
  const end = lines.findIndex((line, index) => {
    if (index <= start) return false;
    const match = /^(#{1,6})\s+/.exec(line.trim());
    return match !== null && match[1].length <= startLevel;
  });
  return lines.slice(start + 1, end < 0 ? lines.length : end).join('\n');
}

export function parseDeliverablePaths(planContent: string): string[] {
  const section = sectionByHeading(planContent, 'Deliverables') ?? '';
  const paths = new Set<string>();
  const pattern = new RegExp(DELIVERABLE_PATH_PATTERN);
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(section)) !== null) paths.add(normalizeRepoPath(match[1]));
  return Array.from(paths).sort((left, right) => left.localeCompare(right));
}

// The caller resolves the artifact root; a marker file's parent directory is a filesystem question
// answered once, by `artifactRootRepoPath`, never re-derived from the name here.
export function issuePlanCandidates(issueRootPath: string): string[] {
  return [`${issueRootPath}/implementation/plan.md`, `${issueRootPath}/implementation/agreement.md`];
}

function issueRootSignalLabels(input: IssueRootSignals): string[] {
  const deliverableSignals =
    input.deliverableProof.kind === 'declared-present'
      ? ['deliverables-in-head']
      : input.deliverableProof.kind === 'declared-absent'
        ? [
            'deliverables-not-in-head',
            ...input.deliverableProof.missingPaths.map((value) => `missing-deliverable:${value}`)
          ]
        : ['deliverables-undeclared', `deliverables-undeclared:${input.deliverableProof.reason}`];
  return [
    input.branchPresent ? 'branch-present' : 'branch-absent',
    input.branchIsAncestorOfHead ? 'branch-ancestor-of-head' : 'branch-not-ancestor',
    ...(input.branchContainmentUnknown === true ? ['branch-containment-unknown'] : []),
    input.liveWorktreePresent ? 'worktree-present' : 'worktree-absent',
    `worktree-ahead:${input.worktreeAheadCount}`,
    ...deliverableSignals
  ];
}

export function classifyIssueRoot(input: IssueRootSignals): RootClassification {
  const signals = issueRootSignalLabels(input);
  if (input.liveWorktreePresent && input.worktreeAheadCount > 0)
    return { path: input.path, slug: input.slug, verdict: 'pending', signals };
  if (input.branchPresent && !input.branchIsAncestorOfHead)
    return { path: input.path, slug: input.slug, verdict: 'unknown', signals };
  const verdict = input.deliverableProof.kind === 'declared-absent' ? 'pending' : 'merged';
  return { path: input.path, slug: input.slug, verdict, signals };
}

function seriesSeedClassification(input: RootSeedSignals): RootClassification {
  const pending = input.anyLeafNonTerminal || input.anyLeafWorktreeLive || input.liveWorktreePresent;
  return {
    path: input.path,
    slug: input.slug,
    verdict: pending ? 'pending' : 'merged',
    signals: [
      'series-parent-seed',
      input.anyLeafNonTerminal ? 'leaves-non-terminal' : 'leaves-all-terminal',
      input.anyLeafWorktreeLive ? 'leaf-worktree-present' : 'leaf-worktree-absent',
      input.workPresentInHead ? 'work-in-head' : 'work-absent',
      input.folderPresent ? 'folder-present' : 'folder-absent',
      input.liveWorktreePresent ? 'worktree-present' : 'worktree-absent'
    ]
  };
}

export function classifyRootSeed(input: RootSeedSignals): RootClassification {
  if (input.seriesParent) return seriesSeedClassification(input);
  const merged = input.workPresentInHead && !input.folderPresent && !input.liveWorktreePresent;
  return {
    path: input.path,
    slug: input.slug,
    verdict: merged ? 'merged' : 'pending',
    signals: [
      'standalone-seed',
      input.workPresentInHead ? 'work-in-head' : 'work-absent',
      input.folderPresent ? 'folder-present' : 'folder-absent',
      input.liveWorktreePresent ? 'worktree-present' : 'worktree-absent'
    ]
  };
}

export function classifySeriesContainer(input: SeriesContainerSignals): RootClassification {
  const signals = [
    input.anyLeafNonTerminal ? 'leaves-non-terminal' : 'leaves-all-terminal',
    input.anyLeafWorktreeLive ? 'leaf-worktree-present' : 'leaf-worktree-absent',
    input.anyLeafBranchPresentNotAncestor
      ? 'leaf-branch-present-not-ancestor-without-worktree'
      : 'leaf-branch-unproven-without-worktree-absent',
    ...(input.anyLeafBranchContainmentUnknown === true ? ['leaf-branch-containment-unknown'] : []),
    input.allLeafBranchesGoneOrAncestor ? 'all-leaf-branches-gone-or-ancestor' : 'some-leaf-branch-not-ancestor'
  ];
  const verdict =
    input.anyLeafNonTerminal || input.anyLeafWorktreeLive
      ? 'pending'
      : input.anyLeafBranchPresentNotAncestor
        ? 'unknown'
        : 'merged';
  return { path: input.path, slug: input.series, verdict, signals };
}

export function classifyIssueRootEntry(input: IssueRootEntryInput): IssueRootEntryDecision {
  if (input.isDirectory && parseIssueRootName(input.name) !== null && !input.hasStateYaml) {
    throw new Error(`Stranded prefixed migration input issues/${input.name}`);
  }
  if (!input.isDirectory && input.name.endsWith('.md'))
    return { kind: 'root-seed', slug: path.basename(input.name, '.md') };
  return input.isDirectory ? { kind: 'series-candidate' } : { kind: 'ignore' };
}
