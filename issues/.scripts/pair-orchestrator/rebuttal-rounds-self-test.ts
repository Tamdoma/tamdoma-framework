#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import { reducerForCapture } from './iteration-context';
import type { OmittedRebuttalRoundsCaptureAssertion } from './lifecycle-boundary-self-test';
import type { FreshCapture } from './postcondition-policy';
import { targetFixture } from './self-test-fixtures';
import { assert } from './test-harness';

export function assertOmittedRebuttalRoundsCapture(assertion: OmittedRebuttalRoundsCaptureAssertion): void {
  const defaultRoundsConfig: IssuesOrchestrator = {
    enabled: true,
    issue_master_context_threshold: 150_000,
    checkpoint_context_threshold: { claude: 120_000 }
  };
  const capture: FreshCapture = {
    target: targetFixture(assertion.phase),
    pair: assertion.pair,
    phase: assertion.phase,
    status: assertion.status,
    statusRead: {
      slug: 'sample',
      phase: assertion.phase,
      runStatusFilePath: 'issues/open/sample/run-status.yaml',
      statusState: 'present',
      status: assertion.status,
      terminalSentence: 'Next step: Run check-issue to review the implementation.'
    },
    artifacts: assertion.artifacts
  };
  const decision = reducerForCapture(capture, defaultRoundsConfig);
  assert(
    decision.kind === 'dispatch' &&
      decision.actions.length === 1 &&
      decision.actions[0].id === assertion.expectedActionId,
    assertion.message
  );
}
