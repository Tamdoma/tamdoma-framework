import { notifyOnceAfterNarration } from './dispatch';
import { dispatchActions } from './dispatch';
import { CommandExecutionError } from './command-boundaries';
import { emitCommandFailureNarration } from './connector-contract';
import { CommandAbortedError } from './diagnostics-boundaries';
import { summarizeCommandFailure } from './diagnostics-rendering';
import type { CommandFailureNarrationContext } from './driver-model';
import type { PairIterationResult } from './iteration-context';
import { benchStateKey, benchResumeFingerprintFromCapture } from './postcondition-policy';
import type { ReducerDecision } from './reducer-model';
import { bench, benchWithKey, type BenchController } from './pair-iteration-bench';
import type { PairIterationRuntime } from './pair-iteration-runtime';
import { refreshIterationCapture } from './pair-iteration-runtime';

export async function dispatchIterationActions(
  runtime: PairIterationRuntime,
  decision: Extract<ReducerDecision, { kind: 'dispatch' }>,
  target: string,
  controller: BenchController
): Promise<PairIterationResult> {
  try {
    const result = await dispatchActions({
      adopted: runtime.adopted,
      actions: decision.actions,
      context: {
        config: runtime.config,
        execRoot: runtime.options.execRoot,
        connector: runtime.connector,
        effects: runtime.effects,
        operational: runtime.operational,
        invariantState: runtime.invariantState,
        signal: runtime.signal
      }
    });
    return handleDispatchResult(runtime, controller, result);
  } catch (error) {
    if (error instanceof CommandAbortedError) return 'detached';
    if (!(error instanceof CommandExecutionError)) throw error;
    return handleCommandFailure({ runtime, decision, target, controller, error });
  }
}

async function handleDispatchResult(
  runtime: PairIterationRuntime,
  controller: BenchController,
  result: Awaited<ReturnType<typeof dispatchActions>>
): Promise<PairIterationResult> {
  if (result === 'detached') return 'detached';
  if (typeof result === 'object') {
    const reason =
      result.kind === 'undelivered'
        ? `dispatch undelivered: ${result.action.id} slot ${result.action.slot}`
        : `dispatch end unobserved: ${result.action.id} slot ${result.action.slot}`;
    const postDispatch = await refreshIterationCapture(runtime);
    return benchWithKey(controller, {
      reason,
      key: benchStateKey(postDispatch),
      owner: result.action,
      resume: benchResumeFingerprintFromCapture(postDispatch)
    });
  }
  if (result === 'no-progress') return bench(controller, 'dispatch stopped without progress');
  if (result === 'blocked') return bench(controller, 'dispatch blocked');
  if (result === 'stop') return bench(controller, 'c-fix-cap');
  return result;
}

async function handleCommandFailure(request: {
  readonly runtime: PairIterationRuntime;
  readonly decision: Extract<ReducerDecision, { kind: 'dispatch' }>;
  readonly target: string;
  readonly controller: BenchController;
  readonly error: CommandExecutionError;
}): Promise<'stop'> {
  const { runtime, decision, target, controller, error } = request;
  const primaryAction =
    decision.actions.find((action) => runtime.adopted.pair.slots[action.slot].paneId === error.request.args[2]) ??
    decision.actions[0];
  const failureContext = commandFailureContext(runtime, error, primaryAction);
  await emitCommandFailureNarration(runtime.operational, runtime.effects, error, failureContext);
  await notifyOnceAfterNarration(runtime.operational, runtime.connector, {
    key: `${target}|transport|${error.message}`,
    title: `Pair benched: ${runtime.adopted.pair.label}`,
    body: summarizeCommandFailure(error, failureContext)
  });
  return bench(controller, 'command transport failure');
}

function commandFailureContext(
  runtime: PairIterationRuntime,
  error: CommandExecutionError,
  action: Extract<ReducerDecision, { kind: 'dispatch' }>['actions'][number] | undefined
): CommandFailureNarrationContext {
  const command = error.request.args[0] ?? 'command';
  const operation = error.request.args[1] ?? 'run';
  return {
    channel: 'log',
    kind: 'bench',
    target: runtime.adopted.pair.label,
    pair: runtime.adopted.pair.label,
    slot: action?.slot ?? null,
    action: action?.id ?? `${command}:${operation}`,
    subject: action?.id ?? `${command} ${operation}`,
    disposition: 'pair benched'
  };
}
