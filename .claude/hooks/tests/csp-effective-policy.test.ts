/**
 * csp-effective-policy test (csp-effective-policy-check U1, plan D1-D8)
 *
 * Covers the evaluator and the check-effective-policy CLI end to end:
 *
 * - directive chains per evaluation kind (form-action has no fallback)
 * - restrictive specific directive overrides an allowing fallback
 *   (default-src * + script-src 'self' blocks an external script)
 * - every enforced occurrence is intersected: a second header policy or a
 *   meta CSP that blocks a request yields a finding naming that occurrence
 * - a policy granting a Lens review origin produces a review_grant finding
 *   naming the origin and the directive that grants it
 * - CLI --built exits 0 on a synthetic dist whose policy covers its
 *   requests and exits 1 with findings JSON when the grant is removed
 * - CLI --served replays a capture file: meta CSP blocking a request the
 *   header allowed, expected_csp mismatch, malformed capture -> exit 2
 *
 * Pure replay: no network; synthetic dist/capture trees live in mkdtemp.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { describe, expect, test } from 'bun:test';
import {
  REVIEW_API_ORIGIN,
  REVIEW_SCRIPT_ORIGIN,
  parsePolicy,
  type ReviewCspPolicyOccurrence,
} from '../../../integrations/lens/review-csp-contract';
import {
  checkPoliciesForRequests,
  collectRequests,
  directiveChain,
  effectivePolicy,
  readHeaderPolicies,
  reviewGrantFindings,
  type CollectedRequest,
} from '../../skills/_shared/libraries/csp/effective-policy';

const ROOT = path.resolve(import.meta.dir, '..', '..');
const CHECK_CLI = path.join(
  ROOT,
  'skills',
  '_shared',
  'libraries',
  'csp',
  'scripts',
  'check-effective-policy.ts',
);
const BASE_URL = 'https://site.example.test';

function headerOccurrences(...texts: string[]): ReviewCspPolicyOccurrence[] {
  return texts.map((text, index) => ({
    source: 'header' as const,
    index,
    policy: parsePolicy(text),
  }));
}

function metaOccurrence(text: string, index = 0): ReviewCspPolicyOccurrence {
  return { source: 'meta', index, policy: parsePolicy(text) };
}

function runCli(args: string[]): { status: number; stdout: string; stderr: string } {
  const run = spawnSync('bun', [CHECK_CLI, ...args], { cwd: ROOT, encoding: 'utf8' });
  return { status: run.status ?? -1, stdout: run.stdout, stderr: run.stderr };
}

function findingsOf(stdout: string, stderr: string): { verdict: string; directive: string; request_url: string; detail: string; policy_source: string }[] {
  const payload = stdout.trim() !== '' ? stdout : stderr;
  return (JSON.parse(payload) as { findings: ReturnType<typeof findingsOf> }).findings;
}

describe('directiveChain', () => {
  test('maps every evaluation kind to its CSP3 chain', () => {
    expect(directiveChain('script')).toEqual(['script-src-elem', 'script-src', 'default-src']);
    expect(directiveChain('inline-script')).toEqual(['script-src-elem', 'script-src', 'default-src']);
    expect(directiveChain('stylesheet')).toEqual(['style-src-elem', 'style-src', 'default-src']);
    expect(directiveChain('inline-style')).toEqual(['style-src-attr', 'style-src', 'default-src']);
    expect(directiveChain('image')).toEqual(['img-src', 'default-src']);
    expect(directiveChain('font')).toEqual(['font-src', 'default-src']);
    expect(directiveChain('fetch')).toEqual(['connect-src', 'default-src']);
    expect(directiveChain('media')).toEqual(['media-src', 'default-src']);
    expect(directiveChain('iframe')).toEqual(['frame-src', 'child-src', 'default-src']);
    expect(directiveChain('object')).toEqual(['object-src', 'default-src']);
    expect(directiveChain('form')).toEqual(['form-action']);
  });
});

describe('effectivePolicy', () => {
  test('restrictive specific directive overrides an allowing fallback', () => {
    const [result] = effectivePolicy(
      headerOccurrences("default-src *; script-src 'self'"),
      'script',
    );
    expect(result.governingDirective).toBe('script-src');
    expect(result.allowedSources).toEqual(["'self'"]);
  });

  test('falls back to default-src when no specific directive is present', () => {
    const [result] = effectivePolicy(
      headerOccurrences("default-src 'self' https://cdn.example.com"),
      'image',
    );
    expect(result.governingDirective).toBe('default-src');
  });

  test('no governing directive yields null and an empty source list', () => {
    const [result] = effectivePolicy(headerOccurrences("script-src 'self'"), 'fetch');
    expect(result.governingDirective).toBeNull();
    expect(result.allowedSources).toEqual([]);
  });

  test('returns one entry per occurrence', () => {
    const results = effectivePolicy(
      headerOccurrences("default-src 'self'", "script-src 'none'"),
      'script',
    );
    expect(results).toHaveLength(2);
    expect(results[1].governingDirective).toBe('script-src');
  });
});

describe('checkPoliciesForRequests', () => {
  const externalScript: CollectedRequest = {
    route: '/',
    url: 'https://cdn.example.com/app.js',
    kind: 'script',
  };

  function check(policies: ReviewCspPolicyOccurrence[], requests: CollectedRequest[]) {
    return checkPoliciesForRequests(
      [{ route: '/', requests, policies }],
      BASE_URL,
    );
  }

  test("default-src * + script-src 'self' blocks an external script", () => {
    const findings = check(headerOccurrences("default-src *; script-src 'self'"), [externalScript]);
    expect(findings).toHaveLength(1);
    expect(findings[0].verdict).toBe('blocked');
    expect(findings[0].directive).toBe('script-src');
    expect(findings[0].policy_source).toBe('header');
    expect(findings[0].request_url).toBe(externalScript.url);
    expect(findings[0].route).toBe('/');
    expect(findings[0].request_kind).toBe('script');
  });

  test("script-src 'self' allows a same-origin script", () => {
    const findings = check(headerOccurrences("script-src 'self'"), [
      { route: '/', url: BASE_URL + '/app.js', kind: 'script' },
    ]);
    expect(findings).toHaveLength(0);
  });

  test('a granting directive allows the external script', () => {
    const findings = check(
      headerOccurrences("default-src 'self'; script-src 'self' https://cdn.example.com"),
      [externalScript],
    );
    expect(findings).toHaveLength(0);
  });

  test('every enforced occurrence applies: a blocking second header policy yields a finding', () => {
    const findings = check(
      headerOccurrences(
        'script-src https://cdn.example.com',
        "default-src 'self'",
      ),
      [externalScript],
    );
    expect(findings).toHaveLength(1);
    expect(findings[0].directive).toBe('default-src');
    expect(findings[0].policy_source).toBe('header');
  });

  test('a blocking meta occurrence yields a finding naming policy_source meta', () => {
    const findings = check(
      [
        ...headerOccurrences('img-src *'),
        metaOccurrence("img-src 'none'"),
      ],
      [{ route: '/', url: 'https://i.example.com/x.png', kind: 'image' }],
    );
    expect(findings).toHaveLength(1);
    expect(findings[0].policy_source).toBe('meta');
    expect(findings[0].directive).toBe('img-src');
  });

  test("form-action does not fall back to default-src", () => {
    const findings = check(headerOccurrences('default-src *'), [
      { route: '/', url: 'https://forms.example.com/submit', kind: 'form' },
    ]);
    expect(findings).toHaveLength(0);
  });

  test("form-action 'self' blocks an external form target", () => {
    const findings = check(headerOccurrences("default-src *; form-action 'self'"), [
      { route: '/', url: 'https://forms.example.com/submit', kind: 'form' },
    ]);
    expect(findings).toHaveLength(1);
    expect(findings[0].directive).toBe('form-action');
  });

  test("inline script needs 'unsafe-inline' on the inline-script chain", () => {
    const blocked = check(headerOccurrences("script-src 'self'"), [
      { route: '/', url: BASE_URL + '/', kind: 'inline-script' },
    ]);
    expect(blocked).toHaveLength(1);
    const allowed = check(headerOccurrences("script-src 'self' 'unsafe-inline'"), [
      { route: '/', url: BASE_URL + '/', kind: 'inline-script' },
    ]);
    expect(allowed).toHaveLength(0);
  });

  test('host wildcard and scheme sources match', () => {
    expect(check(headerOccurrences('img-src https://*.example.com'), [
      { route: '/', url: 'https://a.example.com/x.png', kind: 'image' },
    ])).toHaveLength(0);
    expect(check(headerOccurrences('connect-src https:'), [
      { route: '/', url: 'https://api.other.io/rpc', kind: 'fetch' },
    ])).toHaveLength(0);
    expect(check(headerOccurrences('connect-src https:'), [
      { route: '/', url: 'http://api.other.io/rpc', kind: 'fetch' },
    ])).toHaveLength(1);
  });
});

describe('reviewGrantFindings', () => {
  test('a header policy granting the Lens script origin yields a review_grant finding', () => {
    const findings = reviewGrantFindings(
      headerOccurrences("default-src 'self'; script-src 'self' " + REVIEW_SCRIPT_ORIGIN),
      '/',
    );
    expect(findings).toHaveLength(1);
    expect(findings[0].verdict).toBe('review_grant');
    expect(findings[0].directive).toBe('script-src');
    expect(findings[0].detail).toContain(REVIEW_SCRIPT_ORIGIN);
    expect(findings[0].detail).toContain('script-src');
  });

  test('the Lens api origin granted via connect-src is caught', () => {
    const findings = reviewGrantFindings(
      headerOccurrences('connect-src ' + REVIEW_API_ORIGIN),
      '/',
    );
    expect(findings).toHaveLength(1);
    expect(findings[0].detail).toContain(REVIEW_API_ORIGIN);
    expect(findings[0].detail).toContain('connect-src');
  });

  test('a clean policy yields no review_grant findings', () => {
    expect(
      reviewGrantFindings(headerOccurrences("default-src 'self'; script-src 'self'"), '/'),
    ).toHaveLength(0);
  });
});

describe('collectRequests + readHeaderPolicies', () => {
  test('collects element requests and meta policies from built html', () => {
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-dist-'));
    fs.writeFileSync(path.join(dist, 'index.html'), [
      '<!doctype html><html><head>',
      '<meta http-equiv="content-security-policy" content="img-src \'self\'">',
      '<script src="https://cdn.example.com/app.js"></script>',
      '<link rel="stylesheet" href="https://fonts.example.com/f.css">',
      '<link rel="preconnect" href="https://skip.example.com">',
      '</head><body>',
      '<img src="https://i.example.com/x.png">',
      '<script>window.x = 1;</script>',
      '<iframe src="https://player.example.com/v"></iframe>',
      '</body></html>',
    ].join(''));
    fs.writeFileSync(path.join(dist, '_headers'), '/*\n  Content-Security-Policy: default-src \'none\'\n');

    const collected = collectRequests(dist, BASE_URL);
    expect(collected).toHaveLength(1);
    expect(collected[0].route).toBe('/');
    const urls = collected[0].requests.map((request) => [request.kind, request.url] as const);
    expect(urls).toContainEqual(['script', 'https://cdn.example.com/app.js']);
    expect(urls).toContainEqual(['stylesheet', 'https://fonts.example.com/f.css']);
    expect(urls).toContainEqual(['image', 'https://i.example.com/x.png']);
    expect(urls).toContainEqual(['iframe', 'https://player.example.com/v']);
    expect(urls).toContainEqual(['inline-script', BASE_URL + '/']);
    expect(urls.some(([, url]) => url.includes('skip.example.com'))).toBe(false);
    expect(collected[0].metaPolicies).toHaveLength(1);
    expect(collected[0].metaPolicies[0].source).toBe('meta');

    const headerPolicies = readHeaderPolicies(dist);
    expect(headerPolicies.get('/')?.[0].policy.text).toBe("default-src 'none'");
  });
});

const INDEX_HTML = '<!doctype html><html><body>'
  + '<script src="https://cdn.example.com/app.js"></script>'
  + '</body></html>';

function writeDist(files: Record<string, string>): string {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-cli-'));
  for (const [name, content] of Object.entries(files)) {
    const target = path.join(dist, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
  return dist;
}

function writeProject(
  distFiles: Record<string, string>,
  identity: { origin?: string | null; published?: string | null } = {},
): { project: string; dist: string } {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-proj-'));
  const dist = path.join(project, 'dist');
  fs.mkdirSync(dist, { recursive: true });
  for (const [name, content] of Object.entries(distFiles)) {
    const target = path.join(dist, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
  const { origin = 'build-1', published = 'build-1' } = identity;
  if (origin !== null) {
    fs.writeFileSync(path.join(dist, '.build-origin.json'), JSON.stringify({ build_id: origin }) + '\n');
  }
  if (published !== null) {
    fs.writeFileSync(path.join(project, '.build-published.json'), JSON.stringify({ build_id: published }) + '\n');
  }
  return { project, dist };
}

describe('check-effective-policy CLI --built', () => {
  test('child-src blocks the fixture YouTube iframe despite an allowing default-src', () => {
    const { project, dist } = writeProject({
      'index.html': '<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ"></iframe>',
      '_headers': "/*\n  Content-Security-Policy: default-src https://www.youtube.com; child-src 'none'\n",
    });
    try {
      const run: ReturnType<typeof runCli> = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
      expect(run.status).toBe(1);
      const findings: ReturnType<typeof findingsOf> = findingsOf(run.stdout, run.stderr);
      expect(findings).toHaveLength(1);
      expect(findings[0].directive).toBe('child-src');
      expect(findings[0].request_url).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('a restrictive style-src-elem blocks a style element despite an allowing fallback', () => {
    const { project, dist } = writeProject({
      'index.html': '<style>body { color: red }</style>',
      '_headers': "/*\n  Content-Security-Policy: style-src 'unsafe-inline'; style-src-elem 'none'\n",
    });
    try {
      const run: ReturnType<typeof runCli> = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
      expect(run.status).toBe(1);
      const findings: ReturnType<typeof findingsOf> = findingsOf(run.stdout, run.stderr);
      expect(findings).toHaveLength(1);
      expect(findings[0].directive).toBe('style-src-elem');
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('style-src-elem allows a style element while style-src-attr blocks an attribute', () => {
    const { project, dist } = writeProject({
      'index.html': '<style>body { color: red }</style><p style="color: red">text</p>',
      '_headers': "/*\n  Content-Security-Policy: style-src-elem 'unsafe-inline'; style-src-attr 'none'\n",
    });
    try {
      const run: ReturnType<typeof runCli> = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
      expect(run.status).toBe(1);
      const findings: ReturnType<typeof findingsOf> = findingsOf(run.stdout, run.stderr);
      expect(findings).toHaveLength(1);
      expect(findings[0].directive).toBe('style-src-attr');
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });

  test('exits 0 when the header policy covers the collected requests', () => {
    const { project, dist } = writeProject({
      'index.html': INDEX_HTML,
      '_headers': "/*\n  Content-Security-Policy: default-src 'self'; script-src 'self' https://cdn.example.com\n",
    });
    const run = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
    expect(run.status).toBe(0);
  });

  test('exits 1 naming script-src when the grant is removed', () => {
    const { project, dist } = writeProject({
      'index.html': INDEX_HTML,
      '_headers': "/*\n  Content-Security-Policy: default-src 'self'; script-src 'self'\n",
    });
    const run = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
    expect(run.status).toBe(1);
    const findings = findingsOf(run.stdout, run.stderr);
    expect(findings).toHaveLength(1);
    expect(findings[0].directive).toBe('script-src');
    expect(findings[0].request_url).toBe('https://cdn.example.com/app.js');
    expect(findings[0].policy_source).toBe('header');
  });

  test('a meta CSP blocking a request the header allows yields a finding', () => {
    const { project, dist } = writeProject({
      'index.html': '<!doctype html><html><head>'
        + '<meta http-equiv="content-security-policy" content="img-src \'self\'">'
        + '</head><body><img src="https://i.example.com/x.png"></body></html>',
      '_headers': '/*\n  Content-Security-Policy: img-src *\n',
    });
    const run = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
    expect(run.status).toBe(1);
    const findings = findingsOf(run.stdout, run.stderr);
    expect(findings.some((finding) =>
      finding.policy_source === 'meta' && finding.directive === 'img-src'
      && finding.request_url === 'https://i.example.com/x.png')).toBe(true);
  });

  test('a Lens review origin in the shipped header fails with review_grant', () => {
    const { project, dist } = writeProject({
      'index.html': INDEX_HTML,
      '_headers': '/*\n  Content-Security-Policy: default-src \'self\'; script-src \'self\' https://cdn.example.com '
        + REVIEW_SCRIPT_ORIGIN + '\n',
    });
    const run = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
    expect(run.status).toBe(1);
    const findings = findingsOf(run.stdout, run.stderr);
    expect(findings.some((finding) =>
      finding.verdict === 'review_grant'
      && finding.directive === 'script-src'
      && finding.detail.includes(REVIEW_SCRIPT_ORIGIN))).toBe(true);
  });

  // botpoison-csp-origins criterion 2a: a form carrying
  // data-botpoison-public-key makes a fetch to https://api.botpoison.com;
  // the checker must fail when connect-src lacks that grant and pass with
  // it.
  test('a botpoison-keyed form fails --built when connect-src lacks the API origin and passes with it', () => {
    const html = '<!doctype html><html><body>'
      + '<form action="https://submit-form.com/AbCdEfGh" method="post" data-botpoison-public-key="pk_fixture">'
      + '<input name="email"></form></body></html>';
    // The #246 shape: connect-src grants the SDK origin, not the API one;
    // form-action 'self' mirrors what the corrected writer emits.
    const basePolicy = "default-src 'self'; connect-src 'self' https://unpkg.com; form-action 'self' https://submit-form.com";
    const { project, dist } = writeProject({
      'index.html': html,
      '_headers': '/*\n  Content-Security-Policy: ' + basePolicy + '\n',
    });
    const blocked = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
    expect(blocked.status).toBe(1);
    const blockedFindings = findingsOf(blocked.stdout, blocked.stderr);
    expect(blockedFindings.some((finding) =>
      finding.verdict === 'blocked'
      && finding.directive === 'connect-src'
      && finding.request_url === 'https://api.botpoison.com/')).toBe(true);

    fs.writeFileSync(
      path.join(dist, '_headers'),
      "/*\n  Content-Security-Policy: default-src 'self'; connect-src 'self' https://unpkg.com https://api.botpoison.com; form-action 'self' https://submit-form.com\n",
    );
    const allowed = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
    expect(allowed.status).toBe(0);
  });

  // botpoison-csp-origins criterion 2b: _redirect and _error targets are
  // form-action requests; a foreign origin target fails, a same-origin
  // target passes under form-action 'self'.
  test('a _redirect/_error target outside form-action fails --built and self covers same-origin targets', () => {
    const html = '<!doctype html><html><body>'
      + '<form action="https://submit-form.com/AbCdEfGh" method="post">'
      + '<input type="hidden" name="_redirect" value="https://other.example/thank-you/?form=x">'
      + '<input type="hidden" name="_error" value="https://other.example/form-error/">'
      + '<input name="email"></form></body></html>';
    const { project, dist } = writeProject({
      'index.html': html,
      '_headers': '/*\n  Content-Security-Policy: default-src \'self\'; form-action https://submit-form.com\n',
    });
    const blocked = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
    expect(blocked.status).toBe(1);
    const blockedFindings = findingsOf(blocked.stdout, blocked.stderr);
    expect(blockedFindings.filter((finding) =>
      finding.directive === 'form-action'
      && finding.request_url.startsWith('https://other.example/'))).toHaveLength(2);

    const sameOrigin = html
      .replaceAll('https://other.example', BASE_URL);
    fs.writeFileSync(path.join(dist, 'index.html'), sameOrigin);
    fs.writeFileSync(
      path.join(dist, '_headers'),
      "/*\n  Content-Security-Policy: default-src 'self'; form-action 'self' https://submit-form.com\n",
    );
    const allowed = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
    expect(allowed.status).toBe(0);
  });

  test('missing or non-directory --dist-root is a named exit-2 error', () => {
    const project = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-proj-'));
    const missing = runCli(['--built', '--dist-root', path.join(os.tmpdir(), 'nope-nope'), '--project-root', project, '--base-url', BASE_URL]);
    expect(missing.status).toBe(2);
    expect(missing.stderr).toContain('--dist-root');
    const file = writeDist({ 'index.html': INDEX_HTML });
    const asFile = runCli(['--built', '--dist-root', path.join(file, 'index.html'), '--project-root', project, '--base-url', BASE_URL]);
    expect(asFile.status).toBe(2);
    expect(asFile.stderr).toContain('--dist-root');
  });

  test('empty --dist-root is a named DIST_ROOT_EMPTY exit-2 error', () => {
    const project = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-proj-'));
    const dist = path.join(project, 'dist');
    fs.mkdirSync(dist, { recursive: true });
    const run = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
    expect(run.status).toBe(2);
    expect(run.stderr).toContain('DIST_ROOT_EMPTY');
  });

  test('dist root without a build record is a named DIST_ROOT_FOREIGN_BUILD exit-2 error', () => {
    const { project, dist } = writeProject({ 'index.html': INDEX_HTML }, { origin: null });
    const run = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
    expect(run.status).toBe(2);
    expect(run.stderr).toContain('DIST_ROOT_FOREIGN_BUILD');
  });

  test('dist root whose build differs from the published build is DIST_ROOT_FOREIGN_BUILD', () => {
    const { project, dist } = writeProject({ 'index.html': INDEX_HTML }, { origin: 'build-1', published: 'build-2' });
    const run = runCli(['--built', '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
    expect(run.status).toBe(2);
    expect(run.stderr).toContain('DIST_ROOT_FOREIGN_BUILD');
  });

  test('missing --project-root with --dist-root is a named exit-2 error', () => {
    const dist = writeDist({ 'index.html': INDEX_HTML });
    const run = runCli(['--built', '--dist-root', dist, '--base-url', BASE_URL]);
    expect(run.status).toBe(2);
    expect(run.stderr).toContain('--project-root');
  });

  test('usage errors exit 2', () => {
    expect(runCli([]).status).toBe(2);
    expect(runCli(['--built', '--dist-root', '/tmp']).status).toBe(2);
    expect(runCli(['--bogus']).status).toBe(2);
  });
});

describe('check-effective-policy CLI --served', () => {
  function writeCapture(capture: unknown): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-capture-'));
    const file = path.join(dir, 'capture.json');
    fs.writeFileSync(file, JSON.stringify(capture));
    return file;
  }

  test('--project-root without --dist-root is a usage error', () => {
    const project = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-proj-'));
    const capture = writeCapture({
      provenance: { source: 'hand-written', date: '2026-10-10', command: 'test', revision_hint: 'n/a' },
      routes: [{ path: '/', status: 200, headers: { 'content-security-policy': "default-src 'self'" } }],
    });
    const run = runCli(['--served', '--capture', capture, '--project-root', project]);
    expect(run.status).toBe(2);
    expect(run.stderr).toContain('--project-root');
  });

  test('a served meta CSP blocking a request the header allowed exits 1', () => {
    const capture = writeCapture({
      provenance: { source: 'hand-written', date: '2026-10-10', command: 'test', revision_hint: 'n/a' },
      routes: [{
        path: '/',
        status: 200,
        headers: { 'content-security-policy': "default-src 'self'; script-src 'self' https://cdn.example.com" },
        body: '<!doctype html><html><head>'
          + '<meta http-equiv="content-security-policy" content="script-src \'self\'">'
          + '</head><body><script src="https://cdn.example.com/app.js"></script></body></html>',
      }],
    });
    const run = runCli(['--served', '--capture', capture]);
    expect(run.status).toBe(1);
    const findings = findingsOf(run.stdout, run.stderr);
    expect(findings.some((finding) =>
      finding.verdict === 'blocked'
      && finding.policy_source === 'meta'
      && finding.request_url === 'https://cdn.example.com/app.js')).toBe(true);
  });

  test('expected_csp mismatch produces a blocked finding naming both policies', () => {
    const capture = writeCapture({
      provenance: { source: 'hand-written', date: '2026-10-10', command: 'test', revision_hint: 'n/a' },
      routes: [{
        path: '/',
        status: 200,
        headers: { 'content-security-policy': "default-src 'self'" },
        expected_csp: "default-src 'self'; script-src 'self'",
      }],
    });
    const run = runCli(['--served', '--capture', capture]);
    expect(run.status).toBe(1);
    const findings = findingsOf(run.stdout, run.stderr);
    expect(findings).toHaveLength(1);
    expect(findings[0].detail).toContain("script-src 'self'");
    expect(findings[0].detail).toContain("default-src 'self'");
  });

  test('a review origin in the served header fails as review_grant', () => {
    const capture = writeCapture({
      provenance: { source: 'hand-written', date: '2026-10-10', command: 'test', revision_hint: 'n/a' },
      routes: [{
        path: '/',
        status: 200,
        headers: { 'content-security-policy': "default-src 'self'; connect-src " + REVIEW_API_ORIGIN },
      }],
    });
    const run = runCli(['--served', '--capture', capture]);
    expect(run.status).toBe(1);
    const findings = findingsOf(run.stdout, run.stderr);
    expect(findings.some((finding) =>
      finding.verdict === 'review_grant' && finding.detail.includes(REVIEW_API_ORIGIN))).toBe(true);
  });

  test('served mode can pull requests from --dist-root when no body exists', () => {
    const { project, dist } = writeProject({
      'index.html': INDEX_HTML,
    });
    const capture = writeCapture({
      provenance: { source: 'hand-written', date: '2026-10-10', command: 'test', revision_hint: 'n/a' },
      routes: [{
        path: '/',
        status: 200,
        headers: { 'content-security-policy': "default-src 'self'" },
      }],
    });
    const run = runCli(['--served', '--capture', capture, '--dist-root', dist, '--project-root', project, '--base-url', BASE_URL]);
    expect(run.status).toBe(1);
    const findings = findingsOf(run.stdout, run.stderr);
    expect(findings.some((finding) =>
      finding.verdict === 'blocked' && finding.request_url === 'https://cdn.example.com/app.js')).toBe(true);
  });

  test('a clean served route exits 0', () => {
    const capture = writeCapture({
      provenance: { source: 'hand-written', date: '2026-10-10', command: 'test', revision_hint: 'n/a' },
      routes: [{
        path: '/',
        status: 200,
        headers: { 'content-security-policy': "default-src 'self'; script-src 'self' https://cdn.example.com" },
        body: INDEX_HTML,
      }],
    });
    const run = runCli(['--served', '--capture', capture, '--base-url', BASE_URL]);
    expect(run.status).toBe(0);
  });

  test('missing or malformed capture exits 2', () => {
    expect(runCli(['--served', '--capture', path.join(os.tmpdir(), 'nope.json')]).status).toBe(2);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-capture-'));
    const bad = path.join(dir, 'bad.json');
    fs.writeFileSync(bad, '{not json');
    expect(runCli(['--served', '--capture', bad]).status).toBe(2);
  });
});
