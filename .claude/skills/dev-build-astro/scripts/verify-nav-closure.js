#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  extractMetaSlice,
  MetaSliceDistError
} = require('../../_shared/libraries/meta-slice');
const {
  expectedRoutes,
  normalizePathname
} = require('./sitemap-slice');
const {
  normalizeRouteHref,
  collectNavigationClosureHrefs,
  classifyNavigationHref,
  loadNavigationSpec
} = require('./lib/navigation');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');

function parseArgs(args) {
  const parsed = {
    projectPath: null,
    compositionMapsPath: null,
    intentPath: null,
    selfTest: false
  };

  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--self-test') {
      parsed.selfTest = true;
    } else if (arg === '--composition-maps-path') {
      parsed.compositionMapsPath = args[index + 1];
      index++;
    } else if (arg === '--navigation-closure-intent-path') {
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
    return { routes: [] };
  }

  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (error) {
    findings.push(`NAV_CLOSURE_INTENT_MALFORMED:${manifestPath}:${error.message}`);
    return null;
  }

  if (manifest.schemaVersion !== 1) {
    findings.push(`NAV_CLOSURE_INTENT_SCHEMA_MISMATCH:${manifest.schemaVersion}`);
    return null;
  }

  if (!Array.isArray(manifest.routes)) {
    findings.push(`NAV_CLOSURE_INTENT_MALFORMED:${manifestPath}:routes must be an array`);
    return null;
  }

  const malformedRoute = manifest.routes.find((entry) => {
    return entry === null
      || typeof entry !== 'object'
      || typeof entry.route !== 'string'
      || typeof entry.reason !== 'string';
  });
  if (malformedRoute !== undefined) {
    findings.push(`NAV_CLOSURE_INTENT_MALFORMED:${manifestPath}:routes entries require route and reason strings`);
    return null;
  }

  return manifest;
}

function lowerRouteSet(routes) {
  return new Set(Array.from(routes).map((route) => normalizePathname(route).toLowerCase()));
}

function internalNavigationEntries(navigationSpec) {
  return collectNavigationClosureHrefs(navigationSpec)
    .filter((entry) => classifyNavigationHref(entry.href) === 'internal')
    .map((entry) => ({
      ...entry,
      normalizedHref: normalizeRouteHref(entry.href)
    }));
}

function firstEntriesByNormalizedHref(entries) {
  const byHref = new Map();
  for (const entry of entries) {
    if (!byHref.has(entry.normalizedHref)) {
      byHref.set(entry.normalizedHref, entry);
    }
  }
  return byHref;
}

function normalizedIntentEntries(manifest) {
  return manifest.routes.map((entry) => ({
    route: normalizeRouteHref(entry.route),
    reason: entry.reason,
    originalRoute: entry.route
  }));
}

function verifyProject(projectPath, compositionMapsPath, intentRelativePath, distPath) {
  const findings = [];
  const specPath = path.join(compositionMapsPath, '_navigation-spec.json');
  if (!fs.existsSync(specPath)) {
    console.log(`nav-closure: no _navigation-spec.json at ${specPath}; closure not asserted`);
    return 0;
  }

  const specResult = loadNavigationSpec(specPath);
  if (!specResult.ok) {
    findings.push(`NAV_CLOSURE_SPEC_INVALID:${specResult.detail}`);
    return reportFindings(findings, []);
  }

  const manifestPath = path.resolve(projectPath, intentRelativePath);
  const manifest = readIntentManifest(manifestPath, findings);
  if (manifest === null) return reportFindings(findings, []);

  let records;
  try {
    records = extractMetaSlice(distPath);
  } catch (error) {
    if (error instanceof MetaSliceDistError) {
      findings.push(error.message);
      return reportFindings(findings, []);
    }
    throw error;
  }

  const routeSets = expectedRoutes(records);
  const expected = lowerRouteSet(routeSets.expected);
  const noindex = lowerRouteSet(routeSets.noindex);
  const builtTargets = new Set([...expected, ...noindex]);
  const navEntries = internalNavigationEntries(specResult.spec);
  const navByHref = firstEntriesByNormalizedHref(navEntries);
  const resident = new Set(navByHref.keys());
  const intentEntries = normalizedIntentEntries(manifest);
  const intentRoutes = new Set(intentEntries.map((entry) => entry.route));

  for (const route of expected) {
    if (!resident.has(route) && !intentRoutes.has(route)) {
      findings.push(`NAV_CLOSURE_ORPHAN_PAGE:${route}`);
    }
  }

  for (const entry of intentEntries) {
    if (!builtTargets.has(entry.route)) {
      findings.push(`NAV_CLOSURE_INTENT_STALE:${entry.originalRoute}:not-built`);
    } else if (resident.has(entry.route)) {
      findings.push(`NAV_CLOSURE_INTENT_STALE:${entry.originalRoute}:nav-resident`);
    } else if (noindex.has(entry.route)) {
      findings.push(`NAV_CLOSURE_INTENT_STALE:${entry.originalRoute}:noindex`);
    }
  }

  return reportFindings(findings, intentEntries);
}

function reportFindings(findings, intentEntries) {
  for (const finding of findings) {
    console.error(finding);
  }
  if (findings.length > 0) {
    console.log(`nav-closure: ${findings.length} findings`);
    return 1;
  }
  for (const entry of intentEntries) {
    console.log(`nav-closure: exclusion ${entry.originalRoute} - ${entry.reason}`);
  }
  console.log('nav-closure: ok');
  return 0;
}

function captureRun(projectPath, compositionMapsPath, intentPath) {
  const errors = [];
  const logs = [];
  const originalError = console.error;
  const originalLog = console.log;
  console.error = (message) => {
    errors.push(String(message));
    originalError(message);
  };
  console.log = (message) => {
    logs.push(String(message));
    originalLog(message);
  };

  const status = verifyProject(projectPath, compositionMapsPath, intentPath, path.join(projectPath, 'dist'));
  console.error = originalError;
  console.log = originalLog;

  return { status, errors, logs };
}

function expectStatus(name, projectPath, compositionMapsPath, expectedStatus, expectedFinding, expectedOutput, expectedFindingContains) {
  const result = captureRun(projectPath, compositionMapsPath, '.navigation-closure-intent.json');
  if (result.status !== expectedStatus) {
    console.error(`${name} expected exit ${expectedStatus}, got ${result.status}`);
    return 1;
  }
  if (expectedFinding && !result.errors.some((message) => message.startsWith(expectedFinding))) {
    console.error(`${name} expected finding ${expectedFinding}`);
    return 1;
  }
  if (expectedFindingContains && !result.errors.some((message) => message.includes(expectedFindingContains))) {
    console.error(`${name} expected finding containing ${expectedFindingContains}`);
    return 1;
  }
  if (expectedOutput && !result.logs.some((message) => message.includes(expectedOutput))) {
    console.error(`${name} expected output ${expectedOutput}`);
    return 1;
  }
  return 0;
}

function selfTest() {
  const fixtureRoot = process.env.NAV_CLOSURE_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'nav-closure');
  let failures = 0;
  const cases = [
    ['orphan-page', 1, 'NAV_CLOSURE_ORPHAN_PAGE:/services'],
    ['declared-exclusion', 0, null, 'exclusion /hidden - Campaign page'],
    ['closed-graph', 0],
    ['noindex-auto-exempt', 0],
    ['trailing-slash', 0],
    ['stale-exclusion', 1, 'NAV_CLOSURE_INTENT_STALE:/old:reachable'],
    ['malformed-manifest', 1, 'NAV_CLOSURE_INTENT_MALFORMED'],
    ['malformed-spec', 1, 'NAV_CLOSURE_SPEC_INVALID'],
    ['root-route', 0],
    ['spec-absent', 1, 'NAV_CLOSURE_ORPHAN_PAGE:/unlinked'],
    ['spec-absent-linked', 0, null, 'nav-closure: ok'],
    ['self-link', 1, 'NAV_CLOSURE_ORPHAN_PAGE:/island'],
    ['base-relative', 0, null, 'nav-closure: ok'],
    ['consent-open', 0],
    ['footer-action-unknown', 1, 'NAV_CLOSURE_SPEC_INVALID:', null, 'footer.columns[0].links[0]'],
    ['footer-action-blank', 1, 'NAV_CLOSURE_SPEC_INVALID:', null, 'footer.columns[0].links[0]'],
    ['footer-action-both', 1, 'NAV_CLOSURE_SPEC_INVALID:', null, 'footer.columns[0].links[0]'],
    ['footer-action-neither', 1, 'NAV_CLOSURE_SPEC_INVALID:', null, 'footer.columns[0].links[0]'],
    ['desktop-action', 1, 'NAV_CLOSURE_SPEC_INVALID:', null, 'desktop.items[0]']
  ];

  for (const [name, expectedStatus, expectedFinding, expectedOutput, expectedFindingContains] of cases) {
    const status = expectStatus(
      name,
      path.join(fixtureRoot, name, 'project'),
      path.join(fixtureRoot, name, 'composition-maps'),
      expectedStatus,
      expectedFinding,
      expectedOutput,
      expectedFindingContains
    );
    if (status !== 0) failures += 1;
  }

  // mutual-island names both unreachable routes.
  {
    const result = captureRun(
      path.join(fixtureRoot, 'mutual-island', 'project'),
      path.join(fixtureRoot, 'mutual-island', 'composition-maps'),
      '.navigation-closure-intent.json'
    );
    const named = result.errors.filter((line) => line.startsWith('NAV_CLOSURE_ORPHAN_PAGE:')).sort();
    if (result.status !== 1
      || JSON.stringify(named) !== JSON.stringify(['NAV_CLOSURE_ORPHAN_PAGE:/a', 'NAV_CLOSURE_ORPHAN_PAGE:/b'])) {
      console.error(`mutual-island expected exit 1 with orphans /a and /b, got ${result.status} ${JSON.stringify(named)}`);
      failures += 1;
    }
  }

  const parentActionMapsPath = fs.mkdtempSync(path.join(os.tmpdir(), 'nav-closure-parent-action-'));
  try {
    for (const structure of [
      { type: 'dropdown', groups: [{ header: 'Primary', headerClickable: false, items: [{ label: 'Home', href: '/' }] }] },
      { type: 'mega-menu', categories: [{ label: 'Primary', items: [{ label: 'Home', href: '/' }] }] }
    ]) {
      fs.writeFileSync(path.join(parentActionMapsPath, '_navigation-spec.json'), JSON.stringify({
        $schema: 'navigation-spec-v1',
        desktop: { items: [{ label: 'Cookie settings', href: '/', action: 'consent-open', ...structure }] },
        footer: { columns: [] }
      }));
      const status = expectStatus(
        `desktop-${structure.type}-action`,
        path.join(fixtureRoot, 'desktop-action', 'project'),
        parentActionMapsPath,
        1,
        'NAV_CLOSURE_SPEC_INVALID:',
        null,
        'desktop.items[0].action'
      );
      if (status !== 0) failures += 1;
    }
  } finally {
    fs.rmSync(parentActionMapsPath, { recursive: true });
  }
  if (failures > 0) return 1;

  console.log('[PASS] nav-closure fixtures verified');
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

if (parsed.projectPath === null || parsed.compositionMapsPath === null || parsed.intentPath === null || parsed.intentPath === undefined) {
  console.error('Usage: verify-nav-closure.js <project-path> --composition-maps-path <path> --navigation-closure-intent-path <path>');
  process.exit(1);
}

const projectPath = path.resolve(parsed.projectPath);
const dist = assertDistRoot(projectPath, flag.distRoot);
if (dist.error) {
  console.error(`${dist.error.code}: ${dist.error.message}`);
  process.exit(1);
}

process.exit(verifyProject(projectPath, path.resolve(parsed.compositionMapsPath), parsed.intentPath, dist.distRoot));

module.exports = {
  verifyProject
};
