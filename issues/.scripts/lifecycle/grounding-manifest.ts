#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { BoundaryParseError } from './boundary-error';
import { readConfig } from './config-state-codec';
import type { ContextPacketGroundingAnchor, ContextPacketPhaseFolder } from './context-packet-model';
import { parseDocCodeTensions, parseGroundingAnchorRows } from './grounding-scan';
import { ABSENT_CONTENT_DIGEST, contentDigest } from '../task-recovery/recovery-fingerprint';

// The grounding both positions did, recorded once and keyed by the revision it was done against.
// Every later pass of the phase compares its own live anchor hashes with the ones recorded here and
// reopens only what moved. The manifest holds locators, hashes, and the tension rows the plan
// already carries — never a conclusion, which keeps living in `plan.md`.
//
// The task-recovery domain is reached through its leaf fingerprint module rather than through the
// `task-recovery.ts` facade, for the reason `context-packet-repository.ts` states: that facade
// imports `lifecycle.ts`, and the lifecycle CLI is what writes this record.

export const GROUNDING_MANIFEST_PROTOCOL = 'grounding-manifest/v1' as const;

export const GROUNDING_MANIFEST_DIRECTORY = 'issues/run/grounding-manifest';

export const GROUNDING_MANIFEST_EXTENSION = '.json';

export interface GroundingManifestSource {
  path: string;
  hash: string;
}

export interface GroundingManifest {
  protocol: typeof GROUNDING_MANIFEST_PROTOCOL;
  targetKey: string;
  phaseFolder: ContextPacketPhaseFolder;
  planPath: string;
  planHash: string;
  groundingDocs: readonly GroundingManifestSource[];
  anchors: readonly ContextPacketGroundingAnchor[];
  tensions: readonly string[];
  recordedAt: string;
}

const MANIFEST_KEYS: readonly string[] = [
  'protocol',
  'targetKey',
  'phaseFolder',
  'planPath',
  'planHash',
  'groundingDocs',
  'anchors',
  'tensions',
  'recordedAt'
];

const PHASE_FOLDERS: readonly ContextPacketPhaseFolder[] = ['planning', 'implementation'];

function fail(source: string, message: string): never {
  throw new BoundaryParseError('grounding-manifest', source, message);
}

function requiredText(record: Record<string, unknown>, key: string, source: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.length === 0) fail(`${source}.${key}`, 'expected a non-empty string');
  return value;
}

function textList(value: unknown, source: string): readonly string[] {
  if (!Array.isArray(value)) fail(source, 'expected an array of strings');
  return (value as unknown[]).map((entry, index) => {
    if (typeof entry !== 'string') fail(`${source}[${index}]`, 'expected a string');
    return entry;
  });
}

function rowRecords(value: unknown, source: string, keys: readonly string[]): readonly Record<string, string>[] {
  if (!Array.isArray(value)) fail(source, 'expected an array of rows');
  return (value as unknown[]).map((entry, index) => {
    const where = `${source}[${index}]`;
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) fail(where, 'expected an object');
    const record: Record<string, unknown> = { ...entry };
    const unexpected = Object.keys(record).filter((key) => !keys.includes(key));
    if (unexpected.length !== 0) fail(where, `unexpected fields ${JSON.stringify(unexpected.sort())}`);
    return Object.fromEntries(keys.map((key) => [key, requiredText(record, key, where)]));
  });
}

export function parseGroundingManifest(raw: string, source: string): GroundingManifest {
  const parsed = JSON.parse(raw) as unknown;
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) fail(source, 'expected an object');
  const record = parsed as Record<string, unknown>;
  const unexpected = Object.keys(record).filter((key) => !MANIFEST_KEYS.includes(key));
  if (unexpected.length !== 0) fail(source, `unexpected fields ${JSON.stringify(unexpected.sort())}`);
  if (record.protocol !== GROUNDING_MANIFEST_PROTOCOL)
    fail(`${source}.protocol`, `expected ${GROUNDING_MANIFEST_PROTOCOL}`);
  const phaseFolder = PHASE_FOLDERS.find((candidate) => candidate === record.phaseFolder);
  if (phaseFolder === undefined) fail(`${source}.phaseFolder`, `expected one of ${PHASE_FOLDERS.join(', ')}`);
  return {
    protocol: GROUNDING_MANIFEST_PROTOCOL,
    targetKey: requiredText(record, 'targetKey', source),
    phaseFolder,
    planPath: requiredText(record, 'planPath', source),
    planHash: requiredText(record, 'planHash', source),
    groundingDocs: rowRecords(record.groundingDocs, `${source}.groundingDocs`, ['path', 'hash']).map((row) => ({
      path: row.path,
      hash: row.hash
    })),
    anchors: rowRecords(record.anchors, `${source}.anchors`, ['path', 'locator', 'hash']).map((row) => ({
      path: row.path,
      locator: row.locator,
      hash: row.hash
    })),
    tensions: textList(record.tensions, `${source}.tensions`),
    recordedAt: requiredText(record, 'recordedAt', source)
  };
}

export function renderGroundingManifest(manifest: GroundingManifest): string {
  return `${JSON.stringify(
    Object.fromEntries(MANIFEST_KEYS.map((key) => [key, manifest[key as keyof GroundingManifest]])),
    null,
    2
  )}\n`;
}

// `:` is legal in a target key and illegal in a Windows path component, so the directory name is
// percent-encoded the way every other store under `issues/run/` encodes it.
export function groundingManifestTargetSegment(targetKey: string): string {
  if (targetKey.length === 0) throw new Error('Grounding manifest target key must be a non-empty string');
  return encodeURIComponent(targetKey);
}

export function groundingManifestDirectory(controlRoot: string): string {
  return path.join(controlRoot, ...GROUNDING_MANIFEST_DIRECTORY.split('/'));
}

export function groundingManifestTargetDirectory(controlRoot: string, targetKey: string): string {
  return path.join(groundingManifestDirectory(controlRoot), groundingManifestTargetSegment(targetKey));
}

export function groundingManifestPath(request: {
  controlRoot: string;
  targetKey: string;
  phaseFolder: ContextPacketPhaseFolder;
}): string {
  return path.join(
    groundingManifestTargetDirectory(request.controlRoot, request.targetKey),
    `${request.phaseFolder}${GROUNDING_MANIFEST_EXTENSION}`
  );
}

// The phases a target directory currently holds, named the way a manifest path names them.
export function groundingManifestPhases(directory: string): readonly string[] {
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory)
    .filter((entry) => entry.endsWith(GROUNDING_MANIFEST_EXTENSION))
    .map((entry) => entry.slice(0, -GROUNDING_MANIFEST_EXTENSION.length))
    .sort();
}

export interface GroundingManifestClearResult {
  outcome: 'cleared' | 'absent';
  targetKey: string;
  removed: readonly string[];
}

// Per-target operational state, consumed the way the recovery packets are: the merge that removes
// the issue folder clears the target's directory, so a reused slug never inherits a predecessor's
// grounding baseline.
export function clearGroundingManifests(request: {
  controlRoot: string;
  targetKey: string;
}): GroundingManifestClearResult {
  const directory = groundingManifestTargetDirectory(request.controlRoot, request.targetKey);
  if (!fs.existsSync(directory)) return { outcome: 'absent', targetKey: request.targetKey, removed: [] };
  const removed = groundingManifestPhases(directory);
  fs.rmSync(directory, { recursive: true, force: true });
  return { outcome: 'cleared', targetKey: request.targetKey, removed };
}

export function readGroundingManifest(request: {
  controlRoot: string;
  targetKey: string;
  phaseFolder: ContextPacketPhaseFolder;
}): GroundingManifest | undefined {
  const filePath = groundingManifestPath(request);
  if (!fs.existsSync(filePath)) return undefined;
  return parseGroundingManifest(fs.readFileSync(filePath, 'utf8'), path.basename(filePath));
}

function fileDigest(absolutePath: string): string {
  return fs.existsSync(absolutePath) ? contentDigest(fs.readFileSync(absolutePath)) : ABSENT_CONTENT_DIGEST;
}

export interface GroundingManifestRecordRequest {
  controlRoot: string;
  targetKey: string;
  phaseFolder: ContextPacketPhaseFolder;
  planRepoPath: string;
  now: () => string;
}

export interface GroundingManifestRecordResult {
  outcome: 'recorded' | 'unchanged';
  manifest: GroundingManifest;
  filePath: string;
}

function observeManifest(request: GroundingManifestRecordRequest): GroundingManifest {
  const planAbsolutePath = path.join(request.controlRoot, request.planRepoPath);
  if (!fs.existsSync(planAbsolutePath))
    throw new Error(
      `Expected ${request.planRepoPath} to exist before recording a ${GROUNDING_MANIFEST_PROTOCOL} manifest for ${request.targetKey}`
    );
  const planMarkdown = fs.readFileSync(planAbsolutePath, 'utf8');
  const grounding = readConfig(request.controlRoot).grounding;
  return {
    protocol: GROUNDING_MANIFEST_PROTOCOL,
    targetKey: request.targetKey,
    phaseFolder: request.phaseFolder,
    planPath: request.planRepoPath,
    planHash: contentDigest(Buffer.from(planMarkdown, 'utf8')),
    groundingDocs:
      grounding === 'none'
        ? []
        : [...(grounding.index === undefined ? [] : [grounding.index]), ...(grounding.docs ?? [])].map((docPath) => ({
            path: docPath,
            hash: fileDigest(path.join(request.controlRoot, docPath))
          })),
    anchors: parseGroundingAnchorRows(planMarkdown).map((row) => ({
      ...row,
      hash: fileDigest(path.join(request.controlRoot, row.path))
    })),
    tensions: parseDocCodeTensions(planMarkdown),
    recordedAt: request.now()
  };
}

// Recording is idempotent by content: a re-run against unchanged sources keeps the stored record,
// including the moment it was first taken, because "when both positions had grounded" is the whole
// point of the timestamp. Only a changed plan, anchor, or grounding doc rewrites it.
export function recordGroundingManifest(request: GroundingManifestRecordRequest): GroundingManifestRecordResult {
  const observed = observeManifest(request);
  const filePath = groundingManifestPath(request);
  const existing = readGroundingManifest(request);
  if (
    existing !== undefined &&
    renderGroundingManifest({ ...existing, recordedAt: observed.recordedAt }) === renderGroundingManifest(observed)
  )
    return { outcome: 'unchanged', manifest: existing, filePath };
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.write-${process.pid}`;
  fs.writeFileSync(temporaryPath, renderGroundingManifest(observed), 'utf8');
  fs.renameSync(temporaryPath, filePath);
  return { outcome: 'recorded', manifest: observed, filePath };
}

// The surfaces a later pass must reopen: every recorded anchor whose live hash moved, plus every
// anchor the plan gained since the manifest was taken. With no manifest there is no baseline, so
// nothing is claimed — the pass falls back to the shared grounding reference's live-surface rule.
export function groundingManifestReopens(
  manifest: GroundingManifest | undefined,
  liveAnchors: readonly ContextPacketGroundingAnchor[]
): readonly string[] {
  if (manifest === undefined) return [];
  return liveAnchors
    .filter((anchor) => manifest.anchors.find((recorded) => recorded.path === anchor.path)?.hash !== anchor.hash)
    .map((anchor) => anchor.path);
}
