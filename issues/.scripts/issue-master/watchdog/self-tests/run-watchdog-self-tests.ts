#!/usr/bin/env bun

import { runGitMatrixSelfTest, runMovingHeadSelfTest } from './loop/git-matrix-self-test';
import { runWatchdogContainmentSelfTests } from './containment-self-test';
import { runSupervisionSelfHealingSelfTests } from './supervision-self-healing-self-test';
import { runWatchdogDeliverySelfTests } from './delivery-self-test';
import { runWatchdogEscalationSelfTests } from './escalation-self-test';
import { assertDriverGiveUpEscalates } from './driver-give-up-escalation-self-test';
import { runWatchdogFixtureCommandSelfTests } from './fixture-command-self-test';
import { runWatchdogLockSelfTests } from './lock-self-test';
import { runWatchdogCycleContainmentSelfTests } from './cycle-containment-self-test';
import { runWatchdogRotationSelfTests } from './rotation-self-test';
import { createWatchdogSelfTestContext, fixtureGit } from './self-test-context';
import { runWatchdogStateSelfTests } from './state-self-test';
import { runWatchdogTransportSelfTests } from './transport-self-test';
import { runWakeOwnerLanePresenceSelfTests } from './wake-owner-lane-presence-self-test';
export async function runSelfTest(): Promise<void> {
  runWatchdogFixtureCommandSelfTests(fixtureGit);
  await runGitMatrixSelfTest();

  await runMovingHeadSelfTest();
  const context = createWatchdogSelfTestContext();
  await runWatchdogStateSelfTests(context);
  await runWatchdogLockSelfTests(context);
  await runWatchdogCycleContainmentSelfTests(context);
  await runWatchdogContainmentSelfTests(context);
  await runSupervisionSelfHealingSelfTests();
  runWakeOwnerLanePresenceSelfTests();
  const delivery = await runWatchdogDeliverySelfTests(context);
  await runWatchdogRotationSelfTests(context, delivery);
  await runWatchdogTransportSelfTests(context, delivery);
  await runWatchdogEscalationSelfTests(context);
  await assertDriverGiveUpEscalates(context);

  console.log('issue-master-watchdog: self-test passed');
}
