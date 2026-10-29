#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');
const { fileRoute } = require('../../_shared/libraries/file-route/index.js');

// D4 normalization, mirrored from _shared/libraries/page-map: consumer projects
// cannot import framework code.
function normalizeRoute(route) {
  let normalized = route.trim().toLowerCase();
  if (!normalized.startsWith('/')) normalized = `/${normalized}`;
  if (normalized.endsWith('.html')) normalized = normalized.slice(0, -'.html'.length);
  normalized = normalized.replace(/(^|\/)index$/, '');
  if (normalized.length > 1 && normalized.endsWith('/')) normalized = normalized.slice(0, -1);
  return normalized === '' ? '/' : normalized;
}

function walkHtmlFiles(inputPath) {
  if (!fs.existsSync(inputPath)) return [];
  const stat = fs.statSync(inputPath);
  if (stat.isFile()) return inputPath.endsWith('.html') ? [inputPath] : [];

  const files = [];
  for (const entry of fs.readdirSync(inputPath, { withFileTypes: true })) {
    const fullPath = `${inputPath}/${entry.name}`;
    if (entry.isDirectory()) files.push(...walkHtmlFiles(fullPath));
    if (entry.isFile() && fullPath.endsWith('.html')) files.push(fullPath);
  }
  return files;
}

function routeFromFile(distPath, htmlFile) {
  return fileRoute(path.relative(distPath, htmlFile));
}

function validateEntries(map) {
  if (!Array.isArray(map)) {
    return ['PAGE_MAP_SHAPE_MISMATCH:root: expected an array of entries'];
  }

  const findings = [];
  map.forEach((entry, index) => {
    const where = `entry[${index}]`;
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      findings.push(`PAGE_MAP_SHAPE_MISMATCH:${where}: expected an object`);
      return;
    }
    if (typeof entry.route !== 'string' || entry.route.length === 0) {
      findings.push(`PAGE_MAP_SHAPE_MISMATCH:${where}.route: expected a non-empty string`);
    }
    if (entry.data_file !== null && typeof entry.data_file !== 'string') {
      findings.push(`PAGE_MAP_SHAPE_MISMATCH:${where}.data_file: expected a string or null`);
    }
    if (entry.template !== null && typeof entry.template !== 'string') {
      findings.push(`PAGE_MAP_SHAPE_MISMATCH:${where}.template: expected a string or null`);
    }
    if (!Array.isArray(entry.sources) || entry.sources.some((source) => typeof source !== 'string')) {
      findings.push(`PAGE_MAP_SHAPE_MISMATCH:${where}.sources: expected a string array`);
    }
  });
  return findings;
}

function dataRouteFindings(projectPath, map) {
  const findings = [];
  for (const entry of map) {
    if (entry.data_file === null) continue;
    const dataPath = path.join(projectPath, entry.data_file);
    let data;
    try {
      data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    } catch (error) {
      findings.push(`PAGE_MAP_SHAPE_MISMATCH:${entry.data_file}: ${error.message}`);
      continue;
    }
    if (data !== null && typeof data === 'object' && typeof data.route === 'string') {
      if (normalizeRoute(data.route) !== normalizeRoute(entry.route)) {
        findings.push(`PAGE_MAP_DATA_ROUTE_MISMATCH:${entry.data_file}`);
      }
    }
  }
  return findings;
}

function verifyDist(projectPath, distPath) {
  const mapPath = path.join(projectPath, '.page-map.json');
  if (!fs.existsSync(mapPath)) {
    console.error(`PAGE_MAP_MISSING:${mapPath}`);
    return 1;
  }

  let map;
  try {
    map = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
  } catch (error) {
    console.error(`PAGE_MAP_SHAPE_MISMATCH:${mapPath}: ${error.message}`);
    return 1;
  }

  const findings = validateEntries(map);
  if (findings.length === 0) {
    const distRoutes = new Set(walkHtmlFiles(distPath).map((file) => normalizeRoute(routeFromFile(distPath, file))));
    const entryRoutes = new Set(map.map((entry) => normalizeRoute(entry.route)));

    for (const route of Array.from(distRoutes).sort()) {
      if (!entryRoutes.has(route)) findings.push(`PAGE_MAP_MISSING_ROUTE:${route}`);
    }
    for (const route of Array.from(entryRoutes).sort()) {
      if (!distRoutes.has(route)) findings.push(`PAGE_MAP_EXTRA_ROUTE:${route}`);
    }

    findings.push(...dataRouteFindings(projectPath, map));
  }

  for (const finding of findings) {
    console.error(finding);
  }
  if (findings.length > 0) {
    console.log(`page-map: ${findings.length} findings`);
    return 1;
  }

  console.log('page-map: ok');
  return 0;
}

function writeFixtureFile(root, relativePath, content) {
  const filePath = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
}

function fixtureProject(name, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `page-map-${name}-`));
  for (const [relativePath, content] of Object.entries(files)) {
    writeFixtureFile(root, relativePath, content);
  }
  return root;
}

function expectStatus(name, projectPath, expectedStatus, expectedFinding) {
  const errors = [];
  const originalError = console.error;
  console.error = (message) => {
    errors.push(String(message));
    originalError(message);
  };

  const status = verifyDist(projectPath, path.join(projectPath, 'dist'));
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

const PASS_MAP = JSON.stringify([
  { route: '/', unit_id: 'index', data_file: null, template: 'src/layouts/BaseLayout.astro', sources: ['src/layouts/BaseLayout.astro', 'src/pages/index.astro'] },
  { route: '/about', unit_id: null, data_file: 'src/data/about.json', template: 'src/layouts/BaseLayout.astro', sources: ['src/data/about.json', 'src/layouts/BaseLayout.astro', 'src/pages/about.astro'] }
]);

const PASS_FILES = {
  'dist/index.html': '<html></html>',
  'dist/about/index.html': '<html></html>',
  '.page-map.json': PASS_MAP,
  'src/data/about.json': JSON.stringify({ route: '/about', title: 'About' })
};

function selfTest() {
  const cases = [
    ['pass', { ...PASS_FILES }, 0],
    ['pass-no-route-field', {
      ...PASS_FILES,
      'src/data/about.json': JSON.stringify({ title: 'About' })
    }, 0],
    ['missing', { 'dist/index.html': '<html></html>' }, 1, 'PAGE_MAP_MISSING'],
    ['malformed', { ...PASS_FILES, '.page-map.json': 'not json' }, 1, 'PAGE_MAP_SHAPE_MISMATCH'],
    ['bad-entry-shape', {
      ...PASS_FILES,
      '.page-map.json': JSON.stringify([{ route: 5, data_file: null, template: null, sources: [] }])
    }, 1, 'PAGE_MAP_SHAPE_MISMATCH'],
    ['missing-unit-id', {
      ...PASS_FILES,
      '.page-map.json': JSON.stringify([
        { route: '/', data_file: null, template: 'src/layouts/BaseLayout.astro', sources: ['src/pages/index.astro'] },
        { route: '/about', unit_id: null, data_file: 'src/data/about.json', template: 'src/layouts/BaseLayout.astro', sources: ['src/data/about.json', 'src/layouts/BaseLayout.astro', 'src/pages/about.astro'] }
      ])
    }, 1, 'PAGE_MAP_SHAPE_MISMATCH'],
    ['bad-unit-id-type', {
      ...PASS_FILES,
      '.page-map.json': JSON.stringify([
        { route: '/', unit_id: 42, data_file: null, template: 'src/layouts/BaseLayout.astro', sources: ['src/pages/index.astro'] },
        { route: '/about', unit_id: null, data_file: 'src/data/about.json', template: 'src/layouts/BaseLayout.astro', sources: ['src/data/about.json', 'src/layouts/BaseLayout.astro', 'src/pages/about.astro'] }
      ])
    }, 1, 'PAGE_MAP_SHAPE_MISMATCH'],
    ['empty-route', {
      ...PASS_FILES,
      '.page-map.json': JSON.stringify([{ route: '', data_file: null, template: null, sources: [] }])
    }, 1, 'PAGE_MAP_SHAPE_MISMATCH'],
    ['missing-route', {
      ...PASS_FILES,
      '.page-map.json': JSON.stringify([
        { route: '/', unit_id: null, data_file: null, template: null, sources: [] }
      ])
    }, 1, 'PAGE_MAP_MISSING_ROUTE:/about'],
    ['extra-route', {
      'dist/index.html': '<html></html>',
      '.page-map.json': PASS_MAP,
      'src/data/about.json': JSON.stringify({})
    }, 1, 'PAGE_MAP_EXTRA_ROUTE:/about'],
    ['data-route-mismatch', {
      ...PASS_FILES,
      'src/data/about.json': JSON.stringify({ route: '/other' })
    }, 1, 'PAGE_MAP_DATA_ROUTE_MISMATCH:src/data/about.json'],
    ['data-unparseable', {
      ...PASS_FILES,
      'src/data/about.json': 'not json'
    }, 1, 'PAGE_MAP_SHAPE_MISMATCH']
  ];

  const seedBreak = new Set((process.env.PAGE_MAP_SEED_BREAK || '').split(',').filter(Boolean));
  let failures = 0;
  for (const [name, files, expectedStatus, expectedFinding] of cases) {
    const status = seedBreak.has(name) ? (expectedStatus === 0 ? 1 : 0) : expectedStatus;
    const projectPath = fixtureProject(name, files);
    try {
      const result = expectStatus(name, projectPath, status, expectedFinding);
      if (result !== 0) failures += 1;
    } finally {
      fs.rmSync(projectPath, { recursive: true, force: true });
    }
  }
  if (failures > 0) return 1;

  console.log('[PASS] page-map fixtures verified');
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
  process.exit(verifyDist(projectPath, dist.distRoot));
}

module.exports = {
  normalizeRoute,
  verifyDist
};
