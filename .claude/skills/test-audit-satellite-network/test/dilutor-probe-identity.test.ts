// dilutor-probe-identity: the per-site audit's dilutor liveness probe must
// send the shared request identity — the request headers exported by the
// satellite-network lib constant that
// arch-discover-providers/scripts/probe-source.ts also sends — with no
// browser-style user agent. Boundary: the real probe-source.ts CLI and the
// real runNamedCheck('check-dilutor-liveness') against a loopback server that
// records the headers it actually receives.
// This file never imports dilutor-liveness-stub: the observed requests must
// ride the unpatched global fetch.

import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CheckResultHalt, runNamedCheck, type AuditHandoff, type CheckResult } from '../scripts/audit-core';
import { parseDilutors } from '../../arch-plan-satellite-network/scripts/link-plan-contract';
import type { DilutorsFile } from '../../arch-plan-satellite-network/scripts/link-allocator';

const observed: Record<string, Record<string, string>> = {};
const server = Bun.serve({
  port: 0,
  hostname: '127.0.0.1',
  fetch(req: Request): Response {
    const url = new URL(req.url);
    observed[`${req.method} ${url.pathname}`] = Object.fromEntries(req.headers.entries());
    if (url.pathname === '/gated' && (req.headers.get('user-agent') ?? '').includes('Mozilla/')) {
      return new Response('challenged', { status: 403, headers: { 'cf-mitigated': 'challenge' } });
    }
    if (url.pathname === '/html-gated-hop') {
      return Response.redirect(`${base}/html-gated`, 302);
    }
    if ((url.pathname === '/html-gated' || url.pathname === '/html-gated-hop') && !(req.headers.get('accept') ?? '').includes('text/html')) {
      return new Response('no html accept', { status: 500 });
    }
    return new Response('ok', { status: 200 });
  }
});
const base = `http://127.0.0.1:${server.port}`;

afterAll(() => {
  server.stop(true);
});

const roots: string[] = [];
function siteRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'dilutor-probe-identity-'));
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

const NOW = '2026-10-21T00:00:00.000Z';
function manifestCiting(url: string): DilutorsFile {
  return parseDilutors({
    schema_version: '0.1.0',
    site_id: 'site-1',
    mode: 'production',
    generated_at: NOW,
    dilutor_count_range: { min: 1, max: 1 },
    pages: [{ slug: 'home', dilutors: [{ url, title: 'D', source: 'fresh', verified_at: NOW }] }]
  }, 'dilutors.json');
}

interface UrlRow {
  url: string;
  final_url: string;
  status: number | null;
  outcome: string;
  reason: string | null;
  cited_by: string[];
  attempts: number;
}

describe('dilutor probe identity', () => {
  test('probe-source.ts and the audit dilutor check send identical header sets, neither browser-styled', async () => {
    const url = `${base}/shared`;
    // Async spawn: the fixture server answers on this thread's event loop, so
    // a sync spawn would deadlock the child's request.
    const probe = Bun.spawn(
      [process.execPath, join(import.meta.dir, '../../arch-discover-providers/scripts/probe-source.ts'), '--url', url],
      { cwd: import.meta.dir, stdout: 'pipe', stderr: 'pipe' }
    );
    const [probeErr, probeOut] = await Promise.all([new Response(probe.stderr).text(), new Response(probe.stdout).text()]);
    expect(await probe.exited).toBe(0);
    expect(probeErr).toBe('');
    expect(JSON.parse(probeOut).http_status).toBe(200);
    const probeHeaders = observed['GET /shared'];
    expect(probeHeaders).toBeDefined();

    const root = siteRoot();
    writeFileSync(join(root, 'site', '04-content', 'dilutors.json'), JSON.stringify(manifestCiting(url), null, 2) + '\n');
    const result = await runNamedCheck('check-dilutor-liveness', handoff(root));
    expect(result.status).toBe('pass');
    const auditHeaders = observed['GET /shared'];
    expect(auditHeaders).toBeDefined();

    expect(auditHeaders).toEqual(probeHeaders);
    expect(probeHeaders['user-agent'] ?? '').not.toContain('Mozilla/');
  });

  test('a host answering 500 unless Accept holds text/html reads live through the check and 200 through the probe', async () => {
    const url = `${base}/html-gated`;
    // Async spawn: same event-loop reason as the shared-headers case above.
    const probe = Bun.spawn(
      [process.execPath, join(import.meta.dir, '../../arch-discover-providers/scripts/probe-source.ts'), '--url', url],
      { cwd: import.meta.dir, stdout: 'pipe', stderr: 'pipe' }
    );
    const [probeErr, probeOut] = await Promise.all([new Response(probe.stderr).text(), new Response(probe.stdout).text()]);
    expect(await probe.exited).toBe(0);
    expect(probeErr).toBe('');
    expect(JSON.parse(probeOut).http_status).toBe(200);

    const root = siteRoot();
    writeFileSync(join(root, 'site', '04-content', 'dilutors.json'), JSON.stringify(manifestCiting(url), null, 2) + '\n');
    const result = await runNamedCheck('check-dilutor-liveness', handoff(root));
    expect(result.status).toBe('pass');
    const row = (JSON.parse(result.details) as { urls: UrlRow[] }).urls[0];
    expect(row.url).toBe(url);
    expect(row.status).toBe(200);
    expect(row.outcome).toBe('live');
    expect(row.attempts).toBe(1);
  });

  test('the liveness check sends the shared headers on every redirect hop', async () => {
    const url = `${base}/html-gated-hop`;
    const root = siteRoot();
    writeFileSync(join(root, 'site', '04-content', 'dilutors.json'), JSON.stringify(manifestCiting(url), null, 2) + '\n');
    const result = await runNamedCheck('check-dilutor-liveness', handoff(root));
    expect(result.status).toBe('pass');
    const row = (JSON.parse(result.details) as { urls: UrlRow[] }).urls[0];
    expect(row.url).toBe(url);
    expect(row.final_url).toBe(`${base}/html-gated`);
    expect(row.status).toBe(200);
    expect(row.outcome).toBe('live');
  });

  test('a host answering Chrome user agents with a cf-mitigated 403 challenge is reported live', async () => {
    const url = `${base}/gated`;
    const root = siteRoot();
    writeFileSync(join(root, 'site', '04-content', 'dilutors.json'), JSON.stringify(manifestCiting(url), null, 2) + '\n');
    const result = await runNamedCheck('check-dilutor-liveness', handoff(root));
    expect(result.status).toBe('pass');
    const row = (JSON.parse(result.details) as { urls: UrlRow[] }).urls[0];
    expect(row.url).toBe(url);
    expect(row.status).toBe(200);
    expect(row.outcome).toBe('live');
    expect(row.attempts).toBe(1);
  });
});
