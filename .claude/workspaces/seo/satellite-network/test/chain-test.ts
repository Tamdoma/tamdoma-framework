import { test } from 'bun:test';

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
