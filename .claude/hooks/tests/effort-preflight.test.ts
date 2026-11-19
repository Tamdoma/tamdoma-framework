import { test, expect } from 'bun:test';
import { spawnSync } from 'child_process';
import * as path from 'path';
import { LIVE_SKILL_HOST_VERSION_FLOOR } from '../infrastructure/effort-guard';

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const SCRIPT_PATH = path.join(REPO_ROOT, '.claude', 'hooks', 'scripts', 'effort-preflight.ts');

interface PreflightReport {
  env_override: string | null;
  caps: unknown[];
  available_models: string[];
  unreadable_sources: string[];
  installed_version: string;
  floor: string;
  [key: string]: unknown;
}

function runPreflight(): { status: number; report: PreflightReport; stderr: string } {
  const result = spawnSync('bun', [SCRIPT_PATH], { cwd: REPO_ROOT, encoding: 'utf8', timeout: 15000 });
  expect(result.error, 'preflight spawn failed: ' + result.error).toBeUndefined();
  const report = JSON.parse(result.stdout) as PreflightReport;
  return { status: result.status ?? -1, report, stderr: result.stderr };
}

test('preflight exits 0 and prints the installed-only report shape', () => {
  const { status, report, stderr } = runPreflight();

  expect(status, 'preflight exits 0: ' + stderr).toBe(0);
  expect(Object.keys(report).sort()).toEqual([
    'available_models',
    'caps',
    'env_override',
    'floor',
    'installed_version',
    'unreadable_sources'
  ]);
  expect('running_version' in report).toBe(false);
  expect(report.floor).toBe(LIVE_SKILL_HOST_VERSION_FLOOR);
  expect(typeof report.installed_version).toBe('string');
  expect(report.installed_version.length).toBeGreaterThan(0);
  expect(report.env_override === null || typeof report.env_override === 'string').toBe(true);
  expect(Array.isArray(report.caps)).toBe(true);
  expect(Array.isArray(report.available_models)).toBe(true);
  expect(Array.isArray(report.unreadable_sources)).toBe(true);
});
