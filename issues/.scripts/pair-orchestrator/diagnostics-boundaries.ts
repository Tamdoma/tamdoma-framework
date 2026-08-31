#!/usr/bin/env bun

import type { RecoverySemanticPromptKey, SemanticPromptKey } from '../lifecycle/execution-policy';
import type { CommandRequest } from './command-boundaries';
import { BoundaryParseError, CommandExecutionError, OrchestratorRefusalError } from './command-boundaries';
import { parseDiagnosticsRecord, type CommandResult } from './diagnostics-rendering';
import type {
  BlockRouteTarget,
  CurrentDiagnosticsRunEvidence,
  CurrentDiagnosticsRunMatch,
  DiagnosticsRecord,
  Slot
} from './driver-model';
import { CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT } from './driver-model';
import type { BlockRoute } from './lifecycle-boundary-model';
import {
  classifyAgentPromptError,
  deliveredIdleAgentPrompt,
  failedDelivery,
  workingAgentPromptResultFailure,
  type DeliveryOutcome,
  type StagedDeliveryEvidence
} from './delivery-contract';

export function parseCurrentDiagnosticsRunEvidence(
  match: CurrentDiagnosticsRunMatch,
  raw: string | null,
  limit = CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT
): CurrentDiagnosticsRunEvidence {
  if (raw === null) return { kind: 'degraded', match, reason: 'diagnostics-unavailable' };
  const records: DiagnosticsRecord[] = [];
  const lines = raw.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.trim().length === 0) continue;
    if (records.length >= limit) return { kind: 'degraded', match, reason: 'diagnostics-overflow' };
    const source = `${match.filePath}:${index + 1}`;
    try {
      records.push(parseDiagnosticsRecord(line, source));
    } catch (error) {
      if (error instanceof BoundaryParseError) return { kind: 'degraded', match, reason: 'diagnostics-malformed' };
      throw error;
    }
  }
  return { kind: 'records', match, records };
}

export function maxDiagnosticsReferenceNumber(raw: string, filePath: string): number {
  return raw.split(/\r?\n/).reduce((maximum, line, index) => {
    if (line.trim().length === 0) return maximum;
    const source = `${filePath}:${index + 1}`;
    const record = parseDiagnosticsRecord(line, source);
    const match = /^d([1-9]\d*)$/.exec(record.reference);
    const referenceNumber = match === null ? Number.NaN : Number(match[1]);
    if (!Number.isSafeInteger(referenceNumber))
      throw new BoundaryParseError('diagnostics-record', source, `Invalid reference ${record.reference}`);
    return Math.max(maximum, referenceNumber);
  }, 0);
}

export class DiagnosticsOperationError extends Error {
  readonly operation: string;
  readonly targetPath: string;
  override readonly cause: Error;

  constructor(operation: string, targetPath: string, cause: Error) {
    super(`Diagnostics ${operation} failed at ${targetPath}: ${cause.message}`);
    this.name = 'DiagnosticsOperationError';
    this.operation = operation;
    this.targetPath = targetPath;
    this.cause = cause;
  }
}

export class CommandAbortedError extends Error {
  readonly request: CommandRequest;
  readonly stdout: string;
  readonly stderr: string;

  constructor(request: CommandRequest, stdout: string, stderr: string) {
    super(
      `Command aborted: ${JSON.stringify({ command: request.command, args: request.args, cwd: request.cwd, timeoutMs: request.timeoutMs, stdout, stderr })}`
    );
    this.name = 'CommandAbortedError';
    this.request = request;
    this.stdout = stdout;
    this.stderr = stderr;
  }
}

export class FailedDeliveryError extends CommandExecutionError {
  readonly delivery: Extract<DeliveryOutcome, { kind: 'failed-delivery' }>;

  constructor(error: CommandExecutionError, delivery: Extract<DeliveryOutcome, { kind: 'failed-delivery' }>) {
    super(error.request, error.failureClass, error.exitStatus, error.stdout, error.stderr, JSON.stringify(delivery));
    this.name = 'FailedDeliveryError';
    this.delivery = delivery;
  }
}

export class RawDeliveryAttemptError extends FailedDeliveryError {
  constructor(error: CommandExecutionError, delivery: Extract<DeliveryOutcome, { kind: 'failed-delivery' }>) {
    super(error, delivery);
    this.name = 'RawDeliveryAttemptError';
  }
}

export function retainCommandFailure<T>(parse: () => T, request: CommandRequest, result: CommandResult): T {
  try {
    return parse();
  } catch (error) {
    if (!(error instanceof OrchestratorRefusalError)) throw error;
    throw new OrchestratorRefusalError(
      error.reason,
      error.message,
      error.details,
      new CommandExecutionError(
        request,
        'malformed-output',
        result.exitStatus,
        result.stdout,
        result.stderr,
        error.message
      )
    );
  }
}

export function requireRetainedCommandFailure(error: Error): CommandExecutionError {
  if (error instanceof CommandExecutionError) return error;
  if (error instanceof OrchestratorRefusalError && error.commandFailure !== null) return error.commandFailure;
  throw error;
}

export function promptFailedDeliveryError(
  error: CommandExecutionError,
  request: {
    readonly pane: { readonly paneId: string };
    readonly narration?: { readonly action: string };
  },
  staged: StagedDeliveryEvidence
): FailedDeliveryError {
  return new FailedDeliveryError(
    error,
    failedDelivery({
      paneId: request.pane.paneId,
      action: request.narration?.action ?? 'submit-prompt',
      staged,
      command: {
        operation: error.request.command,
        args: error.request.args,
        cwd: error.request.cwd,
        status: error.exitStatus,
        stdout: error.stdout,
        stderr: error.stderr
      }
    })
  );
}

export function rawDeliveryAttemptError(
  error: CommandExecutionError,
  request: { paneId: string; action: string; staged: StagedDeliveryEvidence }
): RawDeliveryAttemptError {
  return new RawDeliveryAttemptError(
    error,
    failedDelivery({
      paneId: request.paneId,
      action: request.action,
      staged: request.staged,
      command: {
        operation: error.request.command,
        args: error.request.args,
        cwd: error.request.cwd,
        status: error.exitStatus,
        stdout: error.stdout,
        stderr: error.stderr
      }
    })
  );
}

export class UnsafePromptSurfaceError extends CommandExecutionError {
  constructor(request: CommandRequest, stdout: string, stderr: string) {
    super(request, 'nonzero-exit', 1, stdout, stderr, 'Raw pane delivery refused on a non-empty or non-input surface');
    this.name = 'UnsafePromptSurfaceError';
  }
}

export type LifecycleFailureClass = 'no-binding' | 'ambiguous-binding' | 'series-root' | 'propagate';

export function classifyLifecycleFailure(error: CommandExecutionError): LifecycleFailureClass {
  const output = `${error.stdout}\n${error.stderr}`;
  if (
    (error.request.args.includes('resolve') || error.request.args.includes('resolve-bootstrap')) &&
    /Series root .+ is a consult container, not a pair target/.test(output)
  )
    return 'series-root';
  if (
    (error.request.args.includes('resolve') || error.request.args.includes('resolve-bootstrap')) &&
    /Expected exactly one candidate/.test(output)
  )
    return 'ambiguous-binding';
  if (
    (error.request.args.includes('resolve') || error.request.args.includes('resolve-bootstrap')) &&
    /Expected .+ at .+ or as a leaf/.test(output)
  )
    return 'no-binding';
  return 'propagate';
}

export function requireWorkingAgentPromptResult(request: CommandRequest, result: CommandResult, paneId: string): void {
  const reason = workingAgentPromptResultFailure(result.stdout, `herdr agent prompt ${paneId}`);
  if (reason === null) return;
  throw new CommandExecutionError(
    request,
    'agent-not-working',
    result.exitStatus,
    result.stdout,
    result.stderr,
    reason
  );
}

export function isAgentNotReadyFailure(error: CommandExecutionError): boolean {
  return error.exitStatus !== null && error.exitStatus !== 0 && classifyAgentPromptError(error) === 'agent_not_ready';
}

// A prompt herdr reports as stalled and one it delivers while the agent is still idle are the same
// condition seen from two sides: the text reached the pane and the turn was not seen to start. Both
// admit the same delivery evidence, so both reach the committed-despite-stall recovery.
export function isAgentPromptStalledFailure(error: CommandExecutionError): boolean {
  if (error.failureClass === 'agent-not-working') return deliveredIdleAgentPrompt(error.stdout, 'agent prompt result');
  return (
    error.exitStatus !== null && error.exitStatus !== 0 && classifyAgentPromptError(error) === 'agent_prompt_stalled'
  );
}

// The pair driver's vocabulary door for the semantic step keys. They are defined next to the
// execution policy they key, in `lifecycle/execution-policy.ts`, so the lifecycle domain can resolve
// a policy for a context packet without importing the pair driver.
export type { ConfiguredPromptKey, RecoverySemanticPromptKey, SemanticPromptKey } from '../lifecycle/execution-policy';

export const MERGE_LANE_PROMPT_KEYS = ['merge.execute', 'merge.shared-logic-hold'] as const;

export type RecoveryActionId =
  | 'block-recovery-consult-round-planning'
  | 'block-recovery-consult-round-implementation'
  | 'block-recovery-plan-amendment-planning'
  | 'block-recovery-plan-amendment-implementation';

// Only the routes that dispatch their own recovery pass have a spec. The house-rule routes
// (`operator-decision`, `pre-existing-quality-failure`) name no phase folder and no successor: they
// park (W4).
export type RecoveryRouteKind = Extract<BlockRoute, { route_target: BlockRouteTarget }>['kind'];

export type RecoveryActionKey = `${RecoveryRouteKind}:${BlockRouteTarget}`;

export interface RecoveryActionSpec {
  id: RecoveryActionId;
  semanticKey: RecoverySemanticPromptKey;
  skill: 'consult-issue';
  phaseFolder: BlockRouteTarget;
  action: RecoveryRouteKind;
  fingerprint: 'planning-slot' | 'planning-plan' | 'implementation-slot' | 'implementation-plan';
}

export const RECOVERY_ACTION_SPECS: Readonly<Record<RecoveryActionKey, RecoveryActionSpec>> = {
  'consult-round:planning': {
    id: 'block-recovery-consult-round-planning',
    semanticKey: 'block_recovery_consult_round_planning',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    action: 'consult-round',
    fingerprint: 'planning-slot'
  },
  'consult-round:implementation': {
    id: 'block-recovery-consult-round-implementation',
    semanticKey: 'block_recovery_consult_round_implementation',
    skill: 'consult-issue',
    phaseFolder: 'implementation',
    action: 'consult-round',
    fingerprint: 'implementation-slot'
  },
  'plan-amendment:planning': {
    id: 'block-recovery-plan-amendment-planning',
    semanticKey: 'block_recovery_plan_amendment_planning',
    skill: 'consult-issue',
    phaseFolder: 'planning',
    action: 'plan-amendment',
    fingerprint: 'planning-plan'
  },
  'plan-amendment:implementation': {
    id: 'block-recovery-plan-amendment-implementation',
    semanticKey: 'block_recovery_plan_amendment_implementation',
    skill: 'consult-issue',
    phaseFolder: 'implementation',
    action: 'plan-amendment',
    fingerprint: 'implementation-plan'
  }
};

export const RECOVERY_PROMPT_DEFAULTS: Readonly<Record<RecoverySemanticPromptKey, string>> = Object.fromEntries(
  Object.values(RECOVERY_ACTION_SPECS).map((spec): readonly [RecoverySemanticPromptKey, string] => [
    spec.semanticKey,
    '{skill} {phase_folder} slot {slot} target {target_path} block {block_id}'
  ])
) as Readonly<Record<RecoverySemanticPromptKey, string>>;

export type ArtifactAction =
  | 'unified-position-a'
  | 'unified-position-b'
  | 'unified-rebuttal-a'
  | 'unified-rebuttal-b'
  | 'unified-escalation-classify'
  | 'unified-align'
  | 'unified-synthesize'
  | 'planning-position-a'
  | 'planning-position-b'
  | 'planning-align'
  | 'planning-rebuttal-round1-a'
  | 'planning-rebuttal-round1-b'
  | 'planning-rebuttal-round2-classify'
  | 'planning-rebuttal-round2-a'
  | 'planning-rebuttal-round2-b'
  | 'planning-synthesize'
  | 'implementation-position-a'
  | 'implementation-position-b'
  | 'implementation-rebuttal-round1-classify'
  | 'implementation-rebuttal-round1-a'
  | 'implementation-rebuttal-round1-b'
  | 'implementation-rebuttal-round2-classify'
  | 'implementation-rebuttal-round2-a'
  | 'implementation-rebuttal-round2-b'
  | 'implementation-synthesize'
  | 'implementation-approve'
  | 'fidelity-audit'
  | 'fidelity-repair'
  | 'implementation-execute'
  | 'check-review-a'
  | 'check-review-b'
  | 'repair-execute';

export type DriveActionId = ArtifactAction | RecoveryActionId;
export type BootstrapActionId = 'seed-import';

export const BOOTSTRAP_ACTION_SPEC = {
  id: 'seed-import',
  semanticKey: 'seed_import',
  skill: 'consult-issue',
  owner: 'a',
  placeholders: ['skill', 'slot', 'target_path']
} as const;

export interface ActionSpec {
  semanticKey: SemanticPromptKey;
  skill: 'consult-issue' | 'implement-issue' | 'check-issue';
  phaseFolder: 'planning' | 'implementation';
  owner: Slot | 'both' | 'review-sequence';
}
