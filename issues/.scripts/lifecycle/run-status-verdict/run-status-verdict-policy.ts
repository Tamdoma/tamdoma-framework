#!/usr/bin/env bun

import type { IssuePhase, RunStatusToken } from '../lifecycle-model';
import {
  RUN_STATUS_PREDECESSOR_PROTOCOL,
  RUN_STATUS_PROTOCOL_V2,
  RUN_STATUS_PROTOCOL_V3,
  RUN_STATUS_PROTOCOL_V4,
  RUN_STATUS_PROTOCOL_V5,
  RUN_STATUS_PROTOCOL_V6,
  RUN_STATUS_PROTOCOL_V7,
  RUN_STATUS_PROTOCOL_V8,
  RUN_STATUS_PROTOCOL_V9
} from '../lifecycle-model';
import type {
  JsonYamlMap,
  LegacyRunStatus,
  PredecessorRunStatus,
  RunStatusCurrentVerdict,
  RunStatusDiagnosticBase,
  RunStatusJudgeContext,
  RunStatusLegacyDiagnostic,
  RunStatusLegacyVerdict,
  RunStatusMalformedDiagnostic,
  RunStatusMalformedVerdict,
  RunStatusUnsupportedFutureVerdict,
  VersionedRunStatus,
  VersionedRunStatusV2,
  VersionedRunStatusV3,
  VersionedRunStatusV4,
  VersionedRunStatusV5,
  VersionedRunStatusV6,
  VersionedRunStatusV7,
  VersionedRunStatusV8,
  VersionedRunStatusV9
} from '../run-status-model';
import type { YamlMap } from '../run-status-protocol';
import {
  RUN_STATUS_PRE_V4_RECORD_KEYS,
  RUN_STATUS_WORKFLOW_RECORD_KEYS,
  legalRunStatusSuccessors
} from '../run-status-protocol';
import {
  assertRunStatusExactKeys,
  runStatusBlockedLedger,
  runStatusDiagnosticBase,
  runStatusString,
  runStatusToken,
  throwRunStatusContentError
} from '../run-status-boundaries';
import {
  assertLegalRunStatusTokenForPhase,
  parseRunStatusMergeVerdictsForJudge,
  parseRunStatusRecordsForJudge,
  parseRunStatusV3RecordsForJudge,
  parseRunStatusV4RecordsForJudge,
  parseRunStatusV5RecordsForJudge,
  parseRunStatusV6RecordsForJudge,
  parseRunStatusV7RecordsForJudge,
  latestResolvedBlockRecovery,
  parseRunStatusV8RecordsForJudge,
  parseRunStatusV9RecordsForJudge,
  pendingResolvedBlockRecovery,
  reduceRunStatusBlockLedger
} from './run-status-ledger-codec';

export function parseVersionedRunStatusForJudge(
  record: YamlMap,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): VersionedRunStatus {
  assertRunStatusExactKeys(
    record,
    ['protocol', 'next_step', 'records', 'merge_verdicts'],
    runStatusFilePath,
    runStatusFilePath,
    context
  );
  if (record.protocol === undefined) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      `${runStatusFilePath}.protocol`,
      `Expected ${runStatusFilePath}.protocol to be present`
    );
  }
  const protocol = runStatusString(record.protocol, `${runStatusFilePath}.protocol`, runStatusFilePath, context);
  if (!isSupportedRunStatusProtocolForJudge(protocol)) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      `${runStatusFilePath}.protocol`,
      `Expected ${runStatusFilePath}.protocol to be one of ${SUPPORTED_RUN_STATUS_PROTOCOLS.join(', ')}`,
      protocol,
      SUPPORTED_RUN_STATUS_PROTOCOLS
    );
  }
  if (record.records === undefined) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      `${runStatusFilePath}.records`,
      `Expected ${runStatusFilePath}.records to be present`
    );
  }
  const nextStep = runStatusToken(record.next_step, `${runStatusFilePath}.next_step`, runStatusFilePath, context);
  const status = buildVersionedStatus(record, protocol, nextStep, runStatusFilePath, context);
  assertLegalRunStatusVerdictSuccessor(context, status, runStatusFilePath);
  return status;
}

const SUPPORTED_RUN_STATUS_PROTOCOLS = [
  RUN_STATUS_PROTOCOL_V2,
  RUN_STATUS_PROTOCOL_V3,
  RUN_STATUS_PROTOCOL_V4,
  RUN_STATUS_PROTOCOL_V5,
  RUN_STATUS_PROTOCOL_V6,
  RUN_STATUS_PROTOCOL_V7,
  RUN_STATUS_PROTOCOL_V8,
  RUN_STATUS_PROTOCOL_V9
] as const;

type SupportedRunStatusProtocol = (typeof SUPPORTED_RUN_STATUS_PROTOCOLS)[number];

function isSupportedRunStatusProtocolForJudge(protocol: string): protocol is SupportedRunStatusProtocol {
  return (SUPPORTED_RUN_STATUS_PROTOCOLS as readonly string[]).includes(protocol);
}

function parseJudgedMergeVerdicts(
  ...[record, runStatusFilePath, context]: [YamlMap, string, RunStatusJudgeContext]
): Pick<VersionedRunStatus, 'merge_verdicts'> {
  return record.merge_verdicts === undefined
    ? {}
    : {
        merge_verdicts: parseRunStatusMergeVerdictsForJudge(
          record.merge_verdicts,
          `${runStatusFilePath}.merge_verdicts`,
          runStatusFilePath,
          context
        )
      };
}

function buildVersionedStatus(
  ...[record, protocol, nextStep, runStatusFilePath, context]: [
    YamlMap,
    SupportedRunStatusProtocol,
    RunStatusToken,
    string,
    RunStatusJudgeContext
  ]
): VersionedRunStatus {
  const field = `${runStatusFilePath}.records`;
  // Field order is part of the emitted JSON contract the driver boundary asserts on, so every branch
  // writes protocol, next_step, records, merge_verdicts in that order.
  const verdicts = parseJudgedMergeVerdicts(record, runStatusFilePath, context);
  if (protocol === RUN_STATUS_PROTOCOL_V9) {
    return {
      protocol,
      next_step: nextStep,
      records: parseRunStatusV9RecordsForJudge(record.records, field, runStatusFilePath, context),
      ...verdicts
    } satisfies VersionedRunStatusV9;
  }
  if (protocol === RUN_STATUS_PROTOCOL_V8) {
    return {
      protocol,
      next_step: nextStep,
      records: parseRunStatusV8RecordsForJudge(record.records, field, runStatusFilePath, context),
      ...verdicts
    } satisfies VersionedRunStatusV8;
  }
  if (protocol === RUN_STATUS_PROTOCOL_V7) {
    return {
      protocol,
      next_step: nextStep,
      records: parseRunStatusV7RecordsForJudge(record.records, field, runStatusFilePath, context),
      ...verdicts
    } satisfies VersionedRunStatusV7;
  }
  if (protocol === RUN_STATUS_PROTOCOL_V6) {
    return {
      protocol,
      next_step: nextStep,
      records: parseRunStatusV6RecordsForJudge(record.records, field, runStatusFilePath, context),
      ...verdicts
    } satisfies VersionedRunStatusV6;
  }
  if (protocol === RUN_STATUS_PROTOCOL_V5) {
    return {
      protocol,
      next_step: nextStep,
      records: parseRunStatusV5RecordsForJudge(record.records, field, runStatusFilePath, context),
      ...verdicts
    } satisfies VersionedRunStatusV5;
  }
  if (protocol === RUN_STATUS_PROTOCOL_V4) {
    return {
      protocol,
      next_step: nextStep,
      records: parseRunStatusV4RecordsForJudge(record.records, field, runStatusFilePath, context),
      ...verdicts
    } satisfies VersionedRunStatusV4;
  }
  return protocol === RUN_STATUS_PROTOCOL_V3
    ? ({
        protocol,
        next_step: nextStep,
        records: parseRunStatusV3RecordsForJudge(record.records, field, runStatusFilePath, context),
        ...verdicts
      } satisfies VersionedRunStatusV3)
    : ({
        protocol,
        next_step: nextStep,
        records: parseRunStatusRecordsForJudge(
          record.records,
          field,
          RUN_STATUS_PRE_V4_RECORD_KEYS,
          runStatusFilePath,
          context
        ),
        ...verdicts
      } satisfies VersionedRunStatusV2);
}

export function parsePredecessorRunStatusForJudge(
  record: YamlMap,
  runStatusFilePath: string,
  context: RunStatusJudgeContext
): PredecessorRunStatus {
  assertRunStatusExactKeys(
    record,
    ['protocol', 'next_step', 'records', 'merge_verdicts'],
    runStatusFilePath,
    runStatusFilePath,
    context
  );
  const protocol = runStatusString(record.protocol, `${runStatusFilePath}.protocol`, runStatusFilePath, context);
  if (protocol !== RUN_STATUS_PREDECESSOR_PROTOCOL) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      `${runStatusFilePath}.protocol`,
      `Expected ${runStatusFilePath}.protocol to be ${RUN_STATUS_PREDECESSOR_PROTOCOL}`,
      protocol,
      [RUN_STATUS_PREDECESSOR_PROTOCOL]
    );
  }
  if (record.records === undefined) {
    throwRunStatusContentError(
      runStatusFilePath,
      context,
      `${runStatusFilePath}.records`,
      `Expected ${runStatusFilePath}.records to be present`
    );
  }
  const nextStep = runStatusToken(record.next_step, `${runStatusFilePath}.next_step`, runStatusFilePath, context);
  assertLegalRunStatusTokenForPhase(
    context.phase,
    nextStep,
    `${runStatusFilePath}.next_step`,
    runStatusFilePath,
    context
  );
  return {
    protocol: RUN_STATUS_PREDECESSOR_PROTOCOL,
    next_step: nextStep,
    records: parseRunStatusRecordsForJudge(
      record.records,
      `${runStatusFilePath}.records`,
      RUN_STATUS_WORKFLOW_RECORD_KEYS,
      runStatusFilePath,
      context
    ),
    ...(record.merge_verdicts === undefined
      ? {}
      : {
          merge_verdicts: parseRunStatusMergeVerdictsForJudge(
            record.merge_verdicts,
            `${runStatusFilePath}.merge_verdicts`,
            runStatusFilePath,
            context
          )
        })
  };
}

export function assertLegalRunStatusVerdictSuccessor(
  context: RunStatusJudgeContext,
  status: VersionedRunStatus,
  runStatusFilePath: string
): void {
  assertLegalRunStatusSuccessorForStatus(
    context.phase,
    status,
    `${runStatusFilePath}.next_step`,
    runStatusFilePath,
    context
  );
}

export function assertLegalRunStatusSuccessorForStatus(
  ...[phase, status, field, runStatusFilePath, context]: [
    IssuePhase,
    VersionedRunStatus,
    string,
    string?,
    RunStatusJudgeContext?
  ]
): void {
  const { next_step: nextStep } = status;
  if (isLegalBlockResolution(status, phase, field)) return;
  const isRecoveryPhase = RECOVERY_PHASES.has(phase);
  const pendingRecovery = isRecoveryPhase ? pendingResolvedBlockRecovery(status) : undefined;
  if (pendingRecovery?.allowedNextSteps.includes(nextStep)) return;
  if (mechanicallyDerivableSynthesisNaming(status, nextStep, isRecoveryPhase)) return;
  if (isOrdinarySuccessor(phase, nextStep, pendingRecovery !== undefined, isRecoveryPhase)) return;
  if (runStatusFilePath === undefined || context === undefined) {
    throw new Error(`Illegal run-status successor ${JSON.stringify({ field, phase, next_step: nextStep })}`);
  }
  throwRunStatusContentError(
    runStatusFilePath,
    context,
    field,
    'Illegal run-status successor',
    nextStep,
    legalRunStatusSuccessors[phase]
  );
}

// A mechanical amendment names the synthesis while its kept-complete record reads the recovery as
// already consumed, so the pending-recovery allowance never covers it. The naming is legal: it is
// exactly the state the driver derives through without a model turn.
function mechanicallyDerivableSynthesisNaming(
  status: VersionedRunStatus,
  nextStep: RunStatusToken,
  isRecoveryPhase: boolean
): boolean {
  return (
    isRecoveryPhase &&
    nextStep === 'implementation.synthesize' &&
    latestResolvedBlockRecovery(status)?.resolved.resolution_action === 'implementation-plan-amended-mechanical'
  );
}

const RECOVERY_PHASES = new Set<IssuePhase>(['I-ready', 'C-ready', 'C-fix']);
const RECOVERY_ONLY_STEPS = new Set<RunStatusToken>([
  'implementation.synthesize',
  'fidelity.audit',
  'fidelity.repair',
  'fidelity.operator-direction'
]);

function isOrdinarySuccessor(
  phase: IssuePhase,
  nextStep: RunStatusToken,
  hasPendingRecovery: boolean,
  isRecoveryPhase: boolean
): boolean {
  if (hasPendingRecovery || nextStep === 'block.resolve') return false;
  if (isRecoveryPhase && RECOVERY_ONLY_STEPS.has(nextStep)) return false;
  return legalRunStatusSuccessors[phase].includes(nextStep);
}

function isLegalBlockResolution(status: VersionedRunStatus, phase: IssuePhase, field: string): boolean {
  if (status.next_step !== 'block.resolve' || !legalRunStatusSuccessors[phase].includes('block.resolve')) return false;
  const blocked = runStatusBlockedLedger(status);
  if (blocked === undefined) return false;
  const reduction = reduceRunStatusBlockLedger(blocked.events, (eventField, message, observed, allowed) => {
    const details = JSON.stringify({ field: `${field}.${eventField}`, message, observed, allowed });
    throw new Error(`Unexpected invalid blocked ledger ${details}`);
  });
  return reduction.unresolvedOpenedEvents.length > 0;
}

export function runStatusCurrentVerdict(
  runStatusFilePath: string,
  context: RunStatusJudgeContext,
  status: VersionedRunStatus
): RunStatusCurrentVerdict {
  return {
    verdict: 'current',
    drivable: true,
    remedy: { action: 'continue' },
    diagnostic: runStatusDiagnosticBase(runStatusFilePath, context),
    status
  };
}

export function runStatusLegacyVerdict(
  runStatusFilePath: string,
  context: RunStatusJudgeContext,
  status: LegacyRunStatus | PredecessorRunStatus,
  format: RunStatusLegacyDiagnostic['format']
): RunStatusLegacyVerdict {
  return {
    verdict: 'legacy',
    drivable: false,
    remedy: { action: 'status-migrate' },
    diagnostic: { ...runStatusDiagnosticBase(runStatusFilePath, context), format },
    status
  };
}

export function runStatusUnsupportedFutureVerdict(
  runStatusFilePath: string,
  context: RunStatusJudgeContext,
  protocol: string,
  content: JsonYamlMap
): RunStatusUnsupportedFutureVerdict {
  return {
    verdict: 'unsupported-future',
    drivable: false,
    remedy: { action: 'restart-or-redeploy-stale-reader' },
    diagnostic: {
      ...runStatusDiagnosticBase(runStatusFilePath, context),
      field: `${runStatusFilePath}.protocol`,
      observedProtocol: protocol
    },
    status: { protocol, content }
  };
}

export function runStatusMalformedVerdict(
  runStatusFilePath: string,
  context: RunStatusJudgeContext,
  diagnostic: Omit<RunStatusMalformedDiagnostic, keyof RunStatusDiagnosticBase> & Partial<RunStatusDiagnosticBase>
): RunStatusMalformedVerdict {
  const {
    runStatusFilePath: ignoredRunStatusPath,
    stateFilePath: ignoredStatePath,
    phase: ignoredPhase,
    ...rest
  } = diagnostic;
  void ignoredRunStatusPath;
  void ignoredStatePath;
  void ignoredPhase;
  return {
    verdict: 'malformed',
    drivable: false,
    remedy: { action: 'halt-and-escalate' },
    diagnostic: { ...runStatusDiagnosticBase(runStatusFilePath, context), ...rest }
  };
}
