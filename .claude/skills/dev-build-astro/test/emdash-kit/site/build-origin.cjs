const fs = require('node:fs');
const path = require('node:path');
const { fileURLToPath } = require('node:url');

const RECORD_FILE = '.build-origin.json';

const state = {
  site: '',
  base: '',
};

const integration = {
  name: 'build-origin',
  hooks: {
    'astro:config:done': ({ config }) => {
      state.site = String(config.site);
      state.base = String(config.base);
    },
    'astro:build:done': ({ dir }) => {
      const record = { site: state.site, base: state.base };
      fs.writeFileSync(path.join(fileURLToPath(dir), RECORD_FILE), `${JSON.stringify(record)}\n`, 'utf8');
    },
  },
};

module.exports = integration;
