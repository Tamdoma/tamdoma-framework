// D4 meta-tests: every changed multi-case runner must report ALL case
// failures, not stop at the first. Each test copies the runner's fixture root
// to os.tmpdir() scratch (outside any git repo), corrupts two cases, runs the
// runner as a child process, and asserts exit!=0 plus a failure line naming each case.
// Runners without a fixture root (page-map, motion-mount) are corrupted through
// the runner's own *_SEED_BREAK env seam instead.

import { describe, expect, test } from 'bun:test';
import { cpSync, mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const scriptsDir = join(import.meta.dir, '..', '..', 'scripts');
const testDir = join(import.meta.dir, '..');

function run(script, args = [], env = {}) {
  const result = spawnSync(process.execPath, [join(scriptsDir, script), ...args], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  return {
    status: result.status ?? -1,
    output: String(result.stdout || '') + String(result.stderr || ''),
  };
}

function copyRoot(source) {
  const scratch = mkdtempSync(join(tmpdir(), 'runner-reporting-'));
  cpSync(source, scratch, { recursive: true });
  return scratch;
}

// Swap the contents of two sibling case dirs; when the case list is keyed by
// dir name and the two cases have opposite expectations, both report.
function swapDirs(root, a, b) {
  const tmp = join(root, a + '.swap-tmp');
  renameSync(join(root, a), tmp);
  renameSync(join(root, b), join(root, a));
  renameSync(tmp, join(root, b));
}

function editFixtureJson(root, name, mutate) {
  const file = join(root, name, 'fixture.json');
  const fixture = JSON.parse(readFileSync(file, 'utf8'));
  mutate(fixture);
  writeFileSync(file, JSON.stringify(fixture, null, 2) + '\n');
}

function flipExpectStatus(root, name) {
  editFixtureJson(root, name, (fixture) => {
    fixture.expectStatus = fixture.expectStatus === 'pass' ? 'fail' : 'pass';
  });
}

// Each corrupted case must own a failure line: its name as a whole token on a
// "[FAIL]" or "expected exit" line, so a "[PASS] <name>" line does not count.
function expectBothReported(result, names) {
  expect(result.status).not.toBe(0);
  const failureLines = result.output.split('\n').filter((line) => /\[FAIL\]|expected exit/.test(line)).join('\n');
  for (const name of names) {
    expect(failureLines).toMatch(new RegExp(`(?<![\\w-])${name}(?![\\w-])`));
  }
}

const cases = [
  {
    name: 'verify-section-required-fields-fixtures',
    script: 'verify-section-required-fields-fixtures.js',
    env: 'SECTION_REQUIRED_FIELDS_FIXTURE_ROOT',
    root: join(testDir, 'section-required-fields'),
    corrupt: (root) => {
      flipExpectStatus(root, 'fail-custom-hero-empty');
      flipExpectStatus(root, 'pass-custom-cta-populated');
    },
    names: ['fail-custom-hero-empty', 'pass-custom-cta-populated'],
  },
  {
    name: 'verify-section-content-purity-fixtures',
    script: 'verify-section-content-purity-fixtures.js',
    env: 'SECTION_CONTENT_PURITY_FIXTURE_ROOT',
    root: join(testDir, 'section-content-purity'),
    corrupt: (root) => {
      flipExpectStatus(root, 'fail-custom-fully-parenthesized');
      flipExpectStatus(root, 'pass-custom-disclaimer-field');
    },
    names: ['fail-custom-fully-parenthesized', 'pass-custom-disclaimer-field'],
  },
  {
    name: 'verify-n1-content-source-fixtures',
    script: 'verify-n1-content-source-fixtures.js',
    env: 'N1_CONTENT_SOURCE_FIXTURE_ROOT',
    root: join(testDir, 'n1-content-source-fixtures'),
    corrupt: (root) => {
      flipExpectStatus(root, 'fail-n1-derived-key-collision');
      flipExpectStatus(root, 'pass-n1-heading-fallback');
    },
    names: ['fail-n1-derived-key-collision', 'pass-n1-heading-fallback'],
  },
  {
    name: 'verify-image-prop-wiring-fixtures',
    script: 'verify-image-prop-wiring-fixtures.js',
    env: 'IMAGE_PROP_WIRING_FIXTURE_ROOT',
    root: join(testDir, 'image-prop-wiring'),
    corrupt: (root) => {
      flipExpectStatus(root, 'component-not-found-halt');
      flipExpectStatus(root, 'custom-singular');
    },
    names: ['component-not-found-halt', 'custom-singular'],
  },
  {
    name: 'verify-route-source-fixtures',
    script: 'verify-route-source-fixtures.js',
    env: 'ROUTE_SOURCE_FIXTURE_ROOT',
    root: join(testDir, 'route-source-fixtures'),
    corrupt: (root) => swapDirs(root, 'pass-canonical-route-prop', 'fail-replace-sibling-slug'),
    names: ['pass-canonical-route-prop', 'fail-replace-sibling-slug'],
  },
  {
    name: 'verify-canonical-data-source-fixtures',
    script: 'verify-canonical-data-source-fixtures.js',
    env: 'CANONICAL_DATA_SOURCE_FIXTURE_ROOT',
    root: join(testDir, 'canonical-data-source-fixtures'),
    corrupt: (root) => {
      editFixtureJson(root, 'fail-empty-source', (fixture) => { fixture.expectedFailure = 'CORRUPTED'; });
      editFixtureJson(root, 'pass-flat-link-list', (fixture) => { fixture.localProjectionRegistry = []; });
    },
    names: ['fail-empty-source', 'pass-flat-link-list'],
  },
  {
    name: 'verify-extract-template-family-fixtures',
    script: 'verify-extract-template-family-fixtures.ts',
    env: 'EXTRACT_TEMPLATE_FAMILY_FIXTURE_ROOT',
    root: join(testDir, 'extract-template-family-fixtures'),
    corrupt: (root) => {
      editFixtureJson(root, 'fail-field-empty', (fixture) => { fixture.families[0].expectStatus = 'pass'; });
      editFixtureJson(root, 'pass-three-families', (fixture) => { fixture.families[0].expectStatus = 'fail'; });
    },
    names: ['fail-field-empty', 'pass-three-families'],
  },
  {
    name: 'verify-404 --self-test',
    script: 'verify-404.js',
    args: ['--self-test'],
    env: 'VERIFY_404_FIXTURE_ROOT',
    root: join(scriptsDir, 'fixtures', 'verify-404'),
    corrupt: (root) => swapDirs(root, 'pass', 'refresh-stub'),
    names: ['pass', 'refresh-stub'],
  },
  {
    name: 'verify-analytics-id --self-test',
    script: 'verify-analytics-id.js',
    args: ['--self-test'],
    env: 'ANALYTICS_ID_FIXTURE_ROOT',
    root: join(scriptsDir, 'fixtures', 'analytics-id'),
    corrupt: (root) => swapDirs(root, 'real-id-pass', 'placeholder-fail'),
    names: ['real-id-pass', 'placeholder-fail'],
  },
  {
    name: 'verify-archetype-intent --self-test',
    script: 'verify-archetype-intent.js',
    args: ['--self-test'],
    env: 'ARCHETYPE_INTENT_FIXTURE_ROOT',
    root: join(scriptsDir, 'fixtures', 'archetype-intent'),
    corrupt: (root) => swapDirs(root, 'pass', 'route-not-built'),
    names: ['pass', 'route-not-built'],
  },
  {
    name: 'verify-consent-lifecycle --self-test',
    script: 'verify-consent-lifecycle.js',
    args: ['--self-test'],
    env: 'CONSENT_LIFECYCLE_FIXTURE_ROOT',
    root: join(scriptsDir, 'fixtures', 'consent-lifecycle'),
    corrupt: (root) => swapDirs(root, 'simple_banner-denied-pass', 'simple_banner-denied-fail'),
    names: ['simple_banner-denied-pass', 'simple_banner-denied-fail'],
  },
  {
    name: 'verify-h1-meta-content --self-test',
    script: 'verify-h1-meta-content.js',
    args: ['--self-test'],
    env: 'H1_META_CONTENT_FIXTURE_ROOT',
    root: join(scriptsDir, 'fixtures', 'h1-meta-content'),
    corrupt: (root) => swapDirs(root, 'pass', 'fail'),
    names: ['pass', 'fail'],
  },
  {
    name: 'verify-markdown-leak --self-test',
    script: 'verify-markdown-leak.js',
    args: ['--self-test'],
    env: 'MARKDOWN_LEAK_FIXTURE_ROOT',
    root: join(scriptsDir, 'fixtures', 'markdown-leak'),
    corrupt: (root) => swapDirs(root, 'pass', 'fail'),
    names: ['pass', 'fail'],
  },
  {
    name: 'verify-motion-coverage --self-test',
    script: 'verify-motion-coverage.js',
    args: ['--self-test'],
    env: 'MOTION_COVERAGE_FIXTURE_ROOT',
    root: join(scriptsDir, 'fixtures', 'motion-coverage'),
    corrupt: (root) => swapDirs(root, 'pass', 'fail'),
    names: ['pass', 'fail'],
    timeout: 120000,
  },
  {
    name: 'verify-nav-closure --self-test',
    script: 'verify-nav-closure.js',
    args: ['--self-test'],
    env: 'NAV_CLOSURE_FIXTURE_ROOT',
    root: join(scriptsDir, 'fixtures', 'nav-closure'),
    corrupt: (root) => swapDirs(root, 'closed-graph', 'orphan-page'),
    names: ['closed-graph', 'orphan-page'],
  },
  {
    name: 'verify-schema-conformance --self-test',
    script: 'verify-schema-conformance.js',
    args: ['--self-test'],
    env: 'SCHEMA_CONFORMANCE_FIXTURE_ROOT',
    root: join(scriptsDir, 'fixtures', 'schema-conformance'),
    corrupt: (root) => swapDirs(root, 'local', 'missing-entity'),
    names: ['local', 'missing-entity'],
  },
  {
    name: 'verify-script-execution --self-test',
    script: 'verify-script-execution.js',
    args: ['--self-test'],
    env: 'SCRIPT_EXECUTION_GATE_FIXTURE_ROOT',
    root: join(scriptsDir, 'fixtures', 'script-execution-gate'),
    corrupt: (root) => swapDirs(root, 'gtm-pass', 'gtm-missing-fail'),
    names: ['gtm-pass', 'gtm-missing-fail'],
    timeout: 120000,
  },
  {
    name: 'verify-sitemap --self-test',
    script: 'verify-sitemap.js',
    args: ['--self-test'],
    env: 'SITEMAP_FIXTURE_ROOT',
    root: join(scriptsDir, 'fixtures', 'sitemap'),
    corrupt: (root) => swapDirs(root, 'pass', 'malformed'),
    names: ['pass', 'malformed'],
  },
  {
    name: 'verify-mockup-prefix --self-test',
    script: 'verify-mockup-prefix.js',
    args: ['--self-test'],
    env: 'MOCKUP_PREFIX_FIXTURE_ROOT',
    root: join(scriptsDir, 'fixtures', 'mockup-prefix'),
    corrupt: (root) => swapDirs(root, 'carrier-missing', 'carrier-duplicate'),
    names: ['carrier-missing', 'carrier-duplicate'],
  },
  {
    name: 'verify-astro-architecture --self-test-markdown-fields',
    script: 'verify-astro-architecture.js',
    args: ['--self-test-markdown-fields'],
    env: 'MARKDOWN_FIELD_FIXTURE_ROOT',
    root: join(testDir, 'markdown-field-fixtures'),
    corrupt: (root) => swapDirs(root, 'pass', 'fail'),
    names: ['pass', 'fail'],
  },
  {
    name: 'verify-astro-architecture --self-test-layout-head-slot',
    script: 'verify-astro-architecture.js',
    args: ['--self-test-layout-head-slot'],
    env: 'LAYOUT_HEAD_SLOT_FIXTURE_ROOT',
    root: join(testDir, 'layout-head-slot-fixtures'),
    corrupt: (root) => swapDirs(root, 'pass', 'fail'),
    names: ['pass', 'fail'],
  },
  {
    name: 'verify-astro-architecture --self-test-sitemap-finalizer',
    script: 'verify-astro-architecture.js',
    args: ['--self-test-sitemap-finalizer'],
    env: 'SITEMAP_FINALIZER_FIXTURE_ROOT',
    root: join(testDir, 'sitemap-finalizer-fixtures'),
    corrupt: (root) => swapDirs(root, 'current', 'missing-import'),
    names: ['current', 'missing-import'],
  },
  {
    name: 'verify-astro-architecture --self-test-site-url',
    script: 'verify-astro-architecture.js',
    args: ['--self-test-site-url'],
    env: 'SITE_URL_FIXTURE_ROOT',
    root: join(testDir, 'site-url-fixtures'),
    corrupt: (root) => swapDirs(root, 'current', 'placeholder'),
    names: ['current', 'placeholder'],
  },
];

describe('runner failure reporting', () => {
  for (const fixture of cases) {
    test(fixture.name + ' reports both corrupted cases', () => {
      const scratch = copyRoot(fixture.root);
      try {
        fixture.corrupt(scratch);
        const result = run(fixture.script, fixture.args || [], { [fixture.env]: scratch });
        expectBothReported(result, fixture.names);
      } finally {
        rmSync(scratch, { recursive: true, force: true });
      }
    }, { timeout: fixture.timeout || 60000 });
  }

  test('verify-page-map --self-test reports both seeded cases', () => {
    const result = run('verify-page-map.js', ['--self-test'], {
      PAGE_MAP_SEED_BREAK: 'pass,missing',
    });
    expectBothReported(result, ['pass', 'missing']);
  });

  test('verify-astro-architecture --self-test-motion-mount reports both seeded cases', () => {
    const result = run('verify-astro-architecture.js', ['--self-test-motion-mount'], {
      MOTION_MOUNT_SEED_BREAK: 'pass,router-fail',
    });
    expectBothReported(result, ['pass', 'router-fail']);
  });
});

// D5 meta-tests: restructured A && B chains must run and report both legs.
// Each leg's fixture root is copied to scratch, both legs are corrupted via
// their env seams, and the chain is run as a child process asserting exit!=0
// plus each leg's failure output named under its "<script> |" prefix.

const repoRoot = join(import.meta.dir, '..', '..', '..', '..', '..');

function runBunScript(name, env = {}, cwd = repoRoot) {
  const result = spawnSync(process.execPath, ['run', name], {
    encoding: 'utf8',
    cwd,
    env: { ...process.env, ...env },
  });
  return {
    status: result.status ?? -1,
    output: String(result.stdout || '') + String(result.stderr || ''),
  };
}

function expectLegReported(output, legName, failureText) {
  const legIndex = output.search(new RegExp(legName + ' *\\|'));
  expect(legIndex).toBeGreaterThanOrEqual(0);
  expect(output.slice(legIndex)).toContain(failureText);
}

describe('sequential chain failure reporting', () => {
  test('test:motion-coverage reports both corrupted legs', () => {
    const astroRoot = copyRoot(join(scriptsDir, 'fixtures', 'motion-coverage'));
    const pitchRoot = copyRoot(join(testDir, '..', '..', 'dev-create-pitch', 'scripts', 'fixtures', 'pitch-motion-coverage'));
    try {
      swapDirs(astroRoot, 'pass', 'fail');
      swapDirs(pitchRoot, 'pass', 'fail');
      const result = runBunScript('test:motion-coverage', {
        MOTION_COVERAGE_FIXTURE_ROOT: astroRoot,
        PITCH_MOTION_COVERAGE_FIXTURE_ROOT: pitchRoot,
      });
      expect(result.status).not.toBe(0);
      expectLegReported(result.output, 'test:sb-motion-astro', '[FAIL] fixture pass');
      expectLegReported(result.output, 'test:sb-motion-pitch', '[FAIL] fixture pass');
    } finally {
      rmSync(astroRoot, { recursive: true, force: true });
      rmSync(pitchRoot, { recursive: true, force: true });
    }
  }, { timeout: 240000 });

  test('test:sitemap-finalizer reports both corrupted legs', () => {
    const finalizerRoot = copyRoot(join(testDir, 'sitemap-finalizer-fixtures'));
    const pruneRoot = copyRoot(join(scriptsDir, 'fixtures', 'prune-sitemap-noindex'));
    try {
      swapDirs(finalizerRoot, 'current', 'missing-import');
      const thankYou = join(pruneRoot, 'flat-prune', 'dist', 'thank-you.html');
      writeFileSync(thankYou, readFileSync(thankYou, 'utf8').replace(' content="noindex"', ' content="index"'));
      const result = runBunScript('test:sitemap-finalizer', {
        SITEMAP_FINALIZER_FIXTURE_ROOT: finalizerRoot,
        PRUNE_SITEMAP_NOINDEX_FIXTURE_ROOT: pruneRoot,
      });
      expect(result.status).not.toBe(0);
      expectLegReported(result.output, 'test:sb-sitemap-finalizer', 'current');
      expectLegReported(result.output, 'test:sb-sitemap-finalizer', 'missing-import');
      expectLegReported(result.output, 'test:sb-sitemap-prune', 'flat-prune expected one removed URL');
    } finally {
      rmSync(finalizerRoot, { recursive: true, force: true });
      rmSync(pruneRoot, { recursive: true, force: true });
    }
  }, { timeout: 120000 });

  test('test:redirect-continuity parent runs both legs and reports both failures', () => {
    const packageJson = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8'));
    const parent = packageJson.scripts['test:redirect-continuity'];
    expect(parent).toBe('bun run --sequential --no-exit-on-error test:redirect-continuity:tsc test:redirect-continuity:fixtures');

    const clean = runBunScript('test:redirect-continuity');
    expect(clean.status).toBe(0);

    const scratch = mkdtempSync(join(tmpdir(), 'redirect-chain-'));
    try {
      const scripts = {
        'test:redirect-continuity:tsc': 'exit 3',
        'test:redirect-continuity:fixtures': 'exit 7',
        'test:redirect-continuity': packageJson.scripts['test:redirect-continuity'],
      };
      writeFileSync(join(scratch, 'package.json'), JSON.stringify({ name: 'redirect-chain-scratch', scripts }));
      const result = runBunScript('test:redirect-continuity', {}, scratch);
      expect(result.status).not.toBe(0);
      expectLegReported(result.output, 'test:redirect-continuity:tsc', 'Exited with code 3');
      expectLegReported(result.output, 'test:redirect-continuity:fixtures', 'Exited with code 7');
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }, { timeout: 240000 });
});
