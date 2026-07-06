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
  | { type: 'provided-file-list'; files: string[] }
  | { type: 'committed-range'; pre_ref: string; post_ref: string }
  | { type: 'attested-file-list'; files: string[]; lookback_commits: number }
  | { type: 'trusted-claim-set'; files: string[] };

export type EvidenceTier = 'working-tree' | 'git-verified-range' | 'attested-list' | 'trusted-claim-set';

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
  log_path: string;
}

export interface ProofResult {
  workspaceRoot: string;
  changedFiles: string[];
  evidenceTier: EvidenceTier;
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
  outputs?: ValidatedChangelogOutputs;
}

interface ValidatedChangelogOutputs {
  log_path?: string;
}

type ValidatedProofSource =
  | { type: 'git-workspace' }
  | { type: 'provided-file-list'; files: string[] }
  | { type: 'committed-range'; pre_ref: string; post_ref?: string }
  | { type: 'attested-file-list'; files: string[]; lookback_commits?: number }
  | { type: 'trusted-claim-set'; files: string[] };

interface ValidatedChangelogInputs {
  workspace_root: string;
  change_narrative?: string;
  proof_source: ValidatedProofSource;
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
    outputs: { log_path: record.outputs?.log_path || '.spec/broadcasting/logs/client-changelog/run.json' }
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

function parseProofSource(source: ValidatedProofSource): ProofSource {
  switch (source.type) {
    case 'git-workspace':
      return { type: 'git-workspace' };
    case 'provided-file-list':
      return { type: 'provided-file-list', files: source.files.map(normalizeRepoPath) };
    case 'committed-range':
      return { type: 'committed-range', pre_ref: source.pre_ref, post_ref: source.post_ref === undefined ? 'HEAD' : source.post_ref };
    case 'attested-file-list':
      return { type: 'attested-file-list', files: source.files.map(normalizeRepoPath), lookback_commits: source.lookback_commits === undefined ? 50 : source.lookback_commits };
    case 'trusted-claim-set':
      return { type: 'trusted-claim-set', files: source.files.map(normalizeRepoPath) };
  }
  return source satisfies never;
}

function parseInputs(record: ValidatedChangelogInputs): ChangelogInputs {
  const proofSource = parseProofSource(record.proof_source);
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
