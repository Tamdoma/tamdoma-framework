#!/usr/bin/env bun

import * as path from 'path';
import { collectIssueRootSignals } from './merged-issue-root-discovery';

export {
  classifyIssueRoot,
  classifyIssueRootEntry,
  classifyRootSeed,
  classifySeriesContainer,
  issuePlanCandidates,
  parseDeliverablePaths
} from './merged-issue-root-classifier';
export type {
  DeliverableProof,
  IssueRootEntryDecision,
  IssueRootEntryInput,
  IssueRootSignals,
  RootClassification,
  RootSeedSignals,
  RootVerdict,
  SeriesContainerSignals
} from './merged-issue-root-classifier';

interface CliOptions {
  repoRoot: string;
  selfTest: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { repoRoot: path.resolve(__dirname, '../..'), selfTest: false };
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === '--self-test') options.selfTest = true;
    if (arg === '--repo') {
      options.repoRoot = path.resolve(argv[index + 1]);
      index++;
    }
  }
  return options;
}

async function runCli(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  if (options.selfTest) {
    const { runMergedIssueRootSelfTest } = await import('./merged-issue-root-self-test');
    runMergedIssueRootSelfTest();
    return;
  }
  console.log(JSON.stringify(collectIssueRootSignals(options.repoRoot), null, 2));
}

if (require.main === module) void runCli();
