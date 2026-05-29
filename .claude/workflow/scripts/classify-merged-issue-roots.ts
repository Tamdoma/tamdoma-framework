#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { execFileSync, spawnSync } from 'child_process';

export type RootVerdict = 'merged' | 'pending' | 'unknown';

export interface RootClassification {
  path: string;
  slug: string;
  verdict: RootVerdict;
  signals: string[];
}

export interface IssueRootSignals {
  path: string;
  slug: string;
  branchPresent: boolean;
  branchIsAncestorOfHead: boolean;
  liveWorktreePresent: boolean;
  worktreeAheadCount: number;
  deliverablesPresentInHead: boolean;
}

export interface RootSeedSignals {
  path: string;
  slug: string;
  seriesParent: boolean;
  anyLeafNonTerminal: boolean;
  workPresentInHead: boolean;
  folderPresent: boolean;
  liveWorktreePresent: boolean;
}

export interface IssueRootName {
  state: string;
  slug: string;
}

const ISSUE_STATE_PREFIXES: string[] = [
  'P-draft', 'P-synth', 'I-draft', 'I-synth', 'I-ready', 'C-ready', 'C-fix', 'D-merge'
];

const DELIVERABLE_PATH_PATTERN = /`([A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)+)`/g;

function normalizeRepoPath(value: string): string {
  return value.trim().replace(/\\/g, '/').replace(/^\/+/, '');
}

export function parseIssueRootName(name: string): IssueRootName | null {
  const trimmed = name.replace(/\.md$/, '');
  for (const prefix of ISSUE_STATE_PREFIXES) {
    if (trimmed.startsWith(`${prefix}-`)) {
      return { state: prefix, slug: trimmed.slice(prefix.length + 1) };
    }
  }
  return null;
}

function sectionByHeading(content: string, headingText: string): string {
  const lines = content.split(/\r?\n/);
  const start = lines.findIndex((line) => {
    const match = /^(#{1,6})\s+(.+?)\s*$/.exec(line.trim());
    return match !== null && match[2].toLowerCase() === headingText.toLowerCase();
  });
  if (start < 0) return '';
  const startLevel = /^(#{1,6})\s+/.exec(lines[start].trim())![1].length;
  const end = lines.findIndex((line, index) => {
    if (index <= start) return false;
    const match = /^(#{1,6})\s+/.exec(line.trim());
    return match !== null && match[1].length <= startLevel;
  });
  return lines.slice(start + 1, end < 0 ? lines.length : end).join('\n');
}

export function parseDeliverablePaths(planContent: string): string[] {
  const section = sectionByHeading(planContent, 'Deliverables');
  const paths = new Set<string>();
  const pattern = new RegExp(DELIVERABLE_PATH_PATTERN);
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(section)) !== null) {
    paths.add(normalizeRepoPath(match[1]));
  }
  return Array.from(paths).sort((left, right) => left.localeCompare(right));
}

export function issuePlanCandidates(rootPath: string): string[] {
  return [
    `${rootPath}/implementation/plan.md`,
    `${rootPath}/implementation/agreement.md`
  ];
}

function issueRootSignalLabels(input: IssueRootSignals): string[] {
  return [
    input.branchPresent ? 'branch-present' : 'branch-absent',
    input.branchIsAncestorOfHead ? 'branch-ancestor-of-head' : 'branch-not-ancestor',
    input.liveWorktreePresent ? 'worktree-present' : 'worktree-absent',
    `worktree-ahead:${input.worktreeAheadCount}`,
    input.deliverablesPresentInHead ? 'deliverables-in-head' : 'deliverables-not-in-head'
  ];
}

export function classifyIssueRoot(input: IssueRootSignals): RootClassification {
  const branchMergedOrGone = !input.branchPresent || input.branchIsAncestorOfHead;
  const liveAheadWorktree = input.liveWorktreePresent && input.worktreeAheadCount > 0;
  const signals = issueRootSignalLabels(input);

  if (branchMergedOrGone && !liveAheadWorktree && input.deliverablesPresentInHead) {
    return { path: input.path, slug: input.slug, verdict: 'merged', signals };
  }
  if (liveAheadWorktree || !input.deliverablesPresentInHead) {
    return { path: input.path, slug: input.slug, verdict: 'pending', signals };
  }
  return { path: input.path, slug: input.slug, verdict: 'unknown', signals };
}

export function classifyRootSeed(input: RootSeedSignals): RootClassification {
  if (input.seriesParent) {
    return {
      path: input.path,
      slug: input.slug,
      verdict: input.anyLeafNonTerminal ? 'pending' : 'merged',
      signals: ['series-parent', input.anyLeafNonTerminal ? 'leaves-non-terminal' : 'leaves-all-terminal']
    };
  }
  const orphanMerged = input.workPresentInHead && !input.folderPresent && !input.liveWorktreePresent;
  return {
    path: input.path,
    slug: input.slug,
    verdict: orphanMerged ? 'merged' : 'pending',
    signals: [
      'standalone-seed',
      input.workPresentInHead ? 'work-in-head' : 'work-absent',
      input.folderPresent ? 'folder-present' : 'folder-absent',
      input.liveWorktreePresent ? 'worktree-present' : 'worktree-absent'
    ]
  };
}

function defaultRoot(): string {
  return path.resolve(__dirname, '../../..');
}

function gitExitOk(execRoot: string, args: string[]): boolean {
  const result = spawnSync('git', ['-C', execRoot, ...args], { stdio: 'pipe' });
  return result.status === 0;
}

function gitText(execRoot: string, args: string[]): string {
  return execFileSync('git', ['-C', execRoot, ...args], { encoding: 'utf8' }).trim();
}

function fileExistsInHead(execRoot: string, repoPath: string): boolean {
  return gitExitOk(execRoot, ['cat-file', '-e', `HEAD:${repoPath}`]);
}

function worktreeSlugs(execRoot: string): Set<string> {
  const porcelain = execFileSync('git', ['-C', execRoot, 'worktree', 'list', '--porcelain'], { encoding: 'utf8' });
  const slugs = new Set<string>();
  for (const line of porcelain.split(/\r?\n/)) {
    if (line.startsWith('branch ')) {
      const branch = line.slice('branch '.length).trim().replace(/^refs\/heads\//, '');
      if (branch.startsWith('worktree-')) slugs.add(branch.slice('worktree-'.length));
    }
  }
  return slugs;
}

function deliverablesPresentInHead(execRoot: string, planPath: string): { paths: string[]; allPresent: boolean } {
  const content = fs.existsSync(planPath) ? fs.readFileSync(planPath, 'utf8') : '';
  const paths = parseDeliverablePaths(content);
  return { paths, allPresent: paths.length > 0 && paths.every((repoPath) => fileExistsInHead(execRoot, repoPath)) };
}

function resolveIssuePlanPath(execRoot: string, rootPath: string): string {
  const candidates = issuePlanCandidates(rootPath);
  for (const candidate of candidates) {
    const absolute = path.join(execRoot, candidate);
    if (fs.existsSync(absolute)) return absolute;
  }
  return path.join(execRoot, candidates[0]);
}

function gatherIssueRoot(execRoot: string, rootPath: string, slug: string, liveSlugs: Set<string>): RootClassification {
  const branch = `worktree-${slug}`;
  const branchPresent = gitExitOk(execRoot, ['rev-parse', '--verify', '--quiet', branch]);
  const branchIsAncestorOfHead = branchPresent && gitExitOk(execRoot, ['merge-base', '--is-ancestor', branch, 'HEAD']);
  const liveWorktreePresent = liveSlugs.has(slug);
  const worktreeAheadCount = branchPresent ? Number(gitText(execRoot, ['rev-list', '--count', `HEAD..${branch}`])) : 0;
  const deliverables = deliverablesPresentInHead(execRoot, resolveIssuePlanPath(execRoot, rootPath));

  if (deliverables.paths.length === 0) {
    return {
      path: rootPath,
      slug,
      verdict: 'unknown',
      signals: [
        branchPresent ? 'branch-present' : 'branch-absent',
        liveWorktreePresent ? 'worktree-present' : 'worktree-absent',
        'deliverables-unparseable'
      ]
    };
  }

  return classifyIssueRoot({
    path: rootPath,
    slug,
    branchPresent,
    branchIsAncestorOfHead,
    liveWorktreePresent,
    worktreeAheadCount,
    deliverablesPresentInHead: deliverables.allPresent
  });
}

function gatherRootSeed(execRoot: string, seedPath: string, slug: string, liveSlugs: Set<string>): RootClassification {
  const seriesDir = path.join(execRoot, 'issues', slug);
  const seriesParent = fs.existsSync(path.join(seriesDir, 'SERIES.md'));
  const anyLeafNonTerminal = seriesParent && fs.readdirSync(seriesDir, { withFileTypes: true })
    .some((entry) => entry.isDirectory());
  const folderPresent = fs.existsSync(seriesDir);
  const seed = deliverablesPresentInHead(execRoot, path.join(execRoot, seedPath));

  return classifyRootSeed({
    path: seedPath,
    slug,
    seriesParent,
    anyLeafNonTerminal,
    workPresentInHead: seed.allPresent,
    folderPresent,
    liveWorktreePresent: liveSlugs.has(slug)
  });
}

const MAX_ISSUE_TREE_DEPTH = 4;

function walkDMergeRoots(execRoot: string, issuesDir: string, relDir: string, depth: number, liveSlugs: Set<string>, results: RootClassification[]): void {
  if (depth > MAX_ISSUE_TREE_DEPTH) return;
  for (const entry of fs.readdirSync(path.join(issuesDir, relDir), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const rel = relDir === '' ? entry.name : `${relDir}/${entry.name}`;
    const named = parseIssueRootName(entry.name);
    if (named === null) {
      walkDMergeRoots(execRoot, issuesDir, rel, depth + 1, liveSlugs, results);
    } else if (named.state === 'D-merge') {
      results.push(gatherIssueRoot(execRoot, `issues/${rel}`, named.slug, liveSlugs));
    }
  }
}

function collectIssueRootSignals(execRoot: string): RootClassification[] {
  const issuesDir = path.join(execRoot, 'issues');
  if (!fs.existsSync(issuesDir)) return [];
  const liveSlugs = worktreeSlugs(execRoot);
  const results: RootClassification[] = [];

  for (const entry of fs.readdirSync(issuesDir, { withFileTypes: true })) {
    const named = parseIssueRootName(entry.name);
    if (entry.isFile() && entry.name.endsWith('.md') && named !== null) {
      results.push(gatherRootSeed(execRoot, `issues/${entry.name}`, named.slug, liveSlugs));
    }
  }
  walkDMergeRoots(execRoot, issuesDir, '', 0, liveSlugs, results);

  return results.sort((left, right) => left.path.localeCompare(right.path));
}

interface CliOptions {
  repoRoot: string;
  selfTest: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { repoRoot: defaultRoot(), selfTest: false };
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === '--self-test') {
      options.selfTest = true;
    } else if (arg === '--repo') {
      options.repoRoot = path.resolve(argv[index + 1]);
      index++;
    }
  }
  return options;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function runSelfTest(): void {
  const baseSignals: Omit<IssueRootSignals, 'branchPresent' | 'branchIsAncestorOfHead' | 'liveWorktreePresent' | 'worktreeAheadCount' | 'deliverablesPresentInHead'> = {
    path: 'issues/D-merge-foo',
    slug: 'foo'
  };

  const merged = classifyIssueRoot({ ...baseSignals, branchPresent: false, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0, deliverablesPresentInHead: true });
  assert(merged.verdict === 'merged', `expected branch-gone + deliverables-in-head to be merged, got ${merged.verdict}`);

  const mergedAncestor = classifyIssueRoot({ ...baseSignals, branchPresent: true, branchIsAncestorOfHead: true, liveWorktreePresent: false, worktreeAheadCount: 0, deliverablesPresentInHead: true });
  assert(mergedAncestor.verdict === 'merged', `expected ancestor branch + deliverables to be merged, got ${mergedAncestor.verdict}`);

  const pendingAhead = classifyIssueRoot({ ...baseSignals, branchPresent: true, branchIsAncestorOfHead: false, liveWorktreePresent: true, worktreeAheadCount: 3, deliverablesPresentInHead: true });
  assert(pendingAhead.verdict === 'pending', `expected ahead worktree to be pending, got ${pendingAhead.verdict}`);

  const pendingDeliverablesAbsent = classifyIssueRoot({ ...baseSignals, branchPresent: false, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0, deliverablesPresentInHead: false });
  assert(pendingDeliverablesAbsent.verdict === 'pending', `expected absent deliverables to be pending, got ${pendingDeliverablesAbsent.verdict}`);

  const unknown = classifyIssueRoot({ ...baseSignals, branchPresent: true, branchIsAncestorOfHead: false, liveWorktreePresent: false, worktreeAheadCount: 0, deliverablesPresentInHead: true });
  assert(unknown.verdict === 'unknown', `expected present-but-unmerged branch to be unknown, got ${unknown.verdict}`);

  const seriesKeep = classifyRootSeed({ path: 'issues/P-draft-bar.md', slug: 'bar', seriesParent: true, anyLeafNonTerminal: true, workPresentInHead: false, folderPresent: true, liveWorktreePresent: false });
  assert(seriesKeep.verdict === 'pending', `expected active series parent to be pending, got ${seriesKeep.verdict}`);

  const orphan = classifyRootSeed({ path: 'issues/bar.md', slug: 'bar', seriesParent: false, anyLeafNonTerminal: false, workPresentInHead: true, folderPresent: false, liveWorktreePresent: false });
  assert(orphan.verdict === 'merged', `expected standalone merged-orphan seed to be merged, got ${orphan.verdict}`);

  const extracted = parseDeliverablePaths('## Deliverables\n\n1. Hardened `.claude/workflow/scripts/audit-reference-index-drift.ts` and `issues/foo/plan.md`.\n');
  assert(extracted.length === 2 && extracted[0] === '.claude/workflow/scripts/audit-reference-index-drift.ts', `expected two deliverable paths, got ${extracted.join(', ')}`);

  const prose = parseDeliverablePaths('## Deliverables\n\n1. Harden the audit script and add a classifier.\n');
  assert(prose.length === 0, `expected prose-only deliverables to parse to no paths, got ${prose.join(', ')}`);

  const planCandidates = issuePlanCandidates('issues/D-merge-01p-foo');
  assert(planCandidates[0] === 'issues/D-merge-01p-foo/implementation/plan.md', `expected canonical implementation plan first, got ${planCandidates[0]}`);
  assert(!planCandidates.includes('issues/D-merge-01p-foo/plan.md'), `expected no bare root plan candidate, got ${planCandidates.join(', ')}`);

  assert(parseIssueRootName('D-merge-01p-foo')?.slug === '01p-foo', 'expected D-merge prefix stripped to slug');
  assert(parseIssueRootName('pr-blueprint-phasing') === null, 'expected non-prefixed name to parse to null');

  console.log('classify-merged-issue-roots: self-test ok');
}

function runCli(): void {
  const options = parseArgs(process.argv.slice(2));
  if (options.selfTest) {
    runSelfTest();
    return;
  }
  console.log(JSON.stringify(collectIssueRootSignals(options.repoRoot), null, 2));
}

if (require.main === module) {
  runCli();
}
