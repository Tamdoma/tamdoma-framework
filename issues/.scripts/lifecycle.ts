#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import * as yaml from 'js-yaml';

export const ISSUE_PHASES = [
  'P-draft',
  'P-synth',
  'I-draft',
  'I-synth',
  'I-ready',
  'C-ready',
  'C-fix',
  'D-merge'
] as const;

export type IssuePhase = (typeof ISSUE_PHASES)[number];

export interface IssueRootName {
  state: IssuePhase;
  slug: string;
}

export interface IssueState {
  slug: string;
  phase: IssuePhase;
  // First tracked introduction of the current representative path, not issue conception.
  created: string;
}

export interface SeriesLeafState {
  phase: IssuePhase;
  // First tracked introduction of the current representative path, not issue conception.
  created: string;
}

export interface SeriesState {
  series: string;
  created: string;
  leaves: Record<string, SeriesLeafState>;
}

export interface IssuesConfig {
  issues_root: string;
  scripts_dir: string;
  worktree_root: string;
  branch_prefix: string;
}

type YamlScalar = string | number | boolean | null;
type YamlNode = YamlScalar | YamlNode[] | { [key: string]: YamlNode };
type YamlMap = { [key: string]: YamlNode };

export const allowedTransitions: Record<IssuePhase, IssuePhase[]> = {
  'P-draft': ['P-synth'],
  'P-synth': ['I-draft'],
  'I-draft': ['I-synth'],
  'I-synth': ['I-ready'],
  'I-ready': ['C-ready'],
  'C-ready': ['C-fix', 'D-merge'],
  'C-fix': ['C-ready'],
  'D-merge': []
};

export function isAllowedTransition(from: IssuePhase, to: IssuePhase): boolean {
  return allowedTransitions[from].includes(to);
}

export function parseIssueRootName(name: string): IssueRootName | null {
  const trimmed = name.replace(/\.md$/, '');
  for (const prefix of ISSUE_PHASES) {
    if (trimmed.startsWith(`${prefix}-`)) {
      return { state: prefix, slug: trimmed.slice(prefix.length + 1) };
    }
  }
  return null;
}

export function branchForSlug(slug: string): string {
  return `worktree-${slug}`;
}

export function createdFor(repoPath: string, root: string): string {
  const output = execFileSync('git', ['-C', root, 'log', '--diff-filter=A', '--follow', '--format=%aI', '--', repoPath], { encoding: 'utf8' }).trim();
  const entries = output.split(/\r?\n/).filter((line) => line.length > 0);
  if (entries.length === 0) {
    throw new Error(`Unable to derive created timestamp for ${repoPath}`);
  }
  return entries[entries.length - 1];
}

function loadYamlMap(raw: string, filePath: string): YamlMap {
  return asMap(yaml.load(raw) as YamlNode, filePath);
}

function asMap(value: YamlNode, field: string): YamlMap {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) return value;
  throw new Error(`Expected ${field} to be a mapping`);
}

function asString(value: YamlNode, field: string): string {
  if (typeof value === 'string') return value;
  throw new Error(`Expected ${field} to be a string`);
}

function asIssuePhase(value: YamlNode, field: string): IssuePhase {
  const raw = asString(value, field);
  if (isIssuePhase(raw)) return raw;
  throw new Error(`Expected ${field} to be one of ${ISSUE_PHASES.join(', ')}`);
}

function isIssuePhase(value: string): value is IssuePhase {
  return ISSUE_PHASES.includes(value as IssuePhase);
}

function parseSeriesLeaf(value: YamlNode, field: string): SeriesLeafState {
  const record = asMap(value, field);
  return {
    phase: asIssuePhase(record.phase, `${field}.phase`),
    created: asString(record.created, `${field}.created`)
  };
}

export function parseIssueState(raw: string, filePath = 'state.yaml'): IssueState {
  const record = loadYamlMap(raw, filePath);
  return {
    slug: asString(record.slug, `${filePath}.slug`),
    phase: asIssuePhase(record.phase, `${filePath}.phase`),
    created: asString(record.created, `${filePath}.created`)
  };
}

export function parseSeriesState(raw: string, filePath = 'state.yaml'): SeriesState {
  const record = loadYamlMap(raw, filePath);
  const leaves = asMap(record.leaves, `${filePath}.leaves`);
  return {
    series: asString(record.series, `${filePath}.series`),
    created: asString(record.created, `${filePath}.created`),
    leaves: Object.fromEntries(
      Object.entries(leaves).map(([slug, leaf]) => [slug, parseSeriesLeaf(leaf, `${filePath}.leaves.${slug}`)])
    )
  };
}

export function parseIssuesConfig(raw: string, filePath = 'config.yaml'): IssuesConfig {
  const record = loadYamlMap(raw, filePath);
  return {
    issues_root: asString(record.issues_root, `${filePath}.issues_root`),
    scripts_dir: asString(record.scripts_dir, `${filePath}.scripts_dir`),
    worktree_root: asString(record.worktree_root, `${filePath}.worktree_root`),
    branch_prefix: asString(record.branch_prefix, `${filePath}.branch_prefix`)
  };
}

interface SeriesRow {
  state: IssuePhase;
  leaf: string;
  artifact: string;
}

interface PhysicalArtifact {
  leaf: string;
  repoPath: string;
  state: IssuePhase;
  markerSlug: string;
}

interface LegacyIssueRootName {
  state: string;
  slug: string;
}

interface LegacyParserModule {
  parseIssueRootName(name: string): LegacyIssueRootName | null;
}

function defaultRoot(): string {
  return path.resolve(__dirname, '../..');
}

function gitText(execRoot: string, args: string[]): string {
  return execFileSync('git', ['-C', execRoot, ...args], { encoding: 'utf8' }).trim();
}

function readConfig(execRoot: string): IssuesConfig {
  const configPath = path.join(execRoot, 'issues', 'config.yaml');
  return parseIssuesConfig(fs.readFileSync(configPath, 'utf8'), 'issues/config.yaml');
}

function normalizeRepoPath(value: string): string {
  return value.replace(/\\/g, '/').replace(/^\/+/, '');
}

function markerSlugToLeaf(slug: string): string {
  const match = /^(\d{2})([ps])-(.+)$/.exec(slug);
  if (match === null) throw new Error(`Expected marker slug, got ${slug}`);
  return match[3];
}

function parseSeriesRows(markdown: string, filePath: string): SeriesRow[] {
  const rows: SeriesRow[] = [];
  for (const line of markdown.split(/\r?\n/)
    .filter((line) => line.trim().startsWith('|') && !line.includes('---') && !line.includes('State'))
  ) {
    const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (cells.length === 4 || cells.length === 5) {
      const stateCell = cells.length === 5 ? cells[2] : cells[1];
      if (isIssuePhase(stateCell)) {
        const leafCell = cells.length === 5 ? cells[3] : cells[2];
        const artifactCell = cells.length === 5 ? cells[4] : cells[3];
        const artifactMatch = /`(.+?)`/.exec(artifactCell);
        if (artifactMatch === null) throw new Error(`Expected artifact path in ${filePath}: ${line}`);
        rows.push({
          state: asIssuePhase(stateCell, `${filePath} state cell`),
          leaf: leafCell,
          artifact: artifactMatch[1].replace(/\/$/, '')
        });
      }
    }
  }
  return rows;
}

function collectPhysicalArtifacts(execRoot: string, relDir: string, results: PhysicalArtifact[]): void {
  const absoluteDir = path.join(execRoot, relDir);
  for (const entry of fs.readdirSync(absoluteDir, { withFileTypes: true })) {
    const repoPath = normalizeRepoPath(path.join(relDir, entry.name));
    const parsed = parseIssueRootName(entry.name);
    if (parsed !== null) {
      results.push({ leaf: markerSlugToLeaf(parsed.slug), repoPath, state: parsed.state, markerSlug: parsed.slug });
    }
    if (entry.isDirectory()) {
      collectPhysicalArtifacts(execRoot, repoPath, results);
    }
  }
}

function resolvePhysicalArtifact(artifacts: PhysicalArtifact[], seriesRoot: string, leaf: string): PhysicalArtifact {
  const matchingArtifacts = artifacts.filter((artifact) => artifact.leaf === leaf);
  if (matchingArtifacts.length !== 1) {
    throw new Error(`Expected exactly one physical artifact for ${seriesRoot}:${leaf}, got ${matchingArtifacts.length}`);
  }
  return matchingArtifacts[0];
}

function createdLogEntries(repoPath: string, root: string): string[] {
  return gitText(root, ['log', '--diff-filter=A', '--follow', '--format=%aI', '--', repoPath]).split(/\r?\n/).filter((line) => line.length > 0);
}

function stagedRenameSourceFor(repoPath: string, root: string): string {
  const statusRoot = normalizeRepoPath(path.dirname(repoPath));
  const status = gitText(root, ['status', '--porcelain=v2', '--', statusRoot]);
  const renameLine = status.split(/\r?\n/).find((line) => {
    if (!line.startsWith('2 R.')) return false;
    const paths = line.split('\t');
    return paths.length === 2 && normalizeRepoPath(paths[0].split(' ').slice(9).join(' ')) === repoPath;
  });
  if (renameLine === undefined) {
    throw new Error(`Unable to derive created timestamp for ${repoPath}`);
  }
  const paths = renameLine.split('\t');
  if (paths.length !== 2) {
    throw new Error(`Unable to parse staged rename metadata for ${repoPath}`);
  }
  return normalizeRepoPath(paths[1]);
}

function createdForCurrentRepresentative(repoPath: string, root: string): string {
  const directEntries = createdLogEntries(repoPath, root);
  if (directEntries.length > 0) return directEntries[directEntries.length - 1];
  return createdFor(stagedRenameSourceFor(repoPath, root), root);
}

function assertLegacyParserParity(execRoot: string): void {
  const legacy = require(path.join(execRoot, '.claude', 'workflow', 'scripts', 'classify-merged-issue-roots.ts')) as LegacyParserModule;
  const names = [
    ...ISSUE_PHASES.map((phase) => `${phase}-01s-state-foundation.md`),
    ...ISSUE_PHASES.map((phase) => `${phase}-04s-pr-prompt-intake`),
    'pr-blueprint-phasing',
    'SERIES.md'
  ];
  for (const name of names) {
    const actual = parseIssueRootName(name);
    const expected = legacy.parseIssueRootName(name);
    assert(JSON.stringify(actual) === JSON.stringify(expected), `Expected parseIssueRootName parity for ${name}`);
  }
}

function assertSeriesMatchesPhysical(execRoot: string, config: IssuesConfig, seriesState: SeriesState): void {
  const seriesRoot = normalizeRepoPath(path.join(config.issues_root, seriesState.series));
  const seriesPath = path.join(execRoot, seriesRoot, 'SERIES.md');
  const rows = parseSeriesRows(fs.readFileSync(seriesPath, 'utf8'), `${config.issues_root}/${seriesState.series}/SERIES.md`);
  const rowsByLeaf = Object.fromEntries(rows.map((row) => [row.leaf, row]));
  const artifacts: PhysicalArtifact[] = [];
  collectPhysicalArtifacts(execRoot, seriesRoot, artifacts);
  const stateKeys = Object.keys(seriesState.leaves).sort((left, right) => left.localeCompare(right));
  const artifactKeys = artifacts.map((artifact) => artifact.leaf).sort((left, right) => left.localeCompare(right));
  assert(stateKeys.join('\n') === artifactKeys.join('\n'), `Series materialized leaves mismatch for ${seriesState.series}`);

  for (const stateKey of stateKeys) {
    const row = rowsByLeaf[stateKey];
    if (row === undefined) throw new Error(`Expected ${seriesState.series}:${stateKey} to appear in SERIES.md`);
    const artifact = resolvePhysicalArtifact(artifacts, seriesRoot, stateKey);
    const expectedRepoPath = normalizeRepoPath(path.join(seriesRoot, row.artifact));
    assert(artifact.repoPath === expectedRepoPath, `Expected ${seriesRoot}:${row.leaf} artifact ${expectedRepoPath}, got ${artifact.repoPath}`);
    const leafSlug = markerSlugToLeaf(artifact.markerSlug);
    const leafState = seriesState.leaves[row.leaf];
    assert(leafSlug === row.leaf, `Expected ${row.leaf} to match ${artifact.markerSlug}`);
    assert(artifact.state === row.state, `Expected ${row.leaf} SERIES state ${row.state} to match ${artifact.state}`);
    assert(leafState.phase === artifact.state, `Expected ${seriesState.series}:${row.leaf} state.yaml phase to match ${artifact.state}`);
    assert(leafState.created === createdForCurrentRepresentative(artifact.repoPath, execRoot), `Expected ${seriesState.series}:${row.leaf} created to match ${artifact.repoPath}`);
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function runSelfTest(): void {
  const parsed = parseIssueRootName('D-merge-01p-foo');
  assert(parsed !== null && parsed.state === 'D-merge' && parsed.slug === '01p-foo', 'expected D-merge prefix stripped to marker slug');
  assert(parseIssueRootName('pr-blueprint-phasing') === null, 'expected non-prefixed name to parse to null');
  const parsedMarkdown = parseIssueRootName('P-draft-02s-read-cutover.md');
  assert(parsedMarkdown !== null && parsedMarkdown.slug === '02s-read-cutover', 'expected .md suffix stripped before parsing');

  assert(isAllowedTransition('P-draft', 'P-synth'), 'expected P-draft to advance to P-synth');
  assert(isAllowedTransition('C-ready', 'C-fix'), 'expected C-ready repair transition to C-fix');
  assert(isAllowedTransition('C-fix', 'C-ready'), 'expected C-fix to return to C-ready');
  assert(!isAllowedTransition('P-draft', 'I-ready'), 'expected P-draft to reject skipped transition');
  assert(branchForSlug('state-foundation') === 'worktree-state-foundation', 'expected branch derivation from slug');

  const issueState = parseIssueState('slug: sample\nphase: I-ready\ncreated: "2026-05-31T08:17:17+02:00"\n', 'fixture-state.yaml');
  assert(issueState.slug === 'sample' && issueState.phase === 'I-ready', 'expected issue state round-trip');

  const seriesState = parseSeriesState('series: sample-series\ncreated: "2026-05-31T08:17:17+02:00"\nleaves:\n  sample: { phase: P-draft, created: "2026-05-31T08:17:17+02:00" }\n', 'fixture-series.yaml');
  assert(seriesState.series === 'sample-series' && seriesState.leaves.sample.phase === 'P-draft', 'expected series state round-trip');

  const config = parseIssuesConfig('issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: .claude/worktrees\nbranch_prefix: worktree-\n', 'fixture-config.yaml');
  assert(config.branch_prefix === 'worktree-', 'expected config round-trip');

  const execRoot = defaultRoot();
  assertLegacyParserParity(execRoot);
  const liveConfig = readConfig(execRoot);
  const issuesRoot = path.join(execRoot, liveConfig.issues_root);
  for (const series of ['issue-state-refactor', 'pr-blueprint-phasing']) {
    const liveState = parseSeriesState(fs.readFileSync(path.join(issuesRoot, series, 'state.yaml'), 'utf8'), `${liveConfig.issues_root}/${series}/state.yaml`);
    assert(liveState.series === series, `expected ${series} state.yaml to identify its series`);
    assertSeriesMatchesPhysical(execRoot, liveConfig, liveState);
  }

  assert(createdFor('issues/P-draft-refactor-issues.md', execRoot) === '2026-05-30T00:23:23+02:00', 'expected createdFor to read deterministic git first-add');

  console.log('issues lifecycle: self-test ok');
}

function runCli(): void {
  if (process.argv.slice(2).includes('--self-test')) {
    runSelfTest();
    return;
  }
  console.log('issues lifecycle module is inert; run with --self-test to verify fixtures');
}

if (require.main === module) {
  runCli();
}
