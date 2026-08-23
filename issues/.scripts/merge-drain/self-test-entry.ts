#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { runHistorySelfTest, runLockSelfTests, runPureSelfTests } from './pure-self-tests';
import { runEligibilityRepositorySelfTest } from './self-tests/eligibility-self-test';
import { runDrainSelfTests } from './drain-self-tests';

export async function runSelfTest(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-drain-'));
  try {
    runPureSelfTests();
    runEligibilityRepositorySelfTest(path.join(root, 'eligibility'));
    runLockSelfTests(path.join(root, 'locks'));
    runHistorySelfTest(path.join(root, 'history'));
    await runDrainSelfTests(path.join(root, 'drain'));
    console.log('merge-drain: self-test ok');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
