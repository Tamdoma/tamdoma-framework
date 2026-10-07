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
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');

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

function verifyDist(distPath) {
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

  const status = verifyDist(path.join(projectPath, 'dist'));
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
  const fixtureRoot = process.env.SITEMAP_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'sitemap');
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

  let failures = 0;
  for (const [name, projectPath, expectedStatus, expectedFinding] of cases) {
    const status = expectStatus(name, projectPath, expectedStatus, expectedFinding);
    if (status !== 0) failures += 1;
  }
  if (failures > 0) return 1;

  console.log('[PASS] sitemap-shape fixtures verified');
  return 0;
}

function flagValue(args, flag) {
  const flagIndex = args.indexOf(flag);
  if (flagIndex < 0) return undefined;
  const value = args[flagIndex + 1];
  if (typeof value !== 'string' || value === '' || value.startsWith('--')) return undefined;
  return value;
}

function readJsonInput(filePath, missingCode, malformedCode, findings) {
  if (!fs.existsSync(filePath)) {
    findings.push(`${missingCode}:${filePath}`);
    return undefined;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    findings.push(`${malformedCode}:${filePath}:${detail}`);
    return undefined;
  }
}

function manifestRoute(entry) {
  if (entry === null || typeof entry !== 'object') return null;
  if (typeof entry.route === 'string' && entry.route !== '') return entry.route;
  if (typeof entry.path === 'string' && entry.path !== '') return entry.path;
  if (typeof entry.url === 'string' && entry.url !== '') {
    try {
      return new URL(entry.url).pathname;
    } catch {
      return null;
    }
  }
  return null;
}

function manifestStatus(entry) {
  if (entry === null || typeof entry !== 'object') return null;
  if (typeof entry.status === 'number') return entry.status;
  if (typeof entry.statusCode === 'number') return entry.statusCode;
  return null;
}

function verifyEmdashDist(projectPath, distPath, pageEntryMapPath = undefined) {
  const findings = [];

  if (!fs.existsSync(distPath)) {
    console.error(`SITEMAP_MISSING:${distPath}`);
    console.log('sitemap-shape: 1 findings');
    return 1;
  }

  const artifacts = sitemapArtifacts(distPath);
  let locs = [];
  if (!artifacts.hasFlat) {
    findings.push(`SITEMAP_MISSING:${artifacts.flatPath}`);
  } else {
    if (artifacts.hasIndex || artifacts.chunks.length > 0) {
      findings.push('SITEMAP_MULTIPLE_ARTIFACTS:flat sitemap.xml must be the only sitemap artifact');
    }
    locs = readUrlset(artifacts.flatPath, findings);
  }

  const seenLocs = new Set();
  const pathnames = [];
  for (const loc of locs) {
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
    if (seenLocs.has(loc)) {
      findings.push(`SITEMAP_DUPLICATE_LOC:${loc}`);
    } else {
      seenLocs.add(loc);
    }
    pathnames.push(normalizePathname(parsed.pathname));
  }

  const mapPath = pageEntryMapPath || path.join(projectPath, 'page-entry-map.json');
  const pageMap = readJsonInput(mapPath, 'SITEMAP_PAGE_ENTRY_MAP_MISSING', 'SITEMAP_PAGE_ENTRY_MAP_MALFORMED', findings);
  const staticRoutesPath = path.join(projectPath, 'src', 'emdash', 'static-routes.json');
  const staticRoutesJson = readJsonInput(staticRoutesPath, 'SITEMAP_STATIC_ROUTES_MISSING', 'SITEMAP_STATIC_ROUTES_MALFORMED', findings);

  if (pageMap !== undefined && staticRoutesJson !== undefined) {
    if (!Array.isArray(pageMap)) {
      findings.push(`SITEMAP_PAGE_ENTRY_MAP_MALFORMED:${mapPath}:expected an array of entries`);
    } else {
      const staticRoutes = Array.isArray(staticRoutesJson) ? staticRoutesJson : staticRoutesJson.routes;
      if (!Array.isArray(staticRoutes) || staticRoutes.some((route) => typeof route !== 'string')) {
        findings.push(`SITEMAP_STATIC_ROUTES_MALFORMED:${staticRoutesPath}:expected {routes: string[]}`);
      } else {
        const malformedEntry = pageMap.find((entry) => (
          entry === null || typeof entry !== 'object' || typeof entry.route !== 'string' || typeof entry.collection !== 'string'
        ));
        if (malformedEntry !== undefined) {
          findings.push(`SITEMAP_PAGE_ENTRY_MAP_MALFORMED:${mapPath}:entries require route and collection strings`);
        } else {
          const expectedByBucket = new Map();
          const routeBucket = new Map();
          for (const entry of pageMap) {
            const route = normalizePathname(entry.route);
            if (!expectedByBucket.has(entry.collection)) expectedByBucket.set(entry.collection, new Set());
            expectedByBucket.get(entry.collection).add(route);
            routeBucket.set(route, entry.collection);
          }
          const staticExclusive = new Set();
          for (const route of staticRoutes) {
            const normalized = normalizePathname(route);
            if (!routeBucket.has(normalized)) {
              staticExclusive.add(normalized);
              routeBucket.set(normalized, 'static');
            }
          }
          expectedByBucket.set('static', staticExclusive);

          const actualByBucket = new Map();
          for (const pathname of pathnames) {
            const bucket = routeBucket.get(pathname);
            if (bucket === undefined) {
              findings.push(`SITEMAP_EXTRA_ROUTE:${pathname}`);
            } else {
              actualByBucket.set(bucket, (actualByBucket.get(bucket) || 0) + 1);
            }
          }
          const locSet = new Set(pathnames);
          for (const [bucket, expectedRoutes] of expectedByBucket) {
            const actual = actualByBucket.get(bucket) || 0;
            if (actual !== expectedRoutes.size) {
              const missing = Array.from(expectedRoutes).sort().find((route) => !locSet.has(route));
              findings.push(`SITEMAP_COLLECTION_COUNT_MISMATCH:${bucket}:expected=${expectedRoutes.size}:actual=${actual}${missing ? `:missing=${missing}` : ''}`);
            }
          }
        }
      }
    }
  }

  const manifestPath = path.join(distPath, '.crawl-manifest.json');
  const manifest = readJsonInput(manifestPath, 'SITEMAP_CRAWL_MANIFEST_MISSING', 'SITEMAP_CRAWL_MANIFEST_MALFORMED', findings);
  if (manifest !== undefined) {
    if (!Array.isArray(manifest)) {
      findings.push(`SITEMAP_CRAWL_MANIFEST_MALFORMED:${manifestPath}:expected an array of entries`);
    } else {
      for (const entry of manifest) {
        const route = manifestRoute(entry);
        if (route === null || !/^\/sitemap-.+\.xml$/.test(route)) continue;
        const status = manifestStatus(entry);
        if (status !== 404) {
          findings.push(`SITEMAP_COLLECTION_ROUTE_SERVED:${route}:status=${status === null ? 'unknown' : status}`);
        }
      }
    }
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

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    process.exit(selfTest());
  }

  const projectPath = path.resolve(args[0] || '.');
  const parsed = parseDistRoot(args);
  if (parsed.error) {
    console.error(`${parsed.error.code}: ${parsed.error.message}`);
    process.exit(1);
  }
  const dist = assertDistRoot(projectPath, parsed.distRoot);
  if (dist.error) {
    console.error(`${dist.error.code}: ${dist.error.message}`);
    process.exit(1);
  }
  if (flagValue(args, '--runtime') === 'emdash') {
    process.exit(verifyEmdashDist(projectPath, dist.distRoot, flagValue(args, '--page-entry-map')));
  }
  process.exit(verifyDist(dist.distRoot));
}

module.exports = {
  normalizePathname,
  verifyDist,
  verifyEmdashDist
};
