// Playwright fixtures that give each run its own serve.mjs on an OS-assigned
// port, replacing the fixed-port webServer block. Deliberate per-fixture copy:
// the fixture must stay self-contained for consumers. No dependency beyond
// @playwright/test and node builtins.
import { test as base, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const ORIGIN_RE = /http:\/\/127\.0\.0\.1:\d+/;

function startServer() {
  return new Promise((resolve, reject) => {
    const child = spawn('node', [path.join(dir, 'serve.mjs')], { stdio: ['pipe', 'pipe', 'inherit'] });
    child.stdout.pipe(process.stdout, { end: false });
    let buf = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('serve.mjs printed no bound origin within 10s: ' + buf.slice(0, 300)));
    }, 10000);
    const fail = (err) => {
      clearTimeout(timer);
      reject(err);
    };
    child.on('error', fail);
    child.on('exit', (code) => fail(new Error('serve.mjs exited ' + code + ' before binding: ' + buf.slice(0, 300))));
    child.stdout.on('data', (chunk) => {
      buf += chunk;
      const m = ORIGIN_RE.exec(buf);
      if (m) {
        clearTimeout(timer);
        child.off('error', fail);
        child.off('exit', fail);
        resolve({ child, origin: m[0] });
      }
    });
  });
}

async function waitReady(origin) {
  const deadline = Date.now() + 10000;
  for (;;) {
    try {
      const res = await fetch(origin + '/');
      if (res.status < 500) return;
    } catch {
      // Connection refused while the socket opens; keep polling until deadline.
    }
    if (Date.now() > deadline) throw new Error('fixture server not ready within 10s at ' + origin);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

export const test = base.extend({
  fixtureServer: [
    async ({}, use) => {
      const { child, origin } = await startServer();
      await waitReady(origin);
      await use(origin);
      child.stdin.end();
      child.kill();
    },
    { scope: 'worker', auto: true }
  ],
  baseURL: async ({ fixtureServer }, use) => {
    await use(fixtureServer);
  }
});

export { expect };
