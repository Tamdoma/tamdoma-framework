#!/usr/bin/env node

// href-gate: post-build link target check.
// Reads every <a href> in every built page and fails when a same-site target
// is proven missing. Resolution order per href: built file, then _redirects
// final target, then server-route pattern (reported not-proven, never fails
// on its own).
// Prevents a link to a page the build never produced sending visitors to a
// 404 (#201). Accepts relative and same-site absolute links, the base and
// trailing-slash forms the build serves, file targets such as PDFs, and
// redirects whose final target exists.

const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');
const babelParser = require('@babel/parser');
const {
  walkHtmlFiles,
  MetaSliceDistError
} = require('../../_shared/libraries/meta-slice');
const { fileUrl, readUrlPolicy } = require('../../_shared/libraries/file-route');
const { normalizePathname } = require('./sitemap-slice');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');

const REDIRECT_HOP_LIMIT = 32;
const EXAMPLE_LIMIT = 3;
const HREF_SCHEME = /^([a-z][a-z0-9+.-]*):/i;
const HTTP_SCHEME = /^https?$/i;

function basePathname(policy) {
  const trimmed = String(policy.base).trim();
  if (trimmed === '' || trimmed === '/') return '/';
  const prefixed = trimmed.startsWith('/') ? trimmed : '/' + trimmed;
  return prefixed.endsWith('/') ? prefixed.slice(0, -1) : prefixed;
}

function stripBase(pathname, base) {
  if (base === '/') return pathname;
  if (pathname === base) return '/';
  return pathname.startsWith(base + '/') ? pathname.slice(base.length) : pathname;
}

// Comparison key for a pathname: shape-normalized, base-relative, lowercased.
function routeKey(pathname, base) {
  return stripBase(normalizePathname(pathname), base).toLowerCase();
}

function builtRouteKeys(distRoot, policy, htmlFiles, base) {
  const keys = new Set();
  for (const htmlFile of htmlFiles) {
    const rel = path.relative(distRoot, htmlFile).split(path.sep).join('/');
    keys.add(routeKey(new URL(fileUrl(rel, policy)).pathname, base));
  }
  return keys;
}

function distFilePath(distRoot, pathname) {
  const resolved = path.resolve(distRoot, '.' + pathname);
  if (resolved !== distRoot && !resolved.startsWith(distRoot + path.sep)) return null;
  return resolved;
}

function distFileExists(distRoot, pathname) {
  const resolved = distFilePath(distRoot, pathname);
  return resolved !== null && fs.existsSync(resolved) && fs.statSync(resolved).isFile();
}

function findTarget(pathname, context) {
  const key = routeKey(pathname, context.base);
  if (context.builtRoutes.has(key)) return { key, status: 'found' };
  try {
    const decoded = stripBase(normalizePathname(decodeURIComponent(pathname)), context.base);
    return { key, status: distFileExists(context.distRoot, decoded) ? 'found' : 'missing' };
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
    return { key, status: 'invalid' };
  }
}

function readRedirectRules(distRoot, policy, base) {
  const filePath = path.join(distRoot, '_redirects');
  const rules = new Map();
  const findings = [];
  if (!fs.existsSync(filePath)) return { rules, findings };
  for (const [index, rawLine] of fs.readFileSync(filePath, 'utf8').split('\n').entries()) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) continue;
    const fields = line.split(/\s+/);
    if (fields.length < 2 || !URL.canParse(fields[1], policy.site)) {
      findings.push(`HREF_REDIRECT_INVALID:${index + 1}:${rawLine}`);
      continue;
    }
    const source = fields[0].startsWith('/') ? fields[0] : '/' + fields[0];
    const key = routeKey(source, base);
    if (rules.has(key)) continue;
    const target = new URL(fields[1], policy.site);
    const external = target.host !== new URL(policy.site).host;
    rules.set(key, {
      status: fields[2] === undefined ? '' : fields[2],
      external,
      targetPathname: external ? null : target.pathname
    });
  }
  return { rules, findings };
}

// Follows _redirects from startPathname; returns null when the pathname has no
// rule, so the caller keeps applying the tiers below it.
function followRedirect(startPathname, context) {
  const visited = new Set();
  let pathname = startPathname;
  let followed = false;
  for (let hop = 0; hop <= REDIRECT_HOP_LIMIT; hop++) {
    const key = routeKey(pathname, context.base);
    const rule = context.redirects.get(key);
    if (rule === undefined) {
      if (!followed) return null;
      const pattern = matchPattern(key, context.patterns);
      if (pattern !== null) return { status: 'unproven', pattern };
      return { status: 'missing', detail: 'redirect-terminal-missing' };
    }
    if (visited.has(key)) return { status: 'missing', detail: 'redirect-loop' };
    visited.add(key);
    if (rule.status === '404' || rule.status === '410') {
      return { status: 'missing', detail: 'redirect-terminal-missing' };
    }
    followed = true;
    if (rule.external) return { status: 'ok' };
    const target = findTarget(rule.targetPathname, context);
    if (target.status === 'found') return { status: 'ok' };
    if (target.status === 'invalid') return { status: 'missing', detail: 'invalid-pathname' };
    pathname = rule.targetPathname;
  }
  return { status: 'missing', detail: 'redirect-loop' };
}

function routePattern(route) {
  const source = route
    .split('/')
    .map((segment) => (segment.startsWith('[') ? '.+' : segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    .join('/');
  return {
    label: route,
    regexp: new RegExp('^' + source + '$'),
    specificity: route.replace(/\[[^\]]*\]/g, '').length
  };
}

function prefixPattern(prefix) {
  const normalized = normalizePathname(prefix.startsWith('/') ? prefix : '/' + prefix);
  return { label: prefix, prefix: normalized.toLowerCase(), specificity: normalized.length };
}

// Longest static prefix wins so an integration media path is reported as its
// own pattern rather than the broader prefix that also covers it.
function matchPattern(key, patterns) {
  let best = null;
  for (const pattern of patterns) {
    if (pattern.prefix === undefined) {
      if (!pattern.regexp.test(key)) continue;
    } else if (key !== pattern.prefix && !key.startsWith(pattern.prefix + '/')) {
      continue;
    }
    if (best === null || pattern.specificity > best.specificity) best = pattern;
  }
  return best === null ? null : best.label;
}

function routeFromPageFile(rel) {
  const route = ('/' + rel).replace(/\.(astro|ts)$/, '').replace(/\/index$/, '');
  return route === '' ? '/' : route;
}

function frontmatterPrerendered(filePath, defaultPrerender) {
  const source = fs.readFileSync(filePath, 'utf8');
  const end = source.startsWith('---') ? source.indexOf('---', 3) : -1;
  const code = filePath.endsWith('.astro') ? (end >= 0 ? source.slice(3, end) : '') : source;
  const ast = babelParser.parse(code, {
    sourceType: 'module',
    plugins: ['typescript'],
    // Server routes (EmDash entry routes) return a Response at top level.
    allowReturnOutsideFunction: true,
  });
  for (const statement of ast.program.body) {
    if (statement.type !== 'ExportNamedDeclaration' || statement.declaration === null
      || statement.declaration.type !== 'VariableDeclaration') continue;
    for (const declaration of statement.declaration.declarations) {
      if (declaration.id.type === 'Identifier' && declaration.id.name === 'prerender'
        && declaration.init !== null && declaration.init.type === 'BooleanLiteral') return declaration.init.value;
    }
  }
  return defaultPrerender;
}

function walkPageFiles(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkPageFiles(full, out);
    else if (entry.isFile() && (full.endsWith('.astro') || full.endsWith('.ts'))) out.push(full);
  }
  return out;
}

function readMediaPathPrefixes(projectPath) {
  const filePath = path.join(projectPath, 'src', 'middleware.ts');
  if (!fs.existsSync(filePath)) return [];
  const source = fs.readFileSync(filePath, 'utf8');
  const declared = source.indexOf('MEDIA_PATH_PREFIXES');
  if (declared < 0) return [];
  const open = source.indexOf('[', declared);
  const close = open < 0 ? -1 : source.indexOf(']', open);
  if (open < 0 || close < 0) return [];
  return Array.from(
    source.slice(open + 1, close).matchAll(/["'`]([^"'`]+)["'`]/g),
    (match) => match[1]
  );
}

function workerOwnsEmdash(projectPath) {
  const filePath = path.join(projectPath, 'src', 'worker.ts');
  if (!fs.existsSync(filePath)) return false;
  const source = fs.readFileSync(filePath, 'utf8');
  return source.includes('"/_emdash"') || source.includes("'/_emdash'");
}

// Server-rendered routes that no built file can prove: dynamic src/pages
// routes without prerender, every src/pages route under output 'server', and
// the integration paths the kit injects.
function readServerPatterns(projectPath) {
  const byLabel = new Map();
  const add = (pattern) => {
    if (!byLabel.has(pattern.label)) byLabel.set(pattern.label, pattern);
  };

  const configPath = path.join(projectPath, 'astro.config.mjs');
  const config = fs.existsSync(configPath) ? fs.readFileSync(configPath, 'utf8') : '';
  const outputMatch = config.match(/output\s*:\s*['"]([^'"]+)['"]/);
  const output = outputMatch === null ? '' : outputMatch[1];

  const pagesRoot = path.join(projectPath, 'src', 'pages');
  const pageFiles = fs.existsSync(pagesRoot) ? walkPageFiles(pagesRoot, []) : [];
  for (const pageFile of pageFiles) {
    const rel = path.relative(pagesRoot, pageFile).split(path.sep).join('/');
    const route = routeFromPageFile(rel);
    if (!frontmatterPrerendered(pageFile, output !== 'server')) add(routePattern(route));
  }

  if (/emdash\s*\(/.test(config)) {
    for (const prefix of readMediaPathPrefixes(projectPath)) add(prefixPattern(prefix));
    if (workerOwnsEmdash(projectPath)) add(prefixPattern('/_emdash'));
  }
  if (output === 'server') add(prefixPattern('/_image'));

  return Array.from(byLabel.values());
}

function pageAnchors(htmlFile) {
  const root = parse(fs.readFileSync(htmlFile, 'utf8'));
  return root
    .querySelectorAll('a')
    .map((node) => node.getAttribute('href'))
    .filter((href) => typeof href === 'string');
}

// Skip fragments, non-http schemes and other hosts without fetching.
// Invalid page targets remain named failures so the scan can continue.
function hrefTarget(href, pageUrl, host) {
  const trimmed = href.trim();
  if (trimmed === '' || trimmed.startsWith('#')) return { status: 'skip' };
  const scheme = trimmed.match(HREF_SCHEME);
  if (scheme !== null && !HTTP_SCHEME.test(scheme[1])) return { status: 'skip' };
  if (!URL.canParse(trimmed, pageUrl)) return { status: 'invalid' };
  const url = new URL(trimmed, pageUrl);
  if (!HTTP_SCHEME.test(url.protocol.slice(0, -1))) return { status: 'skip' };
  if (url.host !== host) return { status: 'skip' };
  return { status: 'target', pathname: url.pathname };
}

function resolveHref(pathname, context) {
  const target = findTarget(pathname, context);
  if (target.status === 'found') return { status: 'ok' };
  if (target.status === 'invalid') return { status: 'missing', detail: 'invalid-pathname' };
  const redirect = followRedirect(pathname, context);
  if (redirect !== null) return redirect;
  const pattern = matchPattern(target.key, context.patterns);
  if (pattern !== null) return { status: 'unproven', pattern };
  return { status: 'missing', detail: 'no-built-file' };
}

function recordUnproven(unproven, label, href) {
  const entry = unproven.get(label) || { count: 0, examples: [] };
  entry.count += 1;
  if (entry.examples.length < EXAMPLE_LIMIT) entry.examples.push(href);
  unproven.set(label, entry);
}

// verifyProject(projectPath, distRoot) -> exit code 0|1.
// Prints HREF_TARGET_MISSING:<page>:<href>:<detail> and
// HREF_TARGET_UNPROVEN:<pattern>:<count>:<examples> findings on stderr.
function verifyProject(projectPath, distPath) {
  const dist = assertDistRoot(projectPath, distPath);
  if (dist.error) {
    console.error(`${dist.error.code}: ${dist.error.message}`);
    return 1;
  }

  let htmlFiles;
  try {
    htmlFiles = walkHtmlFiles(dist.distRoot);
  } catch (error) {
    if (error instanceof MetaSliceDistError) {
      console.error(error.message);
      return 1;
    }
    throw error;
  }

  const policyResult = readUrlPolicy(dist.distRoot);
  if (policyResult.error) {
    console.error(`${policyResult.error.code}:${policyResult.error.detail}`);
    return 1;
  }
  const policy = policyResult.policy;
  const base = basePathname(policy);
  const redirects = readRedirectRules(dist.distRoot, policy, base);
  const context = {
    base,
    distRoot: dist.distRoot,
    builtRoutes: builtRouteKeys(dist.distRoot, policy, htmlFiles, base),
    redirects: redirects.rules,
    patterns: readServerPatterns(projectPath)
  };

  const missing = [];
  const unproven = new Map();
  for (const htmlFile of htmlFiles) {
    const rel = path.relative(dist.distRoot, htmlFile).split(path.sep).join('/');
    const pageUrl = fileUrl(rel, policy);
    const pageRoute = routeKey(new URL(pageUrl).pathname, base);
    for (const href of pageAnchors(htmlFile)) {
      const target = hrefTarget(href, pageUrl, new URL(policy.site).host);
      if (target.status === 'skip') continue;
      const outcome = target.status === 'invalid'
        ? { status: 'missing', detail: 'invalid-url' }
        : resolveHref(target.pathname, context);
      if (outcome.status === 'ok') continue;
      if (outcome.status === 'unproven') {
        recordUnproven(unproven, outcome.pattern, href);
        continue;
      }
      missing.push(`HREF_TARGET_MISSING:${pageRoute}:${href}:${outcome.detail}`);
    }
  }

  for (const line of missing) console.error(line);
  for (const line of redirects.findings) console.error(line);
  const patterns = Array.from(unproven.entries()).sort((left, right) => (left[0] < right[0] ? -1 : 1));
  for (const [label, entry] of patterns) {
    console.error(`HREF_TARGET_UNPROVEN:${label}:${entry.count}:${entry.examples.join(',')}`);
  }

  if (missing.length === 0 && patterns.length === 0 && redirects.findings.length === 0) {
    console.log('href-gate: ok');
    return 0;
  }
  console.log(`href-gate: ${missing.length} missing, ${patterns.length} unproven patterns`);
  return missing.length === 0 && redirects.findings.length === 0 ? 0 : 1;
}

function captureRun(projectPath, distPath) {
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

  const status = verifyProject(projectPath, distPath);
  console.error = originalError;
  console.log = originalLog;

  return { status, errors, logs };
}

function sortedStrings(values) {
  return Array.from(values).sort();
}

function expectCase(name, fixtureRoot, spec) {
  const projectDir = spec.projectRel
    ? path.join(fixtureRoot, spec.projectRel)
    : path.join(fixtureRoot, name, 'project');
  const distDir = spec.distRel === undefined
    ? path.join(projectDir, 'dist')
    : spec.distRel === null
      ? null
      : path.join(projectDir, spec.distRel);

  if (spec.agreement === true) {
    return runAgreementCase(name) ? 0 : 1;
  }

  const result = captureRun(projectDir, distDir);
  const missing = result.errors.filter((line) => line.startsWith('HREF_TARGET_MISSING:'));
  const grouped = result.errors.filter((line) => line.startsWith('HREF_TARGET_GROUPED:'));
  const unproven = result.errors.filter((line) => line.startsWith('HREF_TARGET_UNPROVEN:'));

  if (result.status !== spec.status) {
    console.error(`${name}: expected exit ${spec.status}, got ${result.status}`);
    return 1;
  }
  const expectedMissing = sortedStrings(spec.missing ?? []);
  if (JSON.stringify(sortedStrings(missing)) !== JSON.stringify(expectedMissing)) {
    console.error(`${name}: expected missing ${JSON.stringify(expectedMissing)}, got ${JSON.stringify(sortedStrings(missing))}`);
    return 1;
  }
  const expectedGrouped = sortedStrings(spec.grouped ?? []);
  if (spec.grouped !== undefined && JSON.stringify(sortedStrings(grouped)) !== JSON.stringify(expectedGrouped)) {
    console.error(`${name}: expected grouped ${JSON.stringify(expectedGrouped)}, got ${JSON.stringify(sortedStrings(grouped))}`);
    return 1;
  }
  if (spec.grouped === undefined && grouped.length > 0) {
    console.error(`${name}: unexpected grouped ${JSON.stringify(grouped)}`);
    return 1;
  }
  for (const entry of spec.unproven ?? []) {
    const [rawPattern, count] = entry.split('@');
    const pattern = rawPattern.replace(/^HREF_TARGET_UNPROVEN:/, '');
    const hit = unproven.some((line) => {
      const parts = line.split(':');
      return parts[1] === pattern && (count === undefined || parts[2] === count);
    });
    if (!hit) {
      console.error(`${name}: expected unproven ${entry}, got ${JSON.stringify(unproven)}`);
      return 1;
    }
  }
  if (spec.unproven === undefined && unproven.length > 0) {
    console.error(`${name}: unexpected unproven ${JSON.stringify(unproven)}`);
    return 1;
  }
  if (spec.errorPrefix && !result.errors.some((line) => line.startsWith(spec.errorPrefix))) {
    console.error(`${name}: expected finding ${spec.errorPrefix}`);
    return 1;
  }
  return 0;
}

function functionSource(filePath, functionName) {
  const source = fs.readFileSync(filePath, 'utf8');
  const start = source.indexOf(`function ${functionName}(`);
  if (start < 0) return null;
  const openBrace = source.indexOf('{', start);
  let depth = 0;
  for (let index = openBrace; index < source.length; index++) {
    if (source[index] === '{') depth += 1;
    if (source[index] === '}') depth -= 1;
    if (depth === 0) return source.slice(start, index + 1);
  }
  return null;
}

function runAgreementCase(name) {
  const slicePath = path.join(__dirname, 'sitemap-slice.js');
  const kitPath = path.join(__dirname, '..', 'kit', 'pattern-sitemap-finalizer.cjs');
  const slice = functionSource(slicePath, 'normalizePathname');
  const kit = functionSource(kitPath, 'normalizePathname');
  if (slice === null || kit === null || slice !== kit) {
    console.error(`${name}: normalizePathname copies differ between sitemap-slice.js and pattern-sitemap-finalizer.cjs`);
    return false;
  }
  return true;
}

const SELF_TEST_CASES = [
  { name: 'missing-target', status: 1, missing: ['HREF_TARGET_MISSING:/:/gone:no-built-file:/gone', 'HREF_TARGET_MISSING:/products/widget-a:/gone-sub:no-built-file:/gone-sub'], grouped: ['HREF_TARGET_GROUPED:/gone:https://fixture-href-gate.test/gone:1', 'HREF_TARGET_GROUPED:/gone-sub:https://fixture-href-gate.test/gone-sub:1'] },
  { name: 'ok-variations', status: 1, missing: ['HREF_TARGET_MISSING:/:/About:variant-of:/about', 'HREF_TARGET_MISSING:/:/about.html:variant-of:/about', 'HREF_TARGET_MISSING:/:/about/:variant-of:/about', 'HREF_TARGET_MISSING:/:/old-about:redirect-final:/about', 'HREF_TARGET_MISSING:/:/products/widget-a/:variant-of:/products/widget-a'], grouped: ['HREF_TARGET_GROUPED:/About:https://fixture-href-gate.test/about:1', 'HREF_TARGET_GROUPED:/about.html:https://fixture-href-gate.test/about:1', 'HREF_TARGET_GROUPED:/about/:https://fixture-href-gate.test/about:1', 'HREF_TARGET_GROUPED:/old-about:https://fixture-href-gate.test/about:1', 'HREF_TARGET_GROUPED:/products/widget-a/:https://fixture-href-gate.test/products/widget-a:1'] },
  { name: 'base-pass', status: 1, missing: ['HREF_TARGET_MISSING:/docs/:/docs:variant-of:/docs/', 'HREF_TARGET_MISSING:/docs/:/products/widget-a:variant-of:/docs/products/widget-a', 'HREF_TARGET_MISSING:/docs/about:/docs/products/widget-a/:variant-of:/docs/products/widget-a'], grouped: ['HREF_TARGET_GROUPED:/docs:https://fixture-href-gate.test/docs/:1', 'HREF_TARGET_GROUPED:/docs/products/widget-a/:https://fixture-href-gate.test/docs/products/widget-a:1', 'HREF_TARGET_GROUPED:/products/widget-a:https://fixture-href-gate.test/docs/products/widget-a:1'] },
  { name: 'redirect-missing-terminal', status: 1, missing: ['HREF_TARGET_MISSING:/:/dead:redirect-terminal-missing:/gone', 'HREF_TARGET_MISSING:/:/old:redirect-final:/real'], grouped: ['HREF_TARGET_GROUPED:/dead:https://fixture-href-gate.test/gone:1', 'HREF_TARGET_GROUPED:/old:https://fixture-href-gate.test/real:1'] },
  { name: 'same-site-redirect', status: 1, missing: ['HREF_TARGET_MISSING:/:/absolute-built:redirect-final:/real', 'HREF_TARGET_MISSING:/:/dead:redirect-terminal-missing:/gone', 'HREF_TARGET_MISSING:/:/external:redirect-final:https://other-site.example/anything', 'HREF_TARGET_MISSING:/:/old:redirect-final:/real', 'HREF_TARGET_MISSING:/:/proto-missing:redirect-terminal-missing:/gone', 'HREF_TARGET_MISSING:/:/protocol-built:redirect-final:/real'], grouped: ['HREF_TARGET_GROUPED:/absolute-built:https://fixture-href-gate.test/real:1', 'HREF_TARGET_GROUPED:/dead:https://fixture-href-gate.test/gone:1', 'HREF_TARGET_GROUPED:/external:https://other-site.example/anything:1', 'HREF_TARGET_GROUPED:/old:https://fixture-href-gate.test/real:1', 'HREF_TARGET_GROUPED:/proto-missing:https://fixture-href-gate.test/gone:1', 'HREF_TARGET_GROUPED:/protocol-built:https://fixture-href-gate.test/real:1'] },
  { name: 'redirect-chains', status: 1, missing: ['HREF_TARGET_MISSING:/:/ghost:no-built-file:/missing', 'HREF_TARGET_MISSING:/:/go:redirect-final:https://example.com/', 'HREF_TARGET_MISSING:/:/old:redirect-final:/new', 'HREF_TARGET_MISSING:/:/shadow:redirect-map-shadows-built-page:/new'], grouped: ['HREF_TARGET_GROUPED:/ghost:https://fixture-href-gate.test/missing:1', 'HREF_TARGET_GROUPED:/go:https://example.com/:1', 'HREF_TARGET_GROUPED:/old:https://fixture-href-gate.test/new:1', 'HREF_TARGET_GROUPED:/shadow:https://fixture-href-gate.test/new:1'] },
  { name: 'site-links', status: 1, missing: ['HREF_TARGET_MISSING:/:http://www.example.com/about:site-url-final:https://www.example.com/about', 'HREF_TARGET_MISSING:/:https://example.com/about:site-url-final:https://www.example.com/about'], grouped: ['HREF_TARGET_GROUPED:http://www.example.com/about:https://www.example.com/about:1', 'HREF_TARGET_GROUPED:https://example.com/about:https://www.example.com/about:1'] },
  { name: 'encoding', status: 1, missing: ['HREF_TARGET_MISSING:/:/caf%C3%A9/:variant-of:/caf%C3%A9'], grouped: ['HREF_TARGET_GROUPED:/caf%C3%A9/:https://fixture-href-gate.test/caf%C3%A9:1'] },
  { name: 'grouped-summary', status: 1, missing: ['HREF_TARGET_MISSING:/a:/about/:variant-of:/about', 'HREF_TARGET_MISSING:/b:/about/:variant-of:/about', 'HREF_TARGET_MISSING:/c:/about/:variant-of:/about', 'HREF_TARGET_MISSING:/d/e:/about/:variant-of:/about', 'HREF_TARGET_MISSING:/:widget-b:no-built-file:/widget-b', 'HREF_TARGET_MISSING:/d/e:widget-b:no-built-file:/d/widget-b'], grouped: ['HREF_TARGET_GROUPED:/about/:https://fixture-href-gate.test/about:4', 'HREF_TARGET_GROUPED:widget-b:https://fixture-href-gate.test/widget-b:1', 'HREF_TARGET_GROUPED:widget-b:https://fixture-href-gate.test/d/widget-b:1'] },
  { name: 'redirect-loop', status: 1, missing: ['HREF_TARGET_MISSING:/:/a:redirect-loop'], grouped: ['HREF_TARGET_GROUPED:/a:-:1'] },
  { name: 'ssr-pattern', status: 0, unproven: ['HREF_TARGET_UNPROVEN:/locations/[slug]@2'] },
  { name: 'ssr-missing', status: 1, missing: ['HREF_TARGET_MISSING:/:/gone:no-built-file:/gone'], grouped: ['HREF_TARGET_GROUPED:/gone:https://fixture-href-gate.test/gone:1'], unproven: ['HREF_TARGET_UNPROVEN:/locations/[slug]@1'] },
  { name: 'commented-prerender', status: 0, unproven: ['HREF_TARGET_UNPROVEN:/products/[slug]@1'] },
  { name: 'static-family', status: 1, missing: ['HREF_TARGET_MISSING:/:/products/zz:no-built-file:/products/zz'], grouped: ['HREF_TARGET_GROUPED:/products/zz:https://fixture-href-gate.test/products/zz:1'] },
  { name: 'getstaticpaths-family', status: 1, missing: ['HREF_TARGET_MISSING:/:/products/zz:no-built-file:/products/zz'], grouped: ['HREF_TARGET_GROUPED:/products/zz:https://fixture-href-gate.test/products/zz:1'] },
  { name: 'emdash-media', status: 0, unproven: ['HREF_TARGET_UNPROVEN:/_emdash@1', 'HREF_TARGET_UNPROVEN:/_emdash/api/media/file/@1', 'HREF_TARGET_UNPROVEN:/_image@1'] },
  { name: 'zero-pages', status: 1, errorPrefix: 'EMPTY_DIST' },
  { name: 'missing-input', status: 1, errorPrefix: 'DIST_ROOT_NOT_FOUND' },
  { name: 'malformed-targets', status: 1, missing: ['HREF_TARGET_MISSING:/:/docs/100%-off.pdf:invalid-pathname', 'HREF_TARGET_MISSING:/:http://[:invalid-url', 'HREF_TARGET_MISSING:/:/bad-redirect:redirect-terminal-missing:http://[', 'HREF_TARGET_MISSING:/:/gone:no-built-file:/gone'], grouped: ['HREF_TARGET_GROUPED:/bad-redirect:http://[:1', 'HREF_TARGET_GROUPED:/gone:https://fixture-href-gate.test/gone:1'], errorPrefix: 'HREF_REDIRECT_INVALID:1:' },
  { name: 'no-links', status: 0 },
  { name: 'dangling-target', projectRel: '../nav-closure/dangling-target/project', status: 1, missing: ['HREF_TARGET_MISSING:/:/missing:no-built-file:/missing'], grouped: ['HREF_TARGET_GROUPED:/missing:https://example.com/missing:1'] },
  { name: 'url-form-agreement', agreement: true }
];

function selfTest(onlyName) {
  const fixtureRoot = process.env.HREF_GATE_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'href-gate');
  const cases = onlyName === undefined
    ? SELF_TEST_CASES
    : SELF_TEST_CASES.filter((spec) => spec.name === onlyName);
  if (cases.length === 0) {
    console.error(`self-test: unknown case ${onlyName}`);
    return 1;
  }

  let failures = 0;
  for (const spec of cases) {
    if (expectCase(spec.name, fixtureRoot, spec) !== 0) failures += 1;
  }
  if (failures > 0) return 1;

  console.log('[PASS] href-gate fixtures verified');
  return 0;
}

const args = process.argv.slice(2);
const selfTestIndex = args.indexOf('--self-test');
if (selfTestIndex >= 0) {
  const next = args[selfTestIndex + 1];
  process.exit(selfTest(next !== undefined && !next.startsWith('--') ? next : undefined));
}

const parsedDist = parseDistRoot(args);
if (parsedDist.error) {
  console.error(`${parsedDist.error.code}: ${parsedDist.error.message}`);
  process.exit(1);
}

const projectArg = args.find((arg) => !arg.startsWith('--') && arg !== parsedDist.distRoot);
if (projectArg === undefined) {
  console.error('Usage: verify-href-gate.js <project-path> --dist-root <abs-path>');
  process.exit(1);
}

const projectPath = path.resolve(projectArg);
const dist = assertDistRoot(projectPath, parsedDist.distRoot);
if (dist.error) {
  console.error(`${dist.error.code}: ${dist.error.message}`);
  process.exit(1);
}

process.exit(verifyProject(projectPath, dist.distRoot));

module.exports = {
  verifyProject
};
