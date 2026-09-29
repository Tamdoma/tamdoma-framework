#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');
const { readBuiltRouteIndexability } = require('../kit/pattern-sitemap-finalizer.cjs');
const {
  expectedRoutes,
  normalizePathname,
  readUrlset,
  sitemapArtifacts
} = require('./sitemap-slice');

function findLocProblems(locs, expected, noindex, expectedUrls) {
  const findings = [];
  const locCounts = new Map();
  const hosts = new Set();
  const pathnames = new Set();
  const dirtyLocs = new Set();

  for (const loc of locs) {
    locCounts.set(loc, (locCounts.get(loc) || 0) + 1);
    if (!expectedUrls.has(loc)) dirtyLocs.add(loc);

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

  for (const loc of dirtyLocs) {
    findings.push(`SITEMAP_DIRTY_LOC:${loc}`);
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

const ORIGIN_REPAIR_HINT = 'see kit/README.md "Existing-site canonical repair"';

function readBuildOrigin(distPath) {
  const recordPath = path.join(distPath, '.build-origin.json');
  if (!fs.existsSync(recordPath)) {
    return { finding: `SITEMAP_ORIGIN_MISSING:${recordPath} -- ${ORIGIN_REPAIR_HINT}` };
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(recordPath, 'utf8'));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return { finding: `SITEMAP_ORIGIN_MALFORMED:${detail} -- ${ORIGIN_REPAIR_HINT}` };
  }

  const site = parsed && typeof parsed.site === 'string' ? parsed.site : '';
  const base = parsed && typeof parsed.base === 'string' ? parsed.base : '';
  if (site === '') {
    return { finding: `SITEMAP_ORIGIN_MALFORMED:empty site -- ${ORIGIN_REPAIR_HINT}` };
  }
  if (base === '') {
    return { finding: `SITEMAP_ORIGIN_MALFORMED:empty base -- ${ORIGIN_REPAIR_HINT}` };
  }
  let siteProtocol;
  try {
    siteProtocol = new URL(site).protocol;
  } catch {
    return { finding: `SITEMAP_ORIGIN_MALFORMED:invalid site url -- ${ORIGIN_REPAIR_HINT}` };
  }
  if (siteProtocol !== 'http:' && siteProtocol !== 'https:') {
    return { finding: `SITEMAP_ORIGIN_MALFORMED:invalid site url -- ${ORIGIN_REPAIR_HINT}` };
  }
  return { origin: { site, base } };
}

function expectedPageUrl(relPath, site, base) {
  let basePath = base.trim();
  if (basePath === '') basePath = '/';
  if (!basePath.startsWith('/')) basePath = '/' + basePath;
  if (basePath.length > 1 && basePath.endsWith('/')) basePath = basePath.slice(0, -1);

  const pseudo = basePath === '/' ? '/' + relPath : basePath + '/' + relPath;
  let clean;
  if (pseudo === '/index.html') {
    clean = '/';
  } else if (pseudo === basePath + '/index.html') {
    clean = basePath + '/';
  } else if (pseudo.endsWith('.html')) {
    clean = pseudo.slice(0, -'.html'.length);
  } else {
    clean = pseudo;
  }
  return new URL(clean, site).href;
}

function routeFilePath(distPath, route) {
  const candidates = route === '/'
    ? ['index.html']
    : [route.slice(1) + '.html', route.slice(1) + '/index.html'];
  for (const rel of candidates) {
    const filePath = path.join(distPath, rel);
    if (fs.existsSync(filePath)) return filePath;
  }
  return null;
}

const HEAD_TAGS = [
  { name: 'canonical', select: (head) => head.querySelectorAll('link').filter((node) => (node.getAttribute('rel') || '').toLowerCase() === 'canonical').map((node) => (node.getAttribute('href') || '').trim()) },
  { name: 'og:url', select: (head) => head.querySelectorAll('meta').filter((node) => (node.getAttribute('property') || '').toLowerCase() === 'og:url').map((node) => (node.getAttribute('content') || '').trim()) },
  { name: 'twitter:url', select: (head) => head.querySelectorAll('meta').filter((node) => (node.getAttribute('name') || '').toLowerCase() === 'twitter:url').map((node) => (node.getAttribute('content') || '').trim()) }
];

function headUrlTags(filePath) {
  const head = parse(fs.readFileSync(filePath, 'utf8')).querySelector('head');
  const values = {};
  for (const tag of HEAD_TAGS) {
    values[tag.name] = head === null ? [] : tag.select(head);
  }
  return values;
}

function checkHeadTags(distPath, records, origin) {
  const findings = [];
  for (const record of records) {
    if (record.route === '/404') continue;
    const filePath = routeFilePath(distPath, record.route);
    if (filePath === null) continue;
    const rel = path.relative(distPath, filePath).split(path.sep).join('/');
    const noindex = record.robots_content.toLowerCase().includes('noindex');
    const tags = headUrlTags(filePath);
    if (noindex) {
      for (const tag of HEAD_TAGS) {
        if (tags[tag.name].length > 0) {
          findings.push(`HEAD_NOINDEX_TAGGED:${record.route}:${tag.name}`);
        }
      }
      continue;
    }

    const expected = expectedPageUrl(rel, origin.site, origin.base);
    for (const tag of HEAD_TAGS) {
      const values = tags[tag.name];
      if (values.length === 0) {
        findings.push(`HEAD_TAG_MISSING:${record.route}:${tag.name}`);
      } else if (values.length > 1) {
        findings.push(`HEAD_TAG_DUPLICATE:${record.route}:${tag.name}:${values.length}`);
      } else if (values[0] !== expected) {
        findings.push(`HEAD_TAG_MISMATCH:${record.route}:${tag.name}:expected=${expected}:actual=${values[0]}`);
      }
    }
  }
  return findings;
}

function expectedPageUrls(distPath, records, origin) {
  const urls = new Set();
  for (const record of records) {
    if (record.route === '/404') continue;
    if (record.robots_content.toLowerCase().includes('noindex')) continue;
    const filePath = routeFilePath(distPath, record.route);
    if (filePath === null) continue;
    const rel = path.relative(distPath, filePath).split(path.sep).join('/');
    urls.add(expectedPageUrl(rel, origin.site, origin.base));
  }
  return urls;
}

function verifyDist(projectPath) {
  const distPath = path.join(projectPath, 'dist');
  let records;
  try {
    records = readBuiltRouteIndexability(distPath);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('sitemap-finalize:')) {
      console.error(error.message);
      return 1;
    }
    throw error;
  }

  const findings = [];
  const originResult = readBuildOrigin(distPath);
  if (originResult.finding) {
    findings.push(originResult.finding);
    console.error(originResult.finding);
    console.log(`sitemap-shape: ${findings.length} findings`);
    return 1;
  }
  const origin = originResult.origin;
  const expectedUrls = expectedPageUrls(distPath, records, origin);
  const artifacts = sitemapArtifacts(distPath);

  if (artifacts.hasFlat) {
    if (artifacts.hasIndex || artifacts.chunks.length > 0) {
      findings.push('SITEMAP_MULTIPLE_ARTIFACTS:flat sitemap.xml must be the only sitemap artifact');
    }

    const locs = readUrlset(artifacts.flatPath, findings);
    const { expected, noindex } = expectedRoutes(records);
    findings.push(...findLocProblems(locs, expected, noindex, expectedUrls));
  } else if (artifacts.hasIndex && artifacts.chunks.length >= 2) {
    const locs = [];
    for (const chunk of artifacts.chunks) {
      locs.push(...readUrlset(path.join(distPath, chunk), findings));
    }
    const { expected, noindex } = expectedRoutes(records);
    findings.push(...findLocProblems(locs, expected, noindex, expectedUrls));
  } else if (artifacts.hasIndex && artifacts.chunks.length === 1) {
    findings.push(`SITEMAP_UNNECESSARILY_SPLIT:${artifacts.chunks[0]}`);
  } else {
    findings.push(`SITEMAP_MISSING:${distPath}`);
  }

  findings.push(...checkHeadTags(distPath, records, origin));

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
    ['missing', path.join(fixtureRoot, 'missing'), 1, 'sitemap-finalize: MISSING_DIST'],
    ['empty', path.join(fixtureRoot, 'empty'), 1, 'sitemap-finalize: EMPTY_DIST'],
    ['unnecessarily-split', path.join(fixtureRoot, 'unnecessarily-split'), 1, 'SITEMAP_UNNECESSARILY_SPLIT'],
    ['malformed', path.join(fixtureRoot, 'malformed'), 1, 'SITEMAP_MALFORMED'],
    ['missing-route', path.join(fixtureRoot, 'missing-route'), 1, 'SITEMAP_MISSING_ROUTE'],
    ['duplicate-loc', path.join(fixtureRoot, 'duplicate-loc'), 1, 'SITEMAP_DUPLICATE_LOC'],
    ['relative-loc', path.join(fixtureRoot, 'relative-loc'), 1, 'SITEMAP_RELATIVE_LOC'],
    ['mixed-host-loc', path.join(fixtureRoot, 'mixed-host-loc'), 1, 'SITEMAP_MIXED_HOST_LOC'],
    ['over-limit-multifile-pass', path.join(fixtureRoot, 'over-limit-multifile-pass'), 0],
    ['noindex-listed', path.join(fixtureRoot, 'noindex-listed'), 1, 'SITEMAP_NOINDEX_LISTED'],
    ['noindex-listed-multifile', path.join(fixtureRoot, 'noindex-listed-multifile'), 1, 'SITEMAP_NOINDEX_LISTED'],
    ['head-missing-tag', path.join(fixtureRoot, 'head-missing-tag'), 1, 'HEAD_TAG_MISSING'],
    ['head-duplicate-tag', path.join(fixtureRoot, 'head-duplicate-tag'), 1, 'HEAD_TAG_DUPLICATE'],
    ['head-relative-url', path.join(fixtureRoot, 'head-relative-url'), 1, 'HEAD_TAG_MISMATCH'],
    ['head-wrong-host', path.join(fixtureRoot, 'head-wrong-host'), 1, 'HEAD_TAG_MISMATCH'],
    ['head-wrong-base', path.join(fixtureRoot, 'head-wrong-base'), 1, 'HEAD_TAG_MISMATCH'],
    ['head-query-hash', path.join(fixtureRoot, 'head-query-hash'), 1, 'HEAD_TAG_MISMATCH'],
    ['head-html-suffix', path.join(fixtureRoot, 'head-html-suffix'), 1, 'HEAD_TAG_MISMATCH'],
    ['head-tag-disagree', path.join(fixtureRoot, 'head-tag-disagree'), 1, 'HEAD_TAG_MISMATCH'],
    ['head-cross-page-canonical', path.join(fixtureRoot, 'head-cross-page-canonical'), 1, 'HEAD_TAG_MISMATCH'],
    ['head-noindex-tagged', path.join(fixtureRoot, 'head-noindex-tagged'), 1, 'HEAD_NOINDEX_TAGGED'],
    ['sitemap-dirty-loc-tags-repeat', path.join(fixtureRoot, 'sitemap-dirty-loc-tags-repeat'), 1, 'SITEMAP_DIRTY_LOC'],
    ['origin-missing', path.join(fixtureRoot, 'origin-missing'), 1, 'SITEMAP_ORIGIN_MISSING'],
    ['origin-malformed', path.join(fixtureRoot, 'origin-malformed'), 1, 'SITEMAP_ORIGIN_MALFORMED'],
    ['origin-bad-site', path.join(fixtureRoot, 'origin-bad-site'), 1, 'SITEMAP_ORIGIN_MALFORMED']
  ];

  for (const [name, projectPath, expectedStatus, expectedFinding] of cases) {
    const status = expectStatus(name, projectPath, expectedStatus, expectedFinding);
    if (status !== 0) return status;
  }

  console.log('[PASS] sitemap-shape fixtures verified');
  return 0;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    process.exit(selfTest());
  }

  const projectPath = path.resolve(args[0] || '.');
  process.exit(verifyDist(projectPath));
}

module.exports = {
  normalizePathname,
  verifyDist
};
