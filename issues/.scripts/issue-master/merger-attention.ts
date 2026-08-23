import { createHash } from 'node:crypto';
import type { SessionSnapshot, SnapshotAgent } from '../pair-orchestrator';
import { comparableAbsolutePath, MERGER_TAB_LABEL } from '../merge-drain/herdr-boundaries';
import type { JsonValue } from './liveness-model';
import { BoundaryParseError } from './liveness-model';
import { asObject, asString, assertExactKeys, required } from './json-boundary';

export const ISSUE_MASTER_MERGER_ATTENTION_EXTENSION_KEY = 'issue_master_merger_attention';
export const ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL = 'issue-master-merger-attention/v1';
export const MERGER_QUESTION_LIMIT = 240;

// A type alias (not an interface) so the attention record stays assignable to JsonValue for
// fingerprinting and extension writes.
export type MergerAttention = {
  key: string;
  question: string;
};

export interface MergerAttentionState {
  protocol: typeof ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL;
  current: MergerAttention | null;
  delivered_key: string | null;
}

export function emptyMergerAttentionState(): MergerAttentionState {
  return { protocol: ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL, current: null, delivered_key: null };
}

function parseAttention(value: JsonValue, field: string): MergerAttention {
  const record = asObject(value, field);
  assertExactKeys(record, ['key', 'question'], field);
  return {
    key: asString(required(record, 'key', field), `${field}.key`),
    question: asString(required(record, 'question', field), `${field}.question`)
  };
}

export function parseMergerAttentionState(extensions: Readonly<Record<string, JsonValue>>): MergerAttentionState {
  const raw = extensions[ISSUE_MASTER_MERGER_ATTENTION_EXTENSION_KEY];
  if (raw === undefined) return emptyMergerAttentionState();
  const field = ISSUE_MASTER_MERGER_ATTENTION_EXTENSION_KEY;
  const record = asObject(raw, field);
  assertExactKeys(record, ['protocol', 'current', 'delivered_key'], field);
  const protocol = asString(required(record, 'protocol', field), `${field}.protocol`);
  if (protocol !== ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL)
    throw new BoundaryParseError(
      'json',
      `${field}.protocol`,
      `expected ${ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL}, got ${JSON.stringify(protocol)}`
    );
  const rawCurrent = required(record, 'current', field);
  const rawDelivered = required(record, 'delivered_key', field);
  return {
    protocol: ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL,
    current: rawCurrent === null ? null : parseAttention(rawCurrent, `${field}.current`),
    delivered_key: rawDelivered === null ? null : asString(rawDelivered, `${field}.delivered_key`)
  };
}

export function writeMergerAttentionState(
  extensions: Readonly<Record<string, JsonValue>>,
  state: MergerAttentionState
): Readonly<Record<string, JsonValue>> {
  return {
    ...extensions,
    [ISSUE_MASTER_MERGER_ATTENTION_EXTENSION_KEY]: {
      protocol: state.protocol,
      current: state.current === null ? null : { key: state.current.key, question: state.current.question },
      delivered_key: state.delivered_key
    }
  };
}

export function mergerAttentionQuestion(detectionSurface: string): string {
  return [...detectionSurface]
    .map((ch) => (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127 ? ' ' : ch))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(-MERGER_QUESTION_LIMIT)
    .trim();
}

export function mergerAttentionKey(paneId: string, question: string): string {
  return createHash('sha256').update(`${paneId}|${question}`).digest('hex');
}

export interface MergerAttentionObservationRequest {
  controlRoot: string;
  workspaceId: string;
  snapshot: SessionSnapshot;
  readDetectionSurface: (paneId: string) => string;
}

function controlRootMergerAgents(request: MergerAttentionObservationRequest): readonly SnapshotAgent[] {
  const { snapshot, workspaceId, controlRoot } = request;
  const root = comparableAbsolutePath(controlRoot);
  const tabs = snapshot.tabs.filter(
    (tab) =>
      tab.workspaceId === workspaceId &&
      tab.label === MERGER_TAB_LABEL &&
      snapshot.agents.some((agent) => agent.tabId === tab.tabId && comparableAbsolutePath(agent.cwd) === root)
  );
  if (tabs.length !== 1) return [];
  return snapshot.agents.filter((agent) => agent.tabId === tabs[0].tabId && comparableAbsolutePath(agent.cwd) === root);
}

// A blocked merger host is itself the merge-interaction-in-flight evidence, so the merge-drain lock
// probe named alongside it in the T13 design is redundant for attention: every lock-held-and-blocked
// state is already covered, and a blocked merger outside a drained merge (manual /merge-issue
// grilling) must wake the issue-master too. Ambiguous merger identity (duplicate tabs or agents)
// yields no attention rather than an error because observation runs inside the watchdog poll cycle.
export function observeMergerAttention(request: MergerAttentionObservationRequest): MergerAttention | null {
  const agents = controlRootMergerAgents(request);
  if (agents.length !== 1 || agents[0].status !== 'blocked') return null;
  const question = mergerAttentionQuestion(request.readDetectionSurface(agents[0].paneId));
  return { key: mergerAttentionKey(agents[0].paneId, question), question };
}
