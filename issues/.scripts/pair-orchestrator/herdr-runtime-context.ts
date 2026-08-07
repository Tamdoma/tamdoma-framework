import type {
  AgentStatus,
  CommandRequest,
  PaneLayoutObservation,
  PaneListEntry,
  SessionSnapshot
} from './command-boundaries';
import { BoundaryParseError, CommandExecutionError } from './command-boundaries';
import type { HostEffects, OperationalState, PaneNarrationContext, PromptExpectation } from './connector-contract';
import { classifyPromptSurface, retryReadOnlyHerdrCommand, stripFaintGhostText } from './connector-contract';
import {
  CommandAbortedError,
  UnsafePromptSurfaceError,
  isAgentNotReadyFailure,
  isAgentPromptStalledFailure,
  promptFailedDeliveryError,
  rawDeliveryAttemptError,
  requireRetainedCommandFailure,
  retainCommandFailure,
  requireWorkingAgentPromptResult
} from './diagnostics-boundaries';
import type { StagedDeliveryEvidence } from './delivery-contract';
import {
  WORKING_AGENT_PROMPT_TIMEOUT_MS,
  bareAgentPromptArguments,
  normalizePendingPayload,
  parseHerdrAgentResult,
  stagedEvidenceFromPromptSurface,
  workingAgentPromptArguments
} from './delivery-contract';
import { PROMPT_TIMEOUT_MS, SETTLE_TIMEOUT_MS, SNAPSHOT_TIMEOUT_MS } from './driver-model';
import { emitOperationalNarration } from './narration';
import type { PairPane } from './pair-discovery';
import { parsePaneLayoutEnvelope, parsePaneListEnvelope, parseSnapshotEnvelope } from './pair-discovery';
import type { SubmittedPrompt } from './postcondition-policy';
import type { TranscriptBaseline, TranscriptMatchResult, TranscriptUserTurn } from './prompt-templates';
import { normalizedPromptHead } from './prompt-templates';
import type { TranscriptSource } from './transcript-policy';
import { captureTranscriptBaseline, matchTranscriptUserTurn } from './transcript-policy';
import type { DeliveredPendingStart } from './adoption-lock-policy';

type HerdrRuntimeEffects = Pick<
  HostEffects,
  'appendText' | 'execute' | 'log' | 'warn' | 'now' | 'sleep' | 'findTranscript'
>;

export type HerdrRuntimeContext = {
  readonly execRoot: string;
  readonly effects: HerdrRuntimeEffects;
  readonly operational: OperationalState;
  readonly settleDebounceMs: number;
  readonly herdrBinPath: string;
  readonly promptResidueClaims: Map<string, PromptResidueClaim>;
  readonly startObservationTimeoutMs: number;
};

type PromptResidueClaim = {
  readonly action: string;
  readonly paneId: string;
  readonly sessionId: string;
  readonly payload: string;
};

type PaneRequest = {
  readonly paneId: string;
  readonly signal?: AbortSignal;
  readonly narration?: PaneNarrationContext;
};

type WaitRequest = PaneRequest & {
  readonly timeoutMs: number;
};

type PromptSubmissionRequest = {
  readonly pane: PairPane;
  readonly text: string;
  readonly signal?: AbortSignal;
  readonly narration?: PaneNarrationContext;
  readonly expectation?: PromptExpectation;
};

export function command(
  context: HerdrRuntimeContext,
  args: readonly string[],
  timeoutMs: number,
  signal?: AbortSignal
): CommandRequest {
  return { command: context.herdrBinPath, args, cwd: context.execRoot, timeoutMs, signal };
}

function waitTimedOut(error: CommandExecutionError): boolean {
  return /"code"\s*:\s*"timeout"/.test(`${error.stdout}\n${error.stderr}`);
}

export async function abortableSleep(
  context: HerdrRuntimeContext,
  milliseconds: number,
  request: CommandRequest
): Promise<void> {
  if (request.signal === undefined) {
    await context.effects.sleep(milliseconds);
    return;
  }
  const signal = request.signal;
  if (signal.aborted) throw new CommandAbortedError(request, '', '');
  await new Promise<void>((resolve, reject) => {
    const onAbort = (): void => {
      signal.removeEventListener('abort', onAbort);
      reject(new CommandAbortedError(request, '', ''));
    };
    signal.addEventListener('abort', onAbort, { once: true });
    context.effects.sleep(milliseconds).then(
      () => {
        signal.removeEventListener('abort', onAbort);
        resolve();
      },
      (error: Error) => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      }
    );
  });
}

export async function snapshot(
  context: HerdrRuntimeContext,
  signal?: AbortSignal,
  narration?: PaneNarrationContext
): Promise<SessionSnapshot> {
  const request = command(context, ['api', 'snapshot'], SNAPSHOT_TIMEOUT_MS, signal);
  const effects = context.effects;
  const result = await retryReadOnlyHerdrCommand(effects.execute, request, effects, context.operational, narration);
  return retainCommandFailure(() => parseSnapshotEnvelope(result.stdout), request, result);
}

export function paneStatus(current: SessionSnapshot, paneId: string): AgentStatus {
  return current.agents.find((agent) => agent.paneId === paneId)?.status ?? 'unknown';
}

async function paneStillWorking(context: HerdrRuntimeContext, request: PaneRequest): Promise<boolean> {
  const current = await snapshot(context, request.signal, request.narration);
  return paneStatus(current, request.paneId) === 'working';
}

async function rawWait(context: HerdrRuntimeContext, request: WaitRequest): Promise<AgentStatus> {
  const result = await context.effects.execute(
    command(
      context,
      [
        'agent',
        'wait',
        request.paneId,
        '--until',
        'idle',
        '--until',
        'done',
        '--until',
        'blocked',
        '--timeout',
        String(request.timeoutMs)
      ],
      request.timeoutMs + SNAPSHOT_TIMEOUT_MS,
      request.signal
    )
  );
  return parseHerdrAgentResult(result.stdout, `herdr agent wait ${request.paneId}`);
}

async function settleWaitRaw(context: HerdrRuntimeContext, request: WaitRequest): Promise<AgentStatus> {
  for (;;) {
    try {
      return await rawWait(context, request);
    } catch (error) {
      if (
        !(error instanceof CommandExecutionError) ||
        !waitTimedOut(error) ||
        !(await paneStillWorking(context, request))
      ) {
        throw error;
      }
      emitOperationalNarration(context.operational, context.effects, request.narration?.pair ?? 'watch', {
        channel: 'warn',
        kind: 'retry',
        target: request.narration?.target ?? request.paneId,
        reason: `pane ${request.paneId} still working after ${request.timeoutMs}ms settle wait; continuing to wait`
      });
    }
  }
}

async function confirmSettled(
  context: HerdrRuntimeContext,
  request: WaitRequest,
  initialStatus: AgentStatus
): Promise<AgentStatus> {
  let current = initialStatus;
  for (;;) {
    if (current === 'blocked') return current;
    await abortableSleep(
      context,
      context.settleDebounceMs,
      command(context, ['agent', 'wait', request.paneId, '--until', 'idle'], context.settleDebounceMs, request.signal)
    );
    if (!(await paneStillWorking(context, request))) return current;
    emitOperationalNarration(context.operational, context.effects, request.narration?.pair ?? 'watch', {
      channel: 'warn',
      kind: 'retry',
      target: request.narration?.target ?? request.paneId,
      reason: `pane ${request.paneId} resumed working within the settle debounce (mid-turn interruption); continuing to wait`
    });
    current = await settleWaitRaw(context, request);
  }
}

export async function settleWait(context: HerdrRuntimeContext, request: WaitRequest): Promise<AgentStatus> {
  return confirmSettled(context, request, await settleWaitRaw(context, request));
}

export async function confirmSnapshotSettled(
  context: HerdrRuntimeContext,
  request: PaneRequest,
  status: AgentStatus
): Promise<{ kind: 'settled'; status: AgentStatus } | { kind: 'working' }> {
  if (status === 'working' || status === 'unknown') return { kind: 'working' };
  if (status === 'blocked') return { kind: 'settled', status };
  await abortableSleep(
    context,
    context.settleDebounceMs,
    command(context, ['api', 'snapshot'], context.settleDebounceMs, request.signal)
  );
  return (await paneStillWorking(context, request)) ? { kind: 'working' } : { kind: 'settled', status };
}

export async function deliveryTranscript(
  context: HerdrRuntimeContext,
  pane: PairPane
): Promise<TranscriptSource | undefined> {
  try {
    return await context.effects.findTranscript(pane.runtime, pane.sessionId);
  } catch (error) {
    if (error instanceof BoundaryParseError && error.message.includes('missing transcript root')) return undefined;
    throw error;
  }
}

async function transcriptBaseline(
  context: HerdrRuntimeContext,
  pane: PairPane
): Promise<TranscriptBaseline | undefined> {
  return captureTranscriptBaseline(pane.runtime, await deliveryTranscript(context, pane), pane.sessionId);
}

export async function observeTranscriptStart(
  context: HerdrRuntimeContext,
  submission: SubmittedPrompt
): Promise<TranscriptMatchResult<TranscriptUserTurn>> {
  return matchTranscriptUserTurn(
    submission.pane.runtime,
    await deliveryTranscript(context, submission.pane),
    submission.pane.sessionId,
    submission.transcriptBaseline,
    submission.promptHead
  );
}

function promptHead(text: string): string {
  const head = normalizedPromptHead(text);
  if (head.length === 0) throw new Error('Expected a non-empty prompt head');
  return head;
}

// ANSI format lets classifiers drop faint autosuggest ghost text (stripFaintGhostText)
// that a plain-text read would misreport as staged composer input. The detection source
// is herdr's plain-text recognition buffer and ignores --format, so composer reads use
// the rendered visible viewport, which preserves SGR attributes.
function rawReadRequest(context: HerdrRuntimeContext, paneId: string, signal?: AbortSignal): CommandRequest {
  return command(
    context,
    ['pane', 'read', paneId, '--source', 'visible', '--lines', '8', '--format', 'ansi'],
    SNAPSHOT_TIMEOUT_MS,
    signal
  );
}

async function registryInvisibleAgentStatus(
  context: HerdrRuntimeContext,
  snapshot: SessionSnapshot,
  paneId: string
): Promise<AgentStatus | undefined> {
  if (snapshot.agents.some((agent) => agent.paneId === paneId)) return undefined;
  return (await listPanes(context)).find((pane) => pane.paneId === paneId)?.status;
}

async function promptSurface(
  context: HerdrRuntimeContext,
  request: PromptSubmissionRequest
): Promise<{ readonly paneText: string; readonly surface: ReturnType<typeof classifyPromptSurface> }> {
  const readRequest = rawReadRequest(context, request.pane.paneId, request.signal);
  const [current, paneRead] = await Promise.all([
    snapshot(context, request.signal, request.narration),
    retryReadOnlyHerdrCommand(
      context.effects.execute,
      readRequest,
      context.effects,
      context.operational,
      request.narration
    )
  ]);
  const paneText = stripFaintGhostText(paneRead.stdout);
  return {
    paneText,
    surface: classifyPromptSurface(
      current,
      request.pane.paneId,
      paneText,
      await registryInvisibleAgentStatus(context, current, request.pane.paneId)
    )
  };
}

function unsafePromptSurface(
  context: HerdrRuntimeContext,
  request: PromptSubmissionRequest,
  observation: Awaited<ReturnType<typeof promptSurface>>
): UnsafePromptSurfaceError {
  return new UnsafePromptSurfaceError(
    rawReadRequest(context, request.pane.paneId, request.signal),
    observation.paneText,
    JSON.stringify(observation.surface)
  );
}

async function preparePromptSurface(context: HerdrRuntimeContext, request: PromptSubmissionRequest): Promise<void> {
  const claim = context.promptResidueClaims.get(request.pane.paneId);
  context.promptResidueClaims.delete(request.pane.paneId);
  const initial = await promptSurface(context, request);
  if (initial.surface.kind === 'empty-input') return;
  if (
    initial.surface.kind !== 'occupied-input' ||
    normalizePendingPayload(initial.surface.body) !== normalizePendingPayload(request.text) ||
    !matchesPromptResidueClaim(claim, request)
  )
    throw unsafePromptSurface(context, request, initial);
  const paneId = request.pane.paneId;
  const clearRequest = command(context, ['pane', 'send-keys', paneId, 'ctrl+u'], SNAPSHOT_TIMEOUT_MS, request.signal);
  try {
    await context.effects.execute(clearRequest);
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    throw promptFailedDeliveryError(error, request, (await postFailureStagedEvidence(context, request)).staged);
  }
  let cleared: Awaited<ReturnType<typeof promptSurface>>;
  try {
    cleared = await promptSurface(context, request);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    const commandError = requireRetainedCommandFailure(error);
    const reason = error.message;
    throw promptFailedDeliveryError(commandError, request, { kind: 'surface-read-failure', reason });
  }
  if (cleared.surface.kind === 'empty-input') return;
  throw promptFailedDeliveryError(
    unsafePromptSurface(context, request, cleared),
    request,
    stagedEvidenceFromPromptSurface(cleared.surface, request.text)
  );
}

function matchesPromptResidueClaim(claim: PromptResidueClaim | undefined, request: PromptSubmissionRequest): boolean {
  return (
    claim !== undefined &&
    claim.action === (request.narration?.action ?? 'submit-prompt') &&
    claim.paneId === request.pane.paneId &&
    claim.sessionId === request.pane.sessionId &&
    claim.payload === normalizePendingPayload(request.text)
  );
}

function promptResidueClaim(request: PromptSubmissionRequest): PromptResidueClaim {
  return {
    action: request.narration?.action ?? 'submit-prompt',
    paneId: request.pane.paneId,
    sessionId: request.pane.sessionId,
    payload: normalizePendingPayload(request.text)
  };
}

async function postFailureStagedEvidence(
  context: HerdrRuntimeContext,
  request: PromptSubmissionRequest
): Promise<{ readonly staged: StagedDeliveryEvidence; readonly status: AgentStatus | undefined }> {
  try {
    const readRequest = rawReadRequest(context, request.pane.paneId, request.signal);
    const [current, paneRead] = await Promise.all([
      snapshot(context, request.signal, request.narration),
      context.effects.execute(readRequest)
    ]);
    const status =
      current.agents.find((agent) => agent.paneId === request.pane.paneId)?.status ??
      (await registryInvisibleAgentStatus(context, current, request.pane.paneId));
    const surface = classifyPromptSurface(current, request.pane.paneId, stripFaintGhostText(paneRead.stdout), status);
    const staged = stagedEvidenceFromPromptSurface(surface, request.text);
    if (staged.kind === 'prompt-own-staging')
      context.promptResidueClaims.set(request.pane.paneId, promptResidueClaim(request));
    return { staged, status };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    const reason = error.message;
    return { staged: { kind: 'surface-read-failure', reason }, status: undefined };
  }
}

async function rawDelivery(
  context: HerdrRuntimeContext,
  request: PromptSubmissionRequest
): Promise<DeliveredPendingStart> {
  const { pane, text, signal } = request;
  const observation = await promptSurface(context, request);
  if (observation.surface.kind !== 'empty-input') throw unsafePromptSurface(context, request, observation);
  const baseline = await transcriptBaseline(context, pane);
  try {
    await context.effects.execute(
      command(context, ['pane', 'send-text', pane.paneId, text], SNAPSHOT_TIMEOUT_MS, signal)
    );
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    throw rawDeliveryAttemptError(error, {
      paneId: pane.paneId,
      action: request.narration?.action ?? 'submit-prompt',
      staged: { kind: 'unconfirmed-raw-staging', body: text }
    });
  }
  try {
    await context.effects.execute(
      command(context, ['pane', 'send-keys', pane.paneId, 'enter'], SNAPSHOT_TIMEOUT_MS, signal)
    );
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    context.promptResidueClaims.set(request.pane.paneId, promptResidueClaim(request));
    throw rawDeliveryAttemptError(error, {
      paneId: pane.paneId,
      action: request.narration?.action ?? 'submit-prompt',
      staged: { kind: 'raw-own-staging', body: text }
    });
  }
  return {
    kind: 'delivered-pending-start',
    submission: { pane, text, promptHead: promptHead(text), transcriptBaseline: baseline, channel: 'raw-pane' }
  };
}

export async function submitPrompt(
  context: HerdrRuntimeContext,
  request: PromptSubmissionRequest
): Promise<DeliveredPendingStart> {
  const { pane, text, signal } = request;
  const expectation = request.expectation ?? 'start';
  const baseline = await transcriptBaseline(context, pane);
  await preparePromptSurface(context, request);
  // A clear never produces a working turn (claude rotates its session; pi resets in place), so a
  // clear submission must not wait for the working status the runtime will never report.
  const promptRequest =
    expectation === 'clear'
      ? command(context, bareAgentPromptArguments(pane.paneId, text), PROMPT_TIMEOUT_MS + SNAPSHOT_TIMEOUT_MS, signal)
      : command(
          context,
          workingAgentPromptArguments(pane.paneId, text, WORKING_AGENT_PROMPT_TIMEOUT_MS),
          PROMPT_TIMEOUT_MS + SNAPSHOT_TIMEOUT_MS,
          signal
        );
  const delivered: DeliveredPendingStart = {
    kind: 'delivered-pending-start',
    submission: { pane, text, promptHead: promptHead(text), transcriptBaseline: baseline, channel: 'agent-prompt' }
  };
  try {
    const result = await context.effects.execute(promptRequest);
    if (expectation !== 'clear') requireWorkingAgentPromptResult(promptRequest, result, pane.paneId);
    return delivered;
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    return recoverPromptSubmission(context, request, delivered, error);
  }
}

async function recoverPromptSubmission(
  context: HerdrRuntimeContext,
  request: PromptSubmissionRequest,
  delivered: DeliveredPendingStart,
  commandError: CommandExecutionError
): Promise<DeliveredPendingStart> {
  const { pane, narration } = request;
  const evidence = await postFailureStagedEvidence(context, request);
  // A stalled wait is not transport failure when delivery evidence says the turn committed:
  // pi never reports a working status (its registry state is transcript-blind), so a stalled
  // wait over an empty composer is the expected shape of a successful pi delivery, and a pane
  // observed working after the wait deadline committed the turn late (mid-compaction start).
  // Either way the pending-start observation verifies the committed turn. Staged residue still
  // means the prompt never committed and keeps the failed-delivery path.
  const committedDespiteStall =
    (pane.runtime === 'pi' && evidence.staged.kind === 'empty-input') || evidence.status === 'working';
  if (isAgentPromptStalledFailure(commandError) && committedDespiteStall) return delivered;
  if (!isAgentNotReadyFailure(commandError)) {
    throw promptFailedDeliveryError(commandError, request, evidence.staged);
  }
  emitOperationalNarration(context.operational, context.effects, narration?.pair ?? 'watch', {
    channel: 'warn',
    kind: 'retry',
    target: narration?.target ?? pane.paneId,
    reason: `agent prompt rejected for pane ${pane.paneId} (agent_not_ready); delivering as raw pane text`
  });
  return rawDelivery(context, request);
}

export async function listPanes(context: HerdrRuntimeContext): Promise<readonly PaneListEntry[]> {
  const request = command(context, ['pane', 'list'], SNAPSHOT_TIMEOUT_MS);
  const result = await retryReadOnlyHerdrCommand(
    context.effects.execute,
    request,
    context.effects,
    context.operational
  );
  return retainCommandFailure(() => parsePaneListEnvelope(result.stdout), request, result);
}

export async function layout(context: HerdrRuntimeContext, paneId: string): Promise<PaneLayoutObservation> {
  const result = await retryReadOnlyHerdrCommand(
    context.effects.execute,
    command(context, ['pane', 'layout', '--pane', paneId], SNAPSHOT_TIMEOUT_MS),
    context.effects,
    context.operational
  );
  return parsePaneLayoutEnvelope(result.stdout, `herdr pane layout ${paneId}`);
}

export async function readPane(context: HerdrRuntimeContext, paneId: string): Promise<string> {
  const result = await retryReadOnlyHerdrCommand(
    context.effects.execute,
    rawReadRequest(context, paneId),
    context.effects,
    context.operational
  );
  return result.stdout;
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
  return { paneId, timeoutMs: SETTLE_TIMEOUT_MS, signal, narration };
}
