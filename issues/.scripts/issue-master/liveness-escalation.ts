import type { HealthState, JsonValue } from './liveness-model';
import { BoundaryParseError, DEADMAN_MS } from './liveness-model';
import {
  asArray,
  asNullableString,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  required
} from './liveness-policy';

export const ESCALATION_HOLD_MS = DEADMAN_MS;
export const ESCALATION_REPEAT_MS = 7_200_000;
export const ISSUE_MASTER_ESCALATION_EXTENSION_KEY = 'issue_master_escalation';
export const ISSUE_MASTER_ESCALATION_PROTOCOL = 'issue-master-escalation/v1';

export type UnhealthyKind = 'ambiguous' | 'dead';

export interface EscalationEpisode {
  first_unhealthy_at: string;
  last_kind: UnhealthyKind;
  last_reasons: readonly string[];
  last_escalated_at: string | null;
}

export interface EscalationState {
  protocol: typeof ISSUE_MASTER_ESCALATION_PROTOCOL;
  episode: EscalationEpisode | null;
}

export interface EscalationPayloadFacts {
  firstUnhealthyAt: string;
  kind: UnhealthyKind;
  muteMs: number;
  reasons: readonly string[];
}

export type EscalationEvaluation =
  | { action: 'none'; observedState: EscalationState }
  | {
      action: 'all-clear';
      observedState: EscalationState;
      deliveredState: EscalationState;
      payloadFacts: EscalationPayloadFacts;
    }
  | {
      action: 'escalate';
      observedState: EscalationState;
      deliveredState: EscalationState;
      payloadFacts: EscalationPayloadFacts;
    };

export interface EscalationRequest {
  escalationState: EscalationState;
  health: HealthState;
  holdMs: number;
  nowMs: number;
  repeatMs: number;
}

export function emptyIssueMasterEscalationState(): EscalationState {
  return { protocol: ISSUE_MASTER_ESCALATION_PROTOCOL, episode: null };
}

function parseEscalationEpisode(value: JsonValue, field: string): EscalationEpisode {
  const record = asObject(value, field);
  assertExactKeys(record, ['first_unhealthy_at', 'last_kind', 'last_reasons', 'last_escalated_at'], field);
  return {
    first_unhealthy_at: asString(required(record, 'first_unhealthy_at', field), `${field}.first_unhealthy_at`),
    last_kind: assertOneOf(
      asString(required(record, 'last_kind', field), `${field}.last_kind`),
      ['ambiguous', 'dead'] as const,
      `${field}.last_kind`
    ),
    last_reasons: asArray(required(record, 'last_reasons', field), `${field}.last_reasons`).map((entry, index) =>
      asString(entry, `${field}.last_reasons[${index}]`)
    ),
    last_escalated_at: asNullableString(required(record, 'last_escalated_at', field), `${field}.last_escalated_at`)
  };
}

export function parseIssueMasterEscalationState(extensions: Readonly<Record<string, JsonValue>>): EscalationState {
  const raw = extensions[ISSUE_MASTER_ESCALATION_EXTENSION_KEY];
  if (raw === undefined) return emptyIssueMasterEscalationState();
  const field = ISSUE_MASTER_ESCALATION_EXTENSION_KEY;
  const record = asObject(raw, field);
  assertExactKeys(record, ['protocol', 'episode'], field);
  const protocol = asString(required(record, 'protocol', field), `${field}.protocol`);
  if (protocol !== ISSUE_MASTER_ESCALATION_PROTOCOL) {
    throw new BoundaryParseError(
      'json',
      `${field}.protocol`,
      `expected ${ISSUE_MASTER_ESCALATION_PROTOCOL}, got ${JSON.stringify(protocol)}`
    );
  }
  const episode = required(record, 'episode', field);
  return {
    protocol: ISSUE_MASTER_ESCALATION_PROTOCOL,
    episode: episode === null ? null : parseEscalationEpisode(episode, `${field}.episode`)
  };
}

export function writeIssueMasterEscalationState(
  extensions: Readonly<Record<string, JsonValue>>,
  state: EscalationState
): Readonly<Record<string, JsonValue>> {
  return {
    ...extensions,
    [ISSUE_MASTER_ESCALATION_EXTENSION_KEY]: {
      protocol: state.protocol,
      episode:
        state.episode === null
          ? null
          : {
              first_unhealthy_at: state.episode.first_unhealthy_at,
              last_kind: state.episode.last_kind,
              last_reasons: [...state.episode.last_reasons],
              last_escalated_at: state.episode.last_escalated_at
            }
    }
  };
}

function unhealthyKind(health: HealthState): UnhealthyKind | null {
  return health.kind === 'ambiguous' || health.kind === 'dead' ? health.kind : null;
}

function escalationDue(episode: EscalationEpisode, request: EscalationRequest): boolean {
  return episode.last_escalated_at === null
    ? request.nowMs - Date.parse(episode.first_unhealthy_at) >= request.holdMs
    : request.nowMs - Date.parse(episode.last_escalated_at) >= request.repeatMs;
}

function escalationFacts(episode: EscalationEpisode, nowMs: number): EscalationPayloadFacts {
  return {
    firstUnhealthyAt: episode.first_unhealthy_at,
    kind: episode.last_kind,
    muteMs: nowMs - Date.parse(episode.first_unhealthy_at),
    reasons: episode.last_reasons
  };
}

function closeEpisode(previousEpisode: EscalationEpisode | null, nowMs: number): EscalationEvaluation {
  if (previousEpisode === null || previousEpisode.last_escalated_at === null) {
    return { action: 'none', observedState: emptyIssueMasterEscalationState() };
  }
  return {
    action: 'all-clear',
    observedState: { protocol: ISSUE_MASTER_ESCALATION_PROTOCOL, episode: previousEpisode },
    deliveredState: emptyIssueMasterEscalationState(),
    payloadFacts: escalationFacts(previousEpisode, nowMs)
  };
}

export function evaluateEscalation(request: EscalationRequest): EscalationEvaluation {
  const previousEpisode = request.escalationState.episode;
  const kind = unhealthyKind(request.health);
  if (kind === null) return closeEpisode(previousEpisode, request.nowMs);
  const episode: EscalationEpisode = {
    first_unhealthy_at: previousEpisode?.first_unhealthy_at ?? new Date(request.nowMs).toISOString(),
    last_kind: kind,
    last_reasons: [...request.health.reasons],
    last_escalated_at: previousEpisode?.last_escalated_at ?? null
  };
  const observedState: EscalationState = { protocol: ISSUE_MASTER_ESCALATION_PROTOCOL, episode };
  if (!escalationDue(episode, request)) return { action: 'none', observedState };
  return {
    action: 'escalate',
    observedState,
    deliveredState: {
      protocol: ISSUE_MASTER_ESCALATION_PROTOCOL,
      episode: { ...episode, last_escalated_at: new Date(request.nowMs).toISOString() }
    },
    payloadFacts: escalationFacts(episode, request.nowMs)
  };
}
