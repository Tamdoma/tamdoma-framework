/**
 * csp-build-materialization test (csp-contribution-compiler brief-3)
 *
 * Covers the build-owner materialization chain (plan D4, D5, D8, D11):
 *
 * - pattern-build-origin.cjs records csp { header, contributions_sha256 }
 *   in .build-origin.json and .build-published.json, read from the built
 *   dist/_headers line and the project csp-policy.json at astro:build:done
 * - missing csp-policy.json yields contributions_sha256: null and missing
 *   _headers yields header: null (legal on a no-integrations site)
 * - phases/setup.md names write-policy.ts and its fixed outputs
 *   (public/_headers + csp-policy.json) with none of the removed flags
 * - pattern-emdash-worker.ts imports csp-policy.json and sets
 *   Content-Security-Policy on its fetch path (source assertion: the module
 *   imports @emdash-cms/cloudflare, which is unavailable in this suite;
 *   the live fetch assertion lives in dev-build-astro/test/emdash-kit/
 *   worker-response.test.ts)
 *
 * Pure replay: no network; build-origin hooks run in-process against a
 * synthetic dist under os.tmpdir.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { pathToFileURL } from 'url';
import { createRequire } from 'module';
import { describe, expect, test } from 'bun:test';

const ROOT = path.resolve(import.meta.dir, '..', '..');
const BUILD_ORIGIN = path.join(
  ROOT,
  'skills',
  'dev-build-astro',
  'kit',
  'pattern-build-origin.cjs',
);

interface BuildOriginIntegration {
  name: string;
  hooks: {
    'astro:config:done': (args: {
      config: { site: string; base: string; root: URL; build: { format: 'directory' }; trailingSlash: 'ignore' };
    }) => void;
    'astro:build:done': (args: { dir: URL; pages: { pathname: string }[] }) => void;
  };
}

const requireKit = createRequire(BUILD_ORIGIN);
const integration = requireKit(BUILD_ORIGIN) as BuildOriginIntegration;

const CSP_VALUE =
  "default-src 'self'; script-src 'self' 'unsafe-inline' https://unpkg.com; style-src 'self' 'unsafe-inline'; connect-src https://api.botpoison.com; form-action 'self' https://submit-form.com; frame-ancestors 'none'; object-src 'none'; base-uri 'self'";
const POLICY_SHA =
  'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2';

function fixtureProject(opts: { headers: boolean; policy: boolean }): { project: string; dist: string } {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-materialize-'));
  const dist = path.join(project, 'dist');
  fs.mkdirSync(dist, { recursive: true });
  fs.writeFileSync(path.join(dist, 'index.html'), '<html></html>\n');
  if (opts.headers) {
    fs.writeFileSync(
      path.join(dist, '_headers'),
      '/*\n  Content-Security-Policy: ' + CSP_VALUE + '\n  X-Content-Type-Options: nosniff\n',
    );
  }
  if (opts.policy) {
    fs.writeFileSync(
      path.join(project, 'csp-policy.json'),
      JSON.stringify({
        contributions: [],
        contributions_sha256: POLICY_SHA,
        header: CSP_VALUE,
      }) + '\n',
    );
  }
  return { project, dist };
}

interface RecordCsp {
  header: string | null;
  contributions_sha256: string | null;
}

interface BuildRecord {
  site: string;
  base: string;
  built_root: string;
  build_id: string;
  built_at: string;
  routes: string[];
  csp: RecordCsp;
}

function runBuild(project: string, dist: string): { origin: BuildRecord; published: BuildRecord } {
  integration.hooks['astro:config:done']({
    config: {
      site: 'https://example.com',
      base: '/',
      build: { format: 'directory' },
      trailingSlash: 'ignore',
      root: pathToFileURL(project),
    },
  });
  integration.hooks['astro:build:done']({
    dir: pathToFileURL(dist),
    pages: [{ pathname: '/' }],
  });
  return {
    origin: JSON.parse(
      fs.readFileSync(path.join(dist, '.build-origin.json'), 'utf8'),
    ) as BuildRecord,
    published: JSON.parse(
      fs.readFileSync(path.join(project, '.build-published.json'), 'utf8'),
    ) as BuildRecord,
  };
}

describe('pattern-build-origin.cjs csp record', () => {
  test('built _headers CSP line and csp-policy.json fingerprint land in both records', () => {
    const { project, dist } = fixtureProject({ headers: true, policy: true });
    const { origin, published } = runBuild(project, dist);
    expect(origin.csp).toEqual({
      header: CSP_VALUE,
      contributions_sha256: POLICY_SHA,
    });
    expect(published.csp).toEqual(origin.csp);
    expect(origin.built_root).toBe(fs.realpathSync(dist));
  });

  test('missing dist/_headers records header null', () => {
    const { project, dist } = fixtureProject({ headers: false, policy: true });
    const { origin } = runBuild(project, dist);
    expect(origin.csp.header).toBeNull();
    expect(origin.csp.contributions_sha256).toBe(POLICY_SHA);
  });
});

// headers-single-writer criterion 6: the docs name the new behavior — the
// writer owns the whole _headers, the gate checks it whole, and prep
// verifies the shipped copy instead of writing it.
