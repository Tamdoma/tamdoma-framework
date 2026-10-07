#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const {
  extractMetaSlice,
  MetaSliceDistError
} = require('../../_shared/libraries/meta-slice');
const { normalizePathname } = require('./sitemap-slice');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');

function parseArgs(args) {
  const parsed = {
    projectPath: null,
    intentPath: null,
    selfTest: false
  };

  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--self-test') {
      parsed.selfTest = true;
    } else if (arg === '--indexability-intent-path') {
      parsed.intentPath = args[index + 1];
      index++;
    } else if (arg === '--dist-root') {
      index++; // value read by parseDistRoot at the call site
    } else if (!arg.startsWith('--') && parsed.projectPath === null) {
      parsed.projectPath = arg;
    }
  }

  return parsed;
}

function readIntentManifest(manifestPath, findings) {
  if (!fs.existsSync(manifestPath)) {
    findings.push(`INDEXABILITY_INTENT_MISSING:${manifestPath}`);
    return null;
  }

  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (error) {
    findings.push(`INDEXABILITY_INTENT_MALFORMED:${manifestPath}:${error.message}`);
    return null;
  }

  if (manifest.schemaVersion !== 1) {
    findings.push(`INDEXABILITY_INTENT_SCHEMA_MISMATCH:${manifest.schemaVersion}`);
    return null;
  }

  if (!Array.isArray(manifest.routes)) {
    findings.push(`INDEXABILITY_INTENT_MALFORMED:${manifestPath}:routes must be an array`);
    return null;
  }

  const malformedRoute = manifest.routes.find((entry) => {
    return entry === null
      || typeof entry !== 'object'
      || typeof entry.route !== 'string'
      || typeof entry.reason !== 'string';
  });
  if (malformedRoute !== undefined) {
    findings.push(`INDEXABILITY_INTENT_MALFORMED:${manifestPath}:routes entries require route and reason strings`);
    return null;
  }

  return manifest;
}

function verifyProject(projectPath, intentRelativePath, distPath) {
  const findings = [];
  const manifestPath = path.resolve(projectPath, intentRelativePath);
  const manifest = readIntentManifest(manifestPath, findings);
  if (manifest === null) return reportFindings(findings);

  let records;
  try {
    records = extractMetaSlice(distPath);
  } catch (error) {
    if (error instanceof MetaSliceDistError) {
      findings.push(error.message);
      return reportFindings(findings);
    }
    throw error;
  }

  const byRoute = new Map(records.map((record) => [normalizePathname(record.route), record]));
  for (const entry of manifest.routes) {
    const route = normalizePathname(entry.route);
    const record = byRoute.get(route);
    if (record === undefined) {
      findings.push(`INDEXABILITY_INTENT_ROUTE_NOT_BUILT:${entry.route}`);
      continue;
    }
    if (!record.robots_content.toLowerCase().includes('noindex')) {
      findings.push(`ARCHETYPE_NOINDEX_MISSING:${entry.route}`);
    }
  }

  return reportFindings(findings);
}

function reportFindings(findings) {
  for (const finding of findings) {
    console.error(finding);
  }
  if (findings.length > 0) {
    console.log(`archetype-intent: ${findings.length} findings`);
    return 1;
  }
  console.log('archetype-intent: ok');
  return 0;
}

function expectStatus(name, projectPath, expectedStatus, expectedFinding) {
  const errors = [];
  const originalError = console.error;
  console.error = (message) => {
    errors.push(String(message));
    originalError(message);
  };

  const status = verifyProject(projectPath, '.indexability-intent.json', path.join(projectPath, 'dist'));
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

function selfTest() {
  const fixtureRoot = process.env.ARCHETYPE_INTENT_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'archetype-intent');
  const cases = [
    ['pass', path.join(fixtureRoot, 'pass'), 0],
    ['missing-manifest', path.join(fixtureRoot, 'missing-manifest'), 1, 'INDEXABILITY_INTENT_MISSING'],
    ['schema-mismatch', path.join(fixtureRoot, 'schema-mismatch'), 1, 'INDEXABILITY_INTENT_SCHEMA_MISMATCH'],
    ['route-not-built', path.join(fixtureRoot, 'route-not-built'), 1, 'INDEXABILITY_INTENT_ROUTE_NOT_BUILT'],
    ['noindex-missing', path.join(fixtureRoot, 'noindex-missing'), 1, 'ARCHETYPE_NOINDEX_MISSING']
  ];

  let failures = 0;
  for (const [name, projectPath, expectedStatus, expectedFinding] of cases) {
    const status = expectStatus(name, projectPath, expectedStatus, expectedFinding);
    if (status !== 0) failures += 1;
  }
  if (failures > 0) return 1;

  console.log('[PASS] archetype-intent fixtures verified');
  return 0;
}

const parsed = parseArgs(process.argv.slice(2));
if (parsed.selfTest) {
  process.exit(selfTest());
}

const flag = parseDistRoot(process.argv.slice(2));
if (flag.error) {
  console.error(`${flag.error.code}: ${flag.error.message}`);
  process.exit(1);
}

if (parsed.projectPath === null || parsed.intentPath === null || parsed.intentPath === undefined) {
  console.error('Usage: verify-archetype-intent.js <project-path> --indexability-intent-path <path>');
  process.exit(1);
}

const projectPath = path.resolve(parsed.projectPath);
const dist = assertDistRoot(projectPath, flag.distRoot);
if (dist.error) {
  console.error(`${dist.error.code}: ${dist.error.message}`);
  process.exit(1);
}

process.exit(verifyProject(projectPath, parsed.intentPath, dist.distRoot));

module.exports = {
  verifyProject
};
