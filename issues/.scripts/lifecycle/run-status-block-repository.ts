#!/usr/bin/env bun

import * as path from 'node:path';
import { runSpawnSync, type SpawnSyncReturns } from '../child-process';
import type { GateMemoEntry } from '../quality/gate-memo';
import { resolveGateMemo } from '../quality/gate-memo';
import { maintainerGateOuterScopes } from '../quality/maintainer-gate';
import { readConfig } from './config-state-codec';
import type { OpenedRunStatusBlockEvent, ResolvedRunStatusBlockEvent, RunStatusBlockedLedger } from './lifecycle-model';
import type { PresentRunStatusRead, VersionedRunStatus } from './run-status-model';
import type { RunStatusTarget, RunStatusTargetRequest } from './repository-discovery';
import { resolveBlockReplayRoot } from './repository-discovery';
export { resolveBlockReplayRoot } from './repository-discovery';
import { assertRunStatusBlockResolution, runStatusBlockedLedger } from './run-status-boundaries';
import {
  assertLegalRunStatusSuccessorForStatus,
  pendingResolvedBlockRecovery,
  reduceRunStatusBlockLedger
} from './run-status-verdict';
import { createVersionedRunStatus, resolveRunStatusTarget, runStatusJudgeContext } from './run-status-store';
import { mutateRunStatus } from './merge-status-reconciliation';
import type { ResolveRunStatusBlockInput, ResolveRunStatusBlockRequest } from './run-status-blocks';
import {
  invalidatedRecordsForResolvedBlock,
  nextRunStatusBlockTimestamp,
  parseResolveRunStatusBlockInput,
  throwRunStatusBlockCommandError
} from './run-status-blocks';

export function resolveRunStatusBlock(request: ResolveRunStatusBlockRequest): PresentRunStatusRead {
  const target = resolveRunStatusTarget(request);
  const input = parseResolveRunStatusBlockInput(target, request.params);
  return mutateRunStatus({
    target,
    requireExisting: true,
    mutate: (lockedTarget, current) => resolveRunStatusBlockMutation(lockedTarget, current, input, request.params)
  });
}

interface OldestUnresolvedBlockQuery {
  command: 'resolve-block' | 'preflight-block';
  target: RunStatusTarget;
  current: VersionedRunStatus | undefined;
  params: string;
}

function requireOldestUnresolvedBlock(query: OldestUnresolvedBlockQuery): {
  current: VersionedRunStatus;
  blocked: RunStatusBlockedLedger;
  opened: OpenedRunStatusBlockEvent;
} {
  const { command, target, current, params } = query;
  if (current === undefined)
    throwRunStatusBlockCommandError(command, target, params, `${command}.params`, 'Expected an existing run status');
  if (current.next_step !== 'block.resolve') {
    throwRunStatusBlockCommandError(
      command,
      target,
      params,
      `${command}.params.block_id`,
      'Resolving a block requires block.resolve to be the active next_step',
      current.next_step,
      ['block.resolve']
    );
  }
  const blocked = runStatusBlockedLedger(current);
  if (blocked === undefined)
    throwRunStatusBlockCommandError(
      command,
      target,
      params,
      `${command}.params.block_id`,
      'Resolving a block requires a blocked event ledger'
    );
  const reduction = reduceRunStatusBlockLedger(blocked.events, (field, message, observed, allowed) =>
    throwRunStatusBlockCommandError(command, target, params, `${command}.params.${field}`, message, observed, allowed)
  );
  const opened = reduction.unresolvedOpenedEvents[0];
  if (opened === undefined)
    throwRunStatusBlockCommandError(
      command,
      target,
      params,
      `${command}.params.block_id`,
      'Resolving a block requires an unresolved opening'
    );
  return { current, blocked, opened };
}

function resolveRunStatusBlockMutation(
  target: RunStatusTarget,
  currentStatus: VersionedRunStatus | undefined,
  input: ResolveRunStatusBlockInput,
  params: string
): VersionedRunStatus {
  const { current, blocked, opened } = requireOldestUnresolvedBlock({
    command: 'resolve-block',
    target,
    current: currentStatus,
    params
  });
  if (input.block_id !== opened.block_id)
    throwRunStatusBlockCommandError(
      'resolve-block',
      target,
      params,
      'resolve-block.params.block_id',
      'resolve-block must target the oldest unresolved block',
      input.block_id,
      [opened.block_id]
    );
  const resolved: ResolvedRunStatusBlockEvent = {
    event: 'resolved',
    block_id: input.block_id,
    slot: input.slot,
    recorded_at: nextRunStatusBlockTimestamp(),
    resolution_action: input.resolution_action,
    resume_step: input.resume_step
  };
  assertRunStatusBlockResolution(
    opened,
    resolved,
    'resolve-block.params',
    target.repoPath,
    runStatusJudgeContext(target),
    'record'
  );
  const invalidated = invalidatedRecordsForResolvedBlock(
    current,
    input.resolution_action,
    input.resume_step,
    opened.source_step
  );
  const nextBlocked = { events: [...blocked.events, resolved] };
  const remaining = reduceRunStatusBlockLedger(nextBlocked.events, (field, message, observed, allowed) =>
    throwRunStatusBlockCommandError(
      'resolve-block',
      target,
      params,
      `resolve-block.params.${field}`,
      message,
      observed,
      allowed
    )
  ).unresolvedOpenedEvents;
  const candidate = createVersionedRunStatus(
    remaining.length === 0 ? input.resume_step : 'block.resolve',
    invalidated.records,
    invalidated.clearMergeVerdicts ? undefined : current.merge_verdicts,
    nextBlocked
  );
  const recovery = remaining.length === 0 ? pendingResolvedBlockRecovery(candidate) : undefined;
  const next =
    recovery === undefined || recovery.allowedNextSteps.includes(candidate.next_step)
      ? candidate
      : createVersionedRunStatus(
          recovery.allowedNextSteps[0],
          invalidated.records,
          invalidated.clearMergeVerdicts ? undefined : current.merge_verdicts,
          nextBlocked
        );
  assertLegalRunStatusSuccessorForStatus(target.phase, next, `${target.repoPath}.next_step`);
  return next;
}

// A green gate certificate is a fact about (check identity, input state), so a preflight whose
// failing check is the maintainer gate consults the shared certificate store before re-executing:
// a tree already gated green resolves in seconds instead of re-paying the full run. Adoption never
// crosses a differing check command — only an exact maintainer invocation, optionally prefixed by a
// cd into the configured scripts dir, maps to the `maintainer` certificate; everything else replays
// live exactly as before.
const MAINTAINER_FAILING_CHECK = /^(?:cd\s+(\S+)\s*&&\s*)?bun(?:\s+--no-install)?\s+run\s+quality:maintainer$/;

export function adoptableMaintainerCertificate(execRoot: string, failingCheck: string): GateMemoEntry | undefined {
  const match = MAINTAINER_FAILING_CHECK.exec(failingCheck.trim());
  if (match === null) return undefined;
  const config = readConfig(execRoot);
  const scriptsDir = path.posix.normalize(config.scripts_dir.replace(/\\/g, '/'));
  if (match[1] !== undefined && path.posix.normalize(match[1].replace(/\\/g, '/')) !== scriptsDir) return undefined;
  return resolveGateMemo({ repoRoot: execRoot, check: 'maintainer', scopes: maintainerGateOuterScopes(config) })?.entry;
}

// Recorded failing checks carry POSIX quoting; `shell: true` would replay them under cmd.exe on
// Windows, where a single-quoted check can never pass. Replaying under `bash -c` keeps recording
// and replay in one quoting dialect on every platform.
export function replayFailingCheck(failingCheck: string, execRoot: string): SpawnSyncReturns<string> {
  return runSpawnSync('bash', ['-c', failingCheck], { cwd: execRoot, encoding: 'utf8' });
}

// The scripted, model-free re-dispatch gate for environmental blocks: re-runs the recorded failing
// check and appends the `environmental-preflight-cleared` resolution only when the check now passes.
// A still-failing check refuses without writing, so the lane stays parked at zero model cost.
export function preflightRunStatusBlock(request: RunStatusTargetRequest): PresentRunStatusRead {
  const target = resolveRunStatusTarget(request);
  return mutateRunStatus({
    target,
    requireExisting: true,
    mutate: (lockedTarget, current) => preflightRunStatusBlockMutation(lockedTarget, current)
  });
}

function preflightRunStatusBlockMutation(
  target: RunStatusTarget,
  currentStatus: VersionedRunStatus | undefined
): VersionedRunStatus {
  const { opened } = requireOldestUnresolvedBlock({
    command: 'preflight-block',
    target,
    current: currentStatus,
    params: ''
  });
  if (opened.route.kind !== 'environmental') {
    throwRunStatusBlockCommandError(
      'preflight-block',
      target,
      '',
      'preflight-block.route.kind',
      'preflight-block requires the oldest unresolved block to route as environmental',
      opened.route.kind,
      ['environmental']
    );
  }
  const replayRoot = resolveBlockReplayRoot(target.controlRoot, target.slug);
  // The refusal below clips at RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS, where every code point
  // spent naming the root is one taken from the check's own stdout, so the root is reported here
  // instead of inside the message.
  console.log(`preflight-block: replaying ${JSON.stringify(opened.route.failing_check)} in ${replayRoot}`);
  const certificate = adoptableMaintainerCertificate(replayRoot, opened.route.failing_check);
  if (certificate === undefined) {
    const check = replayFailingCheck(opened.route.failing_check, replayRoot);
    if (check.error !== undefined) throw check.error;
    if (check.status !== 0) {
      throwRunStatusBlockCommandError(
        'preflight-block',
        target,
        opened.route.failing_check,
        'preflight-block.failing_check',
        `Preflight check still fails (exit ${check.status}); lane stays parked. stdout: ${check.stdout} stderr: ${check.stderr}`
      );
    }
  } else {
    console.log(
      `preflight-block: adopted green maintainer certificate recorded ${certificate.recordedAt} for ${JSON.stringify(opened.route.failing_check)} (inputs unchanged, saved ~${Math.round(certificate.durationMs / 1000)}s)`
    );
  }
  return resolveRunStatusBlockMutation(
    target,
    currentStatus,
    {
      block_id: opened.block_id,
      slot: opened.slot,
      resolution_action: 'environmental-preflight-cleared',
      resume_step: opened.source_step
    },
    ''
  );
}
