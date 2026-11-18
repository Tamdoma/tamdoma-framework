#!/usr/bin/env node

// href-gate: post-build link target check.
// Reads every <a href> in every built page and fails when a same-site target
// is proven missing. Resolution order per href: literal _redirects source,
// exact built-page fileUrl pathname, suggested-variant fold, non-HTML dist
// file, then server-route pattern (reported not-proven, never fails on its
// own). A 200-status redirect is the rewrite exception: it passes only when
// its resolved final target is accepted. Redirect sources containing '*' or
// ':' are skipped; splats and named placeholders cannot be matched as
// literal pathnames.
// Prevents a link to a page the build never produced sending visitors to a
// 404 (#201). Accepts only the exact built pathname, file targets such as
// PDFs, and redirects whose final target exists.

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
const { splitFrontmatter } = require('./lib/architecture/scan-helpers.js');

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

// Membership is exact: the raw fileUrl pathname (percent-encoded, base
// included, no folding). Built pages enter only through fileUrl.
function builtPageSet(distRoot, policy, htmlFiles) {
  const pathnames = new Set();
  for (const htmlFile of htmlFiles) {
    const rel = path.relative(distRoot, htmlFile).split(path.sep).join('/');
    pathnames.add(new URL(fileUrl(rel, policy)).pathname);
  }
  return pathnames;
}

function builtFileSet(distRoot, base) {
  return new Set(fs.readdirSync(distRoot, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.endsWith('.html'))
    .map((entry) => {
      const rel = path.relative(distRoot, path.join(entry.parentPath, entry.name)).split(path.sep).join('/');
      return (base === '/' ? '' : base) + '/' + rel;
    }));
}

// Suggestion fold: try shape variants of the encoded pathname against the
// exact built set, first hit wins. Candidates are tried in order
// .html-stripped (normalizePathname), /index.html-stripped, /index-stripped,
// slash-stripped/base-prepended, each on the lowercased then original
// pathname. This is the only place folding runs; it suggests, never validates.
function foldCandidates(pathname, base) {
  const variants = [pathname.toLowerCase(), pathname];
  const stripSuffix = (value, suffix) => (value.endsWith(suffix) ? value.slice(0, -suffix.length) || '/' : null);
  const candidates = [];
  for (const value of variants) candidates.push(normalizePathname(value));
  for (const value of variants) candidates.push(stripSuffix(value, '/index.html'));
  for (const value of variants) candidates.push(stripSuffix(value, '/index'));
  for (const value of variants) {
    const slashless = value.length > 1 && value.endsWith('/') ? value.slice(0, -1) : value;
    candidates.push(base === '/' ? slashless : (slashless === '/' || slashless === base ? base + '/' : base + slashless));
  }
  return candidates.filter((candidate) => candidate !== null);
}

function foldedMatch(pathname, base, routes) {
  for (const candidate of foldCandidates(pathname, base)) {
    if (routes.has(candidate)) return candidate;
  }
  return null;
}

// A rule whose target cannot parse still binds its source so the finding can
// name the intended final URL; the line is also reported as invalid.
function readRedirectRules(distRoot, policy) {
  const filePath = path.join(distRoot, '_redirects');
  const rules = new Map();
  const findings = [];
  if (!fs.existsSync(filePath)) return { rules, findings };
  const siteHost = new URL(policy.site).host;
  for (const [index, rawLine] of fs.readFileSync(filePath, 'utf8').split('\n').entries()) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) continue;
    const fields = line.split(/\s+/);
    if (fields.length < 2) {
      findings.push(`HREF_REDIRECT_INVALID:${index + 1}:${rawLine}`);
      continue;
    }
    const source = fields[0].startsWith('/') ? fields[0] : '/' + fields[0];
    if (source.includes('*') || source.includes(':')) continue;
    if (rules.has(source)) continue;
    const rule = {
      status: fields[2] === undefined ? '' : fields[2],
      external: false,
      target: null,
      targetPathname: null,
      invalidTarget: null
    };
    if (URL.canParse(fields[1], policy.site)) {
      rule.target = new URL(fields[1], policy.site);
      rule.external = rule.target.host !== siteHost;
      rule.targetPathname = rule.target.pathname;
    } else {
      findings.push(`HREF_REDIRECT_INVALID:${index + 1}:${rawLine}`);
      rule.invalidTarget = fields[1];
    }
    rules.set(source, rule);
  }
  return { rules, findings };
}

// Non-HTML file membership uses full based pathnames after one decode.
function fileServed(pathname, context) {
  try {
    return context.builtFiles.has(decodeURIComponent(pathname));
  } catch (error) {
    if (error instanceof URIError) return false;
    throw error;
  }
}

function terminalAccepted(pathname, context) {
  return context.builtPages.has(pathname) || fileServed(pathname, context);
}

// Walks _redirects from a target pathname to the chain terminal: the first
// non-rule pathname (classified accepted/unproven/plain), an external URL, an
// unparseable target string, or a loop back into the chain.
function walkChain(source, context) {
  const visited = new Set([source]);
  let pathname = source;
  for (let hop = 0; hop <= REDIRECT_HOP_LIMIT; hop++) {
    const rule = context.redirects.get(pathname);
    if (rule === undefined) {
      if (terminalAccepted(pathname, context)) return { kind: 'terminal', pathname, accepted: true };
      const pattern = matchPattern(pathname.toLowerCase(), context.patterns);
      if (pattern !== null) return { kind: 'unproven', pattern };
      return { kind: 'terminal', pathname, accepted: false };
    }
    if (rule.status === '404' || rule.status === '410') return { kind: 'gone', pathname };
    if (rule.invalidTarget !== null) return { kind: 'terminal', pathname: rule.invalidTarget };
    if (rule.external) return { kind: 'external', url: rule.target.href };
    if (visited.has(rule.targetPathname)) return { kind: 'loop' };
    visited.add(rule.targetPathname);
    pathname = rule.targetPathname;
  }
  return { kind: 'loop' };
}

// Redirect outcome for a literal source. A 200 rewrite passes only when its
// final target is accepted; every other status fails naming the resolved
// final URL. A source the build or dist already serves is reported as
// shadowed by the map.
function redirectOutcome(source, rule, context) {
  const shadow = terminalAccepted(source, context);
  const wrapped = (detail, resolved) => shadow
    ? { status: 'missing', detail: 'redirect-map-shadows-built-page', resolved }
    : { status: 'missing', detail, resolved };

  const resolved = walkChain(source, context);

  if (resolved.kind === 'loop') return { status: 'missing', detail: 'redirect-loop' };
  if (resolved.kind === 'unproven') return { status: 'unproven', pattern: resolved.pattern };
  if (resolved.kind === 'gone') return wrapped('redirect-terminal-missing', resolved.pathname);

  if (rule.status === '200') {
    if (resolved.kind === 'external') return wrapped('redirect-final', resolved.url);
    if (resolved.accepted) {
      return shadow
        ? { status: 'missing', detail: 'redirect-map-shadows-built-page', resolved: resolved.pathname }
        : { status: 'ok' };
    }
    return wrapped('no-built-file', resolved.pathname);
  }
  const value = resolved.kind === 'external' ? resolved.url : resolved.pathname;
  const detail = resolved.kind === 'external' || resolved.accepted ? 'redirect-final' : 'redirect-terminal-missing';
  return wrapped(detail, value);
}

function resolveHref(pathname, context) {
  const rule = context.redirects.get(pathname);
  if (rule !== undefined) return redirectOutcome(pathname, rule, context);
  if (context.builtPages.has(pathname)) return { status: 'ok' };
  const variant = foldedMatch(pathname, context.base, context.builtPages);
  if (variant !== null) return { status: 'missing', detail: 'variant-of', resolved: variant };
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
    return { status: 'missing', detail: 'invalid-pathname' };
  }
  if (context.builtFiles.has(decoded)) return { status: 'ok' };
  const fileVariant = foldedMatch(decoded, context.base, context.builtFiles);
  if (fileVariant !== null) return { status: 'missing', detail: 'variant-of', resolved: fileVariant };
  const pattern = matchPattern(pathname.toLowerCase(), context.patterns);
  if (pattern !== null) return { status: 'unproven', pattern };
  return { status: 'missing', detail: 'no-built-file', resolved: pathname };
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
  const code = filePath.endsWith('.astro') ? splitFrontmatter(source).frontmatter : source;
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

// Skip fragments, non-http schemes and foreign hosts without fetching.
// Same-site means same scheme AND host. A scheme difference or a www/apex
// twin host fails naming the canonical final URL under the site origin;
// invalid page targets remain named failures so the scan can continue.
function hrefTarget(href, pageUrl, site) {
  const trimmed = href.trim();
  if (trimmed === '' || trimmed.startsWith('#')) return { status: 'skip' };
  const scheme = trimmed.match(HREF_SCHEME);
  if (scheme !== null && !HTTP_SCHEME.test(scheme[1])) return { status: 'skip' };
  if (!URL.canParse(trimmed, pageUrl)) return { status: 'invalid' };
  const url = new URL(trimmed, pageUrl);
  if (!HTTP_SCHEME.test(url.protocol.slice(0, -1))) return { status: 'skip' };
  const siteUrl = new URL(site);
  const bare = (host) => (host.startsWith('www.') ? host.slice(4) : host);
  if (url.host === siteUrl.host && url.protocol === siteUrl.protocol) {
    return { status: 'target', pathname: url.pathname };
  }
  if (url.host === siteUrl.host || bare(url.host) === bare(siteUrl.host)) {
    return { status: 'mismatch', resolved: siteUrl.origin + url.pathname };
  }
  return { status: 'skip' };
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
  const redirects = readRedirectRules(dist.distRoot, policy);
  const context = {
    base,
    builtPages: builtPageSet(dist.distRoot, policy, htmlFiles),
    builtFiles: builtFileSet(dist.distRoot, base),
    redirects: redirects.rules,
    patterns: readServerPatterns(projectPath)
  };

  const missing = [];
  const groups = new Map();
  const unproven = new Map();
  for (const htmlFile of htmlFiles) {
    const rel = path.relative(dist.distRoot, htmlFile).split(path.sep).join('/');
    const pageUrl = fileUrl(rel, policy);
    const pageRoute = new URL(pageUrl).pathname;
    for (const href of pageAnchors(htmlFile)) {
      const target = hrefTarget(href, pageUrl, policy.site);
      if (target.status === 'skip') continue;
      const outcome = target.status === 'invalid'
        ? { status: 'missing', detail: 'invalid-url' }
        : target.status === 'mismatch'
          ? { status: 'missing', detail: 'site-url-final', resolved: target.resolved }
          : resolveHref(target.pathname, context);
      if (outcome.status === 'ok') continue;
      if (outcome.status === 'unproven') {
        recordUnproven(unproven, outcome.pattern, href);
        continue;
      }
      const detail = outcome.resolved === undefined
        ? outcome.detail
        : outcome.detail + ':' + outcome.resolved;
      missing.push(`HREF_TARGET_MISSING:${pageRoute}:${href}:${detail}`);
      if (outcome.resolved !== undefined || outcome.detail === 'redirect-loop') {
        const key = href + '\n' + (outcome.resolved === undefined ? '-' : outcome.resolved);
        groups.set(key, (groups.get(key) || 0) + 1);
      }
    }
  }

  for (const line of missing) console.error(line);
  const grouped = Array.from(groups.entries())
    .map(([key, count]) => {
      const [href, resolved] = key.split('\n');
      const absolute = resolved === '-' || !URL.canParse(resolved, policy.site)
        ? resolved
        : new URL(resolved, policy.site).href;
      return { href, resolved: absolute, count };
    })
    .sort((left, right) => (left.href === right.href
      ? (left.resolved < right.resolved ? -1 : left.resolved === right.resolved ? 0 : 1)
      : (left.href < right.href ? -1 : 1)));
  for (const entry of grouped) {
    console.error(`HREF_TARGET_GROUPED:${entry.href}:${entry.resolved}:${entry.count}`);
  }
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
  { name: 'redirect-static-pattern', status: 1, missing: ['HREF_TARGET_MISSING:/:/old:redirect-final:/locations/london'], grouped: ['HREF_TARGET_GROUPED:/old:https://fixture-href-gate.test/locations/london:1'], unproven: ['HREF_TARGET_UNPROVEN:/locations/[slug]@2'] },
  { name: 'redirect-gone', status: 1, missing: ['HREF_TARGET_MISSING:/:/proxy:redirect-terminal-missing:/retired', 'HREF_TARGET_MISSING:/:/proxy404:redirect-terminal-missing:/not-found', 'HREF_TARGET_MISSING:/:/old:redirect-terminal-missing:/retired', 'HREF_TARGET_MISSING:/:/retired:redirect-terminal-missing:/retired', 'HREF_TARGET_MISSING:/:/not-found:redirect-terminal-missing:/not-found'], grouped: ['HREF_TARGET_GROUPED:/proxy:https://fixture-href-gate.test/retired:1', 'HREF_TARGET_GROUPED:/proxy404:https://fixture-href-gate.test/not-found:1', 'HREF_TARGET_GROUPED:/old:https://fixture-href-gate.test/retired:1', 'HREF_TARGET_GROUPED:/retired:https://fixture-href-gate.test/retired:1', 'HREF_TARGET_GROUPED:/not-found:https://fixture-href-gate.test/not-found:1'] },
  { name: 'file-exactness', status: 1, missing: ['HREF_TARGET_MISSING:/docs/:/docs/spec.pdf/:variant-of:/docs/spec.pdf', 'HREF_TARGET_MISSING:/docs/:/spec.pdf:variant-of:/docs/spec.pdf', 'HREF_TARGET_MISSING:/docs/:/docs/slash-proxy:no-built-file:/docs/spec.pdf/', 'HREF_TARGET_MISSING:/docs/:/docs/unbased-proxy:no-built-file:/spec.pdf'], grouped: ['HREF_TARGET_GROUPED:/docs/spec.pdf/:https://fixture-href-gate.test/docs/spec.pdf:1', 'HREF_TARGET_GROUPED:/spec.pdf:https://fixture-href-gate.test/docs/spec.pdf:1', 'HREF_TARGET_GROUPED:/docs/slash-proxy:https://fixture-href-gate.test/docs/spec.pdf/:1', 'HREF_TARGET_GROUPED:/docs/unbased-proxy:https://fixture-href-gate.test/spec.pdf:1'] },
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
  { name: 'fence-string', status: 1, missing: ['HREF_TARGET_MISSING:/:/gone:no-built-file:/gone'], grouped: ['HREF_TARGET_GROUPED:/gone:https://fixture-href-gate.test/gone:1'], unproven: ['HREF_TARGET_UNPROVEN:/locations/[slug]@2'] },
  { name: 'fence-eof', status: 0, unproven: ['HREF_TARGET_UNPROVEN:/locations/[slug]@1'] },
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
