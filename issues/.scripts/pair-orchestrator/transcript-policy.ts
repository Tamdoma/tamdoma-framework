#!/usr/bin/env bun

import type { IssuePhase } from '../lifecycle';
import { BoundaryParseError, asObject, asString, optional, required } from './command-boundaries';
import type { DriveActionId } from './diagnostics-boundaries';
import type { JsonObject, RuntimeKind, Slot } from './driver-model';
import { AUTO_CONTEXT_FRACTIONS } from './driver-model';
import type { VersionedParsedRunStatus } from './lifecycle-boundary-model';
import type {
  ParsedTranscriptRecord,
  TranscriptBaseline,
  TranscriptMatchResult,
  TranscriptTimeline,
  TranscriptUsage,
  TranscriptUserTurn
} from './prompt-templates';
import {
  finiteUsageNumber,
  parseClaudeTranscriptTimeline,
  parseJsonLines,
  promptHeadFromMessage
} from './prompt-templates';
import type { ArtifactState, DriveAction, RecoveryDriveAction } from './reducer-model';

export function parsePiTranscriptTimeline(raw: string, sessionId: string, sourcePath: string): TranscriptTimeline {
  const allRecords = parseJsonLines(raw, sourcePath);
  const sessionRecords = piSessionRecords(allRecords, sessionId);
  if (sessionRecords === undefined)
    throw new BoundaryParseError('transcript', sourcePath, `pi transcript does not identify session ${sessionId}`);
  const sessionSet = new Set(sessionRecords);
  let latestUsage: TranscriptTimeline['latestUsage'];
  const records: ParsedTranscriptRecord[] = [];
  allRecords.forEach((record, index) => {
    if (!sessionSet.has(record)) return;
    const field = `${sourcePath}:${index + 1}`;
    if (optional(record, 'type') !== 'message') return;
    const message = asObject(required(record, 'message', field), `${field}.message`);
    const role = optional(message, 'role');
    if (role === 'user') {
      const promptHead = promptHeadFromMessage(message, `${field}.message`);
      if (promptHead !== undefined) records.push({ kind: 'user', promptHead, sourceLine: index + 1 });
      return;
    }
    if (role !== 'assistant') return;
    const usage = asObject(required(message, 'usage', `${field}.message`), `${field}.message.usage`);
    records.push({ kind: 'assistant', sourceLine: index + 1 });
    latestUsage = {
      model: asString(required(message, 'model', `${field}.message`), `${field}.message.model`),
      tokens: finiteUsageNumber(usage, 'totalTokens', `${field}.message.usage`)
    };
  });
  return { runtime: 'pi', sessionId, sourcePath, recordCount: allRecords.length, latestUsage, records };
}

export function parseTranscriptTimeline(
  runtime: RuntimeKind,
  raw: string,
  sessionId: string,
  sourcePath: string
): TranscriptTimeline {
  return runtime === 'claude'
    ? parseClaudeTranscriptTimeline(raw, sessionId, sourcePath)
    : parsePiTranscriptTimeline(raw, sessionId, sourcePath);
}

export function requireTranscriptUsageTimeline(timeline: TranscriptTimeline): TranscriptUsage {
  if (timeline.latestUsage === undefined) {
    throw new BoundaryParseError(
      'transcript',
      timeline.sourcePath,
      `no ${timeline.runtime} assistant usage for session ${timeline.sessionId}`
    );
  }
  return {
    runtime: timeline.runtime,
    sessionId: timeline.sessionId,
    sourcePath: timeline.sourcePath,
    model: timeline.latestUsage.model,
    tokens: timeline.latestUsage.tokens
  };
}

export function captureTranscriptBaseline(
  runtime: RuntimeKind,
  source: TranscriptSource | undefined,
  sessionId: string
): TranscriptBaseline | undefined {
  if (source === undefined) return undefined;
  const timeline = parseTranscriptTimeline(runtime, source.raw, sessionId, source.sourcePath);
  return { sourcePath: timeline.sourcePath, recordCount: timeline.recordCount };
}

export function matchTranscriptUserTurn(
  ...[runtime, source, sessionId, baseline, promptHead]: [
    RuntimeKind,
    TranscriptSource | undefined,
    string,
    TranscriptBaseline | undefined,
    string
  ]
): TranscriptMatchResult<TranscriptUserTurn> {
  if (source === undefined || baseline === undefined) return { kind: 'abstain', reason: 'missing' };
  if (source.sourcePath !== baseline.sourcePath) return { kind: 'abstain', reason: 'rolled' };
  const timeline = parseTranscriptTimeline(runtime, source.raw, sessionId, source.sourcePath);
  if (timeline.recordCount < baseline.recordCount) return { kind: 'abstain', reason: 'rolled' };
  if (timeline.recordCount === baseline.recordCount) return { kind: 'abstain', reason: 'not-yet-flushed' };
  const match = timeline.records.find(
    (record): record is Extract<ParsedTranscriptRecord, { kind: 'user' }> =>
      record.kind === 'user' && record.sourceLine > baseline.recordCount && record.promptHead === promptHead
  );
  return match === undefined
    ? { kind: 'no-match' }
    : { kind: 'matched', value: { sourcePath: timeline.sourcePath, userLine: match.sourceLine } };
}

export function matchTranscriptAssistantTurn(
  runtime: RuntimeKind,
  source: TranscriptSource | undefined,
  sessionId: string,
  turn: TranscriptUserTurn
): TranscriptMatchResult<{ sourcePath: string; assistantLine: number }> {
  if (source === undefined) return { kind: 'abstain', reason: 'missing' };
  if (source.sourcePath !== turn.sourcePath) return { kind: 'abstain', reason: 'rolled' };
  const timeline = parseTranscriptTimeline(runtime, source.raw, sessionId, source.sourcePath);
  if (timeline.recordCount < turn.userLine) return { kind: 'abstain', reason: 'rolled' };
  const assistant = timeline.records.find(
    (record): record is Extract<ParsedTranscriptRecord, { kind: 'assistant' }> =>
      record.kind === 'assistant' && record.sourceLine > turn.userLine
  );
  if (assistant !== undefined)
    return { kind: 'matched', value: { sourcePath: timeline.sourcePath, assistantLine: assistant.sourceLine } };
  return timeline.recordCount === turn.userLine ? { kind: 'abstain', reason: 'not-yet-flushed' } : { kind: 'no-match' };
}

export function parseClaudeTranscript(raw: string, sessionId: string, sourcePath: string): TranscriptUsage {
  return requireTranscriptUsageTimeline(parseClaudeTranscriptTimeline(raw, sessionId, sourcePath));
}

export function parsePiTranscript(raw: string, sessionId: string, sourcePath: string): TranscriptUsage {
  return requireTranscriptUsageTimeline(parsePiTranscriptTimeline(raw, sessionId, sourcePath));
}

export interface TranscriptTurnEvidence {
  state: 'absent' | 'in-progress' | 'settled';
  sequence: number;
}

export function piSessionRecords(records: readonly JsonObject[], sessionId: string): readonly JsonObject[] | undefined {
  const start = records.findIndex(
    (record) => optional(record, 'type') === 'session' && optional(record, 'id') === sessionId
  );
  if (start < 0) return undefined;
  const next = records.slice(start + 1).findIndex((record) => optional(record, 'type') === 'session');
  return records.slice(start + 1, next < 0 ? undefined : start + 1 + next);
}

export function parseTranscriptTurnEvidence(request: {
  runtime: RuntimeKind;
  raw: string;
  sessionId: string;
  sourcePath: string;
}): TranscriptTurnEvidence {
  const records = parseJsonLines(request.raw, request.sourcePath);
  if (request.runtime === 'claude') {
    const turns = records
      .filter((record) => optional(record, 'sessionId') === request.sessionId)
      .filter((record) => optional(record, 'type') === 'user' || optional(record, 'type') === 'assistant');
    if (turns.length === 0) return { state: 'absent', sequence: 0 };
    return {
      state: optional(turns[turns.length - 1], 'type') === 'assistant' ? 'settled' : 'in-progress',
      sequence: turns.length
    };
  }
  const sessionRecords = piSessionRecords(records, request.sessionId);
  if (sessionRecords === undefined) return { state: 'absent', sequence: 0 };
  const turns = sessionRecords
    .filter((record) => optional(record, 'type') === 'message')
    .map((record, index): string => {
      const message = asObject(
        required(record, 'message', `${request.sourcePath}.message[${index}]`),
        `${request.sourcePath}.message[${index}].message`
      );
      return asString(
        required(message, 'role', `${request.sourcePath}.message[${index}].message`),
        `${request.sourcePath}.message[${index}].message.role`
      );
    });
  if (turns.length === 0) return { state: 'absent', sequence: 0 };
  return { state: turns[turns.length - 1] === 'assistant' ? 'settled' : 'in-progress', sequence: turns.length };
}

export type ContextDecision =
  | { kind: 'keep'; reason: 'within-ceiling' | 'slot-b-continuity' }
  | { kind: 'clear-before-next-prompt'; reason: 'over-ceiling' | 'slot-a-before-check' | 'slot-b-before-implement' };

export interface ContextPolicyInput {
  slot: Slot;
  action: DriveActionId;
  tokens: number;
  ceiling: number;
  phase: IssuePhase;
}

export function decideContextPolicy(input: ContextPolicyInput): ContextDecision {
  if (input.tokens > input.ceiling) return { kind: 'clear-before-next-prompt', reason: 'over-ceiling' };
  if (input.slot === 'a' && input.action === 'check-review-a') {
    return { kind: 'clear-before-next-prompt', reason: 'slot-a-before-check' };
  }
  if (input.slot === 'b' && input.action === 'implementation-execute') {
    return { kind: 'clear-before-next-prompt', reason: 'slot-b-before-implement' };
  }
  if (input.slot === 'b' && (input.phase === 'C-fix' || input.action === 'repair-execute')) {
    return { kind: 'keep', reason: 'slot-b-continuity' };
  }
  return { kind: 'keep', reason: 'within-ceiling' };
}

export function resolveAutoContextCeiling(runtime: RuntimeKind, contextWindow: number): number {
  return Math.floor(AUTO_CONTEXT_FRACTIONS[runtime] * contextWindow);
}

export function decideBootstrapContextSkip(alreadyConsumed: boolean): 'skip-once' | 'refuse' {
  return alreadyConsumed ? 'refuse' : 'skip-once';
}

export interface PostconditionCapture {
  phase: IssuePhase;
  status: VersionedParsedRunStatus;
  artifacts: ArtifactState;
}

export type PostconditionDecision =
  | {
      kind: 'success';
      reason: 'artifact-advance' | 'phase-progress' | 'gate-or-terminal-successor' | 'block-opened' | 'block-resolved';
    }
  | { kind: 'stop'; reason: 'blocked' | 'settled-without-progress' };

export function unresolvedBlockIds(status: VersionedParsedRunStatus): ReadonlySet<string> {
  return new Set((status.kind === 'versioned-v3' ? status.blocked.unresolved : []).map((event) => event.block_id));
}

export function openedBlockProgress(before: VersionedParsedRunStatus, after: VersionedParsedRunStatus): boolean {
  const beforeIds = unresolvedBlockIds(before);
  return after.kind === 'versioned-v3' && after.blocked.unresolved.some((event) => !beforeIds.has(event.block_id));
}

export function resolvedBlockProgress(
  blockId: string,
  before: VersionedParsedRunStatus,
  after: VersionedParsedRunStatus
): boolean {
  return (
    (before.kind !== 'versioned-v3' || !before.blocked.resolutions.has(blockId)) &&
    after.kind === 'versioned-v3' &&
    after.blocked.resolutions.has(blockId)
  );
}

export function recoveryFollowOnProgress(action: RecoveryDriveAction, after: PostconditionCapture): boolean {
  return (
    after.status.kind === 'versioned-v3' &&
    after.status.blocked.resolutions.get(action.blockId)?.resume_step === after.status.next_step
  );
}

export type PostconditionSuccessReason = Extract<PostconditionDecision, { kind: 'success' }>['reason'];

export const PHASE_PROGRESS: Readonly<Record<IssuePhase, readonly IssuePhase[]>> = {
  'P-draft': ['P-synth'],
  'P-synth': ['I-draft'],
  'I-draft': ['I-synth'],
  'I-synth': ['I-ready'],
  'I-ready': ['C-ready'],
  'C-ready': ['C-fix', 'D-merge'],
  'C-fix': ['C-ready', 'D-merge'],
  'D-merge': []
};

type DirectFingerprintActionId = Exclude<
  DriveAction['id'],
  'implementation-approve' | 'block-recovery-consult-round-planning' | 'block-recovery-consult-round-implementation'
>;

const ACTION_FINGERPRINT_SOURCE: Readonly<Record<DirectFingerprintActionId, keyof ArtifactState['fingerprints']>> = {
  'planning-position-a': 'planningA',
  'planning-rebuttal-round1-a': 'planningA',
  'planning-rebuttal-round2-a': 'planningA',
  'planning-position-b': 'planningB',
  'planning-rebuttal-round1-b': 'planningB',
  'planning-rebuttal-round2-b': 'planningB',
  'planning-rebuttal-round2-classify': 'planningPlan',
  'planning-synthesize': 'planningPlan',
  'implementation-position-a': 'implementationA',
  'implementation-rebuttal-round1-a': 'implementationA',
  'implementation-rebuttal-round2-a': 'implementationA',
  'fidelity-audit': 'implementationA',
  'implementation-position-b': 'implementationB',
  'implementation-rebuttal-round1-b': 'implementationB',
  'implementation-rebuttal-round2-b': 'implementationB',
  'implementation-rebuttal-round2-classify': 'implementationPlan',
  'implementation-synthesize': 'implementationPlan',
  'fidelity-repair': 'implementationPlan',
  'implementation-execute': 'implementationPlan',
  'check-review-a': 'implementationPlan',
  'check-review-b': 'implementationPlan',
  'repair-execute': 'implementationPlan',
  'block-recovery-plan-amendment-planning': 'planningPlan',
  'block-recovery-plan-amendment-implementation': 'implementationPlan'
};

export function actionArtifactFingerprint(action: DriveAction, artifacts: ArtifactState): string {
  if (action.id === 'implementation-approve') return `${artifacts.fidelity.verdict}:${artifacts.fidelity.fresh}`;
  if (action.id === 'block-recovery-consult-round-planning')
    return action.slot === 'a' ? artifacts.fingerprints.planningA : artifacts.fingerprints.planningB;
  if (action.id === 'block-recovery-consult-round-implementation')
    return action.slot === 'a' ? artifacts.fingerprints.implementationA : artifacts.fingerprints.implementationB;
  return artifacts.fingerprints[ACTION_FINGERPRINT_SOURCE[action.id]];
}

export interface TranscriptSource {
  sourcePath: string;
  raw: string;
}
