#!/usr/bin/env bun

export {
  addUntrackedSeriesSibling,
  assertRunStatusRecordSuccessorError,
  assertThrows,
  assertThrowsContaining,
  clonedFixtureRepo,
  createFixtureRepo,
  createFixtureRepoFactory,
  execGitText,
  fixtureConfigYaml,
  runIssueParsingCoreSelfTests,
  writeFixtureFile
} from './self-tests/fixture-repository';
export { auditLiveSeries } from './repository-audit';
export {
  issueMasterEventHooks,
  issueMasterHookContainer,
  planIssueMasterHookEntry,
  planIssueMasterStatusLine,
  stampIssueMasterSettings,
  writeIssueMasterSettings
} from './issue-master-settings';
export type {
  FixtureRepo,
  FixtureRepoFactory,
  RunStatusRecordSuccessorErrorAssertion
} from './self-tests/fixture-repository';
export { runConfigRoundTripSelfTests, runConfigValidationSelfTests } from './self-tests/config-self-test';
