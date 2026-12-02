/**
 * satellite-replay-fetch-trap preload test
 *
 * Proves done-criterion 1 of trap-armed-evidence: with SATELLITE_REPLAY_TRAP_LOG
 * set, a bun process started with the trap preload (BUN_OPTIONS=--preload=<trap>,
 * the production arming path) finds the {"event":"armed",...} line already in the
 * log when its own script first reads it, including a child bun process it starts;
 * the line survives an immediate crash; hit lines keep {url, at} with no event key;
 * unset variable writes nothing and does not throw; a process started without the
 * preload writes nothing. Headless bun processes only, scratch logs, no network.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';

const repoRoot = path.resolve(import.meta.dir, '..', '..', '..');
const PRELOAD = path.join(repoRoot, '.claude', 'workflow', 'scripts', 'lib', 'satellite-replay-fetch-trap.ts');
const PRELOAD_FLAG = '--preload=' + PRELOAD;

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const p of cleanupPaths) fs.rmSync(p, { recursive: true, force: true });
});

function scratch(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trap-preload-'));
  cleanupPaths.push(dir);
  return dir;
}

function spawnBun(argv: string[], env: Record<string, string | undefined>): { code: number; stdout: string; stderr: string } {
  const clean: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (key === 'BUN_OPTIONS' || key === 'SATELLITE_REPLAY_TRAP_LOG') continue;
    if (value !== undefined) clean[key] = value;
  }
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete clean[key];
    else clean[key] = value;
  }
  const run = Bun.spawnSync({ cmd: ['bun', ...argv], env: clean, stdout: 'pipe', stderr: 'pipe' });
  return { code: run.exitCode ?? -1, stdout: run.stdout.toString(), stderr: run.stderr.toString() };
}

function logLines(logPath: string): Record<string, unknown>[] {
  return fs
    .readFileSync(logPath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

test('parent reads one armed line at first read; its child bun process reads two at its first read', () => {
  const dir = scratch();
  const log = path.join(dir, 'trap.log');
  const script = path.join(dir, 'parent.ts');
  // The parent's very first log read is the first line of its own script, so
  // the count proves the armed line landed before user code ran. The child is
  // spawned with the inherited environment only; its first read must already
  // hold two armed lines: the parent's and its own preload load.
  fs.writeFileSync(script, [
    'import * as fs from "node:fs";',
    'const log = process.env.SATELLITE_REPLAY_TRAP_LOG as string;',
    'console.log("parent-first:" + fs.readFileSync(log, "utf8").trim().split("\\n").length);',
    'const child = Bun.spawnSync({ cmd: ["bun", "-e", "console.log(\\"child-first:\\" + require(\\"fs\\").readFileSync(process.env.SATELLITE_REPLAY_TRAP_LOG, \\"utf8\\").trim().split(\\"\\\\n\\").length)"], stdout: "pipe" });',
    'console.log(child.stdout.toString().trim());',
  ].join('\n') + '\n');
  const run = spawnBun([script], { BUN_OPTIONS: PRELOAD_FLAG, SATELLITE_REPLAY_TRAP_LOG: log });
  expect(run.stderr).toBe('');
  expect(run.code).toBe(0);
  expect(run.stdout).toContain('parent-first:1');
  expect(run.stdout).toContain('child-first:2');
  const lines = logLines(log);
  expect(lines.length).toBe(2);
  for (const line of lines) {
    expect(line.event).toBe('armed');
    expect(typeof line.at).toBe('string');
    expect('url' in line).toBe(false);
  }
});

test('a process that crashes immediately still leaves the armed line', () => {
  const dir = scratch();
  const log = path.join(dir, 'trap.log');
  const run = spawnBun(['-e', 'throw new Error("crash at first line")'], {
    BUN_OPTIONS: PRELOAD_FLAG,
    SATELLITE_REPLAY_TRAP_LOG: log,
  });
  expect(run.code).not.toBe(0);
  const lines = logLines(log);
  expect(lines.length).toBe(1);
  expect(lines[0].event).toBe('armed');
});

test('a trap hit keeps {url, at} with no event key beside the armed line', () => {
  const dir = scratch();
  const log = path.join(dir, 'trap.log');
  const code = 'try { await fetch("https://api.anthropic.com/v1/x"); } catch { console.log("threw"); }';
  const run = spawnBun(['-e', code], { BUN_OPTIONS: PRELOAD_FLAG, SATELLITE_REPLAY_TRAP_LOG: log });
  expect(run.stdout).toContain('threw');
  const lines = logLines(log);
  expect(lines.length).toBe(2);
  expect(lines[0].event).toBe('armed');
  const hit = lines[1];
  expect(hit.url).toBe('https://api.anthropic.com/v1/x');
  expect(typeof hit.at).toBe('string');
  expect('event' in hit).toBe(false);
});

test('preload loads without throwing and writes nothing when SATELLITE_REPLAY_TRAP_LOG is unset', () => {
  const dir = scratch();
  const run = spawnBun(['-e', 'console.log("ok")'], { BUN_OPTIONS: PRELOAD_FLAG });
  expect(run.stdout).toContain('ok');
  expect(run.code).toBe(0);
  expect(fs.readdirSync(dir)).toEqual([]);
});

test('a process started without the preload writes nothing', () => {
  const dir = scratch();
  const log = path.join(dir, 'trap.log');
  const run = spawnBun(['-e', 'console.log("ok")'], { SATELLITE_REPLAY_TRAP_LOG: log });
  expect(run.stdout).toContain('ok');
  expect(fs.existsSync(log)).toBe(false);
});
