/**
 * csp-compiler test (csp-contribution-compiler brief-1)
 *
 * Covers the shared directive model, the pure compileCsp function and the
 * write-policy CLI end to end:
 *
 * - Formspark + Botpoison forms.yaml compiles a policy allowing
 *   'self' + submit-form.com form-action, unpkg.com script-src and
 *   api.botpoison.com connect-src
 * - analytics-on contributions yield the GA4/GTM/Clarity sources
 * - analytics-off (no --analytics input) still compiles forms/fonts/embeds
 * - font delivery notes are discovered by name at <project>/font-delivery.json
 *   and <project>/src/offers/<slug>/font-delivery.json with no flag
 * - csp-embed-*.json notes directly in the project root are discovered with
 *   no flag; a JSON file with another name contributes nothing
 * - the data: embed source compiles for kind font only, failing any other
 *   kind and malformed notes naming the file
 * - outputs land at <project>/public/_headers and <project>/csp-policy.json
 *   whatever the cwd, plus src/emdash/csp-policy.json when src/emdash/ exists;
 *   the removed --font-delivery/--out-headers/--out-policy/--embed flags exit 2
 * - write-policy.ts, verify-csp-freshness.ts and build-entry.ts all refuse
 *   --embed, and no doc, script or live test passes it outside the refusal
 *   code, these tests and fixture recordings
 * - review-applicability contributions never reach the output
 * - byte-equal output across two runs with differently ordered inputs
 * - malformed input exits 1 naming the file
 *
 * Pure replay: no network; CLI runs write fixture inputs under os.tmpdir.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { describe, expect, test } from 'bun:test';
import {
  CSP_DIRECTIVES,
  REQUEST_KINDS,
  directiveFallback,
  requestKindToDirective,
  type CspDirective,
} from '../../skills/_shared/libraries/csp/directive-model';
import {
  compileCsp,
  type CspContribution,
} from '../../skills/_shared/libraries/csp/compile';

const ROOT = path.resolve(import.meta.dir, '..', '..');
const WRITE_POLICY = path.join(
  ROOT,
  'skills',
  '_shared',
  'libraries',
  'csp',
  'scripts',
  'write-policy.ts',
);

const POSTURE = { script_src_inline: true, style_src_inline: true };

function contribution(overrides: Partial<CspContribution>): CspContribution {
  return {
    producer: 'test-producer',
    origin: 'analytics-config',
    directive: 'connect-src',
    source: 'https://example.com',
    request_kind: 'fetch',
    applicability: 'production',
    ...overrides,
  };
}

describe('directive-model', () => {
  test('requestKindToDirective maps every request kind', () => {
    expect(requestKindToDirective('script')).toBe('script-src');
    expect(requestKindToDirective('stylesheet')).toBe('style-src');
    expect(requestKindToDirective('image')).toBe('img-src');
    expect(requestKindToDirective('font')).toBe('font-src');
    expect(requestKindToDirective('fetch')).toBe('connect-src');
    expect(requestKindToDirective('iframe')).toBe('frame-src');
    expect(requestKindToDirective('form')).toBe('form-action');
    expect(REQUEST_KINDS).toHaveLength(7);
  });

  test('fetch directives fall back to default-src', () => {
    for (const directive of [
      'script-src',
      'style-src',
      'img-src',
      'font-src',
      'connect-src',
      'frame-src',
      'object-src',
    ] as CspDirective[]) {
      expect(directiveFallback(directive)).toEqual([directive, 'default-src']);
    }
    expect(directiveFallback('default-src')).toEqual(['default-src']);
  });

  test('CSP_DIRECTIVES orders emitted directives', () => {
    expect(CSP_DIRECTIVES).toEqual([
      'default-src',
      'script-src',
      'style-src',
      'img-src',
      'font-src',
      'connect-src',
      'frame-src',
      'form-action',
      'frame-ancestors',
      'object-src',
      'base-uri',
    ]);
  });
});

describe('compileCsp', () => {
  test('orders directives per CSP_DIRECTIVES and dedupes sources', () => {
    const { header } = compileCsp(
      [
        contribution({ directive: 'connect-src', source: 'https://b.example' }),
        contribution({ directive: 'default-src', source: 'self' }),
        contribution({ directive: 'connect-src', source: 'https://a.example' }),
        contribution({ directive: 'connect-src', source: 'https://b.example' }),
      ],
      { script_src_inline: false, style_src_inline: false },
    );
    expect(header).toBe(
      "default-src 'self'; connect-src https://a.example https://b.example",
    );
  });

  test('renders bare self and none as quoted keywords', () => {
    const { header } = compileCsp(
      [
        contribution({ directive: 'default-src', source: 'self' }),
        contribution({ directive: 'object-src', source: 'none' }),
      ],
      { script_src_inline: false, style_src_inline: false },
    );
    expect(header).toBe("default-src 'self'; object-src 'none'");
  });

  test('appends unsafe-inline per posture flags', () => {
    const { header } = compileCsp(
      [
        contribution({ directive: 'script-src', source: 'https://unpkg.com', request_kind: 'script' }),
        contribution({ directive: 'style-src', source: 'https://fonts.googleapis.com', request_kind: 'stylesheet' }),
      ],
      POSTURE,
    );
    expect(header).toBe(
      "script-src 'self' 'unsafe-inline' https://unpkg.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    );
  });

  test('drops review-applicability contributions', () => {
    const { header, meta } = compileCsp(
      [
        contribution({ directive: 'default-src', source: 'self' }),
        contribution({
          directive: 'script-src',
          source: 'https://lens.tamdoma.ai',
          request_kind: 'script',
          applicability: 'review',
        }),
      ],
      { script_src_inline: false, style_src_inline: false },
    );
    expect(header).toBe("default-src 'self'");
    expect(meta).toBe("default-src 'self'");
  });

  test('meta omits frame-ancestors', () => {
    const { header, meta } = compileCsp(
      [
        contribution({ directive: 'default-src', source: 'self' }),
        contribution({ directive: 'frame-ancestors', source: 'none', request_kind: 'none' }),
      ],
      { script_src_inline: false, style_src_inline: false },
    );
    expect(header).toBe("default-src 'self'; frame-ancestors 'none'");
    expect(meta).toBe("default-src 'self'");
  });
});

interface PolicyFile {
  contributions: CspContribution[];
  contributions_sha256: string;
  header: string;
}

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
  headersText: string;
  policy: PolicyFile;
}

function tmpdir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'csp-compiler-'));
}

function runWritePolicy(dir: string, inputs: Record<string, string[]>, files: Record<string, string>, cwd: string = ROOT): RunResult {
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content);
  }
  const args = [WRITE_POLICY, '--project', dir];
  for (const [flag, values] of Object.entries(inputs)) {
    for (const value of values) args.push(flag, value);
  }
  const run = spawnSync('bun', args, { cwd, encoding: 'utf8' });
  const headersPath = path.join(dir, 'public', '_headers');
  const policyPath = path.join(dir, 'csp-policy.json');
  return {
    status: run.status ?? -1,
    stdout: run.stdout,
    stderr: run.stderr,
    headersText: fs.existsSync(headersPath) ? fs.readFileSync(headersPath, 'utf8') : '',
    policy: fs.existsSync(policyPath)
      ? (JSON.parse(fs.readFileSync(policyPath, 'utf8')) as PolicyFile)
      : { contributions: [], contributions_sha256: '', header: '' },
  };
}

const FORMS_YAML = [
  '$schema: forms-config-v1',
  'generated: "2026-10-07"',
  'forms:',
  '  - provider: formspark',
  '    form_id: "AbCdEfGh"',
  '    form_key: "site/contact"',
  '    name: "Lead capture"',
  '    owner: "acme-dental"',
  '    action: "https://submit-form.com/AbCdEfGh"',
  '    source: "/"',
  '    source_ref: "/.spec/shared/business/integrations/formspark.yaml"',
  '    spam_protection: botpoison',
  '',
].join('\n');

const FONT_DELIVERY = JSON.stringify({
  assets_root: 'public/fonts',
  fonts: [
    {
      family: 'Kit Serif',
      source: 'provider-embed',
      files: [],
      embed_url: 'https://use.typekit.net/abc1def.css',
      license_evidence: 'kit license',
      access: { status: 'granted', owner: 'client' },
    },
    {
      family: 'Inter',
      source: 'google',
      files: [],
      embed_url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400..700&display=swap',
      license_evidence: '',
      access: { status: 'granted', owner: 'operator' },
    },
    {
      family: 'System Sans',
      source: 'system',
      files: [],
      embed_url: null,
      license_evidence: '',
      access: { status: 'not-needed', owner: 'operator' },
    },
  ],
});

const EMBED_NOTE = JSON.stringify({ source: 'https://www.youtube.com', kind: 'iframe' });

const ANALYTICS_YAML = [
  'security:',
  '  csp_contributions:',
  '    - {producer: gtm, origin: analytics-config, directive: script-src, source: "https://www.googletagmanager.com", request_kind: script, applicability: production}',
  '    - {producer: gtm, origin: analytics-config, directive: frame-src, source: "https://www.googletagmanager.com", request_kind: iframe, applicability: production}',
  '    - {producer: ga4, origin: analytics-config, directive: connect-src, source: "https://www.google-analytics.com", request_kind: fetch, applicability: production}',
  '    - {producer: clarity, origin: analytics-config, directive: script-src, source: "https://www.clarity.ms", request_kind: script, applicability: production}',
  '    - {producer: clarity, origin: analytics-config, directive: connect-src, source: "https://c.bing.com", request_kind: fetch, applicability: production}',
  '',
].join('\n');

function cspLine(headersText: string): string {
  const match = /Content-Security-Policy:\s*(.+)/.exec(headersText);
  if (match === null) throw new Error('no CSP line in _headers:\n' + headersText);
  return match[1].trim();
}

const REGION_BEGIN = '# tamdoma:headers:begin';
const REGION_END = '# tamdoma:headers:end';
const ASSETS_CACHE = 'Cache-Control: public, max-age=31536000, immutable';

// The writer owns only the marked region of _headers. Slices out the region
// body between the begin/end markers so headerBlocks sees only owned rules.
function regionSlice(fileText: string): string {
  const begin = fileText.indexOf(REGION_BEGIN);
  const end = fileText.indexOf(REGION_END);
  if (begin === -1 || end === -1 || end <= begin) {
    throw new Error('missing region markers in _headers:\n' + fileText);
  }
  return fileText.slice(begin + REGION_BEGIN.length + 1, end);
}

// _headers blocks keyed by their unindented rule line; each block holds its
// indented "Header: value" lines as written.
function headerBlocks(headersText: string): Map<string, string[]> {
  const blocks = new Map<string, string[]>();
  let current: string[] | null = null;
  for (const line of headersText.split('\n')) {
    if (line === '') continue;
    if (line.startsWith(' ')) {
      if (current === null) throw new Error('header line before any rule: ' + line);
      current.push(line.trim());
    } else {
      current = [];
      blocks.set(line, current);
    }
  }
  return blocks;
}

describe('write-policy CLI', () => {
  test('formspark + botpoison forms.yaml compiles form-action and botpoison grants', () => {
    const dir = tmpdir();
    const result = runWritePolicy(
      dir,
      { '--forms': ['forms.yaml'] },
      { 'forms.yaml': FORMS_YAML },
    );
    expect(result.status).toBe(0);
    const csp = cspLine(result.headersText);
    expect(csp).toContain("form-action 'self' https://submit-form.com");
    expect(csp).toContain("script-src 'self' 'unsafe-inline' https://unpkg.com");
    expect(csp).toContain("connect-src https://api.botpoison.com");
    expect(csp).not.toContain("connect-src https://unpkg.com");
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(result.headersText.startsWith(REGION_BEGIN + '\n')).toBe(true);
    expect(result.policy.header).toBe(csp);
    expect(result.policy.contributions_sha256).toMatch(/^[0-9a-f]{64}$/);
    const botpoison = result.policy.contributions.filter(
      (c) => c.producer === 'botpoison',
    );
    expect(botpoison.map((c) => c.directive).sort()).toEqual([
      'connect-src',
      'script-src',
    ]);
    const baseline = result.policy.contributions.filter(
      (c) => c.origin === 'baseline',
    );
    expect(baseline.map((c) => c.directive).sort()).toEqual([
      'base-uri',
      'default-src',
      'frame-ancestors',
      'object-src',
    ]);
  });

  // botpoison-csp-origins criterion 1: the SDK origin stays in script-src,
  // the Botpoison API origin replaces it in connect-src, and every declared
  // form gets form-action 'self' beside its Formspark origin so the
  // post-submit redirect back to the site is covered without a domain in
  // the policy.
  test("formspark + botpoison forms.yaml compiles form-action 'self' and the botpoison API grant", () => {
    const dir = tmpdir();
    const result = runWritePolicy(
      dir,
      { '--forms': ['forms.yaml'] },
      { 'forms.yaml': FORMS_YAML },
    );
    expect(result.status).toBe(0);
    const csp = cspLine(result.headersText);
    expect(csp).toContain("script-src 'self' 'unsafe-inline' https://unpkg.com");
    expect(csp).toContain('connect-src https://api.botpoison.com');
    expect(csp).not.toContain('connect-src https://unpkg.com');
    expect(csp).toContain("form-action 'self' https://submit-form.com");
    const botpoison = result.policy.contributions.filter(
      (c) => c.producer === 'botpoison',
    );
    expect(
      botpoison.map((c) => [c.directive, c.source] as const).sort(),
    ).toEqual([
      ['connect-src', 'https://api.botpoison.com'],
      ['script-src', 'https://unpkg.com'],
    ]);
    expect(
      result.policy.contributions.some(
        (c) => c.directive === 'form-action' && c.source === 'self',
      ),
    ).toBe(true);
  });

  test('analytics-on contributions yield GA4/GTM/Clarity sources', () => {
    const dir = tmpdir();
    const result = runWritePolicy(
      dir,
      { '--analytics': ['analytics.yaml'], '--forms': ['forms.yaml'] },
      { 'analytics.yaml': ANALYTICS_YAML, 'forms.yaml': FORMS_YAML },
    );
    expect(result.status).toBe(0);
    const csp = cspLine(result.headersText);
    expect(csp).toContain('https://www.googletagmanager.com');
    expect(csp).toContain('https://www.google-analytics.com');
    expect(csp).toContain('https://www.clarity.ms');
    expect(csp).toContain('https://c.bing.com');
    expect(csp).toContain('frame-src https://www.googletagmanager.com');
  });

  test('analytics-off still compiles forms, fonts and embeds', () => {
    const dir = tmpdir();
    const result = runWritePolicy(
      dir,
      {
        '--forms': ['forms.yaml'],
      },
      {
        'forms.yaml': FORMS_YAML,
        'font-delivery.json': FONT_DELIVERY,
        'csp-embed-youtube.json': EMBED_NOTE,
      },
    );
    expect(result.status).toBe(0);
    const csp = cspLine(result.headersText);
    expect(csp).toContain("form-action 'self' https://submit-form.com");
    expect(csp).toContain('https://use.typekit.net');
    expect(csp).toContain('https://fonts.googleapis.com');
    expect(csp).toContain('frame-src https://www.youtube.com');
    expect(csp).toContain('https://fonts.gstatic.com');
    expect(csp).not.toContain('googletagmanager');
  });

  test('review contribution never appears in output', () => {
    const dir = tmpdir();
    const analytics = ANALYTICS_YAML + '    - {producer: lens, origin: analytics-config, directive: script-src, source: "https://lens.tamdoma.ai", request_kind: script, applicability: review}\n';
    const result = runWritePolicy(
      dir,
      { '--analytics': ['analytics.yaml'] },
      { 'analytics.yaml': analytics },
    );
    expect(result.status).toBe(0);
    expect(result.headersText).not.toContain('lens.tamdoma.ai');
    expect(cspLine(result.headersText)).toBe(
      "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.clarity.ms https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; connect-src https://c.bing.com https://www.google-analytics.com; frame-src https://www.googletagmanager.com; frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
    );
  });

  test('byte-equal output across differently ordered inputs', () => {
    const files = {
      'forms.yaml': FORMS_YAML,
      'font-delivery.json': FONT_DELIVERY,
      'csp-embed-youtube.json': EMBED_NOTE,
      'csp-embed-vimeo.json': JSON.stringify({ source: 'https://player.vimeo.com', kind: 'iframe' }),
      'analytics.yaml': ANALYTICS_YAML,
    };
    const dirA = tmpdir();
    const a = runWritePolicy(
      dirA,
      {
        '--analytics': ['analytics.yaml'],
        '--forms': ['forms.yaml'],
      },
      files,
    );
    const dirB = tmpdir();
    const b = runWritePolicy(
      dirB,
      {
        '--forms': ['forms.yaml'],
        '--analytics': ['analytics.yaml'],
      },
      files,
    );
    expect(a.status).toBe(0);
    expect(b.status).toBe(0);
    expect(a.headersText).toBe(b.headersText);
    expect(fs.readFileSync(path.join(dirA, 'csp-policy.json'), 'utf8')).toBe(
      fs.readFileSync(path.join(dirB, 'csp-policy.json'), 'utf8'),
    );
    expect(a.policy.contributions_sha256).toBe(b.policy.contributions_sha256);
  });

  test('malformed YAML exits 1 naming the file', () => {
    const dir = tmpdir();
    const result = runWritePolicy(
      dir,
      { '--forms': ['forms.yaml'] },
      { 'forms.yaml': 'forms: [not: valid: yaml\n  - broken' },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('forms.yaml');
  });

  test('forms entry with a csp field exits 1 as schema violation', () => {
    const dir = tmpdir();
    const forms = FORMS_YAML.replace(
      'spam_protection: botpoison',
      'spam_protection: botpoison\n    csp:\n      - directive: script-src',
    );
    const result = runWritePolicy(dir, { '--forms': ['forms.yaml'] }, { 'forms.yaml': forms });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('forms.yaml');
  });

  test('forms entry carrying file_upload_field contributes connect-src self', () => {
    const dir = tmpdir();
    const forms = FORMS_YAML.replace(
      'spam_protection: botpoison',
      'spam_protection: botpoison\n    file_upload_field: crtezi',
    );
    const result = runWritePolicy(dir, { '--forms': ['forms.yaml'] }, { 'forms.yaml': forms });
    expect(result.status).toBe(0);
    const csp = cspLine(result.headersText);
    expect(csp).toMatch(/connect-src\s+'self'(\s|$)/);
    const uploads = result.policy.contributions.filter(
      (c) => c.directive === 'connect-src' && c.source === "'self'",
    );
    expect(uploads.length).toBe(1);
  });

  test('forms entry with an unknown field still exits 1 as schema violation', () => {
    const dir = tmpdir();
    const forms = FORMS_YAML.replace(
      'spam_protection: botpoison',
      'spam_protection: botpoison\n    upload_field: crtezi',
    );
    const result = runWritePolicy(dir, { '--forms': ['forms.yaml'] }, { 'forms.yaml': forms });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('forms.yaml');
    expect(result.stderr).toContain('upload_field');
  });

  test('zero inputs compiles the baseline only', () => {
    const dir = tmpdir();
    const result = runWritePolicy(dir, {}, {});
    expect(result.status).toBe(0);
    expect(cspLine(result.headersText)).toBe(
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
    );
  });

  // headers-cache-region criterion 1: the writer owns the marked region —
  // between the begin/end markers the /* block carries the compiled CSP
  // (unchanged) plus the four baseline security headers, workers.dev version
  // URLs get their own noindex rule, and /_assets/* pins immutable caching.
  test('writes the marked _headers region: baseline headers under /*, a workers.dev noindex rule and immutable /_assets caching', () => {
    const dir = tmpdir();
    const result = runWritePolicy(
      dir,
      { '--analytics': ['analytics.yaml'], '--forms': ['forms.yaml'] },
      { 'analytics.yaml': ANALYTICS_YAML, 'forms.yaml': FORMS_YAML },
    );
    expect(result.status).toBe(0);
    expect(result.headersText.startsWith(REGION_BEGIN + '\n')).toBe(true);
    expect(result.headersText.trimEnd().endsWith(REGION_END)).toBe(true);
    const blocks = headerBlocks(regionSlice(result.headersText));
    const rule = blocks.get('/*');
    expect(rule).toEqual([
      'Content-Security-Policy: ' + result.policy.header,
      'X-Content-Type-Options: nosniff',
      'Referrer-Policy: strict-origin-when-cross-origin',
      'X-Frame-Options: DENY',
      'Strict-Transport-Security: max-age=31536000',
    ]);
    expect(rule?.some((line) => line.startsWith('X-Robots-Tag'))).toBe(false);
    expect(blocks.get('https://:version.:subdomain.workers.dev/*')).toEqual([
      'X-Robots-Tag: noindex',
    ]);
    expect(blocks.get('/_assets/*')).toEqual([ASSETS_CACHE]);
    expect([...blocks.keys()]).toEqual([
      '/*',
      'https://:version.:subdomain.workers.dev/*',
      '/_assets/*',
    ]);
  });

  test('a run with no contribution inputs writes the same region with the baseline CSP', () => {
    const dir = tmpdir();
    const result = runWritePolicy(dir, {}, {});
    expect(result.status).toBe(0);
    expect(result.headersText.startsWith(REGION_BEGIN + '\n')).toBe(true);
    expect(result.headersText.trimEnd().endsWith(REGION_END)).toBe(true);
    const blocks = headerBlocks(regionSlice(result.headersText));
    expect(blocks.get('/*')).toEqual([
      'Content-Security-Policy: ' + result.policy.header,
      'X-Content-Type-Options: nosniff',
      'Referrer-Policy: strict-origin-when-cross-origin',
      'X-Frame-Options: DENY',
      'Strict-Transport-Security: max-age=31536000',
    ]);
    expect(blocks.get('https://:version.:subdomain.workers.dev/*')).toEqual([
      'X-Robots-Tag: noindex',
    ]);
    expect(blocks.get('/_assets/*')).toEqual([ASSETS_CACHE]);
    expect([...blocks.keys()]).toEqual([
      '/*',
      'https://:version.:subdomain.workers.dev/*',
      '/_assets/*',
    ]);
  });

  // headers-single-writer criterion 2: security.headers overrides a baseline
  // header by name (case-insensitive); the CSP pair and X-Robots-Tag are
  // refused naming the analytics file and key, and refusal writes no file.
  test('security.headers overrides a baseline header by name, case-insensitive', () => {
    const dir = tmpdir();
    const analytics = ANALYTICS_YAML + '  headers:\n    x-frame-options: SAMEORIGIN\n';
    const result = runWritePolicy(
      dir,
      { '--analytics': ['analytics.yaml'] },
      { 'analytics.yaml': analytics },
    );
    expect(result.status).toBe(0);
    const rule = headerBlocks(result.headersText).get('/*');
    expect(rule?.filter((line) => /^X-Frame-Options:/i.test(line))).toEqual([
      'X-Frame-Options: SAMEORIGIN',
    ]);
  });

  // hsts-baseline criterion 2: a security.headers entry overrides the
  // fourth baseline header case-insensitively, rendering exactly one HSTS
  // line with the override value at the baseline's own key spelling.
  test('security.headers overrides strict-transport-security case-insensitively', () => {
    const dir = tmpdir();
    const analytics = ANALYTICS_YAML + '  headers:\n    strict-transport-security: max-age=0\n';
    const result = runWritePolicy(
      dir,
      { '--analytics': ['analytics.yaml'] },
      { 'analytics.yaml': analytics },
    );
    expect(result.status).toBe(0);
    const rule = headerBlocks(result.headersText).get('/*');
    expect(rule?.filter((line) => /^Strict-Transport-Security:/i.test(line))).toEqual([
      'Strict-Transport-Security: max-age=0',
    ]);
  });

  test.each([
    'content-security-policy',
    'Content-Security-Policy-Report-Only',
    'x-robots-tag',
  ])('security.headers key %s is refused naming the file and key, writing no file', (key) => {
    const dir = tmpdir();
    const analytics = ANALYTICS_YAML + '  headers:\n    ' + key + ': denied\n';
    const result = runWritePolicy(
      dir,
      { '--analytics': ['analytics.yaml'] },
      { 'analytics.yaml': analytics },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('analytics.yaml');
    expect(result.stderr).toContain(key);
    expect(fs.existsSync(path.join(dir, 'public', '_headers'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'csp-policy.json'))).toBe(false);
  });
});

test('font delivery preserves local Fontsource and mixed local/provider font requests', () => {
  for (const fonts of [
    [{ family: 'Inter', source: 'google', embed_url: 'https://fonts.googleapis.com/css2?family=Inter' }],
    [{ family: 'Local', source: 'local', files: [{ path: 'local.woff2' }] },
      { family: 'Provider', source: 'provider-embed', embed_url: 'https://use.typekit.net/kit.css' }],
  ]) {
    const dir: string = tmpdir();
    try {
      const result: RunResult = runWritePolicy(dir, {}, {
        'font-delivery.json': JSON.stringify({ fonts }),
      });
      expect(result.status).toBe(0);
      const directive: string = cspLine(result.headersText).split('; ').find((value: string) => value.startsWith('font-src ')) as string;
      expect(directive.split(' ')).toContain("'self'");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

// csp-finds-fonts-and-outputs criterion 1: the writer finds
// font-delivery.json at the project root and under src/offers/<slug>/ by
// name, with no flag — a root note and an offer note both contribute.
describe('write-policy font-delivery discovery', () => {
  const ROOT_NOTE = JSON.stringify({
    assets_root: 'public/fonts',
    fonts: [{ family: 'Kit Serif', source: 'provider-embed', files: [], embed_url: 'https://use.typekit.net/rootkit.css' }],
  });
  const OFFER_NOTE = JSON.stringify({
    assets_root: '/offers/winter/fonts',
    fonts: [{ family: 'Offer Kit', source: 'provider-embed', files: [], embed_url: 'https://offerfonts.example.com/kit.css' }],
  });

  test('discovers font-delivery.json at the project root and under src/offers/<slug>/', () => {
    const dir = tmpdir();
    try {
      fs.mkdirSync(path.join(dir, 'src', 'offers', 'winter'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'src', 'offers', 'winter', 'font-delivery.json'), OFFER_NOTE);
      const result = runWritePolicy(dir, {}, { 'font-delivery.json': ROOT_NOTE });
      expect(result.status, result.stderr).toBe(0);
      const csp = cspLine(result.headersText);
      expect(csp).toContain('https://use.typekit.net');
      expect(csp).toContain('https://offerfonts.example.com');
      expect(csp).toContain("font-src 'self'");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a malformed discovered font-delivery.json exits 1 naming the file', () => {
    const dir = tmpdir();
    try {
      const result = runWritePolicy(dir, {}, { 'font-delivery.json': '{not json' });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('font-delivery.json');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a _font-delivery.json design note or a note outside root/src/offers/* contributes nothing', () => {
    const dir = tmpdir();
    try {
      fs.mkdirSync(path.join(dir, 'public'), { recursive: true });
      const sentinel = JSON.stringify({
        assets_root: 'x',
        fonts: [{ family: 'Sneaky', source: 'provider-embed', files: [], embed_url: 'https://sneaky.example.com/kit.css' }],
      });
      fs.writeFileSync(path.join(dir, '_font-delivery.json'), sentinel);
      fs.writeFileSync(path.join(dir, 'public', 'font-delivery.json'), sentinel);
      const result = runWritePolicy(dir, {}, {});
      expect(result.status, result.stderr).toBe(0);
      expect(cspLine(result.headersText)).not.toContain('sneaky.example.com');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

// csp-embed-notes criterion 1: every csp-embed-*.json directly in the
// project root contributes without a flag, in sorted order; a JSON file
// with another name or in another directory contributes nothing.
describe('write-policy embed-note discovery', () => {
  test('csp-embed-*.json in the project root contributes without a flag; another name does not', () => {
    const dir = tmpdir();
    try {
      const result = runWritePolicy(
        dir,
        {},
        {
          'csp-embed-youtube.json': EMBED_NOTE,
          'embed-vimeo.json': JSON.stringify({ source: 'https://player.vimeo.com', kind: 'iframe' }),
        },
      );
      expect(result.status, result.stderr).toBe(0);
      const csp = cspLine(result.headersText);
      expect(csp).toContain('frame-src https://www.youtube.com');
      expect(csp).not.toContain('vimeo');
      expect(
        result.policy.contributions.filter((c) => c.origin === 'embed').map((c) => c.producer),
      ).toEqual(['embed:csp-embed-youtube.json']);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a note outside the project root level contributes nothing', () => {
    const dir = tmpdir();
    try {
      fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'src', 'csp-embed-youtube.json'),
        EMBED_NOTE,
      );
      const result = runWritePolicy(dir, {}, {});
      expect(result.status, result.stderr).toBe(0);
      expect(cspLine(result.headersText)).not.toContain('youtube');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('two malformed notes fail in sorted filename order', () => {
    const dir = tmpdir();
    try {
      const result = runWritePolicy(
        dir,
        {},
        {
          'csp-embed-zeta.json': '{not json',
          'csp-embed-alpha.json': '{not json',
        },
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('csp-embed-alpha.json');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

// csp-embed-notes criterion 3: a data: source compiles to font-src data:
// for kind font only; data: on any other kind fails naming the file, and a
// malformed discovered note fails naming the file.
describe('write-policy data: embed sources', () => {
  test('a data: note of kind font compiles to font-src data:', () => {
    const dir = tmpdir();
    try {
      const result = runWritePolicy(
        dir,
        {},
        { 'csp-embed-fonts.json': JSON.stringify({ source: 'data:', kind: 'font' }) },
      );
      expect(result.status, result.stderr).toBe(0);
      const directive = cspLine(result.headersText)
        .split('; ')
        .find((value) => value.startsWith('font-src ')) as string;
      expect(directive.split(' ')).toContain('data:');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a data: note of kind image fails naming the file', () => {
    const dir = tmpdir();
    try {
      const result = runWritePolicy(
        dir,
        {},
        { 'csp-embed-img.json': JSON.stringify({ source: 'data:', kind: 'image' }) },
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('csp-embed-img.json');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a malformed embed note fails naming the file', () => {
    const dir = tmpdir();
    try {
      const result = runWritePolicy(dir, {}, { 'csp-embed-broken.json': '{not json' });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('csp-embed-broken.json');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

// csp-finds-fonts-and-outputs criterion 2: outputs are fixed under
// --project — public/_headers and csp-policy.json always,
// src/emdash/csp-policy.json only when src/emdash/ exists — and the removed
// flags exit 2 naming the flag.
describe('write-policy fixed outputs and removed flags', () => {
  test('writes public/_headers and csp-policy.json under --project whatever the cwd', () => {
    const dir = tmpdir();
    const cwd = tmpdir();
    try {
      const result = runWritePolicy(dir, {}, {}, cwd);
      expect(result.status, result.stderr).toBe(0);
      expect(fs.existsSync(path.join(dir, 'public', '_headers'))).toBe(true);
      expect(fs.existsSync(path.join(dir, 'csp-policy.json'))).toBe(true);
      expect(fs.existsSync(path.join(cwd, 'public'))).toBe(false);
      expect(fs.existsSync(path.join(cwd, 'csp-policy.json'))).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
      fs.rmSync(cwd, { recursive: true, force: true });
    }
  });

  test('writes src/emdash/csp-policy.json only when src/emdash/ exists', () => {
    const withEmdash = tmpdir();
    const withoutEmdash = tmpdir();
    try {
      fs.mkdirSync(path.join(withEmdash, 'src', 'emdash'), { recursive: true });
      const a = runWritePolicy(withEmdash, {}, {});
      expect(a.status, a.stderr).toBe(0);
      const emdashPolicy = path.join(withEmdash, 'src', 'emdash', 'csp-policy.json');
      expect(fs.existsSync(emdashPolicy)).toBe(true);
      expect(fs.readFileSync(emdashPolicy, 'utf8')).toBe(
        fs.readFileSync(path.join(withEmdash, 'csp-policy.json'), 'utf8'),
      );
      const b = runWritePolicy(withoutEmdash, {}, {});
      expect(b.status, b.stderr).toBe(0);
      expect(fs.existsSync(path.join(withoutEmdash, 'src', 'emdash', 'csp-policy.json'))).toBe(false);
    } finally {
      fs.rmSync(withEmdash, { recursive: true, force: true });
      fs.rmSync(withoutEmdash, { recursive: true, force: true });
    }
  });

  test.each([
    ['--font-delivery', ['note.json']],
    ['--out-headers', ['public/_headers']],
    ['--out-policy', ['csp-policy.json']],
    ['--embed', ['csp-embed-youtube.json']],
  ] as const)('removed flag %s exits 2 naming it', (flag, values) => {
    const dir = tmpdir();
    try {
      const run = spawnSync('bun', [WRITE_POLICY, '--project', dir, flag, ...values], { cwd: ROOT, encoding: 'utf8' });
      expect(run.status ?? -1).toBe(2);
      expect(run.stderr).toContain('removed');
      expect(run.stderr).toContain(flag);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a removed flag with no value still exits 2 naming it', () => {
    const dir = tmpdir();
    try {
      const run = spawnSync('bun', [WRITE_POLICY, '--project', dir, '--out-headers'], { cwd: ROOT, encoding: 'utf8' });
      expect(run.status ?? -1).toBe(2);
      expect(run.stderr).toContain('removed');
      expect(run.stderr).toContain('--out-headers');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

// csp-embed-notes criterion 2: verify-csp-freshness.ts joins write-policy's
// removed-flag refusal and build-entry.ts refuses --embed by name with
// halt('INVALID_INPUT', ...) before any step runs; outside the refusal
// code, these tests and fixture recordings nothing passes the flag.
describe('--embed refusal across the three entry points', () => {
  const VERIFY_FRESHNESS = path.join(
    ROOT,
    'skills',
    'dev-build-astro',
    'scripts',
    'verify-csp-freshness.ts',
  );
  const BUILD_ENTRY = path.join(
    ROOT,
    'skills',
    'dev-build-astro',
    'scripts',
    'build-entry.ts',
  );

  test('verify-csp-freshness.ts exits 2 naming the removed --embed flag', () => {
    const dir = tmpdir();
    try {
      const run = spawnSync(
        'bun',
        [VERIFY_FRESHNESS, '--project', dir, '--dist-root', path.join(dir, 'dist'), '--embed', 'csp-embed-x.json'],
        { cwd: ROOT, encoding: 'utf8' },
      );
      expect(run.status ?? -1).toBe(2);
      expect(run.stderr).toContain('removed');
      expect(run.stderr).toContain('--embed');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('build-entry.ts halts INVALID_INPUT naming --embed before any step', () => {
    const dir = tmpdir();
    try {
      const run = spawnSync(
        'bun',
        [BUILD_ENTRY, '--project', dir, '--embed', 'csp-embed-x.json'],
        { cwd: ROOT, encoding: 'utf8' },
      );
      expect(run.status ?? -1).toBe(1);
      expect(run.stderr).toContain('INVALID_INPUT');
      expect(run.stderr).toContain('--embed');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('no caller passes --embed outside the refusal code, these tests and recordings', () => {
    // Pattern assembled so this file does not scan itself through the bare
    // flag string; the file is excluded anyway because its refusal tests
    // legitimately name it.
    const flag = '--' + 'embed';
    const result = spawnSync('rg', ['--hidden', '-l', '-e', flag, '.claude'], { cwd: path.dirname(ROOT), encoding: 'utf8' });
    const offenders = (result.stdout ?? '')
      .split('\n')
      .filter((line) => line !== '')
      .filter((line) => line !== '.claude/hooks/tests/csp-compiler.test.ts')
      .filter((line) => line !== '.claude/hooks/tests/csp-build-materialization.test.ts')
      .filter((line) => line !== '.claude/skills/_shared/libraries/csp/scripts/write-policy.ts')
      .filter((line) => line !== '.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts')
      .filter((line) => line !== '.claude/skills/dev-build-astro/scripts/build-entry.ts')
      .filter((line) => !/^\.claude\/hooks\/tests\/fixtures\/[^/]+\/recordings\//.test(line));
    expect(offenders, 'live references to ' + flag + ' remain:\n' + offenders.join('\n')).toEqual([]);
  });
});
