#!/usr/bin/env node

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  ASSET_BASE_ATTRIBUTE,
  ASSET_BASE_SENTINEL,
  inspectDist,
  inspectHtml,
  renderViolation,
  runPrefixedServeCheck,
  transformDist,
} = require('./lib/mockup-prefix/index.js');

const FIXTURES_PATH = process.env.MOCKUP_PREFIX_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'mockup-prefix');

function copyFixture(name) {
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mockup-prefix-'));
  const distPath = path.join(temporaryRoot, 'dist');
  fs.cpSync(path.join(FIXTURES_PATH, name, 'dist'), distPath, { recursive: true });
  return { temporaryRoot, distPath };
}

async function verifyExpectedFailure(name, expectedCode) {
  const inspection = await inspectDist(path.join(FIXTURES_PATH, name, 'dist'));
  assert(
    inspection.violations.some((violation) => violation.code === expectedCode),
    `${name} should emit ${expectedCode}`,
  );
}

async function verifyCarrierFailure(name, reasonFragment) {
  const inspection = await inspectDist(path.join(FIXTURES_PATH, name, 'dist'));
  const violation = inspection.violations.find((candidate) => (
    candidate.code === 'MOCKUP_ASSET_BASE_CARRIER'
  ));
  assert(violation, `${name} should emit MOCKUP_ASSET_BASE_CARRIER`);
  assert(violation.reason.includes(reasonFragment), `${name} should report ${reasonFragment}`);
}

async function verifyScriptDetection() {
  const inspection = await inspectDist(path.join(FIXTURES_PATH, 'script-root-absolute', 'dist'));
  const violations = inspection.violations.filter((violation) => (
    violation.code === 'MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF'
  ));
  const references = violations.map((violation) => violation.ref);
  assert(references.includes('/inline-image.jpg'));
  assert(references.includes('/images/'));
  assert(references.includes('/templates/'));
  assert(references.includes('/static-template.jpg'));
  assert(references.includes('/gallery-one.jpg'));
  assert(references.includes('/gallery-two.jpg'));
  assert(references.includes('/bundle-image.jpg'));
  assert(references.includes(' / '));
  assert(!references.includes('/inert-json.jpg'));
  assert(!references.includes('/inert-import.js'));
  assert(violations.some((violation) => violation.file.endsWith('#inline-script-2')));
  assert(violations.some((violation) => violation.file.endsWith('#inline-script-4')));
  assert(violations.some((violation) => violation.file === 'assets/app.js'));
  assert(!violations.some((violation) => violation.file.endsWith('#inline-script-5')));
  assert(violations.every((violation) => /^\d+:\d+$/.test(violation.location)));
  const rendered = violations[0];
  assert.strictEqual(
    renderViolation(rendered),
    `${rendered.code}:${rendered.file}:${rendered.location}:${rendered.ref}`,
  );
  const parseInspection = await inspectDist(path.join(FIXTURES_PATH, 'script-parse-error', 'dist'));
  const parseViolation = parseInspection.violations.find((violation) => (
    violation.code === 'MOCKUP_SCRIPT_PARSE_ERROR'
  ));
  assert.strictEqual(
    renderViolation(parseViolation),
    `${parseViolation.code}:${parseViolation.file}:${parseViolation.location}`,
  );
  assert.deepStrictEqual(
    (await inspectDist(path.join(FIXTURES_PATH, 'script-safe', 'dist'))).violations,
    [],
  );
}

async function verifyHelperTemplate() {
  const helperPath = path.join(__dirname, '..', 'kit', 'pattern-asset-base.js');
  const helperSource = fs.readFileSync(helperPath, 'utf8');
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mockup-prefix-helper-'));
  const helperDistPath = path.join(temporaryRoot, 'dist');
  try {
    fs.mkdirSync(path.join(helperDistPath, 'assets'), { recursive: true });
    fs.writeFileSync(
      path.join(helperDistPath, 'index.html'),
      '<!doctype html><html lang="en" data-asset-base="./"><body></body></html>',
    );
    fs.writeFileSync(path.join(helperDistPath, 'assets', 'asset-base.js'), helperSource);
    assert.deepStrictEqual((await inspectDist(helperDistPath)).violations, []);
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }

  const moduleUrl = `data:text/javascript;base64,${Buffer.from(helperSource).toString('base64')}`;
  const helper = await import(moduleUrl);
  const previousDocument = globalThis.document;
  try {
    globalThis.document = {
      documentElement: { dataset: { assetBase: '../../' } },
      location: {
        href: 'https://example.com/client/services/base/',
        origin: 'https://example.com',
      },
      baseURI: 'https://example.com/client/services/base/assets/',
    };
    const transformedInspection = await inspectDist(
      path.join(FIXTURES_PATH, 'transform-contract', 'dist'),
    );
    const helperUrl = new URL(helper.assetUrl('assets/logo.svg'));
    assert.strictEqual(helperUrl.pathname, '/client/assets/logo.svg');
    assert(transformedInspection.fileSet.has(helperUrl.pathname.slice('/client/'.length)));
    assert.strictEqual(helper.assetUrl('assets/logo.svg'), helperUrl.href);

    globalThis.document.documentElement.dataset = {};
    assert.strictEqual(helper.assetUrl('assets/logo.svg'), 'https://example.com/assets/logo.svg');
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
}

async function verifyEscapedRootFailure() {
  const inspection = await inspectDist(path.join(FIXTURES_PATH, 'escaped-root-absolute', 'dist'));
  const rootReferences = inspection.violations
    .filter((violation) => violation.code === 'MOCKUP_ROOT_ABSOLUTE_REF')
    .map((violation) => violation.ref);
  assert(rootReferences.includes('\\/assets/logo.svg'));
  assert(rootReferences.includes('\\2f assets/logo.svg'));
}

async function verifyEscapedRootProjection() {
  const { temporaryRoot, distPath } = copyFixture('escaped-root-absolute');
  try {
    const stylesheetPath = path.join(distPath, 'assets', 'site.css');
    const backslash = String.fromCharCode(92);
    const crlfHexReference = `${backslash}2f\r\nassets/logo.svg`;
    const continuedReference = `${backslash}\n/assets/logo.svg`;
    fs.appendFileSync(
      stylesheetPath,
      `\n.crlf { background-image: url("${crlfHexReference}"); }`
        + `\n.continued { background-image: url("${continuedReference}"); }\n`,
    );
    await transformDist(distPath);
    const stylesheet = fs.readFileSync(stylesheetPath, 'utf8');
    assert(stylesheet.includes('.crlf { background-image: url("logo.svg"); }'));
    assert(stylesheet.includes('.continued { background-image: url("logo.svg"); }'));
    assert.deepStrictEqual((await inspectDist(distPath)).violations, []);
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
}

async function verifyEscapedSkippedReferences() {
  const { temporaryRoot, distPath } = copyFixture('escaped-skipped');
  try {
    const stylesheetPath = path.join(distPath, 'assets', 'site.css');
    const fixtureStylesheet = fs.readFileSync(stylesheetPath, 'utf8');
    const lfHexEscape = '\\68\nttps://example.com/crlf.svg';
    const crlfHexEscape = '\\68\r\nttps://example.com/crlf.svg';
    const crlfStylesheet = fixtureStylesheet
      .replace(crlfHexEscape, lfHexEscape)
      .replace(lfHexEscape, crlfHexEscape);
    assert(crlfStylesheet.includes(crlfHexEscape));
    fs.writeFileSync(stylesheetPath, crlfStylesheet);
    const originalStylesheet = fs.readFileSync(stylesheetPath, 'utf8');
    assert.deepStrictEqual(
      (await inspectDist(distPath)).violations.map((violation) => violation.code),
      ['MOCKUP_ASSET_BASE_CARRIER'],
    );
    await transformDist(distPath);
    assert.strictEqual(fs.readFileSync(stylesheetPath, 'utf8'), originalStylesheet);
    assert.deepStrictEqual((await inspectDist(distPath)).violations, []);
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
}

async function verifyInvalidCssScalar() {
  const { temporaryRoot, distPath } = copyFixture('unresolved');
  try {
    const before = await inspectDist(distPath);
    const invalidReferences = before.violations
      .filter((violation) => ['\\0', '\\D800', '\\110000'].includes(violation.ref))
      .map((violation) => violation.ref);
    assert.deepStrictEqual(invalidReferences, ['\\0', '\\D800', '\\110000']);
    await transformDist(distPath);
    const after = await inspectDist(distPath);
    assert.deepStrictEqual(
      after.violations
        .filter((violation) => ['\\0', '\\D800', '\\110000'].includes(violation.ref))
        .map((violation) => violation.ref),
      invalidReferences,
    );
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
}

let selfTestFailures = 0;
async function record(name, scenario) {
  try {
    await scenario();
    console.log(`[PASS] ${name}`);
  } catch (error) {
    selfTestFailures += 1;
    console.error(`[FAIL] ${name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function runSelfTest() {
  await record('layout-template-contract', async () => {
  const layoutTemplate = fs.readFileSync(
    path.join(__dirname, '..', 'kit', 'pattern-layout-template.astro'),
    'utf8',
  );
  assert(layoutTemplate.includes("const mockupBuild = process.env.MOCKUP_BUILD === 'true';"));
  assert(!layoutTemplate.includes('astro:transitions'));
  assert(!layoutTemplate.includes('<ViewTransitions'));
  assert(!layoutTemplate.includes('<ClientRouter'));
  assert(!layoutTemplate.includes('enableViewTransitions'));
  assert(!layoutTemplate.includes('astro:page-load'));
  assert(layoutTemplate.includes("document.addEventListener('DOMContentLoaded'"));
  assert(layoutTemplate.includes("window.addEventListener('pageshow'"));
  assert(layoutTemplate.includes("window.addEventListener('pagehide'"));
  assert(!layoutTemplate.includes("document.addEventListener('pageshow'"));
  assert(!layoutTemplate.includes("document.addEventListener('pagehide'"));
  assert(layoutTemplate.includes(
    `data-asset-base={mockupBuild ? '${ASSET_BASE_SENTINEL}' : undefined}`,
  ));
  });

  await record('kit-lifecycle-window', async () => {
  const kitDir = path.join(__dirname, '..', 'kit');
  const countListeners = (text, target, event) => {
    const pattern = new RegExp(target + "\\.addEventListener\\(['\"]" + event + "['\"]", 'g');
    return (text.match(pattern) || []).length;
  };
  const expectations = [
    [path.join(kitDir, 'pattern-layout-template.astro'), { pageshow: 'window', pagehide: 'window' }],
    [path.join(kitDir, 'emdash', 'pattern-emdash-layout.astro'), { pageshow: 'window', pagehide: 'window' }],
    [path.join(kitDir, 'typed-header-template.astro'), { pageshow: 'window', pagehide: null }],
  ];
  for (const [file, events] of expectations) {
    const text = fs.readFileSync(file, 'utf8');
    assert(
      countListeners(text, 'document', 'DOMContentLoaded') === 1,
      `${file} must keep DOMContentLoaded on document`,
    );
    for (const event of ['pageshow', 'pagehide']) {
      const expected = events[event];
      if (expected === 'window') {
        assert(
          countListeners(text, 'window', event) === 1 && countListeners(text, 'document', event) === 0,
          `${file} must bind ${event} exactly once on window, never on document`,
        );
      } else {
        assert(
          countListeners(text, 'window', event) === 0 && countListeners(text, 'document', event) === 0,
          `${file} must not bind ${event}`,
        );
      }
    }
  }
  const libraries = [
    'motion-mount-guide.md',
    'astro-syntax-quickref.md',
    'view-transitions-guide.md',
    'prohibitions.md',
  ];
  for (const name of libraries) {
    const file = path.join(__dirname, '..', 'libraries', name);
    const text = fs.readFileSync(file, 'utf8');
    assert(
      !/document\.addEventListener\(['"](?:pageshow|pagehide)['"]/.test(text),
      `${name} must not teach document-bound pageshow/pagehide`,
    );
    assert(
      /window\.addEventListener\(['"]pageshow['"]/.test(text),
      `${name} must teach window-bound pageshow`,
    );
  }
  });

  await record('transform-contract', async () => {
  const { temporaryRoot, distPath } = copyFixture('transform-contract');
  try {
    const nestedPath = path.join(distPath, 'services', 'plumbing', 'index.html');
    const scriptPattern = /<script>(const scriptOwned[\s\S]*?)<\/script>/;
    const originalScriptText = fs.readFileSync(nestedPath, 'utf8').match(scriptPattern)[1];
    await transformDist(distPath);
    const nestedHtml = fs.readFileSync(nestedPath, 'utf8');
    const basedHtml = fs.readFileSync(path.join(distPath, 'services', 'base', 'index.html'), 'utf8');
    const contactHtml = fs.readFileSync(path.join(distPath, 'contact', 'index.html'), 'utf8');
    const stylesheet = fs.readFileSync(path.join(distPath, 'assets', 'site.css'), 'utf8');
    assert(nestedHtml.includes('href="../../about/?from=nav#top"'));
    assert(nestedHtml.includes('src="../../assets/logo.svg"'));
    assert(nestedHtml.includes('srcset="../../assets/logo.svg 1x, ../../assets/logo@2x.svg 2x"'));
    assert.strictEqual(nestedHtml.match(scriptPattern)[1], originalScriptText);
    assert(nestedHtml.includes('href="https://example.com/remote"'));
    assert(basedHtml.includes('<base href="../../assets/">'));
    assert(basedHtml.includes(`${ASSET_BASE_ATTRIBUTE}="../../"`));
    assert(basedHtml.includes('href="../about/"'));
    assert(basedHtml.includes('src="logo.svg"'));
    assert(contactHtml.includes('href="  ../about/  "'));
    assert(stylesheet.includes('url("bg\\ image.svg")'));
    assert(stylesheet.includes('url(logo.svg)'));
    assert(stylesheet.includes('url("logo.svg")'));
    assert(stylesheet.includes('url(\\68 ttps://example.com/a.svg)'));
    assert(stylesheet.includes('url(\\2f\\2f cdn.example.com/a.svg)'));
    assert(stylesheet.includes('url(\\64 ata:image/svg+xml,%3Csvg%3E)'));
    assert(stylesheet.includes('url(\\23 local-icon)'));
    assert(stylesheet.includes('url(\\3f theme=dark)'));
    assert(nestedHtml.includes('ping="../../ping-one/ ../../ping-two/"'));

    const transformedInspection = await inspectDist(distPath);
    assert.deepStrictEqual(transformedInspection.violations, []);
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
  });

  await record('root-absolute', () => verifyExpectedFailure('root-absolute', 'MOCKUP_ROOT_ABSOLUTE_REF'));
  await record('unresolved', () => verifyExpectedFailure('unresolved', 'MOCKUP_UNRESOLVED_REF'));
  await record('router-emitted', () => verifyExpectedFailure('router-emitted', 'MOCKUP_ROUTER_EMISSION'));
  await record('bridge-emitted', () => verifyExpectedFailure('bridge-emitted', 'MOCKUP_ROUTER_EMISSION'));
  await record('external-base', () => verifyExpectedFailure('external-base', 'MOCKUP_UNRESOLVED_REF'));
  await record('ping-non-ascii-whitespace', () => verifyExpectedFailure('ping-non-ascii-whitespace', 'MOCKUP_UNRESOLVED_REF'));
  await record('script-root-absolute', () => verifyExpectedFailure('script-root-absolute', 'MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF'));
  await record('script-parse-error', () => verifyExpectedFailure('script-parse-error', 'MOCKUP_SCRIPT_PARSE_ERROR'));
  await record('carrier-missing', () => verifyCarrierFailure('carrier-missing', 'missing'));
  await record('carrier-duplicate', () => verifyCarrierFailure('carrier-duplicate', 'duplicate'));
  await record('carrier-residual', () => verifyCarrierFailure('carrier-residual', 'residual'));
  await record('carrier-wrong', () => verifyCarrierFailure('carrier-wrong', 'wrong'));
  await record('script-detection', () => verifyScriptDetection());
  await record('helper-template', () => verifyHelperTemplate());
  await record('escaped-root-failure', () => verifyEscapedRootFailure());
  await record('escaped-root-projection', () => verifyEscapedRootProjection());
  await record('escaped-skipped-references', () => verifyEscapedSkippedReferences());
  await record('invalid-css-scalar', () => verifyInvalidCssScalar());

  await record('invalid-css', async () => {
  const invalidFixture = copyFixture('invalid-css');
  try {
    const htmlPath = path.join(invalidFixture.distPath, 'index.html');
    const originalHtml = fs.readFileSync(htmlPath, 'utf8');
    await assert.rejects(() => transformDist(invalidFixture.distPath));
    assert.strictEqual(fs.readFileSync(htmlPath, 'utf8'), originalHtml);
  } finally {
    fs.rmSync(invalidFixture.temporaryRoot, { recursive: true, force: true });
  }
  });

  await record('mockup-shim', async () => {
  const mockupHtml = fs.readFileSync(path.join(FIXTURES_PATH, 'mockup-shim', 'dist', 'index.html'), 'utf8');
  const mockupInspection = await inspectHtml(mockupHtml, 'index.html');
  assert.strictEqual(mockupInspection.routerMarkers, 0);
  assert.strictEqual(mockupInspection.bridgeMarkers, 0);
  });

  await record('production-router', async () => {
  const productionHtml = fs.readFileSync(
    path.join(FIXTURES_PATH, 'production-router', 'dist', 'index.html'),
    'utf8',
  );
  const productionInspection = await inspectHtml(productionHtml, 'index.html');
  assert(productionInspection.routerMarkers > 0);
  assert.strictEqual(productionInspection.bridgeMarkers, 0);
  });

  await record('bridge-emitted-markers', async () => {
  const bridgeHtml = fs.readFileSync(
    path.join(FIXTURES_PATH, 'bridge-emitted', 'dist', 'index.html'),
    'utf8',
  );
  const bridgeInspection = await inspectHtml(bridgeHtml, 'index.html');
  assert.strictEqual(bridgeInspection.routerMarkers, 0);
  assert(bridgeInspection.bridgeMarkers > 0);
  const modeledProduction = await inspectHtml(
    '<!doctype html><html lang="en"><head><title>Production</title></head><body></body></html>',
    'index.html',
  );
  assert.strictEqual(modeledProduction.carrierCount, 0);
  });
  console.log('Mockup script coverage: executable inline scripts and shipped .js/.mjs literals; dynamic construction without a visible root-absolute literal is out of scope; exact "/" literals are exempt.');
  console.log('Representative kit-built dist calibration: unavailable in this repository because Astro is not installed.');
  if (selfTestFailures > 0) throw new Error(`${selfTestFailures} mockup prefix self-test scenario(s) failed`);
  console.log('Mockup prefix fixtures: PASS');
}

function resolveDistPath(argument) {
  const inputPath = path.resolve(argument);
  const nestedDist = path.join(inputPath, 'dist');
  const distPath = path.basename(inputPath) === 'dist' || !fs.existsSync(nestedDist)
    ? inputPath
    : nestedDist;
  if (!fs.statSync(distPath).isDirectory()) {
    throw new Error(`Mockup dist path is not a directory: ${distPath}`);
  }
  return distPath;
}

async function main() {
  if (process.argv.includes('--self-test')) {
    if (process.argv.length !== 3) throw new Error('Usage: node verify-mockup-prefix.js --self-test');
    await runSelfTest();
    return;
  }

  const serveCheck = process.argv.includes('--serve-check');
  const positional = process.argv.slice(2).filter((argument) => argument !== '--serve-check');
  if (positional.length !== 1) {
    throw new Error('Usage: node verify-mockup-prefix.js <dist-or-project-path> [--serve-check]');
  }
  const distPath = resolveDistPath(positional[0]);
  const violations = serveCheck
    ? await runPrefixedServeCheck(distPath)
    : (await inspectDist(distPath)).violations;
  if (violations.length > 0) {
    for (const violation of violations) {
      console.error(renderViolation(violation));
      if (violation.reason) console.error(`  ${violation.reason}`);
    }
    process.exitCode = 1;
    return;
  }
  console.log(serveCheck ? 'Mockup prefixed serve check: PASS' : 'Mockup prefix verification: PASS');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
