/**
 * effective-policy.ts (csp-effective-policy-check U1, plan D1/D4/D5/D6)
 *
 * Shared CSP effective-policy evaluator: computes which directive governs a
 * request kind per CSP3 fallback chains, whether each enforced policy
 * occurrence allows a collected request, and whether shipped policy text
 * grants a Lens review origin (D6). Reuses the parser contract from
 * integrations/lens/review-csp-contract.ts; the URL source matcher below is
 * the check's own, following that contract's host-source semantics plus the
 * brief's path-prefix approximation.
 */

import * as fs from 'fs';
import * as path from 'path';
import { parse as parseHtml } from 'node-html-parser';
import {
  REVIEW_API_ORIGIN,
  REVIEW_SCRIPT_ORIGIN,
  REVIEW_STYLESHEET_ORIGIN,
  ReviewCspSyntaxError,
  parsePolicy,
  parsePolicyList,
  type ReviewCspPolicyOccurrence,
} from '../../../../../integrations/lens/review-csp-contract';
import { BOTPOISON_API_ORIGIN } from './scripts/write-policy';

export type EvaluationKind =
  | 'script' | 'inline-script' | 'stylesheet' | 'inline-style' | 'inline-style-element'
  | 'image' | 'font' | 'fetch' | 'media' | 'iframe' | 'object' | 'form';

export interface CollectedRequest { route: string; url: string; kind: EvaluationKind }

export interface PolicyFinding {
  route: string;
  request_url: string;
  request_kind: string;
  directive: string;
  policy_source: 'header' | 'meta';
  verdict: 'blocked' | 'review_grant';
  detail: string;
}

// CSP3 fallback chains. The collector emits inline-script only for inline
// <script> blocks (event-handler attributes are not collected), so it sits on
// the -elem chain per CSP3. Style attributes and elements retain distinct
// kinds so their specific directives govern independently.
const DIRECTIVE_CHAINS: Readonly<Record<EvaluationKind, readonly string[]>> = {
  script: ['script-src-elem', 'script-src', 'default-src'],
  'inline-script': ['script-src-elem', 'script-src', 'default-src'],
  stylesheet: ['style-src-elem', 'style-src', 'default-src'],
  'inline-style': ['style-src-attr', 'style-src', 'default-src'],
  'inline-style-element': ['style-src-elem', 'style-src', 'default-src'],
  image: ['img-src', 'default-src'],
  font: ['font-src', 'default-src'],
  fetch: ['connect-src', 'default-src'],
  media: ['media-src', 'default-src'],
  iframe: ['frame-src', 'child-src', 'default-src'],
  object: ['object-src', 'default-src'],
  form: ['form-action'],
};

const INLINE_KINDS: ReadonlySet<EvaluationKind> = new Set(['inline-script', 'inline-style', 'inline-style-element']);

export function directiveChain(kind: EvaluationKind): string[] {
  return [...DIRECTIVE_CHAINS[kind]];
}

export function effectivePolicy(
  policies: readonly ReviewCspPolicyOccurrence[],
  kind: EvaluationKind,
): { governingDirective: string | null; allowedSources: string[] }[] {
  const chain = DIRECTIVE_CHAINS[kind];
  return policies.map((occurrence) => {
    const governing = chain
      .map((name) => occurrence.policy.directives.find((directive) => directive.name === name))
      .find((directive) => directive !== undefined);
    return {
      governingDirective: governing?.name ?? null,
      allowedSources: governing === undefined ? [] : [...governing.sources],
    };
  });
}

// ---------------------------------------------------------------------------
// URL source matching (review-csp-contract semantics + path-prefix rule).

type HostSource = {
  scheme: string | null;
  host: string;
  port: string | null;
  path: string | null;
};

const HOST_SOURCE_PATTERN = /^(?:([a-z][a-z0-9+.-]*:)\/\/)?(\*|(?:\*\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*)(?::(\*|[0-9]+))?(\/[^\s?#]*)?$/i;

const looksLikeMalformedHostSource = (source: string): boolean => source.includes('://')
  || source.includes('*')
  || (!source.startsWith("'") && source.includes('.'));

function parseHostSource(source: string, policyText: string): HostSource | null {
  const match = HOST_SOURCE_PATTERN.exec(source);
  if (match === null) {
    if (looksLikeMalformedHostSource(source)) {
      throw new ReviewCspSyntaxError('CSP host source is malformed', policyText);
    }
    return null;
  }
  const port = match[3] ?? null;
  if (port !== null && port !== '*' && Number(port) > 65535) {
    throw new ReviewCspSyntaxError('CSP host source port is malformed', policyText);
  }
  return {
    scheme: match[1]?.toLowerCase() ?? null,
    host: match[2].toLowerCase(),
    port,
    path: match[4] ?? null,
  };
}

const hostMatches = (sourceHost: string, urlHost: string): boolean => sourceHost === '*'
  || sourceHost === urlHost
  || (sourceHost.startsWith('*.')
    && urlHost.endsWith(sourceHost.slice(1))
    && urlHost !== sourceHost.slice(2));

const effectivePort = (url: URL): string => url.port || (url.protocol === 'https:' ? '443' : '80');

const portMatches = (sourcePort: string | null, url: URL): boolean => {
  if (sourcePort === '*') return true;
  return sourcePort === null ? url.port === '' : sourcePort === effectivePort(url);
};

// A host-source path, when present, must be a prefix of the request path
// (approximation: real CSP path matching has more rules; good enough for a
// check that flags under-allowance).
function hostSourceMatchesUrl(source: HostSource, url: URL): boolean {
  if (source.scheme !== null && source.scheme !== url.protocol) return false;
  if (!hostMatches(source.host, url.hostname)) return false;
  if (!portMatches(source.port, url)) return false;
  return source.path === null || url.pathname.startsWith(source.path);
}

// Matches one source expression against a concrete request URL. Keyword
// sources ('unsafe-inline', nonces, hashes) never match URLs; 'self'
// compares origins against the page origin.
export function sourceMatchesUrl(source: string, pageOrigin: string, url: URL, policyText: string): boolean {
  const normalized = source.toLowerCase();
  if (normalized === "'self'") return url.origin === pageOrigin;
  if (normalized === "'none'") return false;
  if (normalized === '*') return url.protocol === 'https:' || url.protocol === 'http:';
  if (url.protocol === normalized) return true;
  const hostSource = parseHostSource(normalized, policyText);
  return hostSource !== null && hostSourceMatchesUrl(hostSource, url);
}

function requestAllowedBySources(
  sources: readonly string[],
  kind: EvaluationKind,
  pageOrigin: string,
  url: URL | null,
  policyText: string,
): boolean {
  if (INLINE_KINDS.has(kind)) {
    return sources.some((source) => source.toLowerCase() === "'unsafe-inline'");
  }
  if (url === null) return false;
  return sources.some((source) => sourceMatchesUrl(source, pageOrigin, url, policyText));
}

// ---------------------------------------------------------------------------
// Review-grant scan (D6): the production policy must not grant a Lens review
// origin. A source counts as a grant when it is a host-source that matches the
// origin (exact host, wildcard parent domain, scheme/port/path compatible).
// Bare '*' and bare scheme sources are excluded: they are a different problem
// class (open policy), not a shipped review grant.

const REVIEW_ORIGINS = [REVIEW_SCRIPT_ORIGIN, REVIEW_STYLESHEET_ORIGIN, REVIEW_API_ORIGIN] as const;

export function reviewGrantFindings(
  policies: readonly ReviewCspPolicyOccurrence[],
  route: string,
): PolicyFinding[] {
  const findings: PolicyFinding[] = [];
  for (const occurrence of policies) {
    for (const directive of occurrence.policy.directives) {
      for (const origin of REVIEW_ORIGINS) {
        const url = new URL(origin + '/');
        const source = directive.sources.find((candidate) => {
          const hostSource = parseHostSource(candidate.toLowerCase(), occurrence.policy.text);
          return hostSource !== null && hostSource.host !== '*' && hostSourceMatchesUrl(hostSource, url);
        });
        if (source === undefined) continue;
        findings.push({
          route,
          request_url: origin,
          request_kind: 'policy',
          directive: directive.name,
          policy_source: occurrence.source,
          verdict: 'review_grant',
          detail: 'policy grants review origin ' + origin
            + ' via directive ' + directive.name
            + ' (source ' + JSON.stringify(source) + ', '
            + occurrence.source + ' policy ' + occurrence.index + ')',
        });
      }
    }
  }
  return findings;
}

// ---------------------------------------------------------------------------
// Request collection from a built dist tree.

type PageFile = { route: string; file: string };

// Routes are the built html paths normalized to served form: /index.html ->
// '/', /about/index.html -> '/about/', /404.html -> '/404'.
function pageFiles(distRoot: string): PageFile[] {
  return fs.readdirSync(distRoot, { recursive: true })
    .map((entry) => entry.toString())
    .filter((entry) => entry.endsWith('.html'))
    .map((file) => {
      const route = '/' + file.split(path.sep).join('/');
      return {
        file,
        route: route.endsWith('index.html')
          ? route.slice(0, -'index.html'.length) || '/'
          : route.slice(0, -'.html'.length),
      };
    })
    .sort((a, b) => a.route.localeCompare(b.route));
}

function cssFiles(distRoot: string): { route: string; file: string }[] {
  return fs.readdirSync(distRoot, { recursive: true })
    .map((entry) => entry.toString())
    .filter((entry) => entry.endsWith('.css'))
    .map((file) => ({ file, route: '/' + file.split(path.sep).join('/') }))
    .sort((a, b) => a.route.localeCompare(b.route));
}

function resolveRequestUrl(raw: string, base: URL): URL | null {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed.startsWith('#')) return null;
  let url: URL;
  try {
    url = new URL(trimmed, base);
  } catch {
    return null;
  }
  return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
}

// Script types that make a <script> a data block, not a fetch/inline
// candidate (JSON-LD, import maps, speculation rules, plain json).
const NON_SCRIPT_TYPES = new Set(['importmap', 'speculationrules', 'application/json', 'application/ld+json', 'application/importmap', 'application/speculationrules', 'text/plain']);

type PushRequest = (kind: EvaluationKind, raw: string, base: URL) => void;

function srcsetUrls(srcset: string): string[] {
  return srcset.split(',')
    .map((candidate) => candidate.trim().split(/\s+/).filter((part) => !/^[0-9]+[whx]$/.test(part))[0])
    .filter((url): url is string => url !== undefined && url !== '');
}

const PRELOAD_AS_KINDS: Readonly<Record<string, EvaluationKind>> = {
  script: 'script',
  style: 'stylesheet',
  image: 'image',
  font: 'font',
  fetch: 'fetch',
  media: 'media',
  document: 'iframe',
};

// Parses one html document; pushes requests via push and returns the meta CSP
// texts found. documentBase starts at pageBase and moves to <base href>.
function collectHtmlRequests(html: string, pageBase: URL, push: PushRequest): string[] {
  const root = parseHtml(html);
  const metaTexts: string[] = [];
  for (const meta of root.querySelectorAll('meta')) {
    const equiv = meta.getAttribute('http-equiv');
    if (equiv !== undefined && equiv.toLowerCase() === 'content-security-policy') {
      const content = meta.getAttribute('content');
      if (content !== undefined) metaTexts.push(content);
    }
  }
  const baseHref = root.querySelector('base[href]')?.getAttribute('href');
  const documentBase = baseHref === undefined
    ? pageBase
    : (resolveRequestUrl(baseHref, pageBase) ?? pageBase);
  const pushEach = (kind: EvaluationKind, raws: readonly (string | undefined)[]): void => {
    for (const raw of raws) {
      if (raw !== undefined) push(kind, raw, documentBase);
    }
  };

  for (const element of root.querySelectorAll('script')) {
    const src = element.getAttribute('src');
    if (src !== undefined) {
      push('script', src, documentBase);
    } else if (!NON_SCRIPT_TYPES.has((element.getAttribute('type') ?? '').trim().toLowerCase())) {
      push('inline-script', documentBase.href, documentBase);
    }
  }
  for (const element of root.querySelectorAll('link')) {
    const href = element.getAttribute('href');
    if (href === undefined) continue;
    const rels = new Set((element.getAttribute('rel') ?? '').toLowerCase().split(/\s+/).filter(Boolean));
    if (rels.has('stylesheet')) {
      push('stylesheet', href, documentBase);
    } else if (rels.has('icon') || rels.has('apple-touch-icon') || rels.has('mask-icon')) {
      push('image', href, documentBase);
    } else if (rels.has('manifest')) {
      push('fetch', href, documentBase);
    } else if (rels.has('preload') || rels.has('modulepreload')) {
      const kind = PRELOAD_AS_KINDS[(element.getAttribute('as') ?? '').toLowerCase()];
      if (kind !== undefined) push(kind, href, documentBase);
    }
    // preconnect, dns-prefetch, canonical, a[href], etc. are not CSP-enforced.
  }
  for (const element of root.querySelectorAll('img')) {
    pushEach('image', [element.getAttribute('src')]);
    const srcset = element.getAttribute('srcset');
    if (srcset !== undefined) pushEach('image', srcsetUrls(srcset));
  }
  for (const element of root.querySelectorAll('source')) {
    const srcset = element.getAttribute('srcset');
    if (srcset !== undefined) pushEach('image', srcsetUrls(srcset));
    pushEach('media', [element.getAttribute('src')]);
  }
  for (const tag of ['video', 'audio', 'track'] as const) {
    for (const element of root.querySelectorAll(tag)) {
      pushEach('media', [element.getAttribute('src')]);
    }
  }
  for (const element of root.querySelectorAll('video')) {
    pushEach('image', [element.getAttribute('poster')]);
  }
  for (const tag of ['iframe', 'frame', 'embed'] as const) {
    for (const element of root.querySelectorAll(tag)) {
      pushEach('iframe', [element.getAttribute('src')]);
    }
  }
  for (const element of root.querySelectorAll('object')) {
    pushEach('object', [element.getAttribute('data')]);
  }
  for (const element of root.querySelectorAll('form')) {
    pushEach('form', [element.getAttribute('action')]);
    if (element.getAttribute('data-botpoison-public-key') !== undefined) {
      push('fetch', BOTPOISON_API_ORIGIN, documentBase);
    }
    pushEach('form', [
      element.querySelector('input[name="_redirect"]')?.getAttribute('value'),
      element.querySelector('input[name="_error"]')?.getAttribute('value'),
    ]);
  }
  root.querySelectorAll('[style]').forEach(() => { push('inline-style', documentBase.href, documentBase); });
  root.querySelectorAll('style').forEach(() => { push('inline-style-element', documentBase.href, documentBase); });
  return metaTexts;
}

const CSS_URL_PATTERN = /url\(\s*(['"]?)(.*?)\1\s*\)/g;
const CSS_IMPORT_PATTERN = /@import\s+(?:url\(\s*)?(['"])(.*?)\1/g;
const FONT_FACE_PATTERN = /@font-face\s*\{/g;

function fontFaceRanges(cssText: string): [number, number][] {
  const ranges: [number, number][] = [];
  for (const match of cssText.matchAll(FONT_FACE_PATTERN)) {
    const start = match.index + match[0].length;
    let depth = 1;
    let end = start;
    while (end < cssText.length && depth > 0) {
      if (cssText[end] === '{') depth++;
      if (cssText[end] === '}') depth--;
      end++;
    }
    ranges.push([match.index, end]);
  }
  return ranges;
}

// CSS subrequests: url() inside @font-face counts as font, elsewhere image;
// @import counts as stylesheet.
function collectCssRequests(cssText: string): { kind: EvaluationKind; raw: string }[] {
  const requests: { kind: EvaluationKind; raw: string }[] = [];
  for (const match of cssText.matchAll(CSS_IMPORT_PATTERN)) {
    requests.push({ kind: 'stylesheet', raw: match[2] });
  }
  const ranges = fontFaceRanges(cssText);
  for (const match of cssText.matchAll(CSS_URL_PATTERN)) {
    const inFontFace = ranges.some(([start, end]) => match.index >= start && match.index < end);
    requests.push({ kind: inFontFace ? 'font' : 'image', raw: match[2] });
  }
  return requests;
}

// Meta policies drop frame-ancestors and sandbox: CSP does not honor those
// directives when delivered in a meta element.
function metaOccurrences(metaTexts: readonly string[]): ReviewCspPolicyOccurrence[] {
  return metaTexts.map((text, index) => {
    const policy = parsePolicy(text);
    return {
      source: 'meta' as const,
      index,
      policy: {
        text: policy.text,
        directives: policy.directives.filter((directive) =>
          directive.name !== 'frame-ancestors' && directive.name !== 'sandbox'),
      },
    };
  });
}

// Requests + meta policies from one html document served at route under
// baseUrl. Used by collectRequests (built mode) and the CLI's served mode.
export function parseHtmlRequests(html: string, route: string, baseUrl: string): {
  requests: CollectedRequest[]; metaPolicies: ReviewCspPolicyOccurrence[];
} {
  const pageBase = new URL(new URL(baseUrl).origin + route);
  const requests: CollectedRequest[] = [];
  const push: PushRequest = (kind, raw, base) => {
    const url = resolveRequestUrl(raw, base);
    if (url !== null) requests.push({ route, url: url.href, kind });
  };
  const metaTexts = collectHtmlRequests(html, pageBase, push);
  return { requests, metaPolicies: metaOccurrences(metaTexts) };
}

export function collectRequests(distRoot: string, baseUrl: string): {
  route: string; requests: CollectedRequest[]; metaPolicies: ReviewCspPolicyOccurrence[];
}[] {
  const pageOrigin = new URL(baseUrl).origin;
  const results: { route: string; requests: CollectedRequest[]; metaPolicies: ReviewCspPolicyOccurrence[] }[] = [];

  for (const { route, file } of pageFiles(distRoot)) {
    const html = fs.readFileSync(path.join(distRoot, file), 'utf8');
    results.push({ route, ...parseHtmlRequests(html, route, baseUrl) });
  }

  for (const { route, file } of cssFiles(distRoot)) {
    const cssBase = new URL(pageOrigin + route);
    const requests: CollectedRequest[] = [];
    for (const { kind, raw } of collectCssRequests(fs.readFileSync(path.join(distRoot, file), 'utf8'))) {
      const url = resolveRequestUrl(raw, cssBase);
      if (url !== null) requests.push({ route, url: url.href, kind });
    }
    results.push({ route, requests, metaPolicies: [] });
  }
  return results;
}

// ---------------------------------------------------------------------------
// _headers parsing: blocks of a path line followed by indented header lines.
// Matching: '/*' covers everything, '/x/*' is a prefix match, else exact.

function headerPatternMatches(pattern: string, route: string): boolean {
  if (pattern === '/*') return true;
  if (pattern.endsWith('/*')) return route.startsWith(pattern.slice(0, -1));
  return route === pattern;
}

export function readHeaderPolicies(distRoot: string): Map<string, ReviewCspPolicyOccurrence[]> {
  const result = new Map<string, ReviewCspPolicyOccurrence[]>();
  const filePath = path.join(distRoot, '_headers');
  if (!fs.existsSync(filePath)) return result;
  const blocks: { pattern: string; policies: ReviewCspPolicyOccurrence[] }[] = [];
  let current: { pattern: string; policies: ReviewCspPolicyOccurrence[] } | null = null;
  for (const line of fs.readFileSync(filePath, 'utf8').split('\n')) {
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue;
    if (/^\s/.test(line)) {
      if (current === null) continue;
      const separator = line.indexOf(':');
      if (separator === -1) continue;
      if (line.slice(0, separator).trim().toLowerCase() !== 'content-security-policy') continue;
      for (const policy of parsePolicyList(line.slice(separator + 1).trim())) {
        current.policies.push({ source: 'header', index: current.policies.length, policy });
      }
    } else {
      current = { pattern: line.trim(), policies: [] };
      blocks.push(current);
    }
  }
  const routes = [...pageFiles(distRoot), ...cssFiles(distRoot)].map((entry) => entry.route);
  for (const route of routes) {
    const policies = blocks
      .filter((block) => headerPatternMatches(block.pattern, route))
      .flatMap((block) => block.policies)
      .map((policy, index) => ({ ...policy, index }));
    if (policies.length > 0) result.set(route, policies);
  }
  return result;
}

// ---------------------------------------------------------------------------
// Findings: every enforced occurrence is intersected — a request blocked by
// ANY occurrence is a finding naming that occurrence (D5).

export function checkPoliciesForRequests(
  routes: { route: string; requests: CollectedRequest[]; policies: ReviewCspPolicyOccurrence[] }[],
  baseUrl: string,
): PolicyFinding[] {
  const pageOrigin = new URL(baseUrl).origin;
  const findings: PolicyFinding[] = [];
  for (const { route, requests, policies } of routes) {
    findings.push(...reviewGrantFindings(policies, route));
    for (const request of requests) {
      const url = INLINE_KINDS.has(request.kind) ? null : new URL(request.url);
      effectivePolicy(policies, request.kind).forEach((evaluated, index) => {
        const occurrence = policies[index];
        if (evaluated.governingDirective === null) return;
        if (requestAllowedBySources(evaluated.allowedSources, request.kind, pageOrigin, url, occurrence.policy.text)) return;
        findings.push({
          route,
          request_url: request.url,
          request_kind: request.kind,
          directive: evaluated.governingDirective,
          policy_source: occurrence.source,
          verdict: 'blocked',
          detail: 'request ' + request.url + ' (' + request.kind + ') is not allowed by '
            + evaluated.governingDirective + ' of ' + occurrence.source
            + ' policy ' + occurrence.index + ': ' + occurrence.policy.text,
        });
      });
    }
  }
  return findings;
}
