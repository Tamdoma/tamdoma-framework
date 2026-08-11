#!/usr/bin/env bun

export const ARTIFACT_REGISTRY_PROTOCOL = 'artifact-registry/v1' as const;

export type ArtifactTarget = { target: 'issue'; slug: string } | { target: 'series'; series: string; leaf: string };

export interface WorktreeArtifactRecord {
  kind: 'worktree';
  path: string;
  branch: string;
}

export interface TabArtifactRecord {
  kind: 'tab';
  workspaceId: string;
  tabId: string;
}

export interface PaneArtifactRecord {
  kind: 'pane';
  workspaceId: string;
  tabId: string;
  paneId: string;
}

export interface AgentArtifactRecord {
  kind: 'agent';
  workspaceId: string;
  tabId: string;
  paneId: string;
  agentId: string;
}

export type ArtifactRecord = WorktreeArtifactRecord | TabArtifactRecord | PaneArtifactRecord | AgentArtifactRecord;

export interface MergedCommitTerminalProof {
  kind: 'merged-commit';
  commit: string;
}

export interface ArtifactRegistryDocument {
  protocol: typeof ARTIFACT_REGISTRY_PROTOCOL;
  target: ArtifactTarget;
  targetKey: string;
  artifacts: ArtifactRecord[];
  terminalProof?: MergedCommitTerminalProof;
}

function targetComponent(value: string, field: string): string {
  if (value.includes(':')) throw new Error(`${field} must not contain ":"`);
  return value;
}

export function artifactTargetKey(target: ArtifactTarget): string {
  return target.target === 'issue'
    ? `issue:${targetComponent(target.slug, 'target.slug')}`
    : `series:${targetComponent(target.series, 'target.series')}:${targetComponent(target.leaf, 'target.leaf')}`;
}

// The inverse of `artifactTargetKey`. A key read back from a path segment is external data until it
// parses, so a malformed key is a reported outcome rather than a throw that aborts the caller's sweep.
export function parseArtifactTargetKey(targetKey: string): ArtifactTarget | undefined {
  const parts = targetKey.split(':');
  if (parts.some((part) => part.length === 0)) return undefined;
  if (parts.length === 2 && parts[0] === 'issue') return { target: 'issue', slug: parts[1] };
  if (parts.length === 3 && parts[0] === 'series') return { target: 'series', series: parts[1], leaf: parts[2] };
  return undefined;
}

export function artifactRegistryFileName(target: ArtifactTarget): string {
  return `${encodeURIComponent(artifactTargetKey(target))}.json`;
}

export function agentLocationIdentity(workspaceId: string, tabId: string, paneId: string): string {
  return `agent:${JSON.stringify([workspaceId, tabId, paneId])}`;
}

export function artifactIdentity(record: ArtifactRecord): string {
  if (record.kind === 'worktree') return 'worktree';
  if (record.kind === 'tab') return `tab:${record.tabId}`;
  if (record.kind === 'pane') return `pane:${record.paneId}`;
  return agentLocationIdentity(record.workspaceId, record.tabId, record.paneId);
}

function artifactFields(record: ArtifactRecord): string[] {
  if (record.kind === 'worktree') return [record.path, record.branch];
  if (record.kind === 'tab') return [record.workspaceId, record.tabId];
  if (record.kind === 'pane') return [record.workspaceId, record.tabId, record.paneId];
  return [record.workspaceId, record.tabId, record.paneId, record.agentId];
}

export function sameArtifactRecord(left: ArtifactRecord, right: ArtifactRecord): boolean {
  const rightFields = artifactFields(right);
  return left.kind === right.kind && artifactFields(left).every((field, index) => field === rightFields[index]);
}
