import { MergerResolutionError } from './herdr-boundaries';
import type { HerdrConnector } from './herdr-boundaries';
import { HerdrTransportError, retryHerdr } from './herdr-retry';

interface MergerLaunchEffects {
  connector: HerdrConnector;
  mergerLaunchArgs(): readonly string[];
  now(): number;
  warn: Parameters<typeof retryHerdr>[1]['warn'];
}

export async function startMergerAgent(request: {
  paneId: string;
  stage: 'start' | 'restart';
  timeoutMs: number;
  effects: MergerLaunchEffects;
}): Promise<void> {
  const { paneId, stage, timeoutMs, effects } = request;
  const nativeArgs = effects.mergerLaunchArgs();
  const startedAt = effects.now();
  let attempts = 0;
  try {
    await retryHerdr(() => {
      attempts += 1;
      return effects.connector.startAgent(paneId, timeoutMs, nativeArgs);
    }, effects);
  } catch (error) {
    if (!(error instanceof HerdrTransportError)) throw error;
    throw new MergerResolutionError(
      'Merger agent launch failed',
      {
        kind: 'agent-launch-failure',
        stage,
        paneId,
        attempts,
        elapsedMs: effects.now() - startedAt,
        context: error.context
      },
      { cause: error }
    );
  }
}
