import * as fs from 'fs';
import * as path from 'path';
import {
  activeIssuesRoot,
  artifactRootRepoPath,
  branchForSlug,
  classifyCommitContainment,
  collectPhysicalArtifacts,
  discoverSeriesStates,
  isSeriesContainerRetirementEligible,
  readConfig,
  seriesDir,
  type IssuePhase,
  type IssuesConfig,
  type PhysicalArtifact,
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
import {
  compareMergeReplayProvenance,
  readMergeReplayProvenance,
  type MergeReplayProvenance
} from './merge-replay-provenance';
import {
  readRootDiscoveryText,
  readRootDiscoveryWorktreeList,
  runRootDiscoveryContainment
} from './merged-issue-root-effects';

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
  return runRootDiscoveryContainment(execRoot, args).status === 0;
}

function gitText(execRoot: string, args: string[]): string {
  return readRootDiscoveryText(execRoot, args).trim();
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
  const output = readRootDiscoveryWorktreeList(execRoot);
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

export function resolveIssuePlanPath(execRoot: string, rootPath: string): string {
  const candidates = issuePlanCandidates(artifactRootRepoPath(execRoot, rootPath));
  const present = candidates.find((candidate) => fs.existsSync(path.join(execRoot, candidate)));
  return path.join(execRoot, present ?? candidates[0]);
}

function seriesLeafArtifactsByPhase(
  context: GatheringContext,
  seriesState: SeriesState,
  phase: IssuePhase
): PhysicalArtifact[] {
  const artifacts: PhysicalArtifact[] = [];
  collectPhysicalArtifacts(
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

function replayClassification(record: MergeReplayProvenance): RootClassification {
  return {
    path: record.rootPath,
    slug: record.target.target === 'issue' ? record.target.slug : record.target.leaf,
    verdict: 'merged',
    signals: ['durable-merge-provenance', `merge-replay-head:${record.head}`],
    replay: record
  };
}

function liveRootClassifications(execRoot: string, config: IssuesConfig, issuesDir: string): RootClassification[] {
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
  return results;
}

function compareResidueClassifications(left: RootClassification, right: RootClassification): number {
  return (
    (left.replay?.recordedAt ?? '').localeCompare(right.replay?.recordedAt ?? '') ||
    (left.replay?.recordId ?? left.path).localeCompare(right.replay?.recordId ?? right.path)
  );
}

function compareClassifications(left: RootClassification, right: RootClassification): number {
  if (left.replay === undefined || right.replay === undefined) return compareResidueClassifications(left, right);
  return compareMergeReplayProvenance(left.replay, right.replay);
}

export function collectIssueRootSignals(execRoot: string): RootClassification[] {
  const config = readConfig(execRoot);
  const issuesDir = path.join(execRoot, activeIssuesRoot(config));
  const results = fs.existsSync(issuesDir) ? liveRootClassifications(execRoot, config, issuesDir) : [];
  const replay = readMergeReplayProvenance(execRoot);
  const replayPaths = new Set(replay.map((record) => record.rootPath));
  return [...results.filter((result) => !replayPaths.has(result.path)), ...replay.map(replayClassification)].sort(
    compareClassifications
  );
}
