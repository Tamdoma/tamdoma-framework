#!/usr/bin/env bun

import { runSpawn, runSpawnSync } from '../../child-process';

// The tree kill cannot be issued from the synchronous caller. `spawnSync`'s own timeout kills the
// direct `bash` only, and once bash dies its bun/node grandchildren reparent, so a later
// `taskkill /T` on the bash pid finds nothing to walk. This runner exists to hold the child open
// while an asynchronous clock watches it: at the cutoff the whole tree is killed WHILE THE PARENT
// IS STILL ALIVE, which is the only moment the tree is still addressable.

export interface EnvironmentalProbeReading {
  outcome: 'passed' | 'failed' | 'unterminated';
  exitStatus: number | null;
  durationSeconds: number;
  cutoffSeconds: number;
}

export function renderEnvironmentalProbeReading(reading: EnvironmentalProbeReading): string {
  return JSON.stringify(reading);
}

function killProcessTree(pid: number): void {
  if (process.platform === 'win32') {
    runSpawnSync('taskkill', ['/T', '/F', '/PID', String(pid)], { stdio: 'ignore' });
    return;
  }
  process.kill(-pid, 'SIGKILL');
}

// The check's own output is not collected: the executor already captured it as the block's evidence,
// and an ignored stdio cannot fill a pipe buffer and wedge the very probe that proves wedging.
export async function runEnvironmentalProbe(
  failingCheck: string,
  originRoot: string,
  cutoffSeconds: number
): Promise<EnvironmentalProbeReading> {
  const startedAtMs = Date.now();
  const child = runSpawn('bash', ['-c', failingCheck], {
    cwd: originRoot,
    stdio: 'ignore',
    detached: process.platform !== 'win32'
  });
  const elapsedSeconds = (): number => (Date.now() - startedAtMs) / 1000;
  return await new Promise<EnvironmentalProbeReading>((resolve, reject) => {
    const cutoffTimer = setTimeout(() => {
      if (child.pid !== undefined) killProcessTree(child.pid);
      resolve({
        outcome: 'unterminated',
        exitStatus: null,
        durationSeconds: elapsedSeconds(),
        cutoffSeconds
      });
    }, cutoffSeconds * 1000);
    child.on('error', (error: Error) => {
      clearTimeout(cutoffTimer);
      reject(error);
    });
    child.on('exit', (code: number | null) => {
      clearTimeout(cutoffTimer);
      resolve({
        outcome: code === 0 ? 'passed' : 'failed',
        exitStatus: code,
        durationSeconds: elapsedSeconds(),
        cutoffSeconds
      });
    });
  });
}

if (import.meta.main) {
  const [cutoffSeconds, originRoot, failingCheck] = process.argv.slice(2);
  if (failingCheck === undefined) {
    throw new Error('Usage: environmental-probe-runner.ts <cutoff-seconds> <origin-root> <failing-check>');
  }
  const reading = await runEnvironmentalProbe(failingCheck, originRoot, Number(cutoffSeconds));
  console.log(renderEnvironmentalProbeReading(reading));
  // The verdict is the stdout line, never the exit status: a nonzero runner exit must stay reserved
  // for the probe machinery itself failing, which the caller refuses on instead of interpreting.
  process.exit(0);
}
