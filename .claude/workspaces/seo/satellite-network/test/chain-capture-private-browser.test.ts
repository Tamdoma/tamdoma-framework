// chain-evidence-capture private browser boundary (font-check-private-browser):
// the font check and the Chrome version read each own a private
// launchIsolatedBrowser. Witnesses: two font checks held overlapping both
// finish; a browser the check did not launch survives a check and a version
// read; after any ending the check's own browser and private runtime are
// gone; the launched binary follows the helper's CDP_BROWSER_BINARY →
// CHROME_PATH → pinned Chromium order and its --version is recorded.

import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { chromium, type Browser } from '@playwright/test';
import {
  assertLighthouseChromium,
  assertSiteFonts,
  chromeVersion
} from '../../../../workflow/scripts/capture-chain-evidence';
import type { LighthouseRecordedOutput } from '../../../../skills/test-audit-satellite-network/scripts/audit-core';
import { serveStatic } from '../../../../skills/_shared/libraries/static-http.mjs';
import { installedChromium } from './chain-evidence';
import { FONT_GATE_SITE_ID, fontFixtureSite, type FontFixtureSite } from './chain-font-fixture';

const SITE_ID = FONT_GATE_SITE_ID;

// satellite-test-waits: the read-only font fixture site is built once for
// the file. Every consumer only reads it — packageDirWithUnusedFont clones
// before mutating and the checks write nothing under siteRoot — so no test
// mutates the shared copy. The bun `-t` filter still runs beforeAll, so a
// solo test keeps its fixture.
let healthy: FontFixtureSite;
beforeAll(async () => {
  healthy = await fontFixtureSite(() => {});
});
afterAll(() => {
  healthy.cleanup();
});

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const sha = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');
const sleep = (ms: number): Promise<void> => new Promise((resolvePromise) => setTimeout(resolvePromise, ms));

// Tracks "page-measure: runtime <link>" / "runtime removed <link>" lines the
// helper prints on stderr: realDirs are resolved while the link still points
// at them. Tests read liveDirs() while a check is held open and assert the
// whole minted set removed after it settles.
class RuntimeCapture {
  readonly minted: string[] = [];
  private readonly realDirByLink = new Map<string, string>();
  private readonly removed = new Set<string>();
  private readonly orig = process.stderr.write.bind(process.stderr);
  private readonly hook = (chunk: unknown, ...rest: unknown[]): boolean => {
    const line = String(chunk);
    const minted = /^page-measure: runtime ((?!removed\b)\S+)/m.exec(line);
    const gone = /^page-measure: runtime removed (\S+)/m.exec(line);
    if (minted !== null) {
      this.minted.push(minted[1]);
      try { this.realDirByLink.set(minted[1], realpathSync(minted[1])); } catch { /* link already gone */ }
    }
    if (gone !== null) this.removed.add(gone[1]);
    return (this.orig as (...args: unknown[]) => boolean)(chunk, ...rest);
  };
  attach(): void { process.stderr.write = this.hook as typeof process.stderr.write; }
  detach(): void { process.stderr.write = this.orig; }
  liveDirs(): string[] {
    return this.minted
      .filter((link) => !this.removed.has(link))
      .map((link) => this.realDirByLink.get(link))
      .filter((dir): dir is string => dir !== undefined);
  }
  assertAllGone(): void {
    for (const link of this.minted) {
      expect(existsSync(link), link + ' runtime link removed').toBe(false);
      const dir = this.realDirByLink.get(link);
      if (dir !== undefined) expect(existsSync(dir), dir + ' runtime dir removed').toBe(false);
    }
  }
}

const devtoolsPort = (realDir: string): number | null => {
  const portFile = join(realDir, 'browser-profile', 'DevToolsActivePort');
  if (!existsSync(portFile)) return null;
  const port = Number(readFileSync(portFile, 'utf8').trim().split(/\r?\n/)[0]);
  return Number.isFinite(port) && port > 0 ? port : null;
};

const browserAlive = async (port: number): Promise<boolean> => {
  try {
    const res = await fetch('http://127.0.0.1:' + port + '/json/version');
    return res.ok;
  } catch {
    return false;
  }
};

// Polls the runtime capture until a minted runtime shows a DevToolsActivePort
// (the private browser is up) or the settle promise resolves either way.
const watchPort = async (capture: RuntimeCapture, settle: Promise<unknown>): Promise<number | null> => {
  let settled = false;
  void settle.then(() => { settled = true; }, () => { settled = true; });
  while (!settled) {
    for (const dir of capture.liveDirs()) {
      const port = devtoolsPort(dir);
      if (port !== null) return port;
    }
    await sleep(5);
  }
  return null;
};

interface Gate {
  url: string;
  requested: () => Promise<void>;
  release: () => void;
  close: () => Promise<void>;
}

const GATE_MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json'
};

// One-shot HTTP gate serving the real dist tree itself: the first request
// records arrival — at that point the held check's browser is provably up —
// and every response stays unwritten until release(). mode 'hold-kill'
// destroys the held sockets on release instead of answering, producing a
// navigation failure while the private browser's DevToolsActivePort is
// still observable.
const gateServer = async (distDir: string, mode: 'hold' | 'hold-kill'): Promise<Gate> => {
  let releaseFn: () => void = () => {};
  const releasePromise = new Promise<void>((resolvePromise) => { releaseFn = resolvePromise; });
  let requestedFn: () => void = () => {};
  const requestedPromise = new Promise<void>((resolvePromise) => { requestedFn = resolvePromise; });
  const pending: ServerResponse[] = [];
  const server: Server = createServer((req, res) => {
    requestedFn();
    pending.push(res);
    void releasePromise.then(() => {
      if (mode === 'hold-kill') {
        req.socket.destroy();
        res.socket?.destroy();
        return;
      }
      const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
      const file = resolve(distDir, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
      if (!file.startsWith(resolve(distDir) + sep) || !existsSync(file)) {
        res.writeHead(404);
        res.end('not found');
        return;
      }
      res.writeHead(200, { 'content-type': GATE_MIME[extname(file).toLowerCase()] ?? 'application/octet-stream' });
      res.end(readFileSync(file));
    });
  });
  await new Promise<void>((resolvePromise) => server.listen(0, '127.0.0.1', resolvePromise));
  const port = (server.address() as AddressInfo).port;
  return {
    url: 'http://127.0.0.1:' + port + '/',
    requested: () => requestedPromise,
    release: releaseFn,
    close: () => new Promise((done) => {
      for (const res of pending) res.destroy();
      server.close(() => done());
    })
  };
};

interface Bystander {
  runtimeDir: string;
  port: number;
  stop: () => Promise<void>;
}

// A real `blepsis launch` in a private BLEPSIS_RUNTIME_DIR: the browser an
// unscoped `blepsis quit` in the check's process would kill. Binary is the
// pinned Chromium via CDP_BROWSER_BINARY so no PATH Chrome is needed.
const launchBystander = async (): Promise<Bystander> => {
  const runtimeDir = mkdtempSync(join(tmpdir(), 'bystander-runtime-'));
  const env = { ...process.env, BLEPSIS_RUNTIME_DIR: runtimeDir, CDP_BROWSER_BINARY: chromium.executablePath() };
  delete env.CHROME_PATH;
  const proc = Bun.spawn({ cmd: ['blepsis', 'launch'], env, stdout: 'pipe', stderr: 'pipe' });
  const stdout = await new Response(proc.stdout).text();
  const stderr = await new Response(proc.stderr).text();
  const code = await proc.exited;
  const port = /DevTools port: (\d+)/.exec(stdout)?.[1];
  if (code !== 0 || port === undefined) {
    rmSync(runtimeDir, { recursive: true, force: true });
    throw new Error('bystander blepsis launch failed: ' + stdout + ' ' + stderr);
  }
  expect(await browserAlive(Number(port)), 'bystander browser answering').toBe(true);
  return {
    runtimeDir,
    port: Number(port),
    stop: async () => {
      const quit = Bun.spawn({ cmd: ['blepsis', 'quit'], env, stdout: 'pipe', stderr: 'pipe' });
      await quit.exited;
      rmSync(runtimeDir, { recursive: true, force: true });
    }
  };
};

// An executable that reports a sentinel version and appends every invocation
// to a marker file, then execs the real pinned Chromium. Set as
// CDP_BROWSER_BINARY/CHROME_PATH or as google-chrome-stable on a PATH shim
// dir to observe which binary each launch picked. The --version sleep keeps
// the launched browser's DevToolsActivePort observable long enough to read.
const writeBrowserShim = (path: string, marker: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path,
    '#!/bin/sh\n'
    + 'printf "%s %s\\n" "$0" "$1" >> "' + marker + '"\n'
    + 'if [ "$1" = "--version" ]; then sleep 0.3; printf "WrapperChrome 999.0.0.0\\n"; exit 0; fi\n'
    + 'exec "' + chromium.executablePath() + '" "$@"\n',
    { mode: 0o755 });
};

// A shim whose --version sleeps — keeping the launched browser's
// DevToolsActivePort observable — then fails; other invocations exec the
// real pinned Chromium.
const writeFailingVersionShim = (path: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path,
    '#!/bin/sh\n'
    + 'if [ "$1" = "--version" ]; then sleep 0.3; echo "no version" >&2; exit 2; fi\n'
    + 'exec "' + chromium.executablePath() + '" "$@"\n',
    { mode: 0o755 });
};

const withEnv = async <T>(patch: Record<string, string | undefined>, run: () => Promise<T>): Promise<T> => {
  const before: Record<string, string | undefined> = {};
  for (const key of Object.keys(patch)) {
    before[key] = process.env[key];
    if (patch[key] === undefined) delete process.env[key];
    else process.env[key] = patch[key];
  }
  try {
    return await run();
  } finally {
    for (const key of Object.keys(patch)) {
      if (before[key] === undefined) delete process.env[key];
      else process.env[key] = before[key];
    }
  }
};

// A package-dir clone whose manifest declares one extra family no page text
// uses: assertSiteFonts must refuse with CHAIN_FONT_REFUSED naming it.
const packageDirWithUnusedFont = (packageDir: string, scratch: string): string => {
  const clone = join(scratch, 'unused-font-package');
  cpSync(packageDir, clone, { recursive: true });
  const manifestPath = join(clone, 'manifest.json');
  const manifest = readJson<{ fonts: Array<{ family: string; role: string; licence: string; licence_path: string; files: Array<{ path: string; sha256: string; weight: number; style: string; first_screen: boolean }> }> }>(manifestPath);
  const source = manifest.fonts[0].files[0];
  const facePath = join(clone, 'fonts', 'unusedsans-latin-700-normal.woff2');
  writeFileSync(facePath, readFileSync(join(clone, source.path)));
  manifest.fonts.push({
    family: 'Unused Sans',
    role: 'body',
    licence: 'OFL-1.1',
    licence_path: 'fonts/OFL.txt',
    files: [{ path: 'fonts/unusedsans-latin-700-normal.woff2', sha256: sha(readFileSync(facePath)), weight: 700, style: 'normal', first_screen: true }]
  });
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  return clone;
};

const servedDist = async (fixture: FontFixtureSite): Promise<{ url: string; close: () => Promise<void> }> => {
  const dist = join(fixture.siteRoot, '07-build', 'dist');
  const server = await serveStatic(dist, null);
  return { url: server.origin + '/', close: server.close };
};

describe('private browser boundary', () => {
  test('a held font check and a finished font check both deliver their own verdict', async () => {
    const scratch = mkdtempSync(join(tmpdir(), 'overlap-'));
    try {
      const dist = join(healthy.siteRoot, '07-build', 'dist');
      const served = await servedDist(healthy);
      const gate = await gateServer(dist, 'hold');
      const capture = new RuntimeCapture();
      try {
        capture.attach();
        // B held on the gate while A accepts; both finish with a verdict.
        const heldB = assertSiteFonts({ siteId: SITE_ID, packageDir: healthy.packageDir, pageUrls: [gate.url] });
        await gate.requested();
        await assertSiteFonts({ siteId: SITE_ID, packageDir: healthy.packageDir, pageUrls: [served.url] });
        gate.release();
        await heldB;
      } finally {
        capture.detach();
        await gate.close();
        await served.close();
      }

      // The held accepting check also outlives a refusing check.
      const refusePkg = packageDirWithUnusedFont(healthy.packageDir, scratch);
      const served2 = await servedDist(healthy);
      const gate2 = await gateServer(dist, 'hold');
      const capture2 = new RuntimeCapture();
      try {
        capture2.attach();
        const held = assertSiteFonts({ siteId: SITE_ID, packageDir: healthy.packageDir, pageUrls: [gate2.url] });
        await gate2.requested();
        await expect(assertSiteFonts({ siteId: SITE_ID, packageDir: refusePkg, pageUrls: [served2.url] }))
          .rejects.toThrow('CHAIN_FONT_REFUSED');
        gate2.release();
        await held;
      } finally {
        capture2.detach();
        await gate2.close();
        await served2.close();
      }
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }, 240_000);

  test('a CDP connection lost before opening a page refuses with CHAIN_FONT_REFUSED', async () => {
    const served: Awaited<ReturnType<typeof servedDist>> = await servedDist(healthy);
    const connect: typeof chromium.connectOverCDP = chromium.connectOverCDP.bind(chromium);
    const disconnected = spyOn(chromium, 'connectOverCDP').mockImplementation(async (endpoint): Promise<Browser> => {
      const browser: Browser = await connect(endpoint);
      await browser.close();
      return browser;
    });
    try {
      await expect(assertSiteFonts({ siteId: SITE_ID, packageDir: healthy.packageDir, pageUrls: [served.url] }))
        .rejects.toThrow('CHAIN_FONT_REFUSED ' + SITE_ID + ' ' + served.url + ': browser navigation failed:');
    } finally {
      disconnected.mockRestore();
      await served.close();
    }
  }, 60_000);

  test('a bystander browser in the check process runtime survives a font check and a version read', async () => {
    const bystander = await launchBystander();
    try {
      const served = await servedDist(healthy);
      try {
        await withEnv({ BLEPSIS_RUNTIME_DIR: bystander.runtimeDir, CHROME_PATH: undefined }, async () => {
          await assertSiteFonts({ siteId: SITE_ID, packageDir: healthy.packageDir, pageUrls: [served.url] });
          expect(await browserAlive(bystander.port), 'bystander after font check').toBe(true);
          await chromeVersion();
          expect(await browserAlive(bystander.port), 'bystander after version read').toBe(true);
        });
      } finally {
        await served.close();
      }
    } finally {
      await bystander.stop();
    }
  }, 180_000);

  test('after a font check ends its private browser and runtime are gone; the version read cleans up the same way', async () => {
    const scratch = mkdtempSync(join(tmpdir(), 'cleanup-cases-'));
    try {
      const dist = join(healthy.siteRoot, '07-build', 'dist');
      const served = await servedDist(healthy);
      const refusePkg = packageDirWithUnusedFont(healthy.packageDir, scratch);
      try {
        // Acceptance: held at the gate, observe live port + runtime, release,
        // then both are gone.
        const gate = await gateServer(dist, 'hold');
        const capture = new RuntimeCapture();
        let heldPort: number | null = null;
        try {
          capture.attach();
          const held = assertSiteFonts({ siteId: SITE_ID, packageDir: healthy.packageDir, pageUrls: [gate.url] });
          await gate.requested();
          const live = capture.liveDirs();
          expect(live.length, 'one private runtime minted').toBe(1);
          heldPort = devtoolsPort(live[0]);
          expect(heldPort, 'live private browser port').not.toBeNull();
          expect(await browserAlive(heldPort as number), 'private browser answering while held').toBe(true);
          gate.release();
          await held;
        } finally {
          capture.detach();
          await gate.close();
        }
        capture.assertAllGone();
        expect(await browserAlive(heldPort as number), 'font-check browser port closed after acceptance').toBe(false);

        // Font refusal: held at the gate, the private port is observed
        // alive while the refusal runs, then closed with its runtime.
        const refuseGate = await gateServer(dist, 'hold');
        const refuseCapture = new RuntimeCapture();
        let refusePort: number | null = null;
        try {
          refuseCapture.attach();
          const refusing = assertSiteFonts({ siteId: SITE_ID, packageDir: refusePkg, pageUrls: [refuseGate.url] });
          await refuseGate.requested();
          const refuseLive = refuseCapture.liveDirs();
          expect(refuseLive.length, 'one private runtime minted').toBe(1);
          refusePort = devtoolsPort(refuseLive[0]);
          expect(refusePort, 'private browser port observed while held').not.toBeNull();
          refuseGate.release();
          await expect(refusing).rejects.toThrow('CHAIN_FONT_REFUSED');
        } finally {
          refuseCapture.detach();
          await refuseGate.close();
        }
        refuseCapture.assertAllGone();
        expect(await browserAlive(refusePort as number), 'font-check browser port closed after a font refusal').toBe(false);

        // Launch failure: a missing CDP_BROWSER_BINARY refuses and leaves no runtime.
        const failCapture = new RuntimeCapture();
        try {
          failCapture.attach();
          await withEnv({ CDP_BROWSER_BINARY: join(scratch, 'no-such-binary'), CHROME_PATH: undefined }, async () => {
            await expect(assertSiteFonts({ siteId: SITE_ID, packageDir: healthy.packageDir, pageUrls: [served.url] }))
              .rejects.toThrow('CHAIN_FONT_REFUSED');
          });
        } finally {
          failCapture.detach();
        }
        failCapture.assertAllGone();

        // Navigation failure: the gate holds the socket while the private
        // port is polled live, then destroys it (goto's own 30 s timeout
        // would settle the check first); the port is dead after the refusal.
        const killGate = await gateServer(dist, 'hold-kill');
        const navCapture = new RuntimeCapture();
        let navPort: number | null = null;
        try {
          navCapture.attach();
          const navPromise = assertSiteFonts({ siteId: SITE_ID, packageDir: healthy.packageDir, pageUrls: [killGate.url] });
          // expect().rejects spins a nested loop until the promise settles,
          // freezing this continuation; the outcome is captured manually so
          // the port poll runs while the check is still held at the gate.
          const navOutcome = navPromise.then(
            (): string => 'resolved',
            (error: unknown): unknown => error
          );
          navPort = await Promise.race([watchPort(navCapture, navPromise), sleep(20_000)]);
          expect(navPort, 'private browser port observed before the navigation refusal').not.toBeNull();
          killGate.release();
          const outcome = await navOutcome;
          expect(outcome).toBeInstanceOf(Error);
          expect((outcome as Error).message).toContain('CHAIN_FONT_REFUSED');
        } finally {
          navCapture.detach();
          await killGate.close();
        }
        navCapture.assertAllGone();
        expect(await browserAlive(navPort as number), 'font-check browser port closed after navigation refusal').toBe(false);

        // Version read: the browser is observed alive mid-read, then gone
        // with its runtime. CDP_BROWSER_BINARY points at the
        // --version-sleeping shim so the read's live-browser window stays
        // observable.
        const versionCapture = new RuntimeCapture();
        let versionPort: number | null = null;
        const versionMarker = join(scratch, 'version-launches.log');
        writeBrowserShim(join(scratch, 'version-binary'), versionMarker);
        try {
          versionCapture.attach();
          const read = withEnv({ CDP_BROWSER_BINARY: join(scratch, 'version-binary'), CHROME_PATH: undefined }, () => chromeVersion());
          versionPort = await watchPort(versionCapture, read);
          expect(versionPort, 'private browser port observed during the version read').not.toBeNull();
          expect(await read).toBe('999.0.0.0');
        } finally {
          versionCapture.detach();
        }
        versionCapture.assertAllGone();
        expect(await browserAlive(versionPort as number), 'version-read browser port closed after the read').toBe(false);

        // Version read, launch failure: a missing binary refuses with
        // CHAIN_VERSION_DISCOVERY and leaves no runtime.
        const versionLaunchFailCapture = new RuntimeCapture();
        try {
          versionLaunchFailCapture.attach();
          await withEnv({ CDP_BROWSER_BINARY: join(scratch, 'no-such-version-binary'), CHROME_PATH: undefined }, async () => {
            await expect(chromeVersion()).rejects.toThrow('CHAIN_VERSION_DISCOVERY');
          });
        } finally {
          versionLaunchFailCapture.detach();
        }
        versionLaunchFailCapture.assertAllGone();

        // Version read, post-launch read failure: the browser is observed
        // alive while the failing --version runs, then gone with its runtime.
        const versionReadFailCapture = new RuntimeCapture();
        let failReadPort: number | null = null;
        writeFailingVersionShim(join(scratch, 'version-fail-binary'));
        try {
          versionReadFailCapture.attach();
          const failingRead = withEnv({ CDP_BROWSER_BINARY: join(scratch, 'version-fail-binary'), CHROME_PATH: undefined }, () => chromeVersion());
          failReadPort = await watchPort(versionReadFailCapture, failingRead);
          expect(failReadPort, 'private browser port observed during the failing version read').not.toBeNull();
          await expect(failingRead).rejects.toThrow('CHAIN_VERSION_DISCOVERY');
        } finally {
          versionReadFailCapture.detach();
        }
        versionReadFailCapture.assertAllGone();
        expect(await browserAlive(failReadPort as number), 'version-read browser port closed after a failed --version').toBe(false);
      } finally {
        await served.close();
      }
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }, 240_000);

  test('the private launch picks CDP_BROWSER_BINARY, then CHROME_PATH, then the pinned Chromium — never PATH — and chromeVersion is its --version', async () => {
    const scratch = mkdtempSync(join(tmpdir(), 'binary-pick-'));
    const marker = join(scratch, 'launches.log');
    const wrapper = join(scratch, 'chrome-wrapper');
    const second = join(scratch, 'chrome-path-binary');
    const shimDir = join(scratch, 'bin');
    try {
      writeBrowserShim(wrapper, marker);
      writeBrowserShim(second, marker);
      writeBrowserShim(join(shimDir, 'google-chrome-stable'), marker);
      const served = await servedDist(healthy);
      try {
        const runFontCheck = (): Promise<void> => assertSiteFonts({ siteId: SITE_ID, packageDir: healthy.packageDir, pageUrls: [served.url] });
        // CDP_BROWSER_BINARY wins over CHROME_PATH for both callers.
        await withEnv({ CDP_BROWSER_BINARY: wrapper, CHROME_PATH: second }, async () => {
          await runFontCheck();
          expect(readFileSync(marker, 'utf8'), 'font check launched CDP_BROWSER_BINARY').toContain(wrapper);
          expect(readFileSync(marker, 'utf8'), 'font check did not launch CHROME_PATH').not.toContain(second);
          expect(await chromeVersion()).toBe('999.0.0.0');
        });
        rmSync(marker);
        // CHROME_PATH wins over PATH shims and the pinned fallback.
        await withEnv({ CDP_BROWSER_BINARY: undefined, CHROME_PATH: second, PATH: shimDir + ':' + process.env.PATH }, async () => {
          await runFontCheck();
          expect(readFileSync(marker, 'utf8'), 'font check launched CHROME_PATH').toContain(second);
          expect(await chromeVersion()).toBe('999.0.0.0');
        });
        rmSync(marker);
        // Neither variable: the pinned Chromium launches; a PATH
        // google-chrome-stable shim stays untouched and its sentinel never
        // reaches the recorded version.
        await withEnv({ CDP_BROWSER_BINARY: undefined, CHROME_PATH: undefined, PATH: shimDir + ':' + process.env.PATH }, async () => {
          await runFontCheck();
          expect(existsSync(marker), 'no PATH browser was launched by the font check').toBe(false);
          const recorded = await chromeVersion();
          const pinnedOut = Bun.spawnSync({ cmd: [chromium.executablePath(), '--version'], stdout: 'pipe' }).stdout.toString();
          const expected = /([\d.]+)/.exec(pinnedOut)?.[1];
          expect(recorded, 'recorded version is the pinned Chromium --version').toBe(expected);
          expect(recorded, 'recorded version is not the PATH shim sentinel').not.toBe('999.0.0.0');
          expect(existsSync(marker), 'no PATH browser was launched by the version read').toBe(false);
        });
      } finally {
        await served.close();
      }
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }, 240_000);
});

describe('kept refusals', () => {
  test('a lighthouse user agent on another Chromium major refuses with CHAIN_CHROMIUM_MISMATCH', async () => {
    const pinned = (await installedChromium()).browserVersion;
    const wrongMajor = String(Number(pinned.split('.')[0]) + 1);
    const recorded = {
      pages: [{ path: '/', scores: { performance: 1, seo: 1, accessibility: 1, best_practices: 1 }, user_agent: 'Mozilla/5.0 HeadlessChrome/' + wrongMajor + '.0.0.0' }]
    } as unknown as LighthouseRecordedOutput;
    expect(() => assertLighthouseChromium(recorded, pinned)).toThrow('CHAIN_CHROMIUM_MISMATCH');
    expect(() => assertLighthouseChromium(recorded, wrongMajor + '.0.0.0')).not.toThrow();
  });
});
