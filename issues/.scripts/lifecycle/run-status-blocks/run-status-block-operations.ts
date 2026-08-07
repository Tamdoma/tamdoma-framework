#!/usr/bin/env bun

import type {
  OpenedRunStatusBlockEvent,
  RunStatusBlockResolutionAction,
  RunStatusBlockRoute
} from '../lifecycle-model';
import {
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
import { RUN_STATUS_SLOTS, YamlContentError, assertExactKeys, legalRunStatusSuccessors } from '../run-status-protocol';
import type { RunStatusTarget } from '../repository-discovery';
import { copyRunStatusBlockRoute, runStatusBlockedLedger } from '../run-status-boundaries';
import { assertLegalRunStatusSuccessorForStatus } from '../run-status-verdict';
import { copyRunStatusRecords, createVersionedRunStatus, resolveRunStatusTarget } from '../run-status-store';
import { mutateRunStatus } from '../merge-status-reconciliation';
import { invalidateRunStatusRecord } from '../run-status-transitions';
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
    assertExactKeys(record, ['source_step', 'slot', 'blocking_clause', 'evidence', 'route'], 'open-block.params');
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
    route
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

export function openRunStatusBlock(request: OpenRunStatusBlockRequest): PresentRunStatusRead {
  const target = resolveRunStatusTarget(request);
  const input = parseOpenRunStatusBlockInput(target, request.params);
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
      const nextStatus = createVersionedRunStatus(
        'block.resolve',
        copyRunStatusRecords(current?.records),
        current?.merge_verdicts,
        { events: [...blocked.events, openedEvent] }
      );
      assertLegalRunStatusSuccessorForStatus(lockedTarget.phase, nextStatus, `${lockedTarget.repoPath}.next_step`);
      return nextStatus;
    }
  });
}

export function invalidatedRecordsForResolvedBlock(
  current: VersionedRunStatus,
  resolutionAction: RunStatusBlockResolutionAction
): { records: RunStatusRecords; clearMergeVerdicts: boolean } {
  if (resolutionAction === 'implementation-plan-amended') {
    return invalidateRunStatusRecord(copyRunStatusRecords(current.records), 'implementation.synthesize');
  }
  if (resolutionAction === 'planning-plan-amended') {
    return invalidateRunStatusRecord(copyRunStatusRecords(current.records), 'planning.synthesize');
  }
  return { records: copyRunStatusRecords(current.records), clearMergeVerdicts: false };
}
