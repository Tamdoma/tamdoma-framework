#!/usr/bin/env bun

import { runCliSelfTests } from './cli-self-test';
import { runDiscoverySelfTests } from './discovery-self-test';
import { runEligibilitySelfTests } from './eligibility-self-test';
import { runPostconditionSelfTests } from './postcondition-self-test';
import { runRestorationSelfTests } from './restoration-self-test';
export function runPureSelfTests(): void {
  runDiscoverySelfTests();
  runEligibilitySelfTests();
  runPostconditionSelfTests();
  runRestorationSelfTests();
  runCliSelfTests();
}
