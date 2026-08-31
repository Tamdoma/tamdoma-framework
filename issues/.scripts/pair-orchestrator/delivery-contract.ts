import type { AgentStatus } from './command-boundaries';
import { AGENT_STATUSES, asObject, asString, assertOneOf, parseJson, required } from './command-boundaries';

export const AGENT_PROMPT_ERROR_CODES = ['agent_not_ready', 'agent_prompt_stalled'] as const;

export type AgentPromptErrorCode = (typeof AGENT_PROMPT_ERROR_CODES)[number];

export const WORKING_AGENT_PROMPT_TIMEOUT_MS = 10_000;

type JsonValue = boolean | null | number | string | JsonValue[] | { readonly [key: string]: JsonValue };

export interface CommandFailureEvidence {
  readonly operation: string;
  readonly args: readonly string[];
  readonly cwd: string;
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
}

export type StagedDeliveryEvidence =
  | { readonly kind: 'empty-input' }
  | { readonly body: string; readonly kind: 'prompt-own-staging' }
  | { readonly body: string; readonly kind: 'occupied-input' }
  | { readonly kind: 'non-input'; readonly reason: string }
  | { readonly kind: 'surface-read-failure'; readonly reason: string }
  | { readonly body: string; readonly kind: 'raw-own-staging' }
  | { readonly body: string; readonly kind: 'unconfirmed-raw-staging' };

// The result of completing a delivery whose transport failed after the composer already accepted
// the driver's own prompt text. Only 'submitted' means the pane now owns the turn.
export type StagedDeliveryCompletion =
  | { readonly kind: 'no-claim' }
  | { readonly kind: 'surface-mismatch'; readonly reason: string }
  | { readonly action: string; readonly kind: 'submitted'; readonly promptHead: string };

export type DeliveryOutcome =
  | { readonly kind: 'delivered' }
  | {
      readonly kind: 'failed-delivery';
      readonly paneId: string;
      readonly action: string;
      readonly staged: StagedDeliveryEvidence;
      readonly command: CommandFailureEvidence;
    };

export function bareAgentPromptArguments(paneId: string, text: string): readonly string[] {
  return ['agent', 'prompt', paneId, text];
}

export function workingAgentPromptArguments(paneId: string, text: string, timeoutMs: number): readonly string[] {
  return [...bareAgentPromptArguments(paneId, text), '--wait', '--until', 'working', '--timeout', String(timeoutMs)];
}

export function settledAgentPromptArguments(paneId: string, text: string, timeoutMs: number): readonly string[] {
  return [
    ...bareAgentPromptArguments(paneId, text),
    '--wait',
    '--until',
    'idle',
    '--until',
    'done',
    '--until',
    'blocked',
    '--timeout',
    String(timeoutMs)
  ];
}

export function classifyAgentPromptError(output: {
  readonly stdout: string;
  readonly stderr: string;
}): AgentPromptErrorCode | null {
  return (
    [output.stdout, output.stderr]
      .map(parseAgentPromptErrorCode)
      .find((code): code is AgentPromptErrorCode => code !== null) ?? null
  );
}

export function parseHerdrAgentResult(raw: string, source: string): AgentStatus {
  const envelope = asObject(parseJson(raw, source), source);
  const result = asObject(required(envelope, 'result', source), `${source}.result`);
  const agent = asObject(required(result, 'agent', `${source}.result`), `${source}.result.agent`);
  return assertOneOf(
    asString(required(agent, 'agent_status', `${source}.result.agent`), `${source}.result.agent.agent_status`),
    AGENT_STATUSES,
    `${source}.result.agent.agent_status`
  );
}

export function workingAgentPromptResultFailure(raw: string, source: string): string | null {
  try {
    const status = parseHerdrAgentResult(raw, source);
    return status === 'working' ? null : `agent prompt returned ${status} instead of working`;
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return error.message;
  }
}

// Only an idle agent matches herdr's own stalled-prompt shape, whose message states that the status
// is idle. A done, blocked or unrecognized status is a different observation about a pane that was
// never claimed to be waiting, so it keeps the failed-delivery path.
export function deliveredIdleAgentPrompt(raw: string, source: string): boolean {
  try {
    return parseHerdrAgentResult(raw, source) === 'idle';
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return false;
  }
}

function parseAgentPromptErrorCode(raw: string): AgentPromptErrorCode | null {
  if (raw.trim().length === 0) return null;
  try {
    return findAgentPromptErrorCode(JSON.parse(raw) as JsonValue);
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

function findAgentPromptErrorCode(value: JsonValue): AgentPromptErrorCode | null {
  if (Array.isArray(value))
    return value.map(findAgentPromptErrorCode).find((code): code is AgentPromptErrorCode => code !== null) ?? null;
  if (value === null || typeof value !== 'object') return null;
  const code = value.code;
  if (code === 'agent_not_ready' || code === 'agent_prompt_stalled') return code;
  return (
    Object.values(value)
      .map(findAgentPromptErrorCode)
      .find((nested): nested is AgentPromptErrorCode => nested !== null) ?? null
  );
}

export function normalizePendingPayload(text: string): string {
  return text.replace(/\r\n/g, '\n').trim();
}

export function normalizeCommandFailure(evidence: CommandFailureEvidence): CommandFailureEvidence {
  return { ...evidence, args: [...evidence.args] };
}

export function stagedEvidenceFromPromptSurface(
  surface:
    | { readonly kind: 'empty-input' }
    | { readonly body: string; readonly kind: 'occupied-input' }
    | { readonly kind: 'non-input'; readonly reason: string },
  pendingPayload: string
): StagedDeliveryEvidence {
  if (surface.kind === 'empty-input') return surface;
  if (surface.kind === 'non-input') return surface;
  return normalizePendingPayload(surface.body) === normalizePendingPayload(pendingPayload)
    ? { kind: 'prompt-own-staging', body: surface.body }
    : surface;
}

export function failedDelivery(request: {
  readonly paneId: string;
  readonly action: string;
  readonly staged: StagedDeliveryEvidence;
  readonly command: CommandFailureEvidence;
}): Extract<DeliveryOutcome, { kind: 'failed-delivery' }> {
  return { kind: 'failed-delivery', ...request, command: normalizeCommandFailure(request.command) };
}
