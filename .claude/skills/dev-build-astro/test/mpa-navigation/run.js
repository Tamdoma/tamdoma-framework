import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
// FIXTURE_INSTALL_HELPER overrides the shared installer path when run.js is
// copied to a scratch root (run-meta.test.mjs), where the relative import
// would not resolve; it must be dynamic because a static specifier fails at
// module load before any code runs.
const { createFixtureRoot } = await import(
  process.env.FIXTURE_INSTALL_HELPER ?? '../../../_shared/libraries/fixture-install/index.mjs'
);
// browser-owner supplies the runtime pair the gate env rides on plus the
// exact-argument browser stop; run-meta forwards TAMDOMA_BROWSER_HELPER for
// the copied-to-scratch case, the same seam as FIXTURE_INSTALL_HELPER.
const { mintBrowserRuntime, removeBrowserRuntime, stopBrowsersByProfile, browserEnvTags } = await import(
  process.env.TAMDOMA_BROWSER_HELPER ?? path.resolve(sourceDir, '../../../_shared/libraries/browser-owner/index.mjs')
);
const fx = createFixtureRoot(sourceDir, { installs: ['.'] });
process.on('exit', () => fx.dispose());
const here = fx.fixtureDir;
const skillDir = path.resolve(sourceDir, '..', '..');
const scriptsDir = process.env.MPA_SCRIPTS_DIR ?? path.join(skillDir, 'scripts');
const distDir = path.join(here, 'dist-mpa');
const { run, createServer } = await import('./e2e-shared.mjs');

// Playwright specs run under the e2e stage, in this order; verify-aliases
// reads SPECS to attribute merge coverage to test:mpa-navigation.
const SPECS = [
  'e2e/form-archetype.spec.ts',
  'e2e/mobile-nav.spec.ts',
  'e2e/mpa.spec.ts',
];

const HEAD_SCAN_LIMIT_BYTES = 256 * 1024;
const HEAD_TAG_SPECS = [
  ['canonical', /<link\b[^>]*>/gi, 'rel', 'canonical', 'href'],
  ['og:url', /<meta\b[^>]*>/gi, 'property', 'og:url', 'content'],
  ['twitter:url', /<meta\b[^>]*>/gi, 'name', 'twitter:url', 'content'],
];
const HEAD_TAG_EXPECTED = {
  'index.html': 'http://localhost/',
  'about.html': 'http://localhost/about',
};

function readHeadPrefix(filePath) {
  const descriptor = fs.openSync(filePath, 'r');
  try {
    const buffer = Buffer.alloc(HEAD_SCAN_LIMIT_BYTES);
    const bytesRead = fs.readSync(descriptor, buffer, 0, buffer.length, 0);
    const prefix = buffer.toString('utf8', 0, bytesRead);
    const headStart = prefix.search(/<head\b[^>]*>/i);
    if (headStart < 0) return '';
    const headEndMatch = /<\/head\s*>/i.exec(prefix.slice(headStart));
    return headEndMatch === null
      ? prefix.slice(headStart)
      : prefix.slice(headStart, headStart + headEndMatch.index + headEndMatch[0].length);
  } finally {
    fs.closeSync(descriptor);
  }
}

function tagAttribute(tag, attributeName) {
  const attributePattern = new RegExp('(?:^|\\s)' + attributeName + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s"\'=<>]+))', 'i');
  const match = attributePattern.exec(tag);
  return match === null ? '' : (match[1] ?? match[2] ?? match[3] ?? '');
}

function headTagValues(head, spec) {
  const values = [];
  for (const match of head.matchAll(spec[1])) {
    if (tagAttribute(match[0], spec[2]) === spec[3]) values.push(tagAttribute(match[0], spec[4]));
  }
  return values;
}

function checkHeadTags() {
  const problems = [];
  for (const [file, expected] of Object.entries(HEAD_TAG_EXPECTED)) {
    const head = readHeadPrefix(path.join(distDir, file));
    for (const spec of HEAD_TAG_SPECS) {
      const values = headTagValues(head, spec);
      if (values.length !== 1) problems.push(file + ':' + spec[0] + ' count=' + values.length);
      else if (values[0] !== expected) problems.push(file + ':' + spec[0] + '=' + values[0]);
    }
  }
  const absentHead = readHeadPrefix(path.join(distDir, '404.html'));
  for (const spec of HEAD_TAG_SPECS) {
    const values = headTagValues(absentHead, spec);
    if (values.length !== 0) problems.push('404.html:' + spec[0] + ' count=' + values.length);
  }
  return problems;
}

function distHtmlFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...distHtmlFiles(full));
    else if (ent.isFile() && ent.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function findTraces(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...findTraces(full));
    else if (ent.isFile() && ent.name === 'trace.zip') out.push(full);
  }
  return out;
}

async function main() {
  let failed = false;
  const gateOutputs = [];
  console.log('mpa-navigation: fixture ' + here);

  // Kit drift checks, before any build. Fixture files must stay byte-equal to
  // their kit sources or the suite fails at once. The kit resolves relative
  // to scriptsDir (MPA_SCRIPTS_DIR points at the real skill scripts dir when
  // run.js is copied to a scratch root); when the kit does not resolve, each
  // check silently skips. kit-config.mjs is read once here and still written
  // to the red fixture inside the red phase.
  const kitDir = path.join(scriptsDir, '..', 'kit');
  const templateConfig = fs.readFileSync(path.join(sourceDir, 'kit-config.mjs'), 'utf8');
  const liveTemplate = path.join(kitDir, 'pattern-astro-config-template.mjs');
  if (fs.existsSync(liveTemplate)
    && fs.readFileSync(liveTemplate, 'utf8') !== templateConfig) {
    console.error('KIT_CONFIG_DRIFT: kit-config.mjs differs from kit/pattern-astro-config-template.mjs');
    failed = true;
  }
  const kitObserver = path.join(kitDir, 'pattern-motion-observer.js');
  if (fs.existsSync(kitObserver)
    && fs.readFileSync(kitObserver, 'utf8')
      !== fs.readFileSync(path.join(sourceDir, 'src', 'scripts', 'motion-observer.js'), 'utf8')) {
    console.error('KIT_OBSERVER_DRIFT: src/scripts/motion-observer.js differs from kit/pattern-motion-observer.js');
    failed = true;
  }
  const kitLayout = path.join(kitDir, 'pattern-layout-template.astro');
  if (fs.existsSync(kitLayout)) {
    const lifecycleScript = (text) => (/<script>[\s\S]*?initMotion[\s\S]*?<\/script>/.exec(text) ?? [null])[0];
    if (lifecycleScript(fs.readFileSync(path.join(sourceDir, 'src', 'layouts', 'BaseLayout.astro'), 'utf8'))
      !== lifecycleScript(fs.readFileSync(kitLayout, 'utf8'))) {
      console.error('KIT_LIFECYCLE_DRIFT: lifecycle script in src/layouts/BaseLayout.astro differs from kit/pattern-layout-template.astro');
      failed = true;
    }
  }
  const kitMobileNav = path.join(kitDir, 'typed-mobile-nav-template.astro');
  if (fs.existsSync(kitMobileNav)
    && fs.readFileSync(kitMobileNav, 'utf8')
      !== fs.readFileSync(path.join(sourceDir, 'src', 'components', 'TypedMobileNav.astro'), 'utf8')) {
    console.error('KIT_MOBILE_NAV_DRIFT: src/components/TypedMobileNav.astro differs from kit/typed-mobile-nav-template.astro');
    failed = true;
  }
  if (failed) process.exit(1);

  // red build: unset-SITE halt must surface SITE_URL_MISSING, never
  // `require is not defined`.
  const envFiles = (dir) => {
    const found = [];
    const walk = (d) => {
      for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
        const full = path.join(d, ent.name);
        if (ent.isDirectory()) walk(full);
        else if (ent.isFile() && (ent.name === '.env' || ent.name.startsWith('.env.'))) found.push(full);
      }
    };
    walk(dir);
    return found;
  };
  const redFx = createFixtureRoot(sourceDir, { installs: ['.'] });
  try {
    const redDir = redFx.fixtureDir;
    const envFilesFound = envFiles(redDir);
    if (envFilesFound.length > 0) { console.error('ENV_FILE_PRESENT: ' + envFilesFound.join(',')); failed = true; }

    // The build fixture carries the real kit config: kit-config.mjs is the
    // byte copy of kit/pattern-astro-config-template.mjs shipped with the
    // fixture so this runner works from a copied scratch root too. The drift
    // check above already compared it when the kit resolves; page-map-writer.cjs
    // and .page-bindings.json ship in the fixture so the template's
    // integrations all resolve and run.
    fs.writeFileSync(path.join(redDir, 'astro.config.mjs'), templateConfig);

    console.log('mpa-navigation: kit-template astro build...');
    const templateBuild = await run('bunx', ['astro', 'build'], { cwd: redDir, env: { ...process.env, SITE: 'http://localhost' } });
    const templateOut = templateBuild.stdout + templateBuild.stderr;
    if (templateBuild.code !== 0) { console.error('TEMPLATE_BUILD_FAILED: ' + templateOut.slice(-2000)); failed = true; }
    if (!failed) console.log('mpa-navigation: kit template config builds the fixture');

    console.log('mpa-navigation: unset-SITE astro build...');
    const redBuild = await run('bunx', ['astro', 'build'], { cwd: redDir, env: { ...process.env, SITE: undefined, CF_PAGES_URL: undefined } });
    const redOut = redBuild.stdout + redBuild.stderr;
    if (redBuild.code === 0) { console.error('RED_BUILD_UNEXPECTED_PASS: unset-SITE build succeeded'); failed = true; }
    else {
      if (!redOut.includes('SITE_URL_MISSING')) { console.error('RED_BUILD_MISSING_SITE_URL_MISSING: ' + redOut.slice(-2000)); failed = true; }
      if (redOut.includes('require is not defined')) { console.error('RED_BUILD_MASKED_ERROR: ' + redOut.slice(-2000)); failed = true; }
    }
    if (!failed) console.log('mpa-navigation: unset-SITE halt carries SITE_URL_MISSING');
    console.log('mpa-navigation: sentinel astro build...');
    fs.writeFileSync(path.join(redDir, 'build-origin.cjs'), "require('node:fs');\nthrow new Error('SENTINEL_CONFIG_HELPER_THROW');\n");
    const sentinelBuild = await run('bunx', ['astro', 'build'], { cwd: redDir, env: { ...process.env, SITE: 'http://localhost' } });
    const sentinelOut = sentinelBuild.stdout + sentinelBuild.stderr;
    if (sentinelBuild.code === 0) { console.error('SENTINEL_BUILD_UNEXPECTED_PASS'); failed = true; }
    else {
      if (!sentinelOut.includes('SENTINEL_CONFIG_HELPER_THROW')) { console.error('SENTINEL_MISSING: ' + sentinelOut.slice(-2000)); failed = true; }
      if (sentinelOut.includes('require is not defined')) { console.error('SENTINEL_MASKED: ' + sentinelOut.slice(-2000)); failed = true; }
    }
    if (!failed) console.log('mpa-navigation: sentinel throw surfaces with its own message');

    // Old-loading recording: the same template config in the pre-fix ESM
    // import form must still fail masked — require is not defined with the
    // real SITE_URL_MISSING swallowed. Restore the real helper first so the
    // masked error comes from an unmodified kit helper.
    fs.copyFileSync(path.join(sourceDir, 'build-origin.cjs'), path.join(redDir, 'build-origin.cjs'));
    const REQUIRE_BLOCK = "import { createRequire } from 'node:module';\n\nconst require = createRequire(import.meta.url);\nconst buildOrigin = require('./build-origin.cjs');\nconst finalizeSitemapOutput = require('./sitemap-finalizer.cjs');\nconst writePageMap = require('./page-map-writer.cjs');\nconst resolveSiteUrl = require('./site-url.cjs');";
    const ESM_FORM = "import buildOrigin from './build-origin.cjs';\nimport finalizeSitemapOutput from './sitemap-finalizer.cjs';\nimport writePageMap from './page-map-writer.cjs';\nimport resolveSiteUrl from './site-url.cjs';";
    const configText = fs.readFileSync(path.join(redDir, 'astro.config.mjs'), 'utf8');
    if (!configText.includes(REQUIRE_BLOCK)) {
      console.error('TEMPLATE_BINDINGS_DRIFTED: kit template createRequire block no longer matches this runner');
      failed = true;
    } else {
      fs.writeFileSync(path.join(redDir, 'astro.config.mjs'), configText.replace(REQUIRE_BLOCK, ESM_FORM));
      console.log('mpa-navigation: old-form (ESM helper imports) unset-SITE astro build...');
      const oldBuild = await run('bunx', ['astro', 'build'], { cwd: redDir, env: { ...process.env, SITE: undefined, CF_PAGES_URL: undefined } });
      const oldOut = oldBuild.stdout + oldBuild.stderr;
      if (oldBuild.code === 0) { console.error('OLD_FORM_BUILD_UNEXPECTED_PASS'); failed = true; }
      else {
        if (!oldOut.includes('require is not defined')) { console.error('OLD_FORM_MASKED_MISSING: ' + oldOut.slice(-2000)); failed = true; }
        if (oldOut.includes('SITE_URL_MISSING')) { console.error('OLD_FORM_REAL_ERROR_LEAKED: ' + oldOut.slice(-2000)); failed = true; }
      }
      if (!failed) console.log('mpa-navigation: old ESM loading fails masked (require is not defined, SITE_URL_MISSING swallowed)');
    }
  } finally {
    redFx.dispose();
  }
  if (failed) process.exit(1);

    // Stale generated types from a previous astro version poison config load under astro check.
  fs.rmSync(path.join(here, '.astro'), { recursive: true, force: true });

  console.log('mpa-navigation: astro build...');
  const build = await run('bunx', ['astro', 'build'], { cwd: here, env: { ...process.env, SITE: 'http://localhost' } });
  process.stdout.write(build.stdout);
  process.stderr.write(build.stderr);
  if (build.code !== 0) { console.error('mpa-navigation: astro build failed'); process.exit(1); }

  // Decoy: a verifier that ignores --dist-root and joins project/dist itself
  // lands on this foreign tree (no .build-origin.json) and fails.
  fs.mkdirSync(path.join(here, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(here, 'dist', 'index.html'), '<!doctype html><html><head><title>decoy</title></head><body>decoy</body></html>\n');

  console.log('mpa-navigation: head-tag check...');
  for (const problem of checkHeadTags()) {
    console.error('HEAD_TAGS_MISMATCH:' + problem);
    failed = true;
  }

  console.log('mpa-navigation: cta-markup check...');
  const ctaMarkupPresent = distHtmlFiles(distDir).some((file) => {
    const content = fs.readFileSync(file, 'utf8');
    return content.includes('data-track-cta') && content.includes('data-cta-location');
  });
  if (!ctaMarkupPresent) {
    console.error('CTA_MARKUP_MISSING: no dist html carries data-track-cta + data-cta-location');
    failed = true;
  }

  const server = createServer(distDir);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const port = server.address().port;
  const baseUrl = 'http://127.0.0.1:' + port;
  console.log('mpa-navigation: serving dist on ' + baseUrl + ' (/about no-store)');

  console.log('mpa-navigation: playwright test...');
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mpa-e2e-'));
  const spec = await run('bunx', ['playwright', 'test', ...SPECS, '--project=chromium', '--output=' + outputDir], { cwd: here, env: { ...process.env, MPA_BASE_URL: baseUrl, TAMDOMA_BROWSER_HELPER: process.env.TAMDOMA_BROWSER_HELPER ?? path.resolve(sourceDir, '../../../_shared/libraries/browser-owner/index.mjs'), } });
  process.stdout.write(spec.stdout);
  process.stderr.write(spec.stderr);
  if (spec.code !== 0) { console.error('mpa-navigation: playwright spec failed'); failed = true; }
  await new Promise((resolve) => server.close(() => resolve()));

  const gates = [
    ['composition-coverage', 'node', [path.join(scriptsDir, 'verify-composition-coverage.js'), '--project-path', here, '--composition-maps-path', path.join(here, 'composition-maps')]],
    ['astro-architecture', 'node', [path.join(scriptsDir, 'verify-astro-architecture.js'), here, '--composition-maps-path', path.join(here, 'composition-maps'), '--component-library-path', path.join(here, 'component-library'), '--strict', '--dist-root', distDir]],
    ['404', 'node', [path.join(scriptsDir, 'verify-404.js'), here, '--dist-root', distDir]],
    ['data-granularity', 'node', [path.join(scriptsDir, 'verify-astro-data-granularity.js'), here, '--max-json-kb', '200', '--dist-root', distDir]],
    ['markdown-leak', 'node', [path.join(scriptsDir, 'verify-markdown-leak.js'), here, '--dist-root', distDir]],
    ['h1-meta-content', 'node', [path.join(scriptsDir, 'verify-h1-meta-content.js'), here, '--dist-root', distDir]],
    ['motion-coverage', 'node', [path.join(scriptsDir, 'verify-motion-coverage.js'), here]],
    ['sitemap', 'node', [path.join(scriptsDir, 'verify-sitemap.js'), here, '--dist-root', distDir]],
    ['nav-closure', 'node', [path.join(scriptsDir, 'verify-nav-closure.js'), here, '--composition-maps-path', path.join(here, 'composition-maps'), '--navigation-closure-intent-path', '.navigation-closure-intent.json', '--dist-root', distDir]],
    ['consent-lifecycle', 'node', [path.join(scriptsDir, 'verify-consent-lifecycle.js'), here, '--analytics-config-path', path.join(here, 'analytics-config.yaml'), '--dist-root', distDir]],
    ['analytics-id', 'node', [path.join(scriptsDir, 'verify-analytics-id.js'), here, '--analytics-config-path', path.join(here, 'analytics-config.yaml'), '--dist-root', distDir]],
    ['script-execution', 'node', [path.join(scriptsDir, 'verify-script-execution.js'), here, '--analytics-config-path', path.join(here, 'analytics-config.yaml'), '--dist-root', distDir]],
    ['schema-conformance', 'node', [path.join(scriptsDir, 'verify-schema-conformance.js'), here, '--dist-root', distDir]],
  ];
  // Isolated blepsis runtime pair (browser-socket-runtime): the shared
  // profile can be pinned to a foreign adapter path or locked by a live
  // browser, so script-execution gets a per-run profile and the browser it
  // spawns is killed after gates. The daemon binds its unix socket under the
  // short $XDG_RUNTIME_DIR/pm- link while the real dir stays in the run
  // TMPDIR; BLEPSIS_RUNTIME_DIR and CDP_PROFILE_DIR are always set as a pair.
  const browserRuntime = mintBrowserRuntime('mpa-br-');
  const gateEnv = {
    ...process.env,
    BLEPSIS_RUNTIME_DIR: browserRuntime.link,
    CDP_PROFILE_DIR: path.join(browserRuntime.dir, 'browser-profile'),
    ...browserEnvTags(browserRuntime.dir),
  };
  try {
    for (const [name, cmd, args] of gates) {
      console.log('mpa-navigation: gate ' + name + '...');
      const g = await run(cmd, args, { cwd: here, env: gateEnv });
      process.stdout.write(g.stdout);
      process.stderr.write(g.stderr);
      gateOutputs.push({ name, code: g.code });
      if (g.code !== 0) { console.error('mpa-navigation: gate failed: ' + name); failed = true; }
    }
  } finally {
    // blepsis launches its Chrome detached and `blepsis stop` stops daemons
    // only, so the browser dies by its exact --user-data-dir argument.
    stopBrowsersByProfile(path.join(browserRuntime.dir, 'browser-profile'));
    removeBrowserRuntime(browserRuntime);
  }

  // Negative phase: rebuild a temp copy with the canonical default reverted to
  // Astro.url.href; the sitemap gate must fail it with HEAD_TAG_MISMATCH.
  if (!failed) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mpa-negative-'));
    try {
      const excluded = new Set(['node_modules', 'dist', '.astro', 'test-results'].map((name) => path.join(here, name)));
      fs.cpSync(here, tmp, { recursive: true, filter: (src) => !excluded.has(src) });
      fs.symlinkSync(path.join(here, 'node_modules'), path.join(tmp, 'node_modules'));

      const layoutPath = path.join(tmp, 'src', 'layouts', 'BaseLayout.astro');
      const canonicalDefault = 'pageUrl(Astro.url.pathname, Astro.site, import.meta.env.BASE_URL, import.meta.env.PROD)';
      const layout = fs.readFileSync(layoutPath, 'utf8');
      if (!layout.includes(canonicalDefault)) {
        console.error('mpa-navigation: negative phase: canonical default not found in BaseLayout.astro');
        failed = true;
      } else {
        fs.writeFileSync(layoutPath, layout.replace(canonicalDefault, 'Astro.url.href'));

        console.log('mpa-navigation: negative build (reverted canonical default)...');
        const negBuild = await run('bunx', ['astro', 'build'], { cwd: tmp, env: { ...process.env, SITE: 'http://localhost' } });
        process.stdout.write(negBuild.stdout);
        process.stderr.write(negBuild.stderr);
        if (negBuild.code !== 0) { console.error('mpa-navigation: negative build failed'); failed = true; }
        else {
          const neg = await run('node', [path.join(scriptsDir, 'verify-sitemap.js'), tmp, '--dist-root', path.join(tmp, 'dist-mpa')], { cwd: here });
          process.stdout.write(neg.stdout);
          process.stderr.write(neg.stderr);
          const combined = neg.stdout + neg.stderr;
          if (neg.code !== 0 && combined.includes('HEAD_TAG_MISMATCH')) {
            console.log('mpa-navigation: negative sitemap gate: expected HEAD_TAG_MISMATCH');
          } else {
            console.error('mpa-navigation: negative sitemap gate: expected nonzero + HEAD_TAG_MISMATCH, got code ' + neg.code);
            failed = true;
          }
        }
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  } else {
    console.log('mpa-navigation: skipping negative phase (main gates failed)');
  }

  // Negative phase: rebuild a temp copy with the measurement id replaced by the
  // denylisted placeholder; the analytics-id gate must fail it.
  if (!failed) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mpa-negative-id-'));
    try {
      const excluded = new Set(['node_modules', 'dist', '.astro', 'test-results'].map((name) => path.join(here, name)));
      fs.cpSync(here, tmp, { recursive: true, filter: (src) => !excluded.has(src) });
      fs.symlinkSync(path.join(here, 'node_modules'), path.join(tmp, 'node_modules'));

      const dataPath = path.join(tmp, 'src', 'data', 'analytics.public.json');
      const realId = 'G-MPA1234567';
      const data = fs.readFileSync(dataPath, 'utf8');
      if (!data.includes(realId)) {
        console.error('mpa-navigation: missing-id phase: ga4_measurement_id not found in analytics.public.json');
        failed = true;
      } else {
        fs.writeFileSync(dataPath, data.replace(realId, 'G-XXXXXXXXXX'));

        console.log('mpa-navigation: missing-id build (denylisted measurement id)...');
        const negBuild = await run('bunx', ['astro', 'build'], { cwd: tmp, env: { ...process.env, SITE: 'http://localhost' } });
        process.stdout.write(negBuild.stdout);
        process.stderr.write(negBuild.stderr);
        if (negBuild.code !== 0) { console.error('mpa-navigation: missing-id build failed'); failed = true; }
        else {
          const neg = await run('node', [path.join(scriptsDir, 'verify-analytics-id.js'), tmp, '--analytics-config-path', path.join(tmp, 'analytics-config.yaml'), '--dist-root', path.join(tmp, 'dist-mpa')], { cwd: here });
          process.stdout.write(neg.stdout);
          process.stderr.write(neg.stderr);
          const combined = neg.stdout + neg.stderr;
          if (neg.code !== 0 && combined.includes('ANALYTICS_ID_PLACEHOLDER')) {
            console.log('mpa-navigation: missing-id analytics-id gate: expected ANALYTICS_ID_PLACEHOLDER');
          } else {
            console.error('mpa-navigation: missing-id analytics-id gate: expected nonzero + ANALYTICS_ID_PLACEHOLDER, got code ' + neg.code);
            failed = true;
          }
        }
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }

  // Negative phase: rebuild a temp copy with the analytics install removed
  // (bound offer: no component, no id sink); the analytics-id gate must pass
  // it with no --analytics-config-path.
  if (!failed) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mpa-negative-offer-'));
    try {
      const excluded = new Set(['node_modules', 'dist', '.astro', 'test-results'].map((name) => path.join(here, name)));
      fs.cpSync(here, tmp, { recursive: true, filter: (src) => !excluded.has(src) });
      fs.symlinkSync(path.join(here, 'node_modules'), path.join(tmp, 'node_modules'));

      const layoutPath = path.join(tmp, 'src', 'layouts', 'BaseLayout.astro');
      const analyticsImport = "import Analytics from '../components/Analytics.astro';\n";
      const analyticsUsage = '<Analytics />';
      let layout = fs.readFileSync(layoutPath, 'utf8');
      if (!layout.includes(analyticsImport) || !layout.includes(analyticsUsage)) {
        console.error('mpa-navigation: bound-offer phase: Analytics wiring not found in BaseLayout.astro');
        failed = true;
      } else {
        layout = layout.replace(analyticsImport, '');
        layout = layout.replace('    <Analytics />\n', '');
        fs.writeFileSync(layoutPath, layout);
        fs.rmSync(path.join(tmp, 'src', 'components', 'Analytics.astro'));
        fs.rmSync(path.join(tmp, 'src', 'data', 'analytics.public.json'));

        console.log('mpa-navigation: bound-offer build (no analytics install)...');
        const negBuild = await run('bunx', ['astro', 'build'], { cwd: tmp, env: { ...process.env, SITE: 'http://localhost' } });
        process.stdout.write(negBuild.stdout);
        process.stderr.write(negBuild.stderr);
        if (negBuild.code !== 0) { console.error('mpa-navigation: bound-offer build failed'); failed = true; }
        else {
          const neg = await run('node', [path.join(scriptsDir, 'verify-analytics-id.js'), tmp, '--dist-root', path.join(tmp, 'dist-mpa')], { cwd: here });
          process.stdout.write(neg.stdout);
          process.stderr.write(neg.stderr);
          const combined = neg.stdout + neg.stderr;
          if (neg.code === 0 && combined.includes('no analytics output')) {
            console.log('mpa-navigation: bound-offer analytics-id gate: expected no-analytics pass');
          } else {
            console.error('mpa-navigation: bound-offer analytics-id gate: expected 0 + no analytics output, got code ' + neg.code);
            failed = true;
          }
        }
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }

  const traces = findTraces(outputDir);
  console.log('mpa-navigation: trace artifacts:');
  if (traces.length === 0) console.log('  (none found under ' + outputDir + ')');
  for (const t of traces) console.log('  ' + t);

  console.log('mpa-navigation: gates: ' + gateOutputs.map((g) => g.name + '=' + (g.code === 0 ? 'pass' : 'FAIL')).join(' '));
  if (failed) { console.error('mpa-navigation: FAILED'); process.exit(1); }
  console.log('mpa-navigation: ok');
}

main().catch((e) => { console.error(e); process.exit(1); });
