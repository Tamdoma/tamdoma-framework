import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { capturePage, closeBrowser, launchIsolatedBrowser } from './page-measure.mjs';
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
