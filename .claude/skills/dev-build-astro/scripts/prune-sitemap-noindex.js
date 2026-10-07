#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const { finalizeSitemapOutput } = require('../kit/pattern-sitemap-finalizer.cjs');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');

const finalizerTemplatePath = path.join(__dirname, '..', 'kit', 'pattern-sitemap-finalizer.cjs');

const fixtureRoot = process.env.PRUNE_SITEMAP_NOINDEX_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'prune-sitemap-noindex');

function fixtureProject(name) {
  const source = path.join(fixtureRoot, name);
  const target = fs.mkdtempSync(path.join(os.tmpdir(), `sitemap-finalizer-${name}-`));
  fs.cpSync(source, target, { recursive: true });
  fs.copyFileSync(finalizerTemplatePath, path.join(target, 'sitemap-finalizer.cjs'));
  const asserted = assertDistRoot(target, path.join(target, 'dist'));
  assertFixture(!asserted.error, name + ': ' + (asserted.error ? asserted.error.code + ': ' + asserted.error.message : ''));
  return target;
}

function runFixture(name) {
  const projectPath = fixtureProject(name);
  const consumerFinalizer = require(path.join(projectPath, 'sitemap-finalizer.cjs'));
  return { projectPath, result: consumerFinalizer.finalizeSitemapOutput(path.join(projectPath, 'dist')) };
}

function readFixtureFile(projectPath, relativePath) {
  return fs.readFileSync(path.join(projectPath, relativePath), 'utf8');
}

function assertFixture(condition, message) {
  if (!condition) throw new Error(message);
}

function selfTest() {
  const flat = runFixture('flat-prune');
  const flatXml = readFixtureFile(flat.projectPath, 'dist/sitemap.xml');
  assertFixture(flat.result.removed === 1, 'flat-prune expected one removed URL');
  assertFixture(!flatXml.includes('/thank-you'), 'flat-prune expected thank-you removed');
  assertFixture(flatXml.includes('/contact'), 'flat-prune expected indexable contact retained');

  const noop = fixtureProject('flat-noop');
  const before = readFixtureFile(noop, 'dist/sitemap.xml');
  const noopFinalizer = require(path.join(noop, 'sitemap-finalizer.cjs'));
  const noopResult = noopFinalizer.finalizeSitemapOutput(path.join(noop, 'dist'));
  const after = readFixtureFile(noop, 'dist/sitemap.xml');
  assertFixture(noopResult.removed === 0, 'flat-noop expected zero removed URLs');
  assertFixture(before === after, 'flat-noop expected unchanged sitemap');

  const multi = runFixture('multifile-prune');
  const chunkZero = readFixtureFile(multi.projectPath, 'dist/sitemap-0.xml');
  const chunkOne = readFixtureFile(multi.projectPath, 'dist/sitemap-1.xml');
  const index = readFixtureFile(multi.projectPath, 'dist/sitemap-index.xml');
  assertFixture(multi.result.removed === 1, 'multifile-prune expected one removed URL');
  assertFixture(!chunkZero.includes('/thank-you'), 'multifile-prune expected thank-you removed');
  assertFixture(chunkZero.includes('/about'), 'multifile-prune expected about retained');
  assertFixture(chunkOne.includes('/contact'), 'multifile-prune expected contact retained');
  assertFixture(index.includes('sitemap-0.xml') && index.includes('sitemap-1.xml'), 'multifile-prune expected chunk index retained');

  const collapse = runFixture('multifile-collapse');
  const collapsedFlat = readFixtureFile(collapse.projectPath, 'dist/sitemap.xml');
  assertFixture(collapse.result.removed === 1, 'multifile-collapse expected one removed URL');
  assertFixture(!fs.existsSync(path.join(collapse.projectPath, 'dist', 'sitemap-index.xml')), 'multifile-collapse expected sitemap-index removed');
  assertFixture(!fs.existsSync(path.join(collapse.projectPath, 'dist', 'sitemap-1.xml')), 'multifile-collapse expected remaining chunk renamed');
  assertFixture(!collapsedFlat.includes('/thank-you'), 'multifile-collapse expected thank-you removed');
  assertFixture(collapsedFlat.includes('/contact'), 'multifile-collapse expected contact retained');

  const malformedHead = runFixture('malformed-head');
  const malformedHeadXml = readFixtureFile(malformedHead.projectPath, 'dist/sitemap.xml');
  assertFixture(malformedHead.result.removed === 1, 'malformed-head expected one removed URL');
  assertFixture(!malformedHeadXml.includes('/thank-you'), 'malformed-head expected attribute-order noindex route removed');

  const noNoindexIndex = runFixture('no-noindex-index-shape');
  assertFixture(noNoindexIndex.result.removed === 0, 'no-noindex-index-shape expected zero removed URLs');
  assertFixture(noNoindexIndex.result.shape === 'flat', 'no-noindex-index-shape expected flat collapse');
  assertFixture(fs.existsSync(path.join(noNoindexIndex.projectPath, 'dist', 'sitemap.xml')), 'no-noindex-index-shape expected sitemap.xml');
  assertFixture(!fs.existsSync(path.join(noNoindexIndex.projectPath, 'dist', 'sitemap-index.xml')), 'no-noindex-index-shape expected sitemap-index removed');

  const replacementTokens = runFixture('replacement-tokens');
  const replacementTokensXml = readFixtureFile(replacementTokens.projectPath, 'dist/sitemap.xml');
  assertFixture(replacementTokens.result.removed === 1, 'replacement-tokens expected one removed URL');
  assertFixture(replacementTokensXml.includes('https://example.com/$&'), 'replacement-tokens expected literal replacement tokens retained');
  assertFixture(!replacementTokensXml.includes('/thank-you'), 'replacement-tokens expected thank-you removed');

  console.log('[PASS] sitemap finalizer fixtures verified');
  return 0;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    process.exit(selfTest());
  }
  const distRootArg = parseDistRoot(args);
  if (distRootArg.error) {
    console.error(distRootArg.error.code + ': ' + distRootArg.error.message);
    process.exit(1);
  }
  const projectPath = path.resolve(args.find((a) => a !== distRootArg.distRoot && !a.startsWith('--')) || '.');
  const asserted = assertDistRoot(projectPath, distRootArg.distRoot);
  if (asserted.error) {
    console.error(asserted.error.code + ': ' + asserted.error.message);
    process.exit(1);
  }
  const result = finalizeSitemapOutput(asserted.distRoot);
  console.log(`prune-sitemap-noindex: ok (${result.removed} urls removed, ${result.shape} sitemap)`);
}
