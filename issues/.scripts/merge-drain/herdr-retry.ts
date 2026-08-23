export interface HerdrFailureContext {
  command: readonly string[];
  target: string | null;
  status: number | 'spawn-error' | 'signal';
  stdout: string;
  stderr: string;
}

export class HerdrTransportError extends Error {
  constructor(public readonly context: HerdrFailureContext) {
    super(`Herdr transport failed ${JSON.stringify(context)}`);
  }
}

export interface HerdrRetryWarning extends HerdrFailureContext {
  event: 'herdr.retry';
  attempt: 1;
}

export async function retryHerdr<T>(
  operation: () => Promise<T>,
  effects: { warn(warning: HerdrRetryWarning): void }
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (!(error instanceof HerdrTransportError)) throw error;
    effects.warn({ event: 'herdr.retry', attempt: 1, ...error.context });
  }
  return operation();
}
