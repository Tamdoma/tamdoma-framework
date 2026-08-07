#!/usr/bin/env bun

import { runCurrentDiagnosticsSelfTests } from './current-self-test';
import { runNarrationDiagnosticsSelfTests } from './narration-self-test';
import { runRecordDiagnosticsSelfTests } from './record-self-test';
import { runReplacementDiagnosticsSelfTests } from './replacement-self-test';
import { runRetentionDiagnosticsSelfTests } from './retention-self-test';
import { runStateDiagnosticsSelfTests } from './state-self-test';
export async function runDiagnosticsSelfTests(root: string): Promise<void> {
  const shared = await runNarrationDiagnosticsSelfTests(root);
  await runStateDiagnosticsSelfTests(shared);
  const records = await runRecordDiagnosticsSelfTests(shared);
  runCurrentDiagnosticsSelfTests(shared, records);
  await runReplacementDiagnosticsSelfTests(shared, records);
  await runRetentionDiagnosticsSelfTests(root);
}
