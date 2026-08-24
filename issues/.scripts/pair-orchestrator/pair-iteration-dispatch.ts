import { readTaskRecoveryPacket } from '../task-recovery';
import { notifyOnce } from './adoption-evidence';
import { notifyOnceAfterNarration } from './dispatch';
import { dispatchActions } from './dispatch';
import { readChildRegistryStepRecords } from './child-registry-store';
import { CommandExecutionError } from './command-boundaries';
import { emitCommandFailureNarration } from './connector-contract';
import { CommandAbortedError } from './diagnostics-boundaries';
import { summarizeCommandFailure } from './diagnostics-rendering';
import type { CommandFailureNarrationContext } from './driver-model';
import { configuredPromptKey } from './prompt-templates';
import type { DispatchActionsResult, PairIterationResult } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import {
  benchActionRef,
  benchOwnerDelivery,
  benchPostconditionSurfaceKey,
  benchResumeFingerprintFromCapture,
  benchResumeFingerprintFromPostcondition,
  benchStateKey
} from './postcondition-policy';
import type { BenchOwnerDelivery } from './postcondition-policy';
import { NO_PROGRESS_DISPATCH_CAP } from './driver-model';
import type { DriveAction, ReducerDecision } from './reducer-model';
import { semanticStepToken } from './step-tokens';
import { resolveExecutionPolicy } from '../lifecycle/execution-policy';
import { renderModelTaskFailureRoute, routeModelTaskFailure } from './task-failure-route';
import { bench, benchWithKey, type BenchController } from './pair-iteration-bench';
import type { PairIterationRuntime } from './pair-iteration-runtime';
import { refreshIterationCapture } from './pair-iteration-runtime';
import { consumeOnceBlockCapRelease } from './pair-iteration-block-cap';

// The one observable the no-progress cap is recognised by, in the suppressed-outcome record and on
// the board.
export const NO_PROGRESS_CAP_EXIT_CLASS = 'no-progress-cap';

// The identical-re-dispatch counter, one entry per target. A surface the step has moved retires the
// count with it, so the cap only ever bounds re-sends of a prompt that changed nothing.
export function countNoProgressDispatch(
  operational: PairIterationRuntime['operational'],
  target: string,
  surfaceKey: string
): number {
  const prior = operational.noProgressDispatches.get(target);
  const count = prior !== undefined && prior.surfaceKey === surfaceKey ? prior.count + 1 : 1;
  operational.noProgressDispatches.set(target, { surfaceKey, count });
  return count;
}

export function noProgressDispatchCount(
  operational: PairIterationRuntime['operational'],
  target: string,
  surfaceKey: string
): number {
  const prior = operational.noProgressDispatches.get(target);
  return prior !== undefined && prior.surfaceKey === surfaceKey ? prior.count : 0;
}

export async function dispatchIterationActions(
  runtime: PairIterationRuntime,
  decision: Extract<ReducerDecision, { kind: 'dispatch' }>,
  target: string,
  controller: BenchController
): Promise<PairIterationResult> {
  runtime.operational.passCounters.actionsAuthorized += decision.actions.length;
  const surfaceKey = benchPostconditionSurfaceKey(decision.actions, controller.capture);
  if (noProgressDispatchCount(runtime.operational, target, surfaceKey) > NO_PROGRESS_DISPATCH_CAP) {
    return blockNoProgressCap({ runtime, controller, target, actions: decision.actions, surfaceKey });
  }
  await consumeOnceBlockCapRelease(runtime, target, controller.capture.phase, controller.capture.status.next_step);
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
    return handleDispatchResult({ runtime, controller, result, actions: decision.actions, target });
  } catch (error) {
    if (error instanceof CommandAbortedError) return 'detached';
    if (!(error instanceof CommandExecutionError)) throw error;
    return handleCommandFailure({ runtime, decision, target, controller, error });
  }
}

// The cap is an operator-visible block, not another prompt: the step has now failed the same
// postcondition surface `NO_PROGRESS_DISPATCH_CAP` times over, and a further identical dispatch buys
// a paid model turn that has already been proven to move nothing.
async function blockNoProgressCap(request: {
  readonly runtime: PairIterationRuntime;
  readonly controller: BenchController;
  readonly target: string;
  readonly actions: readonly DriveAction[];
  readonly surfaceKey: string;
}): Promise<'stop'> {
  const { runtime, controller, target, actions, surfaceKey } = request;
  const actionIds = sortedBlockedActionIds(actions);
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${target}|no-progress-cap|${surfaceKey}`,
    title: `No-progress dispatch cap reached: ${runtime.adopted.pair.label}`,
    body: `${actionIds.join(', ')} settled without progress ${NO_PROGRESS_DISPATCH_CAP} re-dispatches running; the step's postcondition surface has not moved. Operator decision required.`,
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'bench',
      target: runtime.adopted.pair.label,
      reason: `no-progress dispatch cap reached for ${actionIds.join(', ')}`
    }
  });
  return benchWithKey(controller, {
    reason: `no-progress dispatch cap reached for ${actionIds.join(', ')}`,
    exitClass: NO_PROGRESS_CAP_EXIT_CLASS,
    key: surfaceKey,
    retryable: false,
    resume: benchResumeFingerprintFromPostcondition(actions, controller.capture),
    postconditionActions: actions
  });
}

// Only an end that went unobserved has a started delivery to re-observe. An undelivered submission
// never started, and a clear whose successor session was never seen never evidenced a start, so
// neither carries a delivery and neither can later claim its pass ended.
function ownedDeliveryEvidence(
  result: Extract<DispatchActionsResult, { kind: 'undelivered' } | { kind: 'end-unobserved' }>
): { ownerDelivery?: BenchOwnerDelivery } {
  if (result.kind !== 'end-unobserved' || result.started === undefined) return {};
  return { ownerDelivery: benchOwnerDelivery(result.started) };
}

async function handleDispatchResult(request: {
  readonly runtime: PairIterationRuntime;
  readonly controller: BenchController;
  readonly result: Awaited<ReturnType<typeof dispatchActions>>;
  readonly actions: readonly DriveAction[];
  readonly target: string;
}): Promise<PairIterationResult> {
  const { runtime, controller, result, actions, target } = request;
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
      retryable: true,
      reprobe: true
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
      owner: benchActionRef(result.action),
      ownerSessionId: runtime.adopted.pair.slots[result.action.slot].sessionId,
      ...ownedDeliveryEvidence(result),
      resume: benchResumeFingerprintFromCapture(postDispatch)
    });
  }
  if (result === 'no-progress' || result === 'blocked') {
    actions.forEach((action) => narrateModelTaskFailureRoute(runtime, action));
    if (result === 'blocked') {
      await notifyDispatchBlocked(runtime, controller, actions);
      return bench(controller, 'dispatch blocked', 'blocked');
    }
    // Keyed on the surface the step failed to produce, never on the pair's whole state: an owned-
    // pending storm, a neighbour's footprint acquisition, or a pane status blip changes the state
    // fingerprint without changing anything this prompt could act on, and re-sending on that churn
    // is what burned 14 identical dispatches on one step. Not retryable either — the cooldown retry
    // is the same identical re-send one pass later.
    const postDispatch = await refreshIterationCapture(runtime);
    const surfaceKey = benchPostconditionSurfaceKey(actions, postDispatch);
    countNoProgressDispatch(runtime.operational, target, surfaceKey);
    return benchWithKey(controller, {
      reason: 'dispatch stopped without progress',
      exitClass: 'no-progress',
      key: surfaceKey,
      retryable: false,
      resume: benchResumeFingerprintFromPostcondition(actions, postDispatch),
      postconditionActions: actions
    });
  }
  if (result === 'stop') return bench(controller, 'c-fix-cap', 'delivery-stop');
  return result;
}

async function notifyDispatchBlocked(
  runtime: PairIterationRuntime,
  controller: BenchController,
  actions: readonly DriveAction[]
): Promise<void> {
  const actionIds = sortedBlockedActionIds(actions);
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${targetKey(runtime.adopted.target)}|dispatch-blocked|${controller.stateKey}|${actionIds.join(',')}`,
    title: `Pair dispatch blocked: ${runtime.adopted.pair.label}`,
    body: `Blocked actions: ${actionIds.join(', ')}. Resumes when the pair state changes.`,
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'bench',
      target: runtime.adopted.pair.label,
      reason: `dispatch blocked for ${actionIds.join(', ')}`
    }
  });
}

export function sortedBlockedActionIds(actions: readonly DriveAction[]): readonly string[] {
  return actions.map((action) => action.id).sort();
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
  // A transport failure clears in the connector, not in the pair, so this bench re-probes on its own
  // bounded cooldown. Keying it on a state change parked ready lanes indefinitely after a settled-
  // pane read blipped twice while the pane was streaming.
  return benchWithKey(controller, {
    reason: 'command transport failure',
    exitClass: 'command-transport',
    key: controller.stateKey,
    retryable: true,
    reprobe: true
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
