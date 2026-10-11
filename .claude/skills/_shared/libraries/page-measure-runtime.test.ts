import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';

for (const length of [37, 42, 78]) {
  test(`runtime socket fits with a ${length}-character TMPDIR`, () => {
    const root: string = mkdtempSync('/tmp/bl.');
    const base: string = join(root, 't'.repeat(length - root.length - 1));
    mkdirSync(base);
    const modulePath: string = join(import.meta.dir, 'page-measure.mjs');
    try {
      const result: ReturnType<typeof spawnSync> = spawnSync(process.execPath, ['-e', `
        import assert from 'node:assert/strict';
        import { join } from 'node:path';
        import { existsSync } from 'node:fs';
        import { launchIsolatedBrowser, closeBrowser } from ${JSON.stringify(modulePath)};
        const browser = await launchIsolatedBrowser();
        console.log(JSON.stringify({runtime:browser.runtimeDir,profile:join(browser.runtimeDir,'browser-profile'),pid:browser.child.pid}));
        try {
          const socket = join(browser.runtimeDir, 'browser-core-' + '0'.repeat(32) + '.sock');
          assert.ok(Buffer.byteLength(socket) <= 107, 'runtime socket exceeds 107 bytes: ' + socket);
        } finally {
          await closeBrowser(browser);
          assert.equal(existsSync(browser.runtimeDir), false);
        }
      `], { encoding: 'utf8', env: { ...process.env, TMPDIR: base }, timeout: 60000 });
      console.log(result.stdout);
      expect(result.status, result.stderr).toBe(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 120000);
}
