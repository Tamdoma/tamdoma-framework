import type { PaneLayoutObservation } from './command-boundaries';
import type { PaneNarrationContext } from './connector-contract';
import { retryReadOnlyHerdrCommand } from './connector-contract';
import { SNAPSHOT_TIMEOUT_MS } from './driver-model';
import type { StagedDeliveryCompletion } from './delivery-contract';
import { normalizePendingPayload } from './delivery-contract';
import type { HerdrRuntimeContext, WaitRequest } from './herdr-runtime-context';
import { command, promptSurface } from './herdr-runtime-context';
import type { PairPane } from './pair-discovery';
import { normalizedPromptHead } from './prompt-templates';
import { parsePaneLayoutEnvelope } from './pair-discovery';
import { SETTLE_WINDOWS } from './settle-policy';

export async function layout(context: HerdrRuntimeContext, paneId: string): Promise<PaneLayoutObservation> {
  const result = await retryReadOnlyHerdrCommand(
    context.effects.execute,
    command(context, ['pane', 'layout', '--pane', paneId], SNAPSHOT_TIMEOUT_MS),
    context.effects,
    context.operational
  );
  return parsePaneLayoutEnvelope(result.stdout, `herdr pane layout ${paneId}`);
}

export async function notify(context: HerdrRuntimeContext, title: string, body: string): Promise<void> {
  await retryReadOnlyHerdrCommand(
    context.effects.execute,
    command(context, ['notification', 'show', title, '--body', body, '--sound', 'request'], SNAPSHOT_TIMEOUT_MS),
    context.effects,
    context.operational
  );
}

export async function sendText(context: HerdrRuntimeContext, paneId: string, text: string): Promise<void> {
  await context.effects.execute(command(context, ['pane', 'send-text', paneId, text], SNAPSHOT_TIMEOUT_MS));
}

export async function sendKeys(context: HerdrRuntimeContext, paneId: string, keys: string): Promise<void> {
  await context.effects.execute(command(context, ['pane', 'send-keys', paneId, keys], SNAPSHOT_TIMEOUT_MS));
}

export function settledRequest(paneId: string, signal?: AbortSignal, narration?: PaneNarrationContext): WaitRequest {
  return { paneId, timeoutMs: SETTLE_WINDOWS['agent-liveness'].timeoutMs, signal, narration };
}

// A transport failure that lands after the composer accepted the prompt leaves the driver's own
// text staged and unsubmitted: the pane never starts a turn, so its state never changes and the
// pair's one settled-pane retry is spent without ever reaching the pane again. The residue claim
// records exactly what was staged, so a composer still holding that text can be submitted here.
// Anything else — a replaced session, a cleared composer, foreign operator text — is refused.
export async function completeStagedDelivery(
  context: HerdrRuntimeContext,
  pane: PairPane
): Promise<StagedDeliveryCompletion> {
  const claim = context.promptResidueClaims.get(pane.paneId);
  if (claim === undefined) return { kind: 'no-claim' };
  if (claim.sessionId !== pane.sessionId) return { kind: 'surface-mismatch', reason: 'session-replaced' };
  const observation = await promptSurface(context, { pane, text: claim.payload });
  if (observation.surface.kind !== 'occupied-input')
    return {
      kind: 'surface-mismatch',
      reason: observation.surface.kind === 'empty-input' ? 'empty-input' : observation.surface.reason
    };
  if (normalizePendingPayload(observation.surface.body) !== claim.payload)
    return { kind: 'surface-mismatch', reason: 'staged-text-differs' };
  await context.effects.execute(command(context, ['pane', 'send-keys', pane.paneId, 'enter'], SNAPSHOT_TIMEOUT_MS));
  context.promptResidueClaims.delete(pane.paneId);
  return { kind: 'submitted', action: claim.action, promptHead: normalizedPromptHead(claim.payload) };
}
