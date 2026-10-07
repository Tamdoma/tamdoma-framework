#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');
const {
  walkHtmlFiles,
  routeFromFile,
  MetaSliceDistError
} = require('../../_shared/libraries/meta-slice');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');

const TOKEN_PATTERN = /\[[A-Za-z][A-Za-z0-9_ -]*\]/g;

function parseArgs(args) {
  const parsed = {
    projectPath: null,
    schemaRecommendationsPath: null,
    selfTest: false
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--self-test') {
      parsed.selfTest = true;
    } else if (arg === '--schema-recommendations-path') {
      parsed.schemaRecommendationsPath = args[index + 1] || '';
      index += 1;
    } else if (arg === '--dist-root') {
      index += 1; // value read by parseDistRoot at the call site
    } else if (!arg.startsWith('--') && parsed.projectPath === null) {
      parsed.projectPath = arg;
    }
  }

  return parsed;
}

function readJson(jsonPath) {
  return JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
}

function schemaSpecUnconsumedFinding(schemaRecommendationsPath, error) {
  return `SCHEMA_SPEC_UNCONSUMED:${schemaRecommendationsPath}:${error.message}`;
}

function schemaSpecReadError(error) {
  return error instanceof SyntaxError ||
    error.code === 'ENOENT' ||
    error.code === 'EACCES' ||
    error.code === 'EPERM' ||
    error.code === 'EISDIR';
}

function readSchemaRecommendations(schemaRecommendationsPath) {
  try {
    readJson(schemaRecommendationsPath);
    return null;
  } catch (error) {
    if (schemaSpecReadError(error)) {
      return schemaSpecUnconsumedFinding(schemaRecommendationsPath, error);
    }
    throw error;
  }
}

function robotsContent(root) {
  const robotsNode = root.querySelectorAll('meta').find((node) => (
    (node.getAttribute('name') || '').toLowerCase() === 'robots'
  ));
  return (robotsNode ? robotsNode.getAttribute('content') || '' : '').toLowerCase();
}

function jsonLdNodes(root) {
  return root.querySelectorAll('script').filter((node) => (
    (node.getAttribute('type') || '').toLowerCase() === 'application/ld+json'
  ));
}

function parseJsonLd(node, route) {
  const raw = node.text.replace(/<\\\/script>/gi, '</script>');
  try {
    return JSON.parse(raw);
  } catch (error) {
    return {
      finding: `SCHEMA_JSONLD_PARSE:${route}:${error.message}`
    };
  }
}

function isBoundGraphBlock(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    value['@context'] === 'https://schema.org' &&
    Array.isArray(value['@graph'])
  );
}

function arrayFromType(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') return [value];
  return [];
}

function collectTypes(value, types) {
  if (Array.isArray(value)) {
    for (const item of value) collectTypes(item, types);
    return types;
  }

  if (!value || typeof value !== 'object') return types;

  for (const type of arrayFromType(value['@type'])) {
    types.add(type);
  }
  for (const child of Object.values(value)) {
    collectTypes(child, types);
  }

  return types;
}

function graphTypes(graph) {
  return collectTypes(graph, new Set());
}

function collectIds(value, state) {
  if (Array.isArray(value)) {
    for (const item of value) collectIds(item, state);
    return state;
  }

  if (!value || typeof value !== 'object') return state;

  if (typeof value['@id'] === 'string') {
    if (value['@type']) {
      state.definitions.add(value['@id']);
    } else {
      state.references.add(value['@id']);
    }
  }

  for (const child of Object.values(value)) {
    collectIds(child, state);
  }

  return state;
}

function residualTokens(value) {
  const serialized = JSON.stringify(value);
  return Array.from(new Set(serialized.match(TOKEN_PATTERN) || []));
}

function verifyGraph(route, graphBlock, descriptor) {
  const findings = [];
  const graph = graphBlock['@graph'];
  const idState = collectIds(graph, {
    definitions: new Set(),
    references: new Set()
  });

  for (const reference of idState.references) {
    if (!idState.definitions.has(reference)) {
      findings.push(`SCHEMA_DANGLING_ID:${route}:${reference}`);
    }
  }

  const tokens = residualTokens(graphBlock);
  for (const token of tokens) {
    findings.push(`SCHEMA_RESIDUAL_TOKEN:${route}:${token}`);
  }

  if (!descriptor) return findings;

  const types = graphTypes(graph);
  for (const requiredType of descriptor.requiredTypes || []) {
    if (!types.has(requiredType)) {
      findings.push(`SCHEMA_MISSING_ENTITY:${route}:${requiredType}`);
    }
  }
  for (const forbiddenType of descriptor.forbiddenTypes || []) {
    if (types.has(forbiddenType)) {
      findings.push(`SCHEMA_WRONG_SCOPE:${route}:${forbiddenType}`);
    }
  }
  for (const requiredId of descriptor.requiredIds || []) {
    if (!idState.definitions.has(requiredId)) {
      findings.push(`SCHEMA_MISSING_ID:${route}:${requiredId}`);
    }
  }

  return findings;
}

function readRouteRecords(distPath) {
  return walkHtmlFiles(distPath).sort().map((htmlFile) => ({
    filePath: htmlFile,
    route: routeFromFile(distPath, htmlFile),
    root: parse(fs.readFileSync(htmlFile, 'utf8'))
  }));
}

function inspectRoutes(records, descriptors) {
  const findings = [];
  for (const record of records) {
    if (robotsContent(record.root).includes('noindex')) continue;

    const jsonLdBlockCount = jsonLdNodes(record.root).length;
    const parsedBlocks = jsonLdNodes(record.root).map((node) => parseJsonLd(node, record.route));
    for (const block of parsedBlocks) {
      if (block.finding) findings.push(block.finding);
    }
    if (parsedBlocks.some((block) => block.finding)) continue;

    const graphBlocks = parsedBlocks.filter(isBoundGraphBlock);
    if (graphBlocks.length > 1 || (graphBlocks.length === 1 && jsonLdBlockCount > 1)) {
      findings.push(`SCHEMA_DOUBLE_JSONLD:${record.route}:${jsonLdBlockCount}`);
      continue;
    }

    const descriptor = descriptors ? descriptors[record.route] : null;
    if (graphBlocks.length === 0) {
      findings.push(`SCHEMA_MISSING_ENTITY:${record.route}:bound @graph`);
      continue;
    }

    findings.push(...verifyGraph(record.route, graphBlocks[0], descriptor));
  }

  return findings;
}

function reportResult(result) {
  for (const finding of result.findings) {
    console.error(finding);
  }

  if (result.message) {
    console.log(result.message);
  }

  return result.status;
}

function verifyRoutesResult(descriptors, distPath) {
  let records;
  try {
    records = readRouteRecords(distPath);
  } catch (error) {
    if (error instanceof MetaSliceDistError) {
      return {
        status: 1,
        findings: [error.message],
        message: ''
      };
    }
    throw error;
  }

  const findings = inspectRoutes(records, descriptors);
  return {
    status: findings.length > 0 ? 1 : 0,
    findings,
    message: findings.length > 0
      ? `schema-conformance: ${findings.length} findings`
      : 'schema-conformance: ok'
  };
}

function verifyRoutes(descriptors, distPath) {
  return reportResult(verifyRoutesResult(descriptors, distPath));
}

function verifySchemaConformanceResult(schemaRecommendationsPath, expectedPath, distPath) {
  if (!schemaRecommendationsPath) {
    return {
      status: 0,
      findings: [],
      message: 'schema-conformance: ok (no schema recommendations binding)'
    };
  }

  const schemaSpecFinding = readSchemaRecommendations(schemaRecommendationsPath);
  if (schemaSpecFinding) {
    return {
      status: 1,
      findings: [schemaSpecFinding],
      message: ''
    };
  }

  const descriptors = expectedPath ? readJson(expectedPath) : null;
  return verifyRoutesResult(descriptors, distPath);
}

function verifySchemaConformance(schemaRecommendationsPath, expectedPath, distPath) {
  return reportResult(verifySchemaConformanceResult(schemaRecommendationsPath, expectedPath, distPath));
}

function expectStatus(name, actual, expected) {
  if (actual !== expected) {
    console.error(`fixture ${name} expected exit ${expected}, got ${actual}`);
    return 1;
  }
  return 0;
}

function expectFinding(name, result, expectedFinding) {
  if (!expectedFinding) return 0;
  if (result.findings.some((finding) => finding.startsWith(expectedFinding))) return 0;
  console.error(`fixture ${name} expected finding ${expectedFinding}`);
  return 1;
}

function schemaConformanceFixtureRoot() {
  return process.env.SCHEMA_CONFORMANCE_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'schema-conformance');
}

function runFixture(name, expected, expectedFinding) {
  const fixtureRoot = path.join(schemaConformanceFixtureRoot(), name);
  const schemaPath = path.join(fixtureRoot, 'schema-recommendations.json');
  const expectedPath = path.join(fixtureRoot, 'expected.json');
  const schemaRecommendationsPath = name === 'no-binding' ? '' : schemaPath;
  const readableSchemaPath = name === 'unreadable-binding'
    ? path.join(fixtureRoot, 'missing-schema-recommendations.json')
    : schemaRecommendationsPath;
  const result = verifySchemaConformanceResult(
    readableSchemaPath,
    fs.existsSync(expectedPath) ? expectedPath : null,
    path.join(fixtureRoot, 'dist')
  );
  reportResult(result);
  return expectStatus(name, result.status, expected) || expectFinding(name, result, expectedFinding);
}

function selfTest() {
  const cases = [
    ['local', 0, null],
    ['national', 0, null],
    ['ecommerce', 0, null],
    ['missing-entity', 1, 'SCHEMA_MISSING_ENTITY:/products/widget/:Offer'],
    ['wrong-scope', 1, 'SCHEMA_WRONG_SCOPE:/:Plumber'],
    ['dangling-id', 1, 'SCHEMA_DANGLING_ID:/:https://local.example/#organization'],
    ['residual-token', 1, 'SCHEMA_RESIDUAL_TOKEN:/:[Business Name]'],
    ['double-jsonld', 1, 'SCHEMA_DOUBLE_JSONLD:/:2'],
    ['missing-id', 1, 'SCHEMA_MISSING_ID:/:https://national.example/#missing'],
    ['malformed-jsonld', 1, 'SCHEMA_JSONLD_PARSE:/'],
    ['no-binding', 0, null],
    ['unreadable-binding', 1, 'SCHEMA_SPEC_UNCONSUMED:'],
    ['malformed-binding', 1, 'SCHEMA_SPEC_UNCONSUMED:']
  ];

  let failures = 0;
  for (const [name, expected, expectedFinding] of cases) {
    const result = runFixture(name, expected, expectedFinding);
    if (result !== 0) failures += 1;
  }
  if (failures > 0) return 1;

  console.log('[PASS] schema conformance fixtures verified');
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

process.exit(verifySchemaConformance(
  parsed.schemaRecommendationsPath || '',
  null,
  dist.distRoot
));
