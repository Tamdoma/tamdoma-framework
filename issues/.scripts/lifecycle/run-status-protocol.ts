#!/usr/bin/env bun

import * as yaml from 'js-yaml';
import type {
  IssuePhase,
  IssueRootName,
  IssuesConfig,
  RunStatusMergeVerdict,
  RunStatusSlot,
  RunStatusToken
} from './lifecycle-model';
import { ISSUE_PHASES } from './lifecycle-model';
import type {
  JsonYamlMap,
  JsonYamlValue,
  RunStatusRecordKey,
  RunStatusRecordValue,
  RunStatusRecords,
  WorkflowRunStatusRecordKey
} from './run-status-model';
import {
  RUN_STATUS_ALIGNMENT_RECORD_KEYS,
  RUN_STATUS_RECORD_VALUE_OPTIONS,
  RUN_STATUS_V4_ONLY_RECORD_KEYS,
  RUN_STATUS_V5_ONLY_RECORD_KEYS,
  RUN_STATUS_V6_ONLY_RECORD_KEYS,
  RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS
} from './run-status-model';

export const legalRunStatusSuccessors: Record<IssuePhase, readonly RunStatusToken[]> = {
  'P-draft': [
    'park.hold',
    'park.release',
    'operator.answers.wait',
    'unified.position.a',
    'unified.position.b',
    'unified.rebuttal.a',
    'unified.rebuttal.b',
    'unified.escalation.classify',
    'unified.align',
    'unified.synthesize',
    'planning.position.a',
    'planning.position.b',
    'planning.align',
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
    'unified.align',
    'unified.rebuttal.a',
    'unified.rebuttal.b',
    'unified.escalation.classify',
    'unified.synthesize',
    'planning.align',
    'planning.rebuttal.round1.a',
    'planning.rebuttal.round1.b',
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
    'implementation.rebuttal.round1.classify',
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
    'unified.synthesize',
    'planning.synthesize',
    'implementation.position.a',
    'implementation.position.b',
    'implementation.rebuttal.round1.classify',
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

// The record vocabulary a v5 file may carry: everything except the alignment keys. The protocol
// field is the single place a reader learns which vocabulary applies, so a v6-only key inside a v5
// file is malformed rather than tolerated.
export const RUN_STATUS_PRE_V6_RECORD_KEYS = RUN_STATUS_RECORD_KEYS.filter(
  (key): boolean => !(RUN_STATUS_V6_ONLY_RECORD_KEYS as readonly string[]).includes(key)
);

// The same rule one version down: a v4 file may carry neither the v5 nor the v6 vocabulary.
export const RUN_STATUS_PRE_V5_RECORD_KEYS = RUN_STATUS_PRE_V6_RECORD_KEYS.filter(
  (key): boolean => !(RUN_STATUS_V5_ONLY_RECORD_KEYS as readonly string[]).includes(key)
);

// The same rule one version down: a v2 or v3 file may carry none of the v4, v5, or v6 vocabulary.
export const RUN_STATUS_PRE_V4_RECORD_KEYS = RUN_STATUS_PRE_V5_RECORD_KEYS.filter(
  (key): boolean => !(RUN_STATUS_V4_ONLY_RECORD_KEYS as readonly string[]).includes(key)
);

export function requiresRunStatusV4(records: RunStatusRecords): boolean {
  return RUN_STATUS_V4_ONLY_RECORD_KEYS.some((key) => records[key] !== undefined);
}

export function requiresRunStatusV5(records: RunStatusRecords): boolean {
  return RUN_STATUS_V5_ONLY_RECORD_KEYS.some((key) => records[key] !== undefined);
}

export function requiresRunStatusV6(records: RunStatusRecords): boolean {
  return RUN_STATUS_V6_ONLY_RECORD_KEYS.some((key) => records[key] !== undefined);
}

export type RunStatusAlignmentRecordKey = (typeof RUN_STATUS_ALIGNMENT_RECORD_KEYS)[number];

// The alignment matcher's verdict is a three-way (unified) or two-way (planning) route rather than
// the classification stages' `required` / `not-required`, so it carries its own successor table.
// Every legal verdict names exactly one successor: there is no path from an alignment record to a
// step the matcher did not license.
export const RUN_STATUS_ALIGNMENT_SUCCESSORS: {
  readonly [Key in RunStatusAlignmentRecordKey]: Readonly<Record<RunStatusRecordValue<Key>, RunStatusToken>>;
} = {
  'unified.align': {
    agree: 'unified.synthesize',
    contested: 'unified.rebuttal.a',
    // An escalated debate rejoins the split lane at the round its positions have not yet run: the
    // unified positions are the planning positions, and no rebuttal has been written.
    split: 'planning.rebuttal.round1.a'
  },
  'planning.align': {
    agree: 'planning.synthesize',
    contested: 'planning.rebuttal.round1.a'
  }
};

export function isRunStatusAlignmentRecordKey(
  recordKey: WorkflowRunStatusRecordKey
): recordKey is RunStatusAlignmentRecordKey {
  return (RUN_STATUS_ALIGNMENT_RECORD_KEYS as readonly string[]).includes(recordKey);
}

export function runStatusAlignmentSuccessor(
  recordKey: RunStatusAlignmentRecordKey,
  recordValue: RunStatusRecordValue<WorkflowRunStatusRecordKey>
): RunStatusToken | undefined {
  const successors: Readonly<Record<string, RunStatusToken>> = RUN_STATUS_ALIGNMENT_SUCCESSORS[recordKey];
  return successors[recordValue];
}

export type RunStatusParallelStageKey =
  | 'unified.position'
  | 'unified.rebuttal'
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
    key: 'unified.position',
    keys: ['unified.position.a', 'unified.position.b'],
    joinedSuccessor: 'unified.align'
  },
  {
    key: 'unified.rebuttal',
    keys: ['unified.rebuttal.a', 'unified.rebuttal.b'],
    joinedSuccessor: 'unified.synthesize'
  },
  {
    key: 'planning.position',
    keys: ['planning.position.a', 'planning.position.b'],
    joinedSuccessor: 'planning.align'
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
  // The W8 escalation gate, retired from dispatch by W2's alignment matcher and kept parseable for
  // the statuses that already carry it. `required` hands the debate to the split lane: the unified
  // positions and their one rebuttal round are the planning debate, so the split lane resumes at the
  // planning synthesis (or at its round-2 classification when a second round is configured — see
  // `classificationStageRequiredSuccessor`) and runs on under the current configured synthesis gates.
  // The fidelity audit is retired on that path too. `not-required` continues into the one combined synthesis.
  {
    key: 'unified.escalation.classify',
    requiredSuccessor: 'planning.synthesize',
    notRequiredSuccessor: 'unified.synthesize'
  },
  // The implementation rebuttal gate. `not-required` skips round 1 — and with it round 2, which
  // only ever follows round 1 — straight to synthesis; `required` runs the round as configured.
  {
    key: 'implementation.rebuttal.round1.classify',
    requiredSuccessor: 'implementation.rebuttal.round1.a',
    notRequiredSuccessor: 'implementation.synthesize'
  },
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
  'implementation.rebuttal.round1.classify',
  'implementation.rebuttal.round1.a',
  'implementation.rebuttal.round1.b',
  'implementation.rebuttal.round2.classify',
  'implementation.rebuttal.round2.a',
  'implementation.rebuttal.round2.b',
  'implementation.synthesize',
  ...FIDELITY_AND_EXECUTION_RECORD_KEYS
] as const;

// Cut points into the list above, in its own order. `run-status-self-test.ts` pins each one to the
// key it must start at, so an inserted key fails the test rather than silently shifting a rule.
export const IMPLEMENTATION_AFTER_POSITION_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(2);

export const IMPLEMENTATION_AFTER_REBUTTAL_GATE_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(3);

export const IMPLEMENTATION_AFTER_ROUND_ONE_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(5);

export const IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(6);

export const IMPLEMENTATION_AFTER_ROUND_TWO_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(8);

export const PLANNING_AFTER_POSITION_KEYS = [
  'planning.align',
  'planning.rebuttal.round1.a',
  'planning.rebuttal.round1.b',
  'planning.rebuttal.round2.classify',
  'planning.rebuttal.round2.a',
  'planning.rebuttal.round2.b',
  'planning.synthesize',
  ...IMPLEMENTATION_RECORD_KEYS
] as const;

// The unified lane can hand off to the split one at its escalation gate, so re-running a unified
// step invalidates the split continuation as well as the unified one. `PLANNING_AFTER_POSITION_KEYS`
// already carries every planning and implementation key, which is exactly that continuation.
export const UNIFIED_RECORD_KEYS = [
  'unified.position.a',
  'unified.position.b',
  'unified.align',
  'unified.rebuttal.a',
  'unified.rebuttal.b',
  'unified.escalation.classify',
  'unified.synthesize',
  ...PLANNING_AFTER_POSITION_KEYS
] as const;

// Cut points into the list above, in its own order, pinned by `run-status-self-test.ts`.
export const UNIFIED_AFTER_POSITION_KEYS = UNIFIED_RECORD_KEYS.slice(2);

export const UNIFIED_AFTER_ALIGNMENT_KEYS = UNIFIED_RECORD_KEYS.slice(3);

export const UNIFIED_AFTER_REBUTTAL_KEYS = UNIFIED_RECORD_KEYS.slice(5);

export const UNIFIED_AFTER_CLASSIFICATION_KEYS = UNIFIED_RECORD_KEYS.slice(6);

export const PLANNING_AFTER_ALIGNMENT_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(1);

export const PLANNING_AFTER_ROUND_ONE_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(3);

export const PLANNING_AFTER_CLASSIFICATION_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(4);

export const PLANNING_AFTER_ROUND_TWO_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(6);

export function invalidationRule(
  clearedKeys: readonly WorkflowRunStatusRecordKey[],
  clearMergeVerdicts = false
): RunStatusInvalidationRule {
  return { clearedKeys, clearMergeVerdicts };
}

export const RUN_STATUS_RECORD_INVALIDATION_RULES: Record<WorkflowRunStatusRecordKey, RunStatusInvalidationRule> = {
  'unified.position.a': invalidationRule(UNIFIED_AFTER_POSITION_KEYS, true),
  'unified.position.b': invalidationRule(UNIFIED_AFTER_POSITION_KEYS, true),
  'unified.align': invalidationRule(UNIFIED_AFTER_ALIGNMENT_KEYS, true),
  'unified.rebuttal.a': invalidationRule(UNIFIED_AFTER_REBUTTAL_KEYS, true),
  'unified.rebuttal.b': invalidationRule(UNIFIED_AFTER_REBUTTAL_KEYS, true),
  'unified.escalation.classify': invalidationRule(UNIFIED_AFTER_CLASSIFICATION_KEYS, true),
  // The one combined brief is what execution and review ran against, so a re-synthesis invalidates
  // both, exactly as `implementation.synthesize` does in the split lane.
  'unified.synthesize': invalidationRule(FIDELITY_AND_EXECUTION_RECORD_KEYS, true),
  'planning.position.a': invalidationRule(PLANNING_AFTER_POSITION_KEYS),
  'planning.position.b': invalidationRule(PLANNING_AFTER_POSITION_KEYS),
  'planning.align': invalidationRule(PLANNING_AFTER_ALIGNMENT_KEYS),
  'planning.rebuttal.round1.a': invalidationRule(PLANNING_AFTER_ROUND_ONE_KEYS),
  'planning.rebuttal.round1.b': invalidationRule(PLANNING_AFTER_ROUND_ONE_KEYS),
  'planning.rebuttal.round2.classify': invalidationRule(PLANNING_AFTER_CLASSIFICATION_KEYS),
  'planning.rebuttal.round2.a': invalidationRule(PLANNING_AFTER_ROUND_TWO_KEYS),
  'planning.rebuttal.round2.b': invalidationRule(PLANNING_AFTER_ROUND_TWO_KEYS),
  'planning.synthesize': invalidationRule(IMPLEMENTATION_RECORD_KEYS, true),
  'implementation.position.a': invalidationRule(IMPLEMENTATION_AFTER_POSITION_KEYS),
  'implementation.position.b': invalidationRule(IMPLEMENTATION_AFTER_POSITION_KEYS),
  'implementation.rebuttal.round1.classify': invalidationRule(IMPLEMENTATION_AFTER_REBUTTAL_GATE_KEYS),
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
  // `I-synth` is the unified lane's exit: one combined synthesis replaces the planning approval and
  // the whole implementation debate, so the issue lands where a split issue lands after its
  // implementation synthesis. Nothing else may take that edge — reaching it needs a `unified.*`
  // record, which only the unified lane writes.
  'P-synth': ['I-draft', 'I-synth'],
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

// A YAML syntax fault reaches its reader as a bare parser exception whose message names neither the
// file nor a remedy, so a corrupted control file blocks whichever gate happens to parse it next with
// no way back to the write that caused it. Every YAML read in the repo funnels through here, so
// naming the file, the line, and the writer verb once covers all of them.
export class YamlSyntaxError extends Error {
  readonly filePath: string;
  readonly line: number;
  readonly column: number;

  constructor(request: { filePath: string; line: number; column: number; reason: string }) {
    super(
      `YAML syntax error in ${request.filePath} at line ${request.line} column ${request.column}: ${request.reason}. Rewrite the row through its writer verb; hand-edited control YAML is what produces this.`
    );
    this.name = 'YamlSyntaxError';
    this.filePath = request.filePath;
    this.line = request.line;
    this.column = request.column;
  }
}

export function loadYamlMap(raw: string, filePath: string): YamlMap {
  return asMap(loadYamlNode(raw, filePath), filePath);
}

function loadYamlNode(raw: string, filePath: string): YamlNode {
  try {
    return yaml.load(raw) as YamlNode;
  } catch (error) {
    if (!(error instanceof yaml.YAMLException)) throw error;
    throw new YamlSyntaxError({
      filePath,
      line: (error.mark?.line ?? 0) + 1,
      column: (error.mark?.column ?? 0) + 1,
      reason: error.reason ?? error.message
    });
  }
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
