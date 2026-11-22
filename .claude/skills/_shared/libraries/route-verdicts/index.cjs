// Per-route pass reuse for the slow browser checkers (first-paint,
// lighthouse-floor, text-contrast, site capture). A route reuses its stored
// pass only when its key matches: sha256 over the route's HTML bytes, every
// non-HTML dist file (minus .build-origin.json, which carries built_at), the
// files and directories the checker depends on (its code, design inputs) and
// its settings. Anything else runs. Only passes are
// stored, so a failing route always reruns. The checker still reports on
// every route; this decides only which ones it measures again.
//
// The store lives under <project>/node_modules/.cache/route-verdicts/, which
// gate input hashing skips, so writing it voids no gate run. A missing store
// is a cold start; a format change bumps STORE_VERSION, which is part of the
// store path, so old stores are never read.

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const STORE_VERSION = 1;
const HELPER_FILE = __filename;

const sha256 = (data) => crypto.createHash('sha256').update(data).digest('hex');

function distFiles(root) {
  return fs.readdirSync(root, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name))
    .flatMap((entry) => {
      const absolute = path.join(root, entry.name);
      if (entry.isDirectory()) return distFiles(absolute);
      return entry.isFile() ? [absolute] : [];
    });
}

// Hash of every dist file a page can load besides HTML pages: CSS/JS chunks,
// fonts, media, _headers, _redirects, sitemaps, JSON maps.
function sharedOutputsHash(distRoot) {
  const hasher = crypto.createHash('sha256');
  for (const file of distFiles(distRoot)) {
    const rel = path.relative(distRoot, file).split(path.sep).join('/');
    if (rel.endsWith('.html') || rel === '.build-origin.json') continue;
    hasher.update(rel + '\0' + sha256(fs.readFileSync(file)) + '\n');
  }
  return hasher.digest('hex');
}

// A missing path hashes as missing, so creating it later changes the key.
function dependsOnHash(paths) {
  const hasher = crypto.createHash('sha256');
  for (const entry of [HELPER_FILE, ...paths].map((item) => path.resolve(item)).sort()) {
    const files = !fs.existsSync(entry) ? [] : fs.statSync(entry).isDirectory() ? distFiles(entry) : [entry];
    hasher.update(entry + (files.length === 0 ? '\0missing\n' : '\n'));
    for (const file of files) hasher.update(file + '\0' + sha256(fs.readFileSync(file)) + '\n');
  }
  return hasher.digest('hex');
}

function storePath(projectPath, checker) {
  return path.join(projectPath, 'node_modules', '.cache', 'route-verdicts', 'v' + STORE_VERSION, checker + '.json');
}

function readStore(file) {
  if (!fs.existsSync(file)) return {};
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (parsed.routes === null || typeof parsed.routes !== 'object' || Array.isArray(parsed.routes)) {
    throw new Error('ROUTE_VERDICTS_STORE_INVALID: ' + file + ' is not a version ' + STORE_VERSION + ' route-verdicts store');
  }
  return parsed.routes;
}

/**
 * Open one checker's store for the current build.
 * opts: { checker, projectPath, distRoot, dependsOn: string[] (files or directories), settings: JSON value }
 * Routes are dist-relative HTML paths ('index.html', 'ants/index.html').
 */
function openRouteVerdicts(opts) {
  const file = storePath(opts.projectPath, opts.checker);
  const previous = readStore(file);
  const base = sha256([
    sharedOutputsHash(opts.distRoot),
    dependsOnHash(opts.dependsOn),
    JSON.stringify(opts.settings)
  ].join('\n'));
  const readKey = (htmlRel) => sha256(base + '\n' + sha256(fs.readFileSync(path.join(opts.distRoot, htmlRel))));
  // A route's key is read once, before it is measured: a page rebuilt during
  // the run is stored under the bytes that were measured, so it reruns next time.
  const keys = new Map();
  const keyFor = (htmlRel) => {
    if (!keys.has(htmlRel)) keys.set(htmlRel, readKey(htmlRel));
    return keys.get(htmlRel);
  };
  // The memoized pre-measurement key reused() and pass() use; capture binds
  // its review id to this value so a key change orphans prior reviews.
  const key = keyFor;
  const next = {};
  let reusedCount = 0;
  let passedCount = 0;
  return {
    key,
    // The stored pass's data for this route at its current key, or undefined.
    reused(htmlRel) {
      const key = keyFor(htmlRel);
      const entry = previous[htmlRel];
      if (entry === undefined || entry.key !== key) return undefined;
      next[htmlRel] = entry;
      reusedCount += 1;
      return entry.data;
    },
    // Record a pass measured in this run.
    pass(htmlRel, data) {
      next[htmlRel] = { key: keyFor(htmlRel), data: data === undefined ? null : data };
      passedCount += 1;
    },
    // Write the routes reused or passed in this run; every other route
    // (failed, unmeasured or deleted) leaves the store.
    save() {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const tmp = file + '.' + process.pid + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify({ version: STORE_VERSION, checker: opts.checker, routes: next }, null, 2));
      fs.renameSync(tmp, file);
    },
    counts() {
      return { reused: reusedCount, passed: passedCount };
    }
  };
}

module.exports = { openRouteVerdicts, sharedOutputsHash, dependsOnHash, storePath };
