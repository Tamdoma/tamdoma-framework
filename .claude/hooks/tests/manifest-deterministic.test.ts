import { describe, test, expect, afterEach } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const HOOKS_ROOT: string = path.join(__dirname, '..');
const GENERATOR: string = path.join(HOOKS_ROOT, 'scripts', 'generate-checksums.ts');
const MANIFEST: string = path.join(HOOKS_ROOT, 'checksums.json');
const ENTRY_COUNT: number = 12;

let scratchDirs: string[] = [];

afterEach(() => {
  for (const dir of scratchDirs) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  scratchDirs = [];
});

function git(dir: string, args: string[]): { status: number; output: string } {
  const result = spawnSync('git', args, {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, GIT_EDITOR: 'true', GIT_MERGE_AUTOEDIT: 'no' }
  });
  return { status: result.status ?? 1, output: `${result.stdout}${result.stderr}` };
}

function makeRepo(): string {
  const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'manifest-deterministic-'));
  scratchDirs.push(dir);
  const must = (args: string[]): void => {
    const r = git(dir, args);
    if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.output}`);
  };
  must(['init', '-b', 'main']);
  must(['config', 'user.email', 'manifest-deterministic@example.com']);
  must(['config', 'user.name', 'manifest-deterministic']);
  must(['config', 'commit.gpgsign', 'false']);
  return dir;
}

function commitManifest(dir: string, body: string, message: string): void {
  fs.writeFileSync(path.join(dir, 'checksums.json'), body);
  const add = git(dir, ['add', 'checksums.json']);
  if (add.status !== 0) throw new Error(`git add failed: ${add.output}`);
  const commit = git(dir, ['commit', '-m', message]);
  if (commit.status !== 0) throw new Error(`git commit failed: ${commit.output}`);
}

/** Manifest bytes in the generator's exact serialization (2-space JSON, no trailing newline). */
function manifestBody(changed: Record<number, string>, timestamp: string | null): string {
  const files: Record<string, string> = {};
  for (let i = 1; i <= ENTRY_COUNT; i++) {
    files[`hook-${i}.ts`] = changed[i] ?? `base-hash-${i}`;
  }
  const data: Record<string, unknown> =
    timestamp === null
      ? { _version: '1.0.0', files }
      : { _generated: timestamp, _version: '1.0.0', files };
  return JSON.stringify(data, null, 2);
}

/** Base on main, sideA change committed on main, sideB change on a branch from base; rebase sideB onto main. */
function rebaseScenario(base: string, sideA: string, sideB: string): { status: number; file: string } {
  const dir: string = makeRepo();
  commitManifest(dir, base, 'base manifest');
  commitManifest(dir, sideA, 'side A regeneration');
  const branch = git(dir, ['checkout', '-b', 'sideB', 'HEAD~1']);
  if (branch.status !== 0) throw new Error(`git checkout -b failed: ${branch.output}`);
  commitManifest(dir, sideB, 'side B regeneration');
  const result = git(dir, ['rebase', 'main']);
  const file: string = fs.readFileSync(path.join(dir, 'checksums.json'), 'utf8');
  return { status: result.status, file };
}

function conflictHunks(file: string): string[] {
  return file.split('<<<<<<< ').slice(1).map((hunk: string) => hunk.split('>>>>>>>')[0]);
}

describe('manifest-deterministic', () => {
  test('legacy regenerations touching far-apart entries conflict only on the timestamp line', () => {
    const base: string = manifestBody({}, '2026-10-08T00:00:00.000Z');
    const sideA: string = manifestBody({ 1: 'new-hash-1' }, '2026-10-08T01:00:00.000Z');
    const sideB: string = manifestBody({ 12: 'new-hash-12' }, '2026-10-08T02:00:00.000Z');
    const { status, file } = rebaseScenario(base, sideA, sideB);
    expect(status).not.toBe(0);
    const hunks: string[] = conflictHunks(file);
    expect(hunks.length).toBe(1);
    expect(hunks[0]).toContain('_generated');
    expect(file).toContain('new-hash-12');
  });

  test('deterministic regenerations touching far-apart entries rebase cleanly', () => {
    const base: string = manifestBody({}, null);
    const sideA: string = manifestBody({ 1: 'new-hash-1' }, null);
    const sideB: string = manifestBody({ 12: 'new-hash-12' }, null);
    const { status, file } = rebaseScenario(base, sideA, sideB);
    expect(status).toBe(0);
    expect(file).not.toContain('<<<<<<<');
    expect(file).toContain('new-hash-1');
    expect(file).toContain('new-hash-12');
  });

  test('regenerations giving the same file different contents still conflict on its entry', () => {
    const base: string = manifestBody({}, null);
    const sideA: string = manifestBody({ 5: 'side-a-hash-5' }, null);
    const sideB: string = manifestBody({ 5: 'side-b-hash-5' }, null);
    const { status, file } = rebaseScenario(base, sideA, sideB);
    expect(status).not.toBe(0);
    const hunks: string[] = conflictHunks(file);
    expect(hunks.length).toBe(1);
    expect(hunks[0]).toContain('hook-5.ts');
    expect(file).not.toContain('_generated');
  });

  test('running the generator twice over unchanged hook files is byte-identical', () => {
    const firstRun = spawnSync('bun', [GENERATOR], { cwd: HOOKS_ROOT, encoding: 'utf8' });
    expect(firstRun.status).toBe(0);
    const first: Buffer = fs.readFileSync(MANIFEST);
    const secondRun = spawnSync('bun', [GENERATOR], { cwd: HOOKS_ROOT, encoding: 'utf8' });
    expect(secondRun.status).toBe(0);
    const second: Buffer = fs.readFileSync(MANIFEST);
    expect(second.equals(first)).toBe(true);
    const parsed = JSON.parse(first.toString('utf8')) as Record<string, unknown>;
    expect('_generated' in parsed).toBe(false);
    expect(parsed._version).toBe('1.0.0');
  });
});
