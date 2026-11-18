#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  extractMetaSlice,
  walkHtmlFiles,
  MetaSliceDistError
} = require('../../_shared/libraries/meta-slice');
const {
  fileRoute,
  fileUrl,
  readUrlPolicy
} = require('../../_shared/libraries/file-route');
const {
  expectedRoutes,
  normalizePathname
} = require('./sitemap-slice');
const {
  normalizeRouteHref,
  loadNavigationSpec
} = require('./lib/navigation');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');
const {
  basePathname,
  builtPageSet,
  builtFileSet,
  readRedirectRules,
  walkChain,
  pageAnchors,
  hrefTarget
} = require('./lib/link-resolution');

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

function normalizedIntentEntries(manifest) {
  return manifest.routes.map((entry) => ({
    route: normalizeRouteHref(entry.route),
    reason: entry.reason,
    originalRoute: entry.route
  }));
}

// Graph node key: the sitemap-normalized pathname, lowercased — the same
// key lowerRouteSet produces for expected routes and intent entries, so
// reachability and orphan checks share one identity. Redirect chains resolve
// to their terminal before an edge is counted; the terminal must land on a
// built page node different from the linking page.
function nodeKey(pathname) {
  return normalizePathname(pathname).toLowerCase();
}

function verifyProject(projectPath, compositionMapsPath, intentRelativePath, distPath) {
  const findings = [];
  const specPath = path.join(compositionMapsPath, '_navigation-spec.json');
  if (fs.existsSync(specPath)) {
    const specResult = loadNavigationSpec(specPath);
    if (!specResult.ok) {
      findings.push(`NAV_CLOSURE_SPEC_INVALID:${specResult.detail}`);
      return reportFindings(findings, []);
    }
  }

  const manifestPath = path.resolve(projectPath, intentRelativePath);
  const manifest = readIntentManifest(manifestPath, findings);
  if (manifest === null) return reportFindings(findings, []);

  let records;
  let htmlFiles;
  try {
    records = extractMetaSlice(distPath);
    htmlFiles = walkHtmlFiles(distPath);
  } catch (error) {
    if (error instanceof MetaSliceDistError) {
      findings.push(error.message);
      return reportFindings(findings, []);
    }
    throw error;
  }

  const policyResult = readUrlPolicy(distPath);
  if (policyResult.error) {
    findings.push(`${policyResult.error.code}:${policyResult.error.detail}`);
    return reportFindings(findings, []);
  }
  const policy = policyResult.policy;

  const routeSets = expectedRoutes(records);
  const expected = lowerRouteSet(routeSets.expected);
  const noindex = lowerRouteSet(routeSets.noindex);
  const intentEntries = normalizedIntentEntries(manifest);

  // Nodes: one per built HTML page, keyed by the normalized pathname; each
  // record's route gives the expected-set identity for the same key.
  const base = basePathname(policy);
  const pageRecords = htmlFiles.map((htmlFile) => {
    const rel = path.relative(distPath, htmlFile).split(path.sep).join('/');
    const route = normalizePathname(fileRoute(rel));
    // Relative hrefs resolve against the directory-shaped route
    // ('/grid/'), not the normalized route ('/grid').
    const pageUrl = new URL((base === '/' ? '' : base) + fileRoute(rel), policy.site).href;
    return {
      htmlFile,
      pageUrl,
      route,
      pathname: new URL(fileUrl(rel, policy)).pathname
    };
  });
  const nodes = new Map();
  const keyByRoute = new Map();
  for (const record of pageRecords) {
    const key = nodeKey(record.pathname);
    if (!nodes.has(key)) nodes.set(key, []);
    if (!keyByRoute.has(record.route.toLowerCase())) keyByRoute.set(record.route.toLowerCase(), key);
  }

  const redirects = readRedirectRules(distPath, policy);
  const context = {
    base,
    builtPages: builtPageSet(distPath, policy, htmlFiles),
    builtFiles: builtFileSet(distPath, base),
    redirects: redirects.rules,
    patterns: []
  };

  // Edges: a page's anchors walk the redirect chain; only terminals landing
  // on another built page node count.
  for (const record of pageRecords) {
    const sourceKey = nodeKey(record.pathname);
    const edges = nodes.get(sourceKey);
    for (const href of pageAnchors(record.htmlFile)) {
      const target = hrefTarget(href, record.pageUrl, policy.site);
      if (target.status !== 'target') continue;
      const resolved = walkChain(target.pathname, context);
      if (resolved.kind !== 'terminal') continue;
      const targetKey = nodeKey(resolved.pathname);
      if (targetKey === sourceKey || !nodes.has(targetKey)) continue;
      edges.push(targetKey);
    }
  }

  const reachableFromRoot = new Set();
  const rootKey = nodeKey(new URL(fileUrl('index.html', policy)).pathname);
  if (nodes.has(rootKey)) reachableFromRoot.add(rootKey);
  const queue = Array.from(reachableFromRoot);
  for (let index = 0; index < queue.length; index++) {
    for (const edge of nodes.get(queue[index])) {
      if (!reachableFromRoot.has(edge)) {
        reachableFromRoot.add(edge);
        queue.push(edge);
      }
    }
  }

  // Intent findings are judged on the root-only reachable set; landings that
  // are built, indexed and unreachable seed the orphan walk.
  const intentFindings = [];
  const seeded = new Set(reachableFromRoot);
  for (const entry of intentEntries) {
    const landingKey = nodeKey(base === '/' ? entry.route : base + entry.route);
    if (!nodes.has(landingKey)) {
      intentFindings.push(`NAV_CLOSURE_INTENT_STALE:${entry.originalRoute}:not-built`);
    } else if (noindex.has(entry.route)) {
      intentFindings.push(`NAV_CLOSURE_INTENT_STALE:${entry.originalRoute}:noindex`);
    } else if (reachableFromRoot.has(landingKey)) {
      intentFindings.push(`NAV_CLOSURE_INTENT_STALE:${entry.originalRoute}:reachable`);
    } else {
      seeded.add(landingKey);
    }
  }

  const orphanReachable = new Set(seeded);
  const seedQueue = Array.from(seeded).filter((key) => !reachableFromRoot.has(key));
  for (let index = 0; index < seedQueue.length; index++) {
    for (const edge of nodes.get(seedQueue[index])) {
      if (!orphanReachable.has(edge)) {
        orphanReachable.add(edge);
        seedQueue.push(edge);
      }
    }
  }

  for (const route of expected) {
    const key = keyByRoute.get(route);
    if (key === undefined || !orphanReachable.has(key)) {
      findings.push(`NAV_CLOSURE_ORPHAN_PAGE:${route}`);
    }
  }
  findings.push(...intentFindings);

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
