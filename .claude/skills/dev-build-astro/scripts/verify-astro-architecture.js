/**
 * Verify Astro component-first architecture compliance
 *
 * Usage:
 *   bun verify-astro-architecture.js <project-path> [--mockup-path <path>] [--component-library-path <path>] [--composition-maps-path <path>] [--offer-slug <slug>] [--strict] [--skip-render-report-check]
 *
 * Checks (1-26):
 * BLOCKING (always fail):
 *  1. No prohibited centralized bundles (pages.json, services.ts, etc.)
 *  2. No disallowed HTML tags in page files (composition-only rule)
 *  3. Each static page imports exactly one page-specific JSON from src/data/**
 *  4. No index.ts files with bulk re-exports
 *  8. No nested <p set:html={md()}> (invalid HTML nesting; mdInline() emits no <p> and is allowed)
 *  9. No RichBlocks imports/usage (removed abstraction)
 * 14. Required runtime scripts (dev, build, preview) present in package.json
 * 15. Catalogued plugins installed AND registered when map specifies matching class prefixes
 * 22. Global CSS in BaseLayout.astro must be imported via frontmatter, not a <style> tag
 * 23. Motion observer mounted at layout level with global CSS, reduced-motion CSS, and MPA lifecycle teardown
 * 25. BaseLayout.astro must preserve the page-specific named head slot carrier
 * 26. astro.config.mjs and sitemap-finalizer.cjs must match the framework contract pair
 * 27. astro.config.mjs site: must call resolveSiteUrl and site-url.cjs must match the kit helper
 * 29. Same-site raster URLs in built HTML must be published site-media-map urls or build-emitted webp/avif
 * 30. src/utils/markdown-guard.ts must match the kit guard byte-for-byte and src/utils/markdown.ts must import inlineMarkdown from it (when markdown.ts exists)
 *
 * INFORMATIONAL (never fails):
 *  7. Component coverage ratio of components to mockup sections
 *
 * BLOCKING (always fail, Tailwind v4 projects only):
 * 19. No unlayered first-party CSS selectors in stylesheets (cascade layer discipline)
 * 20. No @import url() for external font stylesheets in source CSS (silent Tailwind v4 failure)
 * 21. Font delivery evidence in built output: dist satisfies font-delivery.json (@font-face coverage or exact <link> embed_url)
 *
 * WARNING only:
 *  5. No literal text content in pages (text should come from data files)
 *  6. No suspicious/unknown tags (svg, iframe, etc.) in pages
 *
 * BLOCKING (when composition_maps_path provided):
 * 16. Composition map parity — section order, coverage, and component imports match composition JSON
 * 17. Overflow compliance — overflow sections carry strategy-specific markup
 * 18. CUSTOM page file strategy — every custom composition has a dedicated .astro file, not a dynamic route
 *
 * Exit codes:
 *   0 = All checks pass (warnings are non-blocking)
 *   1 = Architecture violation found (BLOCKING)
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('node:child_process');
const {
  checkProhibitedFiles,
  checkInlineHtmlInPages,
  checkPageImports,
  checkIndexReexports,
  checkLiteralTextInPages,
  checkSuspiciousTagsInPages,
  checkComponentCoverage,
} = require('./lib/architecture/structure-checks.js');
const {
  checkNestedParagraphSetHtml,
  checkRichBlocksRemoved,
} = require('./lib/architecture/rendering-checks.js');
const { checkRuntimeScripts, checkTypographyPluginSetup } = require('./lib/architecture/project-setup-checks.js');
const {
  checkCompositionParity,
  checkOverflowCompliance,
  checkCustomPageFileStrategy,
} = require('./lib/architecture/composition-checks.js');
const {
  checkCascadeLayerDiscipline,
  checkExternalFontImports,
  checkFontDeliveryEvidence,
  checkGlobalCssImportMethod,
} = require('./lib/architecture/css-checks.js');
const { checkMotionMount } = require('./lib/architecture/motion-check.js');
const { checkHeadSlotCarrier } = require('./lib/architecture/head-slot-check.js');
const { checkSitemapFinalizer } = require('./lib/architecture/sitemap-finalizer-check.js');
const { checkSiteUrl } = require('./lib/architecture/site-url-check.js');
const { checkMarkdownGuard } = require('./lib/architecture/markdown-guard-check.js');
const { checkHelperLoading } = require('./lib/architecture/helper-loading-check.js');
const { checkRasterImages } = require('./lib/architecture/raster-image-check.js');
const { checkFooterOffices } = require('./lib/architecture/footer-offices-check.js');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir.js');

function runMarkdownFieldSelfTest() {
  const fixtureRoot = process.env.MARKDOWN_FIELD_FIXTURE_ROOT || path.join(__dirname, '..', 'test', 'markdown-field-fixtures');
  let failures = 0;

  // Check 8: only <p set:html={md(...)}> is invalid (md() emits <p>);
  // <p set:html={mdInline(...)}> is the prescribed inline form and passes.
  const nestedMdInline = checkNestedParagraphSetHtml(
    path.join(fixtureRoot, 'fail-nested-mdinline', 'project')
  );
  if (!nestedMdInline.ok) {
    console.error(`[FAIL] fixture fail-nested-mdinline: inline form should pass: ${nestedMdInline.message}`);
    failures += 1;
  }
  const nestedMd = checkNestedParagraphSetHtml(
    path.join(fixtureRoot, 'fail-nested-md', 'project')
  );
  if (nestedMd.ok) {
    console.error('[FAIL] fixture fail-nested-md: nested <p> with md() output should fail');
    failures += 1;
  }
  if (!nestedMd.files.some(f => f.file.endsWith('BlockParagraphGt.astro'))) {
    console.error('[FAIL] fixture fail-nested-md: a > inside a class must not hide nested md() output');
    failures += 1;
  }

  // Doc rule 1 must name md() for block and mdInline() for inline contexts,
  // matching rule 4; "every Markdown value MUST wrap it in md()" is the false claim.
  const helpersDoc = fs.readFileSync(
    path.join(__dirname, '..', 'subroutines', 'phases', 'content-rendering-helpers.md'), 'utf-8'
  );
  const rulesBlock = helpersDoc.match(/\*\*Hard rules:\*\*([\s\S]*?)(?:\n\*\*|\n```|$)/);
  const rule1 = rulesBlock && rulesBlock[1].match(/^\s*1\..*$/m);
  if (!rule1 || !rule1[0].includes('md()') || !rule1[0].includes('mdInline()')) {
    console.error('[FAIL] doc rule 1: must name md() for block and mdInline() for inline contexts');
    failures += 1;
  }

  if (failures > 0) return 1;
  console.log('[PASS] markdown field fixtures verified');
  return 0;
}

function runLayoutHeadSlotSelfTest() {
  const fixtureRoot = process.env.LAYOUT_HEAD_SLOT_FIXTURE_ROOT || path.join(__dirname, '..', 'test', 'layout-head-slot-fixtures');
  let failures = 0;
  const pass = checkHeadSlotCarrier(path.join(fixtureRoot, 'pass', 'project'));
  if (!pass.ok) {
    console.error(`[FAIL] fixture pass: layout head slot positive fixture failed: ${pass.message}`);
    failures += 1;
  }
  const fail = checkHeadSlotCarrier(path.join(fixtureRoot, 'fail', 'project'));
  if (fail.ok || !fail.message.includes('LAYOUT_HEADSLOT_MISSING')) {
    console.error('[FAIL] fixture fail: layout head slot negative fixture should fail');
    failures += 1;
  }
  if (failures > 0) return 1;
  console.log('[PASS] layout head slot fixtures verified');
  return 0;
}

function runSitemapFinalizerSelfTest() {
  const fixtureRoot = process.env.SITEMAP_FINALIZER_FIXTURE_ROOT || path.join(__dirname, '..', 'test', 'sitemap-finalizer-fixtures');
  const helperTemplate = path.join(__dirname, '..', 'kit', 'pattern-sitemap-finalizer.cjs');
  const cases = [
    ['current', true, true],
    ['missing-helper', false, false],
    ['missing-import', true, false],
    ['missing-hook-call', true, false],
    ['misplaced-call', true, false],
    ['comment-only-call', true, false],
    ['decoy-exported-config', true, false],
    ['stale-helper', false, false],
    ['esm-import', true, false],
  ];
  let failures = 0;
  for (const [name, copyHelper, expectedOk] of cases) {
    const projectPath = fs.mkdtempSync(path.join(os.tmpdir(), `sitemap-finalizer-check-${name}-`));
    fs.cpSync(path.join(fixtureRoot, name), projectPath, { recursive: true });
    if (copyHelper) fs.copyFileSync(helperTemplate, path.join(projectPath, 'sitemap-finalizer.cjs'));
    const result = checkSitemapFinalizer(projectPath);
    if (result.ok !== expectedOk) {
      console.error(`[FAIL] sitemap finalizer fixture ${name}: ${result.message}`);
      failures += 1;
    }
  }
  if (failures > 0) return 1;
  console.log('[PASS] sitemap finalizer architecture fixtures verified');
  return 0;
}

function runHelperLoadingSelfTest() {
  const fixtureRoot = process.env.HELPER_LOADING_FIXTURE_ROOT || path.join(__dirname, '..', 'test', 'helper-loading-fixtures');
  const cases = [
    ['current', true],
    ['emdash', true],
    ['esm-import', false],
    ['bare-require', false],
    ['no-create-require', false],
    ['missing-create-require-import', false],
    ['unused-helper', true],
  ];
  let failures = 0;
  for (const [name, expectedOk] of cases) {
    const projectPath = fs.mkdtempSync(path.join(os.tmpdir(), `helper-loading-check-${name}-`));
    fs.cpSync(path.join(fixtureRoot, name), projectPath, { recursive: true });
    const result = checkHelperLoading(projectPath);
    if (result.ok !== expectedOk) {
      console.error(`[FAIL] helper loading fixture ${name}: ${result.message}`);
      failures += 1;
    }
  }
  if (failures > 0) return 1;
  console.log('[PASS] helper loading fixtures verified');
  return 0;
}

function runSiteUrlSelfTest() {
  const fixtureRoot = process.env.SITE_URL_FIXTURE_ROOT || path.join(__dirname, '..', 'test', 'site-url-fixtures');
  const helperTemplate = path.join(__dirname, '..', 'kit', 'pattern-site-url.cjs');
  const cases = [
    ['current', true, true],
    ['placeholder', true, false],
    ['missing-import', true, false],
    ['missing-helper', false, false],
    ['esm-import', true, false],
    ['env-site-only', true, true],
    ['env-foreign-key', true, false],
    ['env-bare-line', true, false],
  ];
  let failures = 0;
  for (const [name, copyHelper, expectedOk] of cases) {
    const projectPath = fs.mkdtempSync(path.join(os.tmpdir(), 'site-url-check-' + name + '-'));
    fs.cpSync(path.join(fixtureRoot, name), projectPath, { recursive: true });
    if (copyHelper) fs.copyFileSync(helperTemplate, path.join(projectPath, 'site-url.cjs'));
    const result = checkSiteUrl(projectPath);
    if (result.ok !== expectedOk) {
      console.error('[FAIL] site URL fixture ' + name + ': ' + result.message);
      failures += 1;
    }
  }
  if (failures > 0) return 1;
  console.log('[PASS] site URL architecture fixtures verified');
  return 0;
}

function runFontDeliverySelfTest(offerSlug) {
  const fixtureRoot = path.join(__dirname, 'fixtures', 'font-delivery');
  const cases = [
    ['google', true, ''],
    ['licensed-local', true, ''],
    ['hosted-kit', true, ''],
    ['system', true, ''],
    ['nested-local', true, ''],
    ['wrong-kit-same-host', false, 'wrong kit'],
    ['missing-weight', false, 'weight'],
    ['missing-file', false, 'file'],
    ['undeclared-family', false, 'undeclared'],
    ['missing-note', false, 'missing note'],
  ];
  let failures = 0;
  // Asserts the fixture's dist/ carries a .build-origin.json matching the
  // project-root .build-published.json pointer. Returns the dist root either
  // way so the check-under-test still runs and reports its own outcome.
  const fixtureDistRoot = (name, projectPath) => {
    const distRoot = path.join(projectPath, 'dist');
    const asserted = assertDistRoot(projectPath, distRoot);
    if (asserted.error) {
      failures++;
      console.error('[FAIL] ' + name + ': ' + asserted.error.code + ': ' + asserted.error.message);
    }
    return asserted.error ? distRoot : asserted.distRoot;
  };
  for (const [name, expectedOk, expect] of cases) {
    const projectPath = fs.mkdtempSync(path.join(os.tmpdir(), 'font-delivery-check-' + name + '-'));
    fs.cpSync(path.join(fixtureRoot, name), projectPath, { recursive: true });
    const distRoot = fixtureDistRoot(name, projectPath);
    const result = checkFontDeliveryEvidence(projectPath, distRoot, { offerSlug });
    const pass = result.ok === expectedOk &&
      (expect === '' || result.message.toLowerCase().includes(expect));
    if (!pass) failures++;
    console.log((pass ? '[PASS] ' : '[FAIL] ') + name + (pass ? '' : ' got: ' + result.message));
  }

  // Offer-scoped note cases: a bound run validates against the merged
  // root + src/offers/<slug>/font-delivery.json inventories
  // (font-setup.md Offer-Scoped Font Delivery); an unbound run ignores the scoped note.
  const scopedPass = fs.mkdtempSync(path.join(os.tmpdir(), 'font-delivery-check-scoped-pass-'));
  fs.cpSync(path.join(fixtureRoot, 'missing-note'), scopedPass, { recursive: true });
  fs.writeFileSync(
    path.join(scopedPass, 'font-delivery.json'),
    JSON.stringify({ assets_root: 'public/fonts', fonts: [] })
  );
  fs.mkdirSync(path.join(scopedPass, 'src', 'offers', 'offer-b'), { recursive: true });
  fs.writeFileSync(
    path.join(scopedPass, 'src', 'offers', 'offer-b', 'font-delivery.json'),
    JSON.stringify({ assets_root: '/offers/offer-b/fonts', fonts: [] })
  );
  {
    const scoped = checkFontDeliveryEvidence(scopedPass, fixtureDistRoot('scoped-note', scopedPass), { offerSlug: 'offer-b' });
    const pass = scoped.ok === true;
    if (!pass) failures++;
    console.log((pass ? '[PASS] ' : '[FAIL] ') + 'scoped-note' + (pass ? '' : ' got: ' + scoped.message));
    // Corrupt the scoped file: an unbound run must still pass, proving it never reads it.
    fs.writeFileSync(path.join(scopedPass, 'src', 'offers', 'offer-b', 'font-delivery.json'), '{');
    const unbound = checkFontDeliveryEvidence(scopedPass, fixtureDistRoot('unbound-ignores-scoped', scopedPass));
    const unboundPass = unbound.ok === true;
    if (!unboundPass) failures++;
    console.log((unboundPass ? '[PASS] ' : '[FAIL] ') + 'unbound-ignores-scoped' + (unboundPass ? '' : ' got: ' + unbound.message));
  }
  fs.rmSync(scopedPass, { recursive: true, force: true });

  const scopedMissing = fs.mkdtempSync(path.join(os.tmpdir(), 'font-delivery-check-scoped-missing-'));
  fs.cpSync(path.join(fixtureRoot, 'missing-note'), scopedMissing, { recursive: true });
  fs.writeFileSync(
    path.join(scopedMissing, 'font-delivery.json'),
    JSON.stringify({ assets_root: 'public/fonts', fonts: [] })
  );
  {
    const scoped = checkFontDeliveryEvidence(scopedMissing, fixtureDistRoot('scoped-missing-note', scopedMissing), { offerSlug: 'offer-b' });
    const pass = scoped.ok === false && scoped.message.includes('src/offers/offer-b/font-delivery.json');
    if (!pass) failures++;
    console.log((pass ? '[PASS] ' : '[FAIL] ') + 'scoped-missing-note' + (pass ? '' : ' got: ' + scoped.message));
  }
  fs.rmSync(scopedMissing, { recursive: true, force: true });

  // Merged inventory: root declares Hub Font, prior offer-a and current offer-b
  // declare their own fonts, all faces/files covered in dist. A bound run must
  // pass; adding an undeclared third family to dist must fail.
  const faceRule = (family, style, file) =>
    "@font-face{font-family:'" + family + "';font-style:" + style + ";font-weight:400;src:url(/fonts/" + file + ") format('woff2')}\n";
  const noteEntry = (family) => ({
    family,
    source: 'local',
    faces: [
      { weight_min: 400, weight_max: 400, style: 'normal' },
      { weight_min: 400, weight_max: 400, style: 'italic' },
    ],
  });
  const mergedPass = fs.mkdtempSync(path.join(os.tmpdir(), 'font-delivery-check-merged-pass-'));
  fs.cpSync(path.join(fixtureRoot, 'missing-note'), mergedPass, { recursive: true });
  fs.writeFileSync(
    path.join(mergedPass, 'font-delivery.json'),
    JSON.stringify({ assets_root: 'public/fonts', fonts: [noteEntry('Hub Font')] })
  );
  fs.mkdirSync(path.join(mergedPass, 'src', 'offers', 'offer-b'), { recursive: true });
  fs.writeFileSync(
    path.join(mergedPass, 'src', 'offers', 'offer-b', 'font-delivery.json'),
    JSON.stringify({ assets_root: '/offers/offer-b/fonts', fonts: [noteEntry('Offer Font')] })
  );
  fs.mkdirSync(path.join(mergedPass, 'src', 'offers', 'offer-a'), { recursive: true });
  fs.writeFileSync(
    path.join(mergedPass, 'src', 'offers', 'offer-a', 'font-delivery.json'),
    JSON.stringify({ assets_root: '/offers/offer-a/fonts', fonts: [noteEntry('Prior Offer Font')] })
  );
  fs.mkdirSync(path.join(mergedPass, 'dist', '_astro'), { recursive: true });
  fs.mkdirSync(path.join(mergedPass, 'dist', 'fonts'), { recursive: true });
  fs.writeFileSync(
    path.join(mergedPass, 'dist', '_astro', 'app.css'),
    faceRule('Hub Font', 'normal', 'hub-400.woff2') +
    faceRule('Hub Font', 'italic', 'hub-400-italic.woff2') +
    faceRule('Offer Font', 'normal', 'offer-400.woff2') +
    faceRule('Offer Font', 'italic', 'offer-400-italic.woff2') +
    faceRule('Prior Offer Font', 'normal', 'prior-400.woff2') +
    faceRule('Prior Offer Font', 'italic', 'prior-400-italic.woff2')
  );
  for (const file of ['hub-400.woff2', 'hub-400-italic.woff2', 'offer-400.woff2', 'offer-400-italic.woff2', 'prior-400.woff2', 'prior-400-italic.woff2']) {
    fs.writeFileSync(path.join(mergedPass, 'dist', 'fonts', file), 'x');
  }
  {
    const scoped = checkFontDeliveryEvidence(mergedPass, fixtureDistRoot('scoped-merged-notes', mergedPass), { offerSlug: 'offer-b' });
    const pass = scoped.ok === true;
    if (!pass) failures++;
    console.log((pass ? '[PASS] ' : '[FAIL] ') + 'scoped-merged-notes' + (pass ? '' : ' got: ' + scoped.message));
  }
  fs.rmSync(mergedPass, { recursive: true, force: true });

  const mergedUndeclared = fs.mkdtempSync(path.join(os.tmpdir(), 'font-delivery-check-merged-undeclared-'));
  fs.cpSync(path.join(fixtureRoot, 'missing-note'), mergedUndeclared, { recursive: true });
  fs.writeFileSync(
    path.join(mergedUndeclared, 'font-delivery.json'),
    JSON.stringify({ assets_root: 'public/fonts', fonts: [noteEntry('Hub Font')] })
  );
  fs.mkdirSync(path.join(mergedUndeclared, 'src', 'offers', 'offer-b'), { recursive: true });
  fs.writeFileSync(
    path.join(mergedUndeclared, 'src', 'offers', 'offer-b', 'font-delivery.json'),
    JSON.stringify({ assets_root: '/offers/offer-b/fonts', fonts: [noteEntry('Offer Font')] })
  );
  fs.mkdirSync(path.join(mergedUndeclared, 'dist', '_astro'), { recursive: true });
  fs.mkdirSync(path.join(mergedUndeclared, 'dist', 'fonts'), { recursive: true });
  fs.writeFileSync(
    path.join(mergedUndeclared, 'dist', '_astro', 'app.css'),
    faceRule('Hub Font', 'normal', 'hub-400.woff2') +
    faceRule('Hub Font', 'italic', 'hub-400-italic.woff2') +
    faceRule('Offer Font', 'normal', 'offer-400.woff2') +
    faceRule('Offer Font', 'italic', 'offer-400-italic.woff2') +
    faceRule('Sneaky Sans', 'normal', 'sneaky.woff2')
  );
  for (const file of ['hub-400.woff2', 'hub-400-italic.woff2', 'offer-400.woff2', 'offer-400-italic.woff2', 'sneaky.woff2']) {
    fs.writeFileSync(path.join(mergedUndeclared, 'dist', 'fonts', file), 'x');
  }
  {
    const scoped = checkFontDeliveryEvidence(mergedUndeclared, fixtureDistRoot('scoped-merged-undeclared', mergedUndeclared), { offerSlug: 'offer-b' });
    const pass = scoped.ok === false && scoped.message.includes('undeclared');
    if (!pass) failures++;
    console.log((pass ? '[PASS] ' : '[FAIL] ') + 'scoped-merged-undeclared' + (pass ? '' : ' got: ' + scoped.message));
  }
  fs.rmSync(mergedUndeclared, { recursive: true, force: true });

  if (failures > 0) {
    console.error('font delivery: ' + failures + ' self-test case(s) failed');
    return 1;
  }
  console.log('[PASS] font delivery fixtures verified');
  return 0;
}

function runMotionMountSelfTest() {
  const appCss = '@import "./motion.css" layer(components);\n';
  const motionCss = '@media (prefers-reduced-motion: reduce) {\n  .motion { animation: none; }\n}\n';
  const variantAppCss = appCss + '@import "./variant.css" layer(components);\n';
  const variantCss = '.variant { color: red; }\n';
  const variantManifest = {
    schema: 'variant-code-v1',
    variant: 'variant.html',
    styles: [{ file: 'styles/base.css', order: 1, selectors: ['.variant'] }],
    scripts: [
      { file: 'scripts/nav.js', kind: 'classic', order: 1, init: 'initNav', cleanup: 'destroyNav', selectors: ['#nav'] },
      { file: 'scripts/gallery.js', kind: 'module', order: 2, init: 'initGallery', cleanup: 'destroyGallery', selectors: ['.gallery'] },
    ],
    dependencies: [{ url: 'https://cdn.example.com/lib.js', kind: 'script', before: ['scripts/gallery.js'] }],
    rebased_urls: [],
  };
  const variantScriptTags = [
    '<script is:inline src="/scripts/variant/nav.js"></script>',
    '<script is:inline src="https://cdn.example.com/lib.js"></script>',
    '<script is:inline type="module" src="/scripts/variant/gallery.js"></script>',
  ].join('\n');
  const mpaScript = [
    '<script>',
    "import { initMotion, teardownMotion } from '../scripts/motion-observer.js';",
    'function init() { initMotion(); }',
    "document.addEventListener('DOMContentLoaded', init);",
    "window.addEventListener('pageshow', (event) => { if (event.persisted) { init(); } });",
    "window.addEventListener('pagehide', teardownMotion);",
    '</script>',
  ].join('\n');
  const documentListenersScript = (pageshowHandler, pagehideHandler) => [
    '<script>',
    "import { initMotion, teardownMotion } from '../scripts/motion-observer.js';",
    'function init() { initMotion(); }',
    'function onPageShow(event) { if (event.persisted) { init(); } }',
    "document.addEventListener('DOMContentLoaded', init);",
    pageshowHandler,
    pagehideHandler,
    '</script>',
  ].join('\n');
  const documentPageshowLayout = (handler) => '---\n---\n<html><head></head><body><slot />\n'
    + documentListenersScript(handler, "window.addEventListener('pagehide', teardownMotion);")
    + '\n</body></html>\n';
  const namedWindowLayout = '---\n---\n<html><head></head><body><slot />\n'
    + documentListenersScript("window.addEventListener('pageshow', onPageShow);", "window.addEventListener('pagehide', teardownMotion);")
    + '\n</body></html>\n';
  function writeProject(name, layoutBody, variant) {
    const projectPath = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-mount-check-' + name + '-'));
    fs.mkdirSync(path.join(projectPath, 'src', 'layouts'), { recursive: true });
    fs.mkdirSync(path.join(projectPath, 'src', 'styles'), { recursive: true });
    fs.mkdirSync(path.join(projectPath, 'src', 'components'), { recursive: true });
    fs.writeFileSync(path.join(projectPath, 'src', 'layouts', 'BaseLayout.astro'), layoutBody);
    fs.writeFileSync(path.join(projectPath, 'src', 'styles', 'app.css'), (variant && variant.appCss) || appCss);
    fs.writeFileSync(path.join(projectPath, 'src', 'styles', 'motion.css'), motionCss);
    if (variant && variant.variantCss) {
      fs.writeFileSync(path.join(projectPath, 'src', 'styles', 'variant.css'), variantCss);
    }
    if (variant && variant.scripts) {
      const scriptsDir = path.join(projectPath, 'public', 'scripts', 'variant');
      fs.mkdirSync(scriptsDir, { recursive: true });
      for (const file of variant.scripts) {
        fs.writeFileSync(path.join(scriptsDir, file), '// ' + file + '\n');
      }
    }
    const libraryPath = projectPath + '-library';
    if (variant && variant.manifest) {
      const manifestDir = path.join(libraryPath, '_variant-code');
      fs.mkdirSync(manifestDir, { recursive: true });
      fs.writeFileSync(path.join(manifestDir, 'manifest.json'), JSON.stringify(variant.manifest, null, 2));
    }
    return { projectPath, libraryPath };
  }
  const passLayout = '---\n---\n<html><head></head><body><slot />\n' + mpaScript + '\n</body></html>\n';
  const routerLayout = '---\nimport { ViewTransitions } from \'astro:transitions\';\n---\n<html><head><ViewTransitions /></head><body><slot />\n' + mpaScript + '\n</body></html>\n';
  const helperLayout = '---\nimport { fade } from \'astro:transitions\';\n---\n<html><head></head><body><slot />\n' + mpaScript + '\n</body></html>\n';
  const bothMountsLayout = '---\n---\n<html><head></head><body><slot />\n' + mpaScript + '\n' + variantScriptTags + '\n</body></html>\n';
  const scriptsOnlyLayout = '---\n---\n<html><head></head><body><slot />\n' + mpaScript + '\n<script is:inline src="/scripts/variant/nav.js"></script>\n</body></html>\n';
  const orderLayout = '---\n---\n<html><head></head><body><slot />\n' + mpaScript + '\n<script is:inline type="module" src="/scripts/variant/gallery.js"></script>\n<script is:inline src="/scripts/variant/nav.js"></script>\n<script is:inline src="https://cdn.example.com/lib.js"></script>\n</body></html>\n';
  const layoutWith = (tags) => '---\n---\n<html><head></head><body><slot />\n' + mpaScript + '\n' + tags + '\n</body></html>\n';
  const missingDepLayout = layoutWith([
    '<script is:inline src="/scripts/variant/nav.js"></script>',
    '<script is:inline type="module" src="/scripts/variant/gallery.js"></script>',
  ].join('\n'));
  const missingScriptLayout = layoutWith([
    '<script is:inline src="/scripts/variant/nav.js"></script>',
    '<script is:inline src="https://cdn.example.com/lib.js"></script>',
  ].join('\n'));
  const noInlineLayout = layoutWith([
    '<script src="/scripts/variant/nav.js"></script>',
    '<script src="https://cdn.example.com/lib.js"></script>',
    '<script type="module" src="/scripts/variant/gallery.js"></script>',
  ].join('\n'));
  const depNoInlineLayout = layoutWith([
    '<script is:inline src="/scripts/variant/nav.js"></script>',
    '<script src="https://cdn.example.com/lib.js"></script>',
    '<script is:inline type="module" src="/scripts/variant/gallery.js"></script>',
  ].join('\n'));
  const deferLayout = layoutWith(variantScriptTags.replace('src="/scripts/variant/nav.js"', 'defer src="/scripts/variant/nav.js"'));
  const asyncLayout = layoutWith(variantScriptTags.replace('src="/scripts/variant/nav.js"', 'async src="/scripts/variant/nav.js"'));
  const moduleNoTypeLayout = layoutWith(variantScriptTags.replace(' type="module"', ''));
  const scriptsOnlyManifest = {
    schema: 'variant-code-v1',
    variant: 'variant.html',
    styles: [],
    scripts: [
      { file: 'scripts/nav.js', kind: 'classic', order: 1, init: 'initNav', cleanup: 'destroyNav', selectors: ['#nav'] },
    ],
    dependencies: [],
    rebased_urls: [],
  };
  const documentEventMessage = [/'window'/i, /migrate-to-baseline\.js/];
  const cases = [
    ['pass', passLayout, undefined, true],
    ['router-fail', routerLayout, undefined, false],
    ['helper-pass', helperLayout, undefined, true],
    ['no-variant-code', passLayout, undefined, true],
    ['document-pageshow-inline-fail', documentPageshowLayout("document.addEventListener('pageshow', (event) => { if (event.persisted) { init(); } });"), undefined, false, documentEventMessage],
    ['document-pageshow-named-fail', documentPageshowLayout("document.addEventListener('pageshow', onPageShow);"), undefined, false, documentEventMessage],
    ['document-pagehide-fail', '---\n---\n<html><head></head><body><slot />\n'
      + documentListenersScript("window.addEventListener('pageshow', onPageShow);", "document.addEventListener('pagehide', teardownMotion);")
      + '\n</body></html>\n', undefined, false, documentEventMessage],
    ['window-named-pass', namedWindowLayout, undefined, true],
    ['both-mounts', bothMountsLayout, {
      appCss: variantAppCss,
      variantCss: true,
      scripts: ['nav.js', 'gallery.js'],
      manifest: variantManifest,
    }, true],
    ['scripts-only', scriptsOnlyLayout, {
      scripts: ['nav.js'],
      manifest: scriptsOnlyManifest,
    }, true],
    ['double-import', bothMountsLayout, {
      appCss: variantAppCss + '@import "./variant.css" layer(components);\n',
      variantCss: true,
      scripts: ['nav.js', 'gallery.js'],
      manifest: variantManifest,
    }, false],
    ['unmounted-variant', passLayout, {
      variantCss: true,
      scripts: ['nav.js'],
    }, false],
    ['order-mismatch', orderLayout, {
      appCss: variantAppCss,
      variantCss: true,
      scripts: ['nav.js', 'gallery.js'],
      manifest: variantManifest,
    }, false],
    ['missing-dependency', missingDepLayout, {
      appCss: variantAppCss,
      variantCss: true,
      scripts: ['nav.js', 'gallery.js'],
      manifest: variantManifest,
    }, false],
    ['missing-script-tag', missingScriptLayout, {
      appCss: variantAppCss,
      variantCss: true,
      scripts: ['nav.js', 'gallery.js'],
      manifest: variantManifest,
    }, false],
    ['missing-mounted-file', bothMountsLayout, {
      appCss: variantAppCss,
      variantCss: true,
      scripts: ['nav.js'],
      manifest: variantManifest,
    }, false],
    ['missing-is-inline', noInlineLayout, {
      appCss: variantAppCss,
      variantCss: true,
      scripts: ['nav.js', 'gallery.js'],
      manifest: variantManifest,
    }, false],
    ['dependency-missing-is-inline', depNoInlineLayout, {
      appCss: variantAppCss,
      variantCss: true,
      scripts: ['nav.js', 'gallery.js'],
      manifest: variantManifest,
    }, false],
    ['classic-defer', deferLayout, {
      appCss: variantAppCss,
      variantCss: true,
      scripts: ['nav.js', 'gallery.js'],
      manifest: variantManifest,
    }, false],
    ['classic-async', asyncLayout, {
      appCss: variantAppCss,
      variantCss: true,
      scripts: ['nav.js', 'gallery.js'],
      manifest: variantManifest,
    }, false],
    ['module-missing-type', moduleNoTypeLayout, {
      appCss: variantAppCss,
      variantCss: true,
      scripts: ['nav.js', 'gallery.js'],
      manifest: variantManifest,
    }, false],
  ];
  const seedBreak = new Set((process.env.MOTION_MOUNT_SEED_BREAK || '').split(',').filter(Boolean));
  let failures = 0;
  for (const [name, layout, variant, expectedOk, detailPatterns] of cases) {
    const expected = seedBreak.has(name) ? !expectedOk : expectedOk;
    const fixture = writeProject(name, layout, variant);
    const result = checkMotionMount(fixture.projectPath, fixture.libraryPath);
    if (result.ok !== expected) {
      console.error('[FAIL] motion mount ' + name + ' fixture: ' + result.message);
      failures += 1;
      continue;
    }
    if (detailPatterns) {
      const details = result.files.map((file) => file.detail).join('\n');
      for (const pattern of detailPatterns) {
        if (!pattern.test(details)) {
          console.error('[FAIL] motion mount ' + name + ' detail missing ' + pattern + ': ' + details);
          failures += 1;
        }
      }
    }
  }
  if (failures > 0) return 1;
  console.log('[PASS] motion mount fixtures verified');
  return 0;
}

function runRasterGateSelfTest() {
  const fixtureRoot = path.join(__dirname, 'fixtures', 'raster-gate');
  const kitDir = path.join(__dirname, '..', 'kit');
  const helpers = ['build-origin.cjs', 'sitemap-finalizer.cjs', 'page-map-writer.cjs', 'site-url.cjs'];
  let failures = 0;
  const report = (name, pass, detail) => {
    if (!pass) failures++;
    console.log((pass ? '[PASS] ' : '[FAIL] ') + name + (pass ? '' : ' got: ' + detail));
  };

  const materialize = (name) => {
    const projectPath = fs.mkdtempSync(path.join(os.tmpdir(), 'raster-gate-' + name + '-'));
    fs.cpSync(path.join(fixtureRoot, name === 'offer' ? 'offer-bound' : 'project'), projectPath, { recursive: true });
    for (const helper of helpers) {
      fs.copyFileSync(path.join(kitDir, 'pattern-' + helper), path.join(projectPath, helper));
    }
    return projectPath;
  };

  // The real CLI on a fixture project: the asserted block holds the whole
  // [PASS]/[FAIL] line plus every finding line it prints, so assertions can
  // require and exclude URLs inside Check 29's own output.
  const runCli = (projectPath, extra) => {
    const result = spawnSync(process.execPath, [
      __filename, projectPath, '--dist-root', path.join(projectPath, 'dist'), ...extra,
    ], { encoding: 'utf8' });
    const output = `${result.stdout || ''}${result.stderr || ''}`;
    const start = output.indexOf('--- Check 29');
    const tail = start < 0 ? '' : output.slice(start);
    const end = tail.indexOf('\n--- ');
    const block = end < 0 ? tail : tail.slice(0, end);
    return { status: result.status, output, block };
  };

  // Clean build: map-kept logo PNG (public copy exists, map wins), map webp
  // candidates, map url carrying a query, emitted /_astro webp, SVG, remote
  // Shopify url — every pass shape, exit 0 in normal and strict mode.
  {
    const project = materialize('project');
    for (const [mode, extra] of [['normal', []], ['strict', ['--strict']]]) {
      const run = runCli(project, extra);
      report(`clean-${mode}`, run.status === 0 && run.block.includes('[PASS]'),
        `exit ${run.status}; check29: ${run.block.slice(0, 200)}`);
    }
    fs.rmSync(project, { recursive: true, force: true });
  }

  {
    const project = materialize('project');
    const mapPath = path.join(project, 'dist', 'site-media-map.json');
    const map = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
    const mappedPath = '/media/brand/my logo.png';
    const emittedPath = '/_astro/my image.webp';
    try {
      map.entries['encoded-logo'] = { url: mappedPath, kind: 'brand' };
      fs.writeFileSync(mapPath, JSON.stringify(map));
      for (const dir of ['public', 'dist']) {
        fs.copyFileSync(path.join(project, dir, 'media/brand/logo.png'), path.join(project, dir, mappedPath));
      }
      fs.copyFileSync(path.join(project, 'dist/_astro/card.webp'), path.join(project, 'dist', emittedPath));
      const indexPath = path.join(project, 'dist', 'index.html');
      const index = fs.readFileSync(indexPath, 'utf8').replace('</body>',
        `<img src="${encodeURI(mappedPath)}" alt="encoded logo" />\n<img src="${encodeURI(emittedPath)}" alt="encoded emitted image" />\n</body>`);
      fs.writeFileSync(indexPath, index);
      const run = runCli(project, []);
      report('encoded-raster-paths', run.status === 0 && run.block.includes('[PASS]'),
        `exit ${run.status}; check29: ${run.block}`);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  }

  {
    const project = materialize('project');
    try {
      const origin = JSON.parse(fs.readFileSync(path.join(project, 'dist/.build-origin.json'), 'utf8'));
      const site = new URL(origin.site);
      const indexPath = path.join(project, 'dist', 'index.html');
      const index = fs.readFileSync(indexPath, 'utf8').replaceAll('src="/', `src="${site.origin}/`);
      fs.writeFileSync(indexPath, index);
      const clean = runCli(project, []);
      const urls = [
        new URL('/images/hero.png', site).href,
        `//${site.host}/images/responsive.png`,
        new URL('/images/legacy.png', site).href,
      ];
      fs.writeFileSync(indexPath, index.replace('</body>',
        `<img src="${urls[0]}" alt="own-site PNG" />\n<img srcset="${urls[1]} 1x" alt="own-site candidate" />\n<picture><source srcset="${urls[2]} 1x" /></picture>\n</body>`));
      const run = runCli(project, []);
      report('own-site-absolute-rasters', clean.status === 0 && run.status === 1
        && urls.every((url) => run.block.includes(url)),
        `clean exit ${clean.status}; violating exit ${run.status}; check29: ${run.block}`);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  }

  // Non-root base: the same map url referenced through /shop/ passes only
  // because the check strips the build-origin base before matching.
  {
    const project = materialize('project');
    const originPath = path.join(project, 'dist', '.build-origin.json');
    const origin = JSON.parse(fs.readFileSync(originPath, 'utf8'));
    origin.base = '/shop/';
    fs.writeFileSync(originPath, JSON.stringify(origin) + '\n');
    const indexPath = path.join(project, 'dist', 'index.html');
    const index = fs.readFileSync(indexPath, 'utf8').replace('/media/brand/logo.png', '/shop/media/brand/logo.png');
    fs.writeFileSync(indexPath, index);
    const run = runCli(project, []);
    report('base-prefixed-map-url', run.status === 0 && run.block.includes('[PASS]'),
      `exit ${run.status}; check29: ${run.block.slice(0, 200)}`);
    fs.rmSync(project, { recursive: true, force: true });
  }

  // Every required finding: a public/ raster in <img src>, a public PNG
  // srcset candidate beside a map webp, a public PNG in <picture><source>,
  // a PNG under public/_astro/, emitted unprocessed /_astro png+jpg, and an
  // unmapped /images webp. The findings must fail the verifier's exit in
  // normal, strict and --skip-render-report-check alike (no flag skips it).
  const violationsHtml = `<!doctype html>
<html>
  <head>
    <title>violations</title>
  </head>
  <body>
    <img src="/images/hero.png" alt="hero png" />
    <img src="/media/photos/hero.webp" srcset="/media/photos/hero-640w.webp 640w, /images/responsive.png 1024w" alt="mixed srcset" />
    <picture>
      <source srcset="/images/legacy.png" media="(max-width: 767px)" />
      <img src="/_astro/card.png" alt="card png" />
    </picture>
    <img src="/_astro/legacy.png" alt="under public _astro" />
    <img src="/_astro/responsive.jpg" alt="imported jpg" />
    <img src="/images/unmapped.webp" alt="unmapped webp" />
  </body>
</html>
`;
  const requiredFindings = [
    '/images/hero.png',
    '/images/responsive.png',
    '/images/legacy.png',
    '/_astro/legacy.png',
    '/_astro/card.png',
    '/_astro/responsive.jpg',
    '/images/unmapped.webp',
  ];
  {
    const project = materialize('project');
    fs.mkdirSync(path.join(project, 'dist', 'violations'), { recursive: true });
    fs.writeFileSync(path.join(project, 'dist', 'violations', 'index.html'), violationsHtml);
    for (const [mode, extra] of [['normal', []], ['strict', ['--strict']], ['skip-report', ['--skip-render-report-check']]]) {
      const run = runCli(project, extra);
      const missing = requiredFindings.filter((url) => !run.block.includes(url));
      const stray = ['/media/brand/logo.png', '/_astro/card.webp', '/images/og-banner.png', 'icon.svg', 'cdn.shopify.com']
        .filter((url) => run.block.includes(url));
      const named = run.block.includes('violations/index.html')
        && run.block.includes('RASTER_IMAGE_PUBLIC_UNMAPPED')
        && run.block.includes('RASTER_IMAGE_EMITTED_UNMAPPED')
        && run.block.includes('OptimizedImage');
      report(`violations-${mode}`, run.status !== 0 && missing.length === 0 && stray.length === 0 && named,
        `exit ${run.status}; missing=[${missing}] stray=[${stray}] named=${named}; check29: ${run.block.slice(0, 300)}`);
    }
    fs.rmSync(project, { recursive: true, force: true });
  }

  // Bound offer build: the raster listed only in dist/offers/<slug>/
  // site-media-map.json passes with --offer-slug and fails without it.
  {
    const project = materialize('offer');
    const bound = runCli(project, ['--offer-slug', 'offer-a']);
    report('offer-bound', bound.status === 0 && bound.block.includes('[PASS]'),
      `exit ${bound.status}; check29: ${bound.block.slice(0, 200)}`);
    const unbound = runCli(project, []);
    report('offer-unbound-fails', unbound.status !== 0
      && unbound.block.includes('/offers/offer-a/media/photos/offer-hero.webp'),
      `exit ${unbound.status}; check29: ${unbound.block.slice(0, 200)}`);
    fs.rmSync(project, { recursive: true, force: true });
  }

  // Doc rule: the SKILL.md row, prohibitions.md Prohibition 0 and the gate
  // description state the D2 output rule and none claims width/height.
  const skillDoc = fs.readFileSync(path.join(__dirname, '..', 'SKILL.md'), 'utf8');
  report('doc-skill-row', skillDoc.includes('built HTML') && skillDoc.includes('site-media-map.json'),
    'SKILL.md Prohibited Operations row must state the built-HTML raster rule');
  const prohibitions = fs.readFileSync(path.join(__dirname, '..', 'libraries', 'prohibitions.md'), 'utf8');
  report('doc-prohibition-0', prohibitions.includes('site-media-map.json')
    && !prohibitions.includes('without explicit width/height'),
    'prohibitions.md must state the map/emitted rule and drop the width/height claim');
  const gates = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'verification-gates.json'), 'utf8'));
  const archGate = (gates.gates || []).find((gate) => gate.id === 'architecture-compliance');
  report('doc-gate-description', typeof (archGate && archGate.description) === 'string'
    && archGate.description.includes('raster') && archGate.description.includes('site-media-map'),
    'verification-gates.json architecture-compliance description must name the raster check');

  if (failures > 0) {
    console.error('raster gate: ' + failures + ' self-test case(s) failed');
    return 1;
  }
  console.log('[PASS] raster gate fixtures verified');
  return 0;
}

// architecture-source-checks: boundary proofs for the kept/removed checks.
// Removed checks prove at the real CLI (project + flags -> process exit +
// stdout block), never by calling the deleted function. Kept checks fail on
// their contract violation at the same boundary. The raster-gate project is
// the compliant base; each case overlays one source change.
function runSourceChecksSelfTest() {
  const fixtureProject = path.join(__dirname, 'fixtures', 'raster-gate', 'project');
  const kitDir = path.join(__dirname, '..', 'kit');
  const helpers = ['build-origin.cjs', 'sitemap-finalizer.cjs', 'page-map-writer.cjs', 'site-url.cjs'];
  const statusPageScript = path.join(__dirname, 'generate-status-pages.mjs');
  const roots = [];
  let failures = 0;
  const report = (name, pass, detail) => {
    if (!pass) failures++;
    console.log((pass ? '[PASS] ' : '[FAIL] ') + name + (pass ? '' : ' got: ' + detail));
  };

  const materialize = (name) => {
    const projectPath = fs.mkdtempSync(path.join(os.tmpdir(), 'source-checks-' + name + '-'));
    roots.push(projectPath);
    fs.cpSync(fixtureProject, projectPath, { recursive: true });
    for (const helper of helpers) {
      fs.copyFileSync(path.join(kitDir, 'pattern-' + helper), path.join(projectPath, helper));
    }
    return projectPath;
  };

  const write = (root, rel, content) => {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  };

  const runCli = (projectPath, extra, opts = {}) => {
    const distArgs = opts.noDistRoot ? [] : ['--dist-root', path.join(projectPath, 'dist')];
    const result = spawnSync(process.execPath, [
      __filename, projectPath, ...distArgs, ...extra,
    ], { encoding: 'utf8' });
    const output = `${result.stdout || ''}${result.stderr || ''}`;
    const blockOf = (header) => {
      const start = output.indexOf('--- ' + header);
      if (start < 0) return '';
      const tail = output.slice(start);
      const end = tail.indexOf('\n--- ');
      return end < 0 ? tail : tail.slice(0, end);
    };
    return { status: result.status, stderr: result.stderr, output, blockOf };
  };

  // Pre-page mode: same fixture minus its built output. The pre-page gate runs
  // before any dist exists, so the documented command carries no --dist-root.
  const materializePrePage = (name) => {
    const projectPath = materialize('pre-page-' + name);
    fs.rmSync(path.join(projectPath, 'dist'), { recursive: true, force: true });
    fs.rmSync(path.join(projectPath, '.build-published.json'), { force: true });
    return projectPath;
  };

  const withComponentLib = (projectPath) => {
    const lib = path.join(projectPath, 'component-library');
    write(lib, '_component-map.json', '{"$schema":"component-map-v1","components":{}}');
    return lib;
  };

  const mockupDir = (projectPath) => {
    const mockups = path.join(projectPath, 'mockups');
    write(mockups, 'one.html', '<html><body><section>a</section></body></html>');
    return mockups;
  };

  const componentLib = JSON.stringify({
    $schema: 'component-map-v1',
    components: {
      'comp-prose': {
        astroComponent: 'Prose.astro',
        contentArea: { proseClasses: 'map-prose-class' },
      },
      'comp-bare': {
        astroComponent: 'Bare.astro',
        markdownFields: ['note'],
      },
    },
  });

  // Removed check 10 (.slice(0, / blocks[0]) and check 11 (.filter(b => on a
  // *PageContent file): formerly failing source now exits 0.
  {
    const project = materialize('truncation');
    write(project, 'src/components/Clip.astro', [
      '---',
      'const items = Astro.props.blocks ?? [];',
      'const first = items[0] ? items[0].slice(0, 40) : "";',
      'const lead = Astro.props.blocks[0] ?? null;',
      '---',
      '<div>{first}{lead}</div>',
    ].join('\n'));
    write(project, 'src/components/NewsPageContent.astro', [
      '---',
      'const visible = Astro.props.blocks.filter(b => b.shape === "body-prose");',
      '---',
      '<div>{visible.length}</div>',
    ].join('\n'));
    const lib = path.join(project, 'component-library');
    write(lib, '_component-map.json', '{"$schema":"component-map-v1","components":{}}');
    const run = runCli(project, ['--component-library-path', lib]);
    report('truncation-and-filter-pass', run.status === 0 && !run.output.includes('[FAIL]'),
      `exit ${run.status}; fails: ${(run.output.match(/\[FAIL\]/g) || []).length}`);
  }

  // Removed check 12 (map proseClasses pin) and check 13 (markdownFields
  // through md()/mdInline()): one library map with both entries; both files
  // were failing shapes before removal.
  {
    const project = materialize('prose-classes');
    write(project, 'src/components/Prose.astro', [
      '---',
      "import { md } from '../utils/markdown';",
      'const { body } = Astro.props;',
      '---',
      '<div class="text-role-muted leading-relaxed" set:html={md(body)} />',
    ].join('\n'));
    write(project, 'src/components/Bare.astro', [
      '---',
      'const { note } = Astro.props;',
      '---',
      '<div>{note}</div>',
    ].join('\n'));
    const lib = path.join(project, 'component-library');
    write(lib, '_component-map.json', componentLib);
    const run = runCli(project, ['--component-library-path', lib]);
    report('prose-class-and-markdown-field-pass', run.status === 0 && !run.output.includes('[FAIL]'),
      `exit ${run.status}; fails: ${(run.output.match(/\[FAIL\]/g) || []).length}`);
  }

  // Removed check 24: sibling-slug .replace() href derivation exits 0.
  {
    const project = materialize('url-synthesis');
    write(project, 'src/components/LocalHref.astro', [
      '---',
      "const pathname = '/services/plumbing/';",
      "const href = pathname.replace('plumbing', 'electrical');",
      '---',
      '<a href={href}>Electrical</a>',
    ].join('\n'));
    const lib = path.join(project, 'component-library');
    write(lib, '_component-map.json', '{"$schema":"component-map-v1","components":{}}');
    const run = runCli(project, ['--component-library-path', lib]);
    report('url-synthesis-passes', run.status === 0 && !run.blockOf('Check 24').includes('[FAIL]'),
      `exit ${run.status}; check24: ${run.blockOf('Check 24').slice(0, 120)}`);
  }

  // Check 7 with the 80% floor removed: an under-covered build exits 0 in
  // strict and non-strict runs, and the ratio line prints in both.
  {
    const project = materialize('coverage');
    const mockups = path.join(project, 'mockups');
    write(mockups, 'one.html', '<html><body><section>a</section><section>b</section></body></html>');
    write(mockups, 'two.html', '<html><body><section>c</section><section>d</section></body></html>');
    for (const [mode, extra] of [['normal', []], ['strict', ['--strict']]]) {
      const run = runCli(project, ['--mockup-path', mockups, ...extra]);
      report(`coverage-ratio-${mode}`, run.status === 0
        && run.blockOf('Check 7').includes('Component coverage: 0/4'),
        `exit ${run.status}; check7: ${run.blockOf('Check 7').slice(0, 200)}`);
    }
  }

  // Check 7 with a file --mockup-path: the pre-page-gate handoff passes one
  // HTML file. Check 7 must run and count that file's sections only (0/2,
  // not the folder's 0/4).
  {
    const project = materialize('coverage-file');
    const mockups = path.join(project, 'mockups');
    const file = path.join(mockups, 'one.html');
    write(mockups, 'one.html', '<html><body><section>a</section><section>b</section></body></html>');
    write(mockups, 'two.html', '<html><body><section>c</section><section>d</section></body></html>');
    for (const [mode, extra] of [['normal', []], ['strict', ['--strict']]]) {
      const run = runCli(project, ['--mockup-path', file, ...extra]);
      report(`coverage-file-path-${mode}`, run.status === 0
        && run.blockOf('Check 7').includes('Component coverage: 0/2'),
        `exit ${run.status}; check7: ${run.blockOf('Check 7').slice(0, 200)}`);
    }
  }

  // Kept checks 1, 4 and 9 still fail on their contract violations.
  {
    const project = materialize('kept-prohibited');
    write(project, 'src/data/pages.json', '[]');
    write(project, 'src/data/pages/index.ts', 'export * from "./index";');
    write(project, 'src/components/Rich.astro', [
      '---',
      "import RichBlocks from './RichBlocks.astro';",
      '---',
      '<div>{Astro.props.body}</div>',
    ].join('\n'));
    const lib = path.join(project, 'component-library');
    write(lib, '_component-map.json', '{"$schema":"component-map-v1","components":{}}');
    const run = runCli(project, ['--component-library-path', lib]);
    report('pages-json-fails', run.status !== 0 && run.blockOf('Check 1').includes('[FAIL]'),
      `exit ${run.status}; check1: ${run.blockOf('Check 1').slice(0, 120)}`);
    report('index-reexport-fails', run.blockOf('Check 4').includes('[FAIL]'),
      `check4: ${run.blockOf('Check 4').slice(0, 120)}`);
    report('richblocks-fails', run.blockOf('Check 9').includes('[FAIL]'),
      `check9: ${run.blockOf('Check 9').slice(0, 120)}`);
  }

  // Kept check 17 markup arms: an accordion-strategy overflow section whose
  // component carries no <details>/<summary> stays a named failure.
  {
    const project = materialize('overflow');
    const maps = path.join(project, 'composition-maps');
    const lib = path.join(project, 'component-library');
    write(maps, 'custom/over.json', JSON.stringify({
      $schema: 'composition-v1',
      slug: 'over',
      page: '/over/',
      pageType: 'CUSTOM',
      sections: [
        { order: 1, component: 'comp-accordion', shape: 'body-prose', content_source: 'body', overflow: true, overflowStrategy: 'accordion' },
      ],
    }));
    write(lib, '_component-map.json', JSON.stringify({
      $schema: 'component-map-v1',
      components: { 'comp-accordion': { astroComponent: 'Accordion.astro' } },
    }));
    write(project, 'src/components/Accordion.astro', '<section><div>{Astro.props.body}</div></section>');
    write(project, 'src/pages/over.astro', [
      '---',
      "import Accordion from '../components/Accordion.astro';",
      "import data from '../data/pages/over.json';",
      '---',
      '<div><Accordion body={data.body} /></div>',
    ].join('\n'));
    write(project, 'src/data/pages/over.json', '{"body":"copy"}');
    write(project, '.page-map.json', JSON.stringify([
      { route: '/over/', unit_id: 'over', data_file: 'src/data/pages/over.json', template: null, sources: ['src/pages/over.astro'] },
    ]));
    const run = runCli(project, ['--composition-maps-path', maps, '--component-library-path', lib]);
    report('check17-accordion-fails', run.status !== 0
      && run.blockOf('Check 17').includes('requires <details>/<summary>'),
      `exit ${run.status}; check17: ${run.blockOf('Check 17').slice(0, 300)}`);
  }

  // Page contract: a page with content HTML and no data import still fails
  // checks 2 and 3.
  {
    const project = materialize('contract-page');
    write(project, 'src/pages/bad.astro', [
      '---',
      '---',
      '<h1>Hardcoded</h1>',
      '<p>inline body copy</p>',
    ].join('\n'));
    const run = runCli(project, []);
    report('contract-page-fails', run.status !== 0
      && run.blockOf('Check 2').includes('[FAIL]')
      && run.blockOf('Check 3').includes('[FAIL]'),
      `exit ${run.status}; check2: ${run.blockOf('Check 2').slice(0, 120)} | check3: ${run.blockOf('Check 3').slice(0, 120)}`);
  }

  // Pre-page mode (#647): the pre-page-gate documented command carries no
  // --dist-root and no --strict. Source checks must run; the dist assertion and
  // Checks 21/29/31 must print skip lines counted in the summary.
  const prePageSkipCount = 4;
  {
    const project = materializePrePage('skip-mode');
    const lib = withComponentLib(project);
    const run = runCli(project, ['--mockup-path', mockupDir(project), '--component-library-path', lib], { noDistRoot: true });
    const skipLines = (run.output.match(/\[SKIP\]/g) || []).length;
    const skipped = run.output.match(/^\s+(\d+) check\(s\) skipped\b/m);
    const check31 = run.blockOf('Check 31');
    report('pre-page-skip-mode', run.status === 0
      && run.blockOf('Check 21').includes('[SKIP]')
      && run.blockOf('Check 29').includes('[SKIP]')
      && check31.includes('[SKIP]')
      && skipLines === prePageSkipCount
      && skipped !== null && Number(skipped[1]) === prePageSkipCount,
      `exit ${run.status}; skips=${skipLines}; summary=${skipped}; check21: ${run.blockOf('Check 21').slice(0, 160)}; check29: ${run.blockOf('Check 29').slice(0, 160)}; check31: ${check31.slice(0, 160)}`);
  }

  // Skip mode must not gate the source checks: a planted pages.json still fails.
  {
    const project = materializePrePage('source-still-run');
    const lib = withComponentLib(project);
    write(project, 'src/data/pages.json', '[]');
    const run = runCli(project, ['--mockup-path', mockupDir(project), '--component-library-path', lib], { noDistRoot: true });
    report('pre-page-source-checks-still-run', run.status === 1
      && run.blockOf('Check 1').includes('[FAIL]'),
      `exit ${run.status}; check1: ${run.blockOf('Check 1').slice(0, 160)}`);
  }

  {
    const project = materializePrePage('failure-summary');
    const lib = withComponentLib(project);
    write(project, 'src/data/pages.json', '[]');
    const run = runCli(project, ['--mockup-path', mockupDir(project), '--component-library-path', lib], { noDistRoot: true });
    const skipped = run.output.match(/^\s+(\d+) check\(s\) skipped\b/m);
    report('pre-page-source-failure-summary', run.status === 1
      && run.stderr === ''
      && skipped !== null && Number(skipped[1]) === prePageSkipCount,
      `exit ${run.status}; summary=${skipped}; stderr: ${run.stderr.slice(0, 300)}`);
  }

  // A bare --dist-root flag (no value) is malformed, not absent: hard error in
  // every mode, never a silent skip.
  {
    const project = materializePrePage('bare-flag');
    const run = runCli(project, ['--dist-root'], { noDistRoot: true });
    report('pre-page-bare-flag-fails', run.status === 1 && run.output.includes('DIST_ROOT_MISSING'),
      `exit ${run.status}; out: ${run.output.slice(0, 160)}`);
  }

  // --strict without --dist-root stays a named failure.
  {
    const project = materializePrePage('strict-no-dist');
    const run = runCli(project, ['--strict'], { noDistRoot: true });
    report('strict-still-requires-dist-root', run.status === 1 && run.output.includes('DIST_ROOT_MISSING'),
      `exit ${run.status}; out: ${run.output.slice(0, 160)}`);
  }

  // Legacy --dist-dir keeps its named rejection with and without --strict.
  {
    const project = materializePrePage('legacy-flag');
    for (const [mode, extra] of [['normal', []], ['strict', ['--strict']]]) {
      const run = runCli(project, ['--dist-dir', path.join(project, 'dist'), ...extra], { noDistRoot: true });
      report(`legacy-dist-dir-${mode}`, run.status === 1 && run.output.includes('DIST_ROOT_LEGACY_FLAG'),
        `exit ${run.status}; out: ${run.output.slice(0, 160)}`);
    }
  }

  // The generated default 404 satisfies the page contract the verifier
  // enforces: one JSON import, components-only body, noIndex on the layout.
  {
    const project = materialize('not-found');
    fs.mkdirSync(path.join(project, 'src', 'components'), { recursive: true });
    fs.writeFileSync(path.join(project, 'src', 'components', 'StatusPanel.astro'), '---\nconst { data } = Astro.props;\n---\n<section><h1>{data.hero?.title}</h1></section>\n');
    const formsPath = path.join(project, 'forms-empty.json');
    fs.writeFileSync(formsPath, '[]');
    const gen = spawnSync(process.execPath, [statusPageScript, '--project', project, '--forms', formsPath], { encoding: 'utf8' });
    const pageRel = 'src/pages/404.astro';
    const pageAbs = path.join(project, pageRel);
    const dataAbs = path.join(project, 'src/data/pages/404.json');
    const emitted = fs.existsSync(pageAbs);
    const source = emitted ? fs.readFileSync(pageAbs, 'utf8') : '';
    const run = runCli(project, []);
    const checks23 = run.blockOf('Check 2') + run.blockOf('Check 3');
    report('404-emitted-passes', emitted && fs.existsSync(dataAbs)
      && /noIndex={true}/.test(source) && /<StatusPanel\b/.test(source)
      && !checks23.includes('404.astro'),
      `generator exit ${gen.status}; emitted=${emitted}; checks2-3: ${checks23.slice(0, 300)}`);
  }

  // Check 30: the markdown guard pair boundary is src/utils/markdown.ts. The
  // fixture carries no src/utils/, so materialize alone is the not-applicable
  // arm; the kit file is copied byte-for-byte for the shaped arm.
  const markdownTs = [
    "import { marked } from 'marked';",
    "import { inlineMarkdown } from './markdown-guard';",
    'export function md(i) { return marked.parse(i); }',
    'export function mdInline(i) { return inlineMarkdown(i); }',
  ].join('\n');
  {
    const project = materialize('markdown-guard-absent');
    const run = runCli(project, []);
    report('markdown-guard-absent', run.status === 0 && !run.output.includes('[FAIL]'),
      `exit ${run.status}; fails: ${(run.output.match(/\[FAIL\]/g) || []).length}`);
  }
  {
    const project = materialize('markdown-guard-kit-shaped');
    write(project, 'src/utils/markdown-guard.ts', fs.readFileSync(path.join(kitDir, 'pattern-markdown-guard.ts')));
    write(project, 'src/utils/markdown.ts', markdownTs);
    const run = runCli(project, []);
    report('markdown-guard-kit-shaped', run.status === 0 && run.blockOf('Check 30').includes('[PASS]'),
      `exit ${run.status}; check30: ${run.blockOf('Check 30').slice(0, 200)}`);
  }
  {
    const project = materialize('markdown-guard-differs');
    write(project, 'src/utils/markdown-guard.ts', '// stale\n');
    write(project, 'src/utils/markdown.ts', markdownTs);
    const run = runCli(project, []);
    report('markdown-guard-differs', run.status === 1 && run.blockOf('Check 30').includes('[FAIL]'),
      `exit ${run.status}; check30: ${run.blockOf('Check 30').slice(0, 200)}`);
  }
  {
    const project = materialize('markdown-guard-missing');
    write(project, 'src/utils/markdown.ts', markdownTs);
    const run = runCli(project, []);
    report('markdown-guard-missing', run.status === 1 && run.blockOf('Check 30').includes('[FAIL]'),
      `exit ${run.status}; check30: ${run.blockOf('Check 30').slice(0, 200)}`);
  }
  {
    const project = materialize('markdown-guard-no-import');
    write(project, 'src/utils/markdown-guard.ts', fs.readFileSync(path.join(kitDir, 'pattern-markdown-guard.ts')));
    write(project, 'src/utils/markdown.ts', [
      "import { marked } from 'marked';",
      'export function mdInline(i) { return marked.parseInline(i); }',
    ].join('\n'));
    const run = runCli(project, []);
    report('markdown-guard-no-import', run.status === 1 && run.blockOf('Check 30').includes('[FAIL]'),
      `exit ${run.status}; check30: ${run.blockOf('Check 30').slice(0, 200)}`);
  }
  {
    // A same-named inlineMarkdown from any other module never satisfies the
    // pair contract: the binding must come from the kit guard file itself.
    const project = materialize('markdown-guard-wrong-source');
    write(project, 'src/utils/markdown-guard.ts', fs.readFileSync(path.join(kitDir, 'pattern-markdown-guard.ts')));
    write(project, 'src/utils/other-guard.ts', 'export function inlineMarkdown(i) { return i; }\n');
    write(project, 'src/utils/markdown.ts', [
      "import { marked } from 'marked';",
      "import { inlineMarkdown } from './other-guard';",
      'export function mdInline(i) { return inlineMarkdown(i); }',
    ].join('\n'));
    const run = runCli(project, []);
    report('markdown-guard-wrong-source', run.status === 1 && run.blockOf('Check 30').includes('[FAIL]'),
      `exit ${run.status}; check30: ${run.blockOf('Check 30').slice(0, 200)}`);
  }
  {
    // A type-only import from the real guard binds no runtime value.
    const project = materialize('markdown-guard-type-only');
    write(project, 'src/utils/markdown-guard.ts', fs.readFileSync(path.join(kitDir, 'pattern-markdown-guard.ts')));
    write(project, 'src/utils/markdown.ts', [
      "import { marked } from 'marked';",
      "import type { inlineMarkdown } from './markdown-guard';",
      'export function mdInline(i) { return marked.parseInline(i); }',
    ].join('\n'));
    const run = runCli(project, []);
    report('markdown-guard-type-only', run.status === 1 && run.blockOf('Check 30').includes('[FAIL]'),
      `exit ${run.status}; check30: ${run.blockOf('Check 30').slice(0, 200)}`);
  }

  for (const root of roots) {
    try { fs.rmSync(root, { recursive: true, force: true }); } catch {}
  }
  if (failures > 0) {
    console.error('source checks: ' + failures + ' self-test case(s) failed');
    return 1;
  }
  console.log('[PASS] source checks fixtures verified');
  return 0;
}

function runArchitectureSelfTest(args) {
  const selfTest = [
    ['--self-test-markdown-fields', runMarkdownFieldSelfTest],
    ['--self-test-layout-head-slot', runLayoutHeadSlotSelfTest],
    ['--self-test-sitemap-finalizer', runSitemapFinalizerSelfTest],
    ['--self-test-site-url', runSiteUrlSelfTest],
    ['--self-test-helper-loading', runHelperLoadingSelfTest],
    ['--self-test-font-delivery', () => {
      const idx = args.indexOf('--offer-slug');
      return runFontDeliverySelfTest(idx >= 0 ? args[idx + 1] : null);
    }],
    ['--self-test-motion-mount', runMotionMountSelfTest],
    ['--self-test-raster-gate', runRasterGateSelfTest],
    ['--self-test-source-checks', runSourceChecksSelfTest],
  ].find(([flag]) => args.includes(flag));
  return selfTest === undefined ? null : selfTest[1]();
}

function reportSitemapFinalizerCheck(projectPath) {
  console.log('--- Check 26: Sitemap Finalizer Contract Pair ---');
  const check = checkSitemapFinalizer(projectPath);
  if (!check.ok) {
    console.log(`[FAIL] ${check.message}`);
    for (const violation of check.files) {
      console.log(`   - ${violation.file}:${violation.line} - ${violation.detail}`);
    }
  } else {
    console.log(`[PASS] ${check.message}`);
  }
  console.log('');
  return { check, failures: check.ok ? 0 : 1 };
}

function reportHelperLoadingCheck(projectPath) {
  console.log('--- Check 28: Kit Helper Loading Through createRequire ---');
  const check = checkHelperLoading(projectPath);
  if (!check.ok) {
    console.log('[FAIL] ' + check.message);
    for (const violation of check.files) {
      console.log('   - ' + violation.file + ':' + violation.line + ' - ' + violation.detail);
    }
  } else {
    console.log('[PASS] ' + check.message);
  }
  console.log('');
  return { check, failures: check.ok ? 0 : 1 };
}

function reportMarkdownGuardCheck(projectPath) {
  console.log('--- Check 30: Markdown Guard Contract Pair ---');
  const check = checkMarkdownGuard(projectPath);
  if (!check.ok) {
    console.log('[FAIL] ' + check.message);
    for (const violation of check.files) {
      console.log('   - ' + violation.file + ':' + violation.line + ' - ' + violation.detail);
    }
  } else {
    console.log('[PASS] ' + check.message);
  }
  console.log('');
  return { check, failures: check.ok ? 0 : 1 };
}

function reportSiteUrlCheck(projectPath) {
  console.log('--- Check 27: Site URL Contract Pair ---');
  const check = checkSiteUrl(projectPath);
  if (!check.ok) {
    console.log('[FAIL] ' + check.message);
    for (const violation of check.files) {
      console.log('   - ' + violation.file + ':' + violation.line + ' - ' + violation.detail);
    }
  } else {
    console.log('[PASS] ' + check.message);
  }
  console.log('');
  return { check, failures: check.ok ? 0 : 1 };
}

function main() {
  const args = process.argv.slice(2);
  const selfTestStatus = runArchitectureSelfTest(args);
  if (selfTestStatus !== null) return selfTestStatus;
  const projectPath = path.resolve(args.find(a => !a.startsWith('--')) || '.');
  const mockupIdx = args.indexOf('--mockup-path');
  const mockupPath = mockupIdx >= 0 ? args[mockupIdx + 1] : null;
  const libIdx = args.indexOf('--component-library-path');
  const componentLibraryPath = libIdx >= 0 ? args[libIdx + 1] : null;
  const compMapsIdx = args.indexOf('--composition-maps-path');
  const compositionMapsPath = compMapsIdx >= 0 ? args[compMapsIdx + 1] : null;
  const offerIdx = args.indexOf('--offer-slug');
  const offerSlug = offerIdx >= 0 ? args[offerIdx + 1] : null;
  const strict = args.includes('--strict');
  const skipRenderReportCheck = args.includes('--skip-render-report-check');
  // Built-output evidence is required only under --strict. Without a
  // --dist-root flag at all (pre-page mode), the dist assertion and the two
  // dist-dependent checks (21, 29) skip with counted [SKIP] lines.
  let distRoot = null;
  let skips = 0;
  const distRootArg = parseDistRoot(args);
  if (!strict && distRootArg.error && distRootArg.error.code === 'DIST_ROOT_MISSING' && !args.includes('--dist-root')) {
    console.log('[SKIP] no --dist-root supplied — dist assertion not run');
    skips++;
  } else if (distRootArg.error) {
    console.error(distRootArg.error.code + ': ' + distRootArg.error.message);
    return 1;
  } else {
    const distRootAssert = assertDistRoot(projectPath, distRootArg.distRoot);
    if (distRootAssert.error) {
      console.error(distRootAssert.error.code + ': ' + distRootAssert.error.message);
      return 1;
    }
    distRoot = distRootAssert.distRoot;
  }

  console.log('================================================================');
  console.log('       ASTRO ARCHITECTURE COMPLIANCE VERIFICATION');
  console.log('================================================================');
  console.log(`Project: ${projectPath}`);
  if (mockupPath) console.log(`Mockups: ${path.resolve(mockupPath)}`);
  if (componentLibraryPath) console.log(`Component Library: ${path.resolve(componentLibraryPath)}`);
  if (compositionMapsPath) console.log(`Composition Maps: ${path.resolve(compositionMapsPath)}`);
  if (offerSlug) console.log(`Offer Slug: ${offerSlug}`);
  console.log(`Mode: ${strict ? 'STRICT' : 'STANDARD'}\n`);

  let failures = 0;
  let warnings = 0;

  // Check 1: Prohibited files
  console.log('--- Check 1: Prohibited Centralized Files ---');
  const prohibitedCheck = checkProhibitedFiles(projectPath);
  if (!prohibitedCheck.ok) {
    console.log(`[FAIL] ${prohibitedCheck.message}`);
    for (const f of prohibitedCheck.files) {
      console.log(`   - ${f}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${prohibitedCheck.message}`);
  }
  console.log('');

  // Check 2: Inline HTML in pages
  console.log('--- Check 2: Composition-Only Pages (No Content HTML) ---');
  const inlineCheck = checkInlineHtmlInPages(projectPath);
  if (!inlineCheck.ok) {
    console.log(`[FAIL] ${inlineCheck.message}`);
    for (const v of inlineCheck.files) {
      console.log(`   - ${v.file}:${v.line} - <${v.firstTag}> (${v.totalTags} total: ${v.tagTypes.join(', ')})`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${inlineCheck.message}`);
  }
  console.log('');

  // Check 3 & 4: Page imports
  console.log('--- Check 3: Page JSON Imports (One Per Route) ---');
  const importCheck = checkPageImports(projectPath);
  if (!importCheck.ok) {
    console.log(`[FAIL] ${importCheck.message}`);
    for (const e of importCheck.errors) {
      console.log(`   - [${e.type}] ${e.file}`);
      if (e.detail) console.log(`     ${e.detail}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${importCheck.message}`);
  }
  console.log('');

  // Check 4: Index re-exports
  console.log('--- Check 4: Index File Re-exports ---');
  const reexportCheck = checkIndexReexports(projectPath);
  if (!reexportCheck.ok) {
    console.log(`[FAIL] ${reexportCheck.message}`);
    for (const f of reexportCheck.files) {
      console.log(`   - ${f}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${reexportCheck.message}`);
  }
  console.log('');

  // Check 5: Literal text content in pages
  console.log('--- Check 5: Literal Text Content in Pages ---');
  const textCheck = checkLiteralTextInPages(projectPath);
  if (textCheck.isWarning) {
    console.log(`[WARN] ${textCheck.message}`);
    for (const v of textCheck.files) {
      console.log(`   - ${v.file}:${v.line} - "${v.preview}" (${v.length} chars)`);
    }
    console.log(`   (Text should come from data files, not inline)`);
    warnings++;
  } else {
    console.log(`[PASS] ${textCheck.message}`);
  }
  console.log('');

  // Check 6: Suspicious tags in pages
  console.log('--- Check 6: Suspicious/Unknown Tags in Pages ---');
  const suspiciousCheck = checkSuspiciousTagsInPages(projectPath);
  if (suspiciousCheck.isWarning) {
    console.log(`[WARN] ${suspiciousCheck.message}`);
    for (const v of suspiciousCheck.files) {
      const tagList = v.tags.map(t => `<${t.tag}> at line ${t.line}`).join(', ');
      console.log(`   - ${v.file}: ${tagList}`);
    }
    console.log(`   (Consider moving these to components)`);
    warnings++;
  } else {
    console.log(`[PASS] ${suspiciousCheck.message}`);
  }
  console.log('');

  // Check 7: Component coverage (informational)
  console.log('--- Check 7: Component Coverage ---');
  const coverageCheck = checkComponentCoverage(projectPath, mockupPath);
  console.log(`[PASS] ${coverageCheck.message}`);
  console.log('');

  // Check 8: Nested <p> with set:html={md()}
  console.log('--- Check 8: Nested <p> with md() Output ---');
  const nestedPCheck = checkNestedParagraphSetHtml(projectPath);
  if (!nestedPCheck.ok) {
    console.log(`[FAIL] ${nestedPCheck.message}`);
    for (const v of nestedPCheck.files) {
      console.log(`   - ${v.file}:${v.line} - ${v.match}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${nestedPCheck.message}`);
  }
  console.log('');

  // Check 9: RichBlocks removed
  console.log('--- Check 9: RichBlocks Removed ---');
  const richBlocksCheck = checkRichBlocksRemoved(projectPath);
  if (!richBlocksCheck.ok) {
    console.log(`[FAIL] ${richBlocksCheck.message}`);
    for (const f of richBlocksCheck.files) {
      console.log(`   - ${f}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${richBlocksCheck.message}`);
  }
  console.log('');

  // Render Coverage Report Consumption (from composition-coverage gate)
  // This script does NOT re-implement render-coverage checks — it consumes the
  // machine-readable report emitted by verify-composition-coverage.js.
  const renderReportPath = path.join(projectPath, '.render-coverage-report.json');
  if (fs.existsSync(renderReportPath)) {
    console.log('--- Render Coverage (from composition-coverage report) ---');
    try {
      const renderReport = JSON.parse(fs.readFileSync(renderReportPath, 'utf8'));
      const rc = renderReport.renderCoverage || {};
      const orphans = rc.orphanKeys || {};
      console.log(`  Coverage: ${rc.mappedSections || 0}/${rc.totalSections || 0} sections (${rc.coveragePercent || 0}%)`);
      console.log(`  Orphan keys: ${orphans.total || 0} (${(orphans.violations || []).length} violations, ${(orphans.warnings || []).length} warnings)`);
      // Note: rc.perPage contains per-page structured/fallback counts (telemetry only —
      // blocking fidelity decisions are made by verify-composition-coverage.js itself)
      if (rc.perPage && Object.keys(rc.perPage).length > 0) {
        console.log(`  Per-page diagnostics: ${Object.keys(rc.perPage).length} pages tracked (telemetry)`);
      }
      if (orphans.total > 0) {
        console.log('  [INFO] Render coverage issues were already reported by composition-coverage gate');
      }
      // Strict mode requires a strict render-coverage report to preserve
      // fail-closed semantics across the gate chain.
      if (strict && rc.strict !== true) {
        console.log('  [FAIL] Render-coverage report was not produced in strict mode');
        console.log('         Re-run verify-composition-coverage.js without --no-strict');
        failures++;
      }
      // Staleness check: report older than 5 minutes is suspect in strict mode
      if (strict) {
        const reportStat = fs.statSync(renderReportPath);
        const ageMs = Date.now() - reportStat.mtimeMs;
        const MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes
        if (ageMs > MAX_AGE_MS) {
          console.log(`  [WARN] Render-coverage report is ${Math.round(ageMs / 1000)}s old — may be stale (run verify-composition-coverage.js first)`);
          warnings++;
        }
      }
    } catch (e) {
      if (strict) {
        console.log(`  [FAIL] Could not parse render-coverage report: ${e.message}`);
        failures++;
      } else {
        console.log(`  [WARN] Could not parse render-coverage report: ${e.message}`);
        warnings++;
      }
    }
    console.log('');
  } else if (!skipRenderReportCheck) {
    console.log('--- Render Coverage (from composition-coverage report) ---');
    if (strict) {
      console.log('  [FAIL] .render-coverage-report.json not found — render-coverage precondition not met');
      console.log('         Run verify-composition-coverage.js first, or pass --skip-render-report-check to bypass');
      failures++;
    } else {
      console.log('  [WARN] .render-coverage-report.json not found — render-coverage results unavailable');
      warnings++;
    }
    console.log('');
  }

  // Check 14: Required runtime scripts (BLOCKING)
  console.log('--- Check 14: Required Runtime Scripts ---');
  const runtimeScriptsCheck = checkRuntimeScripts(projectPath);
  if (!runtimeScriptsCheck.ok) {
    console.log(`[FAIL] ${runtimeScriptsCheck.message}`);
    for (const f of runtimeScriptsCheck.files) {
      console.log(`   - ${f}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${runtimeScriptsCheck.message}`);
  }
  console.log('');

  // Check 15: Plugin dependency setup (BLOCKING)
  console.log('--- Check 15: Plugin Dependency Setup ---');
  const typographyCheck = checkTypographyPluginSetup(projectPath, componentLibraryPath, mockupPath);
  if (!typographyCheck.ok) {
    console.log(`[FAIL] ${typographyCheck.message}`);
    failures++;
  } else {
    console.log(`[PASS] ${typographyCheck.message}`);
  }
  console.log('');

  // Check 16: Composition map parity (BLOCKING when composition_maps_path provided)
  console.log('--- Check 16: Composition Map Parity ---');
  const compositionCheck = checkCompositionParity(projectPath, compositionMapsPath, strict, componentLibraryPath, mockupPath);
  if (!compositionCheck.ok) {
    console.log(`[FAIL] ${compositionCheck.message}`);
    for (const f of compositionCheck.files) {
      console.log(`   - ${f}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${compositionCheck.message}`);
  }
  console.log('');

  // Check 17: Overflow compliance (BLOCKING when maps provided)
  console.log('--- Check 17: Overflow Compliance ---');
  const overflowCheck = checkOverflowCompliance(projectPath, compositionMapsPath, componentLibraryPath, mockupPath);
  if (!overflowCheck.ok) {
    console.log(`[FAIL] ${overflowCheck.message}`);
    for (const v of overflowCheck.files) {
      console.log(`   - ${v.file} [${v.section}]: ${v.issue}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${overflowCheck.message}`);
  }
  console.log('');

  // Check 18: CUSTOM page file strategy (BLOCKING — hard architectural invariant)
  console.log('--- Check 18: CUSTOM Page File Strategy ---');
  const customFileCheck = checkCustomPageFileStrategy(projectPath, compositionMapsPath, componentLibraryPath, mockupPath);
  if (!customFileCheck.ok) {
    console.log(`[FAIL] ${customFileCheck.message}`);
    for (const f of customFileCheck.files) {
      console.log(`   - ${f}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${customFileCheck.message}`);
  }
  console.log('');

  // Check 19: CSS Cascade Layer Discipline (Tailwind v4) (BLOCKING)
  console.log('--- Check 19: CSS Cascade Layer Discipline (Tailwind v4) ---');
  const layerCheck = checkCascadeLayerDiscipline(projectPath);
  if (!layerCheck.ok) {
    console.log(`[FAIL] ${layerCheck.message}`);
    for (const v of layerCheck.files) {
      console.log(`   - ${v.file}:${v.line} — ${v.content}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${layerCheck.message}`);
  }
  console.log('');

  // Check 20: External font @import url() in source CSS (BLOCKING)
  console.log('--- Check 20: External Font Stylesheet @import url() ---');
  const externalFontImportCheck = checkExternalFontImports(projectPath);
  if (!externalFontImportCheck.ok) {
    console.log(`[FAIL] ${externalFontImportCheck.message}`);
    for (const v of externalFontImportCheck.files) {
      console.log(`   - ${v.file}:${v.line}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${externalFontImportCheck.message}`);
  }
  console.log('');

  // Check 21: Font delivery evidence in built output (BLOCKING)
  console.log('--- Check 21: Font Delivery Evidence in Built Output ---');
  const fontDeliveryCheck = distRoot === null ? null : checkFontDeliveryEvidence(projectPath, distRoot, { offerSlug });
  if (fontDeliveryCheck === null) {
    console.log('[SKIP] no --dist-root supplied — built-output font evidence not checked');
    skips++;
  } else if (!fontDeliveryCheck.ok) {
    console.log(`[FAIL] ${fontDeliveryCheck.message}`);
    failures++;
  } else {
    console.log(`[PASS] ${fontDeliveryCheck.message}`);
    for (const v of fontDeliveryCheck.files) {
      console.log(`   - ${v.file} (${v.kind})`);
    }
  }
  console.log('');

  // Check 22: Global CSS import contract in BaseLayout.astro (BLOCKING)
  console.log('--- Check 22: BaseLayout Global CSS Import Method ---');
  const globalCssImportCheck = checkGlobalCssImportMethod(projectPath);
  if (!globalCssImportCheck.ok) {
    console.log(`[FAIL] ${globalCssImportCheck.message}`);
    for (const v of globalCssImportCheck.files) {
      console.log(`   - ${v.file}:${v.line} - ${v.detail}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${globalCssImportCheck.message}`);
  }
  console.log('');

  // Check 23: Motion mount contract (BLOCKING)
  console.log('--- Check 23: Motion Mount Contract ---');
  const motionMountCheck = checkMotionMount(projectPath, componentLibraryPath);
  if (!motionMountCheck.ok) {
    console.log(`[FAIL] ${motionMountCheck.message}`);
    for (const v of motionMountCheck.files) {
      console.log(`   - ${v.file}:${v.line} - ${v.detail}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${motionMountCheck.message}`);
  }
  console.log('');

  // Check 25: Page-specific head slot carrier (BLOCKING)
  console.log('--- Check 25: BaseLayout Head Slot Carrier ---');
  const headSlotCarrierCheck = checkHeadSlotCarrier(projectPath);
  if (!headSlotCarrierCheck.ok) {
    console.log(`[FAIL] ${headSlotCarrierCheck.message}`);
    for (const v of headSlotCarrierCheck.files) {
      console.log(`   - ${v.file}:${v.line} - ${v.detail}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${headSlotCarrierCheck.message}`);
  }
  console.log('');

  // Check 26: Consumer-local sitemap finalizer pair (BLOCKING)
  const sitemapFinalizerReport = reportSitemapFinalizerCheck(projectPath);
  const sitemapFinalizerCheck = sitemapFinalizerReport.check;
  failures += sitemapFinalizerReport.failures;

  // Check 27: Consumer-local site URL pair (BLOCKING)
  const siteUrlReport = reportSiteUrlCheck(projectPath);
  const siteUrlCheck = siteUrlReport.check;
  failures += siteUrlReport.failures;

  // Check 28: Kit .cjs helper loading through createRequire (BLOCKING)
  const helperLoadingReport = reportHelperLoadingCheck(projectPath);
  const helperLoadingCheck = helperLoadingReport.check;
  failures += helperLoadingReport.failures;

  // Check 29: Same-site raster URLs in built HTML (BLOCKING)
  console.log('--- Check 29: Same-Site Raster URLs in Built HTML ---');
  const rasterCheck = distRoot === null ? null : checkRasterImages(projectPath, distRoot, { offerSlug });
  if (rasterCheck === null) {
    console.log('[SKIP] no --dist-root supplied — built-output raster evidence not checked');
    skips++;
  } else if (!rasterCheck.ok) {
    console.log(`[FAIL] ${rasterCheck.message}`);
    for (const v of rasterCheck.files) {
      console.log(`   - ${v.file}:${v.line} - ${v.detail}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${rasterCheck.message}`);
  }
  console.log('');

  // Check 30: Markdown guard config/helper pair (BLOCKING)
  const markdownGuardReport = reportMarkdownGuardCheck(projectPath);
  const markdownGuardCheck = markdownGuardReport.check;
  failures += markdownGuardReport.failures;

  // Check 31: Recorded office addresses in built <footer> (BLOCKING)
  console.log('--- Check 31: Recorded Office Addresses in Built Footer ---');
  const footerOfficesCheck = distRoot === null ? null : checkFooterOffices(projectPath, distRoot);
  if (footerOfficesCheck === null) {
    console.log('[SKIP] no --dist-root supplied or no business lane resolved — built-output footer office evidence not checked');
    skips++;
  } else if (!footerOfficesCheck.ok) {
    console.log(`[FAIL] ${footerOfficesCheck.message}`);
    for (const v of footerOfficesCheck.files) {
      console.log(`   - ${v.office} - ${v.detail}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${footerOfficesCheck.message}`);
  }
  console.log('');

  // Summary
  console.log('================================================================');
  if (skips > 0) {
    console.log(`   ${skips} check(s) skipped (no --dist-root)`);
  }
  if (failures > 0) {
    console.log(`\n[FAILED] Architecture verification failed`);
    console.log(`   ${failures} blocking error(s), ${warnings} warning(s)`);
    console.log('\nViolations found:');
    if (!prohibitedCheck.ok) console.log('   - Prohibited centralized files exist');
    if (!inlineCheck.ok) console.log('   - Page files contain disallowed HTML (not composition-only)');
    if (!importCheck.ok) console.log('   - Page import violations (missing/shared JSON)');
    if (!reexportCheck.ok) console.log('   - Index files with bulk re-exports');
    if (!nestedPCheck.ok) console.log('   - Nested <p> with md() output (invalid HTML)');
    if (!richBlocksCheck.ok) console.log('   - RichBlocks still referenced (removed abstraction)');
    if (!runtimeScriptsCheck.ok) console.log(`   - ${runtimeScriptsCheck.message}`);
    if (!typographyCheck.ok) console.log('   - Catalogued plugin dependencies missing or unregistered for map-driven classes');
    if (!compositionCheck.ok) console.log('   - Composition map parity violations (section order/coverage mismatch)');
    if (!overflowCheck.ok) console.log('   - Overflow compliance violations (missing strategy markup)');
    if (!customFileCheck.ok) console.log('   - CUSTOM page file strategy violations (CUSTOM pages served by dynamic routes instead of dedicated files)');
    if (!layerCheck.ok) console.log('   - Unlayered CSS selectors in Tailwind v4 stylesheet (cascade layer discipline violation)');
    if (!externalFontImportCheck.ok) console.log('   - External font stylesheet @import url() found in source CSS');
    if (fontDeliveryCheck !== null && !fontDeliveryCheck.ok) console.log('   - Font delivery evidence missing or mismatched in built output');
    if (!globalCssImportCheck.ok) console.log('   - BaseLayout.astro imports global CSS incorrectly');
    if (!motionMountCheck.ok) console.log('   - Motion observer mount contract violation');
    if (!headSlotCarrierCheck.ok) console.log('   - BaseLayout.astro dropped the page-specific head slot carrier');
    if (!sitemapFinalizerCheck.ok) console.log('   - Sitemap finalizer config/helper pair is missing or stale');
    if (!siteUrlCheck.ok) console.log('   - Site URL config/helper pair is missing or stale');
    if (rasterCheck !== null && !rasterCheck.ok) console.log('   - Same-site raster URLs in built HTML are not map urls or build-emitted webp/avif');
    if (!markdownGuardCheck.ok) console.log('   - Markdown guard config/helper pair is missing or stale');
    if (footerOfficesCheck !== null && !footerOfficesCheck.ok) console.log('   - Recorded office addresses missing from built <footer>');
    console.log('\nRefer to skill specification for correction guidance.');
    return 1;
  } else {
    console.log(`\n[PASSED] Architecture verification passed`);
    if (warnings > 0) {
      console.log(`   ${warnings} warning(s) (non-blocking)`);
    }
    console.log('   Component-first architecture compliant.');
    return 0;
  }
}

if (require.main === module) {
  process.exit(main());
}

module.exports = { checkHeadSlotCarrier, checkSitemapFinalizer, checkSiteUrl, checkHelperLoading, checkRasterImages, checkFooterOffices };
