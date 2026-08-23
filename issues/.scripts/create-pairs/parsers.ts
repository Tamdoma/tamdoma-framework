import type { PairSnapshot, SnapshotAgent, SnapshotLayout, SnapshotPane, SnapshotTab, TargetLocator } from './model';

interface JsonObject {
  readonly [key: string]: JsonValue;
}

type JsonArray = readonly JsonValue[];
type JsonValue = string | number | boolean | null | JsonObject | JsonArray;

function object(value: JsonValue | undefined, field: string): JsonObject {
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    throw new Error(`Expected object at ${field}`);
  return value as JsonObject;
}

function array(value: JsonValue | undefined, field: string): JsonArray {
  if (!Array.isArray(value)) throw new Error(`Expected array at ${field}`);
  return value as JsonArray;
}

function string(value: JsonValue | undefined, field: string): string {
  if (typeof value !== 'string') throw new Error(`Expected string at ${field}`);
  return value;
}

function number(value: JsonValue | undefined, field: string): number {
  if (typeof value !== 'number') throw new Error(`Expected number at ${field}`);
  return value;
}

function json(raw: string, source: string): JsonObject {
  return object(JSON.parse(raw) as JsonValue, source);
}

function result(raw: string, source: string): JsonObject {
  return object(json(raw, source).result, `${source}.result`);
}

export function parseCreatedTab(raw: string): { tabId: string; paneId: string } {
  const value = result(raw, 'herdr tab create');
  return {
    tabId: string(object(value.tab, 'result.tab').tab_id, 'result.tab.tab_id'),
    paneId: string(object(value.root_pane, 'result.root_pane').pane_id, 'result.root_pane.pane_id')
  };
}

export function parseSplitPane(raw: string): string {
  return string(object(result(raw, 'herdr pane split').pane, 'result.pane').pane_id, 'result.pane.pane_id');
}

export function assertShellProcess(raw: string, paneId: string): void {
  const info = object(result(raw, 'herdr pane process-info').process_info, 'result.process_info');
  const processes = array(info.foreground_processes, 'result.process_info.foreground_processes');
  const shellPid = number(info.shell_pid, 'result.process_info.shell_pid');
  const pids = processes.map((entry, index) => number(object(entry, `foreground_processes[${index}]`).pid, 'pid'));
  if (pids.length !== 1 || pids[0] !== shellPid) {
    throw new Error(`Pane ${paneId} is not an available shell: ${raw}`);
  }
}

function parseTab(value: JsonValue, index: number): SnapshotTab {
  const entry = object(value, `tabs[${index}]`);
  return {
    tabId: string(entry.tab_id, 'tab_id'),
    workspaceId: string(entry.workspace_id, 'workspace_id'),
    label: string(entry.label, 'label')
  };
}

function parsePane(value: JsonValue, index: number): SnapshotPane {
  const entry = object(value, `panes[${index}]`);
  return {
    paneId: string(entry.pane_id, 'pane_id'),
    tabId: string(entry.tab_id, 'tab_id'),
    workspaceId: string(entry.workspace_id, 'workspace_id'),
    cwd: string(entry.cwd, 'cwd')
  };
}

function parseAgent(value: JsonValue, index: number): SnapshotAgent {
  const entry = object(value, `agents[${index}]`);
  return {
    ...parsePane(value, index),
    runtime: string(entry.agent, 'agent'),
    status: string(entry.agent_status, 'agent_status'),
    ...(typeof entry.name === 'string' ? { name: entry.name } : {})
  };
}

function parseLayout(value: JsonValue, index: number): SnapshotLayout {
  const entry = object(value, `layouts[${index}]`);
  return {
    tabId: string(entry.tab_id, 'tab_id'),
    workspaceId: string(entry.workspace_id, 'workspace_id'),
    panes: array(entry.panes, 'panes').map((pane, paneIndex) => {
      const item = object(pane, `panes[${paneIndex}]`);
      const rect = object(item.rect, 'rect');
      return { paneId: string(item.pane_id, 'pane_id'), x: number(rect.x, 'rect.x'), y: number(rect.y, 'rect.y') };
    })
  };
}

export function parseSnapshot(raw: string): PairSnapshot {
  const snapshot = object(result(raw, 'herdr api snapshot').snapshot, 'result.snapshot');
  return {
    tabs: array(snapshot.tabs, 'snapshot.tabs').map(parseTab),
    panes: array(snapshot.panes, 'snapshot.panes').map(parsePane),
    agents: array(snapshot.agents, 'snapshot.agents').map(parseAgent),
    layouts: array(snapshot.layouts, 'snapshot.layouts').map(parseLayout)
  };
}

export function parseResolvedTarget(raw: string, slug: string): TargetLocator {
  const value = json(raw, 'lifecycle resolve-bootstrap');
  const kind = string(value.kind, 'kind');
  if (kind === 'seed-only') {
    const seedSlug = string(value.slug, 'slug');
    const seedPath = string(value.seedPath, 'seedPath');
    if (Object.keys(value).sort().join(',') !== 'kind,seedPath,slug')
      throw new Error(`Expected exact seed-only bootstrap keys: ${raw}`);
    return { kind, slug: seedSlug, seedPath, args: ['issue', seedSlug] };
  }
  if (kind !== 'lifecycle') throw new Error(`Unsupported bootstrap identity: ${raw}`);
  if (Object.keys(value).sort().join(',') !== 'kind,ref')
    throw new Error(`Expected exact lifecycle bootstrap keys: ${raw}`);
  const ref = object(value.ref, 'ref');
  const target = string(ref.target, 'ref.target');
  const phase = string(ref.phase, 'ref.phase');
  if (phase === 'D-merge') throw new Error(`Target ${slug} is not active: phase ${phase}`);
  if (target === 'issue') return { kind, slug, args: ['issue', string(ref.slug, 'ref.slug')] };
  if (target === 'series')
    return { kind, slug, args: ['series', string(ref.series, 'ref.series'), string(ref.leaf, 'ref.leaf')] };
  throw new Error(`Unsupported lifecycle target: ${raw}`);
}
