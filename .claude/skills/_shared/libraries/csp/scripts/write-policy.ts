#!/usr/bin/env bun
/**
 * write-policy.ts (csp-contribution-compiler brief-1, plan D4)
 *
 * Reads a project's collected CSP inputs, prepends the build-owner baseline,
 * compiles the policy and writes both materializations. It is the single author
 * of the whole _headers file: the "/*" block carries the compiled CSP line plus
 * the four baseline security headers (X-Content-Type-Options, Referrer-Policy,
 * X-Frame-Options, Strict-Transport-Security: max-age=31536000),
 * a separate workers.dev version rule carries
 * "X-Robots-Tag: noindex", and analytics security.headers values override the
 * baseline names case-insensitively (reserved names are refused).
 *
 *   bun write-policy.ts --project <root>
 *     [--analytics <path>] [--forms <path>] [--font-delivery <path>]
 *     [--embed <path>]...
 *     --out-headers <path> --out-policy <path>
 *
 * --out-headers receives that whole _headers file; --out-policy receives
 * csp-policy.json = { contributions, contributions_sha256, header }.
 * An absent optional flag is skipped; a flag naming a missing or malformed
 * file exits 1 naming the file and the error.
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

// Written by the compiler or the workers.dev rule; security.headers may not set them.
const RESERVED_HEADERS: ReadonlySet<string> = new Set<string>([
  'content-security-policy',
  'content-security-policy-report-only',
  'x-robots-tag',
]);

const WORKERS_DEV_RULE = 'https://:version.:subdomain.workers.dev/*';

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

// Embed note {source, kind} -> the directive for that request kind.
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
  return [{
    producer: 'embed:' + path.basename(filePath),
    origin: 'embed',
    directive: requestKindToDirective(kind),
    source: urlOrigin(filePath, 'source', doc.source),
    request_kind: kind,
    applicability: 'production',
  }];
}

interface Args {
  project: string | null;
  analytics: string | null;
  forms: string | null;
  fontDelivery: string | null;
  embeds: string[];
  outHeaders: string | null;
  outPolicy: string | null;
}

const FLAG_MAP: Record<string, 'analytics' | 'forms' | 'fontDelivery' | 'outHeaders' | 'outPolicy'> = {
  '--analytics': 'analytics',
  '--forms': 'forms',
  '--font-delivery': 'fontDelivery',
  '--out-headers': 'outHeaders',
  '--out-policy': 'outPolicy',
};

function parseArgs(argv: string[]): Args {
  const args: Args = {
    project: null,
    analytics: null,
    forms: null,
    fontDelivery: null,
    embeds: [],
    outHeaders: null,
    outPolicy: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (value === undefined) throw new Error('missing value for ' + flag);
    if (flag === '--project') {
      args.project = value;
    } else if (flag === '--embed') {
      args.embeds.push(value);
    } else if (flag in FLAG_MAP) {
      const key = FLAG_MAP[flag];
      if (args[key] !== null) throw new Error('duplicate flag ' + flag);
      args[key] = value;
    } else {
      throw new Error('unknown argument ' + flag);
    }
    i++;
  }
  if (args.project === null || args.outHeaders === null || args.outPolicy === null) {
    throw new Error('usage: write-policy.ts --project <root> [--analytics <path>] [--forms <path>] [--font-delivery <path>] [--embed <path>]... --out-headers <path> --out-policy <path>');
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
  fontDelivery: string | null;
  embeds: string[];
}

// Collect contributions from the supplied input files, resolved against the
// project root, prefixed by the build-owner baseline. Throws naming the file.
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
  if (inputs.fontDelivery !== null) {
    contributions.push(...fontDeliveryContributions(resolveInput(inputs.fontDelivery)));
  }
  for (const embed of inputs.embeds) {
    contributions.push(...embedContributions(resolveInput(embed)));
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

// The whole _headers file: the "/*" block (CSP line, then the merged baseline
// headers) and the workers.dev noindex rule.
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
    '/*',
    '  Content-Security-Policy: ' + policy.header,
    ...mergeSecurityHeaders(securityHeaders).map(([name, value]) => '  ' + name + ': ' + value),
    '',
    WORKERS_DEV_RULE,
    '  X-Robots-Tag: noindex',
    '',
  ].join('\n');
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
  const resolveOutput = (output: string): string =>
    path.isAbsolute(output) ? output : path.resolve(project, output);

  let headersText: string;
  let policy: CspPolicyFile;
  try {
    policy = toPolicyFile(collectContributions({
      project,
      analytics: args.analytics,
      forms: args.forms,
      fontDelivery: args.fontDelivery,
      embeds: args.embeds,
    }));
    const analyticsPath = args.analytics !== null ? path.resolve(project, args.analytics) : null;
    const securityHeaders = analyticsPath !== null ? parseSecurityHeadersFromYaml(analyticsPath) : null;
    headersText = renderHeaders(policy, securityHeaders, analyticsPath);
  } catch (error) {
    console.error('write-policy: ' + (error as Error).message);
    return 1;
  }

  const headersPath = resolveOutput(args.outHeaders as string);
  const policyPath = resolveOutput(args.outPolicy as string);
  fs.mkdirSync(path.dirname(headersPath), { recursive: true });
  fs.mkdirSync(path.dirname(policyPath), { recursive: true });
  fs.writeFileSync(headersPath, headersText);
  fs.writeFileSync(policyPath, JSON.stringify(policy, null, 2) + '\n');
  return 0;
}

if (import.meta.main) {
  process.exit(run(process.argv.slice(2)));
}
