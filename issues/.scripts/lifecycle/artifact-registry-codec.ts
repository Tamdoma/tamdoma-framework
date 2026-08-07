#!/usr/bin/env bun

import {
  ARTIFACT_REGISTRY_PROTOCOL,
  artifactIdentity,
  artifactRegistryFileName,
  artifactTargetKey,
  type ArtifactRecord,
  type ArtifactRegistryDocument,
  type ArtifactTarget,
  type MergedCommitTerminalProof
} from './artifact-registry-model';

type JsonObject = Record<string, unknown>;

function object(value: unknown, field: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error(`${field} must be an object`);
  return value as JsonObject;
}

function exactKeys(value: JsonObject, allowed: readonly string[], field: string): void {
  const unexpected = Object.keys(value).filter((key) => !allowed.includes(key));
  if (unexpected.length !== 0) throw new Error(`${field} contains unexpected fields ${JSON.stringify(unexpected)}`);
}

function string(value: JsonObject, key: string, field: string): string {
  const candidate = value[key];
  if (typeof candidate !== 'string' || candidate.length === 0)
    throw new Error(`${field}.${key} must be a non-empty string`);
  return candidate;
}

export function parseArtifactTarget(value: unknown, field = 'target'): ArtifactTarget {
  const target = object(value, field);
  if (target.target === 'issue') {
    exactKeys(target, ['target', 'slug'], field);
    return { target: 'issue', slug: string(target, 'slug', field) };
  }
  if (target.target === 'series') {
    exactKeys(target, ['target', 'series', 'leaf'], field);
    return { target: 'series', series: string(target, 'series', field), leaf: string(target, 'leaf', field) };
  }
  throw new Error(`${field}.target must be issue or series`);
}

function parseTerminalProof(value: unknown, field: string): MergedCommitTerminalProof {
  const proof = object(value, field);
  exactKeys(proof, ['kind', 'commit'], field);
  if (proof.kind !== 'merged-commit') throw new Error(`${field}.kind must be merged-commit`);
  const commit = string(proof, 'commit', field);
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error(`${field}.commit must be a full 40-hex commit ID`);
  return { kind: proof.kind, commit };
}

export function parseArtifactRecord(value: unknown, field = 'artifact'): ArtifactRecord {
  const record = object(value, field);
  if (record.kind === 'worktree') {
    exactKeys(record, ['kind', 'path', 'branch'], field);
    return { kind: 'worktree', path: string(record, 'path', field), branch: string(record, 'branch', field) };
  }
  if (record.kind === 'tab') {
    exactKeys(record, ['kind', 'workspace_id', 'tab_id'], field);
    return { kind: 'tab', workspaceId: string(record, 'workspace_id', field), tabId: string(record, 'tab_id', field) };
  }
  if (record.kind === 'pane') {
    exactKeys(record, ['kind', 'workspace_id', 'tab_id', 'pane_id'], field);
    return {
      kind: 'pane',
      workspaceId: string(record, 'workspace_id', field),
      tabId: string(record, 'tab_id', field),
      paneId: string(record, 'pane_id', field)
    };
  }
  if (record.kind === 'agent') {
    exactKeys(record, ['kind', 'workspace_id', 'tab_id', 'pane_id', 'agent_id'], field);
    return {
      kind: 'agent',
      workspaceId: string(record, 'workspace_id', field),
      tabId: string(record, 'tab_id', field),
      paneId: string(record, 'pane_id', field),
      agentId: string(record, 'agent_id', field)
    };
  }
  throw new Error(`${field}.kind must be worktree, tab, pane, or agent`);
}

export function artifactRecordToJson(record: ArtifactRecord): JsonObject {
  if (record.kind === 'worktree') return { kind: record.kind, path: record.path, branch: record.branch };
  if (record.kind === 'tab') return { kind: record.kind, workspace_id: record.workspaceId, tab_id: record.tabId };
  if (record.kind === 'pane')
    return { kind: record.kind, workspace_id: record.workspaceId, tab_id: record.tabId, pane_id: record.paneId };
  return {
    kind: record.kind,
    workspace_id: record.workspaceId,
    tab_id: record.tabId,
    pane_id: record.paneId,
    agent_id: record.agentId
  };
}

function shellArgument(value: string): string {
  return /^[A-Za-z0-9_./:@%+=,-]+$/.test(value) ? value : `'${value.replaceAll("'", `'"'"'`)}'`;
}

export function renderRecordArtifactCommand(target: ArtifactTarget, record: ArtifactRecord): string {
  const locator = target.target === 'issue' ? ['issue', target.slug] : ['series', target.series, target.leaf];
  return [
    'bun',
    'issues/.scripts/lifecycle.ts',
    'record-artifact',
    ...locator,
    JSON.stringify(artifactRecordToJson(record))
  ]
    .map(shellArgument)
    .join(' ');
}

export function parseArtifactRegistryDocument(raw: string, fileName: string): ArtifactRegistryDocument {
  const value = object(JSON.parse(raw) as unknown, fileName);
  exactKeys(value, ['protocol', 'target', 'target_key', 'artifacts', 'terminal_proof'], fileName);
  if (value.protocol !== ARTIFACT_REGISTRY_PROTOCOL)
    throw new Error(`${fileName}.protocol must be ${ARTIFACT_REGISTRY_PROTOCOL}`);
  const target = parseArtifactTarget(value.target, `${fileName}.target`);
  const targetKey = string(value, 'target_key', fileName);
  if (targetKey !== artifactTargetKey(target)) throw new Error(`${fileName}.target_key does not match target`);
  if (artifactRegistryFileName(target) !== fileName)
    throw new Error(`${fileName} is not the canonical target filename`);
  if (!Array.isArray(value.artifacts)) throw new Error(`${fileName}.artifacts must be an array`);
  const artifacts = value.artifacts.map((artifact, index) =>
    parseArtifactRecord(artifact, `${fileName}.artifacts[${index}]`)
  );
  const identities = artifacts.map(artifactIdentity);
  if (new Set(identities).size !== identities.length)
    throw new Error(`${fileName}.artifacts contains duplicate identities`);
  return {
    protocol: ARTIFACT_REGISTRY_PROTOCOL,
    target,
    targetKey,
    artifacts,
    ...(value.terminal_proof === undefined
      ? {}
      : { terminalProof: parseTerminalProof(value.terminal_proof, `${fileName}.terminal_proof`) })
  };
}

export function renderArtifactRegistryDocument(document: ArtifactRegistryDocument): string {
  return `${JSON.stringify(
    {
      protocol: document.protocol,
      target: document.target,
      target_key: document.targetKey,
      artifacts: document.artifacts.map(artifactRecordToJson),
      ...(document.terminalProof === undefined
        ? {}
        : { terminal_proof: { kind: document.terminalProof.kind, commit: document.terminalProof.commit } })
    },
    null,
    2
  )}\n`;
}
