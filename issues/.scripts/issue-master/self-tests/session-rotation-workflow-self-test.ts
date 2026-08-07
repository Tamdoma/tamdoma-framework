import type { JsonObject } from '../../issue-master-liveness';
import { failedDelivery, type DeliveryOutcome } from '../../pair-orchestrator';
import {
  assert,
  assertBoundaryError,
  parseHandoffBridge,
  renderHandoffBridge,
  type ClearDeliveryResult,
  type GitObservationRequest,
  type HandoffBridgeState,
  type ObservationResult,
  type PathObservationResult,
  type PromptSurface,
  type RotationEffects,
  type RotationSession,
  type RotationWarning
} from '../session-rotation-codec';
import { advanceSessionRotation } from '../session-rotation-policy';
import type { SelfTestBridge } from './session-rotation-policy-self-test';

type RotationResult = Awaited<ReturnType<typeof advanceSessionRotation>>;

function failedDeliveryFixture(reason: string): Extract<DeliveryOutcome, { kind: 'failed-delivery' }> {
  return failedDelivery({
    paneId: 'pane',
    action: 'rotation-fixture',
    staged: { kind: 'empty-input' },
    command: {
      operation: 'herdr',
      args: ['agent', 'prompt', 'pane', 'fixture'],
      cwd: 'D:\\repo',
      status: 1,
      stdout: '',
      stderr: reason
    }
  });
}

interface WorkflowHarness {
  commands: string[];
  effects: RotationEffects;
  oldSession: RotationSession;
  prompts: string[];
  warnings: RotationWarning[];
  writes: HandoffBridgeState[];
}

function createHarness(): WorkflowHarness {
  const writes: HandoffBridgeState[] = [];
  const prompts: string[] = [];
  const commands: string[] = [];
  const warnings: RotationWarning[] = [];
  const effects: RotationEffects = {
    addLog: (request: GitObservationRequest): ObservationResult => ({
      kind: 'ok',
      value: `commit:add\nA\t${request.expectedPath}\n`
    }),
    deliverCommand: (_session: RotationSession, command: string): Promise<ClearDeliveryResult> => {
      commands.push(command);
      return Promise.resolve({ kind: 'cleared', replacementSessionId: 'session-2' });
    },
    deliverPrompt: (_session: RotationSession, prompt: string): Promise<DeliveryOutcome> => {
      prompts.push(prompt);
      return Promise.resolve({ kind: 'delivered' });
    },
    head: (): ObservationResult => ({ kind: 'ok', value: 'head' }),
    listRootFiles: (): readonly string[] => ['HANDOFF-2026-08-01-session20.md'],
    localDate: (): string => '2026-08-01',
    mergeBase: (request: GitObservationRequest): ObservationResult => ({ kind: 'ok', value: request.baselineHead }),
    now: (): string => '2026-08-01T00:00:30.000Z',
    pathExists: (relativePath: string): boolean =>
      relativePath.endsWith('session21.md') && writes.some((entry) => entry.rotation.kind === 'handoff-requested'),
    pathExistsAtHead: (request: GitObservationRequest): PathObservationResult => ({
      exists:
        request.expectedPath.endsWith('session21.md') &&
        writes.some((entry) => entry.rotation.kind === 'handoff-requested'),
      kind: 'ok'
    }),
    readSurface: (): PromptSurface => ({ kind: 'empty-input' }),
    warn: (record: RotationWarning): void => {
      warnings.push(record);
    },
    writeBridge: (state: HandoffBridgeState): void => {
      writes.push(state);
    }
  };
  return {
    commands,
    effects,
    oldSession: {
      paneId: 'pane',
      revision: 1,
      sessionId: 'session-1',
      stateChangeSeq: 1,
      status: 'idle',
      workspaceId: 'workspace-a'
    },
    prompts,
    warnings,
    writes
  };
}

function rotationRequest(
  bridge: HandoffBridgeState,
  session: RotationSession,
  metric: SelfTestBridge['metric'] | null = null
) {
  return { bridge, clearCommand: '/configured-clear', metric, session, threshold: 150_000 };
}

async function requestHandoff(bridge: SelfTestBridge, harness: WorkflowHarness): Promise<RotationResult> {
  const requested = await advanceSessionRotation(
    rotationRequest(bridge, harness.oldSession, bridge.metric),
    harness.effects
  );
  assert(
    requested.bridge.rotation.kind === 'handoff-requested' && harness.prompts.length === 1,
    'expected one handoff request'
  );
  assert(
    harness.prompts[0].includes('HANDOFF-2026-08-01-session21.md') &&
      harness.prompts[0].includes('delete the superseded HANDOFF-2026-08-01-session20.md in that same commit'),
    'expected the handoff prompt to name the successor and direct predecessor deletion in the same commit'
  );
  return requested;
}

async function assertHandoffGuards(bridge: SelfTestBridge): Promise<void> {
  const surfaces: readonly PromptSurface[] = [
    { body: 'busy', kind: 'occupied-input' },
    { kind: 'non-input', reason: 'fixture' }
  ];
  for (const surface of surfaces) {
    const harness = createHarness();
    const held = await advanceSessionRotation(rotationRequest(bridge, harness.oldSession), {
      ...harness.effects,
      readSurface: (): PromptSurface => surface
    });
    assert(
      held.bridge.rotation.kind === 'monitoring' && harness.prompts.length === 0,
      `expected ${surface.kind} handoff surface to refuse prompt delivery`
    );
  }
}

function assertAnchorPersistence(requested: RotationResult, bridge: SelfTestBridge): void {
  assert(
    requested.bridge.rotation.kind === 'handoff-requested' && requested.bridge.rotation.sourcePaneId === 'pane',
    'expected the handoff request to capture its source pane anchor'
  );
  const roundTripped = parseHandoffBridge(renderHandoffBridge(requested.bridge), 'anchor round trip').rotation;
  assert(
    roundTripped.kind === 'handoff-requested' && roundTripped.sourcePaneId === 'pane',
    'expected the source pane anchor to survive a bridge round trip'
  );
  const rendered = renderHandoffBridge(requested.bridge);
  const rotation = rendered.rotation;
  assert(
    typeof rotation === 'object' && rotation !== null && !Array.isArray(rotation),
    'expected rendered rotation object'
  );
  const anchorless: JsonObject = Object.fromEntries(
    Object.entries(rotation).filter(([key]) => key !== 'source_pane_id')
  );
  assertBoundaryError(
    () => parseHandoffBridge({ ...rendered, rotation: anchorless }, 'anchorless bridge'),
    'expected an in-flight rotation state without a pane anchor to be rejected'
  );
  assert(
    parseHandoffBridge(renderHandoffBridge(bridge), 'monitoring round trip').rotation.kind === 'monitoring',
    'expected a resting monitoring bridge to round trip unchanged'
  );
}

function observationFailureFixtures(): readonly { effects(base: RotationEffects): RotationEffects; name: string }[] {
  return [
    {
      name: 'merge-base',
      effects: (base) => ({
        ...base,
        mergeBase: (): ObservationResult => ({ kind: 'failed', reason: 'merge-base fixture failure' })
      })
    },
    {
      name: 'add-log',
      effects: (base) => ({
        ...base,
        addLog: (): ObservationResult => ({ kind: 'failed', reason: 'add-log fixture failure' })
      })
    },
    {
      name: 'path-at-head',
      effects: (base) => ({
        ...base,
        pathExistsAtHead: (): PathObservationResult => ({ kind: 'failed', reason: 'path-at-head fixture failure' })
      })
    }
  ];
}

async function assertObservationFailure(
  fixture: ReturnType<typeof observationFailureFixtures>[number],
  requested: HandoffBridgeState,
  harness: WorkflowHarness
): Promise<void> {
  const writes: HandoffBridgeState[] = [];
  const commands: string[] = [];
  const warnings: RotationWarning[] = [];
  const effects = fixture.effects({
    ...harness.effects,
    deliverCommand: (_session, command): Promise<ClearDeliveryResult> => {
      commands.push(command);
      return Promise.resolve({ kind: 'cleared', replacementSessionId: 'session-2' });
    },
    warn: (record): void => {
      warnings.push(record);
    },
    writeBridge: (state): void => {
      writes.push(state);
    }
  });
  const failed = await advanceSessionRotation(rotationRequest(requested, harness.oldSession), effects);
  assert(
    failed.bridge.rotation.kind === 'failed' && failed.bridge.rotation.observedHead === 'head',
    `expected ${fixture.name} failure to retain captured HEAD`
  );
  assert(
    writes.length === 1 && warnings.length === 1 && commands.length === 0,
    `expected ${fixture.name} failure to latch once without clear`
  );
  const repeated = await advanceSessionRotation(rotationRequest(failed.bridge, harness.oldSession), effects);
  assert(
    repeated.bridge.rotation.kind === 'failed' && writes.length === 1 && warnings.length === 1 && commands.length === 0,
    `expected stable ${fixture.name} failed latch`
  );
}

async function assertObservationFailures(requested: HandoffBridgeState, harness: WorkflowHarness): Promise<void> {
  for (const fixture of observationFailureFixtures()) await assertObservationFailure(fixture, requested, harness);
}

async function assertDoneStatusVerifies(requested: HandoffBridgeState, harness: WorkflowHarness): Promise<void> {
  const commands: string[] = [];
  const effects: RotationEffects = {
    ...harness.effects,
    deliverCommand: (_session, command): Promise<ClearDeliveryResult> => {
      commands.push(command);
      return Promise.resolve({ kind: 'cleared', replacementSessionId: 'session-2' });
    },
    writeBridge: (): void => {}
  };
  const result = await advanceSessionRotation(
    rotationRequest(requested, { ...harness.oldSession, status: 'done' }),
    effects
  );
  assert(
    result.bridge.rotation.kind === 'monitoring' && commands.join('|') === '/configured-clear',
    'expected a done-status source session to verify, clear, and chain resume'
  );
}

async function clearVerifiedHandoff(
  requested: HandoffBridgeState,
  harness: WorkflowHarness
): Promise<{
  clearRequestedWrite: HandoffBridgeState;
  verifiedWrite: HandoffBridgeState;
}> {
  const promptCount = harness.prompts.length;
  const cleared = await advanceSessionRotation(rotationRequest(requested, harness.oldSession), harness.effects);
  assert(
    cleared.bridge.rotation.kind === 'monitoring' &&
      cleared.bridge.rotation.sessionId === 'session-2' &&
      harness.commands.join('|') === '/configured-clear' &&
      harness.prompts.length === promptCount + 1 &&
      harness.prompts.at(-1) ===
        '/issue-master Read the latest handoff HANDOFF-2026-08-01-session20.md before resuming control-root work.',
    'expected a verified clear to chain the resume prompt in the same advance'
  );
  const verifiedWrite = harness.writes.find((entry) => entry.rotation.kind === 'handoff-verified');
  assert(
    verifiedWrite !== undefined && verifiedWrite.rotation.kind === 'handoff-verified',
    'expected persisted verified fixture'
  );
  const clearRequestedWrite = harness.writes.find((entry) => entry.rotation.kind === 'clear-requested');
  assert(
    clearRequestedWrite !== undefined && harness.writes.some((entry) => entry.rotation.kind === 'resume-requested'),
    'expected persisted clear-requested and resume-requested states around the chained deliveries'
  );
  return { clearRequestedWrite, verifiedWrite };
}

async function assertClearGuards(verified: HandoffBridgeState, harness: WorkflowHarness): Promise<void> {
  const waiting = await advanceSessionRotation(
    rotationRequest(verified, { ...harness.oldSession, status: 'working' }),
    harness.effects
  );
  assert(waiting.bridge.rotation.kind === 'handoff-verified', 'expected working source session to remain verified');
  assert(harness.commands.length === 1, 'expected working source session to delay clear');
  const surfaces: readonly PromptSurface[] = [
    { body: 'busy', kind: 'occupied-input' },
    { kind: 'non-input', reason: 'fixture' }
  ];
  for (const surface of surfaces) {
    const held = await advanceSessionRotation(rotationRequest(verified, harness.oldSession), {
      ...harness.effects,
      readSurface: (): PromptSurface => surface
    });
    assert(
      held.bridge.rotation.kind === 'handoff-verified' && harness.commands.length === 1,
      `expected ${surface.kind} clear surface to refuse command delivery`
    );
  }
  assert(verified.rotation.kind === 'handoff-verified', 'expected verified rotation fixture');
  const expired: HandoffBridgeState = {
    ...verified,
    rotation: { ...verified.rotation, deadlineAt: '2026-08-01T00:00:00.000Z' }
  };
  const expiredResult = await advanceSessionRotation(rotationRequest(expired, harness.oldSession), harness.effects);
  assert(expiredResult.bridge.rotation.kind === 'failed', 'expected expired verified clear to fail');
  assert(harness.commands.length === 1, 'expected expired verified clear without delivery');
  assert(harness.warnings.at(-1)?.rotationState === 'handoff-verified', 'expected warning rotation state');
  assert(harness.warnings.at(-1)?.observedStatus === 'idle', 'expected warning observed session status');
  const ambiguous = await advanceSessionRotation(rotationRequest(verified, harness.oldSession), {
    ...harness.effects,
    deliverCommand: (): Promise<ClearDeliveryResult> =>
      Promise.resolve(failedDeliveryFixture('ambiguous clear fixture'))
  });
  assert(ambiguous.bridge.rotation.kind === 'failed', 'expected ambiguous clear transport to fail');
  assert(harness.warnings.at(-1)?.rotationState === 'clear-requested', 'expected ambiguous clear rotation evidence');
  assert(harness.warnings.at(-1)?.observedStatus === 'idle', 'expected ambiguous clear status evidence');
  const blocked = await advanceSessionRotation(rotationRequest(verified, harness.oldSession), {
    ...harness.effects,
    deliverCommand: (): Promise<ClearDeliveryResult> => Promise.resolve({ kind: 'blocked' })
  });
  assert(blocked.bridge.rotation.kind === 'clear-requested', 'expected blocked clear to retain clear-requested');
}

async function assertResume(cleared: HandoffBridgeState, harness: WorkflowHarness): Promise<void> {
  const newSession: RotationSession = { ...harness.oldSession, sessionId: 'session-2' };
  const surfaces: readonly PromptSurface[] = [
    { body: 'busy', kind: 'occupied-input' },
    { kind: 'non-input', reason: 'fixture' }
  ];
  for (const surface of surfaces) {
    const promptCount = harness.prompts.length;
    const held = await advanceSessionRotation(rotationRequest(cleared, newSession), {
      ...harness.effects,
      readSurface: (): PromptSurface => surface
    });
    assert(
      held.bridge.rotation.kind === 'clear-requested' && harness.prompts.length === promptCount,
      `expected ${surface.kind} resume surface to refuse prompt delivery`
    );
  }
  const selfResumedPromptCount = harness.prompts.length;
  const selfResumed = await advanceSessionRotation(
    rotationRequest(cleared, { ...newSession, status: 'working' }),
    harness.effects
  );
  assert(
    selfResumed.bridge.rotation.kind === 'monitoring' &&
      selfResumed.bridge.rotation.sessionId === 'session-2' &&
      !selfResumed.blocksLivenessWake &&
      harness.prompts.length === selfResumedPromptCount &&
      harness.warnings.at(-1)?.reason === 'replacement session self-resumed before resume delivery',
    'expected a working replacement session to complete rotation without resume delivery'
  );
  const ambiguous = await advanceSessionRotation(rotationRequest(cleared, newSession), {
    ...harness.effects,
    deliverPrompt: (): Promise<DeliveryOutcome> => Promise.resolve(failedDeliveryFixture('ambiguous resume fixture'))
  });
  assert(
    ambiguous.bridge.rotation.kind === 'failed' &&
      harness.warnings.at(-1)?.rotationState === 'resume-requested' &&
      harness.warnings.at(-1)?.observedStatus === 'idle',
    'expected ambiguous resume transport to fail with structured evidence'
  );
  const resumed = await advanceSessionRotation(rotationRequest(cleared, newSession), harness.effects);
  assert(
    resumed.bridge.rotation.kind === 'monitoring' &&
      harness.prompts.at(-1) ===
        '/issue-master Read the latest handoff HANDOFF-2026-08-01-session20.md before resuming control-root work.',
    'expected one fresh-session resume referencing the latest root handoff'
  );
}

function failedRotationFixture(bridge: SelfTestBridge, expectedPath: string): HandoffBridgeState {
  return {
    ...bridge,
    rotation: {
      baselineHead: 'base',
      expectedPath,
      failedAt: '2026-08-01T00:00:10.000Z',
      kind: 'failed',
      observedHead: 'base',
      reason: 'agent_prompt_stalled fixture',
      sourceSessionId: 'session-1'
    }
  };
}

async function assertCommittedHandoffRecovery(bridge: SelfTestBridge): Promise<void> {
  const harness = createHarness();
  const committed = failedRotationFixture(bridge, 'HANDOFF-2026-08-01-session21.md');
  const recovered = await advanceSessionRotation(rotationRequest(committed, harness.oldSession), {
    ...harness.effects,
    pathExistsAtHead: (): PathObservationResult => ({ exists: true, kind: 'ok' })
  });
  assert(
    recovered.bridge.rotation.kind === 'monitoring' &&
      recovered.bridge.rotation.sessionId === 'session-2' &&
      harness.commands.join('|') === '/configured-clear',
    'expected a committed-handoff failed rotation to advance through the clear on the same session'
  );
  const verifiedWrite = harness.writes.find((entry) => entry.rotation.kind === 'handoff-verified');
  assert(
    verifiedWrite !== undefined &&
      verifiedWrite.rotation.kind === 'handoff-verified' &&
      verifiedWrite.rotation.addingCommit === 'add' &&
      verifiedWrite.rotation.sourcePaneId === 'pane' &&
      parseHandoffBridge(renderHandoffBridge(verifiedWrite), 'recovery round trip').rotation.kind ===
        'handoff-verified',
    'expected recovery to persist a round-trippable verified rotation derived from git evidence'
  );
  assert(
    harness.warnings.some(
      (record) => record.reason === 'failed rotation recovered: committed successor handoff observed'
    ),
    'expected structured recovery evidence'
  );
}

async function assertUncommittedFailureHolds(bridge: SelfTestBridge): Promise<void> {
  const harness = createHarness();
  const uncommitted = failedRotationFixture(bridge, 'HANDOFF-2026-08-01-session21.md');
  const held = await advanceSessionRotation(rotationRequest(uncommitted, harness.oldSession), {
    ...harness.effects,
    addLog: (): ObservationResult => ({ kind: 'ok', value: '' })
  });
  assert(
    held.bridge.rotation.kind === 'failed' &&
      held.blocksLivenessWake &&
      harness.writes.length === 0 &&
      harness.commands.length === 0,
    'expected an uncommitted handoff to keep the failed latch'
  );
}

async function assertFailureLatch(bridge: SelfTestBridge, harness: WorkflowHarness): Promise<HandoffBridgeState> {
  const failedBridge: HandoffBridgeState = {
    ...bridge,
    rotation: {
      baselineHead: 'base',
      expectedPath: 'expected',
      failedAt: '2026-08-01T00:00:00.000Z',
      kind: 'failed',
      observedHead: null,
      reason: 'fixture',
      sourceSessionId: 'session-1'
    }
  };
  const warningCount = harness.warnings.length;
  const latched = await advanceSessionRotation(rotationRequest(failedBridge, harness.oldSession), harness.effects);
  assert(
    latched.blocksLivenessWake && harness.warnings.length === warningCount,
    'expected stable failed-session latch'
  );
  const sentinel: HandoffBridgeState = {
    ...bridge,
    rotation: {
      baselineHead: 'unavailable',
      expectedPath: 'unavailable',
      failedAt: '2026-08-01T00:00:00.000Z',
      kind: 'failed',
      observedHead: null,
      reason: 'fixture pre-gate failure',
      sourceSessionId: 'session-1'
    }
  };
  const sentinelLatched = await advanceSessionRotation(rotationRequest(sentinel, harness.oldSession), {
    ...harness.effects,
    head: (): ObservationResult => {
      throw new Error('sentinel failed rotation must not observe git');
    }
  });
  assert(
    sentinelLatched.bridge.rotation.kind === 'failed' && sentinelLatched.blocksLivenessWake,
    'expected a pre-gate sentinel failure to latch without git observation'
  );
  await assertReplacementResumeDelivery(failedBridge, harness);
  return failedBridge;
}

async function assertReplacementResumeDelivery(
  failedBridge: HandoffBridgeState,
  harness: WorkflowHarness
): Promise<void> {
  const replacementSession = { ...harness.oldSession, sessionId: 'session-2' };
  const adoptionPromptCount = harness.prompts.length;
  const workingReplacement = await advanceSessionRotation(
    rotationRequest(failedBridge, { ...replacementSession, status: 'working' }),
    harness.effects
  );
  assert(
    !workingReplacement.blocksLivenessWake &&
      workingReplacement.bridge.rotation.kind === 'monitoring' &&
      harness.prompts.length === adoptionPromptCount,
    'expected a working replacement session to be adopted without resume delivery'
  );
  const heldReplacement = await advanceSessionRotation(rotationRequest(failedBridge, replacementSession), {
    ...harness.effects,
    readSurface: (): PromptSurface => ({ body: 'busy', kind: 'occupied-input' })
  });
  assert(
    heldReplacement.bridge.rotation.kind === 'failed' &&
      harness.warnings.at(-1)?.reason === 'replacement resume held: surface occupied-input',
    'expected an occupied replacement composer to hold the failed latch for retry'
  );
  const undelivered = await advanceSessionRotation(rotationRequest(failedBridge, replacementSession), {
    ...harness.effects,
    deliverPrompt: (): Promise<DeliveryOutcome> =>
      Promise.resolve(failedDeliveryFixture('replacement resume fixture'))
  });
  assert(
    undelivered.bridge.rotation.kind === 'failed' && undelivered.blocksLivenessWake,
    'expected a failed replacement resume delivery to hold the failed latch'
  );
  const replacement = await advanceSessionRotation(rotationRequest(failedBridge, replacementSession), harness.effects);
  assert(
    replacement.blocksLivenessWake &&
      replacement.bridge.rotation.kind === 'monitoring' &&
      harness.prompts.at(-1) ===
        '/issue-master Read the latest handoff HANDOFF-2026-08-01-session20.md before resuming control-root work.',
    'expected a settled replacement session to receive the resume prompt and complete rotation'
  );
}

// A control root with no root handoff is the bootstrap case: the first rotation
// targets session one and its prompt directs no predecessor deletion.
async function assertBootstrapFirstRotation(bridge: SelfTestBridge): Promise<void> {
  const harness = createHarness();
  const effects: RotationEffects = {
    ...harness.effects,
    listRootFiles: (): readonly string[] => [],
    pathExists: (): boolean => false
  };
  const requested = await advanceSessionRotation(
    rotationRequest(bridge, harness.oldSession, bridge.metric),
    effects
  );
  assert(
    requested.bridge.rotation.kind === 'handoff-requested' &&
      requested.bridge.rotation.expectedPath === 'HANDOFF-2026-08-01-session1.md' &&
      requested.bridge.rotation.predecessorPath === null,
    'expected an empty control root to bootstrap a session-one rotation with an absent predecessor'
  );
  assert(
    harness.prompts.length === 1 &&
      harness.prompts[0].includes('HANDOFF-2026-08-01-session1.md') &&
      !harness.prompts[0].includes('delete the superseded'),
    'expected the bootstrap handoff prompt to direct creation without predecessor deletion'
  );
  const roundTripped = parseHandoffBridge(renderHandoffBridge(requested.bridge), 'bootstrap round trip').rotation;
  assert(
    roundTripped.kind === 'handoff-requested' && roundTripped.predecessorPath === null,
    'expected the absent predecessor to survive a bridge round trip as an absence'
  );
}

export async function runSessionRotationWorkflowSelfTests(bridge: SelfTestBridge): Promise<void> {
  const harness = createHarness();
  await assertHandoffGuards(bridge);
  await assertBootstrapFirstRotation(bridge);
  const requested = await requestHandoff(bridge, harness);
  assertAnchorPersistence(requested, bridge);
  await assertObservationFailures(requested.bridge, harness);
  await assertDoneStatusVerifies(requested.bridge, harness);
  const { clearRequestedWrite, verifiedWrite } = await clearVerifiedHandoff(requested.bridge, harness);
  await assertClearGuards(verifiedWrite, harness);
  await assertResume(clearRequestedWrite, harness);
  const failedBridge = await assertFailureLatch(bridge, harness);
  await assertCommittedHandoffRecovery(bridge);
  await assertUncommittedFailureHolds(bridge);
  for (const state of [...harness.writes, failedBridge])
    assert(
      parseHandoffBridge(renderHandoffBridge(state), 'rotation round trip').rotation.kind === state.rotation.kind,
      `expected ${state.rotation.kind} round trip`
    );
}
