#!/usr/bin/env bun

import { CoverageHalt } from '../../mockup-paragraph-coverage/scripts/lib/types';
import { runCoverage } from './lib/coverage-core';
import { RenderCoverageHalt } from './lib/types';

function handoffPath(args: string[]): string {
  const index = args.indexOf('--handoff');
  if (index === -1 || args[index + 1] === undefined) {
    throw new RenderCoverageHalt('MISSING_INPUT', 'usage: run-coverage.ts --handoff <test-verify-handoff-path>');
  }
  return args[index + 1];
}

try {
  const report = runCoverage(handoffPath(Bun.argv.slice(2)));
  process.exit(report.status === 'pass' ? 0 : 1);
} catch (error) {
  if (error instanceof RenderCoverageHalt || error instanceof CoverageHalt) {
    console.error(`${error.code}: ${error.message}`);
    process.exit(2);
  }
  throw error;
}
