#!/usr/bin/env bun

import { createHash } from 'node:crypto';
import * as fs from 'fs';
import * as yaml from 'js-yaml';
import * as path from 'path';
import { itemDirectory } from './item-locations';
import type * as LifecycleModel from './lifecycle-model';
import { ISSUE_PHASE_DEPTHS } from './lifecycle-model';
import { issuePostureYamlFields, parseIssuePosture } from './creation-gate-policy';
import { parseRoles } from './model-role-codec';
import { parseQuality } from './quality-config-codec';
import {
  ISSUE_STATE_KEYS,
  SERIES_LEAF_STATE_KEYS,
  mergeCandidateYamlField,
  packetContractYamlField,
  parseDependsOn,
  parsePacketContractField,
  parseMergeCandidateEvidence,
  parseReviewRoundsField,
  reviewRoundsYamlField
} from './issue-state-fields-codec';
import type { YamlMap, YamlNode } from './run-status-protocol';
import {
  asBoolean,
  asClosedString,
  asIssuePhase,
  asMap,
  asPositiveInteger,
  asString,
  asStringArray,
  assertExactKeys,
  isIssuePhase,
  loadYamlMap
} from './run-status-protocol';

export function parseIssuePhaseDepth(value: YamlNode, field: string): LifecycleModel.IssuePhaseDepth {
  return asClosedString(value, field, ISSUE_PHASE_DEPTHS);
}

export function parseSeriesLeaf(value: YamlNode, field: string): LifecycleModel.SeriesLeafState {
  const record = asMap(value, field);
  assertExactKeys(record, SERIES_LEAF_STATE_KEYS, field);
  return {
    phase: asIssuePhase(record.phase, `${field}.phase`),
    created: asString(record.created, `${field}.created`),
    ...(record.phases === undefined ? {} : { phases: parseIssuePhaseDepth(record.phases, `${field}.phases`) }),
    ...parseIssuePosture(record, field),
    ...parsePacketContractField(record, field),
    ...parseReviewRoundsField(record, field),
    ...(record.merge_candidate === undefined
      ? {}
      : {
          merge_candidate: parseMergeCandidateEvidence(record.merge_candidate, `${field}.merge_candidate`)
        }),
    ...(record.drill === undefined ? {} : { drill: parseDrillMarker(record.drill, `${field}.drill`) })
  };
}

export function parseIssueState(raw: string, filePath = 'state.yaml'): LifecycleModel.IssueState {
  const record = loadYamlMap(raw, filePath);
  assertExactKeys(record, ISSUE_STATE_KEYS, filePath);
  return {
    slug: asString(record.slug, `${filePath}.slug`),
    phase: asIssuePhase(record.phase, `${filePath}.phase`),
    created: asString(record.created, `${filePath}.created`),
    ...(record.seed_path === undefined ? {} : { seed_path: asString(record.seed_path, `${filePath}.seed_path`) }),
    ...(record.phases === undefined ? {} : { phases: parseIssuePhaseDepth(record.phases, `${filePath}.phases`) }),
    ...parseIssuePosture(record, filePath),
    ...parsePacketContractField(record, filePath),
    ...parseReviewRoundsField(record, filePath),
    ...(record.merge_candidate === undefined
      ? {}
      : {
          merge_candidate: parseMergeCandidateEvidence(record.merge_candidate, `${filePath}.merge_candidate`)
        }),
    ...(record.drill === undefined ? {} : { drill: parseDrillMarker(record.drill, `${filePath}.drill`) }),
    ...(record.depends_on === undefined
      ? {}
      : { depends_on: parseDependsOn(record.depends_on, `${filePath}.depends_on`) })
  };
}

function parseDrillMarker(value: YamlNode, field: string): true {
  if (asBoolean(value, field) === true) return true;
  throw new Error(`Expected ${field} to be true`);
}

export function parseGrounding(value: YamlNode, field: string): LifecycleModel.IssuesGrounding {
  if (value === 'none') return value;
  const record = asMap(value, field);
  const { index, indexedScopes, docs, surfaces } = parseGroundingFields(record, field);
  const configured = [index, indexedScopes, docs, surfaces].some((entry) => entry !== undefined);
  if (!configured) {
    throw new Error(`Expected ${field} to be none or contain index, indexed_scopes, docs, or surfaces`);
  }
  if (indexedScopes !== undefined && index === undefined) {
    throw new Error(`Expected ${field}.indexed_scopes to require ${field}.index`);
  }
  for (const [name, paths] of [
    ['indexed_scopes', indexedScopes],
    ['docs', docs],
    ['surfaces', surfaces]
  ] as const) {
    if (paths !== undefined && paths.length === 0) {
      throw new Error(`Expected ${field}.${name} to contain at least one path`);
    }
  }
  return { index, indexed_scopes: indexedScopes, docs, surfaces };
}

function parseGroundingFields(
  record: YamlMap,
  field: string
): {
  index?: string;
  indexedScopes?: string[];
  docs?: string[];
  surfaces?: string[];
} {
  return {
    ...(record.index === undefined ? {} : { index: asString(record.index, `${field}.index`) }),
    ...(record.indexed_scopes === undefined
      ? {}
      : { indexedScopes: asStringArray(record.indexed_scopes, `${field}.indexed_scopes`) }),
    ...(record.docs === undefined ? {} : { docs: asStringArray(record.docs, `${field}.docs`) }),
    ...(record.surfaces === undefined ? {} : { surfaces: asStringArray(record.surfaces, `${field}.surfaces`) })
  };
}

export function parseBroadcast(value: YamlNode, field: string): LifecycleModel.IssuesBroadcast {
  const record = asMap(value, field);
  const discord = asMap(record.discord, `${field}.discord`);
  const webhookEnv = asStringArray(discord.webhook_env, `${field}.discord.webhook_env`);
  if (webhookEnv.length === 0) {
    throw new Error(`Expected ${field}.discord.webhook_env to contain at least one environment variable name`);
  }
  return { discord: { webhook_env: webhookEnv } };
}

function parseRuntimeLaunch(value: YamlNode, field: string): LifecycleModel.IssuesRuntimeLaunch {
  const launch = asMap(value, field);
  assertExactKeys(launch, ['agent_kind', 'command', 'args', 'config_home_env', 'env'], field);
  return {
    agent_kind: asClosedString(launch.agent_kind, `${field}.agent_kind`, ['claude', 'pi', 'codex'] as const),
    command: asString(launch.command, `${field}.command`),
    args: asStringArray(launch.args, `${field}.args`),
    config_home_env: asString(launch.config_home_env, `${field}.config_home_env`),
    ...(launch.env === undefined
      ? {}
      : {
          env: Object.fromEntries(
            Object.entries(asMap(launch.env, `${field}.env`)).map(([key, value]) => [
              key,
              asString(value, `${field}.env.${key}`)
            ])
          )
        })
  };
}

export function parseRuntimeGrammar(
  value: YamlNode,
  field: string
): Record<string, LifecycleModel.IssuesRuntimeGrammar> {
  const entries = Object.entries(asMap(value, field)).map(([runtime, entry]) => {
    const grammar = asMap(entry, `${field}.${runtime}`);
    assertExactKeys(
      grammar,
      ['invocation', 'clear_command', 'model_command', 'effort_command', 'model_flag', 'effort_flag', 'launch'],
      `${field}.${runtime}`
    );
    return [
      runtime,
      {
        invocation: asString(grammar.invocation, `${field}.${runtime}.invocation`),
        clear_command: asString(grammar.clear_command, `${field}.${runtime}.clear_command`),
        model_command: asString(grammar.model_command, `${field}.${runtime}.model_command`),
        effort_command: asString(grammar.effort_command, `${field}.${runtime}.effort_command`),
        model_flag: asString(grammar.model_flag, `${field}.${runtime}.model_flag`),
        effort_flag: asString(grammar.effort_flag, `${field}.${runtime}.effort_flag`),
        launch: parseRuntimeLaunch(grammar.launch, `${field}.${runtime}.launch`)
      }
    ] as const;
  });
  return Object.fromEntries(entries);
}

function parseRepos(value: YamlNode, field: string): Record<string, LifecycleModel.IssuesRepo> {
  return Object.fromEntries(
    Object.entries(asMap(value, field)).map(([name, entry]) => {
      const repo = asMap(entry, `${field}.${name}`);
      assertExactKeys(
        repo,
        ['path', 'remote', 'default_branch', 'worktree_root', 'env_source', 'tab'],
        `${field}.${name}`
      );
      return [
        name,
        {
          path: asString(repo.path, `${field}.${name}.path`),
          remote: asString(repo.remote, `${field}.${name}.remote`),
          default_branch: asString(repo.default_branch, `${field}.${name}.default_branch`),
          worktree_root: asString(repo.worktree_root, `${field}.${name}.worktree_root`),
          env_source: asString(repo.env_source, `${field}.${name}.env_source`),
          tab: asString(repo.tab, `${field}.${name}.tab`)
        }
      ];
    })
  );
}

function parseReconciler(value: YamlNode, field: string): LifecycleModel.IssuesReconciler {
  const reconciler = asMap(value, field);
  const keys = [
    'tick_interval_seconds',
    'step_timeout_minutes',
    'median_machine_time_hours',
    'examine_machine_time_hours',
    'median_cost_usd',
    'queue_start_hours',
    'judge_round_cap',
    'herdr_version',
    'questions_path'
  ];
  assertExactKeys(reconciler, keys, field);
  return {
    tick_interval_seconds: asPositiveInteger(reconciler.tick_interval_seconds, `${field}.tick_interval_seconds`),
    step_timeout_minutes: asPositiveInteger(reconciler.step_timeout_minutes, `${field}.step_timeout_minutes`),
    median_machine_time_hours: asPositiveInteger(
      reconciler.median_machine_time_hours,
      `${field}.median_machine_time_hours`
    ),
    examine_machine_time_hours: asPositiveInteger(
      reconciler.examine_machine_time_hours,
      `${field}.examine_machine_time_hours`
    ),
    median_cost_usd: asPositiveInteger(reconciler.median_cost_usd, `${field}.median_cost_usd`),
    queue_start_hours: asPositiveInteger(reconciler.queue_start_hours, `${field}.queue_start_hours`),
    ...(reconciler.judge_round_cap === undefined
      ? {}
      : { judge_round_cap: asPositiveInteger(reconciler.judge_round_cap, `${field}.judge_round_cap`) }),
    herdr_version: asString(reconciler.herdr_version, `${field}.herdr_version`),
    questions_path: asString(reconciler.questions_path, `${field}.questions_path`)
  };
}

export function parseSeriesState(raw: string, filePath = 'state.yaml'): LifecycleModel.SeriesState {
  const record = loadYamlMap(raw, filePath);
  const leaves = asMap(record.leaves, `${filePath}.leaves`);
  return {
    series: asString(record.series, `${filePath}.series`),
    created: asString(record.created, `${filePath}.created`),
    ...(record.seed_path === undefined ? {} : { seed_path: asString(record.seed_path, `${filePath}.seed_path`) }),
    leaves: Object.fromEntries(
      Object.entries(leaves).map(([slug, leaf]) => [slug, parseSeriesLeaf(leaf, `${filePath}.leaves.${slug}`)])
    )
  };
}

export function parseIssuesConfig(raw: string, filePath = 'config.yaml'): LifecycleModel.IssuesConfig {
  const record = loadYamlMap(raw, filePath);
  return {
    issues_root: asString(record.issues_root, `${filePath}.issues_root`),
    scripts_dir: asString(record.scripts_dir, `${filePath}.scripts_dir`),
    worktree_root: asString(record.worktree_root, `${filePath}.worktree_root`),
    branch_prefix: asString(record.branch_prefix, `${filePath}.branch_prefix`),
    ...(record.repos === undefined ? {} : { repos: parseRepos(record.repos, `${filePath}.repos`) }),
    grounding: parseGrounding(record.grounding, `${filePath}.grounding`),
    ...(record.quality === undefined ? {} : { quality: parseQuality(record.quality, `${filePath}.quality`) }),
    ...(record.broadcast === undefined ? {} : { broadcast: parseBroadcast(record.broadcast, `${filePath}.broadcast`) }),
    ...(record.roles === undefined ? {} : { roles: parseRoles(record.roles, `${filePath}.roles`) }),
    ...(record.grammar === undefined ? {} : { grammar: parseRuntimeGrammar(record.grammar, `${filePath}.grammar`) }),
    ...(record.reconciler === undefined
      ? {}
      : { reconciler: parseReconciler(record.reconciler, `${filePath}.reconciler`) })
  };
}

export type SeriesLeafForm = 'file' | 'directory';

export interface SeriesTableRow {
  line: string;
  cells: string[];
  lineIndex: number;
}

export interface SeriesRow {
  leaf: string;
  artifact: string;
  cells: string[];
  lineIndex: number;
}

export interface PhysicalArtifact {
  leaf: string;
  repoPath: string;
  markerSlug: string;
}

export interface ManagedWorktree {
  name: string;
  path: string;
  branch: string;
}

export interface WorktreePorcelainEntry {
  path: string;
  branch: string;
}

export function defaultRoot(): string {
  return process.env.LIFECYCLE_EXEC_ROOT === undefined
    ? path.resolve(__dirname, '../../..')
    : path.resolve(process.env.LIFECYCLE_EXEC_ROOT);
}

export function readConfig(execRoot: string): LifecycleModel.IssuesConfig {
  const configPath = path.join(execRoot, 'issues', 'config.yaml');
  return parseIssuesConfig(fs.readFileSync(configPath, 'utf8'), 'issues/config.yaml');
}

export function activeIssuesRoot(config: LifecycleModel.IssuesConfig): string {
  return path.join(config.issues_root, 'open');
}

export function issueDir(config: LifecycleModel.IssuesConfig, slug: string, execRoot: string): string {
  return path.relative(execRoot, itemDirectory(execRoot, config.issues_root, slug));
}

export function seriesDir(config: LifecycleModel.IssuesConfig, series: string): string {
  return path.join(activeIssuesRoot(config), series);
}

export function formatYaml(value: YamlMap): string {
  return yaml.dump(value, { lineWidth: -1, noRefs: true }).replace(/\r\n/g, '\n');
}

export function writeYaml(filePath: string, value: YamlMap): void {
  fs.writeFileSync(filePath, formatYaml(value), 'utf8');
}

export function seriesStateToYamlMap(seriesState: LifecycleModel.SeriesState): YamlMap {
  return {
    series: seriesState.series,
    created: seriesState.created,
    ...(seriesState.seed_path === undefined ? {} : { seed_path: seriesState.seed_path }),
    leaves: Object.fromEntries(
      Object.entries(seriesState.leaves).map(([leaf, leafState]) => [
        leaf,
        {
          phase: leafState.phase,
          created: leafState.created,
          ...issuePostureYamlFields(leafState),
          ...(leafState.phases === undefined ? {} : { phases: leafState.phases }),
          ...mergeCandidateYamlField(leafState.merge_candidate),
          ...packetContractYamlField(leafState),
          ...reviewRoundsYamlField(leafState)
        }
      ])
    )
  };
}

export function normalizeAbsolutePath(value: string): string {
  return value.replace(/\\/g, '/').replace(/\/$/, '');
}

export function comparableAbsolutePath(value: string): string {
  const normalized = normalizeAbsolutePath(value);
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

export function normalizeWindowsPathNamespace(value: string): string {
  return value.replace(/^\\\\\?\\UNC\\/i, '\\\\').replace(/^\\\\\?\\/, '');
}

export function pauseFlagPath(configDirectory: string, controlRoot: string): string {
  const normalizedRoot = normalizeWindowsPathNamespace(controlRoot);
  const canonicalRoot = path.resolve(normalizedRoot).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
  const digest = createHash('sha256').update(canonicalRoot).digest('hex');
  return path.join(configDirectory, `pause-${digest}.flag`);
}

export function markerSlugToLeaf(slug: string): string {
  const match = /^(\d{2})([ps])-(.+)$/.exec(slug);
  if (match === null) throw new Error(`Expected marker slug, got ${slug}`);
  return match[3];
}

export function isMarkerSlug(value: string): boolean {
  return /^(\d{2})([ps])-.+$/.test(value);
}

export function artifactMarkerSlug(name: string, form: SeriesLeafForm): string | null {
  // Only the flat marker file carries `.md`; a directory named `01p-foo.md` keeps its suffix, so it
  // yields leaf `foo.md` and fails the state comparison instead of impersonating leaf `foo`.
  const slug = form === 'file' ? name.replace(/\.md$/, '') : name;
  return isMarkerSlug(slug) ? slug : null;
}

export function parseSeriesTableRows(markdown: string): SeriesTableRow[] {
  return markdown.split(/\r?\n/).flatMap((line, lineIndex): SeriesTableRow[] => {
    if (!line.trim().startsWith('|') || line.includes('---')) return [];
    const cells = line
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.trim());
    return cells[0] === 'Order' ? [] : [{ line, cells, lineIndex }];
  });
}

export function parseSeriesRows(markdown: string, filePath: string): SeriesRow[] {
  return parseSeriesTableRows(markdown).flatMap(({ line, cells, lineIndex }): SeriesRow[] => {
    if ((cells.length === 5 && isIssuePhase(cells[2])) || (cells.length === 4 && isIssuePhase(cells[1]))) {
      throw new Error(`Expected state-free SERIES.md row in ${filePath}; re-materialize state-free: ${line}`);
    }
    if (cells.length !== 4) return [];
    // Anchored to the whole cell: the unanchored form took the first backticked span anywhere in it,
    // so an aside an agent added ahead of the path silently became the artifact path and the row
    // pointed at a leaf that does not exist. The File cell holds one backticked path and nothing else.
    const artifactMatch = /^`([^`]+)`$/u.exec(cells[3]);
    if (artifactMatch === null)
      throw new Error(`Expected the File cell in ${filePath} to be exactly one backticked artifact path: ${line}`);
    return [
      {
        leaf: cells[2],
        artifact: artifactMatch[1].replace(/\/$/, ''),
        cells,
        lineIndex
      }
    ];
  });
}
