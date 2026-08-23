import type { AttemptRuntime, PreparedAttempt } from './attempt-runtime';
import { attemptPaneKey } from './attempt-runtime';
import type { FreshCapture } from './postcondition-policy';
import { configuredPromptKey } from './prompt-templates';
import { switchPaneModel } from './model-routing';
import { transcriptEvidence } from './adoption-evidence';
import { BoundaryParseError } from './command-boundaries';
import { readTokenLedgerHistory } from './token-ledger-write';
import { actionPostureRole, IMPLEMENTATION_LANE_SLOT } from './reducer-stage-policy';
import { refreshThermostatAtDispatch, resolveDrillConfig, thermostatPromotionForDispatch } from '../drill/thermostat';

async function prepareThermostatPromotion(runtime: AttemptRuntime, key: string): Promise<'judge' | undefined> {
  if (key !== 'check_review' || runtime.action.slot !== IMPLEMENTATION_LANE_SLOT) return undefined;
  const drillConfig = resolveDrillConfig({ orchestrator: runtime.context.config });
  if (!drillConfig.enabled) return undefined;
  await refreshThermostatAtDispatch({
    controlRoot: runtime.context.execRoot,
    config: drillConfig,
    operational: runtime.context.operational,
    connector: runtime.context.connector,
    effects: runtime.context.effects,
    pairLabel: runtime.adopted.pair.label
  });
  return thermostatPromotionForDispatch({
    config: { orchestrator: runtime.context.config },
    controlRoot: runtime.context.execRoot,
    semanticKey: key,
    slot: runtime.action.slot,
    inspector2Slot: IMPLEMENTATION_LANE_SLOT
  });
}

// The dollar boundary: the pane's cumulative session spend as it stands before this action's prompt.
// Read here rather than at record time because the difference is the pass, and a lifetime-cumulative
// source yields a pass only as a difference between two boundaries.
//
// Read directly rather than through `contextUsageForPane`, which refuses on a transcript boundary
// the driver has other answers for. A transcript that does not yet identify this pane's session has
// no baseline to take, and cost attribution is instrumentation: it may leave a row without a dollar
// figure, never fail the dispatch that row measures.
async function costBaseline(runtime: AttemptRuntime): Promise<number | undefined> {
  const pane = runtime.adopted.pair.slots[runtime.action.slot];
  try {
    const source = await runtime.context.effects.findTranscript(pane.runtime, pane.sessionId);
    const evidence = transcriptEvidence(pane.runtime, source, pane.sessionId, true);
    return evidence.kind === 'usage' ? evidence.usage.cumulativeCostUsd : undefined;
  } catch (error) {
    if (!(error instanceof BoundaryParseError)) throw error;
    runtime.context.effects.warn(
      JSON.stringify({
        event: 'pair-orchestrator-cost-baseline-unavailable',
        slot: runtime.action.slot,
        sessionId: pane.sessionId,
        message: error.message
      })
    );
    return undefined;
  }
}

export async function prepareDispatchModel(runtime: AttemptRuntime, before: FreshCapture): Promise<PreparedAttempt> {
  const key = configuredPromptKey(runtime.action);
  if (key === undefined) return { kind: 'ready', runtime, before };
  const baseline = await costBaseline(runtime);
  const postureRole = actionPostureRole(runtime.action);
  const promotedTo = await prepareThermostatPromotion(runtime, key);
  // The ladder's own history, read from the target's ledger rather than remembered in process, so a
  // restarted driver resumes the escalation where the previous one left it.
  const history = await readTokenLedgerHistory({
    execRoot: runtime.context.execRoot,
    runStatusFilePath: before.statusRead.runStatusFilePath,
    effects: runtime.context.effects
  });
  const switched = await switchPaneModel({
    key,
    actionId: runtime.action.id,
    slot: runtime.action.slot,
    ...(postureRole === undefined ? {} : { postureRole }),
    ...(promotedTo === undefined ? {} : { promotedTo }),
    ...history,
    pane: runtime.pane,
    paneKey: attemptPaneKey(runtime),
    label: runtime.adopted.pair.label,
    status: before.status,
    config: runtime.context.config,
    connector: runtime.context.connector,
    effects: runtime.context.effects,
    operational: runtime.context.operational,
    narration: runtime.narration,
    ...(runtime.context.signal === undefined ? {} : { signal: runtime.context.signal })
  });
  return switched.kind === 'blocked'
    ? { kind: 'result', result: { kind: 'decision', decision: { kind: 'stop', reason: 'blocked' } } }
    : {
        kind: 'ready',
        runtime: {
          ...runtime,
          model: switched.model,
          ...(baseline === undefined ? {} : { costBaselineUsd: baseline })
        },
        before
      };
}
