#!/usr/bin/env bun

import type { FixtureRepoFactory } from '../../self-test-support';
import { runAmendmentBlockSelfTests } from './amendment-self-test';
import { runBaseBlockSelfTests } from './base-self-test';
import { runBoundsBlockSelfTests } from './bounds-self-test';
import { runEnvironmentalProbeSelfTests } from './environmental-probe-self-test';
import { runQualityFailureEvidenceSelfTests } from './quality-failure-evidence-self-test';
import { runEnvironmentalBlockSelfTests } from './environmental-self-test';
import { runFenceExemptionBlockSelfTests } from './fence-exemption-self-test';
import { runImplementationBlockSelfTests } from './implementation-self-test';
import { runMixedBlockSelfTests } from './mixed-self-test';
import { runPlanningBlockSelfTests } from './planning-self-test';
import { runQueueBlockSelfTests } from './queue-self-test';
import { runSeriesBlockSelfTests } from './series-self-test';
import { runSettledConditionBlockSelfTests } from './settled-condition-self-test';
export function runRunStatusBlockSelfTests(createFixture: FixtureRepoFactory): void {
  runBaseBlockSelfTests(createFixture);
  runSettledConditionBlockSelfTests(createFixture);
  runPlanningBlockSelfTests(createFixture);
  runImplementationBlockSelfTests(createFixture);
  runQueueBlockSelfTests(createFixture);
  runBoundsBlockSelfTests(createFixture);
  runSeriesBlockSelfTests(createFixture);
  runAmendmentBlockSelfTests(createFixture);
  runEnvironmentalBlockSelfTests(createFixture);
  runEnvironmentalProbeSelfTests(createFixture);
  runQualityFailureEvidenceSelfTests(createFixture);
  runFenceExemptionBlockSelfTests(createFixture);
  runMixedBlockSelfTests(createFixture);
}
