#!/usr/bin/env node

const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { parse } = require('node-html-parser');
const { readBuiltRouteIndexability } = require('../kit/pattern-sitemap-finalizer.cjs');
const { fileRoute, fileUrl, readUrlPolicy } = require('../../_shared/libraries/file-route/index.js');
const {
  normalizePathname,
  readUrlset,
  sitemapArtifacts
} = require('./sitemap-slice');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');
const sharp = require('sharp');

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

function headUrlTags(filePath, tags) {
  const head = parse(fs.readFileSync(filePath, 'utf8')).querySelector('head');
  const values = {};
  for (const tag of tags) {
    values[tag.name] = head === null ? [] : tag.select(head);
  }
  return values;
}

function checkHeadTags(distPath, records, policy) {
  const findings = [];
  for (const record of records) {
    if (record.route === '/404') continue;
    const filePath = routeFilePath(distPath, record.route);
    if (filePath === null) continue;
    const rel = path.relative(distPath, filePath).split(path.sep).join('/');
    const noindex = record.robots_content.toLowerCase().includes('noindex');
    const tags = headUrlTags(filePath, HEAD_TAGS);
    if (noindex) {
      for (const tag of HEAD_TAGS) {
        if (tags[tag.name].length > 0) {
          findings.push(`HEAD_NOINDEX_TAGGED:${record.route}:${tag.name}`);
        }
      }
      continue;
    }

    const expected = fileUrl(rel, policy);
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

const SOCIAL_IMAGE_TAGS = [
  { name: 'og:image', select: (head) => head.querySelectorAll('meta').filter((node) => (node.getAttribute('property') || '').toLowerCase() === 'og:image').map((node) => (node.getAttribute('content') || '').trim()) },
  { name: 'twitter:image', select: (head) => head.querySelectorAll('meta').filter((node) => (node.getAttribute('name') || '').toLowerCase() === 'twitter:image').map((node) => (node.getAttribute('content') || '').trim()) }
];

const SOCIAL_MAX_BYTES = 8 * 1024 * 1024;
const SOCIAL_MIN_WIDTH = 1200;
const SOCIAL_MIN_HEIGHT = 630;

// Bytes-level checks per unique same-site URL: size ceiling first (a >8 MB
// file still decodes), then a sharp decode proves format and dimensions.
async function inspectSocialImage(distPath, base, imageUrl) {
  const pathname = new URL(imageUrl).pathname;
  if (base !== '/' && !pathname.startsWith(base + '/')) {
    return { code: 'SOCIAL_IMAGE_MISSING', detail: `expected=path under ${base}/:actual=${pathname}:fix=include ${base}/ in the image URL` };
  }
  const imagePath = path.join(distPath, pathname.slice(base === '/' ? 1 : base.length + 1));
  if (!fs.existsSync(imagePath) || !fs.statSync(imagePath).isFile()) {
    return { code: 'SOCIAL_IMAGE_MISSING', detail: 'actual=file not written to dist at this path:fix=write the image to dist at this path' };
  }
  const size = fs.statSync(imagePath).size;
  if (size > SOCIAL_MAX_BYTES) {
    return { code: 'SOCIAL_IMAGE_LARGE', detail: `expected=<=8MB:actual=${size} bytes:fix=compress the image under 8MB` };
  }
  let metadata;
  try {
    metadata = await sharp(imagePath).metadata();
  } catch {
    return { code: 'SOCIAL_IMAGE_FORMAT', detail: 'expected=jpeg|png:actual=undecodable bytes:fix=replace with a JPEG or PNG image' };
  }
  if (metadata.format !== 'jpeg' && metadata.format !== 'png') {
    return { code: 'SOCIAL_IMAGE_FORMAT', detail: `expected=jpeg|png:actual=${metadata.format === undefined ? 'undecodable bytes' : metadata.format}:fix=replace with a JPEG or PNG image` };
  }
  if (metadata.width < SOCIAL_MIN_WIDTH || metadata.height < SOCIAL_MIN_HEIGHT) {
    return { code: 'SOCIAL_IMAGE_SMALL', detail: `expected=>=1200x630:actual=${metadata.width}x${metadata.height}:fix=render the card at least 1200x630` };
  }
  return null;
}

// Every page, noindex included, carries exactly one og:image and one
// twitter:image: absolute http(s), identical, same-site, resolving to a JPEG
// or PNG under distPath of at least 1200x630 and at most 8MB. Callers exclude
// 404 when building pages.
async function checkSocialImages(distPath, pages, urlPolicy) {
  const findings = [];
  const siteHost = new URL(urlPolicy.site).host;
  const base = urlPolicy.base === '/' ? '/' : '/' + String(urlPolicy.base).replace(/^\/+|\/+$/g, '');
  const imageFindings = new Map();

  for (const page of pages) {
    const tags = headUrlTags(page.filePath, SOCIAL_IMAGE_TAGS);
    for (const tag of SOCIAL_IMAGE_TAGS) {
      const values = tags[tag.name];
      if (values.length === 0 || values[0] === '') {
        findings.push(`SOCIAL_TAG_MISSING:${page.route}:${tag.name}:fix=set ${tag.name} to an absolute same-site URL`);
      } else if (values.length > 1) {
        findings.push(`SOCIAL_TAG_DUPLICATE:${page.route}:${tag.name}:${values.length}:fix=emit exactly one ${tag.name} tag`);
      }
    }

    const og = tags['og:image'];
    const twitter = tags['twitter:image'];
    if (og.length !== 1 || twitter.length !== 1 || og[0] === '' || twitter[0] === '') continue;
    if (og[0] !== twitter[0]) {
      findings.push(`SOCIAL_TAG_MISMATCH:${page.route}:twitter:image:expected=${og[0]}:actual=${twitter[0]}:fix=point both tags at the same image URL`);
    }

    for (const tag of SOCIAL_IMAGE_TAGS) {
      const value = tags[tag.name][0];
      let parsed;
      try {
        parsed = new URL(value);
      } catch {
        parsed = null;
      }
      if (parsed === null || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) {
        findings.push(`SOCIAL_TAG_ABSOLUTE:${page.route}:${tag.name}:actual=${value}:fix=set ${tag.name} to an absolute same-site URL`);
        continue;
      }
      if (parsed.host !== siteHost) {
        findings.push(`SOCIAL_TAG_REMOTE:${page.route}:${tag.name}:actual=${value}:fix=point ${tag.name} at ${siteHost}`);
        continue;
      }
      if (!imageFindings.has(value)) {
        imageFindings.set(value, await inspectSocialImage(distPath, base, value));
      }
      const imageFinding = imageFindings.get(value);
      if (imageFinding !== null) {
        findings.push(`${imageFinding.code}:${page.route}:${tag.name}:${value}:${imageFinding.detail}`);
      }
    }
  }
  return findings;
}

function expectedPages(distPath, records, policy) {
  const routes = new Set();
  const noindex = new Set();
  const urls = new Set();
  for (const record of records) {
    const filePath = routeFilePath(distPath, record.route);
    const rel = filePath === null
      ? null
      : path.relative(distPath, filePath).split(path.sep).join('/');
    const route = normalizePathname(rel === null ? record.route : fileRoute(rel));
    if (route === '/404') continue;
    const pageUrl = fileUrl(rel === null ? record.route : rel, policy);
    const pathname = normalizePathname(new URL(pageUrl).pathname);
    if (record.robots_content.toLowerCase().includes('noindex')) {
      noindex.add(pathname);
      continue;
    }
    routes.add(pathname);
    if (rel !== null) urls.add(pageUrl);
  }
  return { routes, noindex, urls };
}

// Aggregates <loc>s across every artifact present so a split or
// duplicated-artifact build still gets its routes and URLs verified; artifact
// exclusivity and the single-chunk split are review findings, not blockers.
function collectSitemapLocs(distPath, missingDetail, blocking, review) {
  const artifacts = sitemapArtifacts(distPath);

  if (artifacts.hasFlat && (artifacts.hasIndex || artifacts.chunks.length > 0)) {
    review.push('SITEMAP_MULTIPLE_ARTIFACTS:flat sitemap.xml must be the only sitemap artifact');
  }
  if (!artifacts.hasFlat && artifacts.hasIndex && artifacts.chunks.length === 1) {
    review.push(`SITEMAP_UNNECESSARILY_SPLIT:${artifacts.chunks[0]}`);
  }
  if (!artifacts.hasFlat && (!artifacts.hasIndex || artifacts.chunks.length === 0)) {
    blocking.push(`SITEMAP_MISSING:${missingDetail}`);
    return null;
  }

  const locs = [];
  if (artifacts.hasFlat) {
    locs.push(...readUrlset(artifacts.flatPath, blocking));
  }
  for (const chunk of artifacts.chunks) {
    locs.push(...readUrlset(path.join(distPath, chunk), blocking));
  }
  return locs;
}

async function verifyDist(distPath) {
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

  const blocking = [];
  const review = [];
  const policyResult = readUrlPolicy(distPath);
  if (policyResult.error) {
    const finding = `${policyResult.error.code}:${policyResult.error.detail}`;
    console.error(finding);
    console.log('sitemap-shape: 1 findings');
    return 1;
  }
  const policy = policyResult.policy;
  const pages = expectedPages(distPath, records, policy);
  const locs = collectSitemapLocs(distPath, distPath, blocking, review);

  if (locs !== null) {
    blocking.push(...findLocProblems(locs, pages.routes, pages.noindex, pages.urls));
  }

  blocking.push(...checkHeadTags(distPath, records, policy));

  // noindex pages keep their HEAD rules and still carry social image tags;
  // only 404 is exempt.
  const socialPages = [];
  for (const record of records) {
    if (record.route === '/404') continue;
    const filePath = routeFilePath(distPath, record.route);
    if (filePath === null) continue;
    const rel = path.relative(distPath, filePath).split(path.sep).join('/');
    socialPages.push({ filePath, rel, route: record.route, noindex: record.robots_content.toLowerCase().includes('noindex') });
  }
  blocking.push(...await checkSocialImages(distPath, socialPages, { site: policy.site, base: policy.base }));

  for (const finding of [...blocking, ...review]) {
    console.error(finding);
  }
  if (blocking.length > 0) {
    console.log(`sitemap-shape: ${blocking.length + review.length} findings`);
    return 1;
  }
  if (review.length > 0) {
    console.log(`sitemap-shape: ok (${review.length} review findings)`);
    return 0;
  }

  console.log('sitemap-shape: ok');
  return 0;
}

async function expectStatus(name, projectPath, expectedStatus, expectedFinding) {
  const errors = [];
  const originalError = console.error;
  console.error = (message) => {
    errors.push(String(message));
    originalError(message);
  };

  const status = await verifyDist(path.join(projectPath, 'dist'));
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

// social-oversize copies its fixture to a temp dir and writes the over-8MB
// og-image.jpg there, so the repo carries no multi-megabyte binary. Random
// noise at JPEG quality 100 barely compresses, so 3600x2400 lands near 12 MB.
async function oversizeSocialFixture(sourceDir) {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sitemap-social-oversize-'));
  fs.cpSync(sourceDir, tempRoot, { recursive: true });
  const width = 3600;
  const height = 2400;
  const imagePath = path.join(tempRoot, 'dist', 'og-image.jpg');
  await sharp(crypto.randomBytes(width * height * 3), { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 100, progressive: false })
    .toFile(imagePath);
  const size = fs.statSync(imagePath).size;
  if (size <= SOCIAL_MAX_BYTES) {
    throw new Error(`SOCIAL_OVERSIZE_FIXTURE_TOO_SMALL: ${imagePath} is ${size} bytes, expected over ${SOCIAL_MAX_BYTES}`);
  }
  return tempRoot;
}

async function selfTest() {
  const fixtureRoot = process.env.SITEMAP_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'sitemap');
  const oversizeRoot = await oversizeSocialFixture(path.join(fixtureRoot, 'social-oversize'));
  const cases = [
    ['pass', path.join(fixtureRoot, 'pass'), 0],
    ['base-file-pass', path.join(fixtureRoot, 'base-file-pass'), 0],
    ['base-directory-pass', path.join(fixtureRoot, 'base-directory-pass'), 0],
    ['base-noindex-listed', path.join(fixtureRoot, 'base-noindex-listed'), 1, 'SITEMAP_NOINDEX_LISTED'],
    ['missing', path.join(fixtureRoot, 'missing'), 1, 'sitemap-finalize: MISSING_DIST'],
    ['empty', path.join(fixtureRoot, 'empty'), 1, 'sitemap-finalize: EMPTY_DIST'],
    ['unnecessarily-split', path.join(fixtureRoot, 'unnecessarily-split'), 0, 'SITEMAP_UNNECESSARILY_SPLIT'],
    ['multiple-artifacts-review', path.join(fixtureRoot, 'multiple-artifacts-review'), 0, 'SITEMAP_MULTIPLE_ARTIFACTS'],
    ['directory-format-pass', path.join(fixtureRoot, 'directory-format-pass'), 0],
    ['directory-format-dirty-loc', path.join(fixtureRoot, 'directory-format-dirty-loc'), 1, 'SITEMAP_DIRTY_LOC'],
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
    ['social-missing-tag', path.join(fixtureRoot, 'social-missing-tag'), 1, 'SOCIAL_TAG_MISSING'],
    ['social-empty-tag', path.join(fixtureRoot, 'social-empty-tag'), 1, 'SOCIAL_TAG_MISSING'],
    ['social-duplicate-tag', path.join(fixtureRoot, 'social-duplicate-tag'), 1, 'SOCIAL_TAG_DUPLICATE'],
    ['social-relative-url', path.join(fixtureRoot, 'social-relative-url'), 1, 'SOCIAL_TAG_ABSOLUTE'],
    ['social-protocol-relative', path.join(fixtureRoot, 'social-protocol-relative'), 1, 'SOCIAL_TAG_ABSOLUTE'],
    ['social-mismatch', path.join(fixtureRoot, 'social-mismatch'), 1, 'SOCIAL_TAG_MISMATCH'],
    ['social-remote-host', path.join(fixtureRoot, 'social-remote-host'), 1, 'SOCIAL_TAG_REMOTE'],
    ['social-missing-file', path.join(fixtureRoot, 'social-missing-file'), 1, 'SOCIAL_IMAGE_MISSING'],
    ['social-webp-bytes', path.join(fixtureRoot, 'social-webp-bytes'), 1, 'SOCIAL_IMAGE_FORMAT'],
    ['social-svg', path.join(fixtureRoot, 'social-svg'), 1, 'SOCIAL_IMAGE_FORMAT'],
    ['social-undersize', path.join(fixtureRoot, 'social-undersize'), 1, 'SOCIAL_IMAGE_SMALL'],
    ['social-oversize', oversizeRoot, 1, 'SOCIAL_IMAGE_LARGE'],
    ['social-noindex-untagged', path.join(fixtureRoot, 'social-noindex-untagged'), 1, 'SOCIAL_TAG_MISSING'],
    ['social-page-image-pass', path.join(fixtureRoot, 'social-page-image-pass'), 0],
    ['origin-missing', path.join(fixtureRoot, 'origin-missing'), 1, 'SITEMAP_ORIGIN_MISSING'],
    ['origin-malformed', path.join(fixtureRoot, 'origin-malformed'), 1, 'SITEMAP_ORIGIN_MALFORMED'],
    ['origin-missing-format', path.join(fixtureRoot, 'origin-missing-format'), 1, 'SITEMAP_ORIGIN_MALFORMED'],
    ['origin-bad-site', path.join(fixtureRoot, 'origin-bad-site'), 1, 'SITEMAP_ORIGIN_MALFORMED']
  ];

  let failures = 0;
  try {
    for (const [name, projectPath, expectedStatus, expectedFinding] of cases) {
      const status = await expectStatus(name, projectPath, expectedStatus, expectedFinding);
      if (status !== 0) failures += 1;
    }
  } finally {
    fs.rmSync(oversizeRoot, { recursive: true, force: true });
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

function emdashHtmlFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const filePath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...emdashHtmlFiles(filePath));
    } else if (entry.name.endsWith('.html') && entry.name !== '404.html') {
      out.push(filePath);
    }
  }
  return out;
}

function emdashPageRoute(rel) {
  const route = '/' + rel.replace(/\\/g, '/').replace(/\.html$/, '');
  if (route === '/index') return '/';
  if (route.endsWith('/index')) return route.slice(0, -'/index'.length);
  return route;
}

function emdashRobotsContent(filePath) {
  const metas = parse(fs.readFileSync(filePath, 'utf8')).querySelectorAll('meta');
  for (const meta of metas) {
    if ((meta.getAttribute('name') || '').toLowerCase() === 'robots') {
      return (meta.getAttribute('content') || '').trim();
    }
  }
  return '';
}

async function verifyEmdashDist(projectPath, distPath, pageEntryMapPath = undefined) {
  const findings = [];
  const review = [];

  if (!fs.existsSync(distPath)) {
    console.error(`SITEMAP_MISSING:${distPath}`);
    console.log('sitemap-shape: 1 findings');
    return 1;
  }

  const locs = collectSitemapLocs(distPath, path.join(distPath, 'sitemap.xml'), findings, review);

  const seenLocs = new Set();
  const pathnames = new Set();
  for (const loc of locs === null ? [] : locs) {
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
    pathnames.add(normalizePathname(parsed.pathname));
  }

  const mapPath = pageEntryMapPath || path.join(projectPath, 'page-entry-map.json');
  const pageMap = readJsonInput(mapPath, 'SITEMAP_PAGE_ENTRY_MAP_MISSING', 'SITEMAP_PAGE_ENTRY_MAP_MALFORMED', findings);
  const staticRoutesPath = path.join(projectPath, 'src', 'emdash', 'static-routes.json');
  const staticRoutesJson = readJsonInput(staticRoutesPath, 'SITEMAP_STATIC_ROUTES_MISSING', 'SITEMAP_STATIC_ROUTES_MALFORMED', findings);

  // The indexable input follows the sitemap membership contract: members are
  // the union of page-entry-map routes and static-routes rows, compared
  // slashless-normalized so /products/widget matches either form. Crawled
  // html outside membership (adapted pages like /contact, served but neither
  // entries nor static rows) contributes nothing because the sitemap omits
  // those routes by contract. A member with no crawled html (the
  // conversion-added offer the compare pass never crawls) contributes a
  // phantom record carrying its membership pathname as an indexable
  // expectation; a member with crawled html contributes its real robots
  // answer, keeping SITEMAP_NOINDEX_LISTED real.
  const slashless = (route) => (route.length > 1 && route.endsWith('/') ? route.slice(0, -1) : route);
  const memberRoutes = new Set();
  if (Array.isArray(pageMap)) {
    for (const entry of pageMap) {
      if (entry !== null && typeof entry === 'object' && typeof entry.route === 'string') {
        memberRoutes.add(slashless(entry.route));
      }
    }
  }
  if (staticRoutesJson !== undefined && staticRoutesJson !== null) {
    const staticRows = Array.isArray(staticRoutesJson) ? staticRoutesJson : staticRoutesJson.routes;
    if (Array.isArray(staticRows)) {
      for (const row of staticRows) {
        if (typeof row === 'string') memberRoutes.add(slashless(row));
      }
    }
  }
  const htmlFiles = emdashHtmlFiles(distPath);
  const records = [];
  const crawledMembers = new Set();
  for (const filePath of htmlFiles) {
    const route = slashless(emdashPageRoute(path.relative(distPath, filePath).split(path.sep).join('/')));
    if (!memberRoutes.has(route)) continue;
    crawledMembers.add(route);
    records.push({ route, robots_content: emdashRobotsContent(filePath) });
  }
  // Phantom-member robots evidence: the inventory rows in
  // .crawl-manifest.json carry the runtime's own robots answer for members
  // whose html never enters the parity snapshot. A missing or malformed
  // manifest yields no evidence here — its contract failure is recorded by
  // the manifest validation below. Rows for non-member routes (sitemap.xml,
  // the 404 probe, redirect sources) never match because membership decides
  // which members consult the map, on exact slashless route equality.
  const inventoryRobots = new Map();
  const inventoryManifestPath = path.join(distPath, '.crawl-manifest.json');
  if (fs.existsSync(inventoryManifestPath)) {
    try {
      const inventoryManifest = JSON.parse(fs.readFileSync(inventoryManifestPath, 'utf8'));
      if (Array.isArray(inventoryManifest)) {
        for (const row of inventoryManifest) {
          if (row !== null && typeof row === 'object' && typeof row.route === 'string' && typeof row.robots === 'string') {
            inventoryRobots.set(slashless(row.route), row.robots);
          }
        }
      }
    } catch {
      // No robots evidence; the manifest validation below reports it.
    }
  }
  for (const member of memberRoutes) {
    if (!crawledMembers.has(member)) records.push({ route: member, robots_content: inventoryRobots.get(member) || '' });
  }
  // The carried format/trailing_slash in dist-emdash/.build-origin.json shapes
  // the expected pathnames the same way it shapes the static branch's. The
  // comparison is pathname-only because the emdash sitemap's locs carry the
  // build's site rather than the crawl transport origin, so SITEMAP_DIRTY_LOC
  // and SITEMAP_MIXED_HOST_LOC never apply here.
  const policyResult = readUrlPolicy(distPath);
  if (policyResult.error) {
    findings.push(`${policyResult.error.code}:${policyResult.error.detail}`);
  } else if (locs !== null) {
    const pages = expectedPages(distPath, records, policyResult.policy);
    for (const pathname of pages.routes) {
      if (!pathnames.has(pathname)) findings.push(`SITEMAP_MISSING_ROUTE:${pathname}`);
    }
    for (const pathname of pathnames) {
      if (pages.routes.has(pathname)) continue;
      if (pages.noindex.has(pathname)) {
        findings.push(`SITEMAP_NOINDEX_LISTED:${pathname}`);
      } else {
        findings.push(`SITEMAP_EXTRA_ROUTE:${pathname}`);
      }
    }
  }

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

  // Social image check runs over every dist-emdash HTML page (minus 404) with
  // URL identity from the approved static origin, not the crawl transport
  // origin recorded in dist-emdash/.build-origin.json.
  const socialFiles = emdashHtmlFiles(distPath);
  if (socialFiles.length > 0) {
    const originFindings = [];
    const approvedSite = [path.join(projectPath, 'dist-static', '.build-origin.json'), path.join(projectPath, 'dist', '.build-origin.json')]
      .map((originPath) => readJsonInput(originPath, 'SITEMAP_ORIGIN_MISSING', 'SITEMAP_ORIGIN_MALFORMED', originFindings))
      .map((record) => (record && typeof record.site === 'string' && record.site !== '' ? record.site : null))
      .map((site) => {
        if (site === null) return null;
        try {
          const parsed = new URL(site);
          return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? site : null;
        } catch {
          return null;
        }
      })
      .find((site) => site !== null);
    if (approvedSite === undefined) {
      findings.push(...originFindings);
    } else {
      const emdashPages = socialFiles.map((filePath) => {
        const rel = path.relative(distPath, filePath).split(path.sep).join('/');
        return { filePath, rel, route: emdashPageRoute(rel), noindex: false };
      });
      findings.push(...await checkSocialImages(distPath, emdashPages, { site: approvedSite, base: '/' }));
    }
  }

  for (const finding of [...findings, ...review]) {
    console.error(finding);
  }
  if (findings.length > 0) {
    console.log(`sitemap-shape: ${findings.length + review.length} findings`);
    return 1;
  }
  if (review.length > 0) {
    console.log(`sitemap-shape: ok (${review.length} review findings)`);
    return 0;
  }

  console.log('sitemap-shape: ok');
  return 0;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    return selfTest();
  }

  const projectPath = path.resolve(args[0] || '.');
  const parsed = parseDistRoot(args);
  if (parsed.error) {
    console.error(`${parsed.error.code}: ${parsed.error.message}`);
    return 1;
  }
  const dist = assertDistRoot(projectPath, parsed.distRoot);
  if (dist.error) {
    console.error(`${dist.error.code}: ${dist.error.message}`);
    return 1;
  }
  if (flagValue(args, '--runtime') === 'emdash') {
    return verifyEmdashDist(projectPath, dist.distRoot, flagValue(args, '--page-entry-map'));
  }
  return verifyDist(dist.distRoot);
}

if (require.main === module) {
  main().then((code) => process.exit(code));
}

module.exports = {
  checkSocialImages,
  normalizePathname,
  verifyDist,
  verifyEmdashDist
};
