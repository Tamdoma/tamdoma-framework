import { runCoreProfileSelfTests, runManagedBlockSelfTest } from './profile-installer-core-self-test';
import {
  runActivationSettingsSelfTests,
  runProfileIntegrationSelfTests
} from './profile-installer-integration-self-test';
import { runIssuesyncSelfTests } from './profile-installer-issuesync-self-test';
import { runFixerProfileSelfTests } from './profile-installer-fixer-self-test';

export async function runSelfTest(): Promise<void> {
  await runManagedBlockSelfTest();
  await runActivationSettingsSelfTests();
  await runCoreProfileSelfTests();
  await runIssuesyncSelfTests();
  await runProfileIntegrationSelfTests();
  runFixerProfileSelfTests();
  console.log('install-nudge-profile: self-test ok');
}
