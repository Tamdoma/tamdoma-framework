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
const SETUP_MD = path.join(
  ROOT,
  'skills',
  'dev-build-astro',
  'subroutines',
  'phases',
  'setup.md',
);
const GUIDE_MD = path.join(
  ROOT,
  'skills',
  'dev-build-astro',
  'libraries',
  'csp-security-guide.md',
);
const WORKER_TS = path.join(
  ROOT,
  'skills',
  'dev-build-astro',
  'kit',
  'emdash',
  'pattern-emdash-worker.ts',
);
const BUILD_ORIGIN = path.join(
  ROOT,
  'skills',
  'dev-build-astro',
  'kit',
  'pattern-build-origin.cjs',
);
const POST_GATE_MD = path.join(
  ROOT,
  'skills',
  'dev-build-astro',
  'subroutines',
  'phases',
  'post-build-gate.md',
);
const DEPLOY_SKILL_MD = path.join(
  ROOT,
  'skills',
  'dev-cf-workers-deploy',
  'SKILL.md',
);
const EMIT_MD = path.join(
  ROOT,
  'skills',
  'dev-cf-workers-deploy',
  'subroutines',
  'prep',
  'emit-deploy-config.md',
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

  test('missing csp-policy.json records contributions_sha256 null', () => {
    const { project, dist } = fixtureProject({ headers: true, policy: false });
    const { origin } = runBuild(project, dist);
    expect(origin.csp.header).toBe(CSP_VALUE);
    expect(origin.csp.contributions_sha256).toBeNull();
  });

  test('missing dist/_headers records header null', () => {
    const { project, dist } = fixtureProject({ headers: false, policy: true });
    const { origin } = runBuild(project, dist);
    expect(origin.csp.header).toBeNull();
    expect(origin.csp.contributions_sha256).toBe(POLICY_SHA);
  });

  test('missing both records nulls, not an error', () => {
    const { project, dist } = fixtureProject({ headers: false, policy: false });
    const { origin } = runBuild(project, dist);
    expect(origin.csp).toEqual({ header: null, contributions_sha256: null });
    expect(origin.routes).toEqual(['/']);
  });
});

describe('phases/setup.md policy step', () => {
  const doc = fs.readFileSync(SETUP_MD, 'utf8');
  // csp-finds-fonts-and-outputs criterion 3: setup.md teaches the fixed
  // outputs and carries none of the removed flags.
  test('names write-policy.ts with fixed outputs and no removed flags', () => {
    expect(doc).toContain('write-policy.ts');
    expect(doc).toContain('public/_headers');
    expect(doc).toContain('csp-policy.json');
    expect(doc).toContain('font-delivery.json');
    for (const flag of ['--font-delivery', '--out-headers', '--out-policy', '--embed']) {
      expect(doc).not.toContain(flag);
    }
  });
  // csp-embed-notes criterion 5: setup.md and csp-security-guide.md teach
  // the csp-embed-<provider>.json note file pattern.
  test('names the csp-embed note file pattern', () => {
    expect(doc).toContain('csp-embed-');
  });
  test('documents csp-policy.json and the pre-build ordering', () => {
    expect(doc).toContain('csp-policy.json');
    expect(doc).toContain('contributions_sha256');
  });
  test('emdash projects write src/emdash/csp-policy.json', () => {
    expect(doc).toContain('src/emdash/csp-policy.json');
  });
});

describe('pattern-emdash-worker.ts CSP path', () => {
  const source = fs.readFileSync(WORKER_TS, 'utf8');
  test('imports ./emdash/csp-policy.json', () => {
    expect(source).toMatch(/from ["']\.\/emdash\/csp-policy\.json["']/);
  });
  test('sets Content-Security-Policy on generated responses', () => {
    expect(source).toContain('Content-Security-Policy');
    expect(source).toMatch(/headers\.set\(\s*["']Content-Security-Policy["']/);
  });
});

describe('csp-security-guide.md contribution model', () => {
  const doc = fs.readFileSync(GUIDE_MD, 'utf8');
  test('documents write-policy.ts and the policy file contract', () => {
    expect(doc).toContain('write-policy.ts');
    expect(doc).toContain('csp-policy.json');
    expect(doc).toContain('contributions_sha256');
    expect(doc).toContain('public/_headers');
  });
  test('no longer teaches the analytics-rendered header', () => {
    expect(doc).not.toContain('csp_hints');
    expect(doc).not.toContain('lens.tamdoma.ai');
    expect(doc).not.toContain('Relaxed for Third-Party Services');
  });
  // csp-embed-notes criterion 5: the guide teaches the note file pattern.
  test('names the csp-embed note file pattern', () => {
    expect(doc).toContain('csp-embed-');
  });
});

// headers-single-writer criterion 6: the docs name the new behavior — the
// writer owns the whole _headers, the gate checks it whole, and prep
// verifies the shipped copy instead of writing it.
describe('headers single-writer docs', () => {
  test('setup.md runs write-policy on every static build', () => {
    const doc = fs.readFileSync(SETUP_MD, 'utf8');
    expect(doc).toContain('write-policy.ts');
  });
  test('post-build-gate.md documents the whole-file check and HEADERS_STALE remediation', () => {
    const doc = fs.readFileSync(POST_GATE_MD, 'utf8');
    expect(doc).toContain('HEADERS_STALE');
  });
  test('csp-security-guide.md documents the baseline headers and workers.dev noindex rule', () => {
    const doc = fs.readFileSync(GUIDE_MD, 'utf8');
    expect(doc).toContain('X-Robots-Tag');
    expect(doc).toContain('workers.dev');
    expect(doc).toContain('security.headers');
  });
  test('deploy docs describe dist_root as the static byte-equality check', () => {
    const skillDoc = fs.readFileSync(DEPLOY_SKILL_MD, 'utf8');
    const emitDoc = fs.readFileSync(EMIT_MD, 'utf8');
    expect(skillDoc).toContain('HEADERS_STALE');
    expect(emitDoc).toContain('HEADERS_STALE');
    expect(skillDoc).not.toContain('csp_headers_absent');
    expect(emitDoc).not.toContain('csp_headers_absent');
  });
});
