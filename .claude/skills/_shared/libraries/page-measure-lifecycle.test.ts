import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { capturePage, closeBrowser, launchIsolatedBrowser, openPage } from './page-measure.mjs';
import { serveStatic } from './static-http.mjs';

const cases: readonly { label: string; width: number }[] = [
  { label: 'success', width: 360 },
  { label: 'failure', width: 0 },
];

for (const fixture of cases) {
  test(`isolated browser cleanup after ${fixture.label}`, async () => {
    const root: string = mkdtempSync(join(tmpdir(), 'browser-cleanup-fixture-'));
    writeFileSync(join(root, 'index.html'), '<!doctype html><html><body><h1>Fixture</h1><input><p>Local fixture</p></body></html>');
    const server: Awaited<ReturnType<typeof serveStatic>> = await serveStatic(root, null);
    const browser: Awaited<ReturnType<typeof launchIsolatedBrowser>> = await launchIsolatedBrowser();
    // The profile lives under the real runtime dir; runtimeDir is the
    // $XDG_RUNTIME_DIR/pm- link blepsis ops use (browser-socket-runtime).
    const profile: string = join(browser.realDir, 'browser-profile');
    console.log(JSON.stringify({ event: 'fixture_created', label: fixture.label, runtime: browser.realDir, profile, pid: browser.child.pid }));
    try {
      try {
        if (fixture.width === 0) {
          await expect(capturePage(browser, server.origin + '/', fixture.width)).rejects.toThrow('set_viewport failed');
        } else {
          await capturePage(browser, server.origin + '/', fixture.width);
        }
      } finally {
        await closeBrowser(browser);
      }
      await Bun.sleep(500);
      const processes: string[] = spawnSync('ps', ['-eo', 'pid,args'], { encoding: 'utf8' }).stdout
        .split('\n').filter((line: string): boolean => line.includes('--user-data-dir=' + profile));
      console.log(JSON.stringify({ event: 'fixture_absence', label: fixture.label, runtime: browser.realDir, processes: processes.length, pathExists: existsSync(browser.realDir) }));
      expect(processes).toEqual([]);
      expect(existsSync(browser.realDir)).toBe(false);
      expect(existsSync(browser.runtimeDir)).toBe(false);
    } finally {
      await server.close();
      rmSync(browser.realDir, { recursive: true, force: true });
      rmSync(browser.runtimeDir, { recursive: true, force: true });
      rmSync(root, { recursive: true, force: true });
    }
  }, 120000);
}

// Pids of `blepsis serve` processes bound to a runtime dir: /proc environ
// carries BLEPSIS_RUNTIME_DIR, and the cmdline must name `serve` as an exact
// arg so one-shot `blepsis stop` spawns never count.
function servePidsForRuntime(runtimeDir: string): number[] {
  const pids: number[] = [];
  for (const entry of readdirSync('/proc')) {
    const pid = Number(entry);
    if (!Number.isInteger(pid)) continue;
    let environ: string;
    let cmdline: string;
    try {
      environ = readFileSync('/proc/' + pid + '/environ', 'utf8');
      cmdline = readFileSync('/proc/' + pid + '/cmdline', 'utf8');
    } catch {
      continue;
    }
    if (!environ.split('\0').includes('BLEPSIS_RUNTIME_DIR=' + runtimeDir)) continue;
    if (!cmdline.split('\0').includes('serve')) continue;
    pids.push(pid);
  }
  return pids;
}

// session-transport criterion 7: accepted ops run through one `blepsis serve`
// child bound to the runtime, and closeBrowser ends it — no serve process
// outlives its browser runtime.
test('closeBrowser ends the blepsis serve session', async () => {
  const root: string = mkdtempSync(join(tmpdir(), 'serve-lifecycle-fixture-'));
  writeFileSync(join(root, 'index.html'), '<!doctype html><html><body><h1>Fixture</h1></body></html>');
  const server: Awaited<ReturnType<typeof serveStatic>> = await serveStatic(root, null);
  const browser: Awaited<ReturnType<typeof launchIsolatedBrowser>> = await launchIsolatedBrowser();
  try {
    // One page visit drives the accepted ops that lazily start the session.
    const target = await openPage(browser, server.origin + '/');
    const live = servePidsForRuntime(browser.runtimeDir);
    expect(live.length).toBeGreaterThanOrEqual(1);
    await closeBrowser(browser);
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline && servePidsForRuntime(browser.runtimeDir).length > 0) {
      await new Promise((r) => setTimeout(r, 100));
    }
    expect(servePidsForRuntime(browser.runtimeDir)).toEqual([]);
    // closePage's single-target stop also ran over the session before close.
    expect(target).toMatch(/^[0-9A-F]{32}$/i);
  } finally {
    await server.close();
    rmSync(browser.realDir, { recursive: true, force: true });
    rmSync(browser.runtimeDir, { recursive: true, force: true });
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

test('a process exits promptly after closing its blepsis serve session', () => {
  const moduleUrl: string = new URL('./page-measure.mjs', import.meta.url).href;
  const script: string = `
    const pm = await import(${JSON.stringify(moduleUrl)});
    const browser = await pm.launchIsolatedBrowser();
    try {
      await pm.openBlankTab(browser);
    } finally {
      await pm.closeBrowser(browser);
    }
    process.stdout.write('CLOSED');
  `;
  const run: ReturnType<typeof spawnSync> = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    encoding: 'utf8',
    timeout: 10000,
  });
  expect(run.stdout, String(run.stderr)).toBe('CLOSED');
  expect(run.error).toBeUndefined();
  expect(run.status, String(run.stderr)).toBe(0);
}, 15000);
