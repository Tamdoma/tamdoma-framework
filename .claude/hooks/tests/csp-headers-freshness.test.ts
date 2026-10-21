/**
 * csp-headers-freshness test (headers-single-writer criterion 3)
 *
 * The post-build gate compares the whole shipped _headers, not only the CSP
 * record: verify-csp-freshness.ts renders the expected _headers from the
 * current inputs with the writer's own render and compares it with
 * <dist_root>/_headers.
 *
 * - a dist whose _headers equals the writer's current render passes
 * - a missing <dist_root>/_headers exits 1 with HEADERS_STALE reason=missing
 * - a drifted _headers exits 1 with HEADERS_STALE reason=drift, including a
 *   drift only in a non-CSP line (security.headers override recorded
 *   post-build)
 * - a site with no CSP inputs and no recorded csp block still fails
 *   HEADERS_STALE when the shipped file is missing, and passes when present
 *
 * Pure replay: no network; both CLIs run against mkdtemp projects.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { describe, expect, test } from 'bun:test';

const ROOT = path.resolve(import.meta.dir, '..', '..');
const WRITE_POLICY = path.join(
  ROOT,
  'skills',
  '_shared',
  'libraries',
  'csp',
  'scripts',
  'write-policy.ts',
);
const VERIFY_FRESHNESS = path.join(
  ROOT,
  'skills',
  'dev-build-astro',
  'scripts',
  'verify-csp-freshness.ts',
);

const ANALYTICS_YAML = [
  'security:',
  '  csp_contributions:',
  '    - {producer: gtm, origin: analytics-config, directive: script-src, source: "https://www.googletagmanager.com", request_kind: script, applicability: production}',
  '',
].join('\n');

function writeProject(withAnalytics: boolean): { project: string; header: string; sha: string; verifyArgs: string[] } {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-hf-'));
  const args = ['--project', project, '--out-headers', 'public/_headers', '--out-policy', 'csp-policy.json'];
  const verifyArgs = ['--project', project, '--dist-root', path.join(project, 'dist')];
  if (withAnalytics) {
    fs.writeFileSync(path.join(project, 'analytics.yaml'), ANALYTICS_YAML);
    args.push('--analytics', 'analytics.yaml');
    verifyArgs.push('--analytics', path.join(project, 'analytics.yaml'));
  }
  const run = spawnSync('bun', [WRITE_POLICY, ...args], { cwd: ROOT, encoding: 'utf8' });
  if (run.status !== 0) throw new Error('write-policy failed: ' + run.stderr);
  const policy = JSON.parse(
    fs.readFileSync(path.join(project, 'csp-policy.json'), 'utf8'),
  ) as { header: string; contributions_sha256: string };
  return { project, header: policy.header, sha: policy.contributions_sha256, verifyArgs };
}

function shipRendered(project: string, header: string, sha: string): void {
  const dist = path.join(project, 'dist');
  fs.mkdirSync(dist, { recursive: true });
  fs.writeFileSync(
    path.join(dist, '.build-origin.json'),
    JSON.stringify({ csp: { header, contributions_sha256: sha } }),
  );
  fs.copyFileSync(path.join(project, 'public', '_headers'), path.join(dist, '_headers'));
}

function runVerify(args: string[]): { status: number; stderr: string } {
  const run = spawnSync('bun', [VERIFY_FRESHNESS, ...args], { cwd: ROOT, encoding: 'utf8' });
  return { status: run.status ?? -1, stderr: run.stderr };
}

describe('verify-csp-freshness whole-file compare', () => {
  test('passes on the shipped render, fails HEADERS_STALE reason=missing when dist/_headers is absent', () => {
    const { project, header, sha, verifyArgs } = writeProject(true);
    shipRendered(project, header, sha);
    const fresh = runVerify(verifyArgs);
    expect(fresh.status, fresh.stderr).toBe(0);

    fs.rmSync(path.join(project, 'dist', '_headers'));
    const missing = runVerify(verifyArgs);
    expect(missing.status, missing.stderr).toBe(1);
    expect(missing.stderr).toContain('HEADERS_STALE');
    expect(missing.stderr).toContain('missing');
    expect(missing.stderr).toContain('owner=build-owner');
  });

  // hsts-baseline criterion 4: a site built before the fourth baseline
  // header shipped carries a _headers without the Strict-Transport-Security
  // line; the gate re-renders with it and reports drift.
  test('fails HEADERS_STALE reason=drift on a pre-HSTS shipped _headers', () => {
    const { project, header, sha, verifyArgs } = writeProject(true);
    shipRendered(project, header, sha);
    const headersPath = path.join(project, 'dist', '_headers');
    const built = fs.readFileSync(headersPath, 'utf8');
    const preHsts = built
      .split('\n')
      .filter((line) => !/^\s*Strict-Transport-Security:/i.test(line))
      .join('\n');
    expect(preHsts).not.toBe(built);
    fs.writeFileSync(headersPath, preHsts);
    const stale = runVerify(verifyArgs);
    expect(stale.status, stale.stderr).toBe(1);
    expect(stale.stderr).toContain('HEADERS_STALE');
    expect(stale.stderr).toContain('drift');
  });

  test('fails HEADERS_STALE reason=drift when a non-CSP line differs from the render', () => {
    const { project, header, sha, verifyArgs } = writeProject(true);
    shipRendered(project, header, sha);
    const headersPath = path.join(project, 'dist', '_headers');
    const built = fs.readFileSync(headersPath, 'utf8');
    const drifted = built + '  Cache-Control: no-store\n';
    expect(drifted).not.toBe(built);
    fs.writeFileSync(headersPath, drifted);
    const stale = runVerify(verifyArgs);
    expect(stale.status, stale.stderr).toBe(1);
    expect(stale.stderr).toContain('HEADERS_STALE');
    expect(stale.stderr).toContain('drift');
  });

  test('a site with no CSP inputs and no recorded csp block still requires the shipped _headers', () => {
    const { project, header, sha, verifyArgs } = writeProject(false);
    const dist = path.join(project, 'dist');
    fs.mkdirSync(dist, { recursive: true });
    const missing = runVerify(verifyArgs);
    expect(missing.status, missing.stderr).toBe(1);
    expect(missing.stderr).toContain('HEADERS_STALE');
    expect(missing.stderr).toContain('missing');

    shipRendered(project, header, sha);
    fs.rmSync(path.join(dist, '.build-origin.json'));
    const fresh = runVerify(verifyArgs);
    expect(fresh.status, fresh.stderr).toBe(0);
  });
});
