#!/usr/bin/env bun

import * as fs from 'fs';
import * as yaml from 'js-yaml';
import * as path from 'path';
import type {
  IssueState,
  IssuesBroadcast,
  IssuesConfig,
  IssuesGrounding,
  IssuesOrchestrator,
  IssuesOrchestratorCheckpointContextThreshold,
  IssuesOrchestratorEscalation,
  IssuesOrchestratorGates,
  IssuesOrchestratorGrammar,
  IssuesOrchestratorSlot,
  IssuesOrchestratorSlots,
  IssuePhaseDepth,
  MergeCandidateEvidence,
  OrchestratorContextPolicy,
  OrchestratorPhaseDepth,
  OrchestratorRebuttalRounds,
  SeriesLeafState,
  SeriesState
} from './lifecycle-model';
import { ISSUE_PHASE_DEPTHS, ORCHESTRATOR_CONTEXT_POLICIES, ORCHESTRATOR_PHASE_DEPTHS } from './lifecycle-model';
import { parseModelClassFields } from './model-class-codec';
import { assertModelClassConfiguration } from './model-class-validation';
import type { YamlMap, YamlNode } from './run-status-protocol';
import {
  asBoolean,
  asClosedString,
  asFullCommit,
  asIssuePhase,
  asMap,
  asPositiveInteger,
  asString,
  asStringArray,
  assertExactKeys,
  isIssuePhase,
  loadYamlMap
} from './run-status-protocol';

export function parseMergeCandidateEvidence(value: YamlNode, field: string): MergeCandidateEvidence {
  const record = asMap(value, field);
  const status = asClosedString(record.status, `${field}.status`, ['recorded', 'unverifiable'] as const);
  if (status === 'recorded') {
    assertExactKeys(record, ['status', 'commit'], field);
    return { status, commit: asFullCommit(record.commit, `${field}.commit`) };
  }
  assertExactKeys(record, ['status', 'reason'], field);
  return { status, reason: asClosedString(record.reason, `${field}.reason`, ['branch-ref-missing'] as const) };
}

export function mergeCandidateToYamlMap(evidence: MergeCandidateEvidence): YamlMap {
  return evidence.status === 'recorded'
    ? { status: evidence.status, commit: evidence.commit }
    : { status: evidence.status, reason: evidence.reason };
}

export function mergeCandidateYamlField(evidence: MergeCandidateEvidence | undefined): { merge_candidate?: YamlMap } {
  return evidence === undefined ? {} : { merge_candidate: mergeCandidateToYamlMap(evidence) };
}

export function parseIssuePhaseDepth(value: YamlNode, field: string): IssuePhaseDepth {
  return asClosedString(value, field, ISSUE_PHASE_DEPTHS);
}

export function parseSeriesLeaf(value: YamlNode, field: string): SeriesLeafState {
  const record = asMap(value, field);
  return {
    phase: asIssuePhase(record.phase, `${field}.phase`),
    created: asString(record.created, `${field}.created`),
    ...(record.phases === undefined ? {} : { phases: parseIssuePhaseDepth(record.phases, `${field}.phases`) }),
    ...(record.merge_candidate === undefined
      ? {}
      : {
          merge_candidate: parseMergeCandidateEvidence(record.merge_candidate, `${field}.merge_candidate`)
        })
  };
}

export function parseIssueState(raw: string, filePath = 'state.yaml'): IssueState {
  const record = loadYamlMap(raw, filePath);
  return {
    slug: asString(record.slug, `${filePath}.slug`),
    phase: asIssuePhase(record.phase, `${filePath}.phase`),
    created: asString(record.created, `${filePath}.created`),
    ...(record.seed_path === undefined ? {} : { seed_path: asString(record.seed_path, `${filePath}.seed_path`) }),
    ...(record.phases === undefined ? {} : { phases: parseIssuePhaseDepth(record.phases, `${filePath}.phases`) }),
    ...(record.merge_candidate === undefined
      ? {}
      : {
          merge_candidate: parseMergeCandidateEvidence(record.merge_candidate, `${filePath}.merge_candidate`)
        })
  };
}

export function parseGrounding(value: YamlNode, field: string): IssuesGrounding {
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

export function parseBroadcast(value: YamlNode, field: string): IssuesBroadcast {
  const record = asMap(value, field);
  const discord = asMap(record.discord, `${field}.discord`);
  const webhookEnv = asStringArray(discord.webhook_env, `${field}.discord.webhook_env`);
  if (webhookEnv.length === 0) {
    throw new Error(`Expected ${field}.discord.webhook_env to contain at least one environment variable name`);
  }
  return { discord: { webhook_env: webhookEnv } };
}

export function parseOrchestratorGates(value: YamlNode, field: string): IssuesOrchestratorGates {
  const record = asMap(value, field);
  assertExactKeys(
    record,
    ['park_after_scaffold', 'planning_synth', 'implementation_synth', 'implementation_rebuttal', 'merge'],
    field
  );
  return {
    ...(record.park_after_scaffold === undefined
      ? {}
      : {
          park_after_scaffold: asClosedString(record.park_after_scaffold, `${field}.park_after_scaffold`, [
            'operator'
          ] as const)
        }),
    ...(record.planning_synth === undefined
      ? {}
      : {
          planning_synth: asClosedString(record.planning_synth, `${field}.planning_synth`, ['operator'] as const)
        }),
    ...(record.implementation_synth === undefined
      ? {}
      : {
          implementation_synth: asClosedString(record.implementation_synth, `${field}.implementation_synth`, [
            'operator',
            'auto'
          ] as const)
        }),
    ...(record.implementation_rebuttal === undefined
      ? {}
      : {
          implementation_rebuttal: asClosedString(record.implementation_rebuttal, `${field}.implementation_rebuttal`, [
            'always',
            'auto'
          ] as const)
        }),
    ...(record.merge === undefined
      ? {}
      : {
          merge: asClosedString(record.merge, `${field}.merge`, ['operator-release', 'auto-drain'] as const)
        })
  };
}

export function parseStringRecord(value: YamlNode, field: string): Record<string, string> {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([key, entry]) => [key, asString(entry, `${field}.${key}`)]));
}

export function parseOrchestratorGrammar(value: YamlNode, field: string): Record<string, IssuesOrchestratorGrammar> {
  const record = asMap(value, field);
  return Object.fromEntries(
    Object.entries(record).map(([runtime, entry]) => {
      const grammar = asMap(entry, `${field}.${runtime}`);
      assertExactKeys(
        grammar,
        ['invocation', 'clear_command', 'model_command', 'effort_command'],
        `${field}.${runtime}`
      );
      const clearCommand = asString(grammar.clear_command, `${field}.${runtime}.clear_command`);
      // Pi renamed /clear to /new for *new sessions*: /new rotates the session file and
      // strands pair.yaml on a dead id, so it is never a legal clear command.
      if (runtime === 'pi' && clearCommand === '/new') {
        throw new Error(`Expected ${field}.${runtime}.clear_command to be /clear, not /new (rotates the pi session)`);
      }
      return [
        runtime,
        {
          invocation: asString(grammar.invocation, `${field}.${runtime}.invocation`),
          clear_command: clearCommand,
          ...(grammar.model_command === undefined
            ? {}
            : { model_command: asString(grammar.model_command, `${field}.${runtime}.model_command`) }),
          ...(grammar.effort_command === undefined
            ? {}
            : { effort_command: asString(grammar.effort_command, `${field}.${runtime}.effort_command`) })
        }
      ];
    })
  );
}

function parseOrchestratorSlot(value: YamlNode, field: string): IssuesOrchestratorSlot {
  const record = asMap(value, field);
  assertExactKeys(record, ['runtime', 'model'], field);
  return {
    runtime: asClosedString(record.runtime, `${field}.runtime`, ['claude', 'pi'] as const),
    ...(record.model === undefined ? {} : { model: asString(record.model, `${field}.model`) })
  };
}

export function parseOrchestratorSlots(value: YamlNode, field: string): IssuesOrchestratorSlots {
  const record = asMap(value, field);
  assertExactKeys(record, ['a', 'b'], field);
  return {
    a: parseOrchestratorSlot(record.a, `${field}.a`),
    b: parseOrchestratorSlot(record.b, `${field}.b`)
  };
}

export function parseContextCeiling(value: YamlNode, field: string): Record<string, number | 'auto'> {
  const record = asMap(value, field);
  return Object.fromEntries(
    Object.entries(record).map(([runtime, ceiling]) => [
      runtime,
      ceiling === 'auto' ? ('auto' as const) : asPositiveInteger(ceiling, `${field}.${runtime}`)
    ])
  );
}

export function parseCheckpointContextThreshold(
  value: YamlNode,
  field: string
): IssuesOrchestratorCheckpointContextThreshold {
  const record = asMap(value, field);
  assertExactKeys(record, ['claude'], field);
  // Absolute token count, independent of the model's native context window.
  return {
    claude: asPositiveInteger(record.claude, `${field}.claude`)
  };
}

export function parseContextPolicy(value: YamlNode, field: string): OrchestratorContextPolicy {
  return asClosedString(value, field, ORCHESTRATOR_CONTEXT_POLICIES);
}

export function parseOrchestratorEscalation(value: YamlNode, field: string): IssuesOrchestratorEscalation {
  const record = asMap(value, field);
  assertExactKeys(record, ['hold_minutes', 'repeat_minutes'], field);
  return {
    hold_minutes: asPositiveInteger(record.hold_minutes, `${field}.hold_minutes`),
    repeat_minutes: asPositiveInteger(record.repeat_minutes, `${field}.repeat_minutes`)
  };
}

export function parsePhaseDepth(value: YamlNode, field: string): OrchestratorPhaseDepth {
  return asClosedString(value, field, ORCHESTRATOR_PHASE_DEPTHS);
}

export function parseRebuttalRounds(value: YamlNode, field: string): OrchestratorRebuttalRounds {
  if (value === 1 || value === 2 || value === 'auto') return value;
  throw new Error(`Expected ${field} to be one of 1, 2, auto`);
}

export function parseOrchestrator(value: YamlNode, field = 'orchestrator'): IssuesOrchestrator {
  const record = asMap(value, field);
  assertExactKeys(
    record,
    [
      'enabled',
      'rebuttal_rounds',
      'phases',
      'gates',
      'prompts',
      'grammar',
      'slots',
      'steps',
      'model_classes',
      'model_routing',
      'issue_master_context_threshold',
      'checkpoint_context_threshold',
      'context_ceiling',
      'context_policy',
      'c_fix_loop_cap',
      'escalation'
    ],
    field
  );
  const enabled = record.enabled === undefined ? undefined : asBoolean(record.enabled, `${field}.enabled`);
  const gates = record.gates === undefined ? undefined : parseOrchestratorGates(record.gates, `${field}.gates`);
  // Absolute token count, independent of the model's native context window.
  const issueMasterContextThreshold = asPositiveInteger(
    record.issue_master_context_threshold,
    `${field}.issue_master_context_threshold`
  );
  const checkpointContextThreshold = parseCheckpointContextThreshold(
    record.checkpoint_context_threshold,
    `${field}.checkpoint_context_threshold`
  );
  if (enabled === true && gates?.merge === undefined) {
    throw new Error(`Expected ${field}.gates.merge when ${field}.enabled is true; add merge: operator-release`);
  }
  const optional = parseOptionalOrchestratorFields(record, field, enabled, gates);
  assertModelClassConfiguration(optional, field);
  return {
    ...optional,
    issue_master_context_threshold: issueMasterContextThreshold,
    checkpoint_context_threshold: checkpointContextThreshold,
    ...(record.context_ceiling === undefined
      ? {}
      : { context_ceiling: parseContextCeiling(record.context_ceiling, `${field}.context_ceiling`) }),
    ...(record.c_fix_loop_cap === undefined
      ? {}
      : { c_fix_loop_cap: asPositiveInteger(record.c_fix_loop_cap, `${field}.c_fix_loop_cap`) }),
    ...(record.escalation === undefined
      ? {}
      : { escalation: parseOrchestratorEscalation(record.escalation, `${field}.escalation`) })
  };
}

function parseOptionalOrchestratorFields(
  record: YamlMap,
  field: string,
  enabled: boolean | undefined,
  gates: IssuesOrchestratorGates | undefined
): Partial<IssuesOrchestrator> {
  return {
    ...(enabled === undefined ? {} : { enabled }),
    ...(record.rebuttal_rounds === undefined
      ? {}
      : { rebuttal_rounds: parseRebuttalRounds(record.rebuttal_rounds, `${field}.rebuttal_rounds`) }),
    ...(record.phases === undefined ? {} : { phases: parsePhaseDepth(record.phases, `${field}.phases`) }),
    ...(gates === undefined ? {} : { gates }),
    ...(record.prompts === undefined ? {} : { prompts: parseStringRecord(record.prompts, `${field}.prompts`) }),
    ...(record.grammar === undefined ? {} : { grammar: parseOrchestratorGrammar(record.grammar, `${field}.grammar`) }),
    ...(record.slots === undefined ? {} : { slots: parseOrchestratorSlots(record.slots, `${field}.slots`) }),
    ...parseModelClassFields(record, field),
    ...(record.context_policy === undefined
      ? {}
      : { context_policy: parseContextPolicy(record.context_policy, `${field}.context_policy`) })
  };
}

export function parseSeriesState(raw: string, filePath = 'state.yaml'): SeriesState {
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

export function parseIssuesConfig(raw: string, filePath = 'config.yaml'): IssuesConfig {
  const record = loadYamlMap(raw, filePath);
  return {
    issues_root: asString(record.issues_root, `${filePath}.issues_root`),
    scripts_dir: asString(record.scripts_dir, `${filePath}.scripts_dir`),
    worktree_root: asString(record.worktree_root, `${filePath}.worktree_root`),
    branch_prefix: asString(record.branch_prefix, `${filePath}.branch_prefix`),
    grounding: parseGrounding(record.grounding, `${filePath}.grounding`),
    ...(record.broadcast === undefined ? {} : { broadcast: parseBroadcast(record.broadcast, `${filePath}.broadcast`) }),
    ...(record.orchestrator === undefined
      ? {}
      : { orchestrator: parseOrchestrator(record.orchestrator, `${filePath}.orchestrator`) })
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

export function readConfig(execRoot: string): IssuesConfig {
  const configPath = path.join(execRoot, 'issues', 'config.yaml');
  return parseIssuesConfig(fs.readFileSync(configPath, 'utf8'), 'issues/config.yaml');
}

export function activeIssuesRoot(config: IssuesConfig): string {
  return path.join(config.issues_root, 'open');
}

export function issueDir(config: IssuesConfig, slug: string): string {
  return path.join(activeIssuesRoot(config), slug);
}

export function seriesDir(config: IssuesConfig, series: string): string {
  return path.join(activeIssuesRoot(config), series);
}

export function formatYaml(value: YamlMap): string {
  return yaml.dump(value, { lineWidth: -1, noRefs: true }).replace(/\r\n/g, '\n');
}

export function writeYaml(filePath: string, value: YamlMap): void {
  fs.writeFileSync(filePath, formatYaml(value), 'utf8');
}

export function seriesStateToYamlMap(seriesState: SeriesState): YamlMap {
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
          ...(leafState.phases === undefined ? {} : { phases: leafState.phases }),
          ...mergeCandidateYamlField(leafState.merge_candidate)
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
    const artifactMatch = /`(.+?)`/.exec(cells[3]);
    if (artifactMatch === null) throw new Error(`Expected artifact path in ${filePath}: ${line}`);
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
