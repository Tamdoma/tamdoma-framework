#!/usr/bin/env node

// Test double for the real lighthouse CLI (lighthouse-floor-gate criterion 4).
// Parses the same flag surface the gate passes, writes a synthetic report to
// --output-path so the gate reads real JSON, and records the page URL arg into
// a caller-chosen file so the suite can prove which pages were measured.

const fs = require('node:fs');
const path = require('node:path');

const args = process.argv.slice(2);
const outIndex = args.indexOf('--output-path');
const outPath = outIndex >= 0 ? args[outIndex + 1] : null;
const url = args.find((arg) => arg.startsWith('http://') || arg.startsWith('https://')) || '';

const record = {
  lighthouseVersion: '12.8.2',
  finalUrl: url,
  environment: {
    hostUserAgent: 'Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/153.0.0.0',
  },
  configSettings: { throttlingMethod: 'simulate', formFactor: 'mobile' },
  categories: { performance: { score: 0.99 } },
  audits: {
    'largest-contentful-paint': { numericValue: 1000 },
    'render-blocking-resources': { details: { items: [] } },
  },
};

if (outPath === null) {
  console.error('stub-lighthouse: no --output-path');
  process.exit(1);
}
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(record));

const logPath = process.env.LIGHTHOUSE_STUB_LOG;
if (typeof logPath === 'string' && logPath !== '') {
  fs.appendFileSync(logPath, url + '\n');
}
