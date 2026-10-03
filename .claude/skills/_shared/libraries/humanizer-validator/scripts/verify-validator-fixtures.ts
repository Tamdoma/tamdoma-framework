#!/usr/bin/env bun

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { validateMarkdownFile } from './lib/validator-core';
import { ValidatorHalt } from './lib/types';

interface ExpectedFixture {
  exit_code: 0 | 1 | 2;
  status?: 'pass' | 'fail';
  violation_rules?: string[];
  skipped_count?: number;
  halt_code?: string;
}

interface FixtureResult {
  name: string;
  status: 'pass' | 'fail';
  message?: string;
}

interface CliUsageErrorCase {
  name: string;
  args: string[];
}

const fixtureRootIndex = process.argv.indexOf('--fixtures-root');
const fixtureRoot = fixtureRootIndex === -1
  ? '.claude/skills/_shared/libraries/humanizer-validator/kit/fixtures'
  : process.argv[fixtureRootIndex + 1];
const validatorCliPath = '.claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts';

function readExpected(path: string): ExpectedFixture {
  return JSON.parse(readFileSync(join(path, 'expected.json'), 'utf8')) as ExpectedFixture;
}

function fixtureMarkdown(path: string): string {
  const files = readdirSync(path).filter((file) => file.endsWith('.md'));
  if (files.length !== 1) throw new Error(`fixture ${path} must contain one markdown file`);
  return join(path, files[0]);
}

function runFixture(path: string): FixtureResult {
  try {
    const expected = readExpected(path);
    try {
      const report = validateMarkdownFile(fixtureMarkdown(path));
      const actualRules = Array.from(new Set(report.violations.map((violation) => violation.rule))).sort();
      const expectedRules = (expected.violation_rules ?? []).sort();
      const exitCode = report.status === 'pass' ? 0 : 1;
      const ok = exitCode === expected.exit_code
        && report.status === expected.status
        && JSON.stringify(actualRules) === JSON.stringify(expectedRules)
        && (expected.skipped_count === undefined || report.skipped.length === expected.skipped_count);
      return { name: path, status: ok ? 'pass' : 'fail' };
    } catch (error) {
      if (error instanceof ValidatorHalt) {
        const ok = expected.exit_code === 2 && expected.halt_code === error.code;
        return { name: path, status: ok ? 'pass' : 'fail' };
      }
      throw error;
    }
  } catch (error) {
    return { name: path, status: 'fail', message: error instanceof Error ? error.message : String(error) };
  }
}

function fixtureDirectories(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    if (!entry.isDirectory()) return [];
    const expectedPath = join(path, 'expected.json');
    if (existsSync(expectedPath)) return [path];
    return fixtureDirectories(path);
  });
}

function runCliUsageErrorCase(testCase: CliUsageErrorCase): FixtureResult {
  const result = Bun.spawnSync([process.execPath, validatorCliPath, ...testCase.args]);
  const stderr = result.stderr.toString();
  const ok = result.exitCode === 2
    && stderr.includes('USAGE_ERROR')
    && !stderr.includes('ValidatorHalt:')
    && !stderr.includes('Bun v');
  return { name: testCase.name, status: ok ? 'pass' : 'fail' };
}

const cliUsageErrorCases: CliUsageErrorCase[] = [
  { name: 'cli-usage-error/invalid-format', args: ['--format', 'xml'] },
  { name: 'cli-usage-error/missing-markdown-path', args: [] },
];

const results = [
  ...fixtureDirectories(fixtureRoot).map(runFixture),
  ...cliUsageErrorCases.map(runCliUsageErrorCase),
];
const failed = results.filter((result) => result.status === 'fail');
for (const result of results) console.log(`${result.status.toUpperCase()} ${result.name}${result.message === undefined ? '' : ` - ${result.message}`}`);
if (failed.length > 0) throw new Error(`validator fixture failures: ${failed.map((result) => result.name).join(', ')}`);
