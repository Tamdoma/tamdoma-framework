const path = require('path');

const DEFAULT_DIST_DIR = 'dist';

function parseDistDirName(argv) {
  const flagIndex = argv.indexOf('--dist-dir');
  if (flagIndex < 0) return DEFAULT_DIST_DIR;
  const value = argv[flagIndex + 1];
  if (typeof value !== 'string' || value === '' || value.startsWith('--')) return DEFAULT_DIST_DIR;
  return value;
}

function resolveDistDir(argv, projectPath) {
  const dir = Array.isArray(argv) ? parseDistDirName(argv) : (typeof argv === 'string' && argv !== '' ? argv : DEFAULT_DIST_DIR);
  return path.join(projectPath, dir);
}

module.exports = {
  DEFAULT_DIST_DIR,
  parseDistDirName,
  resolveDistDir
};
