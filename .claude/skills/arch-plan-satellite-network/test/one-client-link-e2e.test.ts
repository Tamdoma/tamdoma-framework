// One-client-link e2e (brief-8): real stage CLIs end to end on a six-site
// network (5 non-review + 1 review), checked-in fixture bodies standing in
// for the writer. The runner owns the synthesized project root; this test
// asserts the report and the planned placement mix.

import { expect, test } from 'bun:test';
import { existsSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RUNNER = join(import.meta.dir, 'one-client-link-e2e-runner.ts');
const WORKTREE = join(import.meta.dir, '..', '..', '..', '..');

interface E2eReport {
  ok: boolean;
  run_root: string;
  placements: { footer: string[]; rank: string; home: string[] };
  partial_home_site: string;
  assembled_pages: number;
  verify_verdict: string;
  audit_cli_exits: { site_id: string; exit: number }[];
  routes_checked: number;
  client_urls: Record<string, string>;
  negative_link_check: { site_id: string; exit: number };
}

const CLIENT_URL = 'https://sonoranflow.example';
const EXPECTED_TARGETS: Record<string, string> = {
  'site-1': CLIENT_URL + '/locations/rincon/',
  'site-3': CLIENT_URL + '/locations/sabino/',
  'site-5': CLIENT_URL + '/locations/oro-valley/',
};

test('one-client-link e2e: six-site network, mixed placements, real verify and audit', () => {
  const runRoot = realpathSync(mkdtempSync(join(tmpdir(), 'one-client-link-e2e-')));
  const proc = spawnSync(process.execPath, [RUNNER, WORKTREE, runRoot], {
    cwd: WORKTREE,
    env: process.env,
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 480000,
  });
  const stdout = proc.stdout.toString();
  const stderr = proc.stderr.toString();
  const reportLine = stdout.split('\n').find((line) => line.startsWith('E2E_REPORT '));
  expect(
    proc.status,
    'runner exit ' + proc.status + ' at ' + runRoot + ': ' + stderr.slice(0, 2000) + ' ' + stdout.slice(-2000)
  ).toBe(0);
  expect(reportLine, 'runner emitted E2E_REPORT').toBeTruthy();
  const report = JSON.parse(reportLine!.slice('E2E_REPORT '.length)) as E2eReport;

  expect(report.placements.footer.length).toBe(2);
  expect(report.placements.rank.startsWith('site-')).toBe(true);
  expect(report.placements.home.length).toBe(3);
  expect(report.partial_home_site).toBeTruthy();
  expect(report.verify_verdict).toBe('pass');
  expect(report.assembled_pages).toBeGreaterThan(0);
  expect(report.routes_checked).toBeGreaterThan(0);
  for (const run of report.audit_cli_exits) {
    expect(run.exit, 'check-link-payload exit for ' + run.site_id).toBe(0);
  }
  for (const [siteId, url] of Object.entries(report.client_urls)) {
    expect(url, siteId + ' link plan client_url').toBe(EXPECTED_TARGETS[siteId] ?? CLIENT_URL);
  }
  expect(report.negative_link_check.exit).not.toBe(0);
  expect(existsSync(join(runRoot, 'seo', 'satellite-network', 'one-client-link-e2e-2026-q2'))).toBe(true);
}, 540000);

