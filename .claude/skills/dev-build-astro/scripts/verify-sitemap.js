#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const {
  extractMetaSlice,
  MetaSliceDistError
} = require('../../_shared/libraries/meta-slice');

const LOC_PATTERN = /<loc>\s*([^<]+?)\s*<\/loc>/gi;
const URLSET_PATTERN = /<urlset\b[\s\S]*?<\/urlset>/gi;

function normalizePathname(pathname) {
  if (pathname === '/' || pathname === '/index.html') return '/';
  const withoutHtml = pathname.endsWith('.html') ? pathname.slice(0, -'.html'.length) : pathname;
  return withoutHtml.length > 1 && withoutHtml.endsWith('/') ? withoutHtml.slice(0, -1) : withoutHtml;
}

function expectedRoutes(records) {
  const expected = new Set();
  const noindex = new Set();

  for (const record of records) {
    const pathname = normalizePathname(record.route);
    if (pathname === '/404') continue;
    if (record.robots_content.toLowerCase().includes('noindex')) {
      noindex.add(pathname);
      continue;
    }
    expected.add(pathname);
  }

  return { expected, noindex };
}

function readUrlset(filePath, findings) {
  if (!fs.existsSync(filePath)) {
    findings.push(`SITEMAP_MISSING:${filePath}`);
    return [];
  }

  const xml = fs.readFileSync(filePath, 'utf8');
  if (xml.trim() === '') {
    findings.push(`SITEMAP_EMPTY:${filePath}`);
    return [];
  }

  const urlsets = Array.from(xml.matchAll(URLSET_PATTERN));
  if (urlsets.length !== 1) {
    findings.push(`SITEMAP_MALFORMED:${filePath}`);
    return [];
  }

  const locs = Array.from(urlsets[0][0].matchAll(LOC_PATTERN)).map((match) => match[1].trim());
  if (locs.length === 0) {
    findings.push(`SITEMAP_EMPTY_URLSET:${filePath}`);
  }

  return locs;
}

function sitemapArtifacts(distPath) {
  const names = fs.readdirSync(distPath);
  return {
    flatPath: path.join(distPath, 'sitemap.xml'),
    indexPath: path.join(distPath, 'sitemap-index.xml'),
    hasFlat: names.includes('sitemap.xml'),
    hasIndex: names.includes('sitemap-index.xml'),
    chunks: names
      .filter((name) => /^sitemap-\d+\.xml$/.test(name))
      .sort()
  };
}

function findLocProblems(locs, expected, noindex) {
  const findings = [];
  const locCounts = new Map();
  const hosts = new Set();
  const pathnames = new Set();

  for (const loc of locs) {
    locCounts.set(loc, (locCounts.get(loc) || 0) + 1);

    let parsed;
    try {
      parsed = new URL(loc);
    } catch {
      findings.push(`SITEMAP_RELATIVE_LOC:${loc}`);
      continue;
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      findings.push(`SITEMAP_RELATIVE_LOC:${loc}`);
      continue;
    }

    hosts.add(parsed.host);
    pathnames.add(normalizePathname(parsed.pathname));
  }

  for (const [loc, count] of locCounts.entries()) {
    if (count > 1) findings.push(`SITEMAP_DUPLICATE_LOC:${loc}`);
  }

  if (hosts.size > 1) {
    findings.push(`SITEMAP_MIXED_HOST_LOC:${Array.from(hosts).sort().join(',')}`);
  }

  for (const pathname of expected) {
    if (!pathnames.has(pathname)) findings.push(`SITEMAP_MISSING_ROUTE:${pathname}`);
  }

  for (const pathname of pathnames) {
    if (expected.has(pathname)) continue;
    if (noindex.has(pathname)) {
      findings.push(`SITEMAP_NOINDEX_LISTED:${pathname}`);
    } else {
      findings.push(`SITEMAP_EXTRA_ROUTE:${pathname}`);
    }
  }

  return findings;
}

function verifyDist(projectPath) {
  const distPath = path.join(projectPath, 'dist');
  let records;
  try {
    records = extractMetaSlice(distPath);
  } catch (error) {
    if (error instanceof MetaSliceDistError) {
      console.error(error.message);
      return 1;
    }
    throw error;
  }

  const findings = [];
  const artifacts = sitemapArtifacts(distPath);

  if (artifacts.hasFlat) {
    if (artifacts.hasIndex || artifacts.chunks.length > 0) {
      findings.push('SITEMAP_MULTIPLE_ARTIFACTS:flat sitemap.xml must be the only sitemap artifact');
    }

    const locs = readUrlset(artifacts.flatPath, findings);
    const { expected, noindex } = expectedRoutes(records);
    findings.push(...findLocProblems(locs, expected, noindex));
  } else if (artifacts.hasIndex && artifacts.chunks.length >= 2) {
    for (const chunk of artifacts.chunks) {
      readUrlset(path.join(distPath, chunk), findings);
    }
  } else if (artifacts.hasIndex && artifacts.chunks.length === 1) {
    findings.push(`SITEMAP_UNNECESSARILY_SPLIT:${artifacts.chunks[0]}`);
  } else {
    findings.push(`SITEMAP_MISSING:${distPath}`);
  }

  for (const finding of findings) {
    console.error(finding);
  }
  if (findings.length > 0) {
    console.log(`sitemap-shape: ${findings.length} findings`);
    return 1;
  }

  console.log('sitemap-shape: ok');
  return 0;
}

function expectStatus(name, projectPath, expectedStatus, expectedFinding) {
  const errors = [];
  const originalError = console.error;
  console.error = (message) => {
    errors.push(String(message));
    originalError(message);
  };

  const status = verifyDist(projectPath);
  console.error = originalError;

  if (status !== expectedStatus) {
    console.error(`${name} expected exit ${expectedStatus}, got ${status}`);
    return 1;
  }

  if (expectedFinding && !errors.some((message) => message.startsWith(expectedFinding))) {
    console.error(`${name} expected finding ${expectedFinding}`);
    return 1;
  }

  return 0;
}

function selfTest() {
  const fixtureRoot = path.join(__dirname, 'fixtures', 'sitemap');
  const cases = [
    ['pass', path.join(fixtureRoot, 'pass'), 0],
    ['missing', path.join(fixtureRoot, 'missing'), 1, 'MISSING_DIST'],
    ['empty', path.join(fixtureRoot, 'empty'), 1, 'EMPTY_DIST'],
    ['unnecessarily-split', path.join(fixtureRoot, 'unnecessarily-split'), 1, 'SITEMAP_UNNECESSARILY_SPLIT'],
    ['malformed', path.join(fixtureRoot, 'malformed'), 1, 'SITEMAP_MALFORMED'],
    ['missing-route', path.join(fixtureRoot, 'missing-route'), 1, 'SITEMAP_MISSING_ROUTE'],
    ['duplicate-loc', path.join(fixtureRoot, 'duplicate-loc'), 1, 'SITEMAP_DUPLICATE_LOC'],
    ['relative-loc', path.join(fixtureRoot, 'relative-loc'), 1, 'SITEMAP_RELATIVE_LOC'],
    ['mixed-host-loc', path.join(fixtureRoot, 'mixed-host-loc'), 1, 'SITEMAP_MIXED_HOST_LOC'],
    ['over-limit-multifile-pass', path.join(fixtureRoot, 'over-limit-multifile-pass'), 0],
    ['noindex-listed', path.join(fixtureRoot, 'noindex-listed'), 1, 'SITEMAP_NOINDEX_LISTED']
  ];

  for (const [name, projectPath, expectedStatus, expectedFinding] of cases) {
    const status = expectStatus(name, projectPath, expectedStatus, expectedFinding);
    if (status !== 0) return status;
  }

  console.log('[PASS] sitemap-shape fixtures verified');
  return 0;
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  process.exit(selfTest());
}

const projectPath = path.resolve(args[0] || '.');
process.exit(verifyDist(projectPath));

module.exports = {
  normalizePathname,
  verifyDist
};
