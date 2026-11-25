// dilutor-liveness: the check reads the producer manifest shape, probes every
// distinct URL over direct HTTP against an in-process fixture server, and
// writes per-URL evidence. Boundary: runNamedCheck over a site_root that
// carries only 04-content/dilutors.json — the check touches nothing else.

import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AuditHalt, CheckResultHalt, runNamedCheck, type AuditHandoff, type CheckResult } from '../scripts/audit-core';
import { ensureDilutorLivenessStub } from './dilutor-liveness-stub';
import {
  allocateSiteLinks,
  applyDilutorSwaps,
  type DilutorsFile,
  type FrozenCitation,
} from '../../arch-plan-satellite-network/scripts/link-allocator';
import { parseDilutors } from '../../arch-plan-satellite-network/scripts/link-plan-contract';
import type { Sitemap } from '../../arch-plan-satellite-network/scripts/schema-mapper';

const server = Bun.serve({
  port: 0,
  hostname: '127.0.0.1',
  // /hang must hold the socket past the probe bound each case injects so the
  // timeout outcome is observable; Bun.serve defaults idleTimeout to 10 s.
  idleTimeout: 60,
  fetch(req: Request): Response | Promise<Response> {
    const path = new URL(req.url).pathname;
    if (path === '/live' || path === '/new-authority') return new Response('ok', { status: 200 });
    if (path === '/redirect') return Response.redirect(base + '/live', 302);
    if (path === '/malformed-redirect') return new Response(null, { status: 302, headers: { location: 'http://[unclosed' } });
    if (path === '/challenge') return new Response('ok', { status: 200, headers: { 'cf-mitigated': 'challenge' } });
    if (path === '/unauthorized') return new Response('auth', { status: 401 });
    if (path === '/forbidden') return new Response('no', { status: 403 });
    if (path === '/missing') return new Response('gone', { status: 404 });
    if (path === '/hang') return new Promise<Response>(() => {});
    return new Response('boom', { status: 500 });
  }
});
const base = `http://127.0.0.1:${server.port}`;
// Method and user-agent ride along so a failure names a stray sender.
const requests: { method: string; path: string; userAgent: string | null }[] = [];
const counted = Bun.serve({
  port: 0,
  hostname: '127.0.0.1',
  fetch(req: Request): Response {
    requests.push({ method: req.method, path: new URL(req.url).pathname, userAgent: req.headers.get('user-agent') });
    return new Response('ok', { status: 200 });
  }
});
const countedBase = `http://127.0.0.1:${counted.port}`;

afterAll(() => {
  server.stop(true);
  counted.stop(true);
});

const roots: string[] = [];
function siteRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'dilutor-liveness-'));
  roots.push(root);
  mkdirSync(join(root, 'site', '04-content'), { recursive: true });
  mkdirSync(join(root, 'control'), { recursive: true });
  writeFileSync(join(root, 'control', 'ledger.json'), JSON.stringify({ _schema_version: '0.4.0' }));
  writeFileSync(join(root, 'control', 'config.json'), JSON.stringify({}));
  return root;
}
afterAll(() => {
  while (roots.length > 0) rmSync(roots.pop()!, { recursive: true, force: true });
});

function handoff(root: string): AuditHandoff {
  return {
    $schema: 'handoff-v1',
    inputs: {
      mode: 'per-site',
      site_id: 'site-1',
      site_root: join(root, 'site'),
      network_config_path: join(root, 'control', 'config.json'),
      ledger_path: join(root, 'control', 'ledger.json')
    },
    outputs: { log_path: join(root, 'log.json') }
  };
}

function writeManifest(root: string, manifest: DilutorsFile): void {
  writeFileSync(join(root, 'site', '04-content', 'dilutors.json'), JSON.stringify(manifest, null, 2) + '\n');
}

interface UrlRow {
  url: string;
  final_url: string;
  status: number | null;
  outcome: string;
  reason: string | null;
  cited_by: string[];
  attempts: number;
  error_code?: string;
}
interface Details {
  urls: UrlRow[];
  distinct_urls: number;
  requests: number;
  challenge_detection: string;
}
function detailsOf(result: CheckResult): Details {
  return JSON.parse(result.details) as Details;
}

async function runCheck(root: string): Promise<CheckResult> {
  return runNamedCheck('check-dilutor-liveness', handoff(root));
}

// spaced-dilutor-retry criterion 1: a raw node:net server, because Bun.serve
// cannot reset a TCP connection. It resets the first `resets` connections
// with resetAndDestroy (an RST, the georgia.gov shape of #881) and answers
// every later connection with a plain HTTP 200.
interface ResetServer {
  url: string;
  connections: number;
  close: () => void;
}
function resetThenAnswer(resets: number): ResetServer {
  const sockets: Socket[] = [];
  const state = { connections: 0 };
  const netServer: Server = createServer((socket: Socket) => {
    sockets.push(socket);
    socket.on('error', () => {});
    state.connections += 1;
    if (state.connections <= resets) {
      socket.resetAndDestroy();
      return;
    }
    socket.end('HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\nok');
  });
  netServer.on('error', () => {});
  netServer.listen(0, '127.0.0.1');
  netServer.unref();
  return {
    get url(): string {
      const address = netServer.address();
      if (address === null || typeof address === 'string') throw new Error('reset server not listening');
      return `http://127.0.0.1:${address.port}`;
    },
    get connections(): number {
      return state.connections;
    },
    close: (): void => {
      for (const socket of sockets) socket.destroy();
      netServer.close();
    }
  };
}

// A manifest citing one url per line, the shape parseDilutors emits.
function singleUrlManifest(urls: string[]): DilutorsFile {
  return parseDilutors({
    schema_version: '0.1.0',
    site_id: 'site-1',
    mode: 'production',
    generated_at: NOW,
    dilutor_count_range: { min: 1, max: 1 },
    pages: urls.map((url, index) => ({
      slug: index === 0 ? 'home' : `page-${index}`,
      dilutors: [{ url, title: `T${index}`, source: 'fresh', verified_at: NOW }]
    }))
  }, 'dilutors.json');
}

// A thrown halt carries the evidence rows inside checkResult.details; a red
// run must state them, so failure messages embed the halt code and the row
// fields instead of printing only an assertion diff.
async function haltText(halt: CheckResultHalt): Promise<string> {
  const rows = (JSON.parse(halt.checkResult.details) as Details).urls.map(
    (row) => `${row.url} outcome=${row.outcome} reason=${String(row.reason)} attempts=${row.attempts} error_code=${String(row.error_code)}`
  );
  return `halted ${halt.code}: ${rows.join('; ')}`;
}

async function haltsAsText(promise: Promise<unknown>): Promise<never> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof CheckResultHalt) throw new Error(await haltText(error));
    throw error;
  }
  throw new Error('expected a halt, the check passed');
}

// satellite-test-waits criterion 2: the fixture runner's /hang case injects
// a short probe bound; this check fails if the real default value changes.
// Read through a lazy import so a missing export fails this test alone, not
// every test in the file.
test('check-dilutor-liveness keeps its real probe default bound', async () => {
  const auditCore = await import('../scripts/audit-core');
  expect(auditCore.DILUTOR_TIMEOUT_MS).toBe(20000);
});

// spaced-dilutor-retry criterion 4: the retry cases inject short waits; this
// check fails if the exported default wait list changes. Same lazy-import
// pattern as the probe default bound above.
test('the default retry wait list is exported as [1000, 2000]', async () => {
  const auditCore = await import('../scripts/audit-core');
  expect(auditCore.DILUTOR_RETRY_WAITS_MS).toEqual([1000, 2000]);
});

const sitemap: Sitemap = {
  _schema_version: '0.1.0',
  site_id: 'site-1',
  site_type: 'info_or_blog',
  niche: 'plumbing',
  geography: { city: 'Tucson', region: 'AZ', country: 'US' },
  seed: 'seed',
  pages: [
    { url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: 'home', depth: 0 },
    { url_path: '/guide', slug: 'guide', page_kind: 'article', parent_url_path: '/', display_title: 'guide', depth: 1 }
  ]
};
const SEED = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2';
const NOW = '2026-10-18T00:00:00.000Z';
const citations: FrozenCitation[] = [
  { url: `${base}/live`, title: 'Live Authority' },
  { url: `${base}/redirect`, title: 'Redirect Authority' },
  { url: `${base}/new-authority`, title: 'New Authority' }
];
const allocateArgs = {
  sitemap,
  siteId: 'site-1',
  citations,
  clientUrl: 'https://client.example/',
  clientName: 'Client',
  seed: SEED,
  dilutorRange: { min: 1, max: 1 },
  placement: 'home' as const,
  anchorType: 'branded' as const,
  homeSlug: 'home',
  now: NOW
};

function manifestOf(root: string): DilutorsFile {
  return JSON.parse(readFileSync(join(root, 'site', '04-content', 'dilutors.json'), 'utf8')) as DilutorsFile;
}
function distinctUrls(manifest: DilutorsFile): string[] {
  return [...new Set(manifest.pages.flatMap((page) => page.dilutors.map((entry) => entry.url)))];
}

describe('check-dilutor-liveness', () => {
  test('fixture stub remains available when an earlier parallel process exits', async () => {
    const childCode: string = `
      import { ensureDilutorLivenessStub, DILUTOR_LIVENESS_ORIGIN } from ${JSON.stringify(join(import.meta.dir, 'dilutor-liveness-stub.ts'))};
      ensureDilutorLivenessStub();
      console.log('ready');
      await Bun.stdin.text();
      const response = await fetch(DILUTOR_LIVENESS_ORIGIN + '/authority');
      if (response.status !== 200) throw new Error('Unexpected stub status: ' + response.status);
    `;
    const owner: Bun.Subprocess<'pipe', 'pipe', 'pipe'> = Bun.spawn([process.execPath, '-e', childCode], {
      stdin: 'pipe', stdout: 'pipe', stderr: 'pipe'
    });
    try {
      await owner.stdout.getReader().read();
      const borrower: Bun.Subprocess<'pipe', 'pipe', 'pipe'> = Bun.spawn([process.execPath, '-e', childCode], {
        stdin: 'pipe', stdout: 'pipe', stderr: 'pipe'
      });
      try {
        await borrower.stdout.getReader().read();
        owner.stdin.end();
        expect(await owner.exited).toBe(0);
        borrower.stdin.end();
        const borrowerError: string = await new Response(borrower.stderr).text();
        expect(await borrower.exited, borrowerError).toBe(0);
      } finally {
        borrower.stdin.end();
        await borrower.exited;
      }
    } finally {
      owner.stdin.end();
      await owner.exited;
    }
  });

  test('reads a manifest written by the real network-plan allocator', async () => {
    const { linkPlan, dilutors } = allocateSiteLinks(allocateArgs);
    expect(linkPlan.schema_version).toBe('0.2.0');
    const root = siteRoot();
    writeManifest(root, dilutors);
    const expected = distinctUrls(dilutors);
    const result = await runCheck(root);
    expect(result.id).toBe('check-dilutor-liveness');
    expect(result.status).toBe('pass');
    const details = detailsOf(result);
    expect(details.distinct_urls).toBe(expected.length);
    expect(details.requests).toBe(expected.length);
    for (const url of expected) {
      const row = details.urls.find((entry) => entry.url === url)!;
      expect(row.outcome).toBe('live');
      expect(row.cited_by.length).toBeGreaterThan(0);
    }
  });

  test('reads a manifest rewritten by the real finalize-network swap', async () => {
    const { linkPlan, dilutors } = allocateSiteLinks(allocateArgs);
    const dilutorsPath = 'dilutors.json';
    // finalize-network.ts:430 verbatim: swaps applied through the shared
    // allocator, re-parsed through parseDilutors, then written.
    const swapped = parseDilutors(
      applyDilutorSwaps(linkPlan, dilutors, dilutors.pages.map((page) => ({
        page_slugs: [page.slug],
        replace_url: page.dilutors[0].url,
        dilutor_url: `${base}/new-authority`
      }))).dilutors,
      dilutorsPath
    );
    const root = siteRoot();
    writeManifest(root, swapped);
    const result = await runCheck(root);
    expect(result.status).toBe('pass');
    const details = detailsOf(result);
    expect(details.distinct_urls).toBe(1);
    const row = details.urls[0];
    expect(row.url).toBe(`${base}/new-authority`);
    expect(row.cited_by).toEqual(['home', 'guide']);
  });

  test('a URL cited on several pages is requested once', async () => {
    const root = siteRoot();
    requests.length = 0;
    const manifest = parseDilutors({
      schema_version: '0.1.0',
      site_id: 'site-1',
      mode: 'production',
      generated_at: NOW,
      dilutor_count_range: { min: 1, max: 1 },
      pages: ['home', 'guide'].map((slug) => ({
        slug,
        dilutors: [{ url: `${countedBase}/shared`, title: 'Shared', source: 'fresh', verified_at: NOW }]
      }))
    }, 'dilutors.json');
    writeManifest(root, manifest);
    const result = await runCheck(root);
    expect(result.status).toBe('pass');
    expect(requests.map((request) => request.path), JSON.stringify(requests)).toEqual(['/shared']);
    const row = detailsOf(result).urls[0];
    expect(row.cited_by).toEqual(['home', 'guide']);
    expect(row.attempts).toBe(1);
  });

  test('redirect ending in 2xx passes and keeps original and final urls', async () => {
    const root = siteRoot();
    const manifest = parseDilutors({
      schema_version: '0.1.0',
      site_id: 'site-1',
      mode: 'production',
      generated_at: NOW,
      dilutor_count_range: { min: 1, max: 1 },
      pages: [{ slug: 'home', dilutors: [{ url: `${base}/redirect`, title: 'R', source: 'fresh', verified_at: NOW }] }]
    }, 'dilutors.json');
    writeManifest(root, manifest);
    const result = await runCheck(root);
    expect(result.status).toBe('pass');
    const row = detailsOf(result).urls[0];
    expect(row.url).toBe(`${base}/redirect`);
    expect(row.final_url).toBe(`${base}/live`);
    expect(row.status).toBe(200);
  });

  test('malformed redirect halts dead with response evidence instead of throwing a raw parse error', async () => {
    const root: string = siteRoot();
    const manifest: DilutorsFile = parseDilutors({
      schema_version: '0.1.0',
      site_id: 'site-1',
      mode: 'production',
      generated_at: NOW,
      dilutor_count_range: { min: 1, max: 1 },
      pages: [{ slug: 'home', dilutors: [{ url: `${base}/malformed-redirect`, title: 'R', source: 'fresh', verified_at: NOW }] }]
    }, 'dilutors.json');
    writeManifest(root, manifest);
    try {
      await runCheck(root);
      expect.unreachable('no halt');
    } catch (error) {
      expect(error).toBeInstanceOf(CheckResultHalt);
      const halt: CheckResultHalt = error as CheckResultHalt;
      expect(halt.code).toBe('DILUTOR_LIVENESS_FAILED');
      expect(halt.checkResult.status).toBe('fail');
      expect(detailsOf(halt.checkResult).urls).toEqual([{
        url: `${base}/malformed-redirect`,
        final_url: `${base}/malformed-redirect`,
        status: 302,
        outcome: 'dead',
        reason: 'redirect_invalid_location',
        cited_by: ['home'],
        attempts: 1
      }]);
    }
  });

  test('cf-mitigated challenge on a 200 halts unverified, not dead', async () => {
    const root = siteRoot();
    const manifest = parseDilutors({
      schema_version: '0.1.0',
      site_id: 'site-1',
      mode: 'production',
      generated_at: NOW,
      dilutor_count_range: { min: 1, max: 1 },
      pages: [{ slug: 'home', dilutors: [{ url: `${base}/challenge`, title: 'C', source: 'fresh', verified_at: NOW }] }]
    }, 'dilutors.json');
    writeManifest(root, manifest);
    try {
      await runCheck(root);
      expect.unreachable('no halt');
    } catch (error) {
      expect(error).toBeInstanceOf(AuditHalt);
      const halt = error as AuditHalt;
      expect(halt.code).toBe('DILUTOR_LIVENESS_UNVERIFIED');
      expect(halt.message).toContain('/challenge');
    }
  });

  test('final 401 halts unverified naming the url and status, no retry', async () => {
    const root = siteRoot();
    const manifest = parseDilutors({
      schema_version: '0.1.0',
      site_id: 'site-1',
      mode: 'production',
      generated_at: NOW,
      dilutor_count_range: { min: 1, max: 1 },
      pages: [{ slug: 'home', dilutors: [{ url: `${base}/unauthorized`, title: 'U', source: 'fresh', verified_at: NOW }] }]
    }, 'dilutors.json');
    writeManifest(root, manifest);
    try {
      await runCheck(root);
      expect.unreachable('no halt');
    } catch (error) {
      expect(error).toBeInstanceOf(CheckResultHalt);
      const halt = error as CheckResultHalt;
      expect(halt.code).toBe('DILUTOR_LIVENESS_UNVERIFIED');
      expect(halt.message).toContain('/unauthorized');
      expect(detailsOf(halt.checkResult).urls).toEqual([{
        url: `${base}/unauthorized`,
        final_url: `${base}/unauthorized`,
        status: 401,
        outcome: 'unverified',
        reason: 'status-401',
        cited_by: ['home'],
        attempts: 1
      }]);
    }
  });

  test('fixture stub answers non-loopback manifest URLs; the audit requests the manifest URL as written', async () => {
    const root = siteRoot();
    const manifest = parseDilutors({
      schema_version: '0.1.0',
      site_id: 'site-1',
      mode: 'production',
      generated_at: NOW,
      dilutor_count_range: { min: 1, max: 1 },
      pages: [{ slug: 'home', dilutors: [{ url: 'https://unreachable.public.example/flaky', title: 'U', source: 'fresh', verified_at: NOW }] }]
    }, 'dilutors.json');
    writeManifest(root, manifest);
    const restore: () => void = ensureDilutorLivenessStub();
    let result: CheckResult;
    try {
      result = await runNamedCheck('check-dilutor-liveness', handoff(root));
    } finally {
      restore();
    }
    expect(result.status).toBe('pass');
    const rows = detailsOf(result).urls;
    // The check requested the manifest URL unchanged; the fixture process
    // answered it locally, so url and final_url both stay the manifest value.
    expect(rows[0].url).toBe('https://unreachable.public.example/flaky');
    expect(rows[0].final_url).toBe('https://unreachable.public.example/flaky');
    expect(rows[0].outcome).toBe('live');
    expect(rows[0].attempts).toBe(1);
  });

  test('a host that always answers 500 reads dead after 3 attempts', async () => {
    const root: string = siteRoot();
    writeManifest(root, singleUrlManifest([`${base}/always-500`]));
    try {
      await runNamedCheck('check-dilutor-liveness', handoff(root), { dilutorRetryWaitsMs: [1, 1] });
      expect.unreachable('no halt');
    } catch (error) {
      expect(error).toBeInstanceOf(CheckResultHalt);
      const halt: CheckResultHalt = error as CheckResultHalt;
      expect(halt.code).toBe('DILUTOR_LIVENESS_FAILED');
      expect(halt.checkResult.status).toBe('fail');
      expect(detailsOf(halt.checkResult).urls).toEqual([{
        url: `${base}/always-500`,
        final_url: `${base}/always-500`,
        status: 500,
        outcome: 'dead',
        reason: 'status-500',
        cited_by: ['home'],
        attempts: 3
      }]);
    }
  });

  test('a host resetting the first two connections and answering 200 on the third reads live after 3 attempts', async () => {
    const resetting = resetThenAnswer(2);
    const root: string = siteRoot();
    writeManifest(root, singleUrlManifest([`${resetting.url}/flaky-host`]));
    try {
      let result: CheckResult;
      try {
        result = await runNamedCheck('check-dilutor-liveness', handoff(root), { dilutorRetryWaitsMs: [1, 1] });
      } catch (error) {
        if (error instanceof CheckResultHalt) await haltsAsText(Promise.reject(error));
        throw error;
      }
      expect(result.status).toBe('pass');
      const rows = detailsOf(result).urls;
      expect(rows).toEqual([{
        url: `${resetting.url}/flaky-host`,
        final_url: `${resetting.url}/flaky-host`,
        status: 200,
        outcome: 'live',
        reason: null,
        cited_by: ['home'],
        attempts: 3
      }]);
      expect(resetting.connections).toBe(3);
    } finally {
      resetting.close();
    }
  });

  test('a closed port reads unverified after 3 attempts with error_code ECONNREFUSED', async () => {
    const stopped = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: () => new Response('x') });
    const deadPort = stopped.port;
    stopped.stop(true);
    const root: string = siteRoot();
    writeManifest(root, singleUrlManifest([`http://127.0.0.1:${deadPort}/gone`]));
    try {
      await runNamedCheck('check-dilutor-liveness', handoff(root), { dilutorRetryWaitsMs: [1, 1] });
      expect.unreachable('no halt');
    } catch (error) {
      expect(error).toBeInstanceOf(CheckResultHalt);
      const halt: CheckResultHalt = error as CheckResultHalt;
      expect(halt.code, await haltText(halt)).toBe('DILUTOR_LIVENESS_UNVERIFIED');
      expect(detailsOf(halt.checkResult).urls).toEqual([{
        url: `http://127.0.0.1:${deadPort}/gone`,
        final_url: `http://127.0.0.1:${deadPort}/gone`,
        status: null,
        outcome: 'unverified',
        reason: 'connection_failure',
        cited_by: ['home'],
        attempts: 3,
        error_code: 'ECONNREFUSED'
      }]);
    }
  });

  test('a hanging url reads unverified after 3 attempts with reason timeout', async () => {
    const root: string = siteRoot();
    writeManifest(root, singleUrlManifest([`${base}/hang`]));
    try {
      await runNamedCheck('check-dilutor-liveness', handoff(root), { dilutorTimeoutMs: 250, dilutorRetryWaitsMs: [1, 1] });
      expect.unreachable('no halt');
    } catch (error) {
      expect(error).toBeInstanceOf(CheckResultHalt);
      const halt: CheckResultHalt = error as CheckResultHalt;
      expect(halt.code, await haltText(halt)).toBe('DILUTOR_LIVENESS_UNVERIFIED');
      expect(detailsOf(halt.checkResult).urls).toEqual([{
        url: `${base}/hang`,
        final_url: `${base}/hang`,
        status: null,
        outcome: 'unverified',
        reason: 'timeout',
        cited_by: ['home'],
        attempts: 3
      }]);
    }
  });

  test('final 403 and final 404 halt: unverified vs dead', async () => {
    const root = siteRoot();
    const manifest = parseDilutors({
      schema_version: '0.1.0',
      site_id: 'site-1',
      mode: 'production',
      generated_at: NOW,
      dilutor_count_range: { min: 1, max: 1 },
      pages: [
        { slug: 'home', dilutors: [{ url: `${base}/forbidden`, title: 'F', source: 'fresh', verified_at: NOW }] },
        { slug: 'guide', dilutors: [{ url: `${base}/missing`, title: 'M', source: 'fresh', verified_at: NOW }] }
      ]
    }, 'dilutors.json');
    writeManifest(root, manifest);
    try {
      await runCheck(root);
      expect.unreachable('no halt');
    } catch (error) {
      expect(error).toBeInstanceOf(AuditHalt);
      expect((error as AuditHalt).code).toBe('DILUTOR_LIVENESS_UNVERIFIED');
    }
  });

  test('challenge detection is cf-mitigated-header only and evidence says so', async () => {
    const root = siteRoot();
    const manifest = parseDilutors({
      schema_version: '0.1.0',
      site_id: 'site-1',
      mode: 'production',
      generated_at: NOW,
      dilutor_count_range: { min: 1, max: 1 },
      pages: [{ slug: 'home', dilutors: [{ url: `${base}/live`, title: 'L', source: 'fresh', verified_at: NOW }] }]
    }, 'dilutors.json');
    writeManifest(root, manifest);
    const result = await runCheck(root);
    expect(detailsOf(result).challenge_detection).toContain('cf-mitigated');
    expect(detailsOf(result).challenge_detection).toContain('not detected');
  });

  test('SKILL description and subroutine name direct HTTP, not a browser', () => {
    const skill = readFileSync(join(import.meta.dir, '..', 'SKILL.md'), 'utf8');
    const subroutine = readFileSync(join(import.meta.dir, '..', 'subroutines', 'validation', 'check-dilutor-liveness.md'), 'utf8');
    expect(skill).toContain('direct HTTP');
    expect(subroutine).toContain('direct HTTP');
    expect(skill).not.toContain('browser');
    expect(subroutine).not.toContain('browser');
  });

  test('check-dilutor-liveness.md states the retry and verdict rules', () => {
    const subroutine = readFileSync(join(import.meta.dir, '..', 'subroutines', 'validation', 'check-dilutor-liveness.md'), 'utf8');
    expect(subroutine).toContain('up to two retries');
    expect(subroutine).toMatch(/timeout[^.\n]*unverified|unverified[^.\n]*timeout/i);
    expect(subroutine).toContain('error_code');
  });
});

// attested-dilutor-sources: an operator attestation row in the ledger's
// dilutor_attestations covers a challenge or unverified row for
// strategy.audit_evidence_ttl_days against frozen_time_iso ?? now; a dead
// row is never covered, and the halt code and not_covered list read only
// rows that are not covered.
const ATTEST_FROZEN = '2026-10-18T00:00:00.000Z';
const DAY_MS = 24 * 60 * 60 * 1000;
const isoBefore = (iso: string, ms: number): string => new Date(Date.parse(iso) - ms).toISOString();

interface AttestationRow {
  url: string;
  attested_at: string;
  note: string;
}

function attestedRoot(attestations: unknown[], config: Record<string, unknown> = { strategy: { audit_evidence_ttl_days: 14 } }): string {
  const root = siteRoot();
  writeFileSync(join(root, 'control', 'ledger.json'), JSON.stringify({ _schema_version: '0.4.0', dilutor_attestations: attestations }));
  writeFileSync(join(root, 'control', 'config.json'), JSON.stringify(config));
  return root;
}

function citeRoutes(root: string, routes: string[]): void {
  writeManifest(root, parseDilutors({
    schema_version: '0.1.0',
    site_id: 'site-1',
    mode: 'production',
    generated_at: NOW,
    dilutor_count_range: { min: 1, max: 1 },
    pages: routes.map((route, index) => ({
      slug: index === 0 ? 'home' : `page-${index}`,
      dilutors: [{ url: `${base}${route}`, title: `T${index}`, source: 'fresh', verified_at: NOW }]
    }))
  }, 'dilutors.json'));
}

const attestation = (route: string, attestedAt: string, note = 'Opened it by hand; the article loads.'): AttestationRow => ({
  url: `${base}${route}`,
  attested_at: attestedAt,
  note
});

function frozenHandoff(root: string, frozen: string | undefined): AuditHandoff {
  const value = handoff(root);
  return frozen === undefined ? value : { ...value, inputs: { ...value.inputs, frozen_time_iso: frozen } };
}

async function haltOf(promise: Promise<unknown>): Promise<CheckResultHalt> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(CheckResultHalt);
    return error as CheckResultHalt;
  }
  throw new Error('expected a CheckResultHalt');
}

async function rejectionOf(promise: Promise<unknown>): Promise<Error> {
  try {
    await promise;
  } catch (error) {
    return error as Error;
  }
  throw new Error('expected a rejection');
}

type AttestedDetails = Details & { urls: Array<UrlRow & { attested_at?: string }>; not_covered: string[]; remedy: string | null };
const attestedDetailsOf = (result: CheckResult): AttestedDetails => JSON.parse(result.details) as AttestedDetails;

describe('check-dilutor-liveness attestations', () => {
  test('attested challenge and attested 403 pass, keep the observed outcome and carry the attested marker', async () => {
    const root = attestedRoot([
      attestation('/challenge', isoBefore(ATTEST_FROZEN, DAY_MS)),
      attestation('/forbidden', isoBefore(ATTEST_FROZEN, DAY_MS))
    ]);
    citeRoutes(root, ['/challenge', '/forbidden', '/live']);
    const result = await runNamedCheck('check-dilutor-liveness', frozenHandoff(root, ATTEST_FROZEN));
    expect(result.status).toBe('pass');
    const details = attestedDetailsOf(result);
    const byUrl = new Map(details.urls.map((row) => [row.url, row]));
    expect(byUrl.get(`${base}/challenge`)?.outcome).toBe('challenge');
    expect(byUrl.get(`${base}/challenge`)?.attested_at).toBe(isoBefore(ATTEST_FROZEN, DAY_MS));
    expect(byUrl.get(`${base}/forbidden`)?.outcome).toBe('unverified');
    expect(byUrl.get(`${base}/forbidden`)?.attested_at).toBe(isoBefore(ATTEST_FROZEN, DAY_MS));
    expect(byUrl.get(`${base}/live`)?.attested_at).toBeUndefined();
    expect(details.not_covered).toEqual([]);
  });

  test('an unattested challenge halts UNVERIFIED and the halt routes it to attestation', async () => {
    const root = attestedRoot([attestation('/forbidden', isoBefore(ATTEST_FROZEN, DAY_MS))]);
    citeRoutes(root, ['/challenge', '/forbidden']);
    const halt = await haltOf(runNamedCheck('check-dilutor-liveness', frozenHandoff(root, ATTEST_FROZEN)));
    expect(halt.code).toBe('DILUTOR_LIVENESS_UNVERIFIED');
    const details = attestedDetailsOf(halt.checkResult);
    expect(details.not_covered).toEqual([`${base}/challenge`]);
    expect(details.remedy ?? '').toContain('attest-dilutor.ts');
    expect(details.remedy ?? '').toContain('predeploy-dilutor-swap.ts');
  });

  test('an attested connection-failure url inside the TTL passes covered', async () => {
    const stopped = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: () => new Response('x') });
    const deadPort = stopped.port;
    stopped.stop(true);
    const deadUrl = `http://127.0.0.1:${deadPort}/gone`;
    const at = isoBefore(ATTEST_FROZEN, DAY_MS);
    const root = attestedRoot([{ url: deadUrl, attested_at: at, note: 'Opened it by hand; the article loads.' }]);
    writeManifest(root, singleUrlManifest([deadUrl]));
    const result = await runNamedCheck('check-dilutor-liveness', frozenHandoff(root, ATTEST_FROZEN), { dilutorRetryWaitsMs: [1, 1] });
    expect(result.status).toBe('pass');
    const details = attestedDetailsOf(result);
    expect(details.not_covered).toEqual([]);
    expect(details.urls[0].outcome).toBe('unverified');
    expect(details.urls[0].reason).toBe('connection_failure');
    expect(details.urls[0].attested_at).toBe(at);
  });

  test('an attested URL that now answers 404 halts FAILED', async () => {
    const root = attestedRoot([attestation('/missing', isoBefore(ATTEST_FROZEN, DAY_MS))]);
    citeRoutes(root, ['/missing']);
    const halt = await haltOf(runNamedCheck('check-dilutor-liveness', frozenHandoff(root, ATTEST_FROZEN)));
    expect(halt.code).toBe('DILUTOR_LIVENESS_FAILED');
    const details = attestedDetailsOf(halt.checkResult);
    expect(details.urls[0].outcome).toBe('dead');
    expect(details.not_covered).toEqual([`${base}/missing`]);
  });

  test('one attested challenge plus one 404 halts FAILED naming only the 404', async () => {
    const root = attestedRoot([attestation('/challenge', isoBefore(ATTEST_FROZEN, DAY_MS))]);
    citeRoutes(root, ['/challenge', '/missing']);
    const halt = await haltOf(runNamedCheck('check-dilutor-liveness', frozenHandoff(root, ATTEST_FROZEN)));
    expect(halt.code).toBe('DILUTOR_LIVENESS_FAILED');
    expect(attestedDetailsOf(halt.checkResult).not_covered).toEqual([`${base}/missing`]);
  });

  test('a row covers through exactly audit_evidence_ttl_days and not one second past it, against frozen_time_iso', async () => {
    const atLimit = attestedRoot([attestation('/challenge', isoBefore(ATTEST_FROZEN, 14 * DAY_MS))]);
    citeRoutes(atLimit, ['/challenge']);
    expect((await runNamedCheck('check-dilutor-liveness', frozenHandoff(atLimit, ATTEST_FROZEN))).status).toBe('pass');

    const past = attestedRoot([attestation('/challenge', isoBefore(ATTEST_FROZEN, 14 * DAY_MS + 1000))]);
    citeRoutes(past, ['/challenge']);
    const halt = await haltOf(runNamedCheck('check-dilutor-liveness', frozenHandoff(past, ATTEST_FROZEN)));
    expect(halt.code).toBe('DILUTOR_LIVENESS_UNVERIFIED');
    expect(attestedDetailsOf(halt.checkResult).urls[0].attested_at).toBeUndefined();
  });

  test('the window reads frozen_time_iso when given and the clock otherwise', async () => {
    // One day before the frozen time, which the real clock passed long ago:
    // covered only when the check reads frozen_time_iso.
    const frozen = attestedRoot([attestation('/challenge', isoBefore(ATTEST_FROZEN, DAY_MS))]);
    citeRoutes(frozen, ['/challenge']);
    expect((await runNamedCheck('check-dilutor-liveness', frozenHandoff(frozen, ATTEST_FROZEN))).status).toBe('pass');
    const clockIso = new Date().toISOString();
    expect(Date.parse(clockIso) - Date.parse(isoBefore(ATTEST_FROZEN, DAY_MS))).toBeGreaterThan(14 * DAY_MS);
    await haltOf(runNamedCheck('check-dilutor-liveness', frozenHandoff(frozen, undefined)));

    const recent = attestedRoot([attestation('/challenge', isoBefore(clockIso, DAY_MS))]);
    citeRoutes(recent, ['/challenge']);
    expect((await runNamedCheck('check-dilutor-liveness', frozenHandoff(recent, undefined))).status).toBe('pass');
  });

  test('an omitted audit_evidence_ttl_days uses the config schema default: covers at the default, not one second past it', async () => {
    const schema = JSON.parse(
      readFileSync(join(import.meta.dir, '../../../workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json'), 'utf8')
    ) as { properties: { strategy: { properties: { audit_evidence_ttl_days: { default: number } } } } };
    const defaultDays = schema.properties.strategy.properties.audit_evidence_ttl_days.default;
    const atDefault = attestedRoot([attestation('/challenge', isoBefore(ATTEST_FROZEN, defaultDays * DAY_MS))], { strategy: {} });
    citeRoutes(atDefault, ['/challenge']);
    expect((await runNamedCheck('check-dilutor-liveness', frozenHandoff(atDefault, ATTEST_FROZEN))).status).toBe('pass');
    const past = attestedRoot([attestation('/challenge', isoBefore(ATTEST_FROZEN, defaultDays * DAY_MS + 1000))], {});
    citeRoutes(past, ['/challenge']);
    const halt = await haltOf(runNamedCheck('check-dilutor-liveness', frozenHandoff(past, ATTEST_FROZEN)));
    expect(halt.code).toBe('DILUTOR_LIVENESS_UNVERIFIED');
  });

  test('a present audit_evidence_ttl_days that is not a positive integer halts MISSING_INPUTS naming the field', async () => {
    for (const ttl of [0, 1.5, null]) {
      const root = attestedRoot([attestation('/challenge', isoBefore(ATTEST_FROZEN, DAY_MS))], { strategy: { audit_evidence_ttl_days: ttl } });
      citeRoutes(root, ['/challenge']);
      const error = await rejectionOf(runNamedCheck('check-dilutor-liveness', frozenHandoff(root, ATTEST_FROZEN)));
      expect(error, String(ttl)).toBeInstanceOf(AuditHalt);
      expect((error as AuditHalt).code, String(ttl)).toBe('MISSING_INPUTS');
      expect(error.message, String(ttl)).toContain('strategy.audit_evidence_ttl_days');
    }
  });

  test('a malformed attestation row fails loud on read', async () => {
    const valid = attestation('/challenge', isoBefore(ATTEST_FROZEN, DAY_MS));
    const malformed: Array<[string, unknown[]]> = [
      ['missing note', [{ url: valid.url, attested_at: valid.attested_at }]],
      ['extra key', [{ ...valid, observed: 'live' }]],
      ['unparseable attested_at', [{ ...valid, attested_at: 'yesterday' }]],
      ['impossible attested_at', [{ ...valid, attested_at: '2026-02-30T00:00:00Z' }]],
      ['blank note', [{ ...valid, note: '   ' }]],
      ['duplicate url', [valid, { ...valid, note: 'second' }]]
    ];
    for (const [label, rows] of malformed) {
      const root = attestedRoot(rows);
      citeRoutes(root, ['/live']);
      const error = await rejectionOf(runNamedCheck('check-dilutor-liveness', frozenHandoff(root, ATTEST_FROZEN)));
      expect(error.message, label).toContain('DILUTOR_ATTESTATION_INVALID');
    }
  });

  test('an attestation with a runtime-unparseable UTC offset fails loud on read', async () => {
    const root = attestedRoot([attestation('/live', '2026-11-18T06:00:00+00')]);
    citeRoutes(root, ['/live']);
    const error = await rejectionOf(runNamedCheck('check-dilutor-liveness', frozenHandoff(root, ATTEST_FROZEN)));
    expect(error.message).toContain(`DILUTOR_ATTESTATION_INVALID: ${join(root, 'control', 'ledger.json')}: /0/attested_at:`);
  });
});
