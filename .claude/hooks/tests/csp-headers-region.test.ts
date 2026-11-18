/**
 * csp-headers-region test (headers-cache-region criteria 1-3)
 *
 * write-policy.ts owns only the marked region of _headers: it writes its
 * rules between "# tamdoma:headers:begin"/"# tamdoma:headers:end", keeps
 * every foreign line byte-exact, adopts unmarked files by complete legacy
 * signature, and refuses collisions before writing either output.
 *
 * verify-csp-freshness.ts never adopts: a built _headers without markers or
 * with malformed markers fails stale, a region change fails, a noncolliding
 * foreign rule passes, and the same foreign-rule refusals fire.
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

const BEGIN = '# tamdoma:headers:begin';
const END = '# tamdoma:headers:end';
const ASSETS_CACHE = 'Cache-Control: public, max-age=31536000, immutable';

const ANALYTICS_YAML = [
  'security:',
  '  csp_contributions:',
  '    - {producer: gtm, origin: analytics-config, directive: script-src, source: "https://www.googletagmanager.com", request_kind: script, applicability: production}',
  '',
].join('\n');

interface PolicyRun {
  status: number;
  stderr: string;
  headersPath: string;
  policyPath: string;
}

function runWritePolicy(project: string, extraArgs: string[] = []): PolicyRun {
  const args = [
    WRITE_POLICY,
    '--project', project,
    '--out-headers', 'public/_headers',
    '--out-policy', 'csp-policy.json',
    ...extraArgs,
  ];
  const run = spawnSync('bun', args, { cwd: ROOT, encoding: 'utf8' });
  return {
    status: run.status ?? -1,
    stderr: run.stderr,
    headersPath: path.join(project, 'public', '_headers'),
    policyPath: path.join(project, 'csp-policy.json'),
  };
}

function mkProject(seed?: string): string {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-region-'));
  if (seed !== undefined) {
    fs.mkdirSync(path.join(project, 'public'), { recursive: true });
    fs.writeFileSync(path.join(project, 'public', '_headers'), seed);
  }
  return project;
}

function runVerify(project: string, extraArgs: string[] = []): { status: number; stderr: string } {
  const run = spawnSync(
    'bun',
    [VERIFY_FRESHNESS, '--project', project, '--dist-root', path.join(project, 'dist'), ...extraArgs],
    { cwd: ROOT, encoding: 'utf8' },
  );
  return { status: run.status ?? -1, stderr: run.stderr };
}

// Renders the writer's region through the real CLI (fresh write), so the
// verifier fixtures ship exactly the bytes the writer produces.
function renderRegion(project: string): string {
  const run = runWritePolicy(project);
  expect(run.status, run.stderr).toBe(0);
  return fs.readFileSync(run.headersPath, 'utf8');
}

function ship(project: string, headers: string): void {
  const dist = path.join(project, 'dist');
  fs.mkdirSync(dist, { recursive: true });
  const policy = JSON.parse(
    fs.readFileSync(path.join(project, 'csp-policy.json'), 'utf8'),
  ) as { header: string; contributions_sha256: string };
  fs.writeFileSync(
    path.join(dist, '.build-origin.json'),
    JSON.stringify({ csp: { header: policy.header, contributions_sha256: policy.contributions_sha256 } }),
  );
  fs.writeFileSync(path.join(dist, '_headers'), headers);
}

function regionSlice(fileText: string): string {
  const begin = fileText.indexOf(BEGIN);
  const end = fileText.indexOf(END);
  expect(begin).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(begin);
  return fileText.slice(begin, end + END.length);
}

const LEGACY_SEED = [
  '/*',
  "  Content-Security-Policy: default-src 'self'; script-src 'self' https://drifted.example.com",
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '  X-Frame-Options: DENY',
  '  Strict-Transport-Security: max-age=31536000',
  '',
  'https://:version.:subdomain.workers.dev/*',
  '  X-Robots-Tag: noindex',
  '',
  '/_assets/*',
  '  ' + ASSETS_CACHE,
  '',
  '# hand-edited rules below',
  '/images/*',
  '  Cache-Control: public, max-age=604800',
  '',
].join('\n');

const FOREIGN_ONLY = [
  '# my own rules',
  '/images/*',
  '  Cache-Control: public, max-age=604800',
  '',
].join('\n');

describe('write-policy region write (criterion 1)', () => {
  test('a fresh write produces the region with the security block, workers.dev noindex and immutable assets rule', () => {
    const project = mkProject();
    try {
      const run = runWritePolicy(project);
      expect(run.status, run.stderr).toBe(0);
      const text = fs.readFileSync(run.headersPath, 'utf8');
      expect(text.startsWith(BEGIN + '\n')).toBe(true);
      expect(text.trimEnd().endsWith(END)).toBe(true);
      const region = regionSlice(text);
      expect(region).toContain('/*\n');
      expect(region).toContain('Content-Security-Policy: ');
      expect(region).toContain('X-Content-Type-Options: nosniff');
      expect(region).toContain('Referrer-Policy: strict-origin-when-cross-origin');
      expect(region).toContain('X-Frame-Options: DENY');
      expect(region).toContain('Strict-Transport-Security: max-age=31536000');
      expect(region).toContain('https://:version.:subdomain.workers.dev/*\n  X-Robots-Tag: noindex');
      expect(region).toContain('/_assets/*\n  ' + ASSETS_CACHE);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a second write over its own marked output is byte-identical', () => {
    const project = mkProject();
    try {
      const first = runWritePolicy(project);
      expect(first.status, first.stderr).toBe(0);
      const once = fs.readFileSync(first.headersPath, 'utf8');
      const second = runWritePolicy(project);
      expect(second.status, second.stderr).toBe(0);
      expect(fs.readFileSync(second.headersPath, 'utf8')).toBe(once);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a second write keeps foreign lines byte-exact and replaces only the region', () => {
    const project = mkProject();
    try {
      const first = runWritePolicy(project);
      expect(first.status, first.stderr).toBe(0);
      const foreignTail = '\n/images/*\n  Cache-Control: public, max-age=604800\n';
      fs.appendFileSync(first.headersPath, foreignTail);
      const seeded = fs.readFileSync(first.headersPath, 'utf8');
      const second = runWritePolicy(project);
      expect(second.status, second.stderr).toBe(0);
      expect(fs.readFileSync(second.headersPath, 'utf8')).toBe(seeded);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });
});

describe('write-policy unmarked adoption (criterion 2)', () => {
  test('an unmarked legacy file is adopted: signature blocks become the region, foreign rules and comments stay byte-exact', () => {
    const project = mkProject(LEGACY_SEED);
    try {
      const run = runWritePolicy(project);
      expect(run.status, run.stderr).toBe(0);
      const text = fs.readFileSync(run.headersPath, 'utf8');
      const region = regionSlice(text);
      expect(region).toContain('/*\n');
      expect(region).toContain('/_assets/*\n  ' + ASSETS_CACHE);
      expect(region).not.toContain('drifted.example.com');
      expect(text).toContain('# hand-edited rules below');
      expect(text).toContain('/images/*\n  Cache-Control: public, max-age=604800');
      expect(text.split('\n').filter((line) => line === '/images/*')).toHaveLength(1);
      expect(text.split('\n').filter((line) => line === '/*')).toHaveLength(1);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a foreign-only file gets the region inserted at its head with every byte kept', () => {
    const project = mkProject(FOREIGN_ONLY);
    try {
      const run = runWritePolicy(project);
      expect(run.status, run.stderr).toBe(0);
      const text = fs.readFileSync(run.headersPath, 'utf8');
      expect(text.startsWith(BEGIN + '\n')).toBe(true);
      expect(text.indexOf(END)).toBeLessThan(text.indexOf('# my own rules'));
      expect(text.slice(text.indexOf('# my own rules'))).toBe(FOREIGN_ONLY);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('repeated foreign image rules survive unmarked adoption byte-exact', () => {
    const seed: string = '/images/*\n  Cache-Control: public, max-age=604800\n\n/images/*\n  X-Robots-Tag: noindex\n';
    const project: string = mkProject(seed);
    try {
      const run: PolicyRun = runWritePolicy(project);
      expect(run.status, run.stderr).toBe(0);
      const text: string = fs.readFileSync(run.headersPath, 'utf8');
      expect(text.startsWith(BEGIN + '\n')).toBe(true);
      expect(text.slice(text.indexOf('/images/*'))).toBe(seed);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a noncolliding foreign global security rule survives unmarked adoption', () => {
    const seed: string = '/*\n  Cross-Origin-Resource-Policy: same-origin\n';
    const project: string = mkProject(seed);
    try {
      const run: PolicyRun = runWritePolicy(project);
      expect(run.status, run.stderr).toBe(0);
      const text: string = fs.readFileSync(run.headersPath, 'utf8');
      expect(text.startsWith(BEGIN + '\n')).toBe(true);
      expect(text.slice(text.indexOf(END) + END.length + 2)).toBe(seed);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('comments interleaved with legacy headers survive complete signature adoption', () => {
    const seed: string = LEGACY_SEED
      .replace('  X-Content-Type-Options:', '# keep security comment\r\n\n  X-Content-Type-Options:')
      .replace('  X-Robots-Tag: noindex', '# keep preview comment\n  X-Robots-Tag: noindex')
      .replace('  ' + ASSETS_CACHE, '# keep assets comment\n  ' + ASSETS_CACHE);
    const project: string = mkProject(seed);
    try {
      const run: PolicyRun = runWritePolicy(project);
      expect(run.status, run.stderr).toBe(0);
      const text: string = fs.readFileSync(run.headersPath, 'utf8');
      expect(regionSlice(text)).not.toContain('drifted.example.com');
      expect(text.slice(text.indexOf(END) + END.length + 1)).toBe(
        '# keep security comment\r\n\n\n# keep preview comment\n\n# keep assets comment\n\n# hand-edited rules below\n/images/*\n  Cache-Control: public, max-age=604800\n',
      );
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a CSP-only /* block is refused as ambiguous, naming the line, with no output written', () => {
    const seed = "/*\n  Content-Security-Policy: default-src 'self'\n\n/images/*\n  Cache-Control: public, max-age=604800\n";
    const project = mkProject(seed);
    try {
      const run = runWritePolicy(project);
      expect(run.status).toBe(1);
      expect(run.stderr).toContain('/*');
      expect(fs.existsSync(run.headersPath)).toBe(true);
      expect(fs.readFileSync(run.headersPath, 'utf8')).toBe(seed);
      expect(fs.existsSync(run.policyPath)).toBe(false);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });
});

describe('write-policy refusals (criterion 3)', () => {
  test('a foreign Cache-Control rule on a path that collides with /_assets/ is refused before either output', () => {
    const seed = '/_assets/*\n  Cache-Control: public, max-age=600\n';
    const project = mkProject(seed);
    try {
      const run = runWritePolicy(project);
      expect(run.status).toBe(1);
      expect(run.stderr).toContain('/_assets/*');
      expect(fs.readFileSync(run.headersPath, 'utf8')).toBe(seed);
      expect(fs.existsSync(run.policyPath)).toBe(false);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a foreign /* rule setting a region header is refused before either output', () => {
    const seed = '/*\n  X-Frame-Options: SAMEORIGIN\n';
    const project = mkProject(seed);
    try {
      const run = runWritePolicy(project);
      expect(run.status).toBe(1);
      expect(run.stderr).toContain('X-Frame-Options');
      expect(fs.readFileSync(run.headersPath, 'utf8')).toBe(seed);
      expect(fs.existsSync(run.policyPath)).toBe(false);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a detached Cache-Control on a colliding path is refused', () => {
    const seed = '/_assets/*\n  ! Cache-Control\n';
    const project = mkProject(seed);
    try {
      const run = runWritePolicy(project);
      expect(run.status).toBe(1);
      expect(run.stderr).toContain('Cache-Control');
      expect(fs.existsSync(run.policyPath)).toBe(false);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a disjoint foreign Cache-Control rule is kept', () => {
    const project = mkProject();
    try {
      const first = runWritePolicy(project);
      expect(first.status, first.stderr).toBe(0);
      fs.appendFileSync(first.headersPath, '/images/*\n  Cache-Control: public, max-age=604800\n');
      const second = runWritePolicy(project);
      expect(second.status, second.stderr).toBe(0);
      expect(fs.readFileSync(second.headersPath, 'utf8')).toContain('/images/*\n  Cache-Control: public, max-age=604800');
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a file under public/_assets/ refuses before either output', () => {
    const project = mkProject();
    try {
      fs.mkdirSync(path.join(project, 'public', '_assets'), { recursive: true });
      fs.writeFileSync(path.join(project, 'public', '_assets', 'logo.png'), 'png-bytes');
      const run = runWritePolicy(project);
      expect(run.status).toBe(1);
      expect(run.stderr).toContain('_assets');
      expect(fs.existsSync(run.headersPath)).toBe(false);
      expect(fs.existsSync(run.policyPath)).toBe(false);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('security.headers key Cache-Control is refused naming the file and key', () => {
    const project = mkProject();
    try {
      fs.writeFileSync(
        path.join(project, 'analytics.yaml'),
        'security:\n  headers:\n    Cache-Control: no-store\n',
      );
      const run = runWritePolicy(project, ['--analytics', 'analytics.yaml']);
      expect(run.status).toBe(1);
      expect(run.stderr).toContain('Cache-Control');
      expect(run.stderr).toContain('reserved');
      expect(fs.existsSync(run.headersPath)).toBe(false);
      expect(fs.existsSync(run.policyPath)).toBe(false);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a partial legacy signature is refused before either output', () => {
    const seed = [
      '/*',
      "  Content-Security-Policy: default-src 'self'",
      '  X-Content-Type-Options: nosniff',
      '',
    ].join('\n');
    const project = mkProject(seed);
    try {
      const run = runWritePolicy(project);
      expect(run.status).toBe(1);
      expect(run.stderr).toContain('/*');
      expect(fs.readFileSync(run.headersPath, 'utf8')).toBe(seed);
      expect(fs.existsSync(run.policyPath)).toBe(false);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });
});

describe('marked-file foreign-rule collisions (criterion 3)', () => {
  // Seeds the writer's own marked file plus one foreign block appended after
  // the end marker, then runs both CLIs on it.
  function seedMarked(project: string, foreign: string): { seed: string; policyBefore: string } {
    const region = renderRegion(project);
    const seed = region + foreign;
    fs.writeFileSync(path.join(project, 'public', '_headers'), seed);
    ship(project, seed);
    return { seed, policyBefore: fs.readFileSync(path.join(project, 'csp-policy.json'), 'utf8') };
  }

  function expectRefuse(run: { status: number; stderr: string }, needle: string): void {
    expect(run.status, run.stderr).toBe(1);
    expect(run.stderr).toContain(needle);
  }

  test('a foreign /* rule setting a region header is refused by both CLIs, outputs preserved', () => {
    const project = mkProject();
    try {
      const { seed, policyBefore } = seedMarked(project, '/*\n  X-Frame-Options: SAMEORIGIN\n');
      const writer = runWritePolicy(project);
      const verifier = runVerify(project);
      expectRefuse(writer, 'X-Frame-Options');
      expectRefuse(verifier, 'X-Frame-Options');
      expect(fs.readFileSync(path.join(project, 'public', '_headers'), 'utf8')).toBe(seed);
      expect(fs.readFileSync(path.join(project, 'csp-policy.json'), 'utf8')).toBe(policyBefore);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a foreign /* rule detaching a region header is refused by both CLIs, outputs preserved', () => {
    const project = mkProject();
    try {
      const { seed, policyBefore } = seedMarked(project, '/*\n  ! X-Frame-Options\n');
      const writer = runWritePolicy(project);
      const verifier = runVerify(project);
      expectRefuse(writer, 'X-Frame-Options');
      expectRefuse(verifier, 'X-Frame-Options');
      expect(fs.readFileSync(path.join(project, 'public', '_headers'), 'utf8')).toBe(seed);
      expect(fs.readFileSync(path.join(project, 'csp-policy.json'), 'utf8')).toBe(policyBefore);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a detached Cache-Control on a path colliding with /_assets/ is refused by both CLIs, outputs preserved', () => {
    const project = mkProject();
    try {
      const { seed, policyBefore } = seedMarked(project, '/_assets/*\n  ! Cache-Control\n');
      const writer = runWritePolicy(project);
      const verifier = runVerify(project);
      expectRefuse(writer, 'Cache-Control');
      expectRefuse(verifier, 'Cache-Control');
      expect(fs.readFileSync(path.join(project, 'public', '_headers'), 'utf8')).toBe(seed);
      expect(fs.readFileSync(path.join(project, 'csp-policy.json'), 'utf8')).toBe(policyBefore);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('noncolliding foreign rules in a marked file are kept and verified', () => {
    const project = mkProject();
    try {
      const foreign = '/*\n  X-Permitted-Cross-Origin-Policies: require-corp\n\n/\n  Cache-Control: no-store\n';
      const { seed } = seedMarked(project, foreign);
      const writer = runWritePolicy(project);
      expect(writer.status, writer.stderr).toBe(0);
      expect(fs.readFileSync(path.join(project, 'public', '_headers'), 'utf8')).toBe(seed);
      const verifier = runVerify(project);
      expect(verifier.status, verifier.stderr).toBe(0);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });
});

describe('verify-csp-freshness region checks (criteria 3-4)', () => {
  test('a foreign cache header after the region keeps its asset-rule context in both CLIs', () => {
    const project: string = mkProject();
    try {
      const region: string = renderRegion(project);
      const seed: string = '/images/*\n  Cache-Control: public, max-age=604800\n\n' + region + '  Cache-Control: no-store\n';
      const headersPath: string = path.join(project, 'public', '_headers');
      const policyPath: string = path.join(project, 'csp-policy.json');
      const policyBefore: string = fs.readFileSync(policyPath, 'utf8');
      fs.writeFileSync(headersPath, seed);
      ship(project, seed);
      const writer: PolicyRun = runWritePolicy(project);
      const verifier: { status: number; stderr: string } = runVerify(project);
      expect([writer.status, verifier.status]).toEqual([1, 1]);
      const line: number = seed.trimEnd().split('\n').length;
      expect(writer.stderr).toContain('line ' + line + ':');
      expect(verifier.stderr).toContain('line ' + line + ':');
      expect(fs.readFileSync(headersPath, 'utf8')).toBe(seed);
      expect(fs.readFileSync(policyPath, 'utf8')).toBe(policyBefore);
      expect(fs.readFileSync(path.join(project, 'dist', '_headers'), 'utf8')).toBe(seed);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a shipped marked file passes; a colliding foreign Cache-Control rule exits 1 naming the line', () => {
    const project = mkProject();
    try {
      const region = renderRegion(project);
      ship(project, region);
      const fresh = runVerify(project);
      expect(fresh.status, fresh.stderr).toBe(0);

      ship(project, region + '/_assets/*\n  Cache-Control: public, max-age=600\n');
      const colliding = runVerify(project);
      expect(colliding.status).toBe(1);
      expect(colliding.stderr).toContain('/_assets/*');
      expect(colliding.stderr).not.toContain('reason=drift');
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a shipped file with no region fails HEADERS_STALE without drifting to adoption', () => {
    const project = mkProject();
    try {
      renderRegion(project);
      ship(project, LEGACY_SEED);
      const stale = runVerify(project);
      expect(stale.status).toBe(1);
      expect(stale.stderr).toContain('HEADERS_STALE');
      expect(stale.stderr).not.toContain('reason=drift');
      expect(fs.readFileSync(path.join(project, 'dist', '_headers'), 'utf8')).toBe(LEGACY_SEED);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('malformed markers fail stale naming the marker', () => {
    const project = mkProject();
    try {
      const region = renderRegion(project);
      ship(project, region.slice(0, region.indexOf(END)) + '/images/*\n  Cache-Control: public, max-age=604800\n');
      const stale = runVerify(project);
      expect(stale.status).toBe(1);
      expect(stale.stderr).toContain('HEADERS_STALE');
      expect(stale.stderr).toMatch(/malformed|marker|tamdoma:headers/i);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a file in public/_assets/ fails before the freshness compare', () => {
    const project = mkProject();
    try {
      const region = renderRegion(project);
      ship(project, region);
      fs.mkdirSync(path.join(project, 'public', '_assets'), { recursive: true });
      fs.writeFileSync(path.join(project, 'public', '_assets', 'logo.png'), 'png-bytes');
      const run = runVerify(project);
      expect(run.status).toBe(1);
      expect(run.stderr).toContain('_assets');
      expect(run.stderr).not.toContain('HEADERS_STALE');
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('security.headers Cache-Control is refused by the verifier naming the key', () => {
    const project = mkProject();
    try {
      fs.writeFileSync(
        path.join(project, 'analytics.yaml'),
        'security:\n  headers:\n    Cache-Control: no-store\n',
      );
      const region = renderRegion(project);
      ship(project, region);
      const run = runVerify(project, ['--analytics', path.join(project, 'analytics.yaml')]);
      expect(run.status).toBe(1);
      expect(run.stderr).toContain('Cache-Control');
      expect(run.stderr).toContain('reserved');
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });
});
