export interface SshParams {
  host: string;
  user: string;
  keyPath: string;
}

export interface SshExecOptions extends SshParams {
  command: string;
  timeoutMs?: number;
  stream?: boolean;
  cwd?: string;
}

export type SshTransportFailureReason =
  | 'kex_reset'
  | 'connection_reset'
  | 'connection_aborted'
  | 'connection_closed'
  | 'banner_exchange'
  | 'connect_timeout';

export type SshExecOutcome =
  | { kind: 'remote-exit'; stdout: string; stderr: string; exitCode: number }
  | {
      kind: 'transport-error';
      stdout: string;
      stderr: string;
      exitCode: number;
      reason: SshTransportFailureReason;
      attempts: number;
    }
  | { kind: 'timeout'; stdout: string; stderr: string; exitCode: number; elapsedMs: number };

export const RETRYABLE_SIGNATURES: ReadonlyArray<{ pattern: string; reason: SshTransportFailureReason }> = Object.freeze([
  { pattern: 'kex_exchange_identification: read: Connection reset by peer', reason: 'kex_reset' },
  { pattern: 'Connection reset by peer', reason: 'connection_reset' },
  { pattern: 'Software caused connection abort', reason: 'connection_aborted' },
  { pattern: 'Connection closed by remote host', reason: 'connection_closed' },
  { pattern: 'banner exchange', reason: 'banner_exchange' },
  { pattern: 'Connection timed out', reason: 'connect_timeout' }
]);

export const NON_RETRYABLE_SIGNATURES: ReadonlyArray<string> = Object.freeze([
  'Permission denied',
  'Host key verification failed',
  'Could not resolve hostname',
  'No route to host',
  'REMOTE HOST IDENTIFICATION HAS CHANGED'
]);

export const MAX_SSH_ATTEMPTS = 3;
export const RETRY_BACKOFF_MS = Object.freeze([250, 500] as const);
const DEFAULT_TIMEOUT_MS = 30_000;

interface SshProcess {
  stdout: ReadableStream<Uint8Array> | null;
  stderr: ReadableStream<Uint8Array> | null;
  exited: Promise<number>;
  kill: () => void;
}

type SshSpawn = (
  args: string[],
  options: { cwd: string; stdout: 'inherit' | 'pipe'; stderr: 'inherit' | 'pipe' }
) => SshProcess;

export interface SshExecDeps {
  spawn?: SshSpawn;
  delay?: (ms: number) => Promise<void>;
  cwd?: string;
}

export class TransportError extends Error {
  constructor(
    public readonly reason: SshTransportFailureReason,
    public readonly stderr: string,
    public readonly exitCode: number,
    public readonly attempts: number
  ) {
    super(`SSH transport error (${reason}) after ${attempts} attempt(s)`);
    this.name = 'TransportError';
  }
}

export class SshTimeoutError extends Error {
  constructor(
    public readonly elapsedMs: number,
    public readonly exitCode: number
  ) {
    super(`SSH timeout after ${elapsedMs}ms`);
    this.name = 'SshTimeoutError';
  }
}

async function defaultDelay(ms: number): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function readProcessOutput(stream: ReadableStream<Uint8Array> | null | undefined): Promise<string> {
  if (!stream) {
    return '';
  }
  return await new Response(stream).text();
}

async function streamToStderr(stream: ReadableStream<Uint8Array> | null | undefined): Promise<string> {
  if (!stream) {
    return '';
  }
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let captured = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    const text = decoder.decode(value, { stream: true });
    captured += text;
    process.stderr.write(text);
  }
  captured += decoder.decode();
  return captured;
}

function matchRetryable(stderr: string): SshTransportFailureReason | null {
  const normalized = stderr.toLowerCase();
  for (const signature of RETRYABLE_SIGNATURES) {
    if (normalized.includes(signature.pattern.toLowerCase())) {
      return signature.reason;
    }
  }
  return null;
}

function matchesNonRetryable(stderr: string): boolean {
  const normalized = stderr.toLowerCase();
  return NON_RETRYABLE_SIGNATURES.some((pattern) => normalized.includes(pattern.toLowerCase()));
}

async function runAttempt(
  options: SshExecOptions,
  spawn: SshSpawn,
  cwd: string
): Promise<SshExecOutcome | { kind: 'retryable'; stdout: string; stderr: string; exitCode: number; reason: SshTransportFailureReason }> {
  const args = [
    'ssh',
    '-i',
    options.keyPath,
    '-o',
    'BatchMode=yes',
    '-o',
    'ConnectTimeout=10',
    `${options.user}@${options.host}`,
    options.command
  ];

  const start = Date.now();
  let timedOut = false;
  const proc = spawn(args, {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe'
  });

  const timer = setTimeout(() => {
    timedOut = true;
    proc.kill();
  }, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  try {
    const [stdout, stderr, exitCode] = await Promise.all([
      options.stream ? streamToStderr(proc.stdout) : readProcessOutput(proc.stdout),
      options.stream ? streamToStderr(proc.stderr) : readProcessOutput(proc.stderr),
      proc.exited
    ]);

    if (options.stream) {
      return { kind: 'remote-exit', stdout, stderr, exitCode };
    }
    if (timedOut) {
      return { kind: 'timeout', stdout, stderr, exitCode, elapsedMs: Date.now() - start };
    }
    if (matchesNonRetryable(stderr)) {
      return { kind: 'remote-exit', stdout, stderr, exitCode };
    }

    const reason = exitCode === 255 ? matchRetryable(stderr) : null;
    if (reason) {
      return { kind: 'retryable', stdout, stderr, exitCode, reason };
    }
    return { kind: 'remote-exit', stdout, stderr, exitCode };
  } finally {
    clearTimeout(timer);
  }
}

export async function sshExec(options: SshExecOptions, deps: SshExecDeps = {}): Promise<SshExecOutcome> {
  const spawn: SshSpawn = deps.spawn ?? ((args, spawnOptions) => Bun.spawn(args, spawnOptions) as SshProcess);
  const delay = deps.delay ?? defaultDelay;
  const cwd = options.cwd ?? deps.cwd ?? process.cwd();

  let lastRetryable:
    | { stdout: string; stderr: string; exitCode: number; reason: SshTransportFailureReason; attempts: number }
    | null = null;

  const maxAttempts = options.stream ? 1 : MAX_SSH_ATTEMPTS;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const outcome = await runAttempt(options, spawn, cwd);
    if (outcome.kind !== 'retryable') {
      return outcome;
    }

    lastRetryable = { ...outcome, attempts: attempt };
    if (attempt < maxAttempts) {
      await delay(RETRY_BACKOFF_MS[attempt - 1]);
    }
  }

  if (!lastRetryable) {
    throw new Error('SSH retry loop finished without an outcome');
  }
  return {
    kind: 'transport-error',
    stdout: lastRetryable.stdout,
    stderr: lastRetryable.stderr,
    exitCode: lastRetryable.exitCode,
    reason: lastRetryable.reason,
    attempts: lastRetryable.attempts
  };
}

export function unwrapRemoteExit(outcome: SshExecOutcome): { stdout: string; stderr: string; exitCode: number } {
  switch (outcome.kind) {
    case 'remote-exit':
      return outcome;
    case 'transport-error':
      throw new TransportError(outcome.reason, outcome.stderr, outcome.exitCode, outcome.attempts);
    case 'timeout':
      throw new SshTimeoutError(outcome.elapsedMs, outcome.exitCode);
  }
}
