// Unit outcome evaluator: one shared module that turns batch-worker log facts
// into persisted per-unit dispositions (plan D1/D2/D6). The store lives at
// <manifest-dir>/unit-outcomes.json beside each lane's manifest; records are
// never deleted, only superseded — voiding (artifact/input/request drift) is
// computed live, so a stale "complete" stops counting without losing evidence.
import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve as resolvePath } from 'node:path';
import { getSystemErrorName } from 'node:util';
import { dlopen, FFIType, read, type Library, type Pointer } from 'bun:ffi';
import { load as loadYaml } from 'js-yaml';
import { parseLogFacts, UnresolvedLogFacts, type LogFactsContext, type LogFactsUnit } from '../../../hooks/infrastructure/log-facts';
import { repoRoot, resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { parseSiteReviewValue, parseVarietyFindings, type SiteReview, type VarietyFindings } from '../libraries/satellite-review-records';
import type { Unit } from './batch-size-fit';

export type UnitDisposition = 'pending' | 'failed' | 'complete' | 'unresolved';
export type UnitKind = 'ordinary' | 'extraction-review' | 'satellite-update' | 'rendered-review' | 'rendered-variety';

export interface UnitEvidence {
  log_path: string | null;
  result: string | null;
  outputs: string[];
  findings: string[];
  missing?: string[];
  family?: string;
  representative?: string;
  sampled_scope?: string[];
}

export interface UnitOutcome {
  unit_id: string;
  kind: UnitKind;
  disposition: UnitDisposition;
  request_id: string;
  attempt_id: string;
  artifact_revision: Record<string, string>;
  input_revision: string;
  evidence: UnitEvidence;
  recorded_at: string;
  // Log content hash when a log was read; absent on older records. A retry
  // of the same handoff carries the same attempt_id but a different
  // fingerprint, so it records a new attempt instead of deduping away.
  log_fingerprint?: string;
}

export type AttemptRecord = Omit<UnitOutcome, 'unit_id' | 'request_id'>;

export interface StoredUnitOutcome extends UnitOutcome {
  attempts: AttemptRecord[];
  // Computed by readOutcomes: the record still belongs to a live request and
  // its recorded revisions match the bytes on disk. Absent only in stores
  // written by hand or older writers.
  current?: boolean;
  revisions_current?: boolean;
}

export interface RequestRecord {
  phase: string;
  manifest_path: string;
  units: Record<string, StoredUnitOutcome>;
}

export interface OutcomeStore {
  schema_version: 1;
  requests: Record<string, RequestRecord>;
}

type OutcomeLockApi = Library<{
  flock: { args: [FFIType.i32, FFIType.i32]; returns: FFIType.i32 };
  __errno_location: { args: []; returns: FFIType.ptr };
}>;

type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asJson = (value: unknown): JsonValue => {
  if (value === undefined) return null;
  if (value === null || typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value)) return value.map(asJson);
  if (isRecord(value)) {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, asJson(entry)]));
  }
  return JSON.stringify(value);
};

// Key-order-free canonicalization: manifest field order never changes the id,
// while units[] array order still does (it is the dispatched list).
const sortKeys = (value: JsonValue): JsonValue => {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, entry]) => [key, sortKeys(entry)]),
    );
  }
  return value;
};

const sha256Hex = (content: string | Buffer): string =>
  createHash('sha256').update(content).digest('hex');

const sha256Field = (content: string | Buffer): string => 'sha256:' + sha256Hex(content);

// One output_dir key means one folder however it is spelled (#390): trailing
// slashes stripped, repeated slashes collapsed, repo-absolute spelling kept,
// a whole-key '/' kept as the repo root.
const normalizeOutputDirKey = (key: string): string => {
  const collapsed = key.replace(/\/+/g, '/');
  return collapsed.length > 1 ? collapsed.replace(/\/+$/, '') : collapsed;
};

// The one output_dir resolver shared by batch-lane and the readers: '' gives
// the envelope dir, '/' gives the repo root, another leading '/' is
// repo-absolute, anything else is relative to the envelope dir. The key is
// rendered with jq semantics (only null/undefined/false are falsy) matching
// the rule batch-lane's resolveOutdir carried.
export function resolveOutputDir(envelopeDir: string, outputDir: unknown): string {
  const key = outputDir === null || outputDir === undefined || outputDir === false
    ? ''
    : typeof outputDir === 'string' ? outputDir : JSON.stringify(outputDir);
  const normalized = normalizeOutputDirKey(key);
  if (normalized === '') return envelopeDir;
  if (normalized === '/') return repoRoot();
  if (normalized.startsWith('/')) return repoRoot() + normalized;
  return join(envelopeDir, normalized);
}

export function requestIdFor(manifest: { blueprint?: unknown; output_dir?: unknown; units?: unknown }): string {
  // units[].status is bookkeeping written by batch-lane sync / prep renders,
  // not request identity: dropping it keeps a request live across the status
  // rewrites those consumers perform.
  const units = Array.isArray(manifest.units)
    ? manifest.units.map((unit) =>
        isRecord(unit) ? Object.fromEntries(Object.entries(unit).filter(([key]) => key !== 'status')) : unit)
    : manifest.units;
  return sha256Field(JSON.stringify(sortKeys(asJson({
    blueprint: manifest.blueprint,
    // Spellings of one folder hash one request: the normalized key, never
    // the as-written string, feeds the id (non-strings pass through as on
    // the un-normalized head).
    output_dir: typeof manifest.output_dir === 'string'
      ? normalizeOutputDirKey(manifest.output_dir)
      : manifest.output_dir,
    units,
  }))));
}

export function outcomesPath(manifestDir: string): string {
  return join(manifestDir, 'unit-outcomes.json');
}

const emptyStore = (): OutcomeStore => ({ schema_version: 1, requests: {} });

// The outcomes file binds to <manifest-dir>; a manifest ref written elsewhere
// keeps its own store, so two manifests in one dir share one file.
const readStoreFile = (manifestDir: string): OutcomeStore => {
  const file = outcomesPath(manifestDir);
  if (!existsSync(file)) return emptyStore();
  const value: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (!isRecord(value) || !isRecord(value.requests)) return emptyStore();
  return value as unknown as OutcomeStore;
};

// A request is live when its manifest file still exists and fingerprints to
// the same request_id; the set covers sibling manifests sharing the store.
const liveRequestIds = (store: OutcomeStore): Set<string> => {
  const ids = new Set<string>();
  for (const [requestId, request] of Object.entries(store.requests)) {
    try {
      const manifestFile = resolveDeclaredPath(request.manifest_path);
      if (!existsSync(manifestFile)) continue;
      const manifest = loadYaml(readFileSync(manifestFile, 'utf8'));
      if (isRecord(manifest) && requestIdFor(manifest) === requestId) ids.add(requestId);
    } catch {
      // Unreadable or unparseable manifest: the request is not live.
    }
  }
  return ids;
};

const manifestUnitIndex = (manifest: Record<string, unknown>): Map<string, Record<string, unknown>> => {
  const index = new Map<string, Record<string, unknown>>();
  const units = manifest.units;
  if (!Array.isArray(units)) return index;
  for (const unit of units) {
    if (isRecord(unit) && typeof unit.unit_id === 'string') index.set(unit.unit_id, unit);
  }
  return index;
};

// Artifact and input paths follow the batch-lane convention (absPath):
// a leading slash is repo-rooted ('/seo/...' names <repo>/seo/...), a bare
// relative path is repo-rooted too. An existing absolute path (test fixtures
// under $TMPDIR) stays absolute, and '/.spec/...' resolves through the
// spec-root override like hook readers do.
const resolveDeclaredPath = (declared: string): string => {
  const normalized = declared.trim().replace(/\\/g, '/').replace(/\/+/g, '/');
  if (normalized === '') return '';
  if (resolvePath(normalized) === normalized && existsSync(normalized)) return normalized;
  if (normalized.replace(/^\/+/, '').split('/')[0] === '.spec') return resolveRepoPathField(normalized);
  return join(repoRoot(), normalized.replace(/^\/+/, ''));
};

const requestManifestFor = (manifest: Record<string, unknown>): Record<string, unknown> =>
  typeof manifest.request_manifest_path === 'string'
    ? loadYaml(readFileSync(resolveDeclaredPath(manifest.request_manifest_path), 'utf8')) as Record<string, unknown>
    : manifest;

const fileBytes = (path: string): Buffer | null => {
  try {
    return readFileSync(resolveDeclaredPath(path));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
};

// artifact_revision: declared path -> raw sha256 over every declared artifact
// (outputs[] union the unit's path), sorted by key. Missing files are skipped
// by the caller before a disposition is decided complete.
const artifactRevisionFor = (paths: string[]): { revision: Record<string, string>; missing: string[] } => {
  const revision: Record<string, string> = {};
  const missing: string[] = [];
  for (const declared of [...new Set(paths)].sort()) {
    const bytes = fileBytes(declared);
    if (bytes === null) {
      missing.push(declared);
    } else {
      revision[declared] = sha256Hex(bytes);
    }
  }
  return { revision, missing };
};

const unitPathOf = (unit: Record<string, unknown>, manifest: Record<string, unknown>, manifestDir: string): string | null => {
  // work.items[] carries the path already rebased under output_dir; the raw
  // manifest path is relative to output_dir, resolved by the same rule
  // resolveOutputDir binds. Comparisons run on the collapsed spelling, so a
  // pre-fix '//' handoff path resolves to the same artifact as its '/' form
  // instead of being re-rooted under output_dir a second time (#390).
  const unitPath = unit.path;
  if (typeof unitPath !== 'string' || unitPath === '') return null;
  const normalized = unitPath.replace(/\\/g, '/').replace(/\/+/g, '/');
  if (resolvePath(normalized) === normalized) return normalized;
  const outputDir = manifest.output_dir;
  if (typeof outputDir !== 'string' || outputDir === '') return join(manifestDir, normalized);
  const key = normalizeOutputDirKey(outputDir);
  if (key.startsWith('/')) return (key === '/' ? '' : key) + '/' + normalized;
  return join(manifestDir, key, normalized);
};

const inputPathsOf = (manifestUnit: Record<string, unknown> | undefined): string[] => {
  const paths: string[] = [];
  if (manifestUnit === undefined) return paths;
  if (typeof manifestUnit.spec_path === 'string' && manifestUnit.spec_path !== '') {
    paths.push(manifestUnit.spec_path);
  }
  const contextPaths = manifestUnit.context_paths;
  if (Array.isArray(contextPaths)) {
    for (const entry of contextPaths) {
      if (typeof entry === 'string' && entry !== '') paths.push(entry);
    }
  }
  return paths;
};

interface ParsedReview {
  review: SiteReview | null;
  ownHash: string | null;
  peerHashes: Record<string, string | null>;
}

const parseReviewArtifact = (artifactPath: string | null): ParsedReview => {
  const empty: ParsedReview = { review: null, ownHash: null, peerHashes: {} };
  if (artifactPath === null) return empty;
  const bytes = fileBytes(artifactPath);
  if (bytes === null) return empty;
  let review: SiteReview;
  try {
    review = parseSiteReviewValue(JSON.parse(bytes.toString('utf8')));
  } catch {
    return empty;
  }
  const peerHashes: Record<string, string | null> = {};
  const networkRoot: string = dirname(dirname(dirname(resolveDeclaredPath(artifactPath))));
  for (const p2 of review.p2) {
    for (const compared of p2.compared_with) {
      const peerBytes: Buffer | null = fileBytes(join(networkRoot, compared.site_id, '08-review', 'capture', 'manifest.json'));
      peerHashes[compared.site_id] = peerBytes === null ? null : sha256Hex(peerBytes);
    }
  }
  return { review, ownHash: review.capture_manifest_hash, peerHashes };
};

interface ParsedVariety {
  findings: VarietyFindings | null;
  liveHashes: Record<string, string | null>;
}

// The variety artifact sits one level up from the site reviews: network root
// is dirname(dirname(artifactPath)), peers live under <root>/<site>/08-review.
const parseVarietyArtifact = (artifactPath: string | null): ParsedVariety => {
  const empty: ParsedVariety = { findings: null, liveHashes: {} };
  if (artifactPath === null) return empty;
  const bytes = fileBytes(artifactPath);
  if (bytes === null) return empty;
  let findings: VarietyFindings;
  try {
    findings = parseVarietyFindings(JSON.parse(bytes.toString('utf8')));
  } catch {
    return empty;
  }
  const liveHashes: Record<string, string | null> = {};
  const networkRoot: string = dirname(dirname(resolveDeclaredPath(artifactPath)));
  for (const site of findings.sites) {
    const siteBytes: Buffer | null = fileBytes(join(networkRoot, site, '08-review', 'capture', 'manifest.json'));
    liveHashes[site] = siteBytes === null ? null : sha256Hex(siteBytes);
  }
  return { findings, liveHashes };
};

// input_revision: sha256 over {unit_id, per-path input bytes, and for rendered
// reviews the unit's capture_manifest_hash plus each live compared-peer hash
// named by the artifact}. Missing inputs hash as null so a later appearance
// still changes the fingerprint.
const inputRevisionFor = (
  unitId: string,
  inputPaths: string[],
  rendered: ParsedReview | null,
): string =>
  sha256Field(JSON.stringify({
    unit_id: unitId,
    inputs: inputPaths.map((path) => ({ path, sha256: (() => { const b = fileBytes(path); return b === null ? null : sha256Hex(b); })() })),
    capture_manifest_hash: rendered?.ownHash ?? null,
    peer_hashes: rendered === null ? {} : rendered.peerHashes,
  }));

const kindFor = (skill: string, unit: Record<string, unknown> | undefined): UnitKind => {
  if (skill === 'dev-extract-batch' && unit?.review_only === true) return 'extraction-review';
  if (skill === 'write-satellite-batch' && unit?.review_only === true) return 'satellite-update';
  if (skill === 'test-rendered-satellite-batch') {
    return unit?.unit_type === 'homepage-variety' ? 'rendered-variety' : 'rendered-review';
  }
  return 'ordinary';
};

const reviewArtifactPath = (unitPath: string | null, outputs: string[]): string | null =>
  (unitPath !== null && unitPath.endsWith('.json') ? unitPath : null)
    ?? outputs.find((o) => o.endsWith('.json'))
    ?? unitPath
    ?? outputs[0]
    ?? null;

// Domain evidence per kind (plan D2): every declared artifact must exist and
// be non-empty; review kinds additionally require their artifact and, for
// rendered reviews, a schema-valid site review recording the judgment.
const domainCheck = (
  kind: UnitKind,
  artifactPaths: string[],
  artifactPath: string | null,
): { ok: boolean; missing: string[]; review: ParsedReview | null } => {
  const { missing } = artifactRevisionFor(artifactPaths);
  const empty = artifactPaths.filter((path) => {
    const bytes = fileBytes(path);
    return bytes !== null && bytes.length === 0;
  });
  if (missing.length > 0 || empty.length > 0) {
    return { ok: false, missing: [...missing, ...empty], review: null };
  }
  if ((kind === 'extraction-review' || kind === 'satellite-update' || kind === 'rendered-review' || kind === 'rendered-variety') && artifactPath === null) {
    return { ok: false, missing: ['<unit path>'], review: null };
  }
  if (kind === 'rendered-review') {
    const parsed = parseReviewArtifact(artifactPath);
    return parsed.review !== null && parsed.review.p2.every((entry) =>
      entry.compared_with.every((peer) => parsed.peerHashes[peer.site_id] === peer.capture_manifest_hash))
      ? { ok: true, missing: [], review: parsed }
      : { ok: false, missing: artifactPath === null ? [] : [artifactPath], review: parsed };
  }
  if (kind === 'rendered-variety') {
    const parsed = parseVarietyArtifact(artifactPath);
    const rendered: ParsedReview = { review: null, ownHash: null, peerHashes: parsed.liveHashes };
    return parsed.findings !== null
      && Object.entries(parsed.findings.capture_manifest_hashes).every(([site, hash]) => parsed.liveHashes[site] === hash)
      ? { ok: true, missing: [], review: rendered }
      : { ok: false, missing: artifactPath === null ? [] : [artifactPath], review: rendered };
  }
  return { ok: true, missing: [], review: null };
};

const familyEvidence = (
  manifestUnit: Record<string, unknown> | undefined,
  assignments: Record<string, unknown> | null,
  fallbackPath: string | null,
): Pick<UnitEvidence, 'family' | 'representative' | 'sampled_scope'> | Record<string, never> => {
  const reviewFor = manifestUnit?.review_for;
  if (manifestUnit?.review_only !== true || typeof reviewFor !== 'string' || reviewFor === '') return {};
  const families = assignments?.script_families;
  const scope = isRecord(families) ? families[reviewFor] : undefined;
  const sampledScope = Array.isArray(scope) && scope.every((entry) => typeof entry === 'string')
    ? scope as string[]
    : (fallbackPath !== null ? [fallbackPath] : []);
  return { family: reviewFor, representative: manifestUnit.unit_id as string, sampled_scope: sampledScope };
};

const loadAssignments = (handoff: Record<string, unknown>, manifestDir: string): Record<string, unknown> | null => {
  const inputs = isRecord(handoff.inputs) ? handoff.inputs : {};
  const declared = inputs.batch_assignments_path;
  const candidates = [
    ...(typeof declared === 'string' && declared !== '' ? [resolveDeclaredPath(declared)] : []),
    join(manifestDir, '_content-batch-assignments.yaml'),
    join(manifestDir, '_batch-assignments.yaml'),
  ];
  try {
    for (const entry of readdirSync(manifestDir)) {
      if (/assignments.*\.(yaml|yml|json)$/.test(entry)) candidates.push(join(manifestDir, entry));
    }
  } catch {
    // manifestDir unreadable: no assignments evidence to join.
  }
  for (const candidate of candidates) {
    if (!existsSync(candidate)) continue;
    try {
      const parsed: unknown = candidate.endsWith('.json')
        ? JSON.parse(readFileSync(candidate, 'utf8'))
        : loadYaml(readFileSync(candidate, 'utf8'));
      if (isRecord(parsed)) return parsed;
    } catch {
      continue;
    }
  }
  return null;
};

const writeStoreAtomic = (manifestDir: string, store: OutcomeStore): void => {
  const file = outcomesPath(manifestDir);
  const tmp = file + '.' + String(process.pid) + '.tmp';
  writeFileSync(tmp, JSON.stringify(store, null, 2) + '\n');
  renameSync(tmp, file);
};

const handoffUnitItems = (handoff: Record<string, unknown>): Unit[] => {
  const work = handoff.work;
  if (!isRecord(work) || !Array.isArray(work.items)) return [];
  return work.items.filter(isRecord);
};

const evaluateUnits = (
  handoff: Record<string, unknown>,
  manifest: Record<string, unknown>,
  manifestDir: string,
  requestId: string,
  logPath: string | null,
): UnitOutcome[] => {
  const items = handoffUnitItems(handoff);
  const manifestIndex = manifestUnitIndex(manifest);
  const attemptId = typeof handoff.id === 'string' ? handoff.id : 'unknown-attempt';
  const skill = typeof handoff.skill === 'string' ? handoff.skill : '';
  const context: LogFactsContext = {
    skill,
    route: null,
    entries: [],
    unit_ids: items
      .map((item) => item.unit_id)
      .filter((id): id is string => typeof id === 'string'),
  };

  let units: LogFactsUnit[] | null = null;
  let factsError: string | null = null;
  let logFingerprint: string | null = null;
  if (logPath !== null) {
    try {
      const logText = readFileSync(resolveDeclaredPath(logPath), 'utf8');
      logFingerprint = sha256Hex(logText);
      units = parseLogFacts(logText, context).units;
    } catch (error) {
      if (!(error instanceof UnresolvedLogFacts) && !(error instanceof Error && 'code' in error)) throw error;
      factsError = error instanceof UnresolvedLogFacts ? error.repair : String(error);
    }
  } else {
    factsError = 'log missing';
  }

  const assignments = loadAssignments(handoff, manifestDir);
  const factsByUnit = new Map((units ?? []).map((unit) => [unit.unit_id, unit]));
  const recordedAt = new Date().toISOString();

  return items.map((item): UnitOutcome => {
    const unitId = typeof item.unit_id === 'string' ? item.unit_id : JSON.stringify(item.unit_id);
    const manifestUnit = manifestIndex.get(unitId);
    // The dispatched item is the worker's view (path already rebased under
    // output_dir); the manifest unit fills fields items do not re-carry.
    const unit = { ...manifestUnit, ...item };
    const kind = kindFor(skill, unit);
    const facts = factsByUnit.get(unitId) ?? null;
    const unitPath = unitPathOf(unit, manifest, manifestDir);
    // A log-declared output that does not resolve as written may be rooted
    // at the manifest's output_dir (unit paths rebase the same way); the
    // output_dir form wins only when it alone exists.
    const outputs = (facts?.outputs ?? []).map((output) => {
      if (existsSync(resolveDeclaredPath(output))) return output;
      const outputDir = manifest.output_dir;
      if (typeof outputDir !== 'string' || outputDir === '') return output;
      const underRoot = normalizeOutputDirKey(outputDir) + '/' + output.replace(/^\/+/, '');
      return existsSync(resolveDeclaredPath(underRoot)) ? underRoot : output;
    });
    const artifactPaths = [...outputs, ...(unitPath !== null ? [unitPath] : [])];
    const artifactPath = kind === 'rendered-review' || kind === 'rendered-variety'
      ? reviewArtifactPath(unitPath, outputs)
      : unitPath ?? outputs[0] ?? null;

    let disposition: UnitDisposition;
    let review: ParsedReview | null = null;
    let missing: string[] = [];
    if (facts === null || facts.result !== 'done') {
      disposition = facts === null ? 'unresolved' : facts.result === 'failed' ? 'failed' : 'unresolved';
    } else {
      const check = domainCheck(kind, artifactPaths, artifactPath);
      review = check.review;
      missing = check.missing;
      disposition = check.ok ? 'complete' : 'unresolved';
    }

    const { revision } = artifactRevisionFor(artifactPaths);
    const evidence: UnitEvidence = {
      log_path: logPath,
      result: facts?.result ?? null,
      outputs,
      findings: facts === null && factsError !== null ? [factsError] : (facts?.findings ?? []),
      ...(missing.length > 0 ? { missing } : {}),
      ...familyEvidence(unit, assignments, unitPath),
    };

    return {
      unit_id: unitId,
      kind,
      disposition,
      request_id: requestId,
      attempt_id: attemptId,
      artifact_revision: revision,
      input_revision: inputRevisionFor(unitId, inputPathsOf(unit), review),
      evidence,
      recorded_at: recordedAt,
      ...(logFingerprint !== null ? { log_fingerprint: logFingerprint } : {}),
    };
  });
};

const combineDisposition = (attempts: AttemptRecord[]): UnitDisposition => {
  // A unit done in any attempt stays complete; otherwise the latest attempt
  // wins. Records are kept verbatim under attempts[] either way.
  if (attempts.some((attempt) => attempt.disposition === 'complete')) return 'complete';
  return attempts.length === 0 ? 'pending' : attempts[attempts.length - 1].disposition;
};

const recordOutcomes = (
  store: OutcomeStore,
  manifestDir: string,
  manifest: Record<string, unknown>,
  requestId: string,
  handoff: Record<string, unknown>,
  outcomes: UnitOutcome[],
): void => {
  const existing = store.requests[requestId];
  const request: RequestRecord = existing ?? {
    phase: typeof handoff.phase === 'string' ? handoff.phase
      : typeof manifest.phase === 'string' ? manifest.phase : '',
    manifest_path: typeof (isRecord(handoff.inputs) ? handoff.inputs.manifest_path : undefined) === 'string'
      ? (handoff.inputs as Record<string, unknown>).manifest_path as string
      : '',
    units: {},
  };
  store.requests[requestId] = request;

  for (const outcome of outcomes) {
    const attempt: AttemptRecord = {
      kind: outcome.kind,
      disposition: outcome.disposition,
      attempt_id: outcome.attempt_id,
      artifact_revision: outcome.artifact_revision,
      input_revision: outcome.input_revision,
      evidence: outcome.evidence,
      recorded_at: outcome.recorded_at,
      log_fingerprint: outcome.log_fingerprint,
    };
    const record = request.units[outcome.unit_id];
    if (record === undefined) {
      request.units[outcome.unit_id] = { ...outcome, attempts: [attempt] };
      continue;
    }
    // Idempotent per (request_id, attempt_id, unit_id, log_fingerprint):
    // re-reading the same log records no second attempt and leaves the
    // disposition untouched, while a retry's new log lands as an attempt.
    if (record.attempts.some((entry) => entry.attempt_id === outcome.attempt_id && entry.log_fingerprint === outcome.log_fingerprint)) continue;
    record.attempts.push(attempt);
    const disposition = combineDisposition(record.attempts);
    // Top-level fields mirror the most recent attempt carrying the winning
    // disposition, so artifact_revision on a kept 'complete' describes the
    // bytes that completed, not a later failed retry's view.
    const winner = [...record.attempts].reverse().find((entry) => entry.disposition === disposition) ?? attempt;
    Object.assign(record, winner, { unit_id: outcome.unit_id, request_id: requestId, disposition });
  }
  writeStoreAtomic(manifestDir, store);
};

export function evaluateAttempt(handoffPath: string, logPath: string | null): UnitOutcome[] {
  const handoffAbs = resolveDeclaredPath(handoffPath);
  const handoffText = readFileSync(handoffAbs, 'utf8').replace(/^﻿/, '');
  const handoff: unknown = JSON.parse(handoffText);
  if (!isRecord(handoff)) throw new Error('unit-outcomes: handoff is not an object: ' + handoffPath);
  const inputs = isRecord(handoff.inputs) ? handoff.inputs : {};
  const manifestField = inputs.manifest_path;
  if (typeof manifestField !== 'string' || manifestField === '') {
    throw new Error('unit-outcomes: handoff carries no inputs.manifest_path: ' + handoffPath);
  }
  const manifestAbs = resolveDeclaredPath(manifestField);
  const manifestDir = dirname(manifestAbs);
  const manifest: unknown = existsSync(manifestAbs) ? loadYaml(readFileSync(manifestAbs, 'utf8')) : {};
  const manifestRecord = isRecord(manifest) ? manifest : {};
  const requestManifest: Record<string, unknown> = requestManifestFor(manifestRecord);
  const requestManifestPath: string = typeof manifestRecord.request_manifest_path === 'string'
    ? manifestRecord.request_manifest_path : manifestField;
  const requestId: string = requestIdFor(requestManifest);

  const lockPath: string = outcomesPath(manifestDir) + '.lock';
  const native: OutcomeLockApi = dlopen('libc.so.6', {
    flock: { args: [FFIType.i32, FFIType.i32], returns: FFIType.i32 },
    __errno_location: { args: [], returns: FFIType.ptr },
  });
  const descriptor: number = openSync(lockPath, 'a', 0o600);
  try {
    if (native.symbols.flock(descriptor, 2) !== 0) {
      const errorCode: number = read.i32(native.symbols.__errno_location() as Pointer);
      throw new Error('unit-outcomes: flock failed for ' + lockPath + ': ' + getSystemErrorName(-errorCode));
    }
    const store: OutcomeStore = readStoreFile(manifestDir);
    const outcomes: UnitOutcome[] = evaluateUnits(handoff, requestManifest, manifestDir, requestId, logPath);
    recordOutcomes(store, manifestDir, requestManifest, requestId,
      { ...handoff, inputs: { ...inputs, manifest_path: requestManifestPath } }, outcomes);
    return outcomes;
  } finally {
    closeSync(descriptor);
    native.close();
  }
}

// Revisions still describe the bytes on disk: every recorded artifact path
// rehashes equal, and spec/context inputs (plus rendered-review peer hashes
// re-derived from the artifact) rehash to the recorded input_revision.
const revisionsMatch = (record: StoredUnitOutcome, manifestUnit: Record<string, unknown> | undefined): boolean => {
  for (const [declared, hash] of Object.entries(record.artifact_revision)) {
    const bytes = fileBytes(declared);
    if (bytes === null || sha256Hex(bytes) !== hash) return false;
  }
  let rendered: ParsedReview | null = null;
  if (record.kind === 'rendered-review' || record.kind === 'rendered-variety') {
    const artifactPath = Object.keys(record.artifact_revision).find((path) => path.endsWith('.json'))
      ?? Object.keys(record.artifact_revision)[0]
      ?? null;
    rendered = record.kind === 'rendered-review'
      ? parseReviewArtifact(artifactPath)
      : (() => { const parsed = parseVarietyArtifact(artifactPath); return { review: null, ownHash: null, peerHashes: parsed.liveHashes }; })();
  }
  return inputRevisionFor(record.unit_id, inputPathsOf(manifestUnit), rendered) === record.input_revision;
};

export function readOutcomes(manifestDir: string): OutcomeStore {
  const store = readStoreFile(manifestDir);
  const live = liveRequestIds(store);
  const indexes = new Map<string, Map<string, Record<string, unknown>>>();
  for (const [requestId, request] of Object.entries(store.requests)) {
    const requestLive = live.has(requestId);
    let index = indexes.get(requestId);
    if (index === undefined) {
      index = new Map();
      try {
        const manifestFile = resolveDeclaredPath(request.manifest_path);
        if (existsSync(manifestFile)) {
          const manifest = loadYaml(readFileSync(manifestFile, 'utf8'));
          if (isRecord(manifest)) index = manifestUnitIndex(manifest);
        }
      } catch {
        // Unreadable manifest: units fall back to the empty index.
      }
      indexes.set(requestId, index);
    }
    for (const [unitId, record] of Object.entries(request.units)) {
      record.revisions_current = requestLive && revisionsMatch(record, index.get(unitId));
      record.current = requestLive
        && (record.disposition !== 'complete' || record.revisions_current);
    }
  }
  return store;
}

export function unfinishedUnits(manifestDir: string, manifest: { units: unknown[]; blueprint?: unknown; output_dir?: unknown; request_manifest_path?: string }): Set<string> {
  const unfinished = new Set<string>();
  const units = Array.isArray(manifest.units) ? manifest.units : [];
  const requestId = requestIdFor(requestManifestFor(manifest as Record<string, unknown>));
  const store = readOutcomes(manifestDir);
  for (const unit of units) {
    const unitId = isRecord(unit) && typeof unit.unit_id === 'string' ? unit.unit_id : null;
    if (unitId === null) continue;
    const record = store.requests[requestId]?.units[unitId];
    if (record === undefined || record.disposition !== 'complete' || record.current !== true) {
      unfinished.add(unitId);
    }
  }
  return unfinished;
}

export function unitStatus(manifestDir: string, unit: { unit_id: string }): 'complete' | 'pending' {
  const store = readOutcomes(manifestDir);
  for (const request of Object.values(store.requests)) {
    const record = request.units[unit.unit_id];
    if (record !== undefined && record.disposition === 'complete' && record.current === true) return 'complete';
  }
  return 'pending';
}
