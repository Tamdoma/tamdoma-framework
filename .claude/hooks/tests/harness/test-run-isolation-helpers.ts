import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';

// Shared child-runner helpers for the test-run-isolation proofs. Every child
// `bun test` runs at the checkout root over scratch files outside the
// checkout, so the run loads the real bunfig preload — the real boundary the
// re-exec and the git ceiling live at.

export const CHECKOUT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');

export interface ScratchDir {
  readonly dir: string;
  write(name: string, contents: string): string;
  cleanup(): void;
}

export function makeScratch(prefix: string): ScratchDir {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  return {
    dir,
    write(name: string, contents: string): string {
      const file = path.join(dir, name);
      fs.writeFileSync(file, contents);
      return file;
    },
    cleanup(): void {
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

export interface ChildRun {
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly output: string;
  readonly error: Error | undefined;
}

// A plain `bun test` at the checkout root, the shape seats type. Arguments are
// passed unchanged; the preload decides whether the run re-executes. The
// child never gets CLAUDECODE: Bun prints less under it and callers parse
// the case titles out of that output.
export function runPlainBunTest(args: string[], env: Record<string, string>, timeoutMs: number): ChildRun {
  const childEnv: Record<string, string | undefined> = { ...process.env, ...env };
  delete childEnv.CLAUDECODE;
  const res: SpawnSyncReturns<string> = spawnSync(process.execPath, ['test', ...args], {
    cwd: CHECKOUT_ROOT,
    env: childEnv,
    encoding: 'utf8',
    timeout: timeoutMs,
  });
  return {
    status: res.status,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
    output: (res.stdout ?? '') + (res.stderr ?? ''),
    error: res.error,
  };
}

// Processes whose /proc cmdline satisfies the predicate, as [pid, argv]. A
// process that exits between listing and reading is skipped.
export function scanProcesses(match: (argv: string[], pid: number) => boolean): Array<{ pid: number; argv: string[] }> {
  const out: Array<{ pid: number; argv: string[] }> = [];
  for (const entry of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(entry)) continue;
    let raw: string;
    try {
      raw = fs.readFileSync(path.join('/proc', entry, 'cmdline'), 'utf8');
    } catch {
      continue;
    }
    const argv = raw.split('\0').filter((part) => part.length > 0);
    if (argv.length > 0 && match(argv, Number(entry))) out.push({ pid: Number(entry), argv });
  }
  return out;
}

// True when the argv belongs to a `bun test` process whose arguments reference
// one of the given needles (scratch file paths or dirs).
export function isTestRunnerFor(argv: string[], needles: string[]): boolean {
  if (!argv.some((arg) => arg.endsWith('bun') || arg === 'bun' || arg.includes('/bun'))) return false;
  if (!argv.includes('test') && !argv.includes('--test-worker')) return false;
  return needles.some((needle) => argv.some((arg) => arg.includes(needle)));
}
