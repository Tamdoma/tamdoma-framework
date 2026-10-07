const fs = require('node:fs');
const path = require('path');

const DIST_ROOT_CODES = Object.freeze([
  'DIST_ROOT_MISSING',
  'DIST_ROOT_LEGACY_FLAG',
  'DIST_ROOT_NOT_FOUND',
  'DIST_ROOT_NOT_DIRECTORY',
  'DIST_ROOT_EMPTY',
  'DIST_ROOT_FOREIGN_BUILD'
]);

const BUILD_ORIGIN_FILE = '.build-origin.json';
const BUILD_PUBLISHED_FILE = '.build-published.json';

function fail(code, message) {
  return { error: { code, message } };
}

function parseDistRoot(argv) {
  if (argv.includes('--dist-dir')) {
    return fail('DIST_ROOT_LEGACY_FLAG', '--dist-dir is not accepted; pass --dist-root <abs-path>');
  }
  const flagIndex = argv.indexOf('--dist-root');
  if (flagIndex < 0) {
    return fail('DIST_ROOT_MISSING', 'no --dist-root supplied');
  }
  const value = argv[flagIndex + 1];
  if (typeof value !== 'string' || value === '' || value.startsWith('--')) {
    return fail('DIST_ROOT_MISSING', '--dist-root has no path value');
  }
  return { distRoot: value };
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function readPublishedBuild(projectPath) {
  return readJson(path.join(path.resolve(projectPath), BUILD_PUBLISHED_FILE));
}

function hasAnyFile(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isFile()) return true;
    if (entry.isDirectory() && hasAnyFile(path.join(dir, entry.name))) return true;
  }
  return false;
}

function assertDistRoot(projectPath, distRoot) {
  const resolved = path.resolve(distRoot);
  if (!fs.existsSync(resolved)) {
    return fail('DIST_ROOT_NOT_FOUND', resolved + ' does not exist');
  }
  if (!fs.statSync(resolved).isDirectory()) {
    return fail('DIST_ROOT_NOT_DIRECTORY', resolved + ' is not a directory');
  }
  if (!hasAnyFile(resolved)) {
    return fail('DIST_ROOT_EMPTY', resolved + ' contains no files');
  }

  const origin = readJson(path.join(resolved, BUILD_ORIGIN_FILE));
  const published = readPublishedBuild(projectPath);
  const expected = published ? published.build_id : 'no published build';
  const actual = origin ? origin.build_id : 'no build record';
  if (expected === 'no published build' || actual === 'no build record' || expected !== actual) {
    return fail('DIST_ROOT_FOREIGN_BUILD', resolved + ' expected build_id ' + expected + ', found ' + actual);
  }
  return { distRoot: resolved };
}

module.exports = {
  parseDistRoot,
  assertDistRoot,
  readPublishedBuild,
  DIST_ROOT_CODES
};
