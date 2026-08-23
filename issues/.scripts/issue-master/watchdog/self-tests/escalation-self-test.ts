#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { observeBoard } from '../../../issue-master-liveness';
import {
  ESCALATION_HOLD_MS,
  ESCALATION_REPEAT_MS,
  DEADMAN_MS,
  parseIssueMasterEscalationState,
  type EscalationState,
  type LivenessState
} from '../../../issue-master-liveness';
import type { TransportDependencies } from '../watchdog-contract';
import { assert } from '../watchdog-contract';
import { applyEscalationState } from '../escalation-api';
import {
  classifyEscalationSpawn,
  escalationSenderCandidates,
  escalationSpawnRequest,
  resolveEscalationSender,
  senderSecretStorePath
} from '../escalation/escalation-delivery';
import { ESCALATION_DELIVERY_TIMEOUT_MS, type EscalationDeliveryRequest } from '../escalation/escalation-model';
import { escalationPayload } from '../escalation/escalation-payload';
import { pollWatchdogOnce } from '../poll-cycle-api';
import type { WatchdogSelfTestContext } from './self-test-context';

const HOLD_START_MS = Date.parse('2026-08-01T00:00:00.000Z');

function unhealthyObservation(
  observedAt: string,
  kind: 'ambiguous' | 'dead' = 'ambiguous'
): ReturnType<typeof observeBoard> {
  return {
    observedAt,
    currentObservationExtensions: {
      issue_master_containment: { protocol: 'issue-master-containment/v1', records: [] }
    },
    targets: [],
    lanes: {
      ws: {
        issueMaster: {
          selection: kind === 'ambiguous' ? 'duplicate-tabs' : 'absent',
          paneId: null,
          revision: null,
          rootRefusal: null,
          sessionId: null,
          stateChangeSeq: null,
          status: null,
          tabId: null
        },
        identity: { kind: 'absent' },
        degradedReasons: [kind === 'ambiguous' ? 'duplicate-tabs' : 'absent'],
        health: { kind, reasons: [kind === 'ambiguous' ? 'duplicate-tabs' : 'absent'] }
      }
    },
    driver: {
      kind: 'absent',
      coverage: [],
      outcomes: [],
      cursor: null,
      pid: null,
      reason: 'watch-process-missing',
      runId: null
    },
    health: { kind, reasons: [`ws:${kind === 'ambiguous' ? 'duplicate-tabs' : 'absent'}`] }
  };
}

function escalationStateOf(state: LivenessState): EscalationState {
  return parseIssueMasterEscalationState(state.extensions);
}

function noHerdr(args: readonly string[]): string {
  throw new Error(`unexpected escalation command ${args.join(' ')}`);
}

async function assertEpisodeOpens(context: WatchdogSelfTestContext): Promise<LivenessState> {
  const episodeOpenFixture = context.createPollFixture({
    observe: () => unhealthyObservation('2026-08-01T00:00:00.000Z'),
    previous: null,
    runHerdr: noHerdr,
    startMs: HOLD_START_MS
  });
  const openedState = await pollWatchdogOnce(context.scope, episodeOpenFixture.dependencies);
  assert(
    escalationStateOf(openedState).episode?.first_unhealthy_at === '2026-08-01T00:00:00.000Z',
    'expected the first unhealthy poll to open an escalation episode'
  );
  assert(episodeOpenFixture.escalationWarnings.length === 0, 'expected no escalation warning while inside the hold');

  const rotationBlockedFixture = context.createPollFixture({
    observe: () => unhealthyObservation('2026-08-01T00:00:00.000Z'),
    previous: null,
    readSurface: () => ({ kind: 'non-input', reason: 'unsettled-pane' }),
    runHerdr: noHerdr,
    startMs: HOLD_START_MS
  });
  assert(
    escalationStateOf(await pollWatchdogOnce(context.scope, rotationBlockedFixture.dependencies)).episode !== null,
    'expected an episode to open even when the liveness wake path is not reached'
  );
  return openedState;
}

interface AtHoldOverrides {
  deliverEscalation?: TransportDependencies['deliverEscalation'];
  observe?: TransportDependencies['observe'];
  readHeldOperatorGates?: () => readonly string[];
}

function atHoldFixture(context: WatchdogSelfTestContext, openedState: LivenessState, overrides: AtHoldOverrides) {
  return context.createPollFixture({
    observe: () => unhealthyObservation('2026-08-01T00:30:00.000Z'),
    ...overrides,
    previous: applyEscalationState(openedState, escalationStateOf(openedState)),
    runHerdr: noHerdr,
    startMs: HOLD_START_MS + ESCALATION_HOLD_MS
  });
}

async function assertEscalateAndDedup(
  context: WatchdogSelfTestContext,
  openedState: LivenessState,
  deliveries: EscalationDeliveryRequest[]
): Promise<LivenessState> {
  const escalateFixture = atHoldFixture(context, openedState, {
    deliverEscalation: (delivery) => {
      deliveries.push(delivery);
      return { kind: 'delivered' };
    },
    readHeldOperatorGates: (): readonly string[] => ['issue:fixture planning.approve']
  });
  const escalatedState = await pollWatchdogOnce(context.scope, escalateFixture.dependencies);
  assert(
    deliveries.length === 1 && deliveries[0].action === 'escalate',
    'expected exactly one escalation delivery at the hold boundary'
  );
  assert(
    deliveries[0].payload.summary.includes('ambiguous') && deliveries[0].payload.summary.includes('30m'),
    'expected the summary to name the health kind and mute duration'
  );
  assert(
    deliveries[0].payload.whats_new.length === 3 &&
      deliveries[0].payload.whats_new[1] === 'Operator gates held: issue:fixture planning.approve.',
    'expected three payload lines listing the held operator gate'
  );
  assert(
    escalationStateOf(escalatedState).episode?.last_escalated_at === '2026-08-01T00:30:00.000Z',
    'expected a delivered escalation to consume the cadence slot'
  );

  const dedupFixture = context.createPollFixture({
    observe: () => unhealthyObservation('2026-08-01T00:31:00.000Z'),
    previous: escalatedState,
    runHerdr: noHerdr,
    startMs: HOLD_START_MS + ESCALATION_HOLD_MS + 60_000
  });
  const dedupState = await pollWatchdogOnce(context.scope, dedupFixture.dependencies);
  assert(
    escalationStateOf(dedupState).episode?.last_escalated_at === '2026-08-01T00:30:00.000Z',
    'expected the cadence slot to survive a later primary state write'
  );
  return escalatedState;
}

async function assertFailureTaxonomy(context: WatchdogSelfTestContext, openedState: LivenessState): Promise<void> {
  const failingFixture = atHoldFixture(context, openedState, {
    deliverEscalation: () => ({ kind: 'delivery-failed', reason: 'non-zero exit', status: 1, stderr: 'boom' })
  });
  const failedState = await pollWatchdogOnce(context.scope, failingFixture.dependencies);
  assert(
    failingFixture.escalationWarnings[0]?.kind === 'delivery-failed',
    'expected a failed delivery to emit a delivery-failed warning'
  );
  assert(
    escalationStateOf(failedState).episode?.last_escalated_at === null,
    'expected a failed delivery to leave the cadence slot unconsumed for retry'
  );

  const retryDeliveries: EscalationDeliveryRequest[] = [];
  const retryFixture = context.createPollFixture({
    deliverEscalation: (delivery) => {
      retryDeliveries.push(delivery);
      return { kind: 'delivered' };
    },
    observe: () => unhealthyObservation('2026-08-01T00:31:00.000Z'),
    previous: failedState,
    runHerdr: noHerdr,
    startMs: HOLD_START_MS + ESCALATION_HOLD_MS + 60_000
  });
  const retriedState = await pollWatchdogOnce(context.scope, retryFixture.dependencies);
  assert(
    retryDeliveries.length === 1 && retryDeliveries[0].action === 'escalate',
    'expected the poll after a failed delivery to retry exactly one escalation'
  );
  assert(
    escalationStateOf(retriedState).episode?.last_escalated_at === '2026-08-01T00:31:00.000Z',
    'expected the retried delivery to consume the cadence slot'
  );

  const unresolvedFixture = atHoldFixture(context, openedState, {
    deliverEscalation: () => ({ kind: 'spawn-unresolvable', probedPaths: ['a', 'b'] })
  });
  const unresolvedState = await pollWatchdogOnce(context.scope, unresolvedFixture.dependencies);
  const unresolvedWarning = unresolvedFixture.escalationWarnings[0];
  assert(
    unresolvedWarning?.kind === 'spawn-unresolvable',
    'expected an unresolved sender to emit a distinguishable spawn-unresolvable warning'
  );
  assert(
    unresolvedWarning.kind === 'spawn-unresolvable' && unresolvedWarning.probedPaths.join('|') === 'a|b',
    'expected the resolution-failure warning to list every probed path'
  );
  assert(
    escalationStateOf(unresolvedState).episode?.last_escalated_at === null,
    'expected an unresolved sender to leave the cadence slot unconsumed'
  );
}

async function assertGateDegradation(
  context: WatchdogSelfTestContext,
  openedState: LivenessState,
  deliveries: EscalationDeliveryRequest[]
): Promise<void> {
  const gateFailureFixture = atHoldFixture(context, openedState, {
    deliverEscalation: (delivery) => {
      deliveries.push(delivery);
      return { kind: 'delivered' };
    },
    observe: () => unhealthyObservation('2026-08-01T00:30:00.000Z', 'dead'),
    readHeldOperatorGates: (): readonly string[] => {
      throw new Error('status read failed');
    }
  });
  await pollWatchdogOnce(context.scope, gateFailureFixture.dependencies);
  const degraded = deliveries[deliveries.length - 1];
  assert(
    degraded.payload.whats_new[1] === 'Gate enumeration unavailable.',
    'expected gate enumeration failure to degrade to one line'
  );
  assert(degraded.payload.summary.includes('dead'), 'expected an ambiguous-to-dead transition to report the new kind');
  assert(
    gateFailureFixture.escalationWarnings.some((record) => record.kind === 'gates-unavailable'),
    'expected gate enumeration failure to emit a distinguishable escalation warning'
  );
}

async function assertRecoveryAllClear(
  context: WatchdogSelfTestContext,
  escalatedState: LivenessState,
  deliveries: EscalationDeliveryRequest[]
): Promise<void> {
  const idleHerdr = (args: readonly string[]): string => {
    if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
    throw new Error(`unexpected command ${args.join(' ')}`);
  };
  const healthyObservationAt = (observedAt: string): ReturnType<typeof observeBoard> => ({
    ...context.quietObservation(),
    observedAt
  });
  const allClearFixture = context.createPollFixture({
    deliverEscalation: (delivery) => {
      deliveries.push(delivery);
      return { kind: 'delivered' };
    },
    observe: () => healthyObservationAt('2026-08-01T00:40:00.000Z'),
    previous: escalatedState,
    runHerdr: idleHerdr,
    startMs: HOLD_START_MS + ESCALATION_HOLD_MS + 600_000
  });
  const recoveredState = await pollWatchdogOnce(context.scope, allClearFixture.dependencies);
  assert(deliveries[deliveries.length - 1].action === 'all-clear', 'expected recovery to deliver one all-clear');
  assert(
    escalationStateOf(recoveredState).episode === null,
    'expected a delivered all-clear to reset escalation state'
  );

  const quietRecoveredFixture = context.createPollFixture({
    observe: () => healthyObservationAt('2026-08-01T00:41:00.000Z'),
    previous: recoveredState,
    runHerdr: idleHerdr,
    startMs: HOLD_START_MS + ESCALATION_HOLD_MS + 660_000
  });
  await pollWatchdogOnce(context.scope, quietRecoveredFixture.dependencies);
  assert(
    quietRecoveredFixture.escalationWarnings.length === 0,
    'expected a recovered board to stay quiet without further escalation'
  );
}

function assertPayloadBounds(): void {
  const longReasons = Array.from({ length: 40 }, (_, index) => `duplicate-tabs-reason-${index}`);
  const longPayload = escalationPayload({
    action: 'escalate',
    facts: {
      firstUnhealthyAt: '2026-08-01T00:00:00.000Z',
      kind: 'ambiguous',
      muteMs: 5_400_000,
      reasons: longReasons
    },
    gates: { kind: 'available', gates: [] },
    repeatMs: ESCALATION_REPEAT_MS
  });
  assert(
    longPayload.summary.length <= 200,
    'expected a pathological reason list to stay inside the sender summary bound'
  );
  assert(
    longPayload.summary.includes('ambiguous') && longPayload.summary.includes('1h 30m'),
    'expected truncation to preserve the health kind and mute duration'
  );
  assert(
    longPayload.whats_new.length === 3 && longPayload.whats_new[1] === 'No operator-gated next_steps currently held.',
    'expected exactly three payload lines with the empty-gate line'
  );

  const manyGates = Array.from({ length: 60 }, (_, index) => `issue:fixture-${index}|b planning.approve`);
  const boundedGatesPayload = escalationPayload({
    action: 'escalate',
    facts: {
      firstUnhealthyAt: '2026-08-01T00:00:00.000Z',
      kind: 'ambiguous',
      muteMs: 1_800_000,
      reasons: ['duplicate-tabs']
    },
    gates: { kind: 'available', gates: manyGates },
    repeatMs: ESCALATION_REPEAT_MS
  });
  assert(
    boundedGatesPayload.whats_new.join('\n').length < 2000,
    'expected a large held-gate list to stay inside the sender message bound'
  );
  assert(
    boundedGatesPayload.whats_new[1].includes('more)'),
    'expected an over-long held-gate list to report the omitted count'
  );
}

function assertSenderResolution(root: string): void {
  const candidates = escalationSenderCandidates(root, path.join(root, 'home'));
  assert(
    candidates.length === 4 &&
      candidates[0] === path.join(root, 'skills', 'broadcast-issue', 'scripts', 'discord-send.js'),
    'expected repo-local sender resolution to be probed first'
  );
  assert(
    candidates[1].includes(path.join('.claude', 'skills')) &&
      candidates[2].includes(path.join('.codex', 'skills')) &&
      candidates[3].includes(path.join('.pi', 'agent', 'skills')),
    'expected all three runtime install roots to be probed'
  );

  const unresolved = resolveEscalationSender(path.join(root, 'missing-control-root'), path.join(root, 'missing-home'));
  assert(
    unresolved.kind === 'unresolved' && unresolved.probedPaths.length === 4,
    'expected an absent sender to resolve as unresolved with every probed path recorded'
  );
  const senderPath = path.join(root, 'skills', 'broadcast-issue', 'scripts', 'discord-send.js');
  fs.mkdirSync(path.dirname(senderPath), { recursive: true });
  fs.writeFileSync(senderPath, '// fixture sender\n', 'utf8');
  const resolved = resolveEscalationSender(root, path.join(root, 'missing-home'));
  assert(
    resolved.kind === 'resolved' && resolved.senderPath === senderPath,
    'expected a present repo-local sender to resolve'
  );

  const installHome = path.join(root, 'install-home');
  const installedSender = path.join(installHome, '.claude', 'skills', 'broadcast-issue', 'scripts', 'discord-send.js');
  fs.mkdirSync(path.dirname(installedSender), { recursive: true });
  fs.writeFileSync(installedSender, '// installed fixture sender\n', 'utf8');
  fs.writeFileSync(
    senderSecretStorePath(installedSender),
    'DISCORD_WEBHOOK_URL_1=https://discord.com/api/webhooks/1/x\n',
    'utf8'
  );
  const preferred = resolveEscalationSender(root, installHome);
  assert(
    preferred.kind === 'resolved' && preferred.senderPath === installedSender,
    'expected a sender carrying its secret store to win over an earlier candidate without one'
  );
  fs.writeFileSync(
    senderSecretStorePath(senderPath),
    'DISCORD_WEBHOOK_URL_1=https://discord.com/api/webhooks/2/y\n',
    'utf8'
  );
  const repoLocalPreferred = resolveEscalationSender(root, installHome);
  assert(
    repoLocalPreferred.kind === 'resolved' && repoLocalPreferred.senderPath === senderPath,
    'expected repo-local order to win once it carries its own secret store'
  );

  assertSpawnContract(root, senderPath);
}

function assertSpawnContract(root: string, senderPath: string): void {
  const payload = escalationPayload({
    action: 'escalate',
    facts: {
      firstUnhealthyAt: '2026-08-01T00:00:00.000Z',
      kind: 'ambiguous',
      muteMs: 1_800_000,
      reasons: ['duplicate-tabs']
    },
    gates: { kind: 'available', gates: [] },
    repeatMs: ESCALATION_REPEAT_MS
  });
  const spawnRequest = escalationSpawnRequest(senderPath, { action: 'escalate', controlRoot: root, payload });
  assert(
    spawnRequest.command === 'bun' && spawnRequest.args.join(' ') === `${senderPath} --non-lifecycle`,
    'expected the sender to be spawned as an argument to bun rather than through its shebang'
  );
  assert(
    spawnRequest.options.cwd === root,
    'expected the spawn cwd to be the control root so the sender resolves committed webhook routing'
  );
  assert(
    (JSON.parse(spawnRequest.options.input) as { summary: string }).summary === payload.summary,
    'expected the payload to be delivered on stdin'
  );
  assert(
    spawnRequest.options.timeout === ESCALATION_DELIVERY_TIMEOUT_MS && spawnRequest.options.timeout < DEADMAN_MS,
    'expected a bounded delivery timeout below the deadman interval'
  );
  assert(
    classifyEscalationSpawn(senderPath, {
      error: new Error('spawn timed out'),
      status: null,
      stderr: '',
      stdout: '',
      output: [],
      pid: 0,
      signal: null
    }).kind === 'delivery-failed',
    'expected a spawn timeout to classify as a delivery failure, not an unresolved sender'
  );
  assert(
    classifyEscalationSpawn(senderPath, {
      error: undefined,
      status: 1,
      stderr: 'bad payload',
      stdout: '',
      output: [],
      pid: 0,
      signal: null
    }).kind === 'delivery-failed',
    'expected a non-zero sender exit to classify as a delivery failure'
  );
  assert(
    classifyEscalationSpawn(senderPath, {
      error: undefined,
      status: 0,
      stderr: '',
      stdout: '',
      output: [],
      pid: 0,
      signal: null
    }).kind === 'delivered',
    'expected a zero sender exit to classify as delivered'
  );
}

export async function runWatchdogEscalationSelfTests(context: WatchdogSelfTestContext): Promise<void> {
  const deliveries: EscalationDeliveryRequest[] = [];
  const openedState = await assertEpisodeOpens(context);
  const escalatedState = await assertEscalateAndDedup(context, openedState, deliveries);
  await assertFailureTaxonomy(context, openedState);
  await assertGateDegradation(context, openedState, deliveries);
  await assertRecoveryAllClear(context, escalatedState, deliveries);
  assertPayloadBounds();
  assertSenderResolution(context.root);
}
