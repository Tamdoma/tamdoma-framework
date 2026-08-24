#!/usr/bin/env bun

import type { IssuePhase, OrchestratorContextPolicy, WorkflowRunStatusRecordKey } from '../lifecycle';
import { BoundaryParseError, asObject, asString, optional, required } from './command-boundaries';
import type { ConfiguredPromptKey } from './diagnostics-boundaries';
import type { DriverRunStatusToken, JsonObject, RuntimeKind, Slot } from './driver-model';
import { AUTO_CONTEXT_FRACTIONS } from './driver-model';
import { resolveExecutionPolicy } from '../lifecycle/execution-policy';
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
  let cumulativeCostUsd: number | undefined;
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
    // The turn's own price, summed as the session goes. A turn that reports no cost block leaves the
    // running total where it was rather than contributing a zero nobody measured.
    const cost = optional(usage, 'cost');
    if (cost !== undefined) {
      const total = finiteUsageNumber(
        asObject(cost, `${field}.message.usage.cost`),
        'total',
        `${field}.message.usage.cost`
      );
      cumulativeCostUsd = (cumulativeCostUsd ?? 0) + total;
    }
  });
  return {
    runtime: 'pi',
    sessionId,
    sourcePath,
    recordCount: allRecords.length,
    latestUsage,
    ...(cumulativeCostUsd === undefined ? {} : { cumulativeCostUsd }),
    records
  };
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
    tokens: timeline.latestUsage.tokens,
    ...(timeline.latestUsage.breakdown === undefined ? {} : { breakdown: timeline.latestUsage.breakdown }),
    ...(timeline.cumulativeCostUsd === undefined ? {} : { cumulativeCostUsd: timeline.cumulativeCostUsd })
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

// A Claude pane reads `done` while the runtime produces its compaction summary, and pane status
// alone cannot tell that apart from a finished turn — which is how a compaction flap gets read as
// completion. The transcript can tell them apart: a compaction boundary with no assistant record
// after it means the turn is mid-compaction, so any settled sample taken there is not completion
// evidence. Pi emits no compaction record at all (see `action-telemetry.ts`), so the answer for a
// pi pane is a truthful `false` rather than an unknown.
export function transcriptCompactionPending(request: {
  runtime: RuntimeKind;
  sessionId: string;
  source: TranscriptSource | undefined;
}): boolean {
  const source = request.source;
  if (source === undefined || request.runtime !== 'claude') return false;
  const records = parseJsonLines(source.raw, source.sourcePath).filter(
    (record) => record.sessionId === request.sessionId
  );
  const boundary = records.reduce<number>(
    (found, record, index) => (record.isCompactSummary === true ? index : found),
    -1
  );
  return boundary < 0 ? false : !records.slice(boundary + 1).some((record) => record.type === 'assistant');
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

export type ContextClearReason = 'over-ceiling' | 'phase-boundary' | 'operator-stall' | 'fresh-step';

// Host-neutral: a decision states that the pane must resume from a reset context before its next
// prompt. Which command achieves that is the adapter's business — pi submits an acknowledged
// in-place clear, Claude adopts a successor session — so nothing here assumes a session id changes.
export type ContextDecision =
  | { kind: 'keep'; reason: 'within-ceiling'; shadowClearReason?: 'fresh-step' }
  | { kind: 'keep'; reason: 'warm-chain'; chainedAfter: ConfiguredPromptKey }
  | { kind: 'clear-before-next-prompt'; reason: ContextClearReason };

export interface ContextPolicyInput {
  policy: OrchestratorContextPolicy;
  // The incoming dispatch, and the last dispatch this pane settled. `implementation_approve` is
  // code-owned rather than configured, so it carries no execution-policy row and no boundary.
  semanticKey: ConfiguredPromptKey | undefined;
  previousSemanticKey: ConfiguredPromptKey | undefined;
  // The prior step this dispatch may chain warm off, as the reducer marked it. The hop chains only
  // when that is also the step the pane actually settled last.
  chainAfter: ConfiguredPromptKey | undefined;
  // Set when this pane has sat at an operator-gated stall since its last dispatch.
  operatorStall: boolean;
  tokens: number;
  ceiling: number;
}

function crossesDurableBoundary(input: ContextPolicyInput): boolean {
  const entering = input.semanticKey !== undefined && resolveExecutionPolicy(input.semanticKey).contextBoundaryBefore;
  const left =
    input.previousSemanticKey !== undefined && resolveExecutionPolicy(input.previousSemanticKey).contextBoundaryAfter;
  return entering || left;
}

// A warm chain is the one exception to per-step clearing: the pane's last settled step is exactly
// the material the incoming step needs, so the hop keeps its context and skips the reset
// choreography. A durable boundary still wins — chaining is a cost decision, and the boundary set is
// a correctness one — so a chain mark can never erase one.
function chainsWarm(input: ContextPolicyInput): ConfiguredPromptKey | undefined {
  return input.chainAfter !== undefined &&
    input.chainAfter === input.previousSemanticKey &&
    !crossesDurableBoundary(input)
    ? input.chainAfter
    : undefined;
}

export function decideContextPolicy(input: ContextPolicyInput): ContextDecision {
  if (input.tokens > input.ceiling) return { kind: 'clear-before-next-prompt', reason: 'over-ceiling' };
  if (input.policy === 'ceiling-only') return { kind: 'keep', reason: 'within-ceiling' };
  if (input.operatorStall) return { kind: 'clear-before-next-prompt', reason: 'operator-stall' };
  const chainedAfter = chainsWarm(input);
  if (chainedAfter !== undefined) return { kind: 'keep', reason: 'warm-chain', chainedAfter };
  if (input.policy === 'per-step') return { kind: 'clear-before-next-prompt', reason: 'fresh-step' };
  if (crossesDurableBoundary(input)) return { kind: 'clear-before-next-prompt', reason: 'phase-boundary' };
  // An unmarked hop onto the step the pane just settled is a retry, not a resume: the settled turn
  // already failed to move this step's surface in this context, and a consult step re-entered over
  // its own residue is no longer independent of what that context exposed. The reducer marks the
  // one legitimate same-step hop — the resumed interview — as a chain, which keeps above.
  if (input.semanticKey !== undefined && input.semanticKey === input.previousSemanticKey) {
    return { kind: 'clear-before-next-prompt', reason: 'fresh-step' };
  }
  // Stage 2 shadow mode: under `per-phase` the per-step decision is computed and recorded so the
  // ledger can price Stage 3, but it is never executed.
  return { kind: 'keep', reason: 'within-ceiling', shadowClearReason: 'fresh-step' };
}

// The operator-gated stalls that end a pane's useful context. A pane parked at one of these resumes
// long after any prompt-cache prefix has expired and after the operator has changed the durable
// inputs the resuming pass re-reads, so it resumes from a reset context rather than paying to carry
// a transcript nothing will consult. `operator.answers.wait` is deliberately absent: the position
// interview it stalls resumes in the same pane on the operator's own answers, and that hop is the
// warm chain the reducer marks instead.
const OPERATOR_STALL_CONTEXT_BOUNDARIES: ReadonlySet<DriverRunStatusToken> = new Set<DriverRunStatusToken>([
  'park.hold',
  'park.release',
  'planning.approve',
  'implementation.approve',
  'fidelity.operator-direction',
  'merge.approve',
  'merge.park',
  'merge.shared-logic-hold'
]);

export function operatorStallEndsContext(token: DriverRunStatusToken): boolean {
  return OPERATOR_STALL_CONTEXT_BOUNDARIES.has(token);
}

// Panes are identified for the stall by target and slot rather than by live endpoint: the point of
// the mark is to survive the whole stall, and a session id can rotate underneath it.
export function operatorStallKey(target: string, slot: Slot): string {
  return `${target}|${slot}`;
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

// The success reasons as a runtime list, because a durable-outcome start evidence carries one of
// them across a process boundary and its codec needs the values, not just the type.
export const POSTCONDITION_SUCCESS_REASONS = [
  'artifact-advance',
  'record-advance',
  'phase-progress',
  'gate-or-terminal-successor',
  'block-opened',
  'block-resolved'
] as const;

export type PostconditionSuccessReason = (typeof POSTCONDITION_SUCCESS_REASONS)[number];

export type PostconditionDecision =
  | { kind: 'success'; reason: PostconditionSuccessReason }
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

// The multi-record success contract (W7). A classification step's deliverable is its completion
// record, not an artifact: the round-1 gate recording `required` writes nothing at all, and a
// verdict of `not-required` continues into the synthesis inside the same invocation and so satisfies
// two records from one delivered action. Both are invisible to the single-artifact fingerprint.
//
// The table is closed to the classification actions on purpose. Everywhere else the artifact is the
// deliverable, and a completion record written over an unchanged artifact is the "claimed done, wrote
// nothing" case the fingerprint check exists to catch.
export const MULTI_RECORD_ADVANCE_KEYS: Readonly<
  Partial<Record<DriveAction['id'], readonly WorkflowRunStatusRecordKey[]>>
> = {
  'unified-escalation-classify': ['unified.escalation.classify', 'unified.synthesize'],
  'planning-rebuttal-round2-classify': ['planning.rebuttal.round2.classify', 'planning.synthesize'],
  'implementation-rebuttal-round1-classify': ['implementation.rebuttal.round1.classify', 'implementation.synthesize'],
  'implementation-rebuttal-round2-classify': ['implementation.rebuttal.round2.classify', 'implementation.synthesize']
};

export function completionRecordsAdvanced(
  action: DriveAction,
  before: VersionedParsedRunStatus,
  after: VersionedParsedRunStatus
): boolean {
  const keys = MULTI_RECORD_ADVANCE_KEYS[action.id];
  return keys !== undefined && keys.some((key) => before.records[key] !== after.records[key]);
}

export const PHASE_PROGRESS: Readonly<Record<IssuePhase, readonly IssuePhase[]>> = {
  'P-draft': ['P-synth'],
  // `I-synth` is the unified lane's exit, matching `allowedTransitions`.
  'P-synth': ['I-draft', 'I-synth'],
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
  'unified-position-a': 'planningA',
  'unified-rebuttal-a': 'planningA',
  'unified-position-b': 'planningB',
  'unified-rebuttal-b': 'planningB',
  'unified-escalation-classify': 'planningPlan',
  'unified-align': 'planningAlignment',
  'planning-align': 'planningAlignment',
  'unified-synthesize': 'implementationPlan',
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
  'implementation-rebuttal-round1-classify': 'implementationPlan',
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
