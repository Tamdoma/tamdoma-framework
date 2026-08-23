import {
  assert,
  assertBoundaryError,
  parseHandoffBridge,
  parseStatuslineMetric,
  renderHandoffBridge,
  type ContextMetric,
  type HandoffBridgeState
} from '../session-rotation-codec';
import {
  evaluateGitEvidence,
  expectedSuccessorPath,
  highestRootHandoff,
  metricTriggersRotation
} from '../session-rotation-policy';
import { handoffPrompt } from '../session-rotation-policy-support';

export type SelfTestBridge = HandoffBridgeState & { metric: ContextMetric };

function selfTestBridge(): SelfTestBridge {
  return {
    metric: {
      contextWindow: {
        contextWindowSize: 200_000,
        totalInputTokens: 150_000,
        totalOutputTokens: 1_000,
        usedPercentage: 75
      },
      sessionId: 'session-1',
      updatedAt: '2026-08-01T00:00:00.000Z'
    },
    rotation: { kind: 'monitoring', sessionId: 'session-1', heldEvaluations: 0 }
  };
}

function assertBridgeCodec(bridge: SelfTestBridge): void {
  assert(
    parseHandoffBridge(renderHandoffBridge(bridge), 'bridge').rotation.kind === 'monitoring',
    'expected rotation-only bridge round trip'
  );
  assert(
    JSON.stringify(renderHandoffBridge(bridge)) ===
      JSON.stringify({ rotation: { kind: 'monitoring', session_id: 'session-1', held_evaluations: 0 } }),
    'expected persisted rotation to omit runtime context metrics'
  );
  assertBoundaryError(
    () => parseHandoffBridge({ ...renderHandoffBridge(bridge), extra: true }, 'extra bridge'),
    'expected extra bridge field rejection'
  );
  assert(
    parseStatuslineMetric(
      JSON.stringify({
        context_window: {
          context_window_size: 200_000,
          total_input_tokens: 1,
          total_output_tokens: 2,
          used_percentage: null
        },
        session_id: 's'
      }),
      '2026-08-01T00:00:00.000Z'
    ) === null,
    'expected valid null metric'
  );
  assertBoundaryError(
    () =>
      parseStatuslineMetric(
        JSON.stringify({
          context_window: { total_input_tokens: 1, total_output_tokens: 2, used_percentage: null },
          session_id: 's'
        }),
        '2026-08-01T00:00:00.000Z'
      ),
    'expected malformed null metric rejection'
  );
}

function triggers(metric: ContextMetric, sessionId: string, threshold: number): boolean {
  return metricTriggersRotation({ metric, sessionId, threshold });
}

function assertMetricPolicy(bridge: SelfTestBridge): void {
  assert(triggers(bridge.metric, 'session-1', 150_000), 'expected inclusive threshold trigger');
  assert(
    triggers({ ...bridge.metric, updatedAt: '2026-08-01T00:00:00.000Z' }, 'session-1', 150_000),
    'expected stale idle-session metric to still trigger'
  );
  assert(!triggers(bridge.metric, 'session-1', 150_001), 'expected below-threshold refusal');
  const millionMetric: ContextMetric = {
    ...bridge.metric,
    contextWindow: { ...bridge.metric.contextWindow, contextWindowSize: 1_000_000, totalInputTokens: 149_999 }
  };
  assert(!triggers(millionMetric, 'session-1', 150_000), 'expected 1M window below-threshold refusal');
  assert(
    triggers(
      { ...millionMetric, contextWindow: { ...millionMetric.contextWindow, totalInputTokens: 150_000 } },
      'session-1',
      150_000
    ),
    'expected 1M window equality trigger independent of window size'
  );
  assert(!triggers(bridge.metric, 'session-2', 150_000), 'expected session mismatch refusal');
}

function assertHandoffPaths(): void {
  const highest = highestRootHandoff([
    'HANDOFF-2026-07-31-session9.md',
    'HANDOFF-2026-08-01-session20.md',
    'nested/HANDOFF-2026-08-01-session99.md'
  ]);
  assert(
    highest?.session === 20 && expectedSuccessorPath(highest, '2026-08-01').endsWith('session21.md'),
    'expected root numeric successor'
  );
}

function assertHandoffPrompt(): void {
  const prompt = handoffPrompt('HANDOFF-2026-08-01-session21.md', 'HANDOFF-2026-07-31-session20.md');
  assert(
    prompt.includes("bun issues/.scripts/lifecycle.ts continuity-commit '<claim-json>'"),
    'expected protected continuity commit verb in handoff prompt'
  );
  assert(
    prompt.includes('exactly one') && prompt.includes('one commit'),
    'expected one-invocation continuity commit instruction'
  );
  assert(
    prompt.includes('"message"') &&
      prompt.includes('"debt"') &&
      prompt.includes('"delegations"') &&
      prompt.includes('"companions"') &&
      prompt.includes('"state":"add"') &&
      prompt.includes('"state":"delete"'),
    'expected continuity commit claim shape in handoff prompt'
  );
  assert(
    prompt.includes('optional') && prompt.includes('no new continuity rows'),
    'expected rows-free rotation guidance'
  );
}

function evidence(addLog: string, pathExists: boolean, mergeBase = 'base') {
  return evaluateGitEvidence({
    addLog,
    baselineHead: 'base',
    expectedPath: 'HANDOFF-2026-08-01-session21.md',
    mergeBase,
    observedHead: 'head',
    pathExists
  });
}

function assertGitEvidence(): void {
  const verified = evidence('commit:add\nA\tHANDOFF-2026-08-01-session21.md\n', true);
  assert(verified.kind === 'verified' && verified.addingCommit === 'add', 'expected exact add verification');
  // The handoff commit also carries the continuity-store edits the outgoing session records instead
  // of restating them in the handoff; modified paths beside the added handoff must not disturb the gate.
  const withContinuity = evidence(
    'commit:add\nA\tHANDOFF-2026-08-01-session21.md\nM\tissues/continuity/delegations.yaml\nM\tissues/continuity/debt.yaml\n',
    true
  );
  assert(
    withContinuity.kind === 'verified' && withContinuity.addingCommit === 'add',
    'expected continuity-store edits riding the handoff commit to verify'
  );
  assert(evidence('', false, 'other').kind === 'failed', 'expected ancestry failure');
  assert(evidence('', false).kind === 'pending', 'expected missing add to remain pending');
  const fixtures = [
    ['wrong path', 'commit:other\nA\tHANDOFF-2026-08-01-session22.md\n', true, 'pending'],
    ['uncommitted', '', true, 'pending'],
    ['delete only', 'commit:delete\nD\tHANDOFF-2026-08-01-session21.md\n', false, 'pending'],
    [
      'add then delete',
      'commit:add\nA\tHANDOFF-2026-08-01-session21.md\ncommit:delete\nD\tHANDOFF-2026-08-01-session21.md\n',
      false,
      'failed'
    ],
    [
      'multiple adds',
      'commit:add-2\nA\tHANDOFF-2026-08-01-session21.md\ncommit:add-1\nA\tHANDOFF-2026-08-01-session21.md\n',
      true,
      'failed'
    ],
    ['midnight rollover', 'commit:add\nA\tHANDOFF-2026-08-02-session21.md\n', true, 'pending']
  ] as const;
  for (const [name, addLog, pathExists, expected] of fixtures)
    assert(evidence(addLog, pathExists).kind === expected, `expected ${name} git evidence refusal`);
}

export function runSessionRotationPolicySelfTests(): SelfTestBridge {
  const bridge = selfTestBridge();
  assertBridgeCodec(bridge);
  assertMetricPolicy(bridge);
  assertHandoffPaths();
  assertHandoffPrompt();
  assertGitEvidence();
  return bridge;
}
