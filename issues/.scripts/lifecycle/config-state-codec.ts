#!/usr/bin/env bun

import { createHash } from 'node:crypto';
import * as fs from 'fs';
import * as yaml from 'js-yaml';
import * as path from 'path';
import type * as LifecycleModel from './lifecycle-model';
import { ISSUE_PHASE_DEPTHS, ORCHESTRATOR_CONTEXT_POLICIES, ORCHESTRATOR_PHASE_DEPTHS } from './lifecycle-model';
import { issuePostureYamlFields, parseHouseRuleFields, parseIssuePosture } from './creation-gate-policy';
import { parseModelRoleFields } from './model-role-codec';
import { parseQuality } from './quality-config-codec';
import { assertModelRoleConfiguration } from './model-role-validation';
import { parseOptionalOrchestratorDrill } from './orchestrator-drill-codec';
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

// Every gate is the same shape — absent, or one of a closed list — so the value set is the only thing
// stated per key. `planning_synth` reads `auto` when absent (W3); the parser records only what the
// file says, and the default lives with the consumer that derives the successor.
const ORCHESTRATOR_GATE_VALUES = {
  park_after_scaffold: ['operator'],
  planning_synth: ['operator', 'auto'],
  implementation_synth: ['operator', 'auto'],
  implementation_rebuttal: ['always', 'auto'],
  merge: ['operator-release', 'auto-drain']
} as const satisfies {
  [Key in keyof LifecycleModel.IssuesOrchestratorGates]-?: readonly NonNullable<
    LifecycleModel.IssuesOrchestratorGates[Key]
  >[];
};

type OrchestratorGateKey = keyof typeof ORCHESTRATOR_GATE_VALUES;

const ORCHESTRATOR_GATE_KEYS = Object.keys(ORCHESTRATOR_GATE_VALUES) as OrchestratorGateKey[];

function parseOrchestratorGate<Key extends OrchestratorGateKey>(
  record: YamlMap,
  key: Key,
  field: string
): Pick<LifecycleModel.IssuesOrchestratorGates, Key> {
  const gate =
    record[key] === undefined
      ? {}
      : { [key]: asClosedString(record[key], `${field}.${key}`, ORCHESTRATOR_GATE_VALUES[key]) };
  return gate as Pick<LifecycleModel.IssuesOrchestratorGates, Key>;
}

export function parseOrchestratorGates(value: YamlNode, field: string): LifecycleModel.IssuesOrchestratorGates {
  const record = asMap(value, field);
  assertExactKeys(record, ORCHESTRATOR_GATE_KEYS, field);
  return {
    ...parseOrchestratorGate(record, 'park_after_scaffold', field),
    ...parseOrchestratorGate(record, 'planning_synth', field),
    ...parseOrchestratorGate(record, 'implementation_synth', field),
    ...parseOrchestratorGate(record, 'implementation_rebuttal', field),
    ...parseOrchestratorGate(record, 'merge', field)
  };
}

export function parseStringRecord(value: YamlNode, field: string): Record<string, string> {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([key, entry]) => [key, asString(entry, `${field}.${key}`)]));
}

export function parseOrchestratorGrammar(
  value: YamlNode,
  field: string
): Record<string, LifecycleModel.IssuesOrchestratorGrammar> {
  const record = asMap(value, field);
  return Object.fromEntries(
    Object.entries(record).map(([runtime, entry]) => {
      const grammar = asMap(entry, `${field}.${runtime}`);
      assertExactKeys(
        grammar,
        ['invocation', 'clear_command', 'model_command', 'effort_command', 'model_flag', 'effort_flag'],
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
            : { effort_command: asString(grammar.effort_command, `${field}.${runtime}.effort_command`) }),
          ...(grammar.model_flag === undefined
            ? {}
            : { model_flag: asString(grammar.model_flag, `${field}.${runtime}.model_flag`) }),
          ...(grammar.effort_flag === undefined
            ? {}
            : { effort_flag: asString(grammar.effort_flag, `${field}.${runtime}.effort_flag`) })
        }
      ];
    })
  );
}

function parseOrchestratorSlot(value: YamlNode, field: string): LifecycleModel.IssuesOrchestratorSlot {
  const record = asMap(value, field);
  assertExactKeys(record, ['runtime'], field);
  return { runtime: asClosedString(record.runtime, `${field}.runtime`, ['claude', 'pi'] as const) };
}

export function parseOrchestratorSlots(value: YamlNode, field: string): LifecycleModel.IssuesOrchestratorSlots {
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
): LifecycleModel.IssuesOrchestratorCheckpointContextThreshold {
  const record = asMap(value, field);
  assertExactKeys(record, ['claude'], field);
  // Absolute token count, independent of the model's native context window.
  return {
    claude: asPositiveInteger(record.claude, `${field}.claude`)
  };
}

export function parseContextPolicy(value: YamlNode, field: string): LifecycleModel.OrchestratorContextPolicy {
  return asClosedString(value, field, ORCHESTRATOR_CONTEXT_POLICIES);
}

export function parseOrchestratorEscalation(
  value: YamlNode,
  field: string
): LifecycleModel.IssuesOrchestratorEscalation {
  const record = asMap(value, field);
  assertExactKeys(record, ['hold_minutes', 'repeat_minutes'], field);
  return {
    hold_minutes: asPositiveInteger(record.hold_minutes, `${field}.hold_minutes`),
    repeat_minutes: asPositiveInteger(record.repeat_minutes, `${field}.repeat_minutes`)
  };
}

export function parseOrchestratorBoardPush(value: YamlNode, field: string): LifecycleModel.IssuesOrchestratorBoardPush {
  const record = asMap(value, field);
  const keys = 'threshold age_floor_minutes phase_weight next_step_weight slot_weight queue_weight'.split(' ');
  assertExactKeys(record, keys, field);
  return Object.fromEntries(
    Object.entries(record).map(([key, value]) => [key, asPositiveInteger(value, `${field}.${key}`)])
  );
}

export function parsePhaseDepth(value: YamlNode, field: string): LifecycleModel.OrchestratorPhaseDepth {
  return asClosedString(value, field, ORCHESTRATOR_PHASE_DEPTHS);
}

export function parseRebuttalRounds(value: YamlNode, field: string): LifecycleModel.OrchestratorRebuttalRounds {
  if (value === 1 || value === 2 || value === 'auto') return value;
  throw new Error(`Expected ${field} to be one of 1, 2, auto`);
}

// The exact key list, written as one string for the same reason `board_push` is: a closed vocabulary
// reads as a vocabulary, and a key added here is one edit rather than a line in a column.
const ORCHESTRATOR_KEYS =
  'enabled drill house_rules rebuttal_rounds phases gates prompts grammar slots steps model_roles model_escalation model_routing issue_master_context_threshold checkpoint_context_threshold context_ceiling context_policy c_fix_loop_cap escalation board_push'.split(
    ' '
  );

export function parseOrchestrator(value: YamlNode, field = 'orchestrator'): LifecycleModel.IssuesOrchestrator {
  const record = asMap(value, field);
  assertExactKeys(record, ORCHESTRATOR_KEYS, field);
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
  const optional = parseOptionalOrchestratorFields(record, field, enabled, gates);
  assertEnabledOrchestratorRequirements(enabled, gates, optional.prompts, field);
  assertModelRoleConfiguration(optional, field);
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
  gates: LifecycleModel.IssuesOrchestratorGates | undefined
): Partial<LifecycleModel.IssuesOrchestrator> {
  return {
    ...(enabled === undefined ? {} : { enabled }),
    ...(record.rebuttal_rounds === undefined
      ? {}
      : { rebuttal_rounds: parseRebuttalRounds(record.rebuttal_rounds, `${field}.rebuttal_rounds`) }),
    ...(record.phases === undefined ? {} : { phases: parsePhaseDepth(record.phases, `${field}.phases`) }),
    ...parseOptionalOrchestratorDrill(record, field),
    ...parseHouseRuleFields(record, field),
    ...(gates === undefined ? {} : { gates }),
    ...(record.prompts === undefined ? {} : { prompts: parseStringRecord(record.prompts, `${field}.prompts`) }),
    ...(record.grammar === undefined ? {} : { grammar: parseOrchestratorGrammar(record.grammar, `${field}.grammar`) }),
    ...(record.slots === undefined ? {} : { slots: parseOrchestratorSlots(record.slots, `${field}.slots`) }),
    ...parseModelRoleFields(record, field),
    ...(record.context_policy === undefined
      ? {}
      : { context_policy: parseContextPolicy(record.context_policy, `${field}.context_policy`) }),
    ...(record.board_push === undefined
      ? {}
      : { board_push: parseOrchestratorBoardPush(record.board_push, `${field}.board_push`) })
  };
}

function assertEnabledOrchestratorRequirements(
  enabled: boolean | undefined,
  gates: LifecycleModel.IssuesOrchestratorGates | undefined,
  prompts: Readonly<Record<string, string>> | undefined,
  field: string
): void {
  if (enabled === true && gates?.merge === undefined)
    throw new Error(`Expected ${field}.gates.merge when ${field}.enabled is true; add merge: operator-release`);
  if (enabled === true && prompts?.seed_import === undefined)
    throw new Error(`Expected ${field}.prompts.seed_import when ${field}.enabled is true`);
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
    grounding: parseGrounding(record.grounding, `${filePath}.grounding`),
    ...(record.quality === undefined ? {} : { quality: parseQuality(record.quality, `${filePath}.quality`) }),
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

export function readConfig(execRoot: string): LifecycleModel.IssuesConfig {
  const configPath = path.join(execRoot, 'issues', 'config.yaml');
  return parseIssuesConfig(fs.readFileSync(configPath, 'utf8'), 'issues/config.yaml');
}

export function activeIssuesRoot(config: LifecycleModel.IssuesConfig): string {
  return path.join(config.issues_root, 'open');
}

export function issueDir(config: LifecycleModel.IssuesConfig, slug: string): string {
  return path.join(activeIssuesRoot(config), slug);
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
