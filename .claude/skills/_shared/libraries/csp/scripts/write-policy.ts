#!/usr/bin/env bun
/**
 * write-policy.ts (csp-contribution-compiler brief-1, plan D4;
 * headers-cache-region: owns a marked region of _headers)
 *
 * Reads a project's collected CSP inputs, prepends the build-owner baseline,
 * compiles the policy and writes both materializations. In _headers it
 * owns only the marked region (# tamdoma:headers:begin/end): the "/*" block
 * carries the compiled CSP line plus the four baseline security headers
 * (X-Content-Type-Options, Referrer-Policy, X-Frame-Options,
 * Strict-Transport-Security: max-age=31536000), a separate workers.dev
 * version rule carries "X-Robots-Tag: noindex", and /_assets/* carries
 * the immutable Cache-Control rule. Every line outside the region is foreign
 * and kept byte-exact; unmarked files are adopted by legacy signature.
 * analytics security.headers values override the baseline names
 * case-insensitively (reserved names are refused).
 *
 *   bun write-policy.ts --project <root>
 *     [--analytics <path>] [--forms <path>]
 *
 * Outputs are fixed under the project root: public/_headers and
 * csp-policy.json = { contributions, contributions_sha256, header } are
 * written every run, and src/emdash/csp-policy.json is also written when
 * src/emdash/ exists. Font delivery notes are discovered by name at
 * <project>/font-delivery.json and <project>/src/offers/<slug>/
 * font-delivery.json, and embed notes are discovered by name as
 * <project>/csp-embed-<provider>.json directly in the project root. An
 * absent optional flag is skipped; a flag naming a
 * missing or malformed file, or a discovered note that is malformed, exits 1
 * naming the file and the error. The removed flags --font-delivery,
 * --out-headers, --out-policy and --embed exit 2 naming the flag.
 */

import * as fs from 'fs';
import * as path from 'path';
import { createHash } from 'crypto';
import { load as loadYaml } from 'js-yaml';
import {
  CSP_DIRECTIVES,
  REQUEST_KINDS,
  requestKindToDirective,
  type CspDirective,
  type RequestKind,
} from '../directive-model';
import { parseSecurityHeaders } from '../security-headers';
import {
  CSP_ORIGINS,
  compileCsp,
  type CspContribution,
  type CspOrigin,
  type CspPolicyFile,
  type CspPosture,
} from '../compile';
import { discoverEmbedNotes, discoverFontDeliveryNotes } from '../discovery';

const POSTURE: CspPosture = { script_src_inline: true, style_src_inline: true };

const BASELINE: readonly CspContribution[] = [
  { producer: 'build-owner-baseline', origin: 'baseline', directive: 'default-src', source: 'self', request_kind: 'none', applicability: 'production' },
  { producer: 'build-owner-baseline', origin: 'baseline', directive: 'frame-ancestors', source: 'none', request_kind: 'none', applicability: 'production' },
  { producer: 'build-owner-baseline', origin: 'baseline', directive: 'object-src', source: 'none', request_kind: 'none', applicability: 'production' },
  { producer: 'build-owner-baseline', origin: 'baseline', directive: 'base-uri', source: 'self', request_kind: 'none', applicability: 'production' },
];

// The four non-CSP headers written in the "/*" block, in file order.
const BASELINE_HEADERS: ReadonlyArray<readonly [string, string]> = [
  ['X-Content-Type-Options', 'nosniff'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['X-Frame-Options', 'DENY'],
  // no preload, no includeSubDomains: the framework does not own client subdomains.
  ['Strict-Transport-Security', 'max-age=31536000'],
];

// Written by the compiler, the workers.dev rule or the /_assets rule;
// security.headers may not set them.
const RESERVED_HEADERS: ReadonlySet<string> = new Set<string>([
  'content-security-policy',
  'content-security-policy-report-only',
  'x-robots-tag',
  'cache-control',
]);

const WORKERS_DEV_RULE = 'https://:version.:subdomain.workers.dev/*';
const ASSETS_RULE = '/_assets/*';
const ASSETS_CACHE_VALUE = 'public, max-age=31536000, immutable';

// Markers mirror emit-map.ts: the writer owns only the text between them.
export const REGION_BEGIN = '# tamdoma:headers:begin';
export const REGION_END = '# tamdoma:headers:end';

const BOTPOISON_SDK_ORIGIN = 'https://unpkg.com';
export const BOTPOISON_API_ORIGIN = 'https://api.botpoison.com';
const GOOGLE_FONT_ORIGIN = 'https://fonts.gstatic.com';

const CSP_DIRECTIVE_SET: ReadonlySet<string> = new Set<string>(CSP_DIRECTIVES);
const REQUEST_KIND_SET: ReadonlySet<string> = new Set<string>([...REQUEST_KINDS, 'none']);
const CSP_ORIGIN_SET: ReadonlySet<string> = new Set<string>(CSP_ORIGINS);

function fail(filePath: string, detail: string): never {
  throw new Error(filePath + ': ' + detail);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function urlOrigin(filePath: string, field: string, url: string): string {
  try {
    return new URL(url).origin;
  } catch (error) {
    return fail(filePath, field + ' is not a URL (' + (error as Error).message + '): ' + url);
  }
}

// analytics-config.yaml -> security.csp_contributions validated verbatim.
function analyticsContributions(filePath: string): CspContribution[] {
  const doc = loadYaml(fs.readFileSync(filePath, 'utf8'), { filename: filePath });
  if (doc === undefined || doc === null) return [];
  if (!isRecord(doc)) fail(filePath, 'document is not a mapping');
  const security = doc.security;
  if (security === undefined || security === null) return [];
  if (!isRecord(security)) fail(filePath, 'security is not a mapping');
  const list = security.csp_contributions;
  if (list === undefined || list === null) return [];
  if (!Array.isArray(list)) fail(filePath, 'security.csp_contributions is not a list');
  return list.map((item: unknown, index: number): CspContribution => {
    const where = 'security.csp_contributions[' + index + ']';
    if (!isRecord(item)) fail(filePath, where + ' is not a mapping');
    const { producer, origin, directive, source, request_kind, applicability } = item;
    if (typeof producer !== 'string' || producer === '') fail(filePath, where + '.producer must be a non-empty string');
    if (typeof origin !== 'string' || !CSP_ORIGIN_SET.has(origin)) fail(filePath, where + '.origin is not a known origin: ' + String(origin));
    if (typeof directive !== 'string' || !CSP_DIRECTIVE_SET.has(directive)) fail(filePath, where + '.directive is not a known directive: ' + String(directive));
    if (typeof source !== 'string' || source === '') fail(filePath, where + '.source must be a non-empty string');
    if (typeof request_kind !== 'string' || !REQUEST_KIND_SET.has(request_kind)) fail(filePath, where + '.request_kind is not a known request kind: ' + String(request_kind));
    if (applicability !== 'production' && applicability !== 'review') fail(filePath, where + '.applicability must be production or review');
    return {
      producer,
      origin: origin as CspOrigin,
      directive: directive as CspDirective,
      source,
      request_kind: request_kind as RequestKind | 'none',
      applicability,
    };
  });
}

// analytics-config.yaml -> security.headers, via the shared parser.
export function parseSecurityHeadersFromYaml(filePath: string): Record<string, string> | null {
  const parsed = parseSecurityHeaders(loadYaml(fs.readFileSync(filePath, 'utf8'), { filename: filePath }));
  if (!parsed.ok) fail(filePath, parsed.detail);
  return parsed.headers;
}

// forms.yaml -> per-entry action origin (form-action) plus botpoison origins.
const FORM_FIELDS: ReadonlySet<string> = new Set([
  'provider',
  'form_id',
  'form_key',
  'name',
  'owner',
  'action',
  'source',
  'source_ref',
  'spam_protection',
  'thank_you_path',
  'key_env',
  'file_upload_field',
]);

function formsContributions(filePath: string): CspContribution[] {
  const doc = loadYaml(fs.readFileSync(filePath, 'utf8'), { filename: filePath });
  if (!isRecord(doc)) fail(filePath, 'document is not a mapping');
  if (doc.$schema !== 'forms-config-v1') fail(filePath, '$schema is not "forms-config-v1"');
  if (!Array.isArray(doc.forms)) fail(filePath, 'forms is not a list');
  const contributions: CspContribution[] = [];
  doc.forms.forEach((entry: unknown, index: number) => {
    const where = 'forms[' + index + ']';
    if (!isRecord(entry)) fail(filePath, where + ' is not a mapping');
    for (const field of Object.keys(entry)) {
      if (!FORM_FIELDS.has(field)) {
        fail(filePath, where + ' carries unknown field ' + JSON.stringify(field) + ' (forms-config-v1 rule 5)');
      }
    }
    const producer = typeof entry.provider === 'string' && entry.provider !== '' ? entry.provider : 'forms.yaml';
    if (typeof entry.action !== 'string' || entry.action === '') {
      fail(filePath, where + '.action must be a non-empty string');
    }
    contributions.push({
      producer,
      origin: 'forms.yaml',
      directive: 'form-action',
      source: urlOrigin(filePath, where + '.action', entry.action),
      request_kind: 'form',
      applicability: 'production',
    });
    contributions.push({
      producer,
      origin: 'forms.yaml',
      directive: 'form-action',
      source: 'self',
      request_kind: 'form',
      applicability: 'production',
    });
    if (entry.spam_protection !== undefined && entry.spam_protection !== 'botpoison') {
      fail(filePath, where + '.spam_protection must be "botpoison" (forms-config-v1 rule 4)');
    }
    if (entry.spam_protection === 'botpoison') {
      // SDK snippet loads from unpkg; widget calls the Botpoison API host.
      for (const [directive, requestKind, source] of [
        ['script-src', 'script', BOTPOISON_SDK_ORIGIN],
        ['connect-src', 'fetch', BOTPOISON_API_ORIGIN],
      ] as const) {
        contributions.push({
          producer: 'botpoison',
          origin: 'forms.yaml',
          directive,
          source,
          request_kind: requestKind,
          applicability: 'production',
        });
      }
    }
    // Upload widgets fetch same-origin; presence only, the schema doc owns
    // the field's value rules.
    if (entry.file_upload_field !== undefined) {
      contributions.push({
        producer: 'upload',
        origin: 'forms.yaml',
        directive: 'connect-src',
        source: "'self'",
        request_kind: 'fetch',
        applicability: 'production',
      });
    }
  });
  return contributions;
}

// _font-delivery.json -> provider-embed embed_url origins (style-src +
// font-src); google <link> entries contribute the embed_url origin to
// style-src and the pinned fonts.gstatic.com to font-src.
function fontDeliveryContributions(filePath: string): CspContribution[] {
  let doc: unknown;
  try {
    doc = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    return fail(filePath, 'invalid JSON: ' + (error as Error).message);
  }
  if (!isRecord(doc) || !Array.isArray(doc.fonts)) fail(filePath, 'needs an object with fonts[]');
  const contributions: CspContribution[] = [
    { producer: 'font-delivery', origin: 'font-delivery', directive: 'font-src', source: 'self', request_kind: 'font', applicability: 'production' },
  ];
  doc.fonts.forEach((entry: unknown, index: number) => {
    const where = 'fonts[' + index + ']';
    if (!isRecord(entry)) fail(filePath, where + ' is not an object');
    const family = typeof entry.family === 'string' && entry.family !== '' ? entry.family : where;
    const producer = 'font-delivery:' + family;
    if (entry.source === 'provider-embed') {
      if (typeof entry.embed_url !== 'string' || entry.embed_url === '') {
        fail(filePath, where + ' declares provider-embed without embed_url');
      }
      const origin = urlOrigin(filePath, where + '.embed_url', entry.embed_url);
      for (const pair of [['style-src', 'stylesheet'], ['font-src', 'font']] as const) {
        contributions.push({
          producer,
          origin: 'font-delivery',
          directive: pair[0],
          source: origin,
          request_kind: pair[1],
          applicability: 'production',
        });
      }
    } else if (entry.source === 'google' && typeof entry.embed_url === 'string' && entry.embed_url !== '') {
      contributions.push({
        producer,
        origin: 'font-delivery',
        directive: 'style-src',
        source: urlOrigin(filePath, where + '.embed_url', entry.embed_url),
        request_kind: 'stylesheet',
        applicability: 'production',
      });
      contributions.push({
        producer,
        origin: 'font-delivery',
        directive: 'font-src',
        source: GOOGLE_FONT_ORIGIN,
        request_kind: 'font',
        applicability: 'production',
      });
    }
  });
  return contributions;
}

// Embed note {source, kind} -> the directive for that request kind. A data:
// source is accepted for kind font only, verbatim; every other source is
// reduced to its URL origin.
function embedContributions(filePath: string): CspContribution[] {
  let doc: unknown;
  try {
    doc = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    return fail(filePath, 'invalid JSON: ' + (error as Error).message);
  }
  if (!isRecord(doc)) fail(filePath, 'embed note is not an object');
  if (typeof doc.source !== 'string' || doc.source === '') fail(filePath, 'embed note needs a non-empty source');
  if (typeof doc.kind !== 'string' || !REQUEST_KIND_SET.has(doc.kind) || doc.kind === 'none') {
    fail(filePath, 'embed note kind is not a known request kind: ' + String(doc.kind));
  }
  const kind = doc.kind as RequestKind;
  let source: string;
  if (doc.source.startsWith('data:')) {
    if (kind !== 'font') {
      fail(filePath, 'embed note source ' + JSON.stringify(doc.source) + ' uses the font-only data: scheme with kind ' + JSON.stringify(doc.kind) + ' — data: is accepted only for kind font');
    }
    source = doc.source;
  } else {
    source = urlOrigin(filePath, 'source', doc.source);
  }
  return [{
    producer: 'embed:' + path.basename(filePath),
    origin: 'embed',
    directive: requestKindToDirective(kind),
    source,
    request_kind: kind,
    applicability: 'production',
  }];
}

interface Args {
  project: string | null;
  analytics: string | null;
  forms: string | null;
}

const FLAG_MAP: Record<string, 'analytics' | 'forms'> = {
  '--analytics': 'analytics',
  '--forms': 'forms',
};

// Inputs the script now finds and outputs it now fixes: a caller still
// passing one gets a named refusal instead of a silent second write.
const REMOVED_FLAGS: ReadonlySet<string> = new Set<string>([
  '--font-delivery',
  '--out-headers',
  '--out-policy',
  '--embed',
]);

function parseArgs(argv: string[]): Args {
  const args: Args = {
    project: null,
    analytics: null,
    forms: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (REMOVED_FLAGS.has(flag)) throw new Error('removed flag ' + flag + ' (the script finds its inputs and fixes its outputs under --project)');
    const value = argv[i + 1];
    if (value === undefined) throw new Error('missing value for ' + flag);
    if (flag === '--project') {
      args.project = value;
    } else if (flag in FLAG_MAP) {
      const key = FLAG_MAP[flag];
      if (args[key] !== null) throw new Error('duplicate flag ' + flag);
      args[key] = value;
    } else {
      throw new Error('unknown argument ' + flag);
    }
    i++;
  }
  if (args.project === null) {
    throw new Error('usage: write-policy.ts --project <root> [--analytics <path>] [--forms <path>]');
  }
  return args;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareContributions(a: CspContribution, b: CspContribution): number {
  return (
    compareText(a.directive, b.directive) ||
    compareText(a.source, b.source) ||
    compareText(a.producer, b.producer) ||
    compareText(a.origin, b.origin) ||
    compareText(a.request_kind, b.request_kind) ||
    compareText(a.applicability, b.applicability)
  );
}

export interface ContributionInputs {
  project: string;
  analytics: string | null;
  forms: string | null;
}

// Collect contributions from the supplied input files plus the discovered
// font-delivery notes, resolved against the project root, prefixed by the
// build-owner baseline. Throws naming the file.
export function collectContributions(inputs: ContributionInputs): CspContribution[] {
  const project = path.resolve(inputs.project);
  const resolveInput = (input: string): string => path.resolve(project, input);
  const contributions: CspContribution[] = [...BASELINE];
  if (inputs.analytics !== null) {
    contributions.push(...analyticsContributions(resolveInput(inputs.analytics)));
  }
  if (inputs.forms !== null) {
    contributions.push(...formsContributions(resolveInput(inputs.forms)));
  }
  for (const note of discoverFontDeliveryNotes(project)) {
    contributions.push(...fontDeliveryContributions(note));
  }
  for (const embed of discoverEmbedNotes(project)) {
    contributions.push(...embedContributions(embed));
  }
  return contributions;
}

export function toPolicyFile(contributions: CspContribution[]): CspPolicyFile {
  const { header } = compileCsp(contributions, POSTURE);
  const sorted = [...contributions].sort(compareContributions);
  return {
    contributions: sorted,
    contributions_sha256: createHash('sha256').update(JSON.stringify(sorted)).digest('hex'),
    header,
  };
}

// The baseline security headers with security.headers applied: a
// case-insensitive name match replaces the baseline value on the baseline's
// own key spelling, the remaining keys follow in sorted key order, written as
// given. Reserved-name refusal stays with the static-site caller.
export function mergeSecurityHeaders(
  securityHeaders: Record<string, string> | null,
): ReadonlyArray<readonly [string, string]> {
  const overrides = new Map<string, string>();
  const additions: Array<readonly [string, string]> = [];
  for (const [key, value] of Object.entries(securityHeaders ?? {})) {
    const name = key.toLowerCase();
    if (BASELINE_HEADERS.some(([baseline]) => baseline.toLowerCase() === name)) {
      overrides.set(name, value);
    } else {
      additions.push([key, value]);
    }
  }
  additions.sort((a, b) => compareText(a[0], b[0]));
  return [
    ...BASELINE_HEADERS.map(([name, value]) => [name, overrides.get(name.toLowerCase()) ?? value] as const),
    ...additions,
  ];
}

// The owned _headers region: begin marker, the "/*" block (CSP line, then
// the merged baseline headers), the workers.dev noindex rule, the immutable
// /_assets cache rule and the end marker.
export function renderHeaders(
  policy: CspPolicyFile,
  securityHeaders: Record<string, string> | null,
  analyticsPath: string | null,
): string {
  for (const key of Object.keys(securityHeaders ?? {})) {
    if (RESERVED_HEADERS.has(key.toLowerCase())) {
      fail(analyticsPath ?? 'security.headers', 'security.headers key ' + key + ' is reserved (write-policy.ts authors it)');
    }
  }
  return [
    REGION_BEGIN,
    '/*',
    '  Content-Security-Policy: ' + policy.header,
    ...mergeSecurityHeaders(securityHeaders).map(([name, value]) => '  ' + name + ': ' + value),
    '',
    WORKERS_DEV_RULE,
    '  X-Robots-Tag: noindex',
    '',
    ASSETS_RULE,
    '  Cache-Control: ' + ASSETS_CACHE_VALUE,
    REGION_END,
    '',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// _headers line/block parsing: a path line followed by indented
// header lines; comments and blank lines are skipped (effective-policy.ts).

interface HeadersBlock {
  path: string;
  start: number;
  headers: { line: number; name: string; value: string; detach: boolean; owned: boolean }[];
}

type EarlyIndented = 'refuse' | 'skip';

// An indented header line is either "! name:" (detach) or "name: value";
// anything else parses to an empty name.
function parseHeaderLine(index: number, line: string, owned: boolean): HeadersBlock['headers'][number] {
  const trimmed = line.trim();
  if (trimmed.startsWith('!')) {
    const rest = trimmed.slice(1).trim();
    return { line: index, name: (rest.endsWith(':') ? rest.slice(0, -1) : rest).trim(), value: '', detach: true, owned };
  }
  const separator = trimmed.indexOf(':');
  if (separator === -1) return { line: index, name: '', value: trimmed, detach: false, owned };
  return { line: index, name: trimmed.slice(0, separator).trim(), value: trimmed.slice(separator + 1).trim(), detach: false, owned };
}

// Parses the file into blocks keyed by path line. earlyIndented chooses what a
// header line before any path line does: 'refuse' fails naming the line
// (foreign text), 'skip' records it (legacy classification).
function parseHeadersBlocks(
  fileText: string,
  filePath: string,
  earlyIndented: EarlyIndented,
): { blocks: HeadersBlock[]; earlyIndented: number[] } {
  const blocks: HeadersBlock[] = [];
  const early: number[] = [];
  let current: HeadersBlock | null = null;
  let owned = false;
  fileText.split('\n').forEach((line, index) => {
    const trimmed = line.trim();
    if (trimmed === REGION_BEGIN) owned = true;
    if (trimmed === REGION_END) owned = false;
    if (trimmed === '' || trimmed.startsWith('#')) {
      return;
    }
    if (/^\s/.test(line)) {
      if (current === null) {
        if (earlyIndented === 'refuse') {
          fail(filePath, 'line ' + (index + 1) + ': header line before any path line ' + JSON.stringify(trimmed) + ' — put it under a path rule or remove it');
        }
        early.push(index);
        return;
      }
      current.headers.push(parseHeaderLine(index, line, owned));
      return;
    }
    current = { path: trimmed, start: index, headers: [] };
    blocks.push(current);
  });
  return { blocks, earlyIndented: early };
}

export interface HeadersRegion {
  region: string;
  before: string;
  after: string;
}

// Splits a marked _headers file: `region` is the text between the marker
// lines (the newline before REGION_END included), `before`/`after` the
// surrounding bytes. Returns null when no marker line is present; throws
// naming the file and line on repeated, unclosed or stray markers
// (emit-map.ts rules).
export function readHeadersRegion(fileText: string, filePath = '_headers'): HeadersRegion | null {
  const lines = fileText.split('\n');
  const starts: number[] = [];
  let offset = 0;
  for (const line of lines) {
    starts.push(offset);
    offset += line.length + 1;
  }
  let begin = -1;
  let end = -1;
  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (trimmed === REGION_BEGIN) {
      if (begin !== -1) fail(filePath, 'repeated region marker ' + JSON.stringify(REGION_BEGIN) + ' at line ' + (index + 1));
      begin = index;
    } else if (trimmed === REGION_END) {
      if (end !== -1) fail(filePath, 'repeated region marker ' + JSON.stringify(REGION_END) + ' at line ' + (index + 1));
      if (begin === -1) fail(filePath, 'stray region marker ' + JSON.stringify(REGION_END) + ' at line ' + (index + 1));
      end = index;
    }
  });
  if (begin === -1 && end === -1) return null;
  if (begin === -1) fail(filePath, 'stray region marker ' + JSON.stringify(REGION_END) + ' at line ' + (end + 1));
  if (end === -1) fail(filePath, 'unclosed region marker ' + JSON.stringify(REGION_BEGIN) + ' at line ' + (begin + 1));
  return {
    before: fileText.slice(0, starts[begin]),
    region: fileText.slice(starts[begin] + lines[begin].length + 1, starts[end]),
    after: fileText.slice(starts[end] + lines[end].length + 1),
  };
}

// Provably disjoint from /_assets/: exact '/', or a /-path whose first segment
// is unreserved characters only, is not _assets/./.. and no segment is '..'.
// Splats and absolute URLs can match anything, so they are never disjoint.
function pathProvablyDisjointFromAssets(rulePath: string): boolean {
  if (rulePath === '/') return true;
  if (!rulePath.startsWith('/')) return false;
  const segments = rulePath.slice(1).split('/');
  const first = segments[0] ?? '';
  if (!/^[A-Za-z0-9._~-]+$/.test(first)) return false;
  if (first === '.' || first === '..' || first.toLowerCase() === '_assets') return false;
  return !segments.includes('..');
}

// Refuses foreign rules colliding with the region: a Cache-Control set/detach
// on any path not provably disjoint from /_assets/, a /* rule setting or
// detaching any header the region sets (names derived from regionText), a
// header line before any path line, and any existing entry inside
// <publicDir>/_assets/.
export function checkHeadersRegion(fileText: string, regionText: string, publicDir: string): void {
  const filePath = path.join(publicDir, '_headers');
  const regionNames = new Set<string>();
  for (const block of parseHeadersBlocks(regionText, filePath, 'skip').blocks) {
    for (const header of block.headers) {
      if (header.name !== '') regionNames.add(header.name.toLowerCase());
    }
  }
  const { blocks } = parseHeadersBlocks(fileText, filePath, 'refuse');
  for (const block of blocks) {
    for (const header of block.headers) {
      if (header.owned || header.name === '') continue;
      const verb = header.detach ? 'detaches' : 'sets';
      if (header.name.toLowerCase() === 'cache-control' && !pathProvablyDisjointFromAssets(block.path)) {
        fail(filePath, 'line ' + (header.line + 1) + ': foreign rule ' + JSON.stringify(block.path) + ' ' + verb + ' Cache-Control on a path that can match /_assets/ — the region pins ' + ASSETS_CACHE_VALUE + '; rename the path or drop the header');
      }
      if (block.path === '/*' && regionNames.has(header.name.toLowerCase())) {
        fail(filePath, 'line ' + (header.line + 1) + ': foreign /* rule ' + verb + ' region header ' + header.name + ' — the region owns /*; move the rule to a narrower path or remove it');
      }
    }
  }
  const assetsDir = path.join(publicDir, '_assets');
  if (fs.existsSync(assetsDir)) {
    fail(filePath, 'public/_assets/ exists with ' + JSON.stringify(fs.readdirSync(assetsDir)[0] ?? 'an entry') + ' — the framework owns _assets through build.assets and pins a year of immutable caching; move the file out');
  }
}

// Non-CSP header names a released writer could emit in the /* block: the
// three-name baseline (pre-HSTS writes, b5fc2dc47c) and the four-name
// baseline (aee2701bf6 on). Comparison is case-insensitive; the CSP line
// itself must use the exact name Content-Security-Policy.
const LEGACY_BASELINE3: ReadonlySet<string> = new Set(['x-content-type-options', 'referrer-policy', 'x-frame-options']);
const LEGACY_BASELINE4: ReadonlySet<string> = new Set([...LEGACY_BASELINE3, 'strict-transport-security']);

// The /* block is the released-writer signature when it holds an exact-name
// Content-Security-Policy line and every other name sits in a baseline set or
// in the current security.headers names. Refuses naming the line and fix on:
// a CSP-only block (pre-b5fc2dc47c writer shape is ambiguous), a header name
// outside the allowed set, or a partial baseline.
function starBlockIsSignature(
  block: HeadersBlock,
  filePath: string,
  securityNames: ReadonlySet<string>,
): boolean {
  const cspCount = block.headers.filter((header) => !header.detach && header.name === 'Content-Security-Policy').length;
  const others = block.headers.filter((header) => !(!header.detach && header.name === 'Content-Security-Policy'));
  if (cspCount === 1 && others.length === 0) {
    fail(filePath, 'line ' + (block.start + 1) + ': /* rule holds only a Content-Security-Policy line (pre-baseline writer shape is ambiguous) — add the baseline headers or remove the /* rule');
  }
  if (cspCount === 0) {
    const header = others[0];
    if (header === undefined) {
      fail(filePath, 'line ' + (block.start + 1) + ': empty /* rule looks like a damaged legacy writer rule — remove it or wrap the writer blocks in the region markers');
    }
    return false;
  }
  const allowed = new Set<string>([...LEGACY_BASELINE4, ...securityNames]);
  for (const header of others) {
    if (header.detach || !allowed.has(header.name.toLowerCase())) {
      fail(filePath, 'line ' + (header.line + 1) + ': /* rule header ' + JSON.stringify(header.name) + ' is not a released-writer name (3/4-name baseline or security.headers) — move it to a narrower path or remove it');
    }
  }
  const names = new Set(others.map((header) => header.name.toLowerCase()));
  for (const required of [LEGACY_BASELINE3, LEGACY_BASELINE4]) {
    if ([...required].every((name) => names.has(name))) return true;
  }
  const missing = [...LEGACY_BASELINE3].filter((name) => !names.has(name));
  fail(filePath, 'line ' + (block.start + 1) + ': /* rule is a partial legacy signature (missing ' + missing.join(', ') + ') — restore the full baseline or remove the /* rule');
}

// Merges the region into an existing _headers file. Marked file: the
// region text between markers is replaced, every other byte kept. Unmarked:
// legacy signature blocks (the /* security block, the workers.dev noindex
// rule, the /_assets immutable rule) are dropped and the region replaces the
// earliest signature block; comments and blank lines remain outside it.
// No signature block: the region goes to the file head.
// Returns the full file so collision checks retain rule context and line numbers.
function mergeHeaders(existing: string, regionText: string, filePath: string, securityNames: ReadonlySet<string>): string {
  const marked = readHeadersRegion(existing, filePath);
  if (marked !== null) {
    return marked.before + regionText + marked.after;
  }
  if (existing.trim() === '') return regionText;
  const { blocks, earlyIndented } = parseHeadersBlocks(existing, filePath, 'skip');
  if (earlyIndented.length > 0) {
    fail(filePath, 'line ' + (earlyIndented[0] + 1) + ': header line before any path line — put it under a path rule or remove it');
  }
  const signatureBlocks: HeadersBlock[] = [];
  const seenPaths = new Set<string>();
  for (const block of blocks) {
    if (block.path === '/*' || block.path === WORKERS_DEV_RULE) {
      if (seenPaths.has(block.path)) {
        fail(filePath, 'line ' + (block.start + 1) + ': a second ' + block.path + ' rule — keep one rule per path and re-run');
      }
      seenPaths.add(block.path);
    }
    if (block.path === '/*') {
      if (starBlockIsSignature(block, filePath, securityNames)) signatureBlocks.push(block);
    } else if (block.path === WORKERS_DEV_RULE) {
      const signature = block.headers.length === 1 && !block.headers[0].detach
        && block.headers[0].name.toLowerCase() === 'x-robots-tag' && block.headers[0].value === 'noindex';
      if (!signature) {
        fail(filePath, 'line ' + (block.start + 1) + ': ' + block.path + ' rule is a partial legacy signature (it must hold only "X-Robots-Tag: noindex") — restore the released rule or remove it');
      }
      signatureBlocks.push(block);
    } else if (block.path === ASSETS_RULE) {
      const signature = block.headers.length === 1 && !block.headers[0].detach
        && block.headers[0].name.toLowerCase() === 'cache-control' && block.headers[0].value === ASSETS_CACHE_VALUE;
      if (!signature) {
        fail(filePath, 'line ' + (block.start + 1) + ': ' + block.path + ' rule is a partial legacy signature (it must hold only "Cache-Control: ' + ASSETS_CACHE_VALUE + '") — restore the released rule or remove it');
      }
      signatureBlocks.push(block);
    }
  }
  const lines = existing.split('\n');
  if (signatureBlocks.length === 0) {
    return regionText + '\n' + existing;
  }
  const dropped: Set<number> = new Set(signatureBlocks.flatMap((block) => [
    block.start,
    ...block.headers.map((header) => header.line),
  ]));
  const regionLines = regionText.endsWith('\n') ? regionText.slice(0, -1).split('\n') : regionText.split('\n');
  const merged: string[] = [];
  let inserted = false;
  const earliest = Math.min(...signatureBlocks.map((block) => block.start));
  lines.forEach((line, index) => {
    if (dropped.has(index)) return;
    if (!inserted && index >= earliest) {
      merged.push(...regionLines);
      inserted = true;
    }
    merged.push(line);
  });
  if (!inserted) merged.push(...regionLines);
  return merged.join('\n');
}

function run(argv: string[]): number {
  let args: Args;
  try {
    args = parseArgs(argv);
  } catch (error) {
    console.error('write-policy: ' + (error as Error).message);
    return 2;
  }
  const project = path.resolve(args.project as string);
  const headersPath = path.join(project, 'public', '_headers');
  const policyPath = path.join(project, 'csp-policy.json');

  // Compute the region, merge it into the existing file (adoption or region
  // replace), then run the collision check: any refusal exits before either
  // output is written.
  let headersText: string;
  let policy: CspPolicyFile;
  try {
    policy = toPolicyFile(collectContributions({
      project,
      analytics: args.analytics,
      forms: args.forms,
    }));
    const analyticsPath = args.analytics !== null ? path.resolve(project, args.analytics) : null;
    const securityHeaders = analyticsPath !== null ? parseSecurityHeadersFromYaml(analyticsPath) : null;
    const regionText = renderHeaders(policy, securityHeaders, analyticsPath);
    headersText = mergeHeaders(
      fs.existsSync(headersPath) ? fs.readFileSync(headersPath, 'utf8') : '',
      regionText,
      headersPath,
      new Set(Object.keys(securityHeaders ?? {}).map((key) => key.toLowerCase())),
    );
    checkHeadersRegion(headersText, regionText, path.dirname(headersPath));
  } catch (error) {
    console.error('write-policy: ' + (error as Error).message);
    return 1;
  }

  fs.mkdirSync(path.dirname(headersPath), { recursive: true });
  fs.mkdirSync(path.dirname(policyPath), { recursive: true });
  fs.writeFileSync(headersPath, headersText);
  const policyJson = JSON.stringify(policy, null, 2) + '\n';
  fs.writeFileSync(policyPath, policyJson);
  // EmDash projects import the policy as a JSON module from src/emdash/;
  // the writer keeps that copy so a caller never runs a second compile.
  const emdashDir = path.join(project, 'src', 'emdash');
  if (fs.existsSync(emdashDir) && fs.statSync(emdashDir).isDirectory()) {
    fs.writeFileSync(path.join(emdashDir, 'csp-policy.json'), policyJson);
  }
  return 0;
}

if (import.meta.main) {
  process.exit(run(process.argv.slice(2)));
}
