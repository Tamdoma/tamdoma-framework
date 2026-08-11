import type { PaneLayoutObservation } from './command-boundaries';
import type { PaneNarrationContext } from './connector-contract';
import { retryReadOnlyHerdrCommand } from './connector-contract';
import { SNAPSHOT_TIMEOUT_MS } from './driver-model';
import type { HerdrRuntimeContext, WaitRequest } from './herdr-runtime-context';
import { command } from './herdr-runtime-context';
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
