#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');
const {
  walkHtmlFiles,
  MetaSliceDistError
} = require('../../_shared/libraries/meta-slice');
const { readUrlPolicy, fileUrl, fileRoute } = require('../../_shared/libraries/file-route');
const { parseSchemaPlan, TOKEN_PATTERN, canonicalToken } = require('../../_shared/libraries/schema-plan');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');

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

function readPlan(schemaRecommendationsPath) {
  let markdown;
  try {
    markdown = fs.readFileSync(schemaRecommendationsPath, 'utf8');
  } catch (error) {
    return { finding: `SCHEMA_SPEC_UNCONSUMED:${schemaRecommendationsPath}:${error.message}` };
  }

  const result = parseSchemaPlan(markdown);
  if (result.error) {
    return { finding: `${result.error.code}:${schemaRecommendationsPath}:${result.error.message}` };
  }
  return { plan: result.plan };
}

function isDeclaredToken(match, planTokens) {
  return planTokens.includes(canonicalToken(match.slice(1, -1)));
}

function resolveTokens(pattern, routeTokens) {
  return pattern.replace(TOKEN_PATTERN, (match) => {
    const name = canonicalToken(match.slice(1, -1));
    return Object.prototype.hasOwnProperty.call(routeTokens, name) ? routeTokens[name] : match;
  });
}

// Token names still bracketed after resolution; each is an unproven skip,
// never a SCHEMA_MISSING_ID/SCHEMA_PLANNED_CONTENT_MISSING against a literal.
function unresolvedTokens(value) {
  return Array.from(new Set(
    (String(value).match(TOKEN_PATTERN) || []).map((token) => canonicalToken(token.slice(1, -1)))
  ));
}

// Injector order ({...globals, ...routeFacts, ...binding.tokens}) mirrored
// here: only site-url and home-url get verifier defaults, as the emitted
// origin under the record's site; per-route plan bindings win.
function routeTokensFor(binding, site) {
  const siteUrl = new URL('/', site).href;
  const tokens = { 'site-url': siteUrl, 'home-url': siteUrl };
  for (const [name, value] of Object.entries(binding.tokens)) {
    tokens[canonicalToken(name)] = value;
  }
  return tokens;
}

// Plan keys are authored in route form ('/x/'); built files only carry
// shape. Both project through the build record's URL policy: emitted side is
// fileUrl's pathname, plan side is the authored key slash-normalized to the
// record's trailing_slash rule.
function canonicalRouteKey(pathname, policy) {
  const parsed = new URL(pathname, policy.site);
  let route = parsed.pathname;
  if (route.length > 1) {
    if (policy.trailing_slash === 'always' && !route.endsWith('/')) route += '/';
    if (policy.trailing_slash === 'never' && route.endsWith('/')) route = route.slice(0, -1);
  }
  return route;
}

function emittedRouteKey(distPath, htmlFile, policy) {
  return canonicalRouteKey(new URL(fileUrl(path.relative(distPath, htmlFile), policy)).pathname, policy);
}

// '*' in an @id pattern is a wildcard and runs first; literal ids compare
// as WHATWG URLs when both sides parse as absolute URLs ('https://h' and
// 'https://h/' are the same href), otherwise as exact strings.
function idMatcher(pattern) {
  if (pattern.includes('*')) {
    const expression = new RegExp('^' + pattern.split('*').map(
      (part) => part.replace(/[.*+?^$(){}|\[\]\\]/g, '\\$&')
    ).join('.*') + '$');
    return (id) => expression.test(id);
  }
  return (id) => {
    try {
      return new URL(id).href === new URL(pattern).href;
    } catch {
      return id === pattern;
    }
  };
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

function collectObjects(value, objects) {
  if (Array.isArray(value)) {
    for (const item of value) collectObjects(item, objects);
    return objects;
  }
  if (!value || typeof value !== 'object') return objects;

  objects.push(value);
  for (const child of Object.values(value)) {
    collectObjects(child, objects);
  }
  return objects;
}

function graphTypes(graph) {
  const types = new Set();
  for (const node of collectObjects(graph, [])) {
    for (const type of arrayFromType(node['@type'])) {
      types.add(type);
    }
  }
  return types;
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
  const matches = typeof value === 'string'
    ? value.match(TOKEN_PATTERN) || []
    : Array.isArray(value)
      ? value.flatMap(residualTokens)
      : value && typeof value === 'object'
        ? Object.values(value).flatMap(residualTokens)
        : [];
  return Array.from(new Set(matches));
}

function verifyPlannedContent(route, template, routeTokens, content, skips) {
  const findings = [];
  const objects = collectObjects(content, []);
  const types = graphTypes(content);
  const idNodes = objects.filter((node) => typeof node['@id'] === 'string');

  for (const requiredType of template.required_entities) {
    if (!types.has(requiredType)) {
      findings.push(`SCHEMA_MISSING_ENTITY:${route}:${requiredType}`);
      findings.push(`SCHEMA_PLANNED_CONTENT_MISSING:${route}:${requiredType}`);
    }
  }

  for (const [type, properties] of Object.entries(template.required_properties)) {
    if (!types.has(type)) continue;
    const typeNodes = objects.filter((node) => arrayFromType(node['@type']).includes(type));
    for (const property of properties) {
      if (!typeNodes.some((node) => Object.prototype.hasOwnProperty.call(node, property))) {
        findings.push(`SCHEMA_PLANNED_CONTENT_MISSING:${route}:${type}.${property}`);
      }
    }
  }

  const resolvedIds = {};
  for (const [logicalId, pattern] of Object.entries(template.ids)) {
    const resolved = resolveTokens(pattern, routeTokens);
    resolvedIds[logicalId] = resolved;
    const unbound = unresolvedTokens(resolved);
    if (unbound.length > 0) {
      for (const name of unbound) {
        if (!skips.has(name)) skips.set(name, new Set());
        skips.get(name).add(route);
      }
      continue;
    }
    if (!idNodes.some((node) => idMatcher(resolved)(node['@id']))) {
      findings.push(`SCHEMA_MISSING_ID:${route}:${resolved}`);
    }
  }

  for (const relationship of template.required_relationships) {
    const from = resolveTokens(relationship.from, routeTokens);
    const to = resolveTokens(relationship.to, routeTokens);
    const unbound = new Set(unresolvedTokens(from).concat(unresolvedTokens(to)));
    if (unbound.size > 0) {
      for (const name of unbound) {
        if (!skips.has(name)) skips.set(name, new Set());
        skips.get(name).add(route);
      }
      continue;
    }
    const fromMatches = idMatcher(from);
    const toMatches = idMatcher(to);
    const satisfied = idNodes
      .filter((node) => fromMatches(node['@id']))
      .some((node) => {
        const value = node[relationship.via];
        const values = Array.isArray(value) ? value : [value];
        return values.some((entry) => (
          toMatches(typeof entry === 'string' ? entry : (entry && entry['@id']))
        ));
      });
    if (!satisfied) {
      findings.push(
        `SCHEMA_PLANNED_CONTENT_MISSING:${route}:${from}->${relationship.via}->${to}`
      );
    }
  }

  // Wrong scope: an entity the plan names by id whose @type is not a type the
  // bound template's graph declares. The plan schema carries no
  // forbiddenTypes; the template's entity types are the scope rule.
  const allowedTypes = new Set();
  for (const entity of template.graph) {
    for (const type of arrayFromType(entity['@type'])) {
      allowedTypes.add(type);
    }
  }
  for (const resolved of Object.values(resolvedIds)) {
    if (resolved.includes('[')) continue; // unresolved pattern; SCHEMA_MISSING_ID covers it
    const matches = idMatcher(resolved);
    for (const node of idNodes.filter((candidate) => matches(candidate['@id']))) {
      for (const type of arrayFromType(node['@type'])) {
        if (!allowedTypes.has(type)) {
          findings.push(`SCHEMA_WRONG_SCOPE:${route}:${type}`);
        }
      }
    }
  }

  return findings;
}

function readRouteRecords(distPath, policy) {
  return walkHtmlFiles(distPath).sort().map((htmlFile) => ({
    filePath: htmlFile,
    route: policy
      ? emittedRouteKey(distPath, htmlFile, policy)
      : fileRoute(path.relative(distPath, htmlFile)),
    root: parse(fs.readFileSync(htmlFile, 'utf8'))
  }));
}

// plan === null is unbound mode: noindex skip and generic checks only.
function inspectRoutes(records, plan, policy) {
  const findings = [];
  const review = [];
  const skips = new Map();
  const seenRoutes = new Set();
  const bindingsByKey = {};
  if (plan) {
    for (const [key, binding] of Object.entries(plan.routes)) {
      bindingsByKey[canonicalRouteKey(key, policy)] = binding;
    }
  }

  for (const record of records) {
    const binding = plan ? bindingsByKey[record.route] || null : null;
    if (!binding && robotsContent(record.root).includes('noindex')) continue;
    seenRoutes.add(record.route);

    const nodes = jsonLdNodes(record.root);
    const parsedBlocks = nodes.map((node) => parseJsonLd(node, record.route));
    const parseFailures = parsedBlocks.some((block) => block.finding);
    for (const block of parsedBlocks) {
      if (block.finding) findings.push(block.finding);
    }

    const graphBlocks = parsedBlocks.filter((block) => !block.finding && isBoundGraphBlock(block));
    if (nodes.length > 1) {
      review.push(`SCHEMA_REVIEW:DOUBLE_JSONLD:${record.route}`);
    }
    if ((nodes.length > 0 && graphBlocks.length !== 1) || (nodes.length === 0 && !binding)) {
      review.push(`SCHEMA_REVIEW:GRAPH_PACKAGING:${record.route}`);
    }
    if (parseFailures) continue;

    // Content checks run across every ld+json block on the page; content is
    // still verified even when packaging is under review.
    const idState = collectIds(parsedBlocks, { definitions: new Set(), references: new Set() });
    for (const reference of idState.references) {
      if (!idState.definitions.has(reference)) {
        findings.push(`SCHEMA_DANGLING_ID:${record.route}:${reference}`);
      }
    }
    for (const token of residualTokens(parsedBlocks)) {
      if (!plan || isDeclaredToken(token, plan.tokens)) {
        findings.push(`SCHEMA_RESIDUAL_TOKEN:${record.route}:${token}`);
      }
    }
    if (binding) {
      findings.push(...verifyPlannedContent(
        record.route,
        plan.templates[binding.template],
        routeTokensFor(binding, policy.site),
        parsedBlocks,
        skips
      ));
    }
  }

  if (plan) {
    for (const route of Object.keys(plan.routes)) {
      if (!seenRoutes.has(canonicalRouteKey(route, policy))) {
        findings.push(`SCHEMA_PLANNED_ROUTE_MISSING:${route}`);
      }
    }
  }

  const skipped = Array.from(skips.entries()).map(
    ([name, routes]) => `SCHEMA_UNPROVEN_SKIP:${name}:${routes.size}`
  );

  return { findings, review, skipped };
}

function reportResult(result) {
  for (const finding of result.findings) {
    console.error(finding);
  }
  for (const finding of result.review) {
    console.error(finding);
  }
  for (const line of result.skipped || []) {
    console.error(line);
  }

  if (result.message) {
    console.log(result.message);
  }

  return result.status;
}

function verifyRoutesResult(plan, distPath) {
  let policy = null;
  if (plan) {
    const policyResult = readUrlPolicy(distPath);
    if (policyResult.error) {
      return {
        status: 1,
        findings: [`${policyResult.error.code}: ${policyResult.error.detail}`],
        review: [],
        skipped: [],
        message: ''
      };
    }
    policy = policyResult.policy;
  }

  let records;
  try {
    records = readRouteRecords(distPath, policy);
  } catch (error) {
    if (error instanceof MetaSliceDistError) {
      return {
        status: 1,
        findings: [error.message],
        review: [],
        skipped: [],
        message: ''
      };
    }
    throw error;
  }

  const { findings, review, skipped } = inspectRoutes(records, plan, policy);
  return {
    status: findings.length > 0 ? 1 : 0,
    findings,
    review,
    skipped,
    message: [
      findings.length > 0
        ? `schema-conformance: ${findings.length} findings`
        : 'schema-conformance: ok',
      `schema-conformance: ${review.length} review findings`,
      `schema-conformance: ${skipped.length} unproven skips`
    ].join('\n')
  };
}

function verifyRoutes(plan, distPath) {
  return reportResult(verifyRoutesResult(plan, distPath));
}

function verifySchemaConformanceResult(schemaRecommendationsPath, distPath) {
  if (!schemaRecommendationsPath) {
    return {
      status: 0,
      findings: [],
      review: [],
      skipped: [],
      message: 'schema-conformance: ok (no schema recommendations binding)'
    };
  }

  const planResult = readPlan(schemaRecommendationsPath);
  if (planResult.finding) {
    return {
      status: 1,
      findings: [planResult.finding],
      review: [],
      skipped: [],
      message: ''
    };
  }

  return verifyRoutesResult(planResult.plan, distPath);
}

function verifySchemaConformance(schemaRecommendationsPath, distPath) {
  return reportResult(verifySchemaConformanceResult(schemaRecommendationsPath, distPath));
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
  const all = result.findings.concat(result.review, result.skipped || []);
  if (all.some((finding) => finding.startsWith(expectedFinding))) return 0;
  console.error(`fixture ${name} expected finding ${expectedFinding}`);
  return 1;
}

function schemaConformanceFixtureRoot() {
  return process.env.SCHEMA_CONFORMANCE_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'schema-conformance');
}

function runFixture(name, expected, expectedFinding) {
  const fixtureRoot = path.join(schemaConformanceFixtureRoot(), name);
  const schemaRecommendationsPath = name === 'no-binding'
    ? ''
    : name === 'unreadable-binding'
      ? path.join(fixtureRoot, 'missing-schema-recommendations.md')
      : path.join(fixtureRoot, 'schema-recommendations.md');
  const result = verifySchemaConformanceResult(
    schemaRecommendationsPath,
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
    ['missing-entity', 1, 'SCHEMA_MISSING_ENTITY:/products/widget:Offer'],
    ['wrong-scope', 1, 'SCHEMA_WRONG_SCOPE:/:Plumber'],
    ['dangling-id', 1, 'SCHEMA_DANGLING_ID:/:https://local.example/#organization'],
    ['residual-token', 1, 'SCHEMA_RESIDUAL_TOKEN:/:[Business Name]'],
    ['double-jsonld', 0, 'SCHEMA_REVIEW:DOUBLE_JSONLD:/'],
    ['missing-id', 1, 'SCHEMA_MISSING_ID:/:https://national.example/#missing'],
    ['malformed-jsonld', 1, 'SCHEMA_JSONLD_PARSE:/'],
    ['planned-route-missing', 1, 'SCHEMA_PLANNED_ROUTE_MISSING:/contact/'],
    ['planned-content-missing', 1, 'SCHEMA_PLANNED_CONTENT_MISSING:/products/widget:'],
    ['site-url-override', 0, null],
    ['site-url-override-record', 1, 'SCHEMA_MISSING_ID:/:https://override.example/#organization'],
    ['unbound-token', 0, 'SCHEMA_UNPROVEN_SKIP:current-url:1'],
    ['wildcard-id', 0, null],
    ['site-no-slash', 1, 'SCHEMA_MISSING_ID:/:https://shop.example/locations/austin/#location'],
    ['origin-missing', 1, 'SITEMAP_ORIGIN_MISSING:'],
    ['noindex-planned', 1, 'SCHEMA_MISSING_ENTITY:/cart:WebPage'],
    ['no-marker', 1, 'SCHEMA_PLAN_MISSING:'],
    ['malformed-marker', 1, 'SCHEMA_PLAN_PARSE:'],
    ['no-binding', 0, null],
    ['unreadable-binding', 1, 'SCHEMA_SPEC_UNCONSUMED:']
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
  dist.distRoot
));
