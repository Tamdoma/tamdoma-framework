import { describe, expect, spyOn, test, type Mock } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { createServer, type AddressInfo, type Server } from 'node:net';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import path from 'path';
import { ASTRO_BASELINE, EMDASH_BASELINE } from '../../kit/astro-baseline.mjs';
import { LOCAL_EMDASH_START_DEADLINE_MS, startLocalEmDash, type LocalEmDash } from '../../kit/emdash/local-dev';

const SKILL_ROOT = path.resolve(import.meta.dir, '..', '..');
const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..');

const PATTERN_PACKAGE_PATH = path.join(
  SKILL_ROOT,
  'kit',
  'emdash',
  'pattern-package.emdash.json',
);
const WRANGLER_PIN_PATH = path.join(
  REPO_ROOT,
  '.claude',
  'skills',
  'dev-cf-workers-deploy',
  'data',
  'wrangler-emdash-version.txt',
);

const EXPECTED_KEYS = [
  'emdash',
  'emdashCloudflare',
  'astroCloudflare',
  'astroReact',
  'react',
  'reactDom',
  'wrangler',
  'tailwindcss',
  'tailwindcssVite',
] as const;

const patternPackage = JSON.parse(readFileSync(PATTERN_PACKAGE_PATH, 'utf8'));
const wranglerPin = readFileSync(WRANGLER_PIN_PATH, 'utf8').trim();

describe('EMDASH_BASELINE', () => {
  
  // production-compare criterion 4: tailwind joins the emdash baseline at
  // the astro baseline versions, so converted sites compile utility css.
  test('tailwind pins equal the astro baseline versions', () => {
    expect(EMDASH_BASELINE.tailwindcss).toBe(ASTRO_BASELINE.tailwindcss);
    expect(EMDASH_BASELINE.tailwindcssVite).toBe(ASTRO_BASELINE.tailwindcssVite);
  });

  
  
  test('wrangler pin equals the dev-cf-workers-deploy pin file', () => {
    expect(EMDASH_BASELINE.wrangler).toBe(wranglerPin);
  });
});

describe('pattern-package.emdash.json', () => {
  test('dependency block holds exactly the emdash set at baseline versions', () => {
    expect(patternPackage.dependencies).toEqual({
      astro: ASTRO_BASELINE.astro,
      emdash: EMDASH_BASELINE.emdash,
      '@emdash-cms/cloudflare': EMDASH_BASELINE.emdashCloudflare,
      '@astrojs/cloudflare': EMDASH_BASELINE.astroCloudflare,
      '@astrojs/react': EMDASH_BASELINE.astroReact,
      react: EMDASH_BASELINE.react,
      'react-dom': EMDASH_BASELINE.reactDom,
      tailwindcss: EMDASH_BASELINE.tailwindcss,
      '@tailwindcss/vite': EMDASH_BASELINE.tailwindcssVite,
    });
  });

  test('devDependencies holds exactly wrangler at the baseline version', () => {
    expect(patternPackage.devDependencies).toEqual({
      wrangler: EMDASH_BASELINE.wrangler,
    });
  });
});

test('local start waits for its delayed child lock instead of accepting an old listener', async () => {
  const root: string = mkdtempSync(path.join(tmpdir(), 'emdash-ready-'));
  const originalPath: string = process.env.PATH!;
  const server: Server = createServer((socket): void => { socket.end(); });
  const children: ReturnType<typeof Bun.spawn>[] = [];
  const launch: typeof Bun.spawn = Bun.spawn.bind(Bun);
  const spawnMock: Mock<typeof Bun.spawn> = spyOn(Bun, 'spawn').mockImplementation(((...args: Parameters<typeof Bun.spawn>): ReturnType<typeof Bun.spawn> => {
    const child: ReturnType<typeof Bun.spawn> = launch(...args);
    children.push(child);
    return child;
  }) as typeof Bun.spawn);
  const childSource: string = `
    import { readFileSync, writeFileSync } from "node:fs";
    import { join } from "node:path";
    const pidPath = join(process.cwd(), ".astro", "probe.pid");
    if (process.argv.includes("stop")) {
      try { process.kill(-Number(readFileSync(pidPath, "utf8")), "SIGKILL"); }
      catch (error) { if (error.code !== "ESRCH") throw error; }
    } else {
      if (process.env.ASTRO_DEV_BACKGROUND !== "1") throw new Error("cold start must bypass the 30s launcher");
      writeFileSync(pidPath, String(process.pid));
      const port = Number(process.argv[process.argv.indexOf("--port") + 1]);
      const lockPath = join(process.cwd(), ".astro", "dev.json");
      writeFileSync(lockPath, JSON.stringify({ pid: process.ppid, port }));
      setTimeout(() => writeFileSync(lockPath, JSON.stringify({ pid: process.pid, port })), 250);
      setInterval(() => {}, 1000);
    }
  `;
  try {
    writeFileSync(path.join(root, 'bunx'), `#!/bin/sh\nexec bun --eval '${childSource}' "$@"\n`, { mode: 0o755 });
    process.env.PATH = root + path.delimiter + originalPath;
    await new Promise<void>((resolve, reject): void => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const { port }: AddressInfo = server.address() as AddressInfo;
    expect(LOCAL_EMDASH_START_DEADLINE_MS).toBeGreaterThan(30_000);
    // K1 escape: this case drives the launcher with a bunx substitute and a
    // port-0 socket, never the real toolchain; the refusal flag is scoped off
    // for the call and restored right after.
    process.env.TAMDOMA_REFUSE_BUILD_BOOT_BROWSER = '0';
    let local: LocalEmDash;
    try {
      local = await startLocalEmDash({ projectPath: root, port, localId: 'readiness-probe', deadlineMs: 2000 });
    } finally {
      process.env.TAMDOMA_REFUSE_BUILD_BOOT_BROWSER = '1';
    }
    const lock: { pid: number; port: number } = JSON.parse(readFileSync(path.join(root, '.astro', 'dev.json'), 'utf8'));
    expect(local.origin).toBe(`http://127.0.0.1:${port}`);
    expect(lock.pid).toBe(children[0].pid);
    expect(lock.port).toBe(port);
    await local.stop();
    expect(existsSync(path.join(root, '.emdash', 'wrangler.local.jsonc'))).toBe(false);
  } finally {
    process.env.PATH = originalPath;
    spawnMock.mockRestore();
    for (const child of children) {
      child.kill('SIGKILL');
      await child.exited;
    }
    await new Promise<void>((resolve): void => { server.close(() => resolve()); });
    rmSync(root, { recursive: true, force: true });
  }
});

test('the local runner loads under Node without a Bun-only top-level dependency', () => {
  const root: string = mkdtempSync(path.join(tmpdir(), 'emdash-node-'));
  const entry: string = path.join(root, 'local-dev.mts');
  try {
    writeFileSync(entry, readFileSync(path.join(SKILL_ROOT, 'kit', 'emdash', 'local-dev.ts')));
    const result: SpawnSyncReturns<string> = spawnSync('node', [
      '--input-type=module', '-e', 'await import(process.argv[1]);', pathToFileURL(entry).href,
    ], { encoding: 'utf8', timeout: 1000 });
    expect(result.status, result.stderr).toBe(0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
