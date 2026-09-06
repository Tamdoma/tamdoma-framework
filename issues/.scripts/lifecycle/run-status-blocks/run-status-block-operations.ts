#!/usr/bin/env bun

import type {
  IssuesConfig,
  OpenedRunStatusBlockEvent,
  RunStatusBlockEvent,
  RunStatusBlockHouseRuleRouteKind,
  RunStatusBlockResolutionAction,
  RunStatusBlockResumeStep,
  RunStatusBlockRoute,
  RunStatusBlockSourceStep,
  RunStatusToken
} from '../lifecycle-model';
import {
  RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS,
  RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS,
  RUN_STATUS_BLOCK_RECOVERY_STEPS,
  RUN_STATUS_BLOCK_RESOLUTION_ACTIONS,
  RUN_STATUS_BLOCK_ROUTE_KINDS,
  RUN_STATUS_BLOCK_ROUTE_TARGETS,
  RUN_STATUS_BLOCK_SOURCE_STEPS
} from '../lifecycle-model';
import type {
  JsonYamlMap,
  JsonYamlValue,
  PresentRunStatusRead,
  RunStatusRecords,
  VersionedRunStatus
} from '../run-status-model';
import {
  EXECUTION_RECORD_KEYS,
  RUN_STATUS_SLOTS,
  YamlContentError,
  assertExactKeys,
  legalRunStatusSuccessors
} from '../run-status-protocol';
import type { RunStatusTarget } from '../repository-discovery';
import { copyRunStatusBlockRoute, runStatusBlockedLedger } from '../run-status-boundaries';
import { assertLegalRunStatusSuccessorForStatus, reduceRunStatusBlockLedger } from '../run-status-verdict';
import { createVersionedRunStatus, resolveRunStatusTarget, runStatusTargetKey } from '../run-status-store';
import { copyRunStatusRecords } from '../run-status-boundaries';
import { mutateRunStatus } from '../merge-status-reconciliation';
import { invalidateRunStatusRecord, withoutRunStatusRecordKeys } from '../run-status-transitions';
import { houseRuleForBlockRoute } from '../creation-gate-policy';
import { readConfig } from '../config-state-codec';
import { judgeEnvironmentalOpen } from './environmental-probe';
import { QUALITY_FAILURE_UNVERIFIED_NOTICE, qualityFailureEvidence } from './quality-failure-evidence';
import { runStatusBlockConditionKey, settledRunStatusBlockConditions } from './settled-block-conditions';
import type {
  OpenRunStatusBlockInput,
  OpenRunStatusBlockRequest,
  ResolveRunStatusBlockInput
} from './run-status-block-contract';
import {
  blockCommandBlockId,
  blockCommandClosedString,
  blockCommandText,
  parseRunStatusBlockCommandMap,
  throwRunStatusBlockCommandError
} from './run-status-block-contract';

export function parseOpenRunStatusBlockInput(target: RunStatusTarget, params: string): OpenRunStatusBlockInput {
  const record = parseRunStatusBlockCommandMap('open-block', target, params);
  try {
    assertExactKeys(
      record,
      ['source_step', 'slot', 'blocking_clause', 'evidence', 'route', 'verification_entry'],
      'open-block.params'
    );
  } catch (error) {
    if (error instanceof YamlContentError) {
      return throwRunStatusBlockCommandError(
        'open-block',
        target,
        params,
        error.field,
        error.message,
        error.observed,
        error.allowed
      );
    }
    throw error;
  }
  const route = parseOpenRunStatusBlockRoute(target, params, record.route);
  return {
    source_step: blockCommandClosedString(
      'open-block',
      target,
      params,
      record.source_step,
      'open-block.params.source_step',
      RUN_STATUS_BLOCK_SOURCE_STEPS
    ),
    slot: blockCommandClosedString(
      'open-block',
      target,
      params,
      record.slot,
      'open-block.params.slot',
      RUN_STATUS_SLOTS
    ),
    blocking_clause: blockCommandText(
      'open-block',
      target,
      params,
      record.blocking_clause,
      'open-block.params.blocking_clause'
    ),
    evidence: blockCommandText('open-block', target, params, record.evidence, 'open-block.params.evidence'),
    route,
    ...(record.verification_entry === undefined
      ? {}
      : {
          verification_entry: blockCommandText(
            'open-block',
            target,
            params,
            record.verification_entry,
            'open-block.params.verification_entry'
          )
        })
  };
}

function assertOpenBlockRouteKeys(
  target: RunStatusTarget,
  params: string,
  routeRecord: JsonYamlMap,
  allowedKeys: readonly string[]
): void {
  try {
    assertExactKeys(routeRecord, allowedKeys, 'open-block.params.route');
  } catch (error) {
    if (error instanceof YamlContentError) {
      throwRunStatusBlockCommandError(
        'open-block',
        target,
        params,
        error.field,
        error.message,
        error.observed,
        error.allowed
      );
    }
    throw error;
  }
}

function parseOpenRunStatusBlockRoute(
  target: RunStatusTarget,
  params: string,
  value: JsonYamlValue
): RunStatusBlockRoute {
  const routeRecord = parseRunStatusBlockCommandMap('open-block', target, JSON.stringify(value));
  const routeKind = blockCommandClosedString(
    'open-block',
    target,
    params,
    routeRecord.kind,
    'open-block.params.route.kind',
    RUN_STATUS_BLOCK_ROUTE_KINDS
  );
  if (routeKind === 'operator-decision') {
    assertOpenBlockRouteKeys(target, params, routeRecord, ['kind', 'necessity']);
    return {
      kind: 'operator-decision',
      necessity: blockCommandText(
        'open-block',
        target,
        params,
        routeRecord.necessity,
        'open-block.params.route.necessity'
      )
    };
  }
  if (routeKind === 'pre-existing-quality-failure') {
    assertOpenBlockRouteKeys(target, params, routeRecord, ['kind']);
    return { kind: 'pre-existing-quality-failure' };
  }
  if (routeKind === 'environmental') {
    assertOpenBlockRouteKeys(target, params, routeRecord, ['kind', 'wall', 'failing_check']);
    const failingCheck = blockCommandText(
      'open-block',
      target,
      params,
      routeRecord.failing_check,
      'open-block.params.route.failing_check'
    );
    if (/^bun(?:\s+--no-install)?\s+run\s/.test(failingCheck.trim())) {
      throwRunStatusBlockCommandError(
        'open-block',
        target,
        params,
        'open-block.params.route.failing_check',
        'a bare `bun run` check cannot replay from the repo root (no package.json)',
        failingCheck,
        [`cd ${readConfig(target.controlRoot).scripts_dir} && <check>`]
      );
    }
    return {
      kind: 'environmental',
      wall: blockCommandText('open-block', target, params, routeRecord.wall, 'open-block.params.route.wall'),
      failing_check: failingCheck
    };
  }
  assertOpenBlockRouteKeys(target, params, routeRecord, ['kind', 'route_target']);
  return {
    kind: routeKind,
    route_target: blockCommandClosedString(
      'open-block',
      target,
      params,
      routeRecord.route_target,
      'open-block.params.route.route_target',
      RUN_STATUS_BLOCK_ROUTE_TARGETS
    )
  };
}

export function parseResolveRunStatusBlockInput(target: RunStatusTarget, params: string): ResolveRunStatusBlockInput {
  const record = parseRunStatusBlockCommandMap('resolve-block', target, params);
  try {
    assertExactKeys(record, ['block_id', 'slot', 'resolution_action', 'resume_step'], 'resolve-block.params');
  } catch (error) {
    if (error instanceof YamlContentError) {
      return throwRunStatusBlockCommandError(
        'resolve-block',
        target,
        params,
        error.field,
        error.message,
        error.observed,
        error.allowed
      );
    }
    throw error;
  }
  return {
    block_id: blockCommandBlockId('resolve-block', target, params, record.block_id, 'resolve-block.params.block_id'),
    slot: blockCommandClosedString(
      'resolve-block',
      target,
      params,
      record.slot,
      'resolve-block.params.slot',
      RUN_STATUS_SLOTS
    ),
    resolution_action: blockCommandClosedString(
      'resolve-block',
      target,
      params,
      record.resolution_action,
      'resolve-block.params.resolution_action',
      RUN_STATUS_BLOCK_RESOLUTION_ACTIONS
    ),
    resume_step: blockCommandClosedString(
      'resolve-block',
      target,
      params,
      record.resume_step,
      'resolve-block.params.resume_step',
      [...RUN_STATUS_BLOCK_SOURCE_STEPS, ...RUN_STATUS_BLOCK_RECOVERY_STEPS] as const
    )
  };
}

export function assertOpenRunStatusBlockSource(
  target: RunStatusTarget,
  current: VersionedRunStatus | undefined,
  params: string,
  input: OpenRunStatusBlockInput
): void {
  const settled = settledRunStatusBlockConditions(runStatusBlockedLedger(current)?.events ?? []);
  if (settled.has(runStatusBlockConditionKey(input))) {
    throwRunStatusBlockCommandError(
      'open-block',
      target,
      params,
      'open-block.params.blocking_clause',
      'An operator already resolved this condition, so it cannot open a new block',
      input.blocking_clause,
      [`a clause not already settled for ${input.source_step}/${input.slot}/${input.route.kind}`]
    );
  }
  if (!legalRunStatusSuccessors[target.phase].includes(input.source_step)) {
    throwRunStatusBlockCommandError(
      'open-block',
      target,
      params,
      'open-block.params.source_step',
      'Illegal source step for the current phase',
      input.source_step,
      legalRunStatusSuccessors[target.phase]
    );
  }
  const requiredSlot = input.source_step === 'check.review' ? input.slot : 'b';
  if (input.slot !== requiredSlot) {
    throwRunStatusBlockCommandError(
      'open-block',
      target,
      params,
      'open-block.params.slot',
      'Illegal source owner slot',
      input.slot,
      [requiredSlot]
    );
  }
  if (current !== undefined && current.next_step !== input.source_step && current.next_step !== 'block.resolve') {
    throwRunStatusBlockCommandError(
      'open-block',
      target,
      params,
      'open-block.params.source_step',
      'Open block requires the source step or an active block.resolve',
      current.next_step,
      [input.source_step, 'block.resolve']
    );
  }
}

export function nextRunStatusBlockId(): string {
  return crypto.randomUUID();
}

export function nextRunStatusBlockTimestamp(): string {
  return new Date().toISOString();
}

// The house-rule application (W4). A route with an automatic recovery is untouched — the driver
// drives it. A route without one is decided by the closed table at the moment the block opens, which
// is what makes "record debt and proceed" cost no operator wait and no extra pass: the block is
// opened and closed in the same write, and the pass that called `open-block` reads its own source
// step back as the next step and continues. Everything else parks, and parking is the same opened
// block the driver has always seen.
function houseRuleClosure(
  route: RunStatusBlockRoute,
  config: IssuesConfig,
  opened: OpenedRunStatusBlockEvent
): { events: readonly RunStatusBlockEvent[]; nextStep: RunStatusToken } {
  const recoverable = (RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS as readonly string[]).includes(route.kind);
  // A preflight kind is not in the house-rule table at all: it always parks, and only the scripted
  // preflight verb un-parks it.
  const preflight = (RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS as readonly string[]).includes(route.kind);
  if (
    recoverable ||
    preflight ||
    houseRuleForBlockRoute(config, route.kind as RunStatusBlockHouseRuleRouteKind) === 'park'
  ) {
    return { events: [opened], nextStep: 'block.resolve' };
  }
  return {
    events: [
      opened,
      {
        event: 'resolved',
        block_id: opened.block_id,
        slot: opened.slot,
        recorded_at: opened.recorded_at,
        resolution_action: 'house-rule-debt',
        resume_step: opened.source_step
      }
    ],
    nextStep: opened.source_step
  };
}

// The probe runs here, between parsing and the mutation, for two reasons. `mutateRunStatus` holds
// the run-status file lock for the whole callback, so a minutes-long probe inside it holds the lock
// for minutes; and `parseOpenRunStatusBlockInput` must stay pure, since every other caller of it
// only wants the input read.
function probedOpenRunStatusBlockInput(
  target: RunStatusTarget,
  request: OpenRunStatusBlockRequest,
  input: OpenRunStatusBlockInput
): OpenRunStatusBlockInput {
  if (input.route.kind !== 'environmental') return input;
  if (request.routeEvidence !== undefined)
    return { ...input, route: { ...input.route, probe: request.routeEvidence.probe } };
  const params = request.params;
  const verdict = judgeEnvironmentalOpen(target, input.route.failing_check);
  if (verdict.refusal !== undefined) {
    throwRunStatusBlockCommandError(
      'open-block',
      target,
      params,
      'open-block.params.route.kind',
      verdict.refusal.message,
      undefined,
      verdict.refusal.allowed
    );
  }
  return { ...input, route: { ...input.route, probe: verdict.probe } };
}

// The same shape as the probe above and for the same reason: a route that states a machine fact has
// that fact established here, between parsing and the mutation, rather than taken from the prose the
// pass wrote. The probe RUNS the check; this one reads the run the pass already recorded.
function qualityEvidenceOpenRunStatusBlockInput(
  target: RunStatusTarget,
  params: string,
  input: OpenRunStatusBlockInput
): OpenRunStatusBlockInput {
  const { verification_entry: entryId, ...rest } = input;
  if (rest.route.kind !== 'pre-existing-quality-failure') {
    if (entryId === undefined) return rest;
    return throwRunStatusBlockCommandError(
      'open-block',
      target,
      params,
      'open-block.params.verification_entry',
      'only a pre-existing-quality-failure route stands on a recorded run',
      entryId,
      ['pre-existing-quality-failure']
    );
  }
  const verdict = qualityFailureEvidence({
    controlRoot: target.controlRoot,
    targetKey: runStatusTargetKey(target),
    entryId,
    evidence: rest.evidence
  });
  if (verdict.outcome === 'refused') {
    return throwRunStatusBlockCommandError(
      'open-block',
      target,
      params,
      'open-block.params.verification_entry',
      verdict.message,
      entryId,
      verdict.allowed
    );
  }
  // An uncited block still opens. Lanes are writing this surface live and a hard refusal would park
  // every pass still on the old shape, so the notice records that nothing confirms the cause and the
  // refusal waits for a board cycle with no notices.
  if (verdict.outcome === 'unverified') console.log(`open-block: ${QUALITY_FAILURE_UNVERIFIED_NOTICE}`);
  return { ...rest, evidence: verdict.evidence };
}

export function openRunStatusBlock(request: OpenRunStatusBlockRequest): PresentRunStatusRead {
  const target = resolveRunStatusTarget(request);
  const parsed = parseOpenRunStatusBlockInput(target, request.params);
  const input = probedOpenRunStatusBlockInput(
    target,
    request,
    qualityEvidenceOpenRunStatusBlockInput(target, request.params, parsed)
  );
  const config = readConfig(target.controlRoot);
  return mutateRunStatus({
    target,
    requireExisting: false,
    mutate: (lockedTarget, current) => {
      assertOpenRunStatusBlockSource(lockedTarget, current, request.params, input);
      const blocked = runStatusBlockedLedger(current) ?? { events: [] };
      const openedEvent: OpenedRunStatusBlockEvent = {
        event: 'opened',
        block_id: nextRunStatusBlockId(),
        source_step: input.source_step,
        slot: input.slot,
        recorded_at: nextRunStatusBlockTimestamp(),
        blocking_clause: input.blocking_clause,
        evidence: input.evidence,
        route: copyRunStatusBlockRoute(input.route)
      };
      const closure = houseRuleClosure(input.route, config, openedEvent);
      const events = [...blocked.events, ...closure.events];
      // A house rule that records debt proceeds only when its own block is the whole reason the lane
      // stopped. An earlier unresolved block still parks the target, exactly as `resolve-block` holds
      // `block.resolve` until the last one closes: otherwise a debt opened after two plan amendments
      // would resume `implementation.execute` against a plan those amendments have not been applied to.
      const remaining = reduceRunStatusBlockLedger(events, (field, message, observed, allowed) =>
        throwRunStatusBlockCommandError(
          'open-block',
          lockedTarget,
          request.params,
          `open-block.params.${field}`,
          message,
          observed,
          allowed
        )
      ).unresolvedOpenedEvents;
      const nextStatus = createVersionedRunStatus(
        remaining.length === 0 ? closure.nextStep : 'block.resolve',
        copyRunStatusRecords(current?.records),
        current?.merge_verdicts,
        { events }
      );
      assertLegalRunStatusSuccessorForStatus(lockedTarget.phase, nextStatus, `${lockedTarget.repoPath}.next_step`);
      return nextStatus;
    }
  });
}

export function invalidatedRecordsForResolvedBlock(
  current: VersionedRunStatus,
  resolutionAction: RunStatusBlockResolutionAction,
  resumeStep: RunStatusBlockResumeStep,
  sourceStep: RunStatusBlockSourceStep
): { records: RunStatusRecords; clearMergeVerdicts: boolean } {
  // The amended synthesize record itself must clear too: the invalidation rule is written for the
  // re-recording path, where the key is overwritten anyway. Here nothing overwrites it, and a stale
  // `complete` makes `pendingResolvedBlockRecovery` read the new recovery as already consumed, which
  // refuses the resume step for every amendment after the first on the same target.
  if (resolutionAction === 'implementation-plan-amended') {
    const invalidated = invalidateRunStatusRecord(copyRunStatusRecords(current.records), 'implementation.synthesize');
    return { ...invalidated, records: withoutRunStatusRecordKeys(invalidated.records, ['implementation.synthesize']) };
  }
  // The mechanical amendment keeps `implementation.synthesize` on purpose: the plan edit needs no
  // re-synthesis, so the kept `complete` is what lets `pendingResolvedBlockRecovery` read the
  // recovery as consumed and the driver derive the completion without a model turn. The record that
  // clears is the opening's source step — the step the derived completion returns the target to —
  // exactly as a resumed source clears its own.
  if (resolutionAction === 'implementation-plan-amended-mechanical') {
    const sourceExecutionKey = EXECUTION_RECORD_KEYS.find((key) => key === sourceStep);
    const records = copyRunStatusRecords(current.records);
    return {
      records: sourceExecutionKey === undefined ? records : withoutRunStatusRecordKeys(records, [sourceExecutionKey]),
      clearMergeVerdicts: false
    };
  }
  if (resolutionAction === 'planning-plan-amended') {
    const invalidated = invalidateRunStatusRecord(copyRunStatusRecords(current.records), 'planning.synthesize');
    return { ...invalidated, records: withoutRunStatusRecordKeys(invalidated.records, ['planning.synthesize']) };
  }
  if (
    resolutionAction === 'resume-source' ||
    resolutionAction === 'environmental-preflight-cleared' ||
    resolutionAction === 'prior-packet-fence-exempted'
  ) {
    const resumedExecutionKey = EXECUTION_RECORD_KEYS.find((key) => key === resumeStep);
    const records = copyRunStatusRecords(current.records);
    return {
      records: resumedExecutionKey === undefined ? records : withoutRunStatusRecordKeys(records, [resumedExecutionKey]),
      clearMergeVerdicts: false
    };
  }
  return { records: copyRunStatusRecords(current.records), clearMergeVerdicts: false };
}
