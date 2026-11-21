import { afterEach, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// page-measure launches keep every file inside the run's TMPDIR; the browser
// and blepsis bind their unix sockets through a short
// $XDG_RUNTIME_DIR/pm-* symlink to that runtime dir (browser-socket-runtime
// fork O1). These cases run real headless Chromium launches in a child whose
// TMPDIR is padded past both socket limits and whose XDG_RUNTIME_DIR is a
// test-owned fake, so the mint and sweep are observed at the real boundary
// and the sweep never touches the real /run/user/<uid>.

const roots: string[] = [];
afterEach(() => {
  while (roots.length > 0) rmSync(roots.pop() as string, { recursive: true, force: true });
});

const modulePath: string = join(import.meta.dir, 'page-measure.mjs');

function fixture(): { root: string; tmp: string; xdg: string } {
  const root: string = mkdtempSync(join(tmpdir(), 'bsr-'));
  roots.push(root);
  // TMPDIR padded well past the 72-byte minimum the brief requires and the
  // ~107-byte daemon socket bound, so any fallback to /tmp/page-measure-*
  // shows as a red.
  const tmp: string = join(root, 't'.repeat(140));
  mkdirSync(tmp);
  // The fake XDG anchors at /tmp, not under the padded TMPDIR: a real
  // XDG_RUNTIME_DIR is short (/run/user/<uid>) — it is what keeps the pm-
  // link and the daemon socket under the 107-byte limit. Nesting it under
  // the long TMPDIR would fail the design's own premise, not the code.
  const xdg: string = mkdtempSync('/tmp/bsr-xdg-');
  roots.push(xdg);
  return { root, tmp, xdg };
}

test('long TMPDIR launches headless Chromium whose sockets bind under the pm- link', () => {
  const { tmp, xdg } = fixture();
  const script = `
    import assert from 'node:assert/strict';
    import { existsSync, lstatSync, readdirSync, realpathSync, statSync } from 'node:fs';
    import { join, basename } from 'node:path';
    import { launchIsolatedBrowser, closeBrowser, openPage } from ${JSON.stringify(modulePath)};

    const browser = await launchIsolatedBrowser();
    const link = browser.runtimeDir;
    const real = browser.realDir;
    const out = { link, real, pid: browser.child.pid };
    try {
      assert.match(basename(link), /^pm-/, 'runtimeDir is not a pm- link: ' + link);
      assert.equal(realpathSync(link), realpathSync(real), 'link does not resolve to the real dir');
      assert.equal(lstatSync(link).isSymbolicLink(), true, 'runtimeDir is not a symlink: ' + link);
      assert.equal(lstatSync(real).isSymbolicLink(), false, 'real dir must not be a symlink');
      assert.ok(real.startsWith(${JSON.stringify(tmp)} + '/'), 'real dir escaped TMPDIR: ' + real);

      const sockets = [];
      const walk = (d, depth) => {
        if (depth > 4) return;
        for (const e of readdirSync(d, { withFileTypes: true })) {
          const p = join(d, e.name);
          if (e.isSocket()) sockets.push(p);
          else if (e.isDirectory()) walk(p, depth + 1);
        }
      };
      walk(link, 0);
      assert.ok(sockets.some((s) => s.includes('SingletonSocket')), 'no chromium SingletonSocket under the link: ' + JSON.stringify(sockets));
      // blepsis binds its browser-core-<target>.sock when a daemon first
      // attaches to a resolved target, not at pin, so it is observed after
      // a real navigate through the link (blepsis rejects about:blank).
      const srv = (await import('node:http')).createServer((req, res) => { res.end('<!doctype html><p>x</p>'); });
      await new Promise((r) => srv.listen(0, '127.0.0.1', r));
      const target = await openPage(browser, 'http://127.0.0.1:' + srv.address().port + '/');
      await srv.close();
      sockets.length = 0;
      walk(link, 0);
      assert.ok(sockets.some((s) => s.includes('browser-core-')), 'no blepsis socket under the link after a tab op: ' + JSON.stringify(sockets));
      for (const s of sockets) assert.ok(Buffer.byteLength(s) <= 107, 'socket path exceeds 107 bytes: ' + s);
      assert.equal(existsSync(real), true, 'real dir missing while browser runs');
    } finally {
      await closeBrowser(browser);
      assert.equal(existsSync(link), false, 'link survives closeBrowser: ' + link);
      assert.equal(existsSync(real), false, 'real dir survives closeBrowser: ' + real);
    }
    console.log('LAUNCHED ' + JSON.stringify(out));
  `;
  const result: ReturnType<typeof spawnSync> = spawnSync(process.execPath, ['-e', script], {
    encoding: 'utf8',
    env: { ...process.env, TMPDIR: tmp, XDG_RUNTIME_DIR: xdg },
    timeout: 120000,
  });
  console.log(result.stdout);
  expect(result.status, result.stderr).toBe(0);
  // Judge only what this child created: it reports its own link and real
  // dir, so a mint that escaped to literal /tmp is still named by path.
  const launched = /LAUNCHED ({.*})/.exec(result.stdout);
  expect(launched, 'child did not report its runtime paths').not.toBeNull();
  const reported = JSON.parse(launched?.[1] ?? '{}') as { link?: string; real?: string };
  expect(reported.link).toBeString();
  expect(reported.real).toBeString();
  expect(existsSync(String(reported.link)), 'link survives the child run').toBe(false);
  expect(existsSync(String(reported.real)), 'real dir survives the child run').toBe(false);
  expect(readdirSync(xdg).filter((n) => n.startsWith('pm-'))).toEqual([]);
}, 180000);

test('launch failure cleans both link and runtime dir', () => {
  const { tmp, xdg, root } = fixture();
  const sleeper: string = join(root, 'sleeper.sh');
  // The sleeper outlives the injected launch bound (satellite-test-waits):
  // each attempt times out instead of waiting a real default, and the
  // transient-timeout retry still runs. The sleep is detached from the
  // inherited descriptors so the child's stderr pipe closes when the shell
  // is killed — a real browser that ignores SIGTERM holds its own pipes the
  // same way, and the orphaned 5 s sleep exits on its own. The real
  // LAUNCH_TIMEOUT_MS default keeps its own check in page-measure.test.ts.
  writeFileSync(sleeper, '#!/bin/sh\nsleep 5 </dev/null >/dev/null 2>&1\nexit 3\n');
  chmodSync(sleeper, 0o755);
  // A launch whose browser never writes DevToolsActivePort fails through
  // fail(); the child polls the fake XDG for the pm- link during the attempt
  // so the run proves the link was minted and then removed.
  const script = `
    import assert from 'node:assert/strict';
    import { existsSync, lstatSync, readdirSync, realpathSync } from 'node:fs';
    import { join } from 'node:path';
    import { launchIsolatedBrowser } from ${JSON.stringify(modulePath)};

    const xdg = ${JSON.stringify(xdg)};
    let sawLink = null;
    const poll = setInterval(() => {
      for (const name of readdirSync(xdg)) {
        if (!name.startsWith('pm-')) continue;
        const p = join(xdg, name);
        try {
          if (lstatSync(p).isSymbolicLink() && existsSync(p)) sawLink = { link: p, target: realpathSync(p) };
        } catch {}
      }
    }, 100);

    let threw = false;
    let diagnostic = '';
    try {
      await launchIsolatedBrowser({ launchTimeoutMs: 2000 });
    } catch (e) {
      threw = true;
      diagnostic = String(e && e.message || e);
    }
    clearInterval(poll);
    assert.equal(threw, true, 'sleeper binary launch unexpectedly succeeded');
    // The injected bound fired on both attempts: the final diagnostic names
    // it verbatim. An unseamed product reports 'exited 3' after ~22 s and
    // fails this line, and the elapsed check bounds the whole run.
    assert.match(diagnostic, /timeout after 2000 ms waiting for DevToolsActivePort/, 'injected launch bound not applied: ' + diagnostic);
    assert.ok(sawLink !== null, 'no pm- link was minted during the failing launch');
    assert.equal(existsSync(sawLink.link), false, 'link survives launch failure: ' + sawLink.link);
    assert.equal(existsSync(sawLink.target), false, 'real dir survives launch failure: ' + sawLink.target);
    console.log('SAW ' + JSON.stringify(sawLink));
  `;
  const result: ReturnType<typeof spawnSync> = spawnSync(process.execPath, ['-e', script], {
    encoding: 'utf8',
    env: { ...process.env, TMPDIR: tmp, XDG_RUNTIME_DIR: xdg, CDP_BROWSER_BINARY: sleeper, CHROME_PATH: '' },
    timeout: 180000,
  });
  console.log(result.stdout);
  expect(result.status, result.stderr).toBe(0);
  expect(readdirSync(xdg).filter((n) => n.startsWith('pm-'))).toEqual([]);
}, 240000);

test('a throw between runtime mint and browser return cleans both link and runtime dir', () => {
  const { tmp, xdg, root } = fixture();
  // Real launch; the preload makes the first CDP /json/list fetch reject, a
  // deterministic throw between mint and return (pageList site). A second
  // browser stays live so cleanup cannot kill a pre-existing profile. The
  // child judges leftovers through its own tamdoma-browser-dirs registry,
  // not a machine-wide /tmp read: registerRuntimeDir records each runtime
  // the child's launches minted, wherever it landed, so a foreign
  // page-measure-* entry in /tmp can never be blamed and an own mint that
  // escaped to /tmp is still named.
  const preload: string = join(root, 'reject-list.mjs');
  writeFileSync(preload, `
    const realFetch = globalThis.fetch;
    globalThis.fetch = (url, init) => globalThis.rejectList && String(url).includes('/json/list')
      ? Promise.reject(new Error('injected /json/list failure'))
      : realFetch(url, init);
  `);
  const script = `
    import assert from 'node:assert/strict';
    import { existsSync, readdirSync, readFileSync } from 'node:fs';
    import { tmpdir } from 'node:os';
    import { join } from 'node:path';
    import { launchIsolatedBrowser, closeBrowser } from ${JSON.stringify(modulePath)};

    const xdg = ${JSON.stringify(xdg)};
    const registryDir = join(tmpdir(), 'tamdoma-browser-dirs');
    const minted = () => {
      const dirs = new Set();
      try {
        for (const file of readdirSync(registryDir)) {
          if (!file.endsWith('.dirs')) continue;
          for (const line of readFileSync(join(registryDir, file), 'utf8').split('\\n')) {
            if (line.trim() !== '') dirs.add(line.trim());
          }
        }
      } catch { /* no registry yet: nothing minted */ }
      return dirs;
    };
    const other = await launchIsolatedBrowser();
    const before = minted();
    globalThis.rejectList = true;
    let threw = false;
    try {
      await launchIsolatedBrowser();
    } catch {
      threw = true;
    }
    assert.equal(threw, true, 'injected fetch failure did not propagate');
    const leaked = [...minted()].filter((d) => !before.has(d) && existsSync(d));
    try {
      assert.equal((await fetch('http://127.0.0.1:' + other.port + '/json/version')).ok, true, 'another browser was killed by failure-test cleanup');
    } finally {
      await closeBrowser(other);
    }
    const links = readdirSync(xdg).filter((n) => n.startsWith('pm-'));
    assert.deepEqual(links, [], 'pm- links survive a post-mint throw: ' + JSON.stringify(links));
    assert.deepEqual(leaked, [], 'runtime dirs survive a post-mint throw: ' + JSON.stringify(leaked));
    process.exit(0);
  `;
  const result: ReturnType<typeof spawnSync> = spawnSync(process.execPath, ['--preload', preload, '-e', script], {
    encoding: 'utf8',
    env: { ...process.env, TMPDIR: tmp, XDG_RUNTIME_DIR: xdg },
    timeout: 120000,
  });
  console.log(result.stdout);
  expect(result.status, result.stderr).toBe(0);
}, 180000);

test('launch sweeps broken pm- links and keeps live links and non-symlink entries', () => {
  const { tmp, xdg, root } = fixture();
  // Every entry the sweep may see: a broken user-owned link (removed), a
  // live link and a real dir sharing the pm- name (kept).
  symlinkSync(join(root, 'gone'), join(xdg, 'pm-dead00'));
  const liveTarget: string = join(root, 'alive');
  mkdirSync(liveTarget);
  symlinkSync(liveTarget, join(xdg, 'pm-live00'));
  mkdirSync(join(xdg, 'pm-reald0'));
  const script = `
    import { launchIsolatedBrowser, closeBrowser } from ${JSON.stringify(modulePath)};
    const browser = await launchIsolatedBrowser();
    await closeBrowser(browser);
    console.log('CLOSED');
  `;
  const result: ReturnType<typeof spawnSync> = spawnSync(process.execPath, ['-e', script], {
    encoding: 'utf8',
    env: { ...process.env, TMPDIR: tmp, XDG_RUNTIME_DIR: xdg },
    timeout: 120000,
  });
  console.log(result.stdout);
  expect(result.status, result.stderr).toBe(0);
  // A broken link reports existsSync false whether or not the entry remains,
  // so the listing is the assertion surface, not the path probes.
  const remaining: string[] = readdirSync(xdg);
  expect(remaining).not.toContain('pm-dead00');
  expect(remaining).toContain('pm-live00');
  expect(remaining).toContain('pm-reald0');
  expect(remaining.filter((n) => n.startsWith('pm-') && n !== 'pm-live00' && n !== 'pm-reald0')).toEqual([]);
}, 180000);

test('launch fails naming XDG_RUNTIME_DIR when it is unset or not a directory', () => {
  const { tmp, xdg, root } = fixture();
  const notDir: string = join(root, 'xdg-file');
  writeFileSync(notDir, 'x');
  const script = `
    import assert from 'node:assert/strict';
    import { launchIsolatedBrowser } from ${JSON.stringify(modulePath)};
    try {
      const browser = await launchIsolatedBrowser();
      // A launch that should have been refused: stop the browser so this
      // child can exit, then fail the case in the parent via the marker.
      try { browser.child.kill('SIGKILL'); } catch {}
      console.log('UNEXPECTED-SUCCESS');
    } catch (e) {
      assert.match(String(e && e.message || e), /XDG_RUNTIME_DIR/, 'error does not name XDG_RUNTIME_DIR: ' + e);
      console.log('REFUSED ' + String(e.message).split('\\n')[0]);
    }
    process.exit(0);
  `;
  for (const xdgValue of [undefined, notDir]) {
    const env: NodeJS.ProcessEnv = { ...process.env, TMPDIR: tmp, CHROME_PATH: '', CDP_BROWSER_BINARY: join(root, 'no-such-browser') };
    if (xdgValue === undefined) delete env.XDG_RUNTIME_DIR;
    else env.XDG_RUNTIME_DIR = xdgValue;
    const result: ReturnType<typeof spawnSync> = spawnSync(process.execPath, ['-e', script], {
      encoding: 'utf8',
      env,
      timeout: 120000,
    });
    console.log(result.stdout);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).not.toContain('UNEXPECTED-SUCCESS');
    expect(result.stdout).toContain('REFUSED');
  }
  // A refused child must mint nothing: its own TMPDIR holds only the dirs
  // it created. mintBrowserRuntime's XDG check runs before any mkdtemp.
  expect(readdirSync(tmp).filter((n) => n.startsWith('page-measure-'))).toEqual([]);
}, 300000);
