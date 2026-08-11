import { readTaskRecoveryPacket } from '../task-recovery';
import { notifyOnceAfterNarration } from './dispatch';
import { dispatchActions } from './dispatch';
import { readChildRegistryStepRecords } from './child-registry-store';
import { CommandExecutionError } from './command-boundaries';
import { emitCommandFailureNarration } from './connector-contract';
import { CommandAbortedError } from './diagnostics-boundaries';
import { summarizeCommandFailure } from './diagnostics-rendering';
import type { CommandFailureNarrationContext } from './driver-model';
import { configuredPromptKey } from './prompt-templates';
import type { PairIterationResult } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import { benchStateKey, benchResumeFingerprintFromCapture } from './postcondition-policy';
import type { DriveAction, ReducerDecision } from './reducer-model';
import { semanticStepToken } from './reducer-model';
import { resolveExecutionPolicy } from '../lifecycle/execution-policy';
import { renderModelTaskFailureRoute, routeModelTaskFailure } from './task-failure-route';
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
    return handleDispatchResult(runtime, controller, result, decision.actions);
  } catch (error) {
    if (error instanceof CommandAbortedError) return 'detached';
    if (!(error instanceof CommandExecutionError)) throw error;
    return handleCommandFailure({ runtime, decision, target, controller, error });
  }
}

async function handleDispatchResult(
  runtime: PairIterationRuntime,
  controller: BenchController,
  result: Awaited<ReturnType<typeof dispatchActions>>,
  actions: readonly DriveAction[]
): Promise<PairIterationResult> {
  if (result === 'detached') return 'detached';
  // An unacknowledged reset-context command is the one blocked action that is also the only
  // possible source of the state change a state-only bench would wait for, so it benches
  // ownerless and retryable: the cooldown retry re-submits the clear over its own staged text.
  if (typeof result === 'object' && result.kind === 'clear-unacknowledged') {
    const postDispatch = await refreshIterationCapture(runtime);
    return benchWithKey(controller, {
      reason: `clear unacknowledged: ${result.action.id} slot ${result.action.slot}`,
      exitClass: 'clear-unacknowledged',
      key: benchStateKey(postDispatch),
      resume: benchResumeFingerprintFromCapture(postDispatch),
      retryable: true
    });
  }
  if (typeof result === 'object') {
    const reason =
      result.kind === 'undelivered'
        ? `dispatch undelivered: ${result.action.id} slot ${result.action.slot}`
        : `dispatch end unobserved: ${result.action.id} slot ${result.action.slot}`;
    const postDispatch = await refreshIterationCapture(runtime);
    return benchWithKey(controller, {
      reason,
      exitClass: result.kind,
      key: benchStateKey(postDispatch),
      retryable: false,
      owner: result.action,
      resume: benchResumeFingerprintFromCapture(postDispatch)
    });
  }
  if (result === 'no-progress' || result === 'blocked') {
    actions.forEach((action) => narrateModelTaskFailureRoute(runtime, action));
    return result === 'blocked'
      ? bench(controller, 'dispatch blocked', 'blocked')
      : benchWithKey(controller, {
          reason: 'dispatch stopped without progress',
          exitClass: 'no-progress',
          key: controller.stateKey,
          retryable: true
        });
  }
  if (result === 'stop') return bench(controller, 'c-fix-cap', 'delivery-stop');
  return result;
}

// A model task that stopped without progress used to leave the operator with a bench reason and
// nothing else, and the observed answer was a fresh full-role agent for the same step. The bench
// itself is unchanged — it stays an explicitly retryable settled-pane bench — but it now
// carries the recovery packet's own answer: continue in the parent at an exact action, narrow the
// remainder inside the policy's child budget, or an explicit block. Never a replacement role.
function narrateModelTaskFailureRoute(runtime: PairIterationRuntime, action: DriveAction): void {
  const promptKey = configuredPromptKey(action);
  const semanticStep = promptKey === undefined ? undefined : semanticStepToken(promptKey);
  if (promptKey === undefined || semanticStep === undefined) return;
  const target = targetKey(runtime.adopted.target);
  const controlRoot = runtime.options.execRoot;
  const route = routeModelTaskFailure({
    packet: readTaskRecoveryPacket({ controlRoot, identity: { targetKey: target, semanticStep } }),
    policy: resolveExecutionPolicy(promptKey),
    occupiedChildBudget: readChildRegistryStepRecords({ controlRoot, targetKey: target, semanticStep }).filter(
      (record) => record.status !== 'failed'
    ).length
  });
  emitOperationalNarration(runtime.operational, runtime.effects, runtime.adopted.pair.label, {
    channel: 'log',
    kind: 'resume',
    target: runtime.adopted.pair.label,
    reason: `${action.id} ${renderModelTaskFailureRoute(route)}`
  });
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
  return benchWithKey(controller, {
    reason: 'command transport failure',
    exitClass: 'command-transport',
    key: controller.stateKey,
    retryable: true
  });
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
