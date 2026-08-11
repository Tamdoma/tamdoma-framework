#!/usr/bin/env bun

import type { RefusalClass } from '../../command-boundaries';
import type { DiscoveredPair } from '../../pair-discovery';
import { runArtifactReducerSelfTests } from './artifact-self-test';
import { runCompletionReducerSelfTests } from './completion-self-test';
import { runDispatchReducerSelfTests } from './dispatch-self-test';
import { runUnifiedLaneReducerSelfTests } from './unified-lane-self-test';
export function runArtifactAndReducerSelfTests(pair: DiscoveredPair, covered: Set<RefusalClass>): void {
  runArtifactReducerSelfTests();
  runDispatchReducerSelfTests(pair, covered);
  runCompletionReducerSelfTests();
  runUnifiedLaneReducerSelfTests();
}
