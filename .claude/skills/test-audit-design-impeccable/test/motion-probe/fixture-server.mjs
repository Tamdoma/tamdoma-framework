// Playwright worker fixture: each run spawns serve.mjs on a kernel-allocated
// port and exposes its origin as baseURL, so concurrent runs never share a
// server. The child's stdin stays open so serve.mjs exits on EOF if this
// process dies; close() kills it explicitly on the success path.
import { test as base, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

async function startFixtureServer() {
  const child = spawn('node', [path.join(HERE, 'serve.mjs')], { stdio: ['pipe', 'pipe', 'inherit'] });
  child.stdout.pipe(process.stdout, { end: false });
  const origin = await new Promise((resolve, reject) => {
    let buf = '';
    child.stdout.on('data', (d) => {
      buf += d;
      const m = /http:\/\/127\.0\.0\.1:\d+/.exec(buf);
      if (m) resolve(m[0]);
    });
    child.on('exit', () => reject(new Error('serve.mjs exited before printing its bound port: ' + buf)));
  });
  const deadline = Date.now() + 10 * 1000;
  for (;;) {
    try {
      const res = await fetch(origin + '/');
      if (res.status < 500) break;
    } catch {
      // Connection refused while the socket opens: retry until the deadline.
    }
    if (Date.now() > deadline) {
      child.kill();
      throw new Error('serve.mjs did not answer ' + origin + ' within 10s');
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  return { origin, close: () => child.kill() };
}

export const test = base.extend({
  fixtureServer: [async ({}, use) => {
    const server = await startFixtureServer();
    await use(server.origin);
    server.close();
  }, { scope: 'worker', auto: true }],
  baseURL: async ({ fixtureServer }, use) => { await use(fixtureServer); },
});
export { expect };
