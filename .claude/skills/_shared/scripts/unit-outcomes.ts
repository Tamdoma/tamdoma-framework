// Unit outcome evaluator: one shared module that turns batch-worker log facts
// into persisted per-unit dispositions (plan D1/D2/D6). The store lives at
// <manifest-dir>/unit-outcomes.json beside each lane's manifest; records are
// never deleted, only superseded — voiding (artifact/input/request drift) is
// computed live, so a stale "complete" stops counting without losing evidence.
import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve as resolvePath } from 'node:path';
import { getSystemErrorName } from 'node:util';
import { dlopen, FFIType, read, type Library, type Pointer } from 'bun:ffi';
import { load as loadYaml } from 'js-yaml';
import { parseLogFacts, UnresolvedLogFacts, type LogFactsContext, type LogFactsUnit } from '../../../hooks/infrastructure/log-facts';
import { repoRoot, resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { parseSiteReviewValue, parseVarietyFindings, type SiteReview, type VarietyFindings } from '../libraries/satellite-review-records';
import { hasPageUnitFields } from '../libraries/satellite-page-unit';
import type { Unit } from './batch-size-fit';

type PageEvidenceLibrary = typeof import('../libraries/page-evidence');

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
  // Set by transferInventory: the predecessor request id this record was
  // carried from across an inventory transition.
  carried_from?: string;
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

// units[].status is bookkeeping written by batch-lane sync / prep renders,
// not request identity: one strip rule shared by requestIdFor's hash input
// and transferInventory's entry-equality carry check.
const unitMinusStatus = (unit: unknown): unknown =>
  isRecord(unit) ? Object.fromEntries(Object.entries(unit).filter(([key]) => key !== 'status')) : unit;

export function requestIdFor(manifest: { blueprint?: unknown; output_dir?: unknown; units?: unknown; inventory_generation?: unknown }): string {
  const units = Array.isArray(manifest.units) ? manifest.units.map(unitMinusStatus) : manifest.units;
  return sha256Field(JSON.stringify(sortKeys(asJson({
    blueprint: manifest.blueprint,
    // Spellings of one folder hash one request: the normalized key, never
    // the as-written string, feeds the id (non-strings pass through as on
    // the un-normalized head).
    output_dir: typeof manifest.output_dir === 'string'
      ? normalizeOutputDirKey(manifest.output_dir)
      : manifest.output_dir,
    units,
    // Each inventory transition bumps inventory_generation so a retired unit
    // re-added verbatim never revisits its old request id; a manifest
    // without the field hashes exactly as before (#516).
    ...(manifest.inventory_generation !== undefined ? { inventory_generation: manifest.inventory_generation } : {}),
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

// artifactBytesAt is the read every declared output flows through: absence
// and a directory standing where the file should be both mean not delivered,
// so both read as null and the unit's missing list names the path instead of
// raising. Every other failure — a path through a regular file, a permission
// refusal — keeps throwing, because the output may be delivered and
// unreadable, which blocks rather than reads as absent.
const artifactBytesAt = (declared: string): Buffer | null => {
  try {
    return fileBytes(declared);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EISDIR') return null;
    throw error;
  }
};

// isDirectoryAt answers whether a path that read as undelivered is a
// directory, so the missing entry can say what sits there.
const isDirectoryAt = (declared: string): boolean => {
  try {
    return statSync(resolveDeclaredPath(declared)).isDirectory();
  } catch {
    return false;
  }
};

// One read path for every artifact byte: a pinned byte wins so the
// recorded revision and the content check cover the same file content
// (#800's record race).
const readArtifactBytes = (declared: string, pinned?: ReadonlyMap<string, Buffer | null>): Buffer | null =>
  pinned !== undefined && pinned.has(declared) ? pinned.get(declared) ?? null : artifactBytesAt(declared);

// artifact_revision: declared path -> raw sha256 over every declared artifact
// (outputs[] union the unit's path), sorted by key. Missing files are skipped
// by the caller before a disposition is decided complete.
const artifactRevisionFor = (paths: string[], pinned?: ReadonlyMap<string, Buffer | null>): { revision: Record<string, string>; missing: string[] } => {
  const revision: Record<string, string> = {};
  const missing: string[] = [];
  for (const declared of [...new Set(paths)].sort()) {
    const bytes = readArtifactBytes(declared, pinned);
    if (bytes === null) {
      missing.push(isDirectoryAt(declared) ? `${declared} is a directory, list its files` : declared);
    } else {
      revision[declared] = sha256Hex(bytes);
    }
  }
  return { revision, missing };
};

const unitPathOf = (manifestUnit: Record<string, unknown> | undefined, manifest: Record<string, unknown>, manifestDir: string): string | null => {
  // The manifest unit is the only identity authority (#429/#439): its path
  // is output_dir-relative and resolves once; handoff fields are never
  // read here.
  const declared = manifestUnit?.path;
  if (typeof declared !== 'string' || declared === '') return null;
  const resolved = join(resolveOutputDir(manifestDir, manifest.output_dir), declared);
  const root = repoRoot().replace(/\/+$/, '');
  return resolved.startsWith(root + '/') ? resolved.slice(root.length) : resolved;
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
  return { review, ownHash: review.capture_manifest_hash, peerHashes: {} };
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
// kinds the artifact's site-set hashes: the reviewed site's capture_manifest_hash
// plus, for rendered-variety, each live peer hash named by the findings}.
const inputRevisionFor = (
  unitId: string,
  inputPaths: string[],
  rendered: ParsedReview | null,
  bytesFor: (declared: string) => Buffer | null = fileBytes,
): string =>
  sha256Field(JSON.stringify({
    unit_id: unitId,
    inputs: inputPaths.map((path) => ({ path, sha256: (() => { const b = bytesFor(path); return b === null ? null : sha256Hex(b); })() })),
    capture_manifest_hash: rendered?.ownHash ?? null,
    peer_hashes: rendered === null ? {} : rendered.peerHashes,
  }));

const kindFor = (skill: string, unit: Record<string, unknown> | undefined): UnitKind => {
  if (skill === 'dev-extract-batch' && unit?.review_only === true) return 'extraction-review';
  if (skill === 'write-satellite-batch' && unit?.review_only === true) return 'satellite-update';
  if (skill === 'test-rendered-satellite-batch') {
    return unit?.unit_type === 'network-variety' ? 'rendered-variety' : 'rendered-review';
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
  pageEvidence?: { slug: string; evidencePath: string; bodySha256: string | null; evidenceBytes: Buffer | null },
  pinned?: ReadonlyMap<string, Buffer | null>,
): { ok: boolean; missing: string[]; review: ParsedReview | null } => {
  const { missing } = artifactRevisionFor(artifactPaths, pinned);
  const empty = artifactPaths.filter((path) => {
    const bytes = readArtifactBytes(path, pinned);
    return bytes !== null && bytes.length === 0;
  });
  if (missing.length > 0 || empty.length > 0) {
    return { ok: false, missing: [...missing, ...empty], review: null };
  }
  if (pageEvidence !== undefined) {
    const { checkPageEvidence } = require('../libraries/page-evidence') as PageEvidenceLibrary;
    const check = checkPageEvidence({
      slug: pageEvidence.slug,
      evidencePath: pageEvidence.evidencePath,
      pageBodySha256: pageEvidence.bodySha256,
      evidenceBytes: pageEvidence.evidenceBytes,
    });
    if (!check.ok) return { ok: false, missing: check.reasons, review: null };
  }
  if ((kind === 'extraction-review' || kind === 'satellite-update' || kind === 'rendered-review' || kind === 'rendered-variety') && artifactPath === null) {
    return { ok: false, missing: ['<unit path>'], review: null };
  }
  if (kind === 'rendered-review') {
    const parsed = parseReviewArtifact(artifactPath);
    return parsed.review !== null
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

// The one unit-dispatch signal every store read/write and manifest-comparison
// gate routes through (#652): a handoff dispatched batch units only when it
// carries a non-empty work.items and a manifest. A review record naming
// inputs.unit_ids plus a domain manifest is no unit dispatch; a worker
// handoff with items but no manifest never reaches the evaluator.
export function isUnitDispatch(handoff: Record<string, unknown> | null | undefined): boolean {
  if (!isRecord(handoff)) return false;
  const work = handoff.work;
  const inputs = handoff.inputs;
  return isRecord(work)
    && Array.isArray(work.items)
    && work.items.length > 0
    && isRecord(inputs)
    && typeof inputs.manifest_path === 'string';
}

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
  const pageEvidenceLibrary = skill === 'write-satellite-batch'
    ? require('../libraries/page-evidence') as PageEvidenceLibrary
    : null;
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
    // Unit identity comes from the manifest unit alone; the dispatched item
    // only says which unit_ids this attempt ran.
    const kind = kindFor(skill, manifestUnit);
    const facts = factsByUnit.get(unitId) ?? null;
    const unitPath = unitPathOf(manifestUnit, manifest, manifestDir);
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
    // A satellite page unit declares its own truth: its page and evidence
    // bytes are pinned once, so the content check and the recorded revision
    // cover the same content and a sibling write between validation and
    // hashing cannot record itself (#800's record race).
    const isPageUnit = pageEvidenceLibrary !== null
      && manifestUnit !== undefined
      && pageEvidenceLibrary.isSatellitePageUnit({ ...manifestUnit, skill });
    const declaredEvidence = isPageUnit ? String(manifestUnit.evidence_path) : null;
    if (declaredEvidence !== null) artifactPaths.push(declaredEvidence);
    const pinned = new Map<string, Buffer | null>();
    if (declaredEvidence !== null) pinned.set(declaredEvidence, artifactBytesAt(declaredEvidence));
    if (isPageUnit && unitPath !== null) pinned.set(unitPath, artifactBytesAt(unitPath));
    const pageEvidence = isPageUnit
      ? {
        slug: pageEvidenceLibrary.unitSlug(manifestUnit) as string,
        evidencePath: declaredEvidence as string,
        evidenceBytes: pinned.get(declaredEvidence as string) ?? null,
        bodySha256: ((): string | null => {
          const pageBytes = unitPath === null ? null : pinned.get(unitPath) ?? null;
          if (pageBytes === null) return null;
          const { parseMarkdownDocument } = require('../../write-satellite-content/scripts/content-weaver-contract') as typeof import('../../write-satellite-content/scripts/content-weaver-contract');
          try {
            return sha256Hex(parseMarkdownDocument(pageBytes.toString('utf8')).body);
          } catch {
            return null;
          }
        })(),
      }
      : undefined;
    const artifactPath = kind === 'rendered-review' || kind === 'rendered-variety'
      ? reviewArtifactPath(unitPath, outputs)
      : unitPath ?? outputs[0] ?? null;

    let disposition: UnitDisposition;
    let review: ParsedReview | null = null;
    let missing: string[] = [];
    if (facts === null || facts.result !== 'done') {
      disposition = facts === null ? 'unresolved' : facts.result === 'failed' ? 'failed' : 'unresolved';
    } else {
      const check = domainCheck(kind, artifactPaths, artifactPath, pageEvidence, pinned);
      review = check.review;
      missing = check.missing;
      disposition = check.ok ? 'complete' : 'unresolved';
    }

    const { revision } = artifactRevisionFor(artifactPaths, pinned);
    const evidence: UnitEvidence = {
      log_path: logPath,
      result: facts?.result ?? null,
      outputs,
      findings: facts === null && factsError !== null ? [factsError] : (facts?.findings ?? []),
      ...(missing.length > 0 ? { missing } : {}),
      ...familyEvidence(manifestUnit, assignments, unitPath),
    };

    return {
      unit_id: unitId,
      kind,
      disposition,
      request_id: requestId,
      attempt_id: attemptId,
      artifact_revision: revision,
      input_revision: inputRevisionFor(unitId, inputPathsOf(manifestUnit), review),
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
    // Same-key rule: re-evaluating one attempt over an unchanged log records
    // a new attempt only when no stored attempt of that key completed the
    // unit and the disposition moved — an output delivered after a blocked
    // verdict with the log untouched therefore records, while a plain re-read
    // never duplicates. A unit a key attempt completed is never re-recorded:
    // post-completion drift voids it through revisionsMatch instead.
    const keyAttempts = record.attempts.filter((entry) => entry.attempt_id === outcome.attempt_id && entry.log_fingerprint === outcome.log_fingerprint);
    if (keyAttempts.length > 0) {
      const latestDisposition = keyAttempts[keyAttempts.length - 1].disposition;
      if (keyAttempts.some((entry) => entry.disposition === 'complete') || latestDisposition === outcome.disposition) continue;
    }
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

// The verdict must agree with the store (#design 1a): a unit the store
// holds complete-but-not-current — its completing proof drifted after the
// fact, the same-key rule kept the original record — can never read back as
// complete from a re-evaluation of fresh bytes, or a recheck would commit
// the drifted bytes against the store's own ruling.
const storeAdjustedOutcome = (
  outcome: UnitOutcome,
  store: OutcomeStore,
  requestId: string,
  unitIndex: Map<string, Record<string, unknown>>,
  requestManifest: Record<string, unknown>,
  manifestDir: string,
): UnitOutcome => {
  const record = store.requests[requestId]?.units[outcome.unit_id];
  if (outcome.disposition !== 'complete' || record === undefined || record.disposition !== 'complete') return outcome;
  if (revisionsMatch(record, unitIndex.get(outcome.unit_id), requestManifest, manifestDir)) return outcome;
  // One entry per file: the revision keys spell one artifact twice when the
  // log output and the manifest unit path differ by a leading slash.
  const drifted: string[] = [];
  const seen = new Set<string>();
  for (const [declared, hash] of Object.entries(record.artifact_revision)) {
    const bytes = artifactBytesAt(declared);
    if (bytes !== null && sha256Hex(bytes) === hash) continue;
    const spelling = declared.replace(/^\/+/, '');
    if (seen.has(spelling)) continue;
    seen.add(spelling);
    drifted.push(declared + ' changed since the completing attempt');
  }
  // Artifact bytes can all match while the void lives in the input or
  // satellite leg; the downgrade still owes evidence.
  if (drifted.length === 0) drifted.push('inputs or satellite content changed since the completing attempt');
  return {
    ...outcome,
    disposition: 'unresolved',
    evidence: { ...outcome.evidence, missing: [...outcome.evidence.missing ?? [], ...drifted] },
  };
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

  return withOutcomeLock(manifestDir, (store) => {
    const outcomes: UnitOutcome[] = evaluateUnits(handoff, requestManifest, manifestDir, requestId, logPath);
    recordOutcomes(store, manifestDir, requestManifest, requestId,
      { ...handoff, inputs: { ...inputs, manifest_path: requestManifestPath } }, outcomes);
    const unitIndex = manifestUnitIndex(requestManifest);
    return outcomes.map((outcome) => storeAdjustedOutcome(outcome, store, requestId, unitIndex, requestManifest, manifestDir));
  });
}

const readBytesSoft = (declared: string): Buffer | null => {
  try {
    return fileBytes(declared);
  } catch {
    // Unreadable for any reason (a directory in the file's place, a dead
    // symlink) is unreadable, never an abort of the whole status read.
    return null;
  }
};

const wasSatelliteWriter = (record: StoredUnitOutcome): boolean => {
  if (record.kind === 'satellite-update') return true;
  const { log_path: logPath } = record.evidence;
  if (record.kind !== 'ordinary' || record.log_fingerprint === undefined || logPath === null) return false;
  const bytes = readBytesSoft(logPath);
  if (bytes === null) return false;
  const log = bytes.toString('utf8');
  // The saved fingerprint identifies the log validated by evaluateUnits
  // against the handoff skill for this winning attempt.
  return sha256Hex(log) === record.log_fingerprint
    && parseLogFacts(log, null).skill === 'write-satellite-batch';
};

// A complete satellite page stays current while its granting check passes
// on disk. All other records match their stored artifact hashes. In either
// case spec/context inputs must match the stored input revision.
const revisionsMatch = (
  record: StoredUnitOutcome,
  manifestUnit: Record<string, unknown> | undefined,
  manifest: Record<string, unknown> | undefined,
  manifestDir: string,
  bytesFor?: (declared: string) => Buffer | null,
): boolean => {
  if (record.disposition !== 'complete' || manifestUnit === undefined
    || !hasPageUnitFields(manifestUnit) || !wasSatelliteWriter(record)) {
    for (const [declared, hash] of Object.entries(record.artifact_revision)) {
      const bytes = artifactBytesAt(declared);
      if (bytes === null || sha256Hex(bytes) !== hash) return false;
    }
  } else {
    const evidencePath = String(manifestUnit.evidence_path);
    const artifactKeys = Object.keys(record.artifact_revision);
    const { unitSlug } = require('../libraries/page-evidence') as PageEvidenceLibrary;
    const slug = unitSlug(manifestUnit);
    const unitPath = unitPathOf(manifestUnit, manifest ?? {}, manifestDir);
    const pageBytes = unitPath === null ? null : readBytesSoft(unitPath);
    const bodySha256 = ((): string | null => {
      if (pageBytes === null) return null;
      const { parseMarkdownDocument } = require('../../write-satellite-content/scripts/content-weaver-contract') as typeof import('../../write-satellite-content/scripts/content-weaver-contract');
      try {
        return sha256Hex(parseMarkdownDocument(pageBytes.toString('utf8')).body);
      } catch {
        return null;
      }
    })();
    // Same inputs evaluateUnits pins at recording: a null slug flows into
    // checkPageEvidence and fails slug_mismatch exactly as it would have
    // there, so the re-check never skips a leg the original check ran.
    const pageEvidence = {
      slug: slug as string,
      evidencePath,
      evidenceBytes: readBytesSoft(evidencePath),
      bodySha256,
    };
    // domainCheck requires a non-null artifactPath for satellite-update,
    // mirroring evaluateUnits' unitPath ?? outputs[0] ?? null.
    const artifactPath = record.kind === 'satellite-update'
      ? unitPath ?? artifactKeys[0] ?? null
      : null;
    // Artifact reads are soft here too: a directory standing where a file
    // was recorded reads as missing inside the check instead of throwing.
    const check = domainCheck(
      record.kind,
      artifactKeys,
      artifactPath,
      pageEvidence,
      new Map(artifactKeys.map((declared) => [declared, readBytesSoft(declared)])),
    );
    if (!check.ok) return false;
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
  return inputRevisionFor(record.unit_id, inputPathsOf(manifestUnit), rendered, bytesFor ?? fileBytes) === record.input_revision;
};

// One store-writer serialization point: <store>.lock under the manifest dir,
// exclusive flock, read inside. evaluateAttempt and transferInventory both
// write through this.
const withOutcomeLock = <T>(manifestDir: string, fn: (store: OutcomeStore) => T): T => {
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
    return fn(readStoreFile(manifestDir));
  } finally {
    closeSync(descriptor);
    native.close();
  }
};

// A passing review edits writer pages in place. Each complete record whose
// stored hash for an edited page equals that page's pre-review hash gains a
// 'reviewed' attempt carrying the new hash. input_revision is copied, so spec
// drift still voids the record.
export function supersedeReviewedArtifacts(
  manifestDir: string,
  preReview: ReadonlyMap<string, string>,
  review: { attempt_id: string; log_path: string },
): string[] {
  if (!existsSync(outcomesPath(manifestDir))) return [];
  return withOutcomeLock(manifestDir, (store) => {
    const logFingerprint: string = sha256Hex(readFileSync(resolveDeclaredPath(review.log_path)));
    const recordedAt: string = new Date().toISOString();
    const superseded: string[] = [];
    for (const request of Object.values(store.requests)) {
      for (const record of Object.values(request.units)) {
        if (record.disposition !== 'complete') continue;
        if (record.attempts.some((entry) => entry.attempt_id === review.attempt_id && entry.log_fingerprint === logFingerprint)) continue;
        const reviewed: Record<string, string> = Object.fromEntries(
          Object.entries(record.artifact_revision).flatMap(([declared, hash]): [string, string][] => {
            const before: string | undefined = preReview.get(resolveDeclaredPath(declared));
            if (before === undefined || before !== hash) return [];
            const bytes: Buffer | null = fileBytes(declared);
            const current: string | null = bytes === null ? null : sha256Hex(bytes);
            return current === null || current === hash ? [] : [[declared, current]];
          }),
        );
        if (Object.keys(reviewed).length === 0) continue;
        const attempt: AttemptRecord = {
          kind: record.kind,
          disposition: 'complete',
          attempt_id: review.attempt_id,
          artifact_revision: { ...record.artifact_revision, ...reviewed },
          input_revision: record.input_revision,
          evidence: { log_path: review.log_path, result: 'reviewed', outputs: Object.keys(reviewed), findings: [] },
          recorded_at: recordedAt,
          log_fingerprint: logFingerprint,
        };
        record.attempts.push(attempt);
        Object.assign(record, attempt);
        superseded.push(record.unit_id);
      }
    }
    if (superseded.length > 0) writeStoreAtomic(manifestDir, store);
    return superseded.sort();
  });
}

export function readOutcomes(manifestDir: string, projected?: { request: Record<string, unknown>; inputBytes?: ReadonlyMap<string, Buffer> }): OutcomeStore {
  const store = readStoreFile(manifestDir);
  const live = liveRequestIds(store);
  // A projected request counts as live without a manifest file: its id and
  // unit index come from the in-memory manifest, and only its records hash
  // inputs through inputBytes (absent paths fall back to disk).
  const projectedId = projected === undefined ? null : requestIdFor(projected.request);
  if (projectedId !== null) live.add(projectedId);
  const projectedBytes: ((declared: string) => Buffer | null) | undefined = projected === undefined
    ? undefined
    : (declared) => projected.inputBytes?.get(declared) ?? fileBytes(declared);
  const indexes = new Map<string, Map<string, Record<string, unknown>>>();
  for (const [requestId, request] of Object.entries(store.requests)) {
    const requestLive = live.has(requestId);
    let index = indexes.get(requestId);
    let requestManifest: Record<string, unknown> | undefined;
    let requestManifestDir = manifestDir;
    if (index === undefined) {
      index = new Map();
      if (projected !== undefined && requestId === projectedId) {
        index = manifestUnitIndex(projected.request);
        requestManifest = projected.request;
      } else {
        try {
          const manifestFile = resolveDeclaredPath(request.manifest_path);
          if (existsSync(manifestFile)) {
            const manifest = loadYaml(readFileSync(manifestFile, 'utf8'));
            if (isRecord(manifest)) {
              index = manifestUnitIndex(manifest);
              requestManifest = manifest;
              requestManifestDir = dirname(manifestFile);
            }
          }
        } catch {
          // Unreadable manifest: units fall back to the empty index.
        }
      }
      indexes.set(requestId, index);
    }
    const bytesFor = requestId === projectedId ? projectedBytes : undefined;
    for (const [unitId, record] of Object.entries(request.units)) {
      record.revisions_current = requestLive && revisionsMatch(record, index.get(unitId), requestManifest, requestManifestDir, bytesFor);
      record.current = requestLive
        && (record.disposition !== 'complete' || record.revisions_current);
    }
  }
  return store;
}

export function unfinishedUnits(manifestDir: string, manifest: { units: unknown[]; blueprint?: unknown; output_dir?: unknown; request_manifest_path?: string }, opts?: { inputBytes?: ReadonlyMap<string, Buffer> }): Set<string> {
  const unfinished = new Set<string>();
  const units = Array.isArray(manifest.units) ? manifest.units : [];
  const request = requestManifestFor(manifest as Record<string, unknown>);
  const requestId = requestIdFor(request);
  const store = opts === undefined
    ? readOutcomes(manifestDir)
    : readOutcomes(manifestDir, { request, inputBytes: opts.inputBytes });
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

// Inventory transition carry (#516): the manifest is rewritten in place and
// inventory_generation bumped, so the successor request is a new id. Before
// the rewrite is published, this copies each retained unit's predecessor
// record that is complete, current, entry-equal (minus status) and outside
// the transition's rewrite set into the successor request under the same
// store lock. The copy keeps attempts[], attempt_id and log_fingerprint
// verbatim, rewrites request_id and marks carried_from; a unit already
// recorded under the successor request is never overwritten.
export function transferInventory(
  manifestPath: string,
  successorPath: string,
  rewriteUnits: ReadonlySet<string>,
): { request_id: string; carried: string[] } {
  const manifestAbs = resolveDeclaredPath(manifestPath);
  if (!existsSync(manifestAbs)) {
    throw new Error('unit-outcomes: transfer predecessor manifest missing: ' + manifestPath);
  }
  const manifestDir = dirname(manifestAbs);
  const manifest: unknown = loadYaml(readFileSync(manifestAbs, 'utf8'));
  const predRequest: Record<string, unknown> = requestManifestFor(isRecord(manifest) ? manifest : {});
  const successorAbs = resolveDeclaredPath(successorPath);
  if (!existsSync(successorAbs)) {
    throw new Error('unit-outcomes: transfer successor manifest missing: ' + successorPath);
  }
  const succParsed: unknown = loadYaml(readFileSync(successorAbs, 'utf8'));
  const succRequest: Record<string, unknown> = requestManifestFor(isRecord(succParsed) ? succParsed : {});
  const predId = requestIdFor(predRequest);
  const succId = requestIdFor(succRequest);
  if (predId === succId) return { request_id: succId, carried: [] };

  const succIndex = manifestUnitIndex(succRequest);
  return withOutcomeLock(manifestDir, (store) => {
    const carried: string[] = [];
    const pred = store.requests[predId];
    if (pred === undefined) return { request_id: succId, carried };
    if (!liveRequestIds(store).has(predId)) return { request_id: succId, carried };
    // Same index readOutcomes builds for revision checks: the units of the
    // manifest the predecessor request recorded, through requestManifestFor.
    let predIndex = new Map<string, Record<string, unknown>>();
    let predManifestRecord: Record<string, unknown> | undefined;
    let predManifestDir = manifestDir;
    try {
      const predManifestFile = resolveDeclaredPath(pred.manifest_path);
      if (existsSync(predManifestFile)) {
        const predManifest: unknown = loadYaml(readFileSync(predManifestFile, 'utf8'));
        if (isRecord(predManifest)) {
          predIndex = manifestUnitIndex(predManifest);
          predManifestRecord = predManifest;
          predManifestDir = dirname(predManifestFile);
        }
      }
    } catch {
      predIndex = new Map();
    }
    for (const [unitId, record] of Object.entries(pred.units)) {
      if (rewriteUnits.has(unitId)) continue;
      if (record.disposition !== 'complete' || !revisionsMatch(record, predIndex.get(unitId), predManifestRecord, predManifestDir)) continue;
      const succEntry = succIndex.get(unitId);
      const predEntry = predIndex.get(unitId);
      if (succEntry === undefined || predEntry === undefined) continue;
      if (JSON.stringify(sortKeys(asJson(unitMinusStatus(succEntry))))
        !== JSON.stringify(sortKeys(asJson(unitMinusStatus(predEntry))))) continue;
      carried.push(unitId);
      const next: RequestRecord = store.requests[succId] ?? {
        phase: pred.phase,
        manifest_path: pred.manifest_path,
        units: {},
      };
      store.requests[succId] = next;
      if (next.units[unitId] !== undefined) continue;
      const copy = JSON.parse(JSON.stringify(record)) as StoredUnitOutcome;
      delete copy.current;
      delete copy.revisions_current;
      copy.request_id = succId;
      copy.carried_from = predId;
      next.units[unitId] = copy;
    }
    writeStoreAtomic(manifestDir, store);
    return { request_id: succId, carried: carried.sort() };
  });
}
