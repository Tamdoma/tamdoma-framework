import { test } from 'bun:test';

// The limits chain-timeout.test.ts probes. The chain test and its probe both
// read the value here, so a probe cannot stall against a limit its chain
// test no longer uses.
export const SITE_NAV_ROUTES_LIMIT_MS: number = 12_000;
// Three times the slowest passing land run under host load (11.1 s).
export const RECORDED_REPLAY_LIMIT_MS: number = 34_000;

export const chainTest = (
  file: string,
  name: string,
  run: () => Promise<void>,
  limitMs: number
): void => {
  const worker: string = file + ':' + name;
  test(name, async () => {
    if (process.env.CHAIN_TEST_WORKER === worker) {
      await run();
    } else {
      const proc: Bun.SyncSubprocess = Bun.spawnSync({
        cmd: [
          'timeout', '--signal=KILL', String(limitMs / 1_000) + 's',
          process.execPath, 'test', '--isolate', file,
          '-t', name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'
        ],
        env: { ...process.env, CHAIN_TEST_WORKER: worker },
        stdout: 'pipe',
        stderr: 'pipe'
      });
      if (proc.exitCode !== 0) {
        throw new Error('CHAIN_TEST_FAILED: ' + name + ' exit ' + proc.exitCode + '\n'
          + new TextDecoder().decode(proc.stdout) + new TextDecoder().decode(proc.stderr));
      }
    }
  }, limitMs + 1_000);
};
