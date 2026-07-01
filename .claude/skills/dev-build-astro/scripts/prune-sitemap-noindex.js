#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const { extractMetaSlice } = require('../../_shared/libraries/meta-slice');
const {
  LOC_PATTERN,
  expectedRoutes,
  normalizePathname,
  sitemapArtifacts
} = require('./sitemap-slice');

const URL_ENTRY_PATTERN = /<url\b[\s\S]*?<\/url>/gi;
const SITEMAP_ENTRY_PATTERN = /<sitemap\b[\s\S]*?<\/sitemap>/gi;

function locToNormalizedPathname(loc) {
  if (!URL.canParse(loc)) return null;
  return normalizePathname(new URL(loc).pathname);
}

function urlBlockPathname(urlBlock) {
  const match = /<loc>\s*([^<]+?)\s*<\/loc>/i.exec(urlBlock);
  if (match === null) return null;
  return locToNormalizedPathname(match[1].trim());
}

function replaceContainerEntries(xml, containerName, entryPattern, keptEntries) {
  const containerPattern = new RegExp(`(<${containerName}\\b[^>]*>)([\\s\\S]*)(<\\/${containerName}>)`, 'i');
  const container = containerPattern.exec(xml);
  if (container === null) throw new Error(`SITEMAP_MALFORMED: missing ${containerName}`);
  const nextBody = keptEntries.length === 0 ? '' : `\n${keptEntries.join('\n')}\n`;
  return xml.replace(container[0], () => `${container[1]}${nextBody}${container[3]}`);
}

function pruneUrlsetFile(filePath, noindexRoutes) {
  const xml = fs.readFileSync(filePath, 'utf8');
  const urlsets = xml.match(/<urlset\b[\s\S]*?<\/urlset>/gi) || [];
  if (urlsets.length !== 1) throw new Error(`SITEMAP_MALFORMED:${filePath}`);

  const entries = urlsets[0].match(URL_ENTRY_PATTERN) || [];
  const keptEntries = entries.filter((entry) => {
    const pathname = urlBlockPathname(entry);
    return pathname === null || !noindexRoutes.has(pathname);
  });

  if (keptEntries.length === entries.length) {
    return { removed: 0, remaining: entries.length };
  }

  if (keptEntries.length === 0) {
    return { removed: entries.length, remaining: 0 };
  }

  fs.writeFileSync(filePath, replaceContainerEntries(xml, 'urlset', URL_ENTRY_PATTERN, keptEntries), 'utf8');
  return { removed: entries.length - keptEntries.length, remaining: keptEntries.length };
}

function sitemapBlockChunkName(block) {
  LOC_PATTERN.lastIndex = 0;
  const match = LOC_PATTERN.exec(block);
  LOC_PATTERN.lastIndex = 0;
  if (match === null) return null;
  const loc = match[1].trim();
  if (URL.canParse(loc)) return path.posix.basename(new URL(loc).pathname);
  return path.posix.basename(loc);
}

function pruneSitemapIndex(indexPath, removedChunks) {
  const xml = fs.readFileSync(indexPath, 'utf8');
  const entries = xml.match(SITEMAP_ENTRY_PATTERN) || [];
  const keptEntries = entries.filter((entry) => {
    const chunkName = sitemapBlockChunkName(entry);
    return chunkName === null || !removedChunks.has(chunkName);
  });
  if (keptEntries.length === entries.length) return 0;
  if (keptEntries.length === 0) throw new Error(`SITEMAP_EMPTY_INDEX:${indexPath}`);
  fs.writeFileSync(indexPath, replaceContainerEntries(xml, 'sitemapindex', SITEMAP_ENTRY_PATTERN, keptEntries), 'utf8');
  return entries.length - keptEntries.length;
}

function pruneProject(projectPath) {
  const distPath = path.join(projectPath, 'dist');
  const { noindex } = expectedRoutes(extractMetaSlice(distPath));
  if (noindex.size === 0) {
    console.log('prune-sitemap-noindex: ok (no noindex routes)');
    return { removed: 0 };
  }

  const artifacts = sitemapArtifacts(distPath);
  if (artifacts.hasFlat) {
    const result = pruneUrlsetFile(artifacts.flatPath, noindex);
    if (result.remaining === 0) throw new Error(`SITEMAP_EMPTY_URLSET:${artifacts.flatPath}`);
    console.log(`prune-sitemap-noindex: ok (${result.removed} urls removed)`);
    return { removed: result.removed };
  }

  if (!artifacts.hasIndex || artifacts.chunks.length === 0) {
    throw new Error(`SITEMAP_MISSING:${distPath}`);
  }

  let removed = 0;
  const removedChunks = new Set();
  const remainingChunks = [];
  for (const chunk of artifacts.chunks) {
    const chunkPath = path.join(distPath, chunk);
    const result = pruneUrlsetFile(chunkPath, noindex);
    removed += result.removed;
    if (result.remaining === 0) {
      fs.rmSync(chunkPath);
      removedChunks.add(chunk);
    } else {
      remainingChunks.push(chunk);
    }
  }

  if (remainingChunks.length === 0) {
    throw new Error(`SITEMAP_EMPTY_INDEX:${artifacts.indexPath}`);
  }

  if (remainingChunks.length === 1) {
    fs.renameSync(path.join(distPath, remainingChunks[0]), path.join(distPath, 'sitemap.xml'));
    fs.rmSync(artifacts.indexPath);
    console.log(`prune-sitemap-noindex: ok (${removed} urls removed, collapsed to flat sitemap)`);
    return { removed };
  }

  const removedIndexEntries = pruneSitemapIndex(artifacts.indexPath, removedChunks);
  console.log(`prune-sitemap-noindex: ok (${removed} urls removed, ${removedIndexEntries} chunks removed)`);
  return { removed };
}

function fixtureProject(name) {
  const source = path.join(__dirname, 'fixtures', 'prune-sitemap-noindex', name);
  const target = fs.mkdtempSync(path.join(os.tmpdir(), `prune-sitemap-${name}-`));
  fs.cpSync(source, target, { recursive: true });
  return target;
}

function readFixtureFile(projectPath, relativePath) {
  return fs.readFileSync(path.join(projectPath, relativePath), 'utf8');
}

function assertFixture(condition, message) {
  if (!condition) throw new Error(message);
}

function selfTest() {
  const flat = fixtureProject('flat-prune');
  const flatResult = pruneProject(flat);
  const flatXml = readFixtureFile(flat, 'dist/sitemap.xml');
  assertFixture(flatResult.removed === 1, 'flat-prune expected one removed URL');
  assertFixture(!flatXml.includes('/thank-you'), 'flat-prune expected thank-you removed');
  assertFixture(flatXml.includes('/contact'), 'flat-prune expected indexable contact retained');

  const noop = fixtureProject('flat-noop');
  const before = readFixtureFile(noop, 'dist/sitemap.xml');
  const noopResult = pruneProject(noop);
  const after = readFixtureFile(noop, 'dist/sitemap.xml');
  assertFixture(noopResult.removed === 0, 'flat-noop expected zero removed URLs');
  assertFixture(before === after, 'flat-noop expected unchanged sitemap');

  const multi = fixtureProject('multifile-prune');
  const multiResult = pruneProject(multi);
  const chunkZero = readFixtureFile(multi, 'dist/sitemap-0.xml');
  const chunkOne = readFixtureFile(multi, 'dist/sitemap-1.xml');
  const index = readFixtureFile(multi, 'dist/sitemap-index.xml');
  assertFixture(multiResult.removed === 1, 'multifile-prune expected one removed URL');
  assertFixture(!chunkZero.includes('/thank-you'), 'multifile-prune expected thank-you removed');
  assertFixture(chunkZero.includes('/about'), 'multifile-prune expected about retained');
  assertFixture(chunkOne.includes('/contact'), 'multifile-prune expected contact retained');
  assertFixture(index.includes('sitemap-0.xml') && index.includes('sitemap-1.xml'), 'multifile-prune expected chunk index retained');

  const collapse = fixtureProject('multifile-collapse');
  const collapseResult = pruneProject(collapse);
  const collapsedFlat = readFixtureFile(collapse, 'dist/sitemap.xml');
  assertFixture(collapseResult.removed === 1, 'multifile-collapse expected one removed URL');
  assertFixture(!fs.existsSync(path.join(collapse, 'dist', 'sitemap-index.xml')), 'multifile-collapse expected sitemap-index removed');
  assertFixture(!fs.existsSync(path.join(collapse, 'dist', 'sitemap-1.xml')), 'multifile-collapse expected remaining chunk renamed');
  assertFixture(!collapsedFlat.includes('/thank-you'), 'multifile-collapse expected thank-you removed');
  assertFixture(collapsedFlat.includes('/contact'), 'multifile-collapse expected contact retained');

  console.log('[PASS] prune-sitemap-noindex fixtures verified');
  return 0;
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  process.exit(selfTest());
}

process.exit(pruneProject(path.resolve(args[0] || '.')).removed >= 0 ? 0 : 1);

module.exports = {
  pruneProject
};
