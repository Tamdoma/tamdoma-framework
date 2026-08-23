import { runSpawn, runSpawnSync } from '../child-process';
import type { QualityStep } from './quality-contract.ts';

export interface CommandResult {
  status: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
}

export interface CommandRequest {
  step: QualityStep;
  operation: string;
  args: string[];
  cwd: string;
  env?: NodeJS.ProcessEnv;
  entry?: string;
}

export type CommandRunner = (request: CommandRequest) => Promise<CommandResult>;

export class QualityCommandError extends Error {
  constructor(
    readonly result: CommandResult,
    message: string,
    options?: ErrorOptions
  ) {
    super(message, options);
  }
}

// The gate's failures are reported together and in contract order, so the aggregate needs one error
// that carries every settled failure while still answering the exit question the way a single
// command failure did: with the first contract-order outcome.
export class QualityAggregateError extends Error {
  constructor(readonly failures: readonly Error[]) {
    super(failures.map((failure) => failure.message).join('\n'));
  }
}

export interface CommandBudget {
  readonly limit: number;
  run<T>(job: () => Promise<T>): Promise<T>;
  peak(): number;
}

// One shared machine budget for a whole gate process. It is acquired by leaf command calls only: a
// step that awaits its entry jobs never holds a permit, so a wide step can never starve the tail it
// is waiting on, and the maximum in flight is the declared limit rather than the entry count.
export function createCommandBudget(limit: number): CommandBudget {
  if (!Number.isInteger(limit) || limit <= 0)
    throw new Error(`quality command budget must be a positive integer: ${limit}`);
  const waiting: (() => void)[] = [];
  let active = 0;
  let peak = 0;
  return {
    limit,
    async run<T>(job: () => Promise<T>): Promise<T> {
      if (active >= limit) await new Promise<void>((resolve) => waiting.push(resolve));
      else {
        active += 1;
        peak = Math.max(peak, active);
      }
      try {
        return await job();
      } finally {
        const next = waiting.shift();
        if (next === undefined) active -= 1;
        else next();
      }
    },
    peak: () => peak
  };
}

interface SpawnOutcome {
  result: CommandResult;
  error?: Error;
}

function spawnCommand(request: CommandRequest): Promise<SpawnOutcome> {
  return new Promise<SpawnOutcome>((resolve) => {
    const child = runSpawn(request.operation, request.args, { cwd: request.cwd, env: request.env });
    if (child.stdout === null || child.stderr === null) {
      throw new Error(`Quality command produced no pipes: ${JSON.stringify(request)}`);
    }
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk: string) => {
      stderr += chunk;
    });
    child.on('error', (error: Error) => resolve({ result: { status: null, signal: null, stdout, stderr }, error }));
    child.on('close', (status: number | null, signal: NodeJS.Signals | null) =>
      resolve({ result: { status, signal, stdout, stderr } })
    );
  });
}

export function createCommand(budget: CommandBudget): CommandRunner {
  return (request) =>
    budget.run(async () => {
      const outcome = await spawnCommand(request);
      assertCommandSucceeded(request, outcome.result, outcome.error);
      return outcome.result;
    });
}

export function assertCommandSucceeded(request: CommandRequest, result: CommandResult, error?: Error): void {
  if (error === undefined && result.status === 0) return;
  const failureRequest = {
    step: request.step,
    operation: request.operation,
    args: request.args,
    cwd: request.cwd,
    ...(request.entry === undefined ? {} : { entry: request.entry })
  };
  throw new QualityCommandError(
    result,
    `Quality command failed: ${JSON.stringify({ ...failureRequest, ...result, error: error?.message })}`,
    { cause: error }
  );
}

export function qualityCommandFailureOutcome(error: Error): Pick<CommandResult, 'status' | 'signal'> | undefined {
  if (error instanceof QualityAggregateError) {
    const first = error.failures[0];
    return first === undefined ? undefined : (qualityCommandFailureOutcome(first) ?? { status: 1, signal: null });
  }
  return error instanceof QualityCommandError ? error.result : undefined;
}

export async function runCommandBoundarySelfTest(): Promise<void> {
  const request: CommandRequest = {
    step: 'lint',
    operation: 'fixture-analyzer',
    args: [],
    cwd: 'fixture',
    env: { FIXTURE_SECRET: 'must-not-render' }
  };
  try {
    assertCommandSucceeded(request, { status: 7, signal: null, stdout: '', stderr: 'fixture failure' });
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    const outcome = qualityCommandFailureOutcome(error);
    if (
      outcome?.status !== 7 ||
      outcome.signal !== null ||
      !error.message.includes('"step":"lint"') ||
      error.message.includes('must-not-render')
    ) {
      throw error;
    }
    await runBudgetSelfTest();
    runAggregateOutcomeSelfTest();
    return;
  }
  throw new Error('quality self-test: command failure propagation');
}

// The budget is the one scheduling guarantee the gate makes: work overlaps, and the maximum in
// flight never exceeds the declared limit however many entries a step discovers.
async function runBudgetSelfTest(): Promise<void> {
  const budget = createCommandBudget(3);
  let settled = 0;
  await Promise.all(
    Array.from({ length: 12 }, () =>
      budget.run(async () => {
        await new Promise<void>((resolve) => setTimeout(resolve, 1));
        settled += 1;
      })
    )
  );
  if (budget.peak() > 3 || budget.peak() < 2) throw new Error(`quality self-test: budget peak ${budget.peak()}`);
  if (settled !== 12) throw new Error(`quality self-test: budget settled ${settled}`);

  const handoffBudget = createCommandBudget(1);
  let inFlight = 0;
  let observedPeak = 0;
  let late: Promise<void> | undefined;
  const job = async (): Promise<void> => {
    inFlight += 1;
    observedPeak = Math.max(observedPeak, inFlight);
    await Bun.sleep(1);
    inFlight -= 1;
  };
  const first = handoffBudget.run(async () => {
    await Promise.resolve();
    queueMicrotask(() => {
      late = handoffBudget.run(job);
    });
  });
  const queued = handoffBudget.run(job);
  await first;
  await queued;
  await late;
  if (observedPeak !== 1 || handoffBudget.peak() !== 1) {
    throw new Error(`quality self-test: budget handoff peak ${observedPeak}/${handoffBudget.peak()}`);
  }
}

function runAggregateOutcomeSelfTest(): void {
  const first = new QualityCommandError(
    { status: 3, signal: null, stdout: '', stderr: '' },
    'Quality command failed: {"step":"lint"}'
  );
  const second = new QualityCommandError(
    { status: 5, signal: null, stdout: '', stderr: '' },
    'Quality command failed: {"step":"build"}'
  );
  const aggregate = new QualityAggregateError([first, second]);
  const outcome = qualityCommandFailureOutcome(aggregate);
  if (outcome?.status !== 3) throw new Error('quality self-test: aggregate exit uses the first contract-order failure');
  if (!aggregate.message.includes('"step":"lint"') || !aggregate.message.includes('"step":"build"')) {
    throw new Error('quality self-test: aggregate message retains every failure');
  }
  const genericFirst = qualityCommandFailureOutcome(new QualityAggregateError([new Error('fixture'), second]));
  if (genericFirst?.status !== 1 || genericFirst.signal !== null) {
    throw new Error('quality self-test: aggregate exit uses a generic first contract-order failure');
  }
}

export interface SyncCommandRequest {
  label: string;
  operation: string;
  args: string[];
  cwd: string;
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
  capture?: boolean;
}

export interface SyncCommandOutcome {
  status: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  hung: boolean;
}

export type SyncCommandSpawner = (request: SyncCommandRequest) => SyncCommandOutcome;

// The synchronous command surface of this adapter, for gate runners that execute one stage at a
// time. A timeout expiry kills the child hard and reports it as hung rather than failed, so the
// retry policy above it can tell a wall-clock death from a real red.
export function spawnSyncCommand(request: SyncCommandRequest): SyncCommandOutcome {
  const result = runSpawnSync(request.operation, request.args, {
    cwd: request.cwd,
    env: request.env,
    encoding: 'utf8' as const,
    stdio: request.capture === true ? (['ignore', 'pipe', 'inherit'] as const) : ('inherit' as const),
    ...(request.timeoutMs === undefined ? {} : { timeout: request.timeoutMs, killSignal: 'SIGKILL' as const })
  });
  const spawnError: NodeJS.ErrnoException | undefined = result.error;
  const hung = spawnError?.code === 'ETIMEDOUT';
  if (spawnError !== undefined && !hung) throw spawnError;
  return { status: result.status, signal: result.signal, stdout: result.stdout ?? '', hung };
}

// A hung gate command is killed and retried exactly once; a second hang raises for the caller to
// open an environmental block instead of the run sitting silent past its ceiling.
export function runWithHangRetry(request: SyncCommandRequest, spawner: SyncCommandSpawner = spawnSyncCommand): string {
  for (const attempt of [1, 2] as const) {
    const outcome = spawner(request);
    if (outcome.hung) {
      if (attempt === 2) {
        throw new Error(
          `Gate command hung twice at its ${request.timeoutMs}ms ceiling; open an environmental block: ${JSON.stringify(
            { label: request.label, operation: request.operation, args: request.args }
          )}`
        );
      }
      console.error(`gate: ${request.label} hung at ${request.timeoutMs}ms; killed, retrying once`);
      continue;
    }
    if (outcome.status !== 0) {
      throw new Error(
        `Gate command failed: ${JSON.stringify({
          label: request.label,
          operation: request.operation,
          args: request.args,
          status: outcome.status,
          signal: outcome.signal
        })}`
      );
    }
    return outcome.stdout;
  }
  throw new Error(`Gate command retry loop exited without an outcome: ${request.label}`);
}

export function runHangRetrySelfTest(): void {
  const outcomes = (script: readonly SyncCommandOutcome[]): { spawner: SyncCommandSpawner; calls: () => number } => {
    let index = 0;
    return {
      spawner: () => {
        const outcome = script[index];
        index += 1;
        return outcome;
      },
      calls: () => index
    };
  };
  const request: SyncCommandRequest = { label: 'fixture', operation: 'fixture', args: [], cwd: '.', timeoutMs: 5 };
  const green: SyncCommandOutcome = { status: 0, signal: null, stdout: 'ok', hung: false };
  const hung: SyncCommandOutcome = { status: null, signal: 'SIGKILL', stdout: '', hung: true };
  const recovered = outcomes([hung, green]);
  if (runWithHangRetry(request, recovered.spawner) !== 'ok' || recovered.calls() !== 2) {
    throw new Error('quality self-test: hang retry recovers on the second attempt');
  }
  const expectFailure = (script: readonly SyncCommandOutcome[], marker: string, message: string): void => {
    try {
      runWithHangRetry(request, outcomes(script).spawner);
    } catch (error) {
      if (error instanceof Error && error.message.includes(marker)) return;
      throw error;
    }
    throw new Error(`quality self-test: ${message}`);
  };
  expectFailure([hung, hung], 'hung twice', 'a second hang raises for an environmental block');
  expectFailure([{ status: 3, signal: null, stdout: '', hung: false }], 'Gate command failed', 'a red raises');
}

export async function runSubprocessGuardSelfTest(): Promise<void> {
  const rejectingCommand: CommandRunner = (request) => {
    throw new Error(`quality self-test: subprocess guard rejected ${JSON.stringify(request)}`);
  };
  try {
    await rejectingCommand({ step: 'lint', operation: 'forbidden', args: ['--self-test'], cwd: 'fixture' });
  } catch (error) {
    if (error instanceof Error && error.message.includes('subprocess guard rejected')) return;
    throw error;
  }
  throw new Error('quality self-test: subprocess guard allowed a command');
}
