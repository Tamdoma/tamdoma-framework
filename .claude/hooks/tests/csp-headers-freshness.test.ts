/**
 * csp-headers-freshness test (headers-cache-region criterion 4)
 *
 * The post-build gate compares the marked region of the shipped _headers,
 * not the whole file: verify-csp-freshness.ts renders the expected region
 * from the current inputs with the writer's own render and compares it with
 * the region in <dist_root>/_headers.
 *
 * - a dist whose _headers region equals the writer's current render passes
 * - a missing <dist_root>/_headers exits 1 with HEADERS_STALE reason=missing
 * - a changed line inside the region exits 1 with HEADERS_STALE
 * - a noncolliding change to a kept foreign rule (an /images/* value) passes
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
  const args = ['--project', project];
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

describe('verify-csp-freshness region compare', () => {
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

  // headers-cache-region criterion 4: a changed line inside the region fails
  // freshness while a noncolliding foreign rule change passes.
  test('fails HEADERS_STALE on a drifted line inside the region', () => {
    const { project, header, sha, verifyArgs } = writeProject(true);
    shipRendered(project, header, sha);
    const headersPath = path.join(project, 'dist', '_headers');
    const built = fs.readFileSync(headersPath, 'utf8');
    const drifted = built
      .split('\n')
      .filter((line) => !/^\s*Strict-Transport-Security:/i.test(line))
      .join('\n');
    expect(drifted).not.toBe(built);
    fs.writeFileSync(headersPath, drifted);
    const stale = runVerify(verifyArgs);
    expect(stale.status, stale.stderr).toBe(1);
    expect(stale.stderr).toContain('HEADERS_STALE');
    expect(stale.stderr).toContain('Strict-Transport-Security');
  });

  test('passes when a kept foreign /images/* rule value changes and fails when a region value changes', () => {
    const { project, header, sha, verifyArgs } = writeProject(true);
    shipRendered(project, header, sha);
    const headersPath = path.join(project, 'dist', '_headers');
    const built = fs.readFileSync(headersPath, 'utf8');
    const foreignChanged = built + '/images/*\n  Cache-Control: public, max-age=604800\n';
    fs.writeFileSync(headersPath, foreignChanged);
    const fresh = runVerify(verifyArgs);
    expect(fresh.status, fresh.stderr).toBe(0);

    const regionChanged = built.replace('max-age=31536000, immutable', 'max-age=600');
    expect(regionChanged).not.toBe(built);
    fs.writeFileSync(headersPath, regionChanged);
    const stale = runVerify(verifyArgs);
    expect(stale.status, stale.stderr).toBe(1);
    expect(stale.stderr).toContain('HEADERS_STALE');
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

  // csp-finds-fonts-and-outputs criterion 1/4: the verifier discovers
  // font-delivery.json by name too — a discovered note counts as a
  // contribution input, so a post-build font change is CSP_STALE and a
  // font-only project with no recorded csp block fails no_recorded_csp.
  test('a font-delivery.json at the project root counts as an input: font change is CSP_STALE, no record is no_recorded_csp', () => {
    const fontNote = (url: string): string => JSON.stringify({
      assets_root: 'public/fonts',
      fonts: [{ family: 'Kit', source: 'provider-embed', files: [], embed_url: url }],
    });
    const project = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-hf-'));
    fs.writeFileSync(path.join(project, 'font-delivery.json'), fontNote('https://kit-one.example.com/k.css'));
    const write = spawnSync('bun', [WRITE_POLICY, '--project', project], { cwd: ROOT, encoding: 'utf8' });
    expect(write.status ?? -1, write.stderr).toBe(0);
    const csp = /Content-Security-Policy:\s*(.+)/.exec(
      fs.readFileSync(path.join(project, 'public', '_headers'), 'utf8'),
    )?.[1]?.trim();
    expect(csp).toContain('kit-one.example.com');
    const policy = JSON.parse(
      fs.readFileSync(path.join(project, 'csp-policy.json'), 'utf8'),
    ) as { header: string; contributions_sha256: string };
    shipRendered(project, policy.header, policy.contributions_sha256);
    const verifyArgs = ['--project', project, '--dist-root', path.join(project, 'dist')];
    const fresh = runVerify(verifyArgs);
    expect(fresh.status, fresh.stderr).toBe(0);

    // A post-build font-note edit recomputes a different fingerprint.
    fs.writeFileSync(path.join(project, 'font-delivery.json'), fontNote('https://kit-two.example.com/k.css'));
    const stale = runVerify(verifyArgs);
    expect(stale.status, stale.stderr).toBe(1);
    expect(stale.stderr).toContain('CSP_STALE');

    // A font-only project whose record carries no csp block fails the record check.
    const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-hf-'));
    fs.writeFileSync(path.join(empty, 'font-delivery.json'), fontNote('https://kit-one.example.com/k.css'));
    fs.mkdirSync(path.join(empty, 'dist'), { recursive: true });
    fs.writeFileSync(path.join(empty, 'dist', '.build-origin.json'), JSON.stringify({}));
    fs.copyFileSync(path.join(project, 'public', '_headers'), path.join(empty, 'dist', '_headers'));
    const noRecord = runVerify(['--project', empty, '--dist-root', path.join(empty, 'dist')]);
    expect(noRecord.status, noRecord.stderr).toBe(1);
    expect(noRecord.stderr).toContain('CSP_STALE');
    expect(noRecord.stderr).toContain('no_recorded_csp');
    fs.rmSync(project, { recursive: true, force: true });
    fs.rmSync(empty, { recursive: true, force: true });
  });

  // csp-embed-notes criterion 1: discovered csp-embed-*.json notes count as
  // inputs for the freshness recompute exactly as write-policy compiles
  // them — a note-only project passes a faithful build and fails
  // no_recorded_csp when the record carries no csp block.
  test('a csp-embed-*.json note at the project root counts as an input: fresh passes, no record is no_recorded_csp', () => {
    const project = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-hf-'));
    fs.writeFileSync(
      path.join(project, 'csp-embed-youtube.json'),
      JSON.stringify({ source: 'https://www.youtube.com', kind: 'iframe' }),
    );
    const write = spawnSync('bun', [WRITE_POLICY, '--project', project], { cwd: ROOT, encoding: 'utf8' });
    expect(write.status ?? -1, write.stderr).toBe(0);
    const policy = JSON.parse(
      fs.readFileSync(path.join(project, 'csp-policy.json'), 'utf8'),
    ) as { header: string; contributions_sha256: string };
    expect(policy.header).toContain('https://www.youtube.com');
    shipRendered(project, policy.header, policy.contributions_sha256);
    const verifyArgs = ['--project', project, '--dist-root', path.join(project, 'dist')];
    const fresh = runVerify(verifyArgs);
    expect(fresh.status, fresh.stderr).toBe(0);

    // Same compile shape but the record carries no csp block: the discovered
    // note is an input, so the missing record is stale.
    const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-hf-'));
    fs.writeFileSync(
      path.join(empty, 'csp-embed-youtube.json'),
      JSON.stringify({ source: 'https://www.youtube.com', kind: 'iframe' }),
    );
    fs.mkdirSync(path.join(empty, 'dist'), { recursive: true });
    fs.writeFileSync(path.join(empty, 'dist', '.build-origin.json'), JSON.stringify({}));
    fs.copyFileSync(path.join(project, 'public', '_headers'), path.join(empty, 'dist', '_headers'));
    const noRecord = runVerify(['--project', empty, '--dist-root', path.join(empty, 'dist')]);
    expect(noRecord.status, noRecord.stderr).toBe(1);
    expect(noRecord.stderr).toContain('CSP_STALE');
    expect(noRecord.stderr).toContain('no_recorded_csp');
    fs.rmSync(project, { recursive: true, force: true });
    fs.rmSync(empty, { recursive: true, force: true });
  });
});
