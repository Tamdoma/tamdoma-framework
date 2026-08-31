import type { JsonObject } from '../../issue-master-liveness';
import { type DeliveryOutcome } from '../../pair-orchestrator';
import {
  assert,
  assertBoundaryError,
  parseHandoffBridge,
  renderHandoffBridge,
  type ClearDeliveryResult,
  type HandoffBridgeState,
  type ObservationResult,
  type PathObservationResult,
  type PromptSurface,
  type RotationEffects,
  type RotationSession,
  type RotationWarning
} from '../session-rotation-codec';
import { advanceSessionRotation, ROTATION_HOLD_ESCALATION_EVALUATIONS } from '../session-rotation-policy';
import type { SelfTestBridge } from './session-rotation-policy-self-test';
import {
  createHarness,
  failedDeliveryFixture,
  failedRotationFixture,
  observationFailureFixtures,
  rotationRequest,
  type WorkflowHarness
} from './session-rotation-workflow-self-test-fixtures';

type RotationResult = Awaited<ReturnType<typeof advanceSessionRotation>>;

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
  assert(
    [
      'Write a delta-only handoff',
      'Do not restate the board, supervision state, git state, operator delegations, or open debt',
      'issues/continuity/delegations.yaml',
      'issues/continuity/debt.yaml'
    ].every((instruction) => harness.prompts[0].includes(instruction)),
    'expected the handoff prompt to demand a delta-only note and route delegations and debt to the continuity stores'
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
    result.bridge.rotation.kind === 'resume-requested' && commands.join('|') === '/configured-clear',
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
    cleared.bridge.rotation.kind === 'resume-requested' &&
      cleared.bridge.rotation.replacementSessionId === 'session-2' &&
      cleared.bridge.rotation.heldEvaluations === 0 &&
      cleared.blocksLivenessWake &&
      harness.commands.join('|') === '/configured-clear' &&
      harness.prompts.length === promptCount + 1 &&
      harness.prompts.at(-1) ===
        '/issue-master Read the latest handoff HANDOFF-2026-08-01-session20.md before resuming control-root work.',
    'expected a verified clear to chain the resume prompt and hold resume-requested pending verification'
  );
  await assertChainedResumeVerification(cleared.bridge, harness);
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

async function assertChainedResumeVerification(cleared: HandoffBridgeState, harness: WorkflowHarness): Promise<void> {
  const verifiedResume = await advanceSessionRotation(
    rotationRequest(cleared, { ...harness.oldSession, sessionId: 'session-2', status: 'working' }),
    harness.effects
  );
  assert(
    verifiedResume.bridge.rotation.kind === 'monitoring' &&
      verifiedResume.bridge.rotation.sessionId === 'session-2' &&
      !verifiedResume.blocksLivenessWake,
    'expected a working replacement to complete resume verification into monitoring'
  );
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

async function assertSelfResumedCompletion(
  cleared: HandoffBridgeState,
  newSession: RotationSession,
  harness: WorkflowHarness
): Promise<void> {
  const selfResumedPromptCount = harness.prompts.length;
  const selfResumed = await advanceSessionRotation(
    rotationRequest(cleared, { ...newSession, status: 'working' }),
    harness.effects
  );
  assert(
    selfResumed.bridge.rotation.kind === 'clear-requested' &&
      selfResumed.blocksLivenessWake &&
      harness.prompts.length === selfResumedPromptCount &&
      harness.warnings.at(-1)?.reason === 'resume held: replacement session unsettled (working)',
    'expected a working replacement session to hold the clear-requested rotation instead of silent adoption'
  );
  assert(cleared.rotation.kind === 'clear-requested', 'expected clear-requested rotation fixture');
  const escalatedBridge: HandoffBridgeState = {
    ...cleared,
    rotation: { ...cleared.rotation, heldEvaluations: ROTATION_HOLD_ESCALATION_EVALUATIONS }
  };
  const escalated = await advanceSessionRotation(
    rotationRequest(escalatedBridge, { ...newSession, status: 'working' }),
    harness.effects
  );
  assert(
    escalated.bridge.rotation.kind === 'resume-requested' && harness.prompts.length === selfResumedPromptCount + 1,
    'expected an escalated unsettled replacement to receive the resume prompt into the queueing composer'
  );
}

async function assertResume(cleared: HandoffBridgeState, harness: WorkflowHarness): Promise<HandoffBridgeState> {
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
  await assertSelfResumedCompletion(cleared, newSession, harness);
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
    resumed.bridge.rotation.kind === 'resume-requested' &&
      resumed.blocksLivenessWake &&
      harness.prompts.at(-1) ===
        '/issue-master Read the latest handoff HANDOFF-2026-08-01-session20.md before resuming control-root work.',
    'expected one fresh-session resume referencing the latest root handoff'
  );
  return resumed.bridge;
}

async function assertResumeVerificationHolds(
  resumeRequested: HandoffBridgeState,
  newSession: RotationSession,
  harness: WorkflowHarness
): Promise<void> {
  const promptCount = harness.prompts.length;
  const nullHold = await advanceSessionRotation(rotationRequest(resumeRequested, null), harness.effects);
  assert(
    nullHold.bridge.rotation.kind === 'resume-requested' &&
      nullHold.blocksLivenessWake &&
      harness.prompts.length === promptCount,
    'expected an unobserved replacement to hold resume-requested unchanged'
  );
  const sourceHold = await advanceSessionRotation(
    rotationRequest(resumeRequested, harness.oldSession),
    harness.effects
  );
  assert(
    sourceHold.bridge.rotation.kind === 'resume-requested' && harness.prompts.length === promptCount,
    'expected a still-reported source session to hold resume-requested unchanged'
  );
  const redelivered = await advanceSessionRotation(rotationRequest(resumeRequested, newSession), harness.effects);
  assert(
    redelivered.bridge.rotation.kind === 'resume-requested' &&
      redelivered.bridge.rotation.heldEvaluations === 1 &&
      harness.prompts.length === promptCount + 1 &&
      harness.prompts.at(-1) ===
        '/issue-master Read the latest handoff HANDOFF-2026-08-01-session20.md before resuming control-root work.',
    'expected an idle empty-composer replacement to receive one resume redelivery with an advanced budget'
  );
}

async function assertResumeVerificationOutcomes(
  resumeRequested: HandoffBridgeState,
  newSession: RotationSession,
  harness: WorkflowHarness
): Promise<void> {
  assert(resumeRequested.rotation.kind === 'resume-requested', 'expected resume-requested rotation fixture');
  const exhaustedBridge: HandoffBridgeState = {
    ...resumeRequested,
    rotation: { ...resumeRequested.rotation, heldEvaluations: ROTATION_HOLD_ESCALATION_EVALUATIONS }
  };
  const exhausted = await advanceSessionRotation(rotationRequest(exhaustedBridge, newSession), harness.effects);
  assert(
    exhausted.bridge.rotation.kind === 'failed' &&
      harness.warnings.at(-1)?.reason === 'resume redelivery budget exhausted',
    'expected the resume redelivery budget to exhaust into a failed latch'
  );
  const staged = await advanceSessionRotation(rotationRequest(resumeRequested, newSession), {
    ...harness.effects,
    readSurface: (): PromptSurface => ({ body: 'staged', kind: 'occupied-input' })
  });
  assert(
    staged.bridge.rotation.kind === 'failed' &&
      harness.warnings.at(-1)?.reason === 'resume prompt staged but never submitted',
    'expected an idle occupied composer to fail resume verification'
  );
  const running = await advanceSessionRotation(
    rotationRequest(resumeRequested, { ...newSession, status: 'working' }),
    harness.effects
  );
  assert(
    running.bridge.rotation.kind === 'monitoring' &&
      running.bridge.rotation.sessionId === 'session-2' &&
      !running.blocksLivenessWake,
    'expected a running replacement to complete resume verification into monitoring'
  );
  const expiredBridge: HandoffBridgeState = {
    ...resumeRequested,
    rotation: { ...resumeRequested.rotation, deadlineAt: '2026-08-01T00:00:00.000Z' }
  };
  const expired = await advanceSessionRotation(rotationRequest(expiredBridge, newSession), harness.effects);
  assert(
    expired.bridge.rotation.kind === 'failed' &&
      harness.warnings.at(-1)?.reason === 'resume verification deadline exceeded',
    'expected an expired resume verification to fail'
  );
}

async function assertCommittedHandoffRecovery(bridge: SelfTestBridge): Promise<void> {
  const harness = createHarness();
  const committed = failedRotationFixture(bridge, 'HANDOFF-2026-08-01-session21.md');
  const recovered = await advanceSessionRotation(rotationRequest(committed, harness.oldSession), {
    ...harness.effects,
    pathExistsAtHead: (): PathObservationResult => ({ exists: true, kind: 'ok' })
  });
  assert(
    recovered.bridge.rotation.kind === 'resume-requested' &&
      recovered.bridge.rotation.replacementSessionId === 'session-2' &&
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
  // The resume path requires proof the pane was actually cleared. A differing session id alone is
  // not that proof — the registry declaration and Herdr's agent_session disagree on panes that were
  // never cleared — so the SessionStart clear marker is what admits these guards.
  harness.operatorClear.marker = {
    paneId: harness.oldSession.paneId,
    recordedAt: '2026-08-01T00:00:00.000Z',
    sessionId: replacementSession.sessionId,
    workspaceId: harness.oldSession.workspaceId
  };
  const adoptionPromptCount = harness.prompts.length;
  const workingReplacement = await advanceSessionRotation(
    rotationRequest(failedBridge, { ...replacementSession, status: 'working' }),
    harness.effects
  );
  // Amended deliberately. This previously asserted the failed latch HOLDS on a working replacement,
  // which is correct only while 'working' is a passing condition. An issue-master hosts its watchdog
  // inside its own pane, so its status is 'working' permanently and the hold never ended: the failed
  // shape carries no settle budget, so nothing could escalate it, and the hold blocked liveness wakes
  // the whole time. Re-arming to monitoring keeps every guarantee the hold had — the marker is not
  // consumed, no prompt is delivered on an unproven session — and adds the bounded budget that
  // eventually resumes the successor instead of stranding it.
  assert(
    !workingReplacement.blocksLivenessWake &&
      workingReplacement.bridge.rotation.kind === 'monitoring' &&
      harness.prompts.length === adoptionPromptCount &&
      harness.operatorClear.consumed === 0,
    'expected a working replacement to re-arm to monitoring, keeping the marker and delivering no prompt'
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
    deliverPrompt: (): Promise<DeliveryOutcome> => Promise.resolve(failedDeliveryFixture('replacement resume fixture'))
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
  const requested = await advanceSessionRotation(rotationRequest(bridge, harness.oldSession, bridge.metric), effects);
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

// A differing live session id is not proof the pane was cleared: the registry declaration and the
// agent_session Herdr publishes at process start routinely disagree, so the mismatch fires on panes
// that were never cleared. Resuming on that inference types the successor's mission into a live
// session, and the settled/empty-composer guards cannot catch it because a long-running session
// between turns is settled with an empty composer too. Without a clear marker the rotation must
// re-arm against the observed session and deliver nothing.
async function assertFailedSessionMismatchRearms(bridge: SelfTestBridge, harness: WorkflowHarness): Promise<void> {
  const failedBridge: HandoffBridgeState = {
    ...bridge,
    rotation: {
      baselineHead: 'base',
      expectedPath: 'expected',
      failedAt: '2026-08-01T00:00:00.000Z',
      kind: 'failed',
      observedHead: null,
      reason: 'source session changed before clear delivery',
      sourceSessionId: 'session-1'
    }
  };
  const replacement: RotationSession = { ...harness.oldSession, sessionId: 'session-9' };
  harness.operatorClear.marker = null;
  const promptCount = harness.prompts.length;
  const commandCount = harness.commands.length;
  const rearmed = await advanceSessionRotation(rotationRequest(failedBridge, replacement), harness.effects);
  assert(
    rearmed.bridge.rotation.kind === 'monitoring' &&
      rearmed.bridge.rotation.sessionId === 'session-9' &&
      rearmed.bridge.rotation.heldEvaluations === 0,
    'expected an unproven session mismatch to re-arm monitoring against the observed session'
  );
  assert(
    harness.prompts.length === promptCount && harness.commands.length === commandCount,
    'expected an unproven session mismatch to deliver neither a resume prompt nor a clear'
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
  const resumeRequested = await assertResume(clearRequestedWrite, harness);
  const newSession: RotationSession = { ...harness.oldSession, sessionId: 'session-2' };
  await assertResumeVerificationHolds(resumeRequested, newSession, harness);
  await assertResumeVerificationOutcomes(resumeRequested, newSession, harness);
  const failedBridge = await assertFailureLatch(bridge, harness);
  await assertFailedSessionMismatchRearms(bridge, harness);
  await assertCommittedHandoffRecovery(bridge);
  await assertUncommittedFailureHolds(bridge);
  for (const state of [...harness.writes, failedBridge])
    assert(
      parseHandoffBridge(renderHandoffBridge(state), 'rotation round trip').rotation.kind === state.rotation.kind,
      `expected ${state.rotation.kind} round trip`
    );
}
