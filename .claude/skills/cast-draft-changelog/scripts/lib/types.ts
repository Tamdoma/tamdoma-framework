#!/usr/bin/env bun

import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020';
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

interface ValidatedHandoffEnvelope {
  $schema: 'handoff-v1';
  objective?: string;
  inputs: ValidatedChangelogInputs;
  outputs?: ChangelogOutputs;
}

interface ValidatedChangelogInputs {
  workspace_root: string;
  change_narrative?: string;
  proof_source: ProofSource;
  canonical_domain?: string;
  link_overrides?: Record<string, string>;
  mode?: ChangelogMode;
  frozen_date?: string;
  slug?: string;
}

const ajv = new Ajv2020({ strict: false, allErrors: true });
const validateHandoffSchema: ValidateFunction = ajv.compile(JSON.parse(readFileSync(join(skillRoot(), 'data', 'handoff.schema.json'), 'utf8')) as object);

export function readHandoff(path: string): HandoffEnvelope {
  if (path.length === 0) throw new ChangelogHalt(haltCodes.missingInput, 'handoff path');
  if (!existsSync(path)) throw new ChangelogHalt(haltCodes.missingInput, path);
  return parseHandoff(JSON.parse(readFileSync(path, 'utf8')) as object, path);
}

export function parseHandoff(value: object, source: string): HandoffEnvelope {
  const record = validateHandoffValue(value, source);
  const inputs = parseInputs(record.inputs);
  return {
    $schema: 'handoff-v1',
    ...(record.objective === undefined ? {} : { objective: record.objective }),
    inputs,
    outputs: record.outputs === undefined ? {} : record.outputs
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

function parseInputs(record: ValidatedChangelogInputs): ChangelogInputs {
  const proofSource = record.proof_source.type === 'provided-file-list'
    ? { type: 'provided-file-list' as const, files: record.proof_source.files.map(normalizeRepoPath) }
    : { type: 'git-workspace' as const };
  return {
    workspace_root: record.workspace_root,
    ...(record.change_narrative === undefined ? {} : { change_narrative: record.change_narrative }),
    proof_source: proofSource,
    ...(record.canonical_domain === undefined ? {} : { canonical_domain: record.canonical_domain }),
    ...(record.link_overrides === undefined ? {} : { link_overrides: record.link_overrides }),
    mode: record.mode || 'write',
    ...(record.frozen_date === undefined ? {} : { frozen_date: record.frozen_date }),
    ...(record.slug === undefined ? {} : { slug: record.slug })
  };
}

function validateHandoffValue(value: object, source: string): ValidatedHandoffEnvelope {
  if (!validateHandoffSchema(value)) throw new ChangelogHalt(haltCodes.invalidHandoff, `${source}:${ajv.errorsText(validateHandoffSchema.errors)}`);
  return value as ValidatedHandoffEnvelope;
}

function skillRoot(): string {
  return dirname(dirname(dirname(fileURLToPath(import.meta.url))));
}
