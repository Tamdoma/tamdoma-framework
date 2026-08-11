#!/usr/bin/env bun

import { runConsumedSeedRestorationSelfTest, runVolatileRunStateRestorationSelfTest } from '../merge-drain-fixtures';
import { runConnectorSelfTests } from './connector-self-test';
import { runHoldSelfTests } from './hold-self-test';
import { runReleaseSelfTests } from './release-self-test';
import { runSerialSelfTests } from './serial-self-test';
import { runStopSelfTests } from './stop-self-test';
export async function runDrainSelfTests(root: string): Promise<void> {
  runConsumedSeedRestorationSelfTest(root);
  runVolatileRunStateRestorationSelfTest(root);
  await runConnectorSelfTests(root);
  await runReleaseSelfTests(root);
  await runSerialSelfTests(root);
  await runStopSelfTests(root);
  await runHoldSelfTests(root);
}
