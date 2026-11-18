import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const SERVERS = [
  '.claude/skills/test-audit-design-impeccable/test/motion-probe/serve.mjs',
  '.claude/skills/_shared/subroutines/validation/fixtures/formspark/serve.mjs',
];
const ASTRO_CONFIGS = [
  ['.claude/skills/dev-build-astro/test/mpa-navigation/playwright.config.ts', 'MPA_BASE_URL', /:4333\b/],
  ['.claude/skills/dev-build-astro/test/lead-trigger/playwright.config.ts', 'LEAD_BASE_URL', /:4334\b/],
  ['.claude/skills/dev-build-astro/test/hero-small-h1/playwright.config.ts', 'HERO_BASE_URL', /:4335\b/],
  ['.claude/skills/dev-build-astro/test/action-activation/playwright.config.ts', 'ACTION_BASE_URL', /:4336\b/],
] as const;

function occupyPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (typeof addr === 'object' && addr !== null) resolve(addr.port);
      else reject(new Error('no bound address'));
    });
    // srv intentionally stays bound until the caller's spawn completes;
    // tests close it via the returned server handle on this object.
    (occupyPort as { server?: typeof srv }).server = srv;
  });
}
function releasePort(): Promise<void> {
  const srv = (occupyPort as { server?: ReturnType<typeof createServer> }).server;
  (occupyPort as { server?: ReturnType<typeof createServer> }).server = undefined;
  return srv ? new Promise((r) => srv.close(() => r())) : Promise.resolve();
}

describe('fixture serve.mjs port contract', () => {
  test('two serve.mjs without PORT bind distinct free ports and both serve', async () => {
    // Without bind-0 this is the original collision: both default to the
    // same fixed port and the second dies EADDRINUSE.
    for (const rel of SERVERS) {
      const env = { ...process.env };
      delete env.PORT;
      const p1 = Bun.spawn(['node', path.join(ROOT, rel)], { env, stdout: 'pipe', stderr: 'pipe' });
      const p2 = Bun.spawn(['node', path.join(ROOT, rel)], { env, stdout: 'pipe', stderr: 'pipe' });
      const originRe = /http:\/\/127\.0\.0\.1:(\d+)/;
      const read = async (p: typeof p1) => {
        const reader = p.stdout.getReader();
        const deadline = Date.now() + 15000;
        let buf = '';
        const dec = new TextDecoder();
        for (;;) {
          const m = originRe.exec(buf);
          if (m) { reader.releaseLock(); return m[1]; }
          if (Date.now() > deadline) { reader.releaseLock(); throw new Error('serve.mjs printed no bound origin: ' + buf.slice(0, 300)); }
          const { done, value } = await reader.read();
          if (done) { reader.releaseLock(); throw new Error('serve.mjs stdout closed with no origin: ' + buf.slice(0, 300)); }
          buf += dec.decode(value, { stream: true });
        }
      };
      const [port1, port2] = await Promise.all([read(p1), read(p2)]);
      expect(port1, 'both serves bound ' + port1).not.toBe(port2);
      p1.kill(); p2.kill();
      await Promise.all([p1.exited, p2.exited]);
    }
  }, 60000);

  test('explicit PORT already in use exits non-zero naming the port', async () => {
    for (const rel of SERVERS) {
      const busy = await occupyPort();
      const res = spawnSync('node', [path.join(ROOT, rel)], {
        env: { ...process.env, PORT: String(busy) },
        encoding: 'utf8', timeout: 15000,
      });
      await releasePort();
      const out = (res.stdout ?? '') + (res.stderr ?? '');
      expect(res.status, rel + ' exited 0 on a busy port').not.toBe(0);
      expect(out).toContain(String(busy));
    }
  });
});

describe('astro playwright configs require an allocated URL', () => {
  for (const [rel, envName, fixedPort] of ASTRO_CONFIGS) {
    test(rel + ' fails without ' + envName + ' and keeps no fixed fallback', () => {
      const env = { ...process.env };
      delete env[envName];
      const res = spawnSync('bun', ['-e', `await import('${path.join(ROOT, rel)}').catch(e => { console.error(e.message); process.exit(7) })`], {
        cwd: ROOT, env, encoding: 'utf8', timeout: 30000,
      });
      const out = (res.stdout ?? '') + (res.stderr ?? '');
      expect(res.status, 'config imported without ' + envName).not.toBe(0);
      expect(out).toContain(envName);
    });
    test(rel + ' exported baseURL equals ' + envName + ' with no fixed port', () => {
      const url = 'http://127.0.0.1:49999';
      const res = spawnSync('bun', ['-e',
        `const m = await import('${path.join(ROOT, rel)}'); console.log(m.default.use.baseURL)`], {
        cwd: ROOT, env: { ...process.env, [envName]: url }, encoding: 'utf8', timeout: 30000,
      });
      const out = (res.stdout ?? '') + (res.stderr ?? '');
      expect(res.status, out).toBe(0);
      expect(out).toContain(url);
      expect(out).not.toMatch(fixedPort);
    });
  }
});
