const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');
const { walkFilesCached: walkFiles } = require('../walk-files.js');

// Check 29: same-site raster URLs in built HTML (BLOCKING)
//
// Every <img src>, <img srcset> and <picture><source srcset> URL in
// dist/**/*.html that resolves — after stripping query/hash and the
// build-origin `base` — to a same-site raster file (png, jpg, jpeg, webp,
// avif, gif) passes only when it is (a) a `url` or `candidates[].url` of a
// published site-media-map.json in the bound set, or (b) a build-emitted
// file: no file at the same path under public/, and format webp or avif.
// SVG and remote URLs are outside the rule. The bound set is
// dist/site-media-map.json plus, when --offer-slug binds, the built copy of
// the offer map at dist/offers/<slug>/site-media-map.json; a bound run reads
// both maps, an unbound run never honors the offer map.
const RASTER_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif']);
const EMITTED_EXTENSIONS = new Set(['.webp', '.avif']);
const MAP_FILENAME = 'site-media-map.json';
const FIX = 'Fix: render through OptimizedImage/Astro Image or the site-media pipeline.';

// Resolves ref against the page route so relative and root-relative authored
// URLs share one comparison path; query/hash die in the parse. Returns the
// site pathname, or null for remote and unparsable refs.
function sameSitePath(ref, routePathname, site) {
  let url;
  try {
    url = new URL(ref, new URL(routePathname, site));
  } catch {
    return null;
  }
  if (url.origin !== site.origin) return null;
  return url.pathname;
}

function normalizeBase(origin) {
  let base = typeof origin === 'object' && origin !== null && typeof origin.base === 'string'
    ? origin.base
    : '/';
  if (!base.startsWith('/')) base = '/' + base;
  if (!base.endsWith('/')) base += '/';
  return base;
}

// A URL under the build's non-root base maps onto its site-root-relative
// form; URLs outside the base prefix pass through unchanged.
function stripBase(pathname, base) {
  if (base !== '/' && pathname.startsWith(base)) {
    return '/' + pathname.slice(base.length);
  }
  return pathname;
}

// Map urls are site-root-relative destinations; strip any query/hash the
// authored side already lost in URL parsing so both compare equal.
function mapPathname(url) {
  return url.split(/[?#]/, 1)[0];
}

function loadMapUrls(mapPath) {
  if (!fs.existsSync(mapPath)) return { urls: new Set(), error: null };
  let map;
  try {
    map = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
  } catch (error) {
    return { urls: new Set(), error: `${mapPath}: ${error.message}` };
  }
  const urls = new Set();
  for (const entry of Object.values(map.entries || {})) {
    if (entry && typeof entry.url === 'string') urls.add(mapPathname(entry.url));
    for (const candidate of (entry && Array.isArray(entry.candidates) ? entry.candidates : [])) {
      if (candidate && typeof candidate.url === 'string') urls.add(mapPathname(candidate.url));
    }
  }
  return { urls, error: null };
}

function srcsetUrls(attr) {
  return (attr || '').split(',')
    .map((part) => part.trim().split(/\s+/)[0])
    .filter((url) => url !== '');
}

function routeFor(distRoot, htmlPath) {
  const rel = path.relative(distRoot, htmlPath).split(path.sep).join('/');
  return '/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '');
}

function lineOf(content, needle) {
  const index = content.indexOf(needle);
  if (index < 0) return 1;
  return content.slice(0, index).split('\n').length;
}

function checkRasterImages(projectPath, distRoot, options) {
  const offerSlug = options && options.offerSlug;
  const mapPaths = [path.join(distRoot, MAP_FILENAME)];
  if (offerSlug) {
    mapPaths.push(path.join(distRoot, 'offers', offerSlug, MAP_FILENAME));
  }
  const mapUrls = new Set();
  const files = [];
  for (const mapPath of mapPaths) {
    const loaded = loadMapUrls(mapPath);
    if (loaded.error !== null) {
      files.push({
        file: path.relative(projectPath, mapPath),
        line: 1,
        detail: `RASTER_MAP_UNREADABLE: ${loaded.error}. ${FIX}`,
      });
      continue;
    }
    for (const url of loaded.urls) mapUrls.add(url);
  }

  let origin = null;
  try {
    origin = JSON.parse(fs.readFileSync(path.join(distRoot, '.build-origin.json'), 'utf8'));
  } catch { /* dist-dir's own assertion names a missing record */ }
  const base = normalizeBase(origin);
  const site = new URL(origin.site);
  const publicRoot = path.join(path.resolve(projectPath), 'public');

  for (const htmlPath of walkFiles(distRoot, '.html')) {
    const rel = path.relative(distRoot, htmlPath).split(path.sep).join('/');
    const route = routeFor(distRoot, htmlPath);
    const content = fs.readFileSync(htmlPath, 'utf8');
    const root = parse(content);
    const refs = [];
    for (const img of root.querySelectorAll('img')) {
      const src = img.getAttribute('src');
      if (src) refs.push(src);
      refs.push(...srcsetUrls(img.getAttribute('srcset')));
    }
    for (const source of root.querySelectorAll('picture source')) {
      refs.push(...srcsetUrls(source.getAttribute('srcset')));
    }
    const seen = new Set();
    for (const ref of refs) {
      const pathname = sameSitePath(ref, route, site);
      if (pathname === null) continue;
      const sitePath = decodeURIComponent(stripBase(pathname, base));
      if (seen.has(sitePath)) continue;
      seen.add(sitePath);
      const ext = path.posix.extname(sitePath).toLowerCase();
      if (!RASTER_EXTENSIONS.has(ext)) continue;
      if (mapUrls.has(sitePath)) continue;
      const line = lineOf(content, ref);
      if (fs.existsSync(path.join(publicRoot, sitePath))) {
        files.push({
          file: rel,
          line,
          detail: `RASTER_IMAGE_PUBLIC_UNMAPPED: ${route} ${ref} — resolves to a public/ raster absent from the bound site-media-map.json. ${FIX}`,
        });
        continue;
      }
      if (!EMITTED_EXTENSIONS.has(ext) || !fs.existsSync(path.join(distRoot, sitePath))) {
        files.push({
          file: rel,
          line,
          detail: `RASTER_IMAGE_EMITTED_UNMAPPED: ${route} ${ref} — no site-media-map entry and not a build-emitted webp/avif present in dist. ${FIX}`,
        });
      }
    }
  }

  const ok = files.length === 0;
  return {
    ok,
    files,
    message: ok
      ? 'Same-site raster URLs in built HTML are published map urls or build-emitted webp/avif'
      : `Same-site raster URL violations found: ${files.length}`,
  };
}

module.exports = { checkRasterImages };
