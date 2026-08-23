#!/usr/bin/env bun

import type { IssuesOrchestrator, ModelRole } from '../lifecycle';
import { CHILD_MODEL_SEATS, implementerStepRemit } from '../lifecycle';
import type { TemplatePlaceholder } from './command-boundaries';
import {
  BoundaryParseError,
  GRAMMAR_SWITCH_PLACEHOLDERS,
  RECOVERY_TEMPLATE_PLACEHOLDERS,
  TEMPLATE_PLACEHOLDERS,
  asArray,
  asNumber,
  asObject,
  asString,
  optional,
  parseJson,
  refuse,
  required
} from './command-boundaries';
import type { ActionSpec, ConfiguredPromptKey, SemanticPromptKey } from './diagnostics-boundaries';
import {
  BOOTSTRAP_ACTION_SPEC,
  MERGE_LANE_PROMPT_KEYS,
  RECOVERY_ACTION_SPECS,
  RECOVERY_PROMPT_DEFAULTS
} from './diagnostics-boundaries';
import type { SemanticExecutionPolicy } from '../lifecycle/execution-policy';
import {
  renderExecutionPolicyBlock,
  renderExecutionPolicyScopeNote,
  resolveExecutionPolicy
} from '../lifecycle/execution-policy';
import type { JsonObject, RuntimeKind, Slot } from './driver-model';
import {
  IMPLEMENTATION_SYNTHESIS_AUTHORIZATION,
  RETIRED_MERGE_RELEASE_AUTHORIZATION,
  PARK_RELEASE_FORM,
  PLANNING_SYNTHESIS_AUTHORIZATION
} from './driver-model';
import type { ActionClass, DriveAction } from './reducer-model';
import type { ModelDispatch } from './model-routing';
import { ACTION_CLASSIFICATION, ACTION_SPECS } from './reducer-model';
import { configuredPromptPlaceholders, requiredSemanticKeys, templateTokens } from './reducer-policy';

function assertActionPromptMappings(knownKeys: readonly SemanticPromptKey[]): void {
  const mappedKeys = new Set<SemanticPromptKey>([
    ...Object.values(ACTION_CLASSIFICATION)
      .filter((entry): entry is Extract<ActionClass, { kind: 'driveable' }> => entry.kind === 'driveable')
      .map((entry) => entry.semanticKey),
    'implementation_approve'
  ]);
  const unmapped = knownKeys.filter((key) => !mappedKeys.has(key) || ACTION_SPECS[key].semanticKey !== key);
  if (unmapped.length > 0)
    throw new BoundaryParseError('templates', 'ACTION_SPECS', `unmapped action(s): ${unmapped.join(', ')}`);
}

function configurablePromptKeys(knownKeys: readonly SemanticPromptKey[]): readonly ConfiguredPromptKey[] {
  return [
    'seed_import',
    ...knownKeys.filter(
      (key): key is Exclude<SemanticPromptKey, 'implementation_approve'> => key !== 'implementation_approve'
    ),
    ...Object.values(RECOVERY_ACTION_SPECS).map((spec) => spec.semanticKey),
    ...MERGE_LANE_PROMPT_KEYS
  ];
}

function validateConfiguredPrompt(key: string, template: string): void {
  const unknownPlaceholders = templateTokens(template).filter(
    (token) => !configuredPromptPlaceholders(key).includes(token)
  );
  if (unknownPlaceholders.length > 0)
    throw new BoundaryParseError(
      'templates',
      `orchestrator.prompts.${key}`,
      `unresolved placeholder(s): ${unknownPlaceholders.join(', ')}`
    );
  const forbidden = [PLANNING_SYNTHESIS_AUTHORIZATION, RETIRED_MERGE_RELEASE_AUTHORIZATION, PARK_RELEASE_FORM].find(
    (value) => template.includes(value)
  );
  if (forbidden !== undefined)
    throw new BoundaryParseError(
      'templates',
      `orchestrator.prompts.${key}`,
      `forbidden operator-owned text ${JSON.stringify(forbidden)}`
    );
  if (template.includes(IMPLEMENTATION_SYNTHESIS_AUTHORIZATION))
    throw new BoundaryParseError(
      'templates',
      `orchestrator.prompts.${key}`,
      'implementation authorization is code-owned and cannot be configured'
    );
}

function validateGrammarValue(runtime: string, field: string, value: string): void {
  const unknownPlaceholders = templateTokens(value).filter(
    (token) => !TEMPLATE_PLACEHOLDERS.includes(token as TemplatePlaceholder)
  );
  if (unknownPlaceholders.length > 0)
    throw new BoundaryParseError(
      'templates',
      `orchestrator.grammar.${runtime}.${field}`,
      `unresolved placeholder(s): ${unknownPlaceholders.join(', ')}`
    );
  const forbidden = [
    PLANNING_SYNTHESIS_AUTHORIZATION,
    IMPLEMENTATION_SYNTHESIS_AUTHORIZATION,
    RETIRED_MERGE_RELEASE_AUTHORIZATION,
    PARK_RELEASE_FORM
  ].find((candidate) => value.includes(candidate));
  if (forbidden !== undefined)
    throw new BoundaryParseError(
      'templates',
      `orchestrator.grammar.${runtime}.${field}`,
      `forbidden authorization or release text ${JSON.stringify(forbidden)}`
    );
}

function validateRuntimeGrammar(runtime: string, grammar: NonNullable<IssuesOrchestrator['grammar']>[string]): void {
  validateGrammarValue(runtime, 'invocation', grammar.invocation);
  validateGrammarValue(runtime, 'clear_command', grammar.clear_command);
  if (!templateTokens(grammar.invocation).includes('skill'))
    throw new BoundaryParseError(
      'templates',
      `orchestrator.grammar.${runtime}.invocation`,
      'missing required placeholder skill'
    );
  validateSwitchGrammar(runtime, 'model_command', grammar.model_command);
  validateSwitchGrammar(runtime, 'effort_command', grammar.effort_command);
}

// A switch command that does not carry its one value would put every step on the same model, which
// the tier rollout would then read as evidence that routing changed nothing.
function validateSwitchGrammar(
  runtime: string,
  field: keyof typeof GRAMMAR_SWITCH_PLACEHOLDERS,
  value: string | undefined
): void {
  if (value === undefined) return;
  const required = GRAMMAR_SWITCH_PLACEHOLDERS[field];
  const unknown = templateTokens(value).filter((token) => token !== required);
  if (unknown.length > 0)
    throw new BoundaryParseError(
      'templates',
      `orchestrator.grammar.${runtime}.${field}`,
      `unresolved placeholder(s): ${unknown.join(', ')}`
    );
  if (!templateTokens(value).includes(required))
    throw new BoundaryParseError(
      'templates',
      `orchestrator.grammar.${runtime}.${field}`,
      `missing required placeholder ${required}`
    );
}

export function validateTemplates(config: IssuesOrchestrator): void {
  const prompts = config.prompts ?? {};
  const knownKeys = Object.keys(ACTION_SPECS) as SemanticPromptKey[];
  assertActionPromptMappings(knownKeys);
  if (Object.hasOwn(prompts, 'implementation_approve'))
    throw new BoundaryParseError(
      'templates',
      'orchestrator.prompts.implementation_approve',
      'is code-owned and cannot be configured'
    );
  const configurableKeys = configurablePromptKeys(knownKeys);
  const unknownKeys = Object.keys(prompts).filter((key) => !configurableKeys.includes(key as ConfiguredPromptKey));
  if (unknownKeys.length > 0)
    throw new BoundaryParseError(
      'templates',
      'orchestrator.prompts',
      `unknown semantic key(s): ${unknownKeys.join(', ')}`
    );
  Object.entries(prompts).forEach(([key, template]) => validateConfiguredPrompt(key, template));
  Object.entries(config.grammar ?? {}).forEach(([runtime, grammar]) => validateRuntimeGrammar(runtime, grammar));
}

export const SLOT_AWARE_SKILLS: readonly ActionSpec['skill'][] = ['consult-issue', 'check-issue'];

export function slotAwareStandardKeys(): readonly Exclude<SemanticPromptKey, 'implementation_approve'>[] {
  return requiredSemanticKeys().filter((key) => SLOT_AWARE_SKILLS.includes(ACTION_SPECS[key].skill));
}

export function slotAwareSemanticKeys(config: IssuesOrchestrator): readonly ConfiguredPromptKey[] {
  const standard = slotAwareStandardKeys();
  const overriddenRecovery = Object.values(RECOVERY_ACTION_SPECS)
    .map((spec) => spec.semanticKey)
    .filter((key) => config.prompts?.[key] !== undefined);
  return ['seed_import', ...standard, ...overriddenRecovery];
}

export function slotGrammarOffenders(config: IssuesOrchestrator, runtime: string): readonly ConfiguredPromptKey[] {
  const invocation = config.grammar?.[runtime]?.invocation;
  const invocationCarriesSlot = invocation !== undefined && templateTokens(invocation).includes('slot');
  return slotAwareSemanticKeys(config).filter((key) => {
    const template = config.prompts?.[key];
    if (template === undefined) return false;
    const tokens = templateTokens(template);
    return !tokens.includes('slot') && !(tokens.includes('skill') && invocationCarriesSlot);
  });
}

export interface TemplateValues {
  skill: string;
  phase_folder: string;
  slot: Slot;
  target_path: string;
  block_id: string;
}

export function renderTemplate(template: string, values: TemplateValues): string {
  const rendered = RECOVERY_TEMPLATE_PLACEHOLDERS.reduce(
    (current, placeholder) => current.replaceAll(`{${placeholder}}`, values[placeholder]),
    template
  );
  const unresolved = templateTokens(rendered);
  if (unresolved.length > 0)
    throw new BoundaryParseError('templates', 'rendered prompt', `unresolved placeholder(s): ${unresolved.join(', ')}`);
  return rendered;
}

// `targetRoot` is the dispatched target's issue root as a repository-relative path — what the pass
// opens. Callers hand it in rather than deriving it here: the driver has it on the resolved run
// status, the issue-master on the published `pairRoot`, and both are the same directory.
export function renderActionPrompt(
  action: DriveAction,
  template: string,
  invocation: string,
  targetRoot: string
): string {
  const spec =
    action.kind === 'standard'
      ? ACTION_SPECS[action.semanticKey]
      : { skill: 'consult-issue' as const, phaseFolder: action.phaseFolder };
  const skillInvocation = renderTemplate(invocation, {
    skill: spec.skill,
    phase_folder: spec.phaseFolder,
    slot: action.slot,
    target_path: targetRoot,
    block_id: action.kind === 'recovery' ? action.blockId : ''
  });
  return renderTemplate(template, {
    skill: skillInvocation,
    phase_folder: spec.phaseFolder,
    slot: action.slot,
    target_path: targetRoot,
    block_id: action.kind === 'recovery' ? action.blockId : ''
  });
}

export function renderBootstrapPrompt(
  runtime: RuntimeKind,
  config: Pick<IssuesOrchestrator, 'grammar' | 'prompts'>,
  seedPath: string
): string {
  const invocation = config.grammar?.[runtime]?.invocation;
  if (invocation === undefined)
    refuse('grammar-missing', `Missing invocation grammar for runtime ${runtime}`, { slot: 'a' });
  const template = config.prompts?.seed_import;
  if (template === undefined)
    throw new BoundaryParseError(
      'templates',
      'orchestrator.prompts.seed_import',
      'required when orchestration is enabled'
    );
  const values: TemplateValues = {
    skill: renderTemplate(invocation, {
      skill: BOOTSTRAP_ACTION_SPEC.skill,
      phase_folder: '',
      slot: BOOTSTRAP_ACTION_SPEC.owner,
      target_path: seedPath,
      block_id: ''
    }),
    phase_folder: '',
    slot: BOOTSTRAP_ACTION_SPEC.owner,
    target_path: seedPath,
    block_id: ''
  };
  return `${renderTemplate(template, values)}\n\n${renderExecutionPolicyBlock(resolveExecutionPolicy('seed_import'))}`;
}

export const STANDARD_PROMPT_DEFAULTS: Readonly<Record<Exclude<SemanticPromptKey, 'implementation_approve'>, string>> =
  {
    unified_position: '{skill} {target_path} slot {slot}',
    unified_rebuttal: '{skill} {target_path} slot {slot}',
    unified_escalation_classify: '{skill} {target_path} slot {slot}',
    unified_align: '{skill} {target_path} slot {slot}',
    unified_synthesize: '{skill} {target_path} slot {slot}',
    planning_position: '{skill} {target_path} slot {slot}',
    planning_align: '{skill} {target_path} slot {slot}',
    planning_rebuttal_round1: '{skill} {target_path} slot {slot}',
    planning_rebuttal_round2_classify: '{skill} {target_path} slot {slot}',
    planning_rebuttal_round2: '{skill} {target_path} slot {slot}',
    planning_synthesize: '{skill} {target_path} slot {slot}',
    implementation_position: '{skill} {target_path} slot {slot}',
    implementation_rebuttal_round1_classify: '{skill} {target_path} slot {slot}',
    implementation_rebuttal_round1: '{skill} {target_path} slot {slot}',
    implementation_rebuttal_round2_classify: '{skill} {target_path} slot {slot}',
    implementation_rebuttal_round2: '{skill} {target_path} slot {slot}',
    implementation_synthesize: '{skill} {target_path} slot {slot}',
    fidelity_audit: '{skill} {target_path} slot {slot}',
    fidelity_repair: '{skill} {target_path} slot {slot}',
    implementation_execute: '{skill} {target_path}',
    check_review: '{skill} {target_path} slot {slot}',
    repair_execute: '{skill} {target_path}'
  };

const PROMPT_DEFAULTS: Readonly<Record<Exclude<DriveAction['semanticKey'], 'implementation_approve'>, string>> = {
  ...STANDARD_PROMPT_DEFAULTS,
  ...RECOVERY_PROMPT_DEFAULTS
};

function dispatchTemplate(
  semanticKey: Exclude<DriveAction['semanticKey'], 'implementation_approve'>,
  prompts: IssuesOrchestrator['prompts']
): string {
  return prompts?.[semanticKey] ?? PROMPT_DEFAULTS[semanticKey];
}

// `implementation_approve` is the one dispatched key with no configurable prompt and no execution
// policy row: it is the operator-owned authorization sentence, returned verbatim before any of the
// configured rendering runs. Every other dispatched action resolves to a configured key.
export function configuredPromptKey(action: DriveAction): ConfiguredPromptKey | undefined {
  if (action.kind === 'recovery') return action.semanticKey;
  return action.semanticKey === 'implementation_approve' ? undefined : action.semanticKey;
}

export function dispatchExecutionPolicy(action: DriveAction): SemanticExecutionPolicy | undefined {
  const key = configuredPromptKey(action);
  return key === undefined ? undefined : resolveExecutionPolicy(key);
}

// The policy rides at the end of the prompt so the prompt head — the identity every delivery and
// settle observation matches on — stays the template's own first line. Only the implementation
// dispatch carries the packet-lane scope note.
function attachExecutionPolicy(prompt: string, action: DriveAction): string {
  const key = configuredPromptKey(action);
  if (key === undefined)
    throw new BoundaryParseError('templates', `${action.semanticKey}`, 'has no execution policy row');
  const policy = resolveExecutionPolicy(key);
  const scopeNote = renderExecutionPolicyScopeNote(key);
  return scopeNote === undefined
    ? `${prompt}\n\n${renderExecutionPolicyBlock(policy)}`
    : `${prompt}\n\n${renderExecutionPolicyBlock(policy)}\n${scopeNote}`;
}

// A step actually routed to the implementer role carries its narrow remit into the prompt, so the
// cheap model can never be handed a whole-role task by omission. The block rides after the execution
// policy, behind the same stable-prefix rule, and is absent whenever the step is not implementer —
// which is every dispatch under the default `shadow` tier, and every render done for comparison
// rather than for submission.
export function attachImplementerRemit(prompt: string, action: DriveAction, modelRole: ModelRole | undefined): string {
  const key = configuredPromptKey(action);
  if (modelRole !== 'implementer' || key === undefined) return prompt;
  return `${prompt}\nmodel-role ${JSON.stringify({ role: modelRole, remit: implementerStepRemit(key) })}`;
}

// A judge or consultant step keeps its host on the implementer seat (operator ruling 2026-08-21):
// the role's model binding belongs to the subagent that performs the role's judgment, so it rides
// into the prompt for the child spawn instead of flipping the dispatching host. Rides behind the
// same stable-prefix rule as the other trailing blocks.
export function attachSubagentSeat(prompt: string, dispatch: ModelDispatch | undefined): string {
  if (dispatch === undefined || dispatch.kind !== 'routed' || dispatch.resolved.modelRole === 'implementer')
    return prompt;
  const seat = { role: dispatch.resolved.modelRole, model: dispatch.model, effort: dispatch.effort };
  return `${prompt}\nsubagent-seat ${JSON.stringify(seat)} — spawn this step's ${dispatch.resolved.modelRole} subagent on this model and effort; this host stays on its implementer model.`;
}

// The optional cheap child seats ride into the prompt only where children can exist: a routed
// dispatch of a step with a child budget, on a runtime whose configuration binds at least one seat.
// Absent bindings change nothing — the children ride their step's seat, today's behavior — and pane
// dispatch, the promotion ladder, and merge mechanics never read these. Rides behind the same
// stable-prefix rule as the other trailing blocks.
export interface ChildSeatSpawn {
  runtime: RuntimeKind;
  config: Pick<IssuesOrchestrator, 'model_roles'>;
  routed: boolean;
}

export function attachChildSeats(prompt: string, action: DriveAction, spawn: ChildSeatSpawn): string {
  const key = configuredPromptKey(action);
  if (!spawn.routed || key === undefined || resolveExecutionPolicy(key).maxChildren === 0) return prompt;
  const mapping = spawn.config.model_roles?.[spawn.runtime];
  if (mapping === undefined) return prompt;
  const seats = Object.fromEntries(
    CHILD_MODEL_SEATS.filter((seat) => mapping[seat] !== undefined).map((seat) => [seat, mapping[seat]])
  );
  if (Object.keys(seats).length === 0) return prompt;
  return `${prompt}\nsubagent-cheap-seats ${JSON.stringify(seats)} — spawn the docs-freshness lens child (docs_lens), the bounded delta verifier (delta_verifier), and seed-filing/format-repair children (utility) on these seats; every other child keeps the step's seat; merge mechanics never route here.`;
}

export function renderDispatchPrompt(
  action: DriveAction,
  runtime: RuntimeKind,
  config: Pick<IssuesOrchestrator, 'grammar' | 'prompts'>,
  targetRoot: string
): string {
  if (action.semanticKey === 'implementation_approve') return IMPLEMENTATION_SYNTHESIS_AUTHORIZATION;
  const template = dispatchTemplate(action.semanticKey, config.prompts);
  const invocation = config.grammar?.[runtime]?.invocation;
  if (invocation === undefined)
    refuse('grammar-missing', `Missing invocation grammar for runtime ${runtime}`, { slot: action.slot });
  return attachExecutionPolicy(renderActionPrompt(action, template, invocation, targetRoot), action);
}

// Per-component split of the latest assistant usage record. Only adapters that report the split
// populate it; `tokens` stays the single cross-runtime context measure the ceiling policy uses.
export interface TranscriptUsageBreakdown {
  inputTokens: number;
  cacheReadTokens: number;
  cacheCreationTokens: number;
  outputTokens?: number;
}

export interface TranscriptUsage {
  runtime: RuntimeKind;
  sessionId: string;
  sourcePath: string;
  model: string;
  tokens: number;
  breakdown?: TranscriptUsageBreakdown;
  // The session's dollar total so far, summed over every assistant turn the transcript records.
  // Cumulative rather than per-turn, because that is what a boundary difference can be taken of; it
  // stays absent for a runtime whose transcript prices nothing, never zero.
  cumulativeCostUsd?: number;
}

export interface TranscriptBaseline {
  sourcePath: string;
  recordCount: number;
}

export interface TranscriptUserTurn {
  sourcePath: string;
  userLine: number;
}

export type ParsedTranscriptRecord =
  { kind: 'user'; promptHead: string; sourceLine: number } | { kind: 'assistant'; sourceLine: number };

export interface TranscriptTimeline {
  runtime: RuntimeKind;
  sessionId: string;
  sourcePath: string;
  recordCount: number;
  latestUsage?: { model: string; tokens: number; breakdown?: TranscriptUsageBreakdown };
  // Absent where the runtime's transcript carries no cost at all, which is not the same as zero spend.
  cumulativeCostUsd?: number;
  records: readonly ParsedTranscriptRecord[];
}

export type TranscriptMatchResult<T> =
  | { kind: 'matched'; value: T }
  | { kind: 'no-match' }
  | { kind: 'abstain'; reason: 'missing' | 'rolled' | 'not-yet-flushed' };

export function parseJsonLines(raw: string, sourcePath: string): readonly JsonObject[] {
  return raw
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line, index) => asObject(parseJson(line, `${sourcePath}:${index + 1}`), `${sourcePath}:${index + 1}`));
}

export function finiteUsageNumber(record: JsonObject, key: string, field: string): number {
  const value = asNumber(required(record, key, field), `${field}.${key}`);
  if (value < 0) throw new BoundaryParseError('transcript', `${field}.${key}`, 'expected a non-negative number');
  return value;
}

export function transcriptRecordSessionId(record: JsonObject, field: string): string | undefined {
  const camel = optional(record, 'sessionId');
  if (camel !== undefined) return asString(camel, `${field}.sessionId`);
  const snake = optional(record, 'session_id');
  return snake === undefined ? undefined : asString(snake, `${field}.session_id`);
}

export function normalizedPromptHead(text: string): string {
  const first = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  return first ?? '';
}

export function localCommandInvocationText(text: string): string | undefined {
  const name = /<command-name>\s*([^<]+?)\s*<\/command-name>/.exec(text);
  if (name === null) return undefined;
  const args = /<command-args>([\s\S]*?)<\/command-args>/.exec(text);
  const argText = args?.[1].trim() ?? '';
  return argText.length === 0 ? name[1] : `${name[1]} ${argText}`;
}

export function promptHeadFromMessage(message: JsonObject, field: string): string | undefined {
  if (optional(message, 'role') !== 'user') return undefined;
  const content = required(message, 'content', field);
  const text =
    typeof content === 'string'
      ? content
      : asArray(content, `${field}.content`)
          .flatMap((entry, index): readonly string[] => {
            const item = asObject(entry, `${field}.content[${index}]`);
            return optional(item, 'type') === 'text'
              ? [asString(required(item, 'text', `${field}.content[${index}]`), `${field}.content[${index}].text`)]
              : [];
          })
          .join('\n');
  const head = normalizedPromptHead(localCommandInvocationText(text) ?? text);
  return head.length === 0 ? undefined : head;
}

export function parseClaudeTranscriptTimeline(raw: string, sessionId: string, sourcePath: string): TranscriptTimeline {
  const allRecords = parseJsonLines(raw, sourcePath);
  const sessionRecords = allRecords.filter(
    (record, index) => transcriptRecordSessionId(record, `${sourcePath}:${index + 1}`) === sessionId
  );
  if (sessionRecords.length === 0)
    throw new BoundaryParseError('transcript', sourcePath, `Claude transcript does not identify session ${sessionId}`);
  let latestUsage: TranscriptTimeline['latestUsage'];
  const records: ParsedTranscriptRecord[] = [];
  allRecords.forEach((record, index) => {
    const field = `${sourcePath}:${index + 1}`;
    if (transcriptRecordSessionId(record, field) !== sessionId) return;
    const type = optional(record, 'type');
    if (type === 'user') {
      const message = asObject(required(record, 'message', field), `${field}.message`);
      const promptHead = promptHeadFromMessage(message, `${field}.message`);
      if (promptHead !== undefined) records.push({ kind: 'user', promptHead, sourceLine: index + 1 });
      return;
    }
    if (type !== 'assistant') return;
    records.push({ kind: 'assistant', sourceLine: index + 1 });
    const message = asObject(required(record, 'message', field), `${field}.message`);
    const usage = asObject(required(message, 'usage', `${field}.message`), `${field}.message.usage`);
    const breakdown: TranscriptUsageBreakdown = {
      inputTokens: finiteUsageNumber(usage, 'input_tokens', `${field}.message.usage`),
      cacheReadTokens: finiteUsageNumber(usage, 'cache_read_input_tokens', `${field}.message.usage`),
      cacheCreationTokens: finiteUsageNumber(usage, 'cache_creation_input_tokens', `${field}.message.usage`),
      ...(optional(usage, 'output_tokens') === undefined
        ? {}
        : { outputTokens: finiteUsageNumber(usage, 'output_tokens', `${field}.message.usage`) })
    };
    latestUsage = {
      model: asString(required(message, 'model', `${field}.message`), `${field}.message.model`),
      tokens: breakdown.inputTokens + breakdown.cacheReadTokens + breakdown.cacheCreationTokens,
      breakdown
    };
  });
  return { runtime: 'claude', sessionId, sourcePath, recordCount: allRecords.length, latestUsage, records };
}
