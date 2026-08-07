#!/usr/bin/env bun

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as yaml from 'js-yaml';
import * as path from 'path';
import type {
  IssuePhase,
  IssueRootName,
  IssuesConfig,
  RunStatusMergeVerdict,
  RunStatusSlot,
  RunStatusToken
} from './lifecycle-model';
import { ISSUE_PHASES } from './lifecycle-model';
import type { JsonYamlMap, JsonYamlValue, RunStatusRecordKey, WorkflowRunStatusRecordKey } from './run-status-model';
import { RUN_STATUS_RECORD_VALUE_OPTIONS, RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS } from './run-status-model';

export const legalRunStatusSuccessors: Record<IssuePhase, readonly RunStatusToken[]> = {
  'P-draft': [
    'park.hold',
    'park.release',
    'operator.answers.wait',
    'planning.position.a',
    'planning.position.b',
    'planning.rebuttal.round1.a',
    'planning.rebuttal.round1.b',
    'planning.rebuttal.round2.classify',
    'planning.rebuttal.round2.a',
    'planning.rebuttal.round2.b',
    'planning.synthesize',
    'planning.approve'
  ],
  'P-synth': [
    'operator.answers.wait',
    'planning.rebuttal.round2.classify',
    'planning.rebuttal.round2.a',
    'planning.rebuttal.round2.b',
    'planning.synthesize',
    'planning.approve',
    'implementation.position.a',
    'implementation.position.b'
  ],
  'I-draft': [
    'operator.answers.wait',
    'implementation.position.a',
    'implementation.position.b',
    'implementation.rebuttal.round1.a',
    'implementation.rebuttal.round1.b',
    'implementation.rebuttal.round2.classify',
    'implementation.rebuttal.round2.a',
    'implementation.rebuttal.round2.b',
    'implementation.synthesize',
    'implementation.approve',
    'fidelity.audit'
  ],
  'I-synth': [
    'operator.answers.wait',
    'planning.synthesize',
    'implementation.position.a',
    'implementation.position.b',
    'implementation.rebuttal.round1.a',
    'implementation.rebuttal.round1.b',
    'implementation.rebuttal.round2.classify',
    'implementation.rebuttal.round2.a',
    'implementation.rebuttal.round2.b',
    'implementation.synthesize',
    'implementation.approve',
    'fidelity.audit',
    'fidelity.repair',
    'fidelity.operator-direction',
    'implementation.execute'
  ],
  'I-ready': [
    'operator.answers.wait',
    'implementation.execute',
    'check.review',
    'implementation.synthesize',
    'fidelity.audit',
    'fidelity.repair',
    'fidelity.operator-direction',
    'block.resolve'
  ],
  'C-ready': [
    'operator.answers.wait',
    'check.review',
    'repair.execute',
    'implementation.synthesize',
    'fidelity.audit',
    'fidelity.repair',
    'fidelity.operator-direction',
    'block.resolve',
    'merge.approve',
    'merge.park',
    'merge.execute'
  ],
  'C-fix': [
    'operator.answers.wait',
    'check.review',
    'repair.execute',
    'implementation.synthesize',
    'fidelity.audit',
    'fidelity.repair',
    'fidelity.operator-direction',
    'block.resolve',
    'merge.approve',
    'merge.park',
    'merge.execute'
  ],
  'D-merge': ['operator.answers.wait', 'merge.park', 'merge.execute', 'merge.shared-logic-hold']
};

export const RUN_STATUS_FILE_NAME = 'run-status.yaml';

export const RUN_STATUS_SLOTS: readonly RunStatusSlot[] = ['a', 'b'];

export const RUN_STATUS_MERGE_VERDICTS: readonly RunStatusMergeVerdict[] = ['merge-ready', 'not-yet-merge-ready'];

export const RUN_STATUS_RECORD_KEYS = Object.keys(RUN_STATUS_RECORD_VALUE_OPTIONS) as RunStatusRecordKey[];

export const RUN_STATUS_WORKFLOW_RECORD_KEYS = Object.keys(
  RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS
) as WorkflowRunStatusRecordKey[];

export type RunStatusParallelStageKey =
  | 'planning.position'
  | 'planning.rebuttal.round1'
  | 'planning.rebuttal.round2'
  | 'implementation.position'
  | 'implementation.rebuttal.round1'
  | 'implementation.rebuttal.round2';

export interface RunStatusParallelStage {
  key: RunStatusParallelStageKey;
  keys: readonly [WorkflowRunStatusRecordKey, WorkflowRunStatusRecordKey];
  joinedSuccessor: RunStatusToken;
}

export const RUN_STATUS_PARALLEL_STAGES: readonly RunStatusParallelStage[] = [
  {
    key: 'planning.position',
    keys: ['planning.position.a', 'planning.position.b'],
    joinedSuccessor: 'planning.rebuttal.round1.a'
  },
  {
    key: 'planning.rebuttal.round1',
    keys: ['planning.rebuttal.round1.a', 'planning.rebuttal.round1.b'],
    joinedSuccessor: 'planning.synthesize'
  },
  {
    key: 'planning.rebuttal.round2',
    keys: ['planning.rebuttal.round2.a', 'planning.rebuttal.round2.b'],
    joinedSuccessor: 'planning.synthesize'
  },
  {
    key: 'implementation.position',
    keys: ['implementation.position.a', 'implementation.position.b'],
    joinedSuccessor: 'implementation.rebuttal.round1.a'
  },
  {
    key: 'implementation.rebuttal.round1',
    keys: ['implementation.rebuttal.round1.a', 'implementation.rebuttal.round1.b'],
    joinedSuccessor: 'implementation.synthesize'
  },
  {
    key: 'implementation.rebuttal.round2',
    keys: ['implementation.rebuttal.round2.a', 'implementation.rebuttal.round2.b'],
    joinedSuccessor: 'implementation.synthesize'
  }
] as const;

export interface RunStatusClassificationStage {
  key: WorkflowRunStatusRecordKey;
  requiredSuccessor: RunStatusToken;
  notRequiredSuccessor: RunStatusToken;
}

export const RUN_STATUS_CLASSIFICATION_STAGES: readonly RunStatusClassificationStage[] = [
  {
    key: 'planning.rebuttal.round2.classify',
    requiredSuccessor: 'planning.rebuttal.round2.a',
    notRequiredSuccessor: 'planning.synthesize'
  },
  {
    key: 'implementation.rebuttal.round2.classify',
    requiredSuccessor: 'implementation.rebuttal.round2.a',
    notRequiredSuccessor: 'implementation.synthesize'
  }
] as const;

export interface RunStatusInvalidationRule {
  clearedKeys: readonly WorkflowRunStatusRecordKey[];
  clearMergeVerdicts: boolean;
}

export const EXECUTION_RECORD_KEYS = ['implementation.execute', 'repair.execute'] as const;

export const FIDELITY_AND_EXECUTION_RECORD_KEYS = [
  'fidelity.audit',
  'fidelity.repair',
  ...EXECUTION_RECORD_KEYS
] as const;

export const IMPLEMENTATION_RECORD_KEYS = [
  'implementation.position.a',
  'implementation.position.b',
  'implementation.rebuttal.round1.a',
  'implementation.rebuttal.round1.b',
  'implementation.rebuttal.round2.classify',
  'implementation.rebuttal.round2.a',
  'implementation.rebuttal.round2.b',
  'implementation.synthesize',
  ...FIDELITY_AND_EXECUTION_RECORD_KEYS
] as const;

export const IMPLEMENTATION_AFTER_POSITION_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(2);

export const IMPLEMENTATION_AFTER_ROUND_ONE_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(4);

export const IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(5);

export const IMPLEMENTATION_AFTER_ROUND_TWO_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(7);

export const PLANNING_AFTER_POSITION_KEYS = [
  'planning.rebuttal.round1.a',
  'planning.rebuttal.round1.b',
  'planning.rebuttal.round2.classify',
  'planning.rebuttal.round2.a',
  'planning.rebuttal.round2.b',
  'planning.synthesize',
  ...IMPLEMENTATION_RECORD_KEYS
] as const;

export const PLANNING_AFTER_ROUND_ONE_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(2);

export const PLANNING_AFTER_CLASSIFICATION_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(3);

export const PLANNING_AFTER_ROUND_TWO_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(5);

export function invalidationRule(
  clearedKeys: readonly WorkflowRunStatusRecordKey[],
  clearMergeVerdicts = false
): RunStatusInvalidationRule {
  return { clearedKeys, clearMergeVerdicts };
}

export const RUN_STATUS_RECORD_INVALIDATION_RULES: Record<WorkflowRunStatusRecordKey, RunStatusInvalidationRule> = {
  'planning.position.a': invalidationRule(PLANNING_AFTER_POSITION_KEYS),
  'planning.position.b': invalidationRule(PLANNING_AFTER_POSITION_KEYS),
  'planning.rebuttal.round1.a': invalidationRule(PLANNING_AFTER_ROUND_ONE_KEYS),
  'planning.rebuttal.round1.b': invalidationRule(PLANNING_AFTER_ROUND_ONE_KEYS),
  'planning.rebuttal.round2.classify': invalidationRule(PLANNING_AFTER_CLASSIFICATION_KEYS),
  'planning.rebuttal.round2.a': invalidationRule(PLANNING_AFTER_ROUND_TWO_KEYS),
  'planning.rebuttal.round2.b': invalidationRule(PLANNING_AFTER_ROUND_TWO_KEYS),
  'planning.synthesize': invalidationRule(IMPLEMENTATION_RECORD_KEYS, true),
  'implementation.position.a': invalidationRule(IMPLEMENTATION_AFTER_POSITION_KEYS),
  'implementation.position.b': invalidationRule(IMPLEMENTATION_AFTER_POSITION_KEYS),
  'implementation.rebuttal.round1.a': invalidationRule(IMPLEMENTATION_AFTER_ROUND_ONE_KEYS),
  'implementation.rebuttal.round1.b': invalidationRule(IMPLEMENTATION_AFTER_ROUND_ONE_KEYS),
  'implementation.rebuttal.round2.classify': invalidationRule(IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS),
  'implementation.rebuttal.round2.a': invalidationRule(IMPLEMENTATION_AFTER_ROUND_TWO_KEYS),
  'implementation.rebuttal.round2.b': invalidationRule(IMPLEMENTATION_AFTER_ROUND_TWO_KEYS),
  'implementation.synthesize': invalidationRule(FIDELITY_AND_EXECUTION_RECORD_KEYS, true),
  'fidelity.audit': invalidationRule(EXECUTION_RECORD_KEYS),
  'fidelity.repair': invalidationRule(['fidelity.audit', ...EXECUTION_RECORD_KEYS]),
  'implementation.execute': invalidationRule([]),
  'repair.execute': invalidationRule([])
};

export type YamlNode = JsonYamlValue;

export type YamlMap = JsonYamlMap;

export class YamlContentError extends Error {
  readonly field: string;
  readonly observed?: JsonYamlValue;
  readonly allowed?: readonly string[];

  constructor(message: string, field: string, observed?: JsonYamlValue, allowed?: readonly string[]) {
    super(message);
    this.field = field;
    this.observed = observed;
    this.allowed = allowed;
  }
}

export const allowedTransitions: Record<IssuePhase, IssuePhase[]> = {
  'P-draft': ['P-synth'],
  'P-synth': ['I-draft'],
  'I-draft': ['I-synth'],
  'I-synth': ['I-ready'],
  'I-ready': ['C-ready'],
  'C-ready': ['C-fix', 'D-merge'],
  'C-fix': ['C-ready', 'D-merge'],
  // A merge-blocked target may route back for repair through the review lane.
  'D-merge': ['C-fix']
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

export function branchForSlug(slug: string, config: Pick<IssuesConfig, 'branch_prefix'>): string {
  return `${config.branch_prefix}${slug}`;
}

export function createdFor(repoPath: string, root: string): string {
  const normalizedPath = normalizeRepoPath(repoPath);
  const logArgs = fs.statSync(path.join(root, normalizedPath)).isDirectory()
    ? ['log', '--diff-filter=A', '--format=%aI', '--', `${normalizedPath}/`]
    : ['log', '--diff-filter=A', '--follow', '--format=%aI', '--', normalizedPath];
  const output = execFileSync('git', ['-C', root, ...logArgs], { encoding: 'utf8' }).trim();
  const entries = output.split(/\r?\n/).filter((line) => line.length > 0);
  if (entries.length === 0) {
    throw new Error(`Unable to derive created timestamp for ${repoPath}`);
  }
  return entries[entries.length - 1];
}

export function loadYamlMap(raw: string, filePath: string): YamlMap {
  return asMap(yaml.load(raw) as YamlNode, filePath);
}

export function asMap(value: YamlNode, field: string): YamlMap {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) return value;
  throw new YamlContentError(`Expected ${field} to be a mapping`, field, value);
}

export function assertExactKeys(record: YamlMap, allowedKeys: readonly string[], field: string): void {
  const unexpectedKey = Object.keys(record).find((key) => !allowedKeys.includes(key));
  if (unexpectedKey !== undefined)
    throw new YamlContentError(`Unexpected field ${field}.${unexpectedKey}`, `${field}.${unexpectedKey}`);
}

export function asString(value: YamlNode, field: string): string {
  if (typeof value === 'string') return value;
  throw new YamlContentError(`Expected ${field} to be a string`, field, value);
}

export function asBoolean(value: YamlNode, field: string): boolean {
  if (typeof value === 'boolean') return value;
  throw new Error(`Expected ${field} to be a boolean`);
}

export function asPositiveInteger(value: YamlNode, field: string): number {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value;
  throw new Error(`Expected ${field} to be a positive integer`);
}

export function asClosedString<T extends string>(value: YamlNode, field: string, allowedValues: readonly T[]): T {
  const raw = asString(value, field);
  if ((allowedValues as readonly string[]).includes(raw)) return raw as T;
  throw new YamlContentError(`Expected ${field} to be one of ${allowedValues.join(', ')}`, field, raw, allowedValues);
}

export function asStringArray(value: YamlNode, field: string): string[] {
  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) return value;
  throw new Error(`Expected ${field} to be a string array`);
}

export function asIssuePhase(value: YamlNode, field: string): IssuePhase {
  const raw = asString(value, field);
  if (isIssuePhase(raw)) return raw;
  throw new Error(`Expected ${field} to be one of ${ISSUE_PHASES.join(', ')}`);
}

export function isIssuePhase(value: string): value is IssuePhase {
  return ISSUE_PHASES.includes(value as IssuePhase);
}

export function asFullCommit(value: YamlNode, field: string): string {
  const commit = asString(value, field).toLowerCase();
  if (/^[0-9a-f]{40}$/.test(commit)) return commit;
  throw new YamlContentError(`Expected ${field} to be a full 40-hex commit ID`, field, value);
}

export function normalizeRepoPath(value: string): string {
  return value.replace(/\\/g, '/').replace(/^\/+/, '');
}
