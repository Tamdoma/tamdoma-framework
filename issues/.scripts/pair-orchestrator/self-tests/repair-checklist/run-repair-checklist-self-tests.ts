#!/usr/bin/env bun

import type { RefusalClass } from '../../command-boundaries';
import type { DiscoveredPair } from '../../pair-discovery';
import { runClearRepairSelfTests } from './clear-self-test';
import { runPendingRepairSelfTests } from './pending-self-test';
import { runRefreshRepairSelfTests } from './refresh-self-test';
import { runReleaseRepairSelfTests } from './release-self-test';
import { runRollRepairSelfTests } from './roll-self-test';
import { createRepairChecklistSelfTestContext } from './self-test-context';
import { runUtilityRepairSelfTests } from './utility-self-test';
export async function runRepairChecklistSelfTests(pair: DiscoveredPair, covered: Set<RefusalClass>): Promise<void> {
  const context = createRepairChecklistSelfTestContext(pair);
  await runRefreshRepairSelfTests(context);
  await runUtilityRepairSelfTests(context);
  const implementationEffects = await runClearRepairSelfTests(context);
  await runRollRepairSelfTests(context, covered, implementationEffects);
  await runReleaseRepairSelfTests(context, covered, implementationEffects);
  await runPendingRepairSelfTests(context, covered, implementationEffects);
}
