#!/usr/bin/env bun

import * as path from 'path';
import type {
  AgentStatus,
  PaneLayoutObservation,
  PaneListEntry,
  SessionSnapshot,
  SnapshotAgent,
  SnapshotLayout,
  SnapshotLayoutPane,
  SnapshotRect,
  SnapshotTab
} from './command-boundaries';
import {
  AGENT_STATUSES,
  BoundaryParseError,
  OrchestratorRefusalError,
  asArray,
  asNumber,
  asObject,
  asString,
  assertOneOf,
  optional,
  parseJson,
  parseSnapshotAgent,
  parseSnapshotRect,
  refuse,
  required
} from './command-boundaries';
import type { JsonObject, JsonValue, RuntimeKind, Slot } from './driver-model';

export function parseSnapshotLayout(value: JsonValue, index: number): SnapshotLayout {
  const field = `snapshot.layouts[${index}]`;
  const record = asObject(value, field);
  return {
    tabId: asString(required(record, 'tab_id', field), `${field}.tab_id`),
    workspaceId: asString(required(record, 'workspace_id', field), `${field}.workspace_id`),
    panes: asArray(required(record, 'panes', field), `${field}.panes`).map((pane, paneIndex): SnapshotLayoutPane => {
      const paneField = `${field}.panes[${paneIndex}]`;
      const paneRecord = asObject(pane, paneField);
      return {
        paneId: asString(required(paneRecord, 'pane_id', paneField), `${paneField}.pane_id`),
        rect: parseSnapshotRect(required(paneRecord, 'rect', paneField), `${paneField}.rect`)
      };
    })
  };
}

export function parseSnapshotTab(value: JsonValue, index: number): SnapshotTab {
  const field = `snapshot.tabs[${index}]`;
  const record = asObject(value, field);
  return {
    tabId: asString(required(record, 'tab_id', field), `${field}.tab_id`),
    workspaceId: asString(required(record, 'workspace_id', field), `${field}.workspace_id`),
    label: asString(required(record, 'label', field), `${field}.label`)
  };
}

export function parseSnapshotEnvelope(raw: string, source = 'herdr api snapshot'): SessionSnapshot {
  let envelope: JsonObject;
  try {
    envelope = asObject(parseJson(raw, source), source);
    const result = asObject(required(envelope, 'result', source), `${source}.result`);
    const type = asString(required(result, 'type', `${source}.result`), `${source}.result.type`);
    if (type !== 'session_snapshot')
      throw new BoundaryParseError('snapshot', source, `expected session_snapshot, got ${type}`);
    const snapshot = asObject(required(result, 'snapshot', `${source}.result`), `${source}.result.snapshot`);
    const panes = asArray(required(snapshot, 'panes', 'snapshot'), 'snapshot.panes').map((pane, index): string => {
      const paneRecord = asObject(pane, `snapshot.panes[${index}]`);
      return asString(required(paneRecord, 'pane_id', `snapshot.panes[${index}]`), `snapshot.panes[${index}].pane_id`);
    });
    return {
      id: asString(required(envelope, 'id', source), `${source}.id`),
      agents: asArray(required(snapshot, 'agents', 'snapshot'), 'snapshot.agents').flatMap((value, index) => {
        const agent = parseSnapshotAgent(value, index);
        return agent === null ? [] : [agent];
      }),
      layouts: asArray(required(snapshot, 'layouts', 'snapshot'), 'snapshot.layouts').map(parseSnapshotLayout),
      tabs: asArray(required(snapshot, 'tabs', 'snapshot'), 'snapshot.tabs').map(parseSnapshotTab),
      paneIds: panes,
      protocol: asNumber(required(snapshot, 'protocol', 'snapshot'), 'snapshot.protocol'),
      version: asString(required(snapshot, 'version', 'snapshot'), 'snapshot.version')
    };
  } catch (error) {
    if (error instanceof OrchestratorRefusalError) throw error;
    if (error instanceof BoundaryParseError) {
      refuse('snapshot-envelope', error.message, { source });
    }
    throw error;
  }
}

function paneRuntime(
  record: JsonObject,
  sessionRecord: JsonObject | undefined,
  field: string
): RuntimeKind | 'foreign' | undefined {
  const value =
    optional(record, 'agent') ?? (sessionRecord === undefined ? undefined : optional(sessionRecord, 'agent'));
  if (value === undefined) return undefined;
  const agent = asString(value, `${field}.agent`);
  return agent === 'claude' || agent === 'pi' ? agent : 'foreign';
}

export function parsePaneListEntry(value: JsonValue, index: number, source: string): PaneListEntry | null {
  const field = `${source}.result.panes[${index}]`;
  const record = asObject(value, field);
  const sessionValue = optional(record, 'agent_session');
  const sessionRecord = sessionValue === undefined ? undefined : asObject(sessionValue, `${field}.agent_session`);
  const runtime = paneRuntime(record, sessionRecord, field);
  // A foreign-agent pane (codex, ...) shares the herdr instance but can never take a dispatch;
  // it is invisible to the orchestrator, not a boundary violation.
  if (runtime === 'foreign') return null;
  const sessionId =
    sessionRecord === undefined
      ? undefined
      : asString(required(sessionRecord, 'value', `${field}.agent_session`), `${field}.agent_session.value`);
  return {
    paneId: asString(required(record, 'pane_id', field), `${field}.pane_id`),
    tabId: asString(required(record, 'tab_id', field), `${field}.tab_id`),
    workspaceId: asString(required(record, 'workspace_id', field), `${field}.workspace_id`),
    cwd: asString(required(record, 'cwd', field), `${field}.cwd`),
    ...(runtime === undefined ? {} : { runtime }),
    ...(sessionId === undefined ? {} : { sessionId }),
    status:
      optional(record, 'agent_status') === undefined
        ? 'unknown'
        : assertOneOf(
            asString(optional(record, 'agent_status') ?? 'unknown', `${field}.agent_status`),
            AGENT_STATUSES,
            `${field}.agent_status`
          )
  };
}

export function parsePaneListEnvelope(raw: string, source = 'herdr pane list'): readonly PaneListEntry[] {
  try {
    const envelope = asObject(parseJson(raw, source), source);
    const result = asObject(required(envelope, 'result', source), `${source}.result`);
    const type = asString(required(result, 'type', `${source}.result`), `${source}.result.type`);
    if (type !== 'pane_list') throw new BoundaryParseError('pane', source, `expected pane_list, got ${type}`);
    return asArray(required(result, 'panes', `${source}.result`), `${source}.result.panes`).flatMap((entry, index) => {
      const pane = parsePaneListEntry(entry, index, source);
      return pane === null ? [] : [pane];
    });
  } catch (error) {
    if (error instanceof BoundaryParseError) refuse('pane-envelope', error.message, { source });
    throw error;
  }
}

export function parsePaneLayoutEnvelope(raw: string, source = 'herdr pane layout'): PaneLayoutObservation {
  try {
    const envelope = asObject(parseJson(raw, source), source);
    const result = asObject(required(envelope, 'result', source), `${source}.result`);
    const type = asString(required(result, 'type', `${source}.result`), `${source}.result.type`);
    if (type !== 'pane_layout') throw new BoundaryParseError('pane', source, `expected pane_layout, got ${type}`);
    const layout = asObject(required(result, 'layout', `${source}.result`), `${source}.result.layout`);
    return {
      tabId: asString(required(layout, 'tab_id', `${source}.result.layout`), `${source}.result.layout.tab_id`),
      workspaceId: asString(
        required(layout, 'workspace_id', `${source}.result.layout`),
        `${source}.result.layout.workspace_id`
      ),
      panes: asArray(required(layout, 'panes', `${source}.result.layout`), `${source}.result.layout.panes`).map(
        (pane, index): SnapshotLayoutPane => {
          const paneField = `${source}.result.layout.panes[${index}]`;
          const paneRecord = asObject(pane, paneField);
          return {
            paneId: asString(required(paneRecord, 'pane_id', paneField), `${paneField}.pane_id`),
            rect: parseSnapshotRect(required(paneRecord, 'rect', paneField), `${paneField}.rect`)
          };
        }
      )
    };
  } catch (error) {
    if (error instanceof BoundaryParseError) refuse('pane-envelope', error.message, { source });
    throw error;
  }
}

export function normalizeFilesystemPath(value: string): string {
  const normalized = path.resolve(value).replace(/[\\/]+$/, '');
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

export interface PairPane {
  slot: Slot;
  runtime: RuntimeKind;
  sessionId: string;
  status: AgentStatus;
  paneId: string;
  tabId: string;
  workspaceId: string;
  cwd: string;
  rect: SnapshotRect;
}

export interface DiscoveredPair {
  tabId: string;
  workspaceId: string;
  label: string;
  repoRoot: string;
  protocol: number;
  version: string;
  slots: Readonly<Record<Slot, PairPane>>;
}

export function runtimeKind(value: string, snapshot: SessionSnapshot): RuntimeKind {
  if (value === 'claude' || value === 'pi') return value;
  refuse('unknown-runtime', `Unsupported agent runtime ${JSON.stringify(value)}`, {
    protocol: snapshot.protocol,
    version: snapshot.version
  });
}

export function sideBySide(left: SnapshotRect, right: SnapshotRect): boolean {
  const horizontalGap = left.x + left.width <= right.x;
  const verticalOverlap = Math.max(left.y, right.y) < Math.min(left.y + left.height, right.y + right.height);
  return horizontalGap && verticalOverlap;
}

export type DiscoveryOutcome =
  | { kind: 'pair'; pair: DiscoveredPair }
  | { kind: 'refusal'; tabId: string; label: string; error: OrchestratorRefusalError };

export function discoveryOutcomeIdentity(outcome: DiscoveryOutcome): { tabId: string; label: string } {
  return outcome.kind === 'pair'
    ? { tabId: outcome.pair.tabId, label: outcome.pair.label }
    : { tabId: outcome.tabId, label: outcome.label };
}

export function discoverPairOutcomes(
  snapshot: SessionSnapshot,
  repoRoot: string,
  workspaceId: string
): readonly DiscoveryOutcome[] {
  const normalizedRepoRoot = normalizeFilesystemPath(repoRoot);
  const candidateTabIds = [
    ...new Set(
      snapshot.agents
        .filter(
          (agent) => agent.workspaceId === workspaceId && normalizeFilesystemPath(agent.cwd) === normalizedRepoRoot
        )
        .map((agent) => agent.tabId)
    )
  ];
  return candidateTabIds.map((tabId): DiscoveryOutcome => {
    try {
      return { kind: 'pair', pair: discoverTab(snapshot, tabId, normalizedRepoRoot) };
    } catch (error) {
      if (!(error instanceof OrchestratorRefusalError)) throw error;
      return { kind: 'refusal', tabId, label: snapshot.tabs.find((tab) => tab.tabId === tabId)?.label ?? tabId, error };
    }
  });
}

export function discoverPairs(
  snapshot: SessionSnapshot,
  repoRoot: string,
  workspaceId: string
): readonly DiscoveredPair[] {
  return discoverPairOutcomes(snapshot, repoRoot, workspaceId).map((outcome): DiscoveredPair => {
    if (outcome.kind === 'refusal') throw outcome.error;
    return outcome.pair;
  });
}

function pairAgents(snapshot: SessionSnapshot, tabId: string, normalizedRepoRoot: string): readonly SnapshotAgent[] {
  const agents = snapshot.agents.filter((agent) => agent.tabId === tabId);
  const details = { protocol: snapshot.protocol, version: snapshot.version };
  if (agents.length !== 2)
    refuse('pair-count', `Expected exactly two agents in tab ${tabId}, got ${agents.length}`, details);
  if (agents.some((agent) => normalizeFilesystemPath(agent.cwd) !== normalizedRepoRoot))
    refuse('mixed-repo', `Agent cwd mismatch in tab ${tabId}`, details);
  return agents;
}

function pairLayout(snapshot: SessionSnapshot, tabId: string): SnapshotLayout {
  const details = { protocol: snapshot.protocol, version: snapshot.version };
  const layout = snapshot.layouts.find((entry) => entry.tabId === tabId);
  if (layout === undefined) refuse('missing-layout-entry', `Missing layout for tab ${tabId}`, details);
  if (layout.panes.length !== 2)
    refuse('extra-pane', `Expected exactly two layout panes in tab ${tabId}, got ${layout.panes.length}`, details);
  return layout;
}

function joinedPairPanes(
  snapshot: SessionSnapshot,
  tabId: string,
  agents: SessionSnapshot['agents'],
  layout: SessionSnapshot['layouts'][number]
): readonly Omit<PairPane, 'slot'>[] {
  const details = { protocol: snapshot.protocol, version: snapshot.version };
  return agents
    .map((agent): Omit<PairPane, 'slot'> => {
      const layoutPane = layout.panes.find((pane) => pane.paneId === agent.paneId);
      if (layoutPane === undefined)
        refuse('missing-layout-entry', `Missing geometry for pane ${agent.paneId} in tab ${tabId}`, details);
      return {
        runtime: runtimeKind(agent.agent, snapshot),
        sessionId: agent.sessionId,
        status: agent.status,
        paneId: agent.paneId,
        tabId: agent.tabId,
        workspaceId: agent.workspaceId,
        cwd: normalizeFilesystemPath(agent.cwd),
        rect: layoutPane.rect
      };
    })
    .sort((left, right) => left.rect.x - right.rect.x);
}

function assertPairGeometry(snapshot: SessionSnapshot, tabId: string, joined: readonly Omit<PairPane, 'slot'>[]): void {
  const details = { protocol: snapshot.protocol, version: snapshot.version };
  if (joined[0].rect.x === joined[1].rect.x)
    refuse('ambiguous-geometry', `Pane x coordinates are equal in tab ${tabId}`, details);
  if (!sideBySide(joined[0].rect, joined[1].rect))
    refuse('stacked-layout', `Panes are not side-by-side in tab ${tabId}`, details);
}

function pairTab(snapshot: SessionSnapshot, tabId: string): SnapshotTab {
  const tab = snapshot.tabs.find((entry) => entry.tabId === tabId);
  if (tab === undefined || tab.label.length === 0 || tab.label !== tab.label.trim())
    refuse('invalid-tab-label', `Tab ${tabId} does not have a clean non-empty label`, {
      protocol: snapshot.protocol,
      version: snapshot.version
    });
  return tab;
}

export function discoverTab(snapshot: SessionSnapshot, tabId: string, normalizedRepoRoot: string): DiscoveredPair {
  const agents = pairAgents(snapshot, tabId, normalizedRepoRoot);
  const layout = pairLayout(snapshot, tabId);
  if (agents[0].workspaceId !== agents[1].workspaceId || layout.workspaceId !== agents[0].workspaceId) {
    refuse('workspace-mismatch', `Workspace identity mismatch in tab ${tabId}`, {
      protocol: snapshot.protocol,
      version: snapshot.version
    });
  }
  const joined = joinedPairPanes(snapshot, tabId, agents, layout);
  assertPairGeometry(snapshot, tabId, joined);
  const tab = pairTab(snapshot, tabId);
  return {
    tabId,
    workspaceId: agents[0].workspaceId,
    label: tab.label,
    repoRoot: normalizedRepoRoot,
    protocol: snapshot.protocol,
    version: snapshot.version,
    slots: {
      a: { ...joined[0], slot: 'a' },
      b: { ...joined[1], slot: 'b' }
    }
  };
}
