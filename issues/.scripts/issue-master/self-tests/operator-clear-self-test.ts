import {
  assert,
  type HandoffBridgeState,
  type OperatorClearMarker,
  type PromptSurface,
  type RotationSession
} from '../session-rotation-codec';
import { advanceSessionRotation, ROTATION_HOLD_ESCALATION_EVALUATIONS } from '../session-rotation-policy';
import { createHarness, rotationRequest, type WorkflowHarness } from './session-rotation-workflow-self-test-fixtures';

const MONITORING: HandoffBridgeState = {
  rotation: { kind: 'monitoring', sessionId: 'session-1', heldEvaluations: 0 }
};

function marker(paneId: string): OperatorClearMarker {
  return {
    paneId,
    recordedAt: '2026-08-01T00:00:10.000Z',
    // Deliberately not the session id the harness reports. Herdr publishes a pane's agent_session
    // once at process start, so after a `/clear` the id rotation observes is the pre-clear one
    // while the hook records the true new one. A resume keyed on session id would never fire.
    sessionId: 'session-after-clear',
    workspaceId: 'workspace-a'
  };
}

function armed(paneId: string): WorkflowHarness {
  const harness = createHarness();
  harness.operatorClear.marker = marker(paneId);
  return harness;
}

async function assertOperatorClearResumes(): Promise<void> {
  const harness = armed('pane');
  const result = await advanceSessionRotation(rotationRequest(MONITORING, harness.oldSession), harness.effects);
  assert(harness.prompts.length === 1, 'expected an operator-cleared pane to receive one resume prompt');
  assert(
    harness.prompts[0].includes('HANDOFF-2026-08-01-session20.md'),
    'expected the resume prompt to name the newest root handoff'
  );
  assert(harness.operatorClear.consumed === 1, 'expected the delivered resume to consume the operator-clear marker');
  assert(
    result.bridge.rotation.kind === 'monitoring' && result.bridge.rotation.sessionId === harness.oldSession.sessionId,
    'expected the adopted replacement to be recorded as the monitored session'
  );
}

// The metric is what the monitoring latch normally acts on, and a freshly cleared session sits far
// under threshold. This is the regression that matters: before the marker existed the pass below
// returned no-action forever and the successor waited at an empty composer.
async function assertResumeIsNotThresholdDriven(): Promise<void> {
  const harness = armed('pane');
  await advanceSessionRotation(
    rotationRequest(MONITORING, harness.oldSession, {
      contextWindow: {
        contextWindowSize: 200_000,
        totalInputTokens: 1_000,
        totalOutputTokens: 10,
        usedPercentage: 1
      },
      sessionId: 'session-1',
      updatedAt: '2026-08-01T00:00:00.000Z'
    }),
    harness.effects
  );
  assert(harness.prompts.length === 1, 'expected a far-under-threshold cleared pane to still be resumed');
  assert(harness.commands.length === 0, 'expected no rotation handoff to be requested for an operator clear');
}

async function assertUnmarkedPaneIsUntouched(): Promise<void> {
  for (const [name, harness] of [
    ['no marker', createHarness()],
    ['marker for another pane', armed('other-pane')]
  ] as const) {
    const result = await advanceSessionRotation(rotationRequest(MONITORING, harness.oldSession), harness.effects);
    assert(harness.prompts.length === 0, `expected ${name} to deliver no resume prompt`);
    assert(harness.operatorClear.consumed === 0, `expected ${name} to consume no marker`);
    assert(result.bridge === MONITORING, `expected ${name} to leave the monitoring bridge untouched`);
  }
}

// Every hold must keep the evidence. Dropping the marker on a hold would strand the successor
// exactly as before, because the hold exists so the next pass can retry.
async function assertHoldsKeepTheMarker(): Promise<void> {
  const working: RotationSession = { ...createHarness().oldSession, status: 'working' };
  const unsettled = armed('pane');
  await advanceSessionRotation(rotationRequest(MONITORING, working), unsettled.effects);
  assert(unsettled.prompts.length === 0, 'expected an unsettled replacement to hold rather than be prompted');
  assert(unsettled.operatorClear.consumed === 0, 'expected an unsettled hold to keep the operator-clear marker');

  const occupied = armed('pane');
  await advanceSessionRotation(rotationRequest(MONITORING, occupied.oldSession), {
    ...occupied.effects,
    readSurface: (): PromptSurface => ({ body: 'operator is mid-sentence', kind: 'occupied-input' })
  });
  assert(occupied.prompts.length === 0, 'expected an occupied composer to hold rather than be typed over');
  assert(occupied.operatorClear.consumed === 0, 'expected an occupied-composer hold to keep the marker');
}

// An issue-master hosts its watchdog inside its own pane, so its agent_status is permanently
// 'working': `sessionSettled` is never true and `classifyPromptSurface` maps every non-idle status
// to `non-input`, so both settle gates are shut by construction for the panes this path exists to
// rescue. The hold used to return the bridge unchanged, so the budget never moved and the resume
// waited forever while `blocksLivenessWake` silenced the pane — that is how one held resume took
// every issue-master off the board.
async function assertUnsettleablePaneEscalates(): Promise<void> {
  const harness = armed('pane');
  const working: RotationSession = { ...harness.oldSession, status: 'working' };
  const effects = {
    ...harness.effects,
    readSurface: (): PromptSurface => ({ kind: 'non-input', reason: 'unsettled-pane' })
  };
  let bridge = MONITORING;
  for (let pass = 1; pass <= ROTATION_HOLD_ESCALATION_EVALUATIONS; pass += 1) {
    const held = await advanceSessionRotation(rotationRequest(bridge, working), effects);
    assert(!held.blocksLivenessWake, 'expected a held replacement resume to keep waking the pane');
    assert(
      held.bridge.rotation.kind === 'monitoring' && held.bridge.rotation.heldEvaluations === pass,
      'expected each unsettled hold to spend one evaluation of the settle budget'
    );
    bridge = held.bridge;
  }
  const promptsBeforeEscalation = harness.prompts.length;
  assert(promptsBeforeEscalation === 0, 'expected no resume prompt while the settle budget remains');
  await advanceSessionRotation(rotationRequest(bridge, working), effects);
  assert(
    harness.prompts.length === 1 && harness.operatorClear.consumed === 1,
    'expected a pane that can never settle to be resumed once its settle budget is spent'
  );
}

export async function runOperatorClearSelfTests(): Promise<void> {
  await assertOperatorClearResumes();
  await assertResumeIsNotThresholdDriven();
  await assertUnmarkedPaneIsUntouched();
  await assertHoldsKeepTheMarker();
  await assertUnsettleablePaneEscalates();
}
