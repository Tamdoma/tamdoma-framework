// Shared file-to-route projection for verifier and meta readers.
// fileRoute gives the shape-preserving route key used by meta-slice and the
// html-files readers ('x/index.html' -> '/x/', 'x.html' -> '/x.html'); fileUrl
// gives the canonical absolute URL under the build record's URL policy
// (site + base + format + trailing_slash), matching Astro's emitted pathname
// rules in core/build/util.js shouldAppendForwardSlash and generate.js
// getUrlForPath.

const fs = require('fs');
const path = require('path');

const ORIGIN_RECORD = '.build-origin.json';
const ORIGIN_REPAIR_HINT = 'see kit/README.md "Existing-site canonical repair"';

const FORMATS = Object.freeze(['file', 'directory', 'preserve']);
const SLASHES = Object.freeze(['always', 'never', 'ignore']);

function formatPolicy() {
  return { formats: FORMATS, slashes: SLASHES };
}

function stripQueryHash(value) {
  return String(value).replace(/\\/g, '/').split(/[?#]/)[0];
}

// Byte-for-byte the projection the meta-slice/html-files routeFromFile
// copies computed: index.html -> '/', nested x/index.html -> '/x/'
// (directory route, slash kept), anything else -> '/' + path unchanged.
function fileRoute(rel) {
  const relativePath = String(rel).replace(/\\/g, '/');
  if (relativePath === 'index.html') return '/';
  if (relativePath.endsWith('/index.html')) return '/' + relativePath.slice(0, -'index.html'.length);
  return '/' + relativePath;
}

function requireVocab(value, vocab, field) {
  if (typeof value !== 'string' || !vocab.includes(value)) {
    const shown = value === undefined ? '' : ' ' + JSON.stringify(value);
    throw new Error('invalid ' + field + shown);
  }
  return value;
}

// File-shape pathname first (what the emitted file implies), then the
// trailing_slash policy. 'file' format with 'never' makes a nested
// x/index.html unprojectable from shape (Astro emits that file for the
// /x/index pathname under format 'file'), so it maps to '/x/index'.
function shapePathname(clean) {
  const prefixed = '/' + clean.replace(/^\/+/, '');
  if (prefixed === '/index.html') return '/';
  if (prefixed.endsWith('/index.html')) return prefixed.slice(0, -'index.html'.length);
  if (prefixed.endsWith('.html')) return prefixed.slice(0, -'.html'.length);
  return prefixed;
}

function fileUrl(rel, policy) {
  const format = requireVocab(policy.format, FORMATS, 'format');
  const slash = requireVocab(policy.trailing_slash, SLASHES, 'trailing_slash');

  const shape = shapePathname(stripQueryHash(rel));
  let pathname = shape;
  if (shape.length > 1 && shape.endsWith('/')) {
    if (format === 'file' && slash === 'never') {
      pathname = shape + 'index';
    } else if (slash === 'never') {
      pathname = shape.slice(0, -1);
    }
  }

  let basePath = String(policy.base).trim();
  if (basePath === '') basePath = '/';
  if (!basePath.startsWith('/')) basePath = '/' + basePath;
  if (basePath.length > 1 && basePath.endsWith('/')) basePath = basePath.slice(0, -1);

  const joined = pathname === '/'
    ? (basePath === '/' || (format !== 'file' && slash === 'never') ? basePath : basePath + '/')
    : (basePath === '/' ? pathname : basePath + pathname);
  return new URL(joined, policy.site).href;
}

function malformed(detail) {
  return { error: { code: 'SITEMAP_ORIGIN_MALFORMED', detail: detail + ' -- ' + ORIGIN_REPAIR_HINT } };
}

function readUrlPolicy(distRoot) {
  const recordPath = path.join(distRoot, ORIGIN_RECORD);
  if (!fs.existsSync(recordPath)) {
    return { error: { code: 'SITEMAP_ORIGIN_MISSING', detail: recordPath + ' -- ' + ORIGIN_REPAIR_HINT } };
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(recordPath, 'utf8'));
  } catch (error) {
    return malformed(error instanceof Error ? error.message : String(error));
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return malformed('record is not an object');
  }

  const site = typeof parsed.site === 'string' ? parsed.site : '';
  if (site === '') return malformed('empty site');
  const base = typeof parsed.base === 'string' ? parsed.base : '';
  if (base === '') return malformed('empty base');
  let siteProtocol;
  try {
    siteProtocol = new URL(site).protocol;
  } catch {
    return malformed('invalid site url');
  }
  if (siteProtocol !== 'http:' && siteProtocol !== 'https:') {
    return malformed('invalid site url');
  }

  if (parsed.format === undefined) return malformed('missing format');
  if (typeof parsed.format !== 'string' || !FORMATS.includes(parsed.format)) {
    return malformed('invalid format ' + JSON.stringify(parsed.format));
  }
  if (parsed.trailing_slash === undefined) return malformed('missing trailing_slash');
  if (typeof parsed.trailing_slash !== 'string' || !SLASHES.includes(parsed.trailing_slash)) {
    return malformed('invalid trailing_slash ' + JSON.stringify(parsed.trailing_slash));
  }

  return { policy: { site, base, trailing_slash: parsed.trailing_slash, format: parsed.format } };
}

// Plan keys are authored in route form ('/x/'); built files only carry
// shape. Both project through the build record's URL policy: emitted side is
// fileUrl's pathname, plan side is the authored key slash-normalized to the
// record's trailing_slash rule.
function canonicalRouteKey(pathname, policy) {
  const parsed = new URL(pathname, policy.site);
  let route = parsed.pathname;
  if (route.length > 1) {
    if (policy.trailing_slash === 'always' && !route.endsWith('/')) route += '/';
    if (policy.trailing_slash === 'never' && route.endsWith('/')) route = route.slice(0, -1);
  }
  return route;
}

function emittedRouteKey(distPath, htmlFile, policy) {
  return canonicalRouteKey(new URL(fileUrl(path.relative(distPath, htmlFile), policy)).pathname, policy);
}

module.exports = { fileRoute, fileUrl, readUrlPolicy, formatPolicy, canonicalRouteKey, emittedRouteKey };
