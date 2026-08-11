#!/usr/bin/env bun

import type {
  IssuePhase,
  RUN_STATUS_PREDECESSOR_PROTOCOL,
  RUN_STATUS_PROTOCOL_V2,
  RUN_STATUS_PROTOCOL_V3,
  RUN_STATUS_PROTOCOL_V4,
  RUN_STATUS_PROTOCOL_V5,
  RUN_STATUS_STATUS_ONLY_TOKENS,
  RunStatusBlockedLedger,
  RunStatusMergeVerdict,
  RunStatusToken
} from './lifecycle-model';

export const RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS = {
  'unified.position.a': ['complete'],
  'unified.position.b': ['complete'],
  'unified.rebuttal.a': ['complete'],
  'unified.rebuttal.b': ['complete'],
  // `required` means escalation is required: the debate found a decision-level fork, so the issue
  // leaves the unified lane for the split one. `not-required` continues into the unified synthesis.
  'unified.escalation.classify': ['required', 'not-required'],
  'unified.synthesize': ['complete'],
  'planning.position.a': ['complete'],
  'planning.position.b': ['complete'],
  'planning.rebuttal.round1.a': ['complete'],
  'planning.rebuttal.round1.b': ['complete'],
  'planning.rebuttal.round2.classify': ['required', 'not-required'],
  'planning.rebuttal.round2.a': ['complete'],
  'planning.rebuttal.round2.b': ['complete'],
  'planning.synthesize': ['complete'],
  'implementation.position.a': ['complete'],
  'implementation.position.b': ['complete'],
  'implementation.rebuttal.round1.classify': ['required', 'not-required'],
  'implementation.rebuttal.round1.a': ['complete'],
  'implementation.rebuttal.round1.b': ['complete'],
  'implementation.rebuttal.round2.classify': ['required', 'not-required'],
  'implementation.rebuttal.round2.a': ['complete'],
  'implementation.rebuttal.round2.b': ['complete'],
  'implementation.synthesize': ['complete'],
  'fidelity.audit': ['faithful', 'drift'],
  'fidelity.repair': ['complete'],
  'implementation.execute': ['complete', 'incomplete'],
  'repair.execute': ['complete', 'incomplete']
} as const satisfies Record<string, readonly string[]>;

export const RUN_STATUS_RECORD_VALUE_OPTIONS = {
  ...RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS,
  'merge.landed': ['detected']
} as const satisfies Record<string, readonly string[]>;

// The record keys a v2/v3 reader has no parse for. Their presence is what makes a status v4, and
// their absence from the v2/v3 allowed-key lists is what stops a v4-only key riding a v2 file.
export const RUN_STATUS_V4_ONLY_RECORD_KEYS = ['implementation.rebuttal.round1.classify'] as const;

// The unified-lane vocabulary. Their presence is what makes a status v5; their absence from every
// earlier version's allowed-key list is what stops one riding a v2/v3/v4 file.
export const RUN_STATUS_V5_ONLY_RECORD_KEYS = [
  'unified.position.a',
  'unified.position.b',
  'unified.rebuttal.a',
  'unified.rebuttal.b',
  'unified.escalation.classify',
  'unified.synthesize'
] as const;

export type RunStatusStatusOnlyToken = (typeof RUN_STATUS_STATUS_ONLY_TOKENS)[number];

export type RunStatusRecordKey = keyof typeof RUN_STATUS_RECORD_VALUE_OPTIONS;

export type WorkflowRunStatusRecordKey = keyof typeof RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS;

export type WorkflowRunStatusRecordValue = RunStatusRecordValue<WorkflowRunStatusRecordKey>;

export type RunStatusRecordValue<Key extends RunStatusRecordKey = RunStatusRecordKey> =
  (typeof RUN_STATUS_RECORD_VALUE_OPTIONS)[Key][number];

export type RunStatusRecords = {
  [Key in RunStatusRecordKey]?: RunStatusRecordValue<Key>;
};

export type RunStatusV3Records = RunStatusRecords & { blocked: RunStatusBlockedLedger };

export type RunStatusV4Records = RunStatusRecords & { blocked?: RunStatusBlockedLedger };

export type RunStatusV5Records = RunStatusRecords & { blocked?: RunStatusBlockedLedger };

export interface RunStatusMergeVerdicts {
  a?: RunStatusMergeVerdict;
  b?: RunStatusMergeVerdict;
}

export interface LegacyRunStatus {
  next_step: RunStatusToken;
  merge_verdicts?: RunStatusMergeVerdicts;
}

export interface PredecessorRunStatus {
  protocol: typeof RUN_STATUS_PREDECESSOR_PROTOCOL;
  next_step: RunStatusToken;
  records: RunStatusRecords;
  merge_verdicts?: RunStatusMergeVerdicts;
}

export interface VersionedRunStatusV2 {
  protocol: typeof RUN_STATUS_PROTOCOL_V2;
  next_step: RunStatusToken;
  records: RunStatusRecords;
  merge_verdicts?: RunStatusMergeVerdicts;
}

export interface VersionedRunStatusV3 {
  protocol: typeof RUN_STATUS_PROTOCOL_V3;
  next_step: RunStatusToken;
  records: RunStatusV3Records;
  merge_verdicts?: RunStatusMergeVerdicts;
}

export interface VersionedRunStatusV4 {
  protocol: typeof RUN_STATUS_PROTOCOL_V4;
  next_step: RunStatusToken;
  records: RunStatusV4Records;
  merge_verdicts?: RunStatusMergeVerdicts;
}

export interface VersionedRunStatusV5 {
  protocol: typeof RUN_STATUS_PROTOCOL_V5;
  next_step: RunStatusToken;
  records: RunStatusV5Records;
  merge_verdicts?: RunStatusMergeVerdicts;
}

export type VersionedRunStatus =
  VersionedRunStatusV2 | VersionedRunStatusV3 | VersionedRunStatusV4 | VersionedRunStatusV5;

export type BlockedCarryingRunStatus = VersionedRunStatusV3 | VersionedRunStatusV4 | VersionedRunStatusV5;

export interface UnsupportedRunStatus {
  protocol: string;
  content: JsonYamlMap;
}

export type RunStatus = LegacyRunStatus | VersionedRunStatus;

export interface RunStatusJudgeContext {
  phase: IssuePhase;
  stateFilePath: string;
}

export interface RunStatusCurrentRemedy {
  action: 'continue';
}

export interface RunStatusLegacyRemedy {
  action: 'status-migrate';
}

export interface RunStatusUnsupportedFutureRemedy {
  action: 'restart-or-redeploy-stale-reader';
}

export interface RunStatusMalformedRemedy {
  action: 'halt-and-escalate';
}

export interface RunStatusDiagnosticBase {
  runStatusFilePath: string;
  stateFilePath: string;
  phase: IssuePhase;
}

export type RunStatusCurrentDiagnostic = RunStatusDiagnosticBase;

export interface RunStatusLegacyDiagnostic extends RunStatusDiagnosticBase {
  format: 'legacy' | typeof RUN_STATUS_PREDECESSOR_PROTOCOL;
}

export interface RunStatusUnsupportedFutureDiagnostic extends RunStatusDiagnosticBase {
  field: string;
  observedProtocol: string;
}

export interface RunStatusMalformedDiagnostic extends RunStatusDiagnosticBase {
  field: string;
  message: string;
  observed?: JsonYamlValue;
  allowed?: readonly string[];
}

export interface RunStatusCurrentVerdict {
  verdict: 'current';
  drivable: true;
  remedy: RunStatusCurrentRemedy;
  diagnostic: RunStatusCurrentDiagnostic;
  status: VersionedRunStatus;
}

export interface RunStatusLegacyVerdict {
  verdict: 'legacy';
  drivable: false;
  remedy: RunStatusLegacyRemedy;
  diagnostic: RunStatusLegacyDiagnostic;
  status: LegacyRunStatus | PredecessorRunStatus;
}

export interface RunStatusUnsupportedFutureVerdict {
  verdict: 'unsupported-future';
  drivable: false;
  remedy: RunStatusUnsupportedFutureRemedy;
  diagnostic: RunStatusUnsupportedFutureDiagnostic;
  status: UnsupportedRunStatus;
}

export interface RunStatusMalformedVerdict {
  verdict: 'malformed';
  drivable: false;
  remedy: RunStatusMalformedRemedy;
  diagnostic: RunStatusMalformedDiagnostic;
}

export type RunStatusVerdict =
  RunStatusCurrentVerdict | RunStatusLegacyVerdict | RunStatusUnsupportedFutureVerdict | RunStatusMalformedVerdict;

export interface PresentRunStatusRead {
  slug: string;
  phase: IssuePhase;
  runStatusFilePath: string;
  statusState: 'present';
  status: VersionedRunStatus;
  terminalSentence: string;
}

export interface AbsentRunStatusRead {
  slug: string;
  phase: IssuePhase;
  runStatusFilePath: string;
  statusState: 'absent';
  status: null;
  terminalSentence: null;
}

export interface RunStatusLegacyRead {
  slug: string;
  phase: IssuePhase;
  runStatusFilePath: string;
  verdict: 'legacy';
  drivable: false;
  remedy: RunStatusLegacyRemedy & { command: string };
  diagnostic: RunStatusLegacyDiagnostic;
  status: LegacyRunStatus | PredecessorRunStatus;
}

export interface RunStatusUnsupportedFutureRead {
  slug: string;
  phase: IssuePhase;
  runStatusFilePath: string;
  verdict: 'unsupported-future';
  drivable: false;
  remedy: RunStatusUnsupportedFutureRemedy;
  diagnostic: RunStatusUnsupportedFutureDiagnostic;
  status: UnsupportedRunStatus;
}

export interface RunStatusMalformedRead {
  slug: string;
  phase: IssuePhase;
  runStatusFilePath: string;
  verdict: 'malformed';
  drivable: false;
  remedy: RunStatusMalformedRemedy;
  diagnostic: RunStatusMalformedDiagnostic;
}

export type NonCurrentRunStatusRead = RunStatusLegacyRead | RunStatusUnsupportedFutureRead | RunStatusMalformedRead;

export type RunStatusRead = PresentRunStatusRead | AbsentRunStatusRead | NonCurrentRunStatusRead;

export const RUN_STATUS_ALLOWED_SENTENCES = [
  'Next step: Run consult-issue in slot A to write its independent unified position.',
  'Next step: Run consult-issue in slot B to write its independent unified position.',
  'Next step: Run consult-issue in slot A to write its unified rebuttal.',
  'Next step: Run consult-issue in slot B to write its unified rebuttal.',
  'Next step: Run consult-issue to classify the unified debate for escalation.',
  'Next step: Run consult-issue to synthesize the unified plan.',
  'Next step: Run consult-issue in slot A to write its independent planning position.',
  'Next step: Run consult-issue in slot B to write its independent planning position.',
  'Next step: Run consult-issue in slot A to write its planning rebuttal.',
  'Next step: Run consult-issue in slot B to write its planning rebuttal.',
  'Next step: Run consult-issue to synthesize the planning phase.',
  'Next step: Approve the planning synthesis to begin implementation planning.',
  'Next step: Run consult-issue in slot A to write its independent implementation position.',
  'Next step: Run consult-issue in slot B to write its independent implementation position.',
  'Next step: Run consult-issue in slot A to write its implementation rebuttal.',
  'Next step: Run consult-issue in slot B to write its implementation rebuttal.',
  'Next step: Run consult-issue to synthesize the implementation phase.',
  'Next step: Run consult-issue to audit implementation-plan fidelity.',
  'Next step: Approve the implementation synthesis to make the issue execution-ready.',
  'Next step: Run implement-issue to execute the implementation plan.',
  'Next step: Run check-issue to review the implementation.',
  'Next step: Run consult-issue to resolve the active block.',
  'Next step: Run merge-issue to merge and clean up the issue.',
  'Next step: Merge landed — finalization pending; run merge-issue.',
  'Next step: Parked for merge. Release through merge-drain to the merger.',
  'Next step: Approve D-merge to finish the issue, or rerun implement-issue first to fix the advisory quality items.',
  'Next step: None.'
] as const;

export const RUN_STATUS_SENTENCES: Record<RunStatusToken, string> = {
  'park.hold': 'Next step: None.',
  'park.release': 'Next step: None.',
  'operator.answers.wait': 'Next step: None.',
  'unified.position.a': 'Next step: Run consult-issue in slot A to write its independent unified position.',
  'unified.position.b': 'Next step: Run consult-issue in slot B to write its independent unified position.',
  'unified.rebuttal.a': 'Next step: Run consult-issue in slot A to write its unified rebuttal.',
  'unified.rebuttal.b': 'Next step: Run consult-issue in slot B to write its unified rebuttal.',
  'unified.escalation.classify': 'Next step: Run consult-issue to classify the unified debate for escalation.',
  'unified.synthesize': 'Next step: Run consult-issue to synthesize the unified plan.',
  'planning.position.a': 'Next step: Run consult-issue in slot A to write its independent planning position.',
  'planning.position.b': 'Next step: Run consult-issue in slot B to write its independent planning position.',
  'planning.rebuttal.round1.a': 'Next step: Run consult-issue in slot A to write its planning rebuttal.',
  'planning.rebuttal.round1.b': 'Next step: Run consult-issue in slot B to write its planning rebuttal.',
  'planning.rebuttal.round2.classify': 'Next step: Run consult-issue to synthesize the planning phase.',
  'planning.rebuttal.round2.a': 'Next step: Run consult-issue in slot A to write its planning rebuttal.',
  'planning.rebuttal.round2.b': 'Next step: Run consult-issue in slot B to write its planning rebuttal.',
  'planning.synthesize': 'Next step: Run consult-issue to synthesize the planning phase.',
  'planning.approve': 'Next step: Approve the planning synthesis to begin implementation planning.',
  'implementation.position.a':
    'Next step: Run consult-issue in slot A to write its independent implementation position.',
  'implementation.position.b':
    'Next step: Run consult-issue in slot B to write its independent implementation position.',
  'implementation.rebuttal.round1.classify': 'Next step: Run consult-issue to synthesize the implementation phase.',
  'implementation.rebuttal.round1.a': 'Next step: Run consult-issue in slot A to write its implementation rebuttal.',
  'implementation.rebuttal.round1.b': 'Next step: Run consult-issue in slot B to write its implementation rebuttal.',
  'implementation.rebuttal.round2.classify': 'Next step: Run consult-issue to synthesize the implementation phase.',
  'implementation.rebuttal.round2.a': 'Next step: Run consult-issue in slot A to write its implementation rebuttal.',
  'implementation.rebuttal.round2.b': 'Next step: Run consult-issue in slot B to write its implementation rebuttal.',
  'implementation.synthesize': 'Next step: Run consult-issue to synthesize the implementation phase.',
  'implementation.approve': 'Next step: Approve the implementation synthesis to make the issue execution-ready.',
  'fidelity.audit': 'Next step: Run consult-issue to audit implementation-plan fidelity.',
  'fidelity.repair': 'Next step: Run consult-issue to synthesize the implementation phase.',
  'fidelity.operator-direction': 'Next step: None.',
  'implementation.execute': 'Next step: Run implement-issue to execute the implementation plan.',
  'check.review': 'Next step: Run check-issue to review the implementation.',
  'repair.execute': 'Next step: Run implement-issue to execute the implementation plan.',
  'block.resolve': 'Next step: Run consult-issue to resolve the active block.',
  'merge.approve': 'Next step: None.',
  'merge.park': 'Next step: Parked for merge. Release through merge-drain to the merger.',
  'merge.execute': 'Next step: Run merge-issue to merge and clean up the issue.',
  'merge.shared-logic-hold': 'Next step: None.'
};

export type JsonYamlScalar = string | number | boolean | null;

export type JsonYamlValue = JsonYamlScalar | JsonYamlValue[] | { [key: string]: JsonYamlValue };

export type JsonYamlMap = { [key: string]: JsonYamlValue };
