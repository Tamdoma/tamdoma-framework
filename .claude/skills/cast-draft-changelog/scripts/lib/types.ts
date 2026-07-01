#!/usr/bin/env bun

import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { ChangelogHalt, haltCodes } from './halt-codes';

export interface HandoffEnvelope {
  $schema: 'handoff-v1';
  objective?: string;
  inputs: ChangelogInputs;
  outputs: ChangelogOutputs;
}

export type ChangelogMode = 'write' | 'dry-run';

export type ProofSource =
  | { type: 'git-workspace' }
  | { type: 'provided-file-list'; files: string[] };

export interface ChangelogInputs {
  workspace_root: string;
  change_narrative?: string;
  proof_source: ProofSource;
  canonical_domain?: string;
  link_overrides?: Record<string, string>;
  mode: ChangelogMode;
  frozen_date?: string;
  slug?: string;
}

export interface ChangelogOutputs {
  output_path?: string;
  log_path?: string;
}

export interface ProofResult {
  workspaceRoot: string;
  changedFiles: string[];
}

export interface ChangeClaim {
  id: string;
  area: string;
  text: string;
  sourceFiles: string[];
  urlPath?: string;
  url?: string;
}

export interface RenderedChangelog {
  title: string;
  slug: string;
  created: string;
  claims: ChangeClaim[];
  bodyMarkdown: string;
  canonicalDomain?: string;
  deployGateNote?: string;
}

type JsonRecord = Record<string, unknown>;

export function readHandoff(path: string): HandoffEnvelope {
  if (path.length === 0) throw new ChangelogHalt(haltCodes.missingInput, 'handoff path');
  if (!existsSync(path)) throw new ChangelogHalt(haltCodes.missingInput, path);
  return parseHandoff(JSON.parse(readFileSync(path, 'utf8')) as unknown, path);
}

export function parseHandoff(value: unknown, source: string): HandoffEnvelope {
  const record = asRecord(value, source);
  if (record.$schema !== 'handoff-v1') throw new ChangelogHalt(haltCodes.invalidHandoff, `${source}: expected $schema handoff-v1`);
  const inputs = parseInputs(record.inputs, `${source}.inputs`);
  return {
    $schema: 'handoff-v1',
    ...(typeof record.objective === 'string' ? { objective: record.objective } : {}),
    inputs,
    outputs: record.outputs === undefined ? {} : parseOutputs(record.outputs, `${source}.outputs`)
  };
}

export function resolveWorkspaceRoot(workspaceRoot: string): string {
  return normalizeAbsolute(isAbsolute(workspaceRoot) ? workspaceRoot : resolve(workspaceRoot));
}

export function resolveWorkspacePath(workspaceRoot: string, repoPath: string): string {
  return isAbsolute(repoPath) ? repoPath : join(workspaceRoot, repoPath);
}

export function normalizeRepoPath(value: string): string {
  return value.replace(/\\/g, '/').replace(/^\/+/, '').replace(/\/$/, '');
}

export function toRepoPath(workspaceRoot: string, filePath: string): string {
  return normalizeRepoPath(relative(workspaceRoot, resolveWorkspacePath(workspaceRoot, filePath)));
}

export function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values)).sort((left, right) => left.localeCompare(right));
}

function normalizeAbsolute(value: string): string {
  return resolve(value).replace(/\\/g, '/').replace(/\/$/, '');
}

function parseInputs(value: unknown, field: string): ChangelogInputs {
  const record = asRecord(value, field);
  const workspaceRoot = asString(record.workspace_root, `${field}.workspace_root`);
  const proofSource = parseProofSource(record.proof_source, `${field}.proof_source`);
  const mode = record.mode === undefined ? 'write' : asMode(record.mode, `${field}.mode`);
  return {
    workspace_root: workspaceRoot,
    ...(typeof record.change_narrative === 'string' ? { change_narrative: record.change_narrative } : {}),
    proof_source: proofSource,
    ...(typeof record.canonical_domain === 'string' ? { canonical_domain: record.canonical_domain } : {}),
    ...(record.link_overrides === undefined ? {} : { link_overrides: asStringMap(record.link_overrides, `${field}.link_overrides`) }),
    mode,
    ...(typeof record.frozen_date === 'string' ? { frozen_date: record.frozen_date } : {}),
    ...(typeof record.slug === 'string' ? { slug: record.slug } : {})
  };
}

function parseOutputs(value: unknown, field: string): ChangelogOutputs {
  const record = asRecord(value, field);
  return {
    ...(typeof record.output_path === 'string' ? { output_path: record.output_path } : {}),
    ...(typeof record.log_path === 'string' ? { log_path: record.log_path } : {})
  };
}

function parseProofSource(value: unknown, field: string): ProofSource {
  const record = asRecord(value, field);
  if (record.type === 'git-workspace') return { type: 'git-workspace' };
  if (record.type === 'provided-file-list') {
    const files = asStringArray(record.files, `${field}.files`).map(normalizeRepoPath);
    return { type: 'provided-file-list', files };
  }
  throw new ChangelogHalt(haltCodes.invalidHandoff, `${field}.type`);
}

function asMode(value: unknown, field: string): ChangelogMode {
  if (value === 'write' || value === 'dry-run') return value;
  throw new ChangelogHalt(haltCodes.invalidHandoff, field);
}

function asString(value: unknown, field: string): string {
  if (typeof value === 'string' && value.length > 0) return value;
  throw new ChangelogHalt(haltCodes.invalidHandoff, field);
}

function asStringArray(value: unknown, field: string): string[] {
  if (Array.isArray(value) && value.every((item) => typeof item === 'string' && item.length > 0)) return value;
  throw new ChangelogHalt(haltCodes.invalidHandoff, field);
}

function asStringMap(value: unknown, field: string): Record<string, string> {
  const record = asRecord(value, field);
  return Object.fromEntries(Object.entries(record).map(([key, item]) => [key, asString(item, `${field}.${key}`)]));
}

function asRecord(value: unknown, field: string): JsonRecord {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) return value as JsonRecord;
  throw new ChangelogHalt(haltCodes.invalidHandoff, field);
}
