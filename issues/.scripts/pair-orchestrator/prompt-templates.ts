#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import type { TemplatePlaceholder } from './command-boundaries';
import {
  BoundaryParseError,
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
import { MERGE_LANE_PROMPT_KEYS, RECOVERY_ACTION_SPECS, RECOVERY_PROMPT_DEFAULTS } from './diagnostics-boundaries';
import { targetPath } from './diagnostics-rendering';
import type { JsonObject, RuntimeKind, Slot } from './driver-model';
import {
  IMPLEMENTATION_SYNTHESIS_AUTHORIZATION,
  MERGE_RELEASE_AUTHORIZATION,
  PARK_RELEASE_FORM,
  PLANNING_SYNTHESIS_AUTHORIZATION
} from './driver-model';
import type { TargetRef } from './lifecycle-boundary-model';
import type { ActionClass, DriveAction } from './reducer-model';
import { ACTION_CLASSIFICATION, ACTION_SPECS } from './reducer-model';
import type { TemplateValidation } from './reducer-policy';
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
  const forbidden = [PLANNING_SYNTHESIS_AUTHORIZATION, MERGE_RELEASE_AUTHORIZATION, PARK_RELEASE_FORM].find((value) =>
    template.includes(value)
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
    MERGE_RELEASE_AUTHORIZATION,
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
}

export function validateTemplates(config: IssuesOrchestrator): TemplateValidation {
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
  return { missingRequired: requiredSemanticKeys().filter((key) => prompts[key] === undefined) };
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
  return [...standard, ...overriddenRecovery];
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

export function renderActionPrompt(
  action: DriveAction,
  template: string,
  invocation: string,
  target: TargetRef
): string {
  const spec =
    action.kind === 'standard'
      ? ACTION_SPECS[action.semanticKey]
      : { skill: 'consult-issue' as const, phaseFolder: action.phaseFolder };
  const skillInvocation = renderTemplate(invocation, {
    skill: spec.skill,
    phase_folder: spec.phaseFolder,
    slot: action.slot,
    target_path: targetPath(target),
    block_id: action.kind === 'recovery' ? action.blockId : ''
  });
  return renderTemplate(template, {
    skill: skillInvocation,
    phase_folder: spec.phaseFolder,
    slot: action.slot,
    target_path: targetPath(target),
    block_id: action.kind === 'recovery' ? action.blockId : ''
  });
}

function dispatchTemplate(action: DriveAction, prompts: IssuesOrchestrator['prompts']): string | undefined {
  return action.kind === 'recovery'
    ? (prompts?.[action.semanticKey] ?? RECOVERY_PROMPT_DEFAULTS[action.semanticKey])
    : prompts?.[action.semanticKey];
}

export function renderDispatchPrompt(
  action: DriveAction,
  runtime: RuntimeKind,
  config: Pick<IssuesOrchestrator, 'grammar' | 'prompts'>,
  target: TargetRef
): string {
  if (action.kind === 'standard' && action.semanticKey === 'implementation_approve')
    return IMPLEMENTATION_SYNTHESIS_AUTHORIZATION;
  const template = dispatchTemplate(action, config.prompts);
  if (template === undefined)
    refuse('template-missing', `Missing prompt template ${action.semanticKey}`, { slot: action.slot });
  const invocation = config.grammar?.[runtime]?.invocation;
  if (invocation === undefined)
    refuse('grammar-missing', `Missing invocation grammar for runtime ${runtime}`, { slot: action.slot });
  return renderActionPrompt(action, template, invocation, target);
}

export interface TranscriptUsage {
  runtime: RuntimeKind;
  sessionId: string;
  sourcePath: string;
  model: string;
  tokens: number;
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
  latestUsage?: { model: string; tokens: number };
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
    latestUsage = {
      model: asString(required(message, 'model', `${field}.message`), `${field}.message.model`),
      tokens:
        finiteUsageNumber(usage, 'cache_read_input_tokens', `${field}.message.usage`) +
        finiteUsageNumber(usage, 'cache_creation_input_tokens', `${field}.message.usage`) +
        finiteUsageNumber(usage, 'input_tokens', `${field}.message.usage`)
    };
  });
  return { runtime: 'claude', sessionId, sourcePath, recordCount: allRecords.length, latestUsage, records };
}
