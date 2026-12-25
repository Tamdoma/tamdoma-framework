#!/usr/bin/env bun

import { runCoverage } from './lib/coverage-core';
import { ImageCoverageError } from './lib/types';

function handoffPath(args: string[]): string {
  const index = args.indexOf('--handoff');
  if (index === -1 || args[index + 1] === undefined) {
    throw new ImageCoverageError('MISSING_INPUT', 'usage: run-coverage.ts --handoff <test-verify-handoff-path>');
  }
  return args[index + 1];
}

try {
  const report = await runCoverage(handoffPath(Bun.argv.slice(2)));
  console.log(report.verdict);
  for (const citation of report.citations) console.log(`- ${citation}`);
  process.exit(report.verdict === 'PASS' ? 0 : 1);
} catch (error) {
  if (error instanceof ImageCoverageError) {
    console.error(`${error.code}: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
