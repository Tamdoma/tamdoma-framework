import { execFileSync, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import {
  activeIssuesRoot,
  branchForSlug,
  classifyCommitContainment,
  discoverSeriesStates,
  isSeriesContainerRetirementEligible,
  readConfig,
  seriesDir,
  type IssuePhase,
  type IssuesConfig,
  type SeriesState
} from './lifecycle';
import {
  classifyIssueRoot,
  classifyIssueRootEntry,
  classifyRootSeed,
  classifySeriesContainer,
  issuePlanCandidates,
  parseDeliverablePaths,
  type DeliverableProof,
  type RootClassification
} from './merged-issue-root-classifier';

interface SeriesLeafArtifact {
  leaf: string;
  repoPath: string;
}
interface GatheringContext {
  execRoot: string;
  config: IssuesConfig;
  liveSlugs: Set<string>;
}
type BranchContainmentSignal = 'contained' | 'not-contained' | 'unknown';

function normalizeRepoPath(value: string): string {
  return value.trim().replace(/\\/g, '/').replace(/^\/+/, '');
}

function gitExitOk(execRoot: string, args: string[]): boolean {
  return spawnSync('git', ['-C', execRoot, ...args], { stdio: 'pipe' }).status === 0;
}

function gitText(execRoot: string, args: string[]): string {
  return execFileSync('git', ['-C', execRoot, ...args], { encoding: 'utf8' }).trim();
}

function branchContainmentInHead(execRoot: string, branch: string): BranchContainmentSignal {
  const result = classifyCommitContainment({
    controlRoot: execRoot,
    target: `classify:${branch}`,
    candidate: branch,
    descendant: 'HEAD'
  });
  if (result.outcome === 'contained') return 'contained';
  return result.outcome === 'not-contained' ? 'not-contained' : 'unknown';
}

function fileExistsInHead(execRoot: string, repoPath: string): boolean {
  return gitExitOk(execRoot, ['cat-file', '-e', `HEAD:${repoPath}`]);
}

function worktreeSlugs(execRoot: string, config: IssuesConfig): Set<string> {
  const output = execFileSync('git', ['-C', execRoot, 'worktree', 'list', '--porcelain'], { encoding: 'utf8' });
  const slugs = new Set<string>();
  for (const line of output.split(/\r?\n/)) {
    if (!line.startsWith('branch ')) continue;
    const branch = line
      .slice('branch '.length)
      .trim()
      .replace(/^refs\/heads\//, '');
    if (branch.startsWith(config.branch_prefix)) slugs.add(branch.slice(config.branch_prefix.length));
  }
  return slugs;
}

function headingPresent(content: string, heading: string): boolean {
  return content.split(/\r?\n/).some((line) => {
    const match = /^(#{1,6})\s+(.+?)\s*$/.exec(line.trim());
    return match !== null && match[2].toLowerCase() === heading.toLowerCase();
  });
}

export function resolveDeliverableProof(execRoot: string, planPath: string): DeliverableProof {
  if (!fs.existsSync(planPath)) return { kind: 'undeclared', reason: 'missing-plan' };
  const content = fs.readFileSync(planPath, 'utf8');
  if (!headingPresent(content, 'Deliverables')) return { kind: 'undeclared', reason: 'missing-heading' };
  const paths = parseDeliverablePaths(content);
  if (paths.length === 0) return { kind: 'undeclared', reason: 'no-parseable-paths' };
  const missingPaths = paths.filter((repoPath) => !fileExistsInHead(execRoot, repoPath));
  return missingPaths.length === 0
    ? { kind: 'declared-present', paths }
    : { kind: 'declared-absent', paths, missingPaths };
}

function resolveIssuePlanPath(execRoot: string, rootPath: string): string {
  const candidates = issuePlanCandidates(rootPath);
  const present = candidates.find((candidate) => fs.existsSync(path.join(execRoot, candidate)));
  return path.join(execRoot, present ?? candidates[0]);
}

function artifactMarkerSlug(name: string): string | null {
  const trimmed = name.replace(/\.md$/, '');
  return /^(\d{2})([ps])-.+$/.test(trimmed) ? trimmed : null;
}

function markerSlugToLeaf(slug: string): string {
  const match = /^(\d{2})([ps])-(.+)$/.exec(slug);
  if (match === null) throw new Error(`Expected marker slug, got ${slug}`);
  return match[3];
}

function collectSeriesLeafArtifacts(execRoot: string, relDir: string, results: SeriesLeafArtifact[]): void {
  for (const entry of fs.readdirSync(path.join(execRoot, relDir), { withFileTypes: true })) {
    const repoPath = normalizeRepoPath(path.join(relDir, entry.name));
    const markerSlug = artifactMarkerSlug(entry.name);
    if (markerSlug !== null) results.push({ leaf: markerSlugToLeaf(markerSlug), repoPath });
    if (entry.isDirectory() && markerSlug === null) collectSeriesLeafArtifacts(execRoot, repoPath, results);
  }
}

function seriesLeafArtifactsByPhase(
  context: GatheringContext,
  seriesState: SeriesState,
  phase: IssuePhase
): SeriesLeafArtifact[] {
  const artifacts: SeriesLeafArtifact[] = [];
  collectSeriesLeafArtifacts(
    context.execRoot,
    normalizeRepoPath(seriesDir(context.config, seriesState.series)),
    artifacts
  );
  return artifacts.filter((artifact) => seriesState.leaves[artifact.leaf]?.phase === phase);
}

function gatherIssueRoot(context: GatheringContext, rootPath: string, slug: string): RootClassification {
  const { execRoot, config, liveSlugs } = context;
  const branch = branchForSlug(slug, config);
  const branchPresent = gitExitOk(execRoot, ['rev-parse', '--verify', '--quiet', branch]);
  const containment = branchPresent ? branchContainmentInHead(execRoot, branch) : 'not-contained';
  return classifyIssueRoot({
    path: rootPath,
    slug,
    branchPresent,
    branchIsAncestorOfHead: containment === 'contained',
    branchContainmentUnknown: containment === 'unknown',
    liveWorktreePresent: liveSlugs.has(slug),
    worktreeAheadCount: branchPresent ? Number(gitText(execRoot, ['rev-list', '--count', `HEAD..${branch}`])) : 0,
    deliverableProof: resolveDeliverableProof(execRoot, resolveIssuePlanPath(execRoot, rootPath))
  });
}

function gatherRootSeed(
  context: GatheringContext,
  seedPath: string,
  slug: string,
  seriesState?: SeriesState
): RootClassification {
  const { execRoot, config, liveSlugs } = context;
  const seed = resolveDeliverableProof(execRoot, path.join(execRoot, seedPath));
  return classifyRootSeed({
    path: seedPath,
    slug,
    seriesParent: seriesState !== undefined,
    anyLeafNonTerminal: seriesState !== undefined && !isSeriesContainerRetirementEligible(seriesState),
    anyLeafWorktreeLive:
      seriesState !== undefined && Object.keys(seriesState.leaves).some((leaf) => liveSlugs.has(leaf)),
    workPresentInHead: seed.kind === 'declared-present',
    folderPresent: fs.existsSync(path.join(execRoot, seriesDir(config, slug))),
    liveWorktreePresent: liveSlugs.has(slug)
  });
}

function gatherSeriesContainer(context: GatheringContext, seriesState: SeriesState): RootClassification {
  const signals = Object.keys(seriesState.leaves).map((leaf) => {
    const branch = branchForSlug(leaf, context.config);
    const branchPresent = gitExitOk(context.execRoot, ['rev-parse', '--verify', '--quiet', branch]);
    const containment = branchPresent ? branchContainmentInHead(context.execRoot, branch) : 'not-contained';
    return { branchPresent, containment, liveWorktreePresent: context.liveSlugs.has(leaf) };
  });
  return classifySeriesContainer({
    path: normalizeRepoPath(seriesDir(context.config, seriesState.series)),
    series: seriesState.series,
    anyLeafNonTerminal: !isSeriesContainerRetirementEligible(seriesState),
    anyLeafWorktreeLive: signals.some((signal) => signal.liveWorktreePresent),
    anyLeafBranchPresentNotAncestor: signals.some(
      (signal) => signal.branchPresent && signal.containment !== 'contained' && !signal.liveWorktreePresent
    ),
    anyLeafBranchContainmentUnknown: signals.some((signal) => signal.containment === 'unknown'),
    allLeafBranchesGoneOrAncestor: signals.every(
      (signal) => !signal.branchPresent || signal.containment === 'contained'
    )
  });
}

export function collectIssueRootSignals(execRoot: string): RootClassification[] {
  const config = readConfig(execRoot);
  const issuesDir = path.join(execRoot, activeIssuesRoot(config));
  if (!fs.existsSync(issuesDir)) return [];
  const seriesStates = discoverSeriesStates(execRoot, config);
  const context = { execRoot, config, liveSlugs: worktreeSlugs(execRoot, config) };
  const seriesByName = new Map(seriesStates.map((state) => [state.series, state]));
  const results: RootClassification[] = [];
  for (const entry of fs.readdirSync(issuesDir, { withFileTypes: true })) {
    const decision = classifyIssueRootEntry({
      name: entry.name,
      isDirectory: entry.isDirectory(),
      hasStateYaml: entry.isDirectory() && fs.existsSync(path.join(issuesDir, entry.name, 'state.yaml'))
    });
    if (decision.kind === 'root-seed') {
      const repoPath = normalizeRepoPath(path.join(activeIssuesRoot(config), entry.name));
      results.push(gatherRootSeed(context, repoPath, decision.slug, seriesByName.get(decision.slug)));
    }
  }
  for (const state of seriesStates) {
    results.push(gatherSeriesContainer(context, state));
    for (const leaf of seriesLeafArtifactsByPhase(context, state, 'D-merge')) {
      results.push(gatherIssueRoot(context, leaf.repoPath, leaf.leaf));
    }
  }
  return results.sort((left, right) => left.path.localeCompare(right.path));
}
