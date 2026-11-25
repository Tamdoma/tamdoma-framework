import { decodeHtml } from '../../shared/html-entities';

const APPLIED_ANNOTATIONS_SCHEMA_ID = 'applied-annotations-v1' as const;

const FINGERPRINT_PATTERN = /^[0-9a-f]{64}$/;
const RENDERED_SURFACE_PATTERN = /\.html?$/i;
const ABSOLUTE_PATH_PATTERN = /^([A-Za-z]:)?[\\/]/;

/**
 * Producing subroutines named in `LENS_CLOSURE_EVIDENCE_MISSING`, so an operator hitting the
 * refusal mid-batch reads the remedy from the error rather than from the issue plan.
 */
const EVIDENCE_PRODUCER_SUBROUTINES =
  'design-create-mockup phases/whole-skill-mockup-refine or dev-build-astro targeted/apply-site-annotations';

const DISPOSITIONS = [
  'applied_design',
  'applied_content',
  'needs_operator',
  'out_of_scope',
  'already_applied'
] as const;

export type ClosureDisposition = (typeof DISPOSITIONS)[number];
export type AppliedClosureDisposition = Extract<ClosureDisposition, 'applied_design' | 'applied_content'>;
const REQUIRED_FIELD_BY_DISPOSITION: Partial<Record<ClosureDisposition, 'reason'>> = {
  needs_operator: 'reason'
};

/**
 * Per-entry replacement assertion. `present` literals must occur in at least one listed path;
 * `absent` literals must occur in none of them. Both are matched against the raw and the
 * entity-decoded view of every file, so one literal spans an escaped rendered surface and a raw
 * writer deliverable without the producer having to serialize per surface.
 */
export interface EditEvidence {
  paths: string[];
  present: string[];
  absent: string[];
  /**
   * Repo-relative writer/composition inputs the entry's edits derive from (page-data-build-entry
   * provenance). Absent on rounds written before the contract; those parse and verify as before.
   */
  source_files?: string[];
}

/** One string an annotation replaced on a mockup and in its writer file. */
export interface Replacement {
  replaced_text: string;
  applied_text: string;
}

interface AppliedAnnotationsEntry {
  id: string;
  fingerprint: string;
  disposition: ClosureDisposition;
  reason?: string;
  previous_fingerprint?: string;
  applied_text?: string;
  replacements?: Replacement[];
  section_ids?: string[];
  edit_evidence?: EditEvidence;
}

interface AppliedAnnotationsRound {
  round: number;
  base_file: string;
  snapshot_pulled_at: string;
  page_scope: string;
  entries: AppliedAnnotationsEntry[];
  touched_files: string[];
}

export interface AppliedAnnotationsManifest {
  $schema: typeof APPLIED_ANNOTATIONS_SCHEMA_ID;
  rounds: AppliedAnnotationsRound[];
}

export interface ClosureProofReference {
  appliedAnnotationsPath: string;
  schemaId: typeof APPLIED_ANNOTATIONS_SCHEMA_ID;
  round: number;
  disposition: AppliedClosureDisposition;
  fingerprint: string;
  editEvidence: EditEvidence | null;
}

/** A proof reference whose evidence has actually been checked against the deliverable bytes. */
export interface AuthorizedClosureProof extends ClosureProofReference {
  editEvidence: EditEvidence;
  verifiedPaths: string[];
}

type LensClosureEvidenceErrorCode =
  | 'LENS_CLOSURE_EVIDENCE_MISSING'
  | 'LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT'
  | 'LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT'
  | 'LENS_CLOSURE_EVIDENCE_UNREADABLE';

export type LensClosureProofErrorCode =
  | 'LENS_CLOSURE_PROOF_REQUIRED'
  | 'LENS_CLOSURE_PROOF_INVALID'
  | 'LENS_CLOSURE_PROOF_MISMATCH'
  | LensClosureEvidenceErrorCode;

export type ClosureProofRemediation = 'connectors/resolve' | 'connectors/verify-closures';

export class LensClosureProofError extends Error {
  readonly code: LensClosureProofErrorCode;
  readonly detail: string;
  readonly appliedAnnotationsPath: string | null;
  readonly annotationId: string | null;
  readonly disposition: ClosureDisposition | null;

  constructor(params: {
    code: LensClosureProofErrorCode;
    message: string;
    appliedAnnotationsPath?: string | null;
    annotationId?: string | null;
    disposition?: ClosureDisposition | null;
    remediation?: ClosureProofRemediation;
  }) {
    super(`${params.code}: ${params.message} Use dev-lens-connector ${params.remediation ?? 'connectors/resolve'}.`);
    this.name = 'LensClosureProofError';
    this.code = params.code;
    this.detail = params.message;
    this.appliedAnnotationsPath = params.appliedAnnotationsPath ?? null;
    this.annotationId = params.annotationId ?? null;
    this.disposition = params.disposition ?? null;
  }
}

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
type JsonObject = { [key: string]: JsonValue };

function isJsonObject(value: JsonValue): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function invalid(path: string, detail: string): LensClosureProofError {
  return new LensClosureProofError({
    code: 'LENS_CLOSURE_PROOF_INVALID',
    message: `Applied-annotations manifest "${path}" is invalid: ${detail}`,
    appliedAnnotationsPath: path
  });
}

function requireNonEmptyString(value: JsonValue | undefined, field: string, path: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw invalid(path, `${field} must be a non-empty string`);
  }
  return value;
}

function parseOptionalString(value: JsonValue | undefined, field: string, path: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw invalid(path, `${field} must be a string when present`);
  return value;
}

function requireFingerprint(value: JsonValue | undefined, field: string, path: string): string {
  const fingerprint = requireNonEmptyString(value, field, path);
  if (!FINGERPRINT_PATTERN.test(fingerprint)) {
    throw invalid(path, `${field} must be a 64-character lowercase hex SHA-256 digest`);
  }
  return fingerprint;
}

function isAppliedDisposition(disposition: ClosureDisposition): disposition is AppliedClosureDisposition {
  return disposition === 'applied_design' || disposition === 'applied_content';
}

function parseStringArray(value: JsonValue | undefined, field: string, path: string): string[] {
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string')) {
    throw invalid(path, `${field} must be an array of strings`);
  }
  return value as string[];
}

/**
 * Evidence arrays carry path and literal anchors, and the verifier matches literals by substring.
 * An empty or whitespace-only member occurs in every file, so it would satisfy `present` without
 * proving anything and fail `absent` unconditionally; both are refused before they reach the check.
 */
function parseAnchorArray(value: JsonValue | undefined, field: string, path: string): string[] {
  const entries = parseStringArray(value, field, path);
  if (entries.some((entry) => entry.trim() === '')) {
    throw invalid(path, `${field} must not contain empty or whitespace-only members`);
  }
  return entries;
}

function parseNonEmptyAnchorArray(value: JsonValue | undefined, field: string, path: string): string[] {
  const entries = parseAnchorArray(value, field, path);
  if (entries.length === 0) throw invalid(path, `${field} must not be empty`);
  return entries;
}

function assertEvidencePathShape(evidencePath: string, field: string, path: string, touchedFiles: readonly string[]): void {
  if (evidencePath.includes('\\')) throw invalid(path, `${field} "${evidencePath}" must use forward slashes`);
  if (ABSOLUTE_PATH_PATTERN.test(evidencePath)) throw invalid(path, `${field} "${evidencePath}" must be deliverable-relative`);
  if (evidencePath.split('/').includes('..')) throw invalid(path, `${field} "${evidencePath}" must not contain ".." segments`);
  if (!touchedFiles.includes(evidencePath)) {
    throw invalid(path, `${field} "${evidencePath}" is not a member of the round's touched_files`);
  }
}

/**
 * Source provenance obeys the handoff-validator shape (validate-handoff-schema.ts
 * validateEditEvidence): repo-relative forward-slash strings, no leading slash, no parent
 * traversal, no backslashes. Unlike evidence paths they are never members of touched_files,
 * because they live outside the deliverable root in the writer and composition folders.
 */
function assertSourceFileShape(sourceFile: string, field: string, path: string): void {
  if (sourceFile.includes('\\')) throw invalid(path, `${field} "${sourceFile}" must use forward slashes`);
  if (ABSOLUTE_PATH_PATTERN.test(sourceFile)) throw invalid(path, `${field} "${sourceFile}" must be repo-relative`);
  if (sourceFile.split('/').includes('..')) throw invalid(path, `${field} "${sourceFile}" must not contain ".." segments`);
}

/**
 * E4 — an `applied_content` entry must anchor every rendered surface the round touched plus at
 * least one non-rendered surface, so a content edit cannot be substantiated on the writer
 * deliverable alone while the rendered page still carries the original.
 */
function assertContentPathCoverage(paths: readonly string[], field: string, path: string, touchedFiles: readonly string[]): void {
  for (const touched of touchedFiles) {
    if (RENDERED_SURFACE_PATTERN.test(touched) && !paths.includes(touched)) {
      throw invalid(path, `${field}.paths must include the round's rendered surface "${touched}"`);
    }
  }
  if (!paths.some((candidate) => !RENDERED_SURFACE_PATTERN.test(candidate))) {
    throw invalid(path, `${field}.paths must include at least one non-rendered surface`);
  }
}

/**
 * The text an `applied_content` entry claims: one built-site pair, or every mockup replacement.
 * Each applied string must be a `present` literal and each mockup replaced string must lie inside an
 * `absent` literal, so no listed string escapes the evidence check.
 */
type ContentClaim =
  | { kind: 'built_site'; appliedText: string }
  | { kind: 'mockup'; replacements: Replacement[] };

function assertClaimInEvidence(claim: ContentClaim, present: readonly string[], absent: readonly string[], field: string, path: string): void {
  if (claim.kind === 'built_site') {
    if (!present.includes(claim.appliedText)) throw invalid(path, `${field}.present must contain applied_text verbatim`);
    return;
  }
  claim.replacements.forEach((replacement, index) => {
    if (!present.includes(replacement.applied_text)) {
      throw invalid(path, `${field}.present must contain replacements[${index}].applied_text verbatim`);
    }
    if (!absent.some((literal) => literal.includes(replacement.replaced_text))) {
      throw invalid(path, `replacements[${index}].replaced_text must occur inside an ${field}.absent literal`);
    }
  });
}

function parseReplacements(value: JsonValue | undefined, field: string, path: string): Replacement[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw invalid(path, `${field} must be a non-empty array of {replaced_text, applied_text}. For a retired single-pair mockup manifest, keep final.html, _applied-annotations.json and the writer files in place. Follow .claude/skills/dev-lens-connector/subroutines/connectors/resolve.md#pre-upgrade-mockup-recovery to prepare a round-1 restart`);
  }
  return value.map((item, index) => {
    if (!isJsonObject(item)) throw invalid(path, `${field}[${index}] must be an object`);
    return {
      replaced_text: requireNonEmptyString(item.replaced_text, `${field}[${index}].replaced_text`, path),
      applied_text: requireNonEmptyString(item.applied_text, `${field}[${index}].applied_text`, path)
    };
  });
}

function parseEditEvidence(
  value: JsonValue,
  field: string,
  path: string,
  round: { touchedFiles: readonly string[]; disposition: ClosureDisposition; claim: ContentClaim | null }
): EditEvidence {
  if (!isJsonObject(value)) throw invalid(path, `${field} must be an object`);
  const paths = parseNonEmptyAnchorArray(value.paths, `${field}.paths`, path);
  for (const evidencePath of paths) assertEvidencePathShape(evidencePath, `${field}.paths`, path, round.touchedFiles);
  const present = parseNonEmptyAnchorArray(value.present, `${field}.present`, path);
  const absent = value.absent === undefined ? [] : parseAnchorArray(value.absent, `${field}.absent`, path);
  for (const removed of absent) {
    const subsuming = present.find((literal) => literal.includes(removed));
    if (subsuming !== undefined) {
      throw invalid(path, `${field}.absent literal ${JSON.stringify(removed)} is a substring of ${field}.present literal ${JSON.stringify(subsuming)}; a correct edit leaves it present, so widen the absent anchor with surrounding source or route the entry to needs_operator`);
    }
  }
  if (round.claim !== null) {
    assertContentPathCoverage(paths, field, path, round.touchedFiles);
    assertClaimInEvidence(round.claim, present, absent, field, path);
  }
  if (isAppliedDisposition(round.disposition) && absent.length === 0) {
    throw invalid(path, `${field}.absent must be a non-empty array for disposition "${round.disposition}"`);
  }
  if (value.source_files === undefined) return { paths, present, absent };
  const sourceFiles = parseAnchorArray(value.source_files, `${field}.source_files`, path);
  for (const sourceFile of sourceFiles) assertSourceFileShape(sourceFile, `${field}.source_files`, path);
  return { paths, present, absent, source_files: sourceFiles };
}

function parseEntry(value: JsonValue, field: string, path: string, touchedFiles: readonly string[]): AppliedAnnotationsEntry {
  if (!isJsonObject(value)) throw invalid(path, `${field} must be an object`);
  const dispositionValue = value.disposition;
  if (typeof dispositionValue !== 'string' || !(DISPOSITIONS as readonly string[]).includes(dispositionValue)) {
    throw invalid(path, `${field}.disposition must be one of ${DISPOSITIONS.join(', ')}`);
  }
  const reason = parseOptionalString(value.reason, `${field}.reason`, path);
  const previousFingerprint = value.previous_fingerprint === undefined
    ? undefined
    : requireFingerprint(value.previous_fingerprint, `${field}.previous_fingerprint`, path);
  const requiredField = REQUIRED_FIELD_BY_DISPOSITION[dispositionValue as ClosureDisposition];
  if (requiredField) requireNonEmptyString(value[requiredField], `${field}.${requiredField}`, path);
  const disposition = dispositionValue as ClosureDisposition;
  // A round that touched a rendered surface is a mockup round; a built-site round names source owners only.
  const claim: ContentClaim | null = disposition !== 'applied_content'
    ? null
    : touchedFiles.some((touched) => RENDERED_SURFACE_PATTERN.test(touched))
      ? { kind: 'mockup', replacements: parseReplacements(value.replacements, `${field}.replacements`, path) }
      : { kind: 'built_site', appliedText: requireNonEmptyString(value.applied_text, `${field}.applied_text`, path) };
  const entry: AppliedAnnotationsEntry = {
    id: requireNonEmptyString(value.id, `${field}.id`, path),
    fingerprint: requireFingerprint(value.fingerprint, `${field}.fingerprint`, path),
    disposition,
    ...(reason === undefined ? {} : { reason }),
    ...(previousFingerprint === undefined ? {} : { previous_fingerprint: previousFingerprint }),
    ...(claim === null ? {} : claim.kind === 'mockup' ? { replacements: claim.replacements } : { applied_text: claim.appliedText }),
    ...(value.section_ids === undefined
      ? {}
      : { section_ids: parseStringArray(value.section_ids, `${field}.section_ids`, path) }),
    ...(value.edit_evidence === undefined
      ? {}
      : {
        edit_evidence: parseEditEvidence(value.edit_evidence, `${field}.edit_evidence`, path, {
          touchedFiles,
          disposition,
          claim
        })
      })
  };
  return entry;
}

function parseRound(value: JsonValue, index: number, path: string): AppliedAnnotationsRound {
  const field = `rounds[${index}]`;
  if (!isJsonObject(value)) throw invalid(path, `${field} must be an object`);
  if (typeof value.round !== 'number' || !Number.isInteger(value.round) || value.round < 1) {
    throw invalid(path, `${field}.round must be a positive integer`);
  }
  if (!Array.isArray(value.entries)) throw invalid(path, `${field}.entries must be an array`);
  const touchedFiles = parseStringArray(value.touched_files, `${field}.touched_files`, path);
  const entries = value.entries.map((entry, entryIndex) => parseEntry(entry, `${field}.entries[${entryIndex}]`, path, touchedFiles));
  const duplicateIds = entries.filter((entry, entryIndex) => entries.findIndex((candidate) => candidate.id === entry.id) !== entryIndex);
  if (duplicateIds.length > 0) throw invalid(path, `${field}.entries contains duplicate id "${duplicateIds[0]!.id}"`);
  return {
    round: value.round,
    base_file: requireNonEmptyString(value.base_file, `${field}.base_file`, path),
    snapshot_pulled_at: requireNonEmptyString(value.snapshot_pulled_at, `${field}.snapshot_pulled_at`, path),
    page_scope: requireNonEmptyString(value.page_scope, `${field}.page_scope`, path),
    entries,
    touched_files: touchedFiles
  };
}

export function parseAppliedAnnotationsManifest(text: string, appliedAnnotationsPath: string): AppliedAnnotationsManifest {
  let parsed: JsonValue;
  try {
    parsed = JSON.parse(text) as JsonValue;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw invalid(appliedAnnotationsPath, `malformed JSON (${message})`);
  }
  if (!isJsonObject(parsed)) throw invalid(appliedAnnotationsPath, 'root must be an object');
  if (parsed.$schema !== APPLIED_ANNOTATIONS_SCHEMA_ID) {
    throw invalid(appliedAnnotationsPath, `$schema must equal "${APPLIED_ANNOTATIONS_SCHEMA_ID}"`);
  }
  if (!Array.isArray(parsed.rounds) || parsed.rounds.length === 0) {
    throw invalid(appliedAnnotationsPath, 'rounds must be a non-empty array');
  }
  const rounds = parsed.rounds.map((round, index) => parseRound(round, index, appliedAnnotationsPath));
  const duplicateRounds = rounds.filter((round, index) => rounds.findIndex((candidate) => candidate.round === round.round) !== index);
  if (duplicateRounds.length > 0) throw invalid(appliedAnnotationsPath, `rounds contains duplicate round ${duplicateRounds[0]!.round}`);
  return { $schema: APPLIED_ANNOTATIONS_SCHEMA_ID, rounds };
}

function proofReference(
  appliedAnnotationsPath: string,
  round: AppliedAnnotationsRound,
  entry: AppliedAnnotationsEntry & { disposition: AppliedClosureDisposition }
): ClosureProofReference {
  return {
    appliedAnnotationsPath,
    schemaId: APPLIED_ANNOTATIONS_SCHEMA_ID,
    round: round.round,
    disposition: entry.disposition,
    fingerprint: entry.fingerprint,
    editEvidence: entry.edit_evidence ?? null
  };
}

function isAppliedEntry(entry: AppliedAnnotationsEntry): entry is AppliedAnnotationsEntry & { disposition: AppliedClosureDisposition } {
  return isAppliedDisposition(entry.disposition);
}

/** Raw file text paired with its entity-decoded view, decoded once per file at the boundary. */
interface ObservedContent {
  raw: string;
  decoded: string;
}

/**
 * One evidence file as the boundary found it. Unreadability is carried as data rather than thrown,
 * so the same verifier can refuse a resolve and name an unsubstantiated closure in the audit.
 */
export type ObservedFile =
  | ({ readable: true } & ObservedContent)
  | { readable: false; reason: string };

export function observeContent(raw: string): ObservedContent {
  return { raw, decoded: decodeHtml(raw) };
}

export function observeFile(raw: string): ObservedFile {
  return { readable: true, ...observeContent(raw) };
}

export function unreadableFile(reason: string): ObservedFile {
  return { readable: false, reason };
}

type EvidenceVerdict =
  | { ok: true }
  | { ok: false; code: LensClosureEvidenceErrorCode; detail: string };

/**
 * Which folder an evidence path is read under. A mockup review keeps the rendered page in the
 * deliverable root and the writer file in a sibling content root; a built site has one root.
 */
export type EvidenceRoot = 'deliverable' | 'content' | 'source';

export interface LocatedEvidencePath {
  root: EvidenceRoot;
  path: string;
}

/** Observed evidence keyed by root, then by root-relative path, so one relative path never collides across roots. */
export type ObservedEvidence = ReadonlyMap<EvidenceRoot, ReadonlyMap<string, ObservedFile>>;

/** The mockup content shape: an `applied_content` entry pairing a rendered surface with a writer file. */
export function isMockupContentEvidence(disposition: ClosureDisposition, evidence: EditEvidence): boolean {
  return disposition === 'applied_content'
    && evidence.paths.some((candidate) => RENDERED_SURFACE_PATTERN.test(candidate))
    && evidence.paths.some((candidate) => !RENDERED_SURFACE_PATTERN.test(candidate));
}

/**
 * Routes by disposition and extension: with a content root supplied, an `applied_content` entry's
 * non-rendered paths read under it; rendered paths and every `applied_design` path read under the
 * deliverable root.
 */
export function locateEvidencePaths(
  disposition: ClosureDisposition,
  evidence: EditEvidence,
  contentRootSupplied: boolean
): LocatedEvidencePath[] {
  const located: LocatedEvidencePath[] = evidence.paths.map((evidencePath) => ({
    root: contentRootSupplied && disposition === 'applied_content' && !RENDERED_SURFACE_PATTERN.test(evidencePath)
      ? 'content'
      : 'deliverable',
    path: evidencePath
  }));
  for (const sourceFile of evidence.source_files ?? []) {
    located.push({ root: 'source', path: sourceFile });
  }
  return located;
}

function occursIn(literal: string, content: ObservedContent): boolean {
  return content.raw.includes(literal) || content.decoded.includes(literal);
}

/**
 * Pure substance check: no filesystem access, no HTML parse, no quality judgement. It decides only
 * whether the named literals are present in, and the replaced literals gone from, the named files.
 * On a two-root closure each present literal must occur under each root, so a writer file that lost
 * the sentence cannot pass on the rendered page alone. Unreadable evidence is a refusal, never a
 * silently smaller candidate set.
 */
export function verifyEditEvidence(
  evidence: EditEvidence,
  located: readonly LocatedEvidencePath[],
  observed: ObservedEvidence
): EvidenceVerdict {
  const views: Array<LocatedEvidencePath & { content: ObservedContent }> = [];
  for (const location of located) {
    const file = observed.get(location.root)?.get(location.path) ?? unreadableFile('the boundary observed no content for this path');
    if (!file.readable) {
      return {
        ok: false,
        code: 'LENS_CLOSURE_EVIDENCE_UNREADABLE',
        detail: `evidence path "${location.path}" has no readable UTF-8 content: ${file.reason}`
      };
    }
    views.push({ ...location, content: file });
  }
  const roots = [...new Set(views.map((view) => view.root))];
  for (const literal of evidence.present) {
    for (const root of roots) {
      const rootViews = views.filter((view) => view.root === root);
      if (!rootViews.some((view) => occursIn(literal, view.content))) {
        return {
          ok: false,
          code: 'LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT',
          detail: roots.length > 1
            ? `asserted-present literal ${JSON.stringify(literal)} occurs in none of the ${root} root paths ${rootViews.map((view) => view.path).join(', ')}`
            : `asserted-present literal ${JSON.stringify(literal)} occurs in none of ${evidence.paths.join(', ')}`
        };
      }
    }
  }
  for (const literal of evidence.absent) {
    const offender = views.find((view) => occursIn(literal, view.content));
    if (offender) {
      return {
        ok: false,
        code: 'LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT',
        detail: `asserted-absent literal ${JSON.stringify(literal)} still occurs in "${offender.path}"`
      };
    }
  }
  return { ok: true };
}

function latestRoundOf(manifest: AppliedAnnotationsManifest): AppliedAnnotationsRound {
  return manifest.rounds.reduce((latest, round) => round.round > latest.round ? round : latest);
}

/**
 * The latest-round entry's evidence the caller must read before authorization, so the boundary
 * reads exactly the evidence that entry names and nothing else.
 */
export function closureEvidence(
  manifest: AppliedAnnotationsManifest,
  annotationId: string
): { disposition: ClosureDisposition; evidence: EditEvidence } | null {
  const entry = latestRoundOf(manifest).entries.find((candidate) => candidate.id === annotationId);
  return entry?.edit_evidence ? { disposition: entry.disposition, evidence: entry.edit_evidence } : null;
}

export function authorizeClosure(
  manifest: AppliedAnnotationsManifest,
  annotationId: string,
  proof: { appliedAnnotationsPath: string; observedContent: ObservedEvidence; contentRootSupplied: boolean }
): AuthorizedClosureProof {
  const { appliedAnnotationsPath, observedContent } = proof;
  const latestRound = latestRoundOf(manifest);
  const entry = latestRound.entries.find((candidate) => candidate.id === annotationId);
  if (!entry) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_MISMATCH',
      message: `Annotation "${annotationId}" is absent from latest round ${latestRound.round} of "${appliedAnnotationsPath}".`,
      appliedAnnotationsPath,
      annotationId
    });
  }
  if (!isAppliedEntry(entry)) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_MISMATCH',
      message: `Annotation "${annotationId}" has non-resolvable disposition "${entry.disposition}" in latest round ${latestRound.round} of "${appliedAnnotationsPath}".`,
      appliedAnnotationsPath,
      annotationId,
      disposition: entry.disposition
    });
  }
  const evidence = entry.edit_evidence;
  if (!evidence) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_EVIDENCE_MISSING',
      message: `Annotation "${annotationId}" carries no edit_evidence in round ${latestRound.round} of "${appliedAnnotationsPath}". Re-run the producing subroutine (${EVIDENCE_PRODUCER_SUBROUTINES}) so the round emits edit_evidence; hand-editing the manifest is never the remedy.`,
      appliedAnnotationsPath,
      annotationId,
      disposition: entry.disposition
    });
  }
  const verdict = verifyEditEvidence(
    evidence,
    locateEvidencePaths(entry.disposition, evidence, proof.contentRootSupplied),
    observedContent
  );
  if (!verdict.ok) {
    throw new LensClosureProofError({
      code: verdict.code,
      message: `Annotation "${annotationId}" evidence check failed: ${verdict.detail}.`,
      appliedAnnotationsPath,
      annotationId,
      disposition: entry.disposition
    });
  }
  return {
    ...proofReference(appliedAnnotationsPath, latestRound, entry),
    editEvidence: evidence,
    verifiedPaths: evidence.paths
  };
}

export function buildAuditClosureProofIndex(
  manifest: AppliedAnnotationsManifest,
  appliedAnnotationsPath: string
): ReadonlyMap<string, ClosureProofReference> {
  const proofs = new Map<string, ClosureProofReference>();
  const rounds = [...manifest.rounds].sort((left, right) => right.round - left.round);
  for (const round of rounds) {
    for (const entry of round.entries) {
      if (!proofs.has(entry.id) && isAppliedEntry(entry)) {
        proofs.set(entry.id, proofReference(appliedAnnotationsPath, round, entry));
      }
    }
  }
  return proofs;
}
