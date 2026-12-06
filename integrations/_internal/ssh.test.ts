import { describe, expect, test } from 'bun:test';
import { RETRY_BACKOFF_MS, sshExec, type SshExecDeps } from './ssh';

interface ScriptedProcess {
  stdout: ReadableStream<Uint8Array> | null;
  stderr: ReadableStream<Uint8Array> | null;
  exited: Promise<number>;
  kill: () => void;
}

interface ScriptedExit {
  stdout: string;
  stderr: string;
  exitCode: number;
  waitForKill?: boolean;
}

const baseOptions = {
  host: 'seo-vps',
  user: 'crawlbot',
  keyPath: 'C:/keys/id_ed25519',
  command: 'whoami'
};

function textStream(value: string): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(value));
      controller.close();
    }
  });
}

function makeProcess(script: ScriptedExit, killCalls: number[]): ScriptedProcess {
  let resolveExit: ((exitCode: number) => void) | null = null;
  const exited = script.waitForKill
    ? new Promise<number>((resolve) => {
        resolveExit = resolve;
      })
    : Promise.resolve(script.exitCode);

  return {
    stdout: textStream(script.stdout),
    stderr: textStream(script.stderr),
    exited,
    kill: () => {
      killCalls.push(script.exitCode);
      resolveExit?.(script.exitCode);
    }
  };
}

function scriptedDeps(scripts: ScriptedExit[]): {
  deps: SshExecDeps;
  spawnCount: () => number;
  delayCalls: number[];
  killCalls: number[];
} {
  let spawnCountValue = 0;
  const delayCalls: number[] = [];
  const killCalls: number[] = [];
  return {
    deps: {
      cwd: 'D:/repo',
      spawn: () => {
        const script = scripts[spawnCountValue];
        spawnCountValue += 1;
        if (!script) {
          throw new Error('Unexpected ssh spawn');
        }
        return makeProcess(script, killCalls);
      },
      delay: async (ms) => {
        delayCalls.push(ms);
      }
    },
    spawnCount: () => spawnCountValue,
    delayCalls,
    killCalls
  };
}

describe('sshExec', () => {
  test('retries retryable transport exits and returns the recovered remote exit', async () => {
    const harness = scriptedDeps([
      { stdout: '', stderr: 'kex_exchange_identification: read: Connection reset by peer', exitCode: 255 },
      { stdout: '', stderr: 'kex_exchange_identification: read: Connection reset by peer', exitCode: 255 },
      { stdout: 'connected', stderr: '', exitCode: 0 }
    ]);

    const outcome = await sshExec(baseOptions, harness.deps);

    expect(harness.spawnCount()).toBe(3);
    expect(harness.delayCalls).toEqual([...RETRY_BACKOFF_MS]);
    expect(outcome).toEqual({ kind: 'remote-exit', stdout: 'connected', stderr: '', exitCode: 0 });
  });

  test('returns transport-error after persistent retryable failures', async () => {
    const harness = scriptedDeps([
      { stdout: '', stderr: 'kex_exchange_identification: read: Connection reset by peer', exitCode: 255 },
      { stdout: '', stderr: 'kex_exchange_identification: read: Connection reset by peer', exitCode: 255 },
      { stdout: '', stderr: 'kex_exchange_identification: read: Connection reset by peer', exitCode: 255 }
    ]);

    const outcome = await sshExec(baseOptions, harness.deps);

    expect(harness.spawnCount()).toBe(3);
    expect(outcome).toMatchObject({
      kind: 'transport-error',
      reason: 'kex_reset',
      attempts: 3,
      exitCode: 255
    });
  });

  test('does not retry non-retryable auth failures', async () => {
    const harness = scriptedDeps([{ stdout: '', stderr: 'Permission denied (publickey).', exitCode: 255 }]);

    const outcome = await sshExec(baseOptions, harness.deps);

    expect(harness.spawnCount()).toBe(1);
    expect(harness.delayCalls).toEqual([]);
    expect(outcome).toEqual({
      kind: 'remote-exit',
      stdout: '',
      stderr: 'Permission denied (publickey).',
      exitCode: 255
    });
  });

  test('classifies timeout before retryable stderr signatures', async () => {
    const harness = scriptedDeps([
      {
        stdout: '',
        stderr: 'kex_exchange_identification: read: Connection reset by peer',
        exitCode: 143,
        waitForKill: true
      }
    ]);

    const outcome = await sshExec({ ...baseOptions, timeoutMs: 1 }, harness.deps);

    expect(harness.spawnCount()).toBe(1);
    expect(harness.delayCalls).toEqual([]);
    expect(outcome.kind).toBe('timeout');
  });

  test('bypasses retry and streams remote output to stderr while keeping it', async () => {
    const harness = scriptedDeps([
      { stdout: 'crawl progress', stderr: 'kex_exchange_identification: read: Connection reset by peer', exitCode: 255 }
    ]);
    const stderrChunks: string[] = [];
    const originalWrite = process.stderr.write.bind(process.stderr);
    process.stderr.write = ((chunk: unknown) => {
      stderrChunks.push(String(chunk));
      return true;
    }) as typeof process.stderr.write;

    let outcome: Awaited<ReturnType<typeof sshExec>>;
    try {
      outcome = await sshExec({ ...baseOptions, stream: true }, harness.deps);
    } finally {
      process.stderr.write = originalWrite;
    }

    expect(harness.spawnCount()).toBe(1);
    expect(outcome).toEqual({ kind: 'remote-exit', stdout: 'crawl progress', stderr: 'kex_exchange_identification: read: Connection reset by peer', exitCode: 255 });
    expect(stderrChunks.join('')).toContain('crawl progress');
    expect(stderrChunks.join('')).toContain('kex_exchange_identification');
  });


  test('clears each attempt timer independently', async () => {
    const harness = scriptedDeps([
      { stdout: '', stderr: 'kex_exchange_identification: read: Connection reset by peer', exitCode: 255 },
      { stdout: '', stderr: 'kex_exchange_identification: read: Connection reset by peer', exitCode: 255 },
      { stdout: 'ok', stderr: '', exitCode: 0 }
    ]);

    const outcome = await sshExec({ ...baseOptions, timeoutMs: 5 }, harness.deps);
    await Bun.sleep(10);

    expect(outcome.kind).toBe('remote-exit');
    expect(harness.spawnCount()).toBe(3);
    expect(harness.killCalls).toEqual([]);
  });
});
