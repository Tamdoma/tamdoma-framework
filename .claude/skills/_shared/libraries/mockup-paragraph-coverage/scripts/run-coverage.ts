#!/usr/bin/env bun

import { runCoverage } from './lib/coverage-core';
import { CoverageHalt } from './lib/types';

interface CliArgs {
  handoff: string;
  pages?: string[];
}

function parseArgs(args: string[]): CliArgs {
  const handoffIndex = args.indexOf('--handoff');
  if (handoffIndex === -1 || args[handoffIndex + 1] === undefined) {
    throw new CoverageHalt('MISSING_INPUT', 'usage: run-coverage.ts --handoff <handoff-path> [--pages <page-id,page-id,...>]');
  }
  const pagesIndex = args.indexOf('--pages');
  const pagesValue = pagesIndex === -1 ? undefined : args[pagesIndex + 1];
  return {
    handoff: args[handoffIndex + 1],
    pages: pagesValue === undefined ? undefined : pagesValue.split(',').map((page) => page.trim()).filter((page) => page.length > 0),
  };
}

try {
  const args = parseArgs(Bun.argv.slice(2));
  const report = runCoverage(args.handoff, args.pages);
  const invented = report.reports.reduce((count, fileReport) => count + fileReport.invented.length, 0);
  console.log(`COVERAGE ${report.status} matched=${report.matched_count} missing=${report.missing_count} invented=${invented}`);
  process.exit(report.status === 'pass' ? 0 : 1);
} catch (error) {
  if (error instanceof CoverageHalt) {
    console.error(`${error.code}: ${error.message}`);
    process.exit(2);
  }
  throw error;
}
