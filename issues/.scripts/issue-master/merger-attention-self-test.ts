import type { SessionSnapshot, SnapshotAgent } from '../pair-orchestrator';
import type { BoardObservation, LivenessState } from './liveness-model';
import { assert, evaluateWatchdog, withCommittedTransport, withDeliveredTransport } from './liveness-policy';
import { assertThrows, baseObservation, FIXTURE_WORKSPACE_ID } from './liveness-self-test-fixtures';
import { deliveredWakeExtensions, mergerAttentionWakeDue } from './liveness-wake-extension-policy';
import {
  ISSUE_MASTER_MERGER_ATTENTION_EXTENSION_KEY,
  ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL,
  MERGER_QUESTION_LIMIT,
  mergerAttentionKey,
  mergerAttentionQuestion,
  observeMergerAttention,
  parseMergerAttentionState,
  writeMergerAttentionState,
  type MergerAttention,
  type MergerAttentionState
} from './merger-attention';

const CONTROL_ROOT = 'D:/repo';

function mergerAgent(overrides: Partial<SnapshotAgent>): SnapshotAgent {
  return {
    agent: 'claude',
    sessionId: 'session-merger',
    status: 'blocked',
    cwd: CONTROL_ROOT,
    paneId: 'pane-merger',
    tabId: 'tab-merger',
    workspaceId: FIXTURE_WORKSPACE_ID,
    revision: 1,
    stateChangeSeq: 1,
    ...overrides
  };
}

function mergerSnapshot(agents: readonly SnapshotAgent[], tabLabels: readonly string[] = ['MERGER']): SessionSnapshot {
  return {
    id: 'snapshot-1',
    agents,
    layouts: agents.map((agent) => ({
      tabId: agent.tabId,
      workspaceId: agent.workspaceId,
      panes: [{ paneId: agent.paneId, rect: { x: 0, y: 0, width: 80, height: 24 } }]
    })),
    tabs: tabLabels.map((label, index) => ({
      tabId: index === 0 ? 'tab-merger' : `tab-merger-${index + 1}`,
      workspaceId: FIXTURE_WORKSPACE_ID,
      label
    })),
    paneIds: agents.map((agent) => agent.paneId),
    protocol: 1,
    version: 'fixture'
  };
}

function observed(
  snapshot: SessionSnapshot,
  detection: string
): { attention: MergerAttention | null; detectionReads: number } {
  let detectionReads = 0;
  const attention = observeMergerAttention({
    controlRoot: CONTROL_ROOT,
    workspaceId: FIXTURE_WORKSPACE_ID,
    snapshot,
    readDetectionSurface: (): string => {
      detectionReads += 1;
      return detection;
    }
  });
  return { attention, detectionReads };
}

function assertObservation(): void {
  const question = 'Staged foreign files present. Proceed with merge? (y/n)';
  const blocked = observed(mergerSnapshot([mergerAgent({})]), `merge log line\r\nnoise\u0007\n${question}`);
  assert(
    blocked.detectionReads === 1 &&
      blocked.attention !== null &&
      blocked.attention.question.endsWith(question) &&
      blocked.attention.question.includes('merge log line noise') &&
      blocked.attention.key === mergerAttentionKey('pane-merger', blocked.attention.question),
    'expected a blocked merger to surface a one-line keyed question'
  );
  const working = observed(mergerSnapshot([mergerAgent({ status: 'working' })]), question);
  assert(
    working.attention === null && working.detectionReads === 0,
    'expected a working merger to stay quiet without a detection read'
  );
  const idle = observed(mergerSnapshot([mergerAgent({ status: 'idle' })]), question);
  assert(idle.attention === null, 'expected an idle merger to stay quiet');
  const wrongLabel = observed(mergerSnapshot([mergerAgent({})], ['SUPPORT']), question);
  assert(wrongLabel.attention === null, 'expected a non-merger tab label to stay quiet');
  const foreignCwd = observed(mergerSnapshot([mergerAgent({ cwd: 'D:/elsewhere' })]), question);
  assert(foreignCwd.attention === null, 'expected a foreign-cwd pane to stay quiet');
  const duplicate = observed(
    mergerSnapshot(
      [mergerAgent({}), mergerAgent({ paneId: 'pane-merger-2', tabId: 'tab-merger-2', sessionId: 'session-2' })],
      ['MERGER', 'MERGER']
    ),
    question
  );
  assert(duplicate.attention === null, 'expected duplicate merger tabs to stay quiet instead of guessing');
  const bounded = mergerAttentionQuestion(`${'x'.repeat(500)}\n\u0000tail?`);
  assert(
    bounded.length <= MERGER_QUESTION_LIMIT && bounded.endsWith('tail?') && !bounded.includes('\n'),
    'expected the question to be a bounded single-line tail'
  );
}

function assertCodec(): void {
  const empty = parseMergerAttentionState({});
  assert(
    empty.current === null && empty.delivered_key === null,
    'expected absent extension to parse as empty attention'
  );
  const state: MergerAttentionState = {
    protocol: ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL,
    current: { key: 'k1', question: 'Proceed?' },
    delivered_key: 'k0'
  };
  const roundTrip = parseMergerAttentionState(writeMergerAttentionState({}, state));
  assert(
    roundTrip.current?.key === 'k1' && roundTrip.current.question === 'Proceed?' && roundTrip.delivered_key === 'k0',
    'expected attention state to round trip'
  );
  assertThrows(
    () =>
      parseMergerAttentionState({
        [ISSUE_MASTER_MERGER_ATTENTION_EXTENSION_KEY]: { protocol: 'other/v1', current: null, delivered_key: null }
      }),
    `expected ${ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL}`
  );
  assertThrows(
    () =>
      parseMergerAttentionState({
        [ISSUE_MASTER_MERGER_ATTENTION_EXTENSION_KEY]: {
          protocol: ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL,
          current: { key: 'k1' },
          delivered_key: null
        }
      }),
    'question'
  );
}

function mergerObservation(current: MergerAttention | null): BoardObservation {
  const base = baseObservation([]);
  return {
    ...base,
    currentObservationExtensions: writeMergerAttentionState(base.currentObservationExtensions, {
      protocol: ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL,
      current,
      delivered_key: null
    })
  };
}

type WakePaneEvaluation = Extract<ReturnType<typeof evaluateWatchdog>, { kind: 'wake-pane' }>;

function deliverWake(wake: WakePaneEvaluation, committedAt: string, deliveredAt: string): LivenessState {
  return withDeliveredTransport(
    withCommittedTransport(wake.nextState, {
      actionFingerprint: wake.actionFingerprint,
      committedAt,
      prompt: wake.prompt,
      reason: wake.reason,
      workspaceId: FIXTURE_WORKSPACE_ID
    }),
    {
      actionFingerprint: wake.actionFingerprint,
      committedAt,
      deliveredAt,
      prompt: wake.prompt,
      reason: wake.reason,
      workspaceId: FIXTURE_WORKSPACE_ID
    }
  );
}

function assertWakePolicy(): void {
  const attention: MergerAttention = {
    key: mergerAttentionKey('pane-merger', 'Merge "alpha" now? (y/n)'),
    question: 'Merge "alpha" now? (y/n)'
  };
  const first = evaluateWatchdog(null, mergerObservation(attention), Date.parse('2026-08-01T00:00:00.000Z'));
  assert(
    first.kind === 'wake-pane' &&
      first.reason === 'merger-attention' &&
      first.prompt === `/issue-master wake changed=none reason=merger-attention question="Merge 'alpha' now? (y/n)"`,
    'expected a merger question to wake with the quoted question text'
  );
  assert(mergerAttentionWakeDue(first.nextState), 'expected the undelivered question to stay due');
  const delivered = deliverWake(first, '2026-08-01T00:00:01.000Z', '2026-08-01T00:00:02.000Z');
  assert(
    parseMergerAttentionState(delivered.extensions).delivered_key === attention.key &&
      !mergerAttentionWakeDue(delivered),
    'expected delivery to record the delivered key'
  );
  const unchanged = evaluateWatchdog(delivered, mergerObservation(attention), Date.parse('2026-08-01T00:00:03.000Z'));
  assert(unchanged.kind === 'quiet', 'expected a delivered unchanged question to stay quiet');
  const followUp: MergerAttention = {
    key: mergerAttentionKey('pane-merger', 'Also delete the stale branch? (y/n)'),
    question: 'Also delete the stale branch? (y/n)'
  };
  const reAsked = evaluateWatchdog(
    unchanged.nextState,
    mergerObservation(followUp),
    Date.parse('2026-08-01T00:00:04.000Z')
  );
  assert(
    reAsked.kind === 'wake-pane' &&
      reAsked.reason === 'merger-attention' &&
      reAsked.prompt.includes('Also delete the stale branch?'),
    'expected a new question under the delivered key to wake again'
  );
  const reAskedDelivered = deliverWake(reAsked, '2026-08-01T00:00:05.000Z', '2026-08-01T00:00:06.000Z');
  const cleared = evaluateWatchdog(reAskedDelivered, mergerObservation(null), Date.parse('2026-08-01T00:00:07.000Z'));
  assert(
    cleared.kind === 'quiet' && parseMergerAttentionState(cleared.nextState.extensions).delivered_key === null,
    'expected a settled merger to clear quietly and reset the delivered key'
  );
  const reGrilled = evaluateWatchdog(
    cleared.nextState,
    mergerObservation(followUp),
    Date.parse('2026-08-01T00:00:08.000Z')
  );
  assert(
    reGrilled.kind === 'wake-pane' && reGrilled.reason === 'merger-attention',
    'expected the same question after a clear to wake again'
  );
  const deliveredExtensions = deliveredWakeExtensions(first.nextState, 'merger-attention', '2026-08-01T00:00:01.000Z');
  assert(
    parseMergerAttentionState(deliveredExtensions).delivered_key === attention.key,
    'expected deliveredWakeExtensions to mark the current key delivered'
  );
}

export function runMergerAttentionSelfTests(): void {
  assertObservation();
  assertCodec();
  assertWakePolicy();
}
