// In-process runner for the CLI scripts under ../scripts and _shared/scripts:
// binds the fixture repo root and spec root, captures stdio, returns the exit
// code. Replaces Bun.spawnSync(process.execPath, <script>) so a test costs the
// script's work, not a second bun process. (runner-tests D5)

import {
  resetRepoRootCache,
  setRepoRootOverride,
  TEST_SPEC_ROOT_ENV,
} from '../../_shared/libraries/repo-paths';
import { invalidateCache } from '../../../hooks/infrastructure/skill-registry';

export interface InProcessRun {
  code: number;
  stdout: string;
  stderr: string;
}

// Scripts still write through process.stdout/stderr (and a few console.*).
// Capture both channels so callers keep asserting the same text the CLI
// printed. A thrown error lands on stderr with exit code 1, matching the
// scripts' `import.meta.main` catch blocks.
export async function runMain(
  main: (args: string[]) => number | Promise<number>,
  args: string[],
  opts: { repoRoot: string; specRoot?: string; env?: Record<string, string | undefined> },
): Promise<InProcessRun> {
  const changed = new Set<string>(Object.keys(opts.env ?? {}));
  changed.add(TEST_SPEC_ROOT_ENV);
  const prevEnv: Record<string, string | undefined> = {};
  for (const name of changed) prevEnv[name] = process.env[name];
  if (opts.specRoot !== undefined) process.env[TEST_SPEC_ROOT_ENV] = opts.specRoot;
  for (const [name, value] of Object.entries(opts.env ?? {})) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  resetRepoRootCache();
  // skill-registry caches a scan of the bound root for 5s; a fixture scan
  // would otherwise leak to sibling tests in a shared-process bun run.
  invalidateCache();
  setRepoRootOverride(opts.repoRoot);

  const stdoutChunks: string[] = [];
  const stderrChunks: string[] = [];
  const stdoutWrite = process.stdout.write.bind(process.stdout);
  const stderrWrite = process.stderr.write.bind(process.stderr);
  const consoleLog = console.log;
  const consoleError = console.error;
  const consoleWarn = console.warn;
  process.stdout.write = ((chunk: unknown): boolean => {
    stdoutChunks.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: unknown): boolean => {
    stderrChunks.push(String(chunk));
    return true;
  }) as typeof process.stderr.write;
  console.log = (...values: unknown[]) => { stdoutChunks.push(values.map(String).join(' ') + '\n'); };
  console.error = (...values: unknown[]) => { stderrChunks.push(values.map(String).join(' ') + '\n'); };
  console.warn = (...values: unknown[]) => { stderrChunks.push(values.map(String).join(' ') + '\n'); };

  let code: number;
  try {
    code = await main(args);
  } catch (error) {
    stderrChunks.push((error instanceof Error ? error.message : String(error)) + '\n');
    code = 1;
  } finally {
    process.stdout.write = stdoutWrite;
    process.stderr.write = stderrWrite;
    console.log = consoleLog;
    console.error = consoleError;
    console.warn = consoleWarn;
    for (const name of changed) {
      if (prevEnv[name] === undefined) delete process.env[name];
      else process.env[name] = prevEnv[name] as string;
    }
    resetRepoRootCache();
    invalidateCache();
  }
  return { code, stdout: stdoutChunks.join(''), stderr: stderrChunks.join('') };
}
