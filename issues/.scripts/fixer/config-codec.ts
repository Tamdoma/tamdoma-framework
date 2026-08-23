#!/usr/bin/env bun

import * as yaml from 'js-yaml';
import { readConfig } from '../lifecycle/config-state-codec';
import type { RuntimeKind } from '../pair-orchestrator/driver-model';
import {
  FIXER_PROTOCOL,
  type FixerCompactCommands,
  type FixerConfig,
  type FixerPaneMode,
  type FixerPaneRow,
  type FixerTurnEndPolicy
} from './config-model';

export { FIXER_PROTOCOL } from './config-model';
export type {
  FixerCompactCommands,
  FixerConfig,
  FixerPaneMode,
  FixerPaneRow,
  FixerTurnEndPolicy
} from './config-model';

const FIXER_PANE_MODES: readonly FixerPaneMode[] = ['orchestrator', 'worker', 'issue-master-observer'];

const FIXER_TURN_END_POLICIES: readonly FixerTurnEndPolicy[] = ['idle-plus-revision', 'settle-plus-busy-scan'];

const FIXER_RUNTIMES: readonly RuntimeKind[] = ['claude', 'pi'];

type YamlRecord = Record<string, unknown>;

interface ConfigField {
  label: string;
  field: string;
}

export class FixerConfigError extends Error {
  readonly label: string;

  constructor(label: string, detail: string) {
    super(`Expected ${label} ${detail}`);
    this.name = 'FixerConfigError';
    this.label = label;
  }
}

function asRecord(value: unknown, label: string, field: string): YamlRecord {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) return value as YamlRecord;
  throw new FixerConfigError(label, `${field} to be a mapping`);
}

function assertExactFields(record: YamlRecord, allowed: readonly string[], context: ConfigField): void {
  const unexpected = Object.keys(record).find((key) => !allowed.includes(key));
  if (unexpected !== undefined)
    throw new FixerConfigError(
      context.label,
      `${context.field}.${unexpected} is not allowed; expected only ${allowed.join(', ')}`
    );
}

function asNonEmptyString(value: unknown, label: string, field: string): string {
  if (typeof value === 'string' && value.trim().length > 0) return value.trim();
  throw new FixerConfigError(label, `${field} to be a non-empty string`);
}

function asPositiveInteger(value: unknown, label: string, field: string): number {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value;
  throw new FixerConfigError(label, `${field} to be a positive integer`);
}

function asClosed<T extends string>(value: unknown, allowed: readonly T[], context: ConfigField): T {
  const raw = asNonEmptyString(value, context.label, context.field);
  if ((allowed as readonly string[]).includes(raw)) return raw as T;
  throw new FixerConfigError(context.label, `${context.field} to be one of ${allowed.join(', ')}, got ${raw}`);
}

function loadFixerYaml(raw: string, label: string): unknown {
  try {
    return yaml.load(raw);
  } catch (error) {
    if (error instanceof yaml.YAMLException) throw new FixerConfigError(label, `to parse as YAML: ${error.message}`);
    throw error;
  }
}

function configuredRuntimes(label: string, controlRoot: string): readonly string[] {
  const grammar = readConfig(controlRoot).orchestrator?.grammar;
  if (grammar === undefined)
    throw new FixerConfigError(label, 'runtime values against orchestrator.grammar, which is not configured');
  return Object.keys(grammar);
}

function parseCompactCommands(value: unknown, label: string): FixerCompactCommands {
  const field = 'compact_commands';
  const record = asRecord(value, label, field);
  assertExactFields(record, FIXER_RUNTIMES, { label, field });
  return {
    claude: asNonEmptyString(record.claude, label, `${field}.claude`),
    pi: asNonEmptyString(record.pi, label, `${field}.pi`)
  };
}

function parsePaneRow(request: {
  value: unknown;
  label: string;
  index: number;
  runtimes: readonly string[];
}): FixerPaneRow {
  const field = `panes[${request.index + 1}]`;
  const record = asRecord(request.value, request.label, field);
  if (Object.prototype.hasOwnProperty.call(record, 'compact_at_percent'))
    throw new FixerConfigError(
      request.label,
      `${field}.compact_at_percent is not allowed; use compact_at_input_tokens`
    );
  assertExactFields(record, ['label', 'pane_id', 'runtime', 'mode', 'turn_end', 'compact_at_input_tokens'], {
    label: request.label,
    field
  });
  const mode = asClosed(record.mode, FIXER_PANE_MODES, { label: request.label, field: `${field}.mode` });
  const compactAtInputTokens =
    record.compact_at_input_tokens === undefined
      ? undefined
      : asPositiveInteger(record.compact_at_input_tokens, request.label, `${field}.compact_at_input_tokens`);
  if (compactAtInputTokens !== undefined && mode !== 'worker')
    throw new FixerConfigError(request.label, `${field}.compact_at_input_tokens is not permitted for mode ${mode}`);
  const runtime = asClosed(record.runtime, FIXER_RUNTIMES, { label: request.label, field: `${field}.runtime` });
  if (!request.runtimes.includes(runtime))
    throw new FixerConfigError(request.label, `${field}.runtime ${runtime} is absent from orchestrator.grammar`);
  return {
    label: asNonEmptyString(record.label, request.label, `${field}.label`),
    paneId: asNonEmptyString(record.pane_id, request.label, `${field}.pane_id`),
    runtime,
    mode,
    turnEnd: asClosed(record.turn_end, FIXER_TURN_END_POLICIES, {
      label: request.label,
      field: `${field}.turn_end`
    }),
    ...(compactAtInputTokens === undefined ? {} : { compactAtInputTokens })
  };
}

export function parseFixerConfig(raw: string, label: string, controlRoot: string): FixerConfig {
  const record = asRecord(loadFixerYaml(raw, label), label, 'the fixer config');
  assertExactFields(
    record,
    [
      'protocol',
      'workspace_id',
      'notification_pane',
      'handoff_path',
      'stall_age_ms',
      'stall_repeat_ms',
      'orchestrator_restart_at_input_tokens',
      'compact_commands',
      'panes'
    ],
    { label, field: 'the fixer config' }
  );
  if (record.protocol !== FIXER_PROTOCOL)
    throw new FixerConfigError(label, `protocol to be ${FIXER_PROTOCOL}, got ${String(record.protocol)}`);
  if (!Array.isArray(record.panes)) throw new FixerConfigError(label, 'panes to be a list');
  if (record.panes.length === 0) throw new FixerConfigError(label, 'panes to contain at least one row');
  const runtimes = configuredRuntimes(label, controlRoot);
  const panes = record.panes.map((value, index) => parsePaneRow({ value, label, index, runtimes }));
  const duplicatePaneId = panes.find(
    (pane, index) => panes.findIndex((candidate) => candidate.paneId === pane.paneId) !== index
  );
  if (duplicatePaneId !== undefined)
    throw new FixerConfigError(label, `panes.pane_id to be unique; duplicate ${duplicatePaneId.paneId}`);
  const orchestrators = panes.filter((pane) => pane.mode === 'orchestrator');
  if (orchestrators.length === 0) throw new FixerConfigError(label, 'panes to contain an orchestrator row');
  if (orchestrators.length > 1)
    throw new FixerConfigError(
      label,
      `panes to contain one orchestrator row; found ${orchestrators.map((pane) => pane.label).join(', ')}`
    );
  return {
    protocol: FIXER_PROTOCOL,
    workspaceId: asNonEmptyString(record.workspace_id, label, 'workspace_id'),
    notificationPane:
      record.notification_pane === undefined
        ? null
        : asNonEmptyString(record.notification_pane, label, 'notification_pane'),
    handoffPath: asNonEmptyString(record.handoff_path, label, 'handoff_path'),
    stallAgeMs: asPositiveInteger(record.stall_age_ms, label, 'stall_age_ms'),
    stallRepeatMs: asPositiveInteger(record.stall_repeat_ms, label, 'stall_repeat_ms'),
    orchestratorRestartAtInputTokens: asPositiveInteger(
      record.orchestrator_restart_at_input_tokens,
      label,
      'orchestrator_restart_at_input_tokens'
    ),
    compactCommands: parseCompactCommands(record.compact_commands, label),
    panes
  };
}
