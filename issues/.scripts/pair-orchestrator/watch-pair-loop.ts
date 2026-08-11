import { CommandExecutionError, OrchestratorRefusalError } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { CommandAbortedError, DiagnosticsOperationError } from './diagnostics-boundaries';
import { PairIterationInvariantError } from './dispatch';
import { WATCH_POLL_MS } from './driver-model';
import { benchOnError, benchPairInvariant, errorBenchHolds } from './failure-recovery';
import type { ReconciliationOptions } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import { adoptPair } from './pair-adoption';
import type { SharedSnapshotReader, WatchControlGeneration, WatchControlStore } from './pair-binding';
import { discoveryOutcomeForTab, sleepUntilControlChange } from './pair-binding';
import type { DiscoveredPair } from './pair-discovery';
import { runPairIteration } from './pair-iteration';
import type { AdoptedPair } from './postcondition-policy';

export interface WatchPairLoopRuntime {
  options: ReconciliationOptions;
  control: WatchControlStore;
  snapshots: SharedSnapshotReader;
  connector: HerdrConnector;
  effects: HostEffects;
  operational: OperationalState;
  stopSignal: AbortSignal;
  registry: Map<string, Promise<void>>;
  onDiagnosticsFailure(error: DiagnosticsOperationError): void;
}

type PairStepResult = 'progress' | 'idle' | 'stop' | 'detached' | 'handled';

async function benchKnownPairError(
  error: OrchestratorRefusalError | CommandExecutionError,
  pair: DiscoveredPair,
  runtime: WatchPairLoopRuntime
): Promise<'handled'> {
  await benchOnError(
    pair.tabId,
    pair.label,
    error,
    runtime.options.execRoot,
    runtime.connector,
    runtime.effects,
    runtime.operational
  );
  return 'handled';
}

async function runAdoptedPairStep(
  pair: DiscoveredPair,
  adopted: AdoptedPair,
  generation: WatchControlGeneration,
  runtime: WatchPairLoopRuntime
): Promise<PairStepResult> {
  try {
    return adopted.released
      ? 'idle'
      : await runPairIteration(
          adopted,
          generation.config,
          generation.validation,
          runtime.options,
          runtime.connector,
          runtime.effects,
          runtime.operational,
          runtime.stopSignal
        );
  } catch (error) {
    if (error instanceof CommandAbortedError) return 'detached';
    if (error instanceof OrchestratorRefusalError && error.reason === 'pair-identity-changed') return 'detached';
    if (error instanceof PairIterationInvariantError) {
      await benchPairInvariant({
        context: {
          tabId: pair.tabId,
          label: pair.label,
          target: targetKey(adopted.target),
          boundary: 'runWatchHostWithConnector',
          resume: error.resume
        },
        error: error.original,
        execRoot: runtime.options.execRoot,
        effects: runtime.effects,
        operational: runtime.operational
      });
      return 'handled';
    }
    if (error instanceof OrchestratorRefusalError || error instanceof CommandExecutionError)
      return benchKnownPairError(error, pair, runtime);
    throw error;
  }
}

async function runActivePairStep(
  pair: DiscoveredPair,
  generation: WatchControlGeneration,
  runtime: WatchPairLoopRuntime
): Promise<PairStepResult> {
  try {
    const adopted = await adoptPair(
      pair,
      generation.config,
      runtime.options.execRoot,
      runtime.effects,
      runtime.operational
    );
    return runAdoptedPairStep(pair, adopted, generation, runtime);
  } catch (error) {
    if (error instanceof CommandAbortedError) return 'detached';
    if (error instanceof OrchestratorRefusalError && error.reason === 'pair-identity-changed') return 'detached';
    if (error instanceof OrchestratorRefusalError || error instanceof CommandExecutionError)
      return benchKnownPairError(error, pair, runtime);
    throw error;
  }
}

async function waitAfterPairStep(result: PairStepResult, runtime: WatchPairLoopRuntime): Promise<boolean> {
  if (result === 'detached' || runtime.options.once || runtime.control.current.stopKind !== undefined) return false;
  if (result !== 'progress') await sleepUntilControlChange(WATCH_POLL_MS, runtime.effects, runtime.stopSignal);
  return true;
}

async function refreshPair(pair: DiscoveredPair, runtime: WatchPairLoopRuntime): Promise<DiscoveredPair | undefined> {
  const outcome = discoveryOutcomeForTab(
    await runtime.snapshots.read(runtime.stopSignal),
    runtime.options.execRoot,
    runtime.options.workspaceId,
    pair.tabId
  );
  if (outcome === undefined) return undefined;
  if (outcome.kind === 'refusal') {
    await benchOnError(
      outcome.tabId,
      outcome.label,
      outcome.error,
      runtime.options.execRoot,
      runtime.connector,
      runtime.effects,
      runtime.operational
    );
    return undefined;
  }
  return outcome.pair;
}

async function holdOrStepPair(
  pair: DiscoveredPair,
  generation: WatchControlStore['current'],
  runtime: WatchPairLoopRuntime
): Promise<'continue' | 'stop'> {
  if (
    generation.paused ||
    (await errorBenchHolds(pair.tabId, runtime.options.execRoot, runtime.effects, runtime.operational))
  ) {
    if (runtime.options.once) return 'stop';
    await sleepUntilControlChange(WATCH_POLL_MS, runtime.effects, runtime.stopSignal);
    return 'continue';
  }
  return (await waitAfterPairStep(await runActivePairStep(pair, generation, runtime), runtime)) ? 'continue' : 'stop';
}

async function runPairLoop(initialPair: DiscoveredPair, runtime: WatchPairLoopRuntime): Promise<void> {
  let pair: DiscoveredPair | undefined = initialPair;
  try {
    while (pair !== undefined && runtime.control.current.stopKind === undefined) {
      if ((await holdOrStepPair(pair, runtime.control.current, runtime)) === 'stop') return;
      if (runtime.control.current.stopKind !== undefined) return;
      pair = await refreshPair(pair, runtime);
    }
  } catch (error) {
    if (error instanceof DiagnosticsOperationError) {
      runtime.onDiagnosticsFailure(error);
      return;
    }
    if (!(error instanceof CommandAbortedError)) throw error;
  }
}

export function createWatchPairLoop(initialPair: DiscoveredPair, runtime: WatchPairLoopRuntime): Promise<void> {
  return runPairLoop(initialPair, runtime).finally(() => {
    runtime.registry.delete(initialPair.tabId);
  });
}
