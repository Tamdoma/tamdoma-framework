#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const {
  GTM_ID_PATTERN,
  GA4_ID_PATTERN,
  DENYLIST
} = require('./analytics-id-rules.js');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');

function parseArgs(args) {
  const parsed = {
    projectPath: null,
    analyticsConfigPath: null,
    integrationsPath: null,
    gtmContainer: null,
    selfTest: false
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--self-test') {
      parsed.selfTest = true;
    } else if (arg === '--analytics-config-path') {
      parsed.analyticsConfigPath = args[index + 1] || '';
      index += 1;
    } else if (arg === '--integrations-path') {
      parsed.integrationsPath = args[index + 1] || '';
      index += 1;
    } else if (arg === '--gtm-container') {
      parsed.gtmContainer = args[index + 1] || '';
      index += 1;
    } else if (arg === '--dist-root') {
      index += 1; // value read by parseDistRoot at the call site
    } else if (!arg.startsWith('--') && parsed.projectPath === null) {
      parsed.projectPath = arg;
    }
  }

  return parsed;
}

function listHtmlFiles(root) {
  if (!fs.existsSync(root)) return [];

  const entries = fs.readdirSync(root, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const entryPath = path.join(root, entry.name);
    if (entry.isDirectory()) return listHtmlFiles(entryPath);
    if (entry.isFile() && entry.name.endsWith('.html')) return [entryPath];
    return [];
  });
}

function readDistHtml(distPath) {
  return listHtmlFiles(distPath).map((filePath) => ({
    filePath,
    content: fs.readFileSync(filePath, 'utf8')
  }));
}

function readConfig(configPath) {
  const content = fs.readFileSync(configPath, 'utf8');
  return yaml.load(content);
}

function extractLoaderIds(htmlFiles) {
  const patterns = [
    { provider: 'gtm', regex: /googletagmanager\.com\/gtm\.js\?[^"'<>\s]*\bid=([^&"'<>\s]+)/g },
    { provider: 'gtm', regex: /googletagmanager\.com\/ns\.html\?[^"'<>\s]*\bid=([^&"'<>\s]+)/g },
    { provider: 'ga4-direct', regex: /googletagmanager\.com\/gtag\/js\?[^"'<>\s]*\bid=([^&"'<>\s]+)/g }
  ];

  return htmlFiles.flatMap(({ filePath, content }) => (
    patterns.flatMap(({ provider, regex }) => {
      regex.lastIndex = 0;
      return Array.from(content.matchAll(regex)).map((match) => ({
        filePath,
        provider,
        id: decodeURIComponent(match[1])
      }));
    })
  ));
}

function hasAnalyticsOutput(loaderIds) {
  return loaderIds.length > 0;
}

function expectedProvider(config) {
  return config.container.type === 'ga4-direct' ? 'ga4-direct' : 'gtm';
}

function untrackedPages(htmlFiles, loaderIds) {
  const tracked = new Set(loaderIds.map((loaderId) => loaderId.filePath));
  return htmlFiles
    .filter(({ filePath }) => !tracked.has(filePath))
    .map(({ filePath }) => `ANALYTICS_ID_PAGE_UNTRACKED:${filePath}`);
}

// Mirrors subroutines/analytics/apply-config.md step 2: workspace = the <ws>
// segment of analytics_config_path; gtm_container "workspace" allows no default.
function workspaceOf(analyticsConfigPath) {
  const match = analyticsConfigPath.match(/(?:^|\/)\.spec\/workspaces\/([^/]+)\//);
  return match ? match[1] : null;
}

function resolveExpectedId(integrations, provider, workspace, gtmContainer) {
  if (provider === 'ga4-direct') {
    return { key: 'ga4.measurement_id', id: integrations.ga4?.measurement_id };
  }
  const workspaceKey = `gtm.workspace_containers.${workspace}`;
  const workspaceId = workspace === null ? undefined : integrations.gtm?.workspace_containers?.[workspace];
  if (gtmContainer === 'workspace' || workspaceId) {
    return { key: workspaceKey, id: workspaceId };
  }
  return { key: 'gtm.container_public_id', id: integrations.gtm?.container_public_id };
}

function wrongContainerFindings(loaderIds, analyticsConfigPath, integrationsPath, workspace, gtmContainer, provider) {
  if (!fs.existsSync(integrationsPath)) {
    return [`ANALYTICS_ID_INTEGRATIONS_NOT_FOUND: ${integrationsPath}`];
  }
  if (gtmContainer === 'workspace' && workspace === null) {
    return [`ANALYTICS_ID_UNRESOLVED: gtm_container workspace needs a /.spec/workspaces/<ws>/ analytics_config_path, got ${analyticsConfigPath}`];
  }
  const expected = resolveExpectedId(readConfig(integrationsPath), provider, workspace, gtmContainer);
  if (!expected.id) {
    return [`ANALYTICS_ID_UNRESOLVED: ${integrationsPath} requires ${expected.key} for container.type ${provider}`];
  }
  return [...new Set(loaderIds
    .filter((loaderId) => loaderId.id !== expected.id)
    .map((loaderId) => `ANALYTICS_ID_WRONG_CONTAINER: ${loaderId.filePath}: found ${loaderId.id}, ${expected.key} resolves ${expected.id}`))];
}

function validateId(provider, id, filePath) {
  if (DENYLIST.has(id)) {
    return `ANALYTICS_ID_PLACEHOLDER: ${filePath}: ${id}`;
  }

  const pattern = provider === 'gtm' ? GTM_ID_PATTERN : GA4_ID_PATTERN;
  if (!pattern.test(id)) {
    return `ANALYTICS_ID_INVALID: ${filePath}: ${id} does not match ${provider}`;
  }

  return null;
}

function analyticsIdFindings(analyticsConfigPath, distPath, integrationsPath, workspace, gtmContainer) {
  if (gtmContainer !== '' && gtmContainer !== 'workspace') {
    return [`ANALYTICS_ID_BAD_ARG: --gtm-container accepts only workspace, got ${gtmContainer}`];
  }

  const htmlFiles = readDistHtml(distPath);
  const loaderIds = extractLoaderIds(htmlFiles);
  const analyticsPresent = hasAnalyticsOutput(loaderIds);

  if (!analyticsPresent && !analyticsConfigPath) {
    return [];
  }

  if (analyticsPresent && !analyticsConfigPath) {
    return ['ANALYTICS_ID_MISSING_CONFIG: analytics output exists but analytics_config_path was empty'];
  }

  if (!fs.existsSync(analyticsConfigPath)) {
    return [`ANALYTICS_ID_CONFIG_NOT_FOUND: ${analyticsConfigPath}`];
  }

  const config = readConfig(analyticsConfigPath);
  const provider = expectedProvider(config);

  if (!analyticsPresent) {
    return [`ANALYTICS_ID_MISSING_OUTPUT: ${analyticsConfigPath}: config declares ${provider} but dist has no analytics loader id`];
  }

  const loaderFindings = loaderIds.flatMap((loaderId) => [
    loaderId.provider !== provider ? `ANALYTICS_ID_WRONG_PROVIDER: ${loaderId.filePath}: found ${loaderId.provider} loader for ${provider} config` : null,
    validateId(provider, loaderId.id, loaderId.filePath)
  ].filter((finding) => finding !== null));

  return [
    ...loaderFindings,
    ...untrackedPages(htmlFiles, loaderIds),
    ...(integrationsPath ? wrongContainerFindings(loaderIds, analyticsConfigPath, integrationsPath, workspace, gtmContainer, provider) : [])
  ];
}

function reportFindings(findings, okNote) {
  for (const finding of findings) {
    console.error(finding);
  }

  if (findings.length > 0) {
    console.log(`ANALYTICS_ID_FAILED: ${findings.length} findings`);
    return 1;
  }

  console.log(`analytics-id-presence: ok${okNote}`);
  return 0;
}

function expectFindings(name, findings, expectedCode) {
  const codes = findings.map((finding) => finding.split(':')[0]);
  const matches = expectedCode === null ? codes.length === 0 : codes.includes(expectedCode);
  if (!matches) {
    console.error(`fixture ${name} expected ${expectedCode || 'no findings'}, got ${codes.join(', ') || 'no findings'}`);
    return 1;
  }
  return 0;
}

function analyticsIdFixtureRoot() {
  return process.env.ANALYTICS_ID_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'analytics-id');
}

function runFixture(name, expectedCode, options) {
  const fixtureRoot = path.join(analyticsIdFixtureRoot(), name);
  const configPath = path.join(fixtureRoot, 'analytics-config.yaml');
  const analyticsConfigPath = fs.existsSync(configPath) ? configPath : '';
  const integrationsFile = path.join(fixtureRoot, 'google-analytics.yaml');
  const integrationsPath = fs.existsSync(integrationsFile) ? integrationsFile : '';
  const findings = analyticsIdFindings(analyticsConfigPath, path.join(fixtureRoot, 'dist'), integrationsPath, options.workspace || null, options.gtmContainer || '');
  return expectFindings(name, findings, expectedCode);
}

function assertRulesSourceParity() {
  const applyConfigPath = path.join(__dirname, '..', 'subroutines', 'analytics', 'apply-config.md');
  const applyConfig = fs.readFileSync(applyConfigPath, 'utf8');
  if (!applyConfig.includes('scripts/analytics-id-rules.js')) {
    console.error('ANALYTICS_ID_RULES_SOURCE_DRIFT: apply-config.md must cite scripts/analytics-id-rules.js');
    return 1;
  }
  return 0;
}

function selfTest() {
  const cases = [
    ['real-id-pass', null],
    ['placeholder-fail', 'ANALYTICS_ID_PLACEHOLDER'],
    ['empty-undefined-fail', 'ANALYTICS_ID_PLACEHOLDER'],
    ['wrong-provider-fail', 'ANALYTICS_ID_INVALID'],
    ['no-analytics-pass', null],
    ['page-untracked-fail', 'ANALYTICS_ID_PAGE_UNTRACKED'],
    ['wrong-container-fail', 'ANALYTICS_ID_WRONG_CONTAINER', { workspace: 'landing-pages', gtmContainer: 'workspace' }],
    ['missing-workspace-container-fail', 'ANALYTICS_ID_UNRESOLVED', { workspace: 'landing-pages', gtmContainer: 'workspace' }],
    ['workspace-container-pass', null, { workspace: 'landing-pages', gtmContainer: 'workspace' }]
  ];

  let failures = 0;
  for (const [name, expectedCode, options = {}] of cases) {
    const result = runFixture(name, expectedCode, options);
    if (result !== 0) failures += 1;
  }

  const parityResult = assertRulesSourceParity();
  if (parityResult !== 0) failures += 1;
  if (failures > 0) return 1;

  console.log('[PASS] analytics id fixtures verified');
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

const dist = assertDistRoot(path.resolve(parsed.projectPath || '.'), flag.distRoot);
if (dist.error) {
  console.error(`${dist.error.code}: ${dist.error.message}`);
  process.exit(1);
}

const analyticsConfigPath = parsed.analyticsConfigPath || '';
// With no config path, an empty finding list means the dist has no analytics loader.
process.exit(reportFindings(analyticsIdFindings(analyticsConfigPath, dist.distRoot, parsed.integrationsPath || '', workspaceOf(analyticsConfigPath), parsed.gtmContainer || ''), analyticsConfigPath ? '' : ' (no analytics output)'));
