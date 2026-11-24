const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { fileURLToPath } = require('node:url');

const RECORD_FILE = '.build-origin.json';
const PUBLISHED_FILE = '.build-published.json';

// Byte-format twin of _shared/libraries/tree-hash.ts treeHashSync: files sorted
// by posix relative path, one "<relpath>\0<sha256-of-bytes>" line each, lines
// joined with "\n", sha256 of the joined string. Reimplemented inline because
// this file is copied byte-unchanged into projects and cannot import TS.
const listTreeFiles = (rootPath) =>
  fs.readdirSync(rootPath, { withFileTypes: true })
    .flatMap((entry) => {
      const absolutePath = path.join(rootPath, entry.name);
      if (entry.isDirectory()) return listTreeFiles(absolutePath);
      if (entry.isFile()) return [absolutePath];
      return [];
    })
    .sort((left, right) =>
      path.relative(rootPath, left).split(path.sep).join('/')
        .localeCompare(path.relative(rootPath, right).split(path.sep).join('/')));

const treeHash = (rootPath) =>
  crypto.createHash('sha256')
    .update(
      listTreeFiles(rootPath)
        .map((filePath) =>
          `${path.relative(rootPath, filePath).split(path.sep).join('/')}\0${crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex')}`)
        .join('\n'))
    .digest('hex');

const state = {
  site: '',
  base: '',
  format: '',
  trailing_slash: '',
  root: '',
};

const integration = {
  name: 'build-origin',
  hooks: {
    'astro:config:done': ({ config }) => {
      state.site = String(config.site);
      state.base = String(config.base);
      state.format = String(config.build.format ?? '');
      state.trailing_slash = String(config.trailingSlash ?? '');
      state.root = fileURLToPath(config.root);
    },
    'astro:build:done': ({ dir, pages }) => {
      const builtRoot = fileURLToPath(dir);
      // Hash the emitted tree before the record file lands inside it.
      const buildId = treeHash(builtRoot);
      const record = {
        site: state.site,
        base: state.base,
        format: state.format,
        trailing_slash: state.trailing_slash,
        built_root: builtRoot,
        build_id: buildId,
        built_at: new Date().toISOString(),
        routes: Array.isArray(pages) ? pages.map((p) => p.pathname).sort() : [],
      };
      const bytes = `${JSON.stringify(record)}\n`;
      fs.writeFileSync(path.join(builtRoot, RECORD_FILE), bytes, 'utf8');
      fs.writeFileSync(path.join(state.root, PUBLISHED_FILE), bytes, 'utf8');
    },
  },
};

module.exports = integration;
