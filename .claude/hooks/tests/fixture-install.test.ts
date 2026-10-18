import { afterEach, describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from '../../skills/_shared/libraries/fixture-install/index.mjs';
import { fileURLToPath } from "node:url";

interface FixtureRoot {
  root: string;
  fixtureDir: string;
  dispose(): void;
}
type CreateFixtureRoot = (sourceDir: string, options?: { installs?: string[] }) => FixtureRoot;

const createRoot: CreateFixtureRoot = createFixtureRoot;

const REPO_ROOT: string = path.resolve(path.dirname(fileURLToPath(new URL(import.meta.url))), '..', '..', '..');
const INSTALL_TIMEOUT_MS: number = 120_000;

const tempDirs: string[] = [];
const roots: FixtureRoot[] = [];

function makeSourceDir(): string {
  const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'fixture-install-src-'));
  tempDirs.push(dir);
  return dir;
}

function writeSourceProject(dir: string, devDependencies: Record<string, string>): void {
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'fixture-install-src', devDependencies }, null, 2) + '\n');
  fs.writeFileSync(path.join(dir, 'sentinel.txt'), 'sentinel-9f4c2a\n');
}

afterEach(() => {
  for (const root of roots.splice(0)) root.dispose();
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('createFixtureRoot', () => {
  test('copies the source to a fresh root outside the repo, installs, and disposes idempotently', () => {
    const src: string = makeSourceDir();
    writeSourceProject(src, { typescript: '5.9.3' });
    const fixture: FixtureRoot = createRoot(src);
    roots.push(fixture);

    expect(fixture.fixtureDir.startsWith(REPO_ROOT + path.sep)).toBe(false);
    expect(fixture.root.startsWith(REPO_ROOT + path.sep)).toBe(false);
    expect(fs.readFileSync(path.join(fixture.fixtureDir, 'bunfig.toml'), 'utf8')).toBe('[install]\nauto = "disable"\n');
    expect(fs.readFileSync(path.join(fixture.fixtureDir, 'sentinel.txt'), 'utf8')).toBe('sentinel-9f4c2a\n');
    expect(fs.existsSync(path.join(fixture.fixtureDir, 'node_modules', 'typescript', 'package.json'))).toBe(true);

    fixture.dispose();
    expect(fs.existsSync(fixture.root)).toBe(false);
    expect(() => fixture.dispose()).not.toThrow();
  }, INSTALL_TIMEOUT_MS);

  test('a copied bun.lock installs under --frozen-lockfile', () => {
    const lockDir: string = makeSourceDir();
    writeSourceProject(lockDir, { typescript: '5.9.3' });
    const gen = spawnSync('bun', ['install', '--backend=copyfile'], { cwd: lockDir, encoding: 'utf8' });
    expect(gen.status).toBe(0);
    fs.rmSync(path.join(lockDir, 'node_modules'), { recursive: true, force: true });

    const locked: FixtureRoot = createRoot(lockDir);
    roots.push(locked);
    expect(fs.existsSync(path.join(locked.fixtureDir, 'node_modules', 'typescript', 'package.json'))).toBe(true);
  }, INSTALL_TIMEOUT_MS);

  test('a lockfile that disagrees with package.json fails, naming argv and cwd', () => {
    const lockDir: string = makeSourceDir();
    writeSourceProject(lockDir, { typescript: '5.9.3' });
    const gen = spawnSync('bun', ['install', '--backend=copyfile'], { cwd: lockDir, encoding: 'utf8' });
    expect(gen.status).toBe(0);
    fs.rmSync(path.join(lockDir, 'node_modules'), { recursive: true, force: true });
    writeSourceProject(lockDir, { isnumber: '7.0.0' });

    let error: unknown;
    try {
      createRoot(lockDir);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(Error);
    const message: string = (error as Error).message;
    expect(message).toContain('--frozen-lockfile');
    expect(message).toContain(path.basename(lockDir));
  }, INSTALL_TIMEOUT_MS);

  test('a module-scope throw in a caller still disposes the root at process exit', () => {
    const src: string = makeSourceDir();
    writeSourceProject(src, { typescript: '5.9.3' });
    const tmpRoot: string = fs.mkdtempSync(path.join(os.tmpdir(), 'fixture-install-exit-'));
    tempDirs.push(tmpRoot);
    const script: string = path.join(tmpRoot, 'caller-throws.mjs');
    fs.writeFileSync(
      script,
      `import { createFixtureRoot } from ${JSON.stringify(path.resolve(path.dirname(fileURLToPath(new URL(import.meta.url))), '../../skills/_shared/libraries/fixture-install/index.mjs'))};\n` +
        `const fx = createFixtureRoot(${JSON.stringify(src)});\n` +
        `console.log('ROOT=' + fx.root);\n` +
        `throw new Error('caller died before any hook was registered');\n`,
    );

    const run = spawnSync('bun', [script], { encoding: 'utf8', env: { ...process.env, TMPDIR: tmpRoot } });
    const rootDir: string = ((run.stdout as string).match(/^ROOT=(.+)$/m) ?? [])[1] as string;
    expect(rootDir.startsWith(tmpRoot + path.sep)).toBe(true);
    expect(run.status).not.toBe(0);
    expect(String(run.stderr)).toContain('caller died before any hook was registered');
    expect(fs.existsSync(rootDir)).toBe(false);
  }, INSTALL_TIMEOUT_MS);

  test('an unresolvable dependency throws with the command argv and cwd', () => {
    const src: string = makeSourceDir();
    writeSourceProject(src, { 'definitely-not-a-real-package-tamdoma-9f4c2a': '1.0.0' });

    let error: unknown;
    try {
      createRoot(src);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(Error);
    const message: string = (error as Error).message;
    expect(message).toContain('bun install --backend=copyfile');
    expect(message).toContain(path.basename(src));
  }, INSTALL_TIMEOUT_MS);
});
