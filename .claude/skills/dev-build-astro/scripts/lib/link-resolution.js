// Shared link-resolution machinery for the post-build verifiers: built-page
// and built-file sets, the _redirects chain walk, and the anchor readers.
// Extracted from verify-href-gate.js so verify-nav-closure.js can judge
// reachability over the same resolution semantics. Import-safe: this module
// runs no CLI on require.

const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');
const {
  walkHtmlFiles,
  MetaSliceDistError
} = require('../../../_shared/libraries/meta-slice');
const { fileUrl, readUrlPolicy } = require('../../../_shared/libraries/file-route');
const { normalizePathname } = require('../sitemap-slice');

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
        : { status: 'ok', resolved: resolved.pathname };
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
  if (context.builtPages.has(pathname)) return { status: 'ok', resolved: pathname };
  const variant = foldedMatch(pathname, context.base, context.builtPages);
  if (variant !== null) return { status: 'missing', detail: 'variant-of', resolved: variant };
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
    return { status: 'missing', detail: 'invalid-pathname' };
  }
  if (context.builtFiles.has(decoded)) return { status: 'ok', resolved: decoded };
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

function pageAnchors(htmlFile) {
  const root = parse(fs.readFileSync(htmlFile, 'utf8'));
  return root
    .querySelectorAll('a')
    .map((node) => node.getAttribute('href'))
    .filter((href) => typeof href === 'string');
}

// Element ids the built page renders server-side; the fragment check joins
// them against href fragments.
function pageIds(htmlFile) {
  const root = parse(fs.readFileSync(htmlFile, 'utf8'));
  return new Set(
    root
      .querySelectorAll('[id]')
      .map((node) => node.getAttribute('id'))
      .filter((id) => typeof id === 'string')
  );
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

module.exports = {
  REDIRECT_HOP_LIMIT,
  EXAMPLE_LIMIT,
  HREF_SCHEME,
  HTTP_SCHEME,
  basePathname,
  builtPageSet,
  builtFileSet,
  foldCandidates,
  foldedMatch,
  readRedirectRules,
  fileServed,
  terminalAccepted,
  walkChain,
  redirectOutcome,
  resolveHref,
  routePattern,
  prefixPattern,
  matchPattern,
  pageAnchors,
  pageIds,
  hrefTarget
};
