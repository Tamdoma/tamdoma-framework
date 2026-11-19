// Tamdoma/tamdoma-framework#705: a timed-out case does not change the
// environment of the case that runs after it. A child `bun test` runs
// late-case.fixture.ts (no suite discovers it) with a short --timeout; its
// JUnit report gives each case's result in declaration order.

import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { REPO } from './fixture';

const FIXTURE_FILE = './.claude/skills/admin-satellite-discard/test/late-case.fixture.ts';

interface CaseResult {
  readonly name: string;
  readonly failureType: string | null;
}

function junitCases(xml: string): CaseResult[] {
  return [...xml.matchAll(/<testcase name="([^"]*)"[^>]*?(\/>|>([\s\S]*?)<\/testcase>)/g)].map((match) => ({
    name: match[1],
    failureType: match[3] === undefined ? null : (/<failure type="([^"]*)"/.exec(match[3])?.[1] ?? null)
  }));
}

test('a timed-out case leaves the next case its own env and files (#705)', () => {
  const outDir = mkdtempSync(join(tmpdir(), 'late-case-report-'));
  const reportPath = join(outDir, 'junit.xml');
  try {
    const child = spawnSync(process.execPath, ['test', '--timeout=1000', '--reporter=junit', `--reporter-outfile=${reportPath}`, FIXTURE_FILE], {
      cwd: REPO,
      encoding: 'utf8',
      env: process.env
    });
    const output = `${child.stdout}\n${child.stderr}`;
    const cases = junitCases(readFileSync(reportPath, 'utf8'));

    expect(cases.map((entry) => entry.failureType), `per-case results\n${output}`).toEqual(['TimeoutError', null]);
    expect(child.status, `child exit code\n${output}`).toBe(1);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}, 120_000);
