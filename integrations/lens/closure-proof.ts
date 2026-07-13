const APPLIED_ANNOTATIONS_SCHEMA_ID = 'applied-annotations-v1' as const;

const DISPOSITIONS = [
  'applied_design',
  'applied_content',
  'needs_operator',
  'out_of_scope',
  'already_applied'
] as const;

export type ClosureDisposition = (typeof DISPOSITIONS)[number];
export type AppliedClosureDisposition = Extract<ClosureDisposition, 'applied_design' | 'applied_content'>;
const REQUIRED_FIELD_BY_DISPOSITION: Partial<Record<ClosureDisposition, 'reason' | 'applied_text'>> = {
  needs_operator: 'reason',
  applied_content: 'applied_text'
};

interface AppliedAnnotationsEntry {
  id: string;
  fingerprint: string;
  disposition: ClosureDisposition;
  reason?: string;
  previous_fingerprint?: string;
  applied_text?: string;
  section_ids?: string[];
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
}

export type LensClosureProofErrorCode =
  | 'LENS_CLOSURE_PROOF_REQUIRED'
  | 'LENS_CLOSURE_PROOF_INVALID'
  | 'LENS_CLOSURE_PROOF_MISMATCH';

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

function parseStringArray(value: JsonValue | undefined, field: string, path: string): string[] {
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string')) {
    throw invalid(path, `${field} must be an array of strings`);
  }
  return value as string[];
}

function parseEntry(value: JsonValue, field: string, path: string): AppliedAnnotationsEntry {
  if (!isJsonObject(value)) throw invalid(path, `${field} must be an object`);
  const dispositionValue = value.disposition;
  if (typeof dispositionValue !== 'string' || !(DISPOSITIONS as readonly string[]).includes(dispositionValue)) {
    throw invalid(path, `${field}.disposition must be one of ${DISPOSITIONS.join(', ')}`);
  }
  const reason = parseOptionalString(value.reason, `${field}.reason`, path);
  const previousFingerprint = parseOptionalString(value.previous_fingerprint, `${field}.previous_fingerprint`, path);
  const appliedText = parseOptionalString(value.applied_text, `${field}.applied_text`, path);
  const requiredField = REQUIRED_FIELD_BY_DISPOSITION[dispositionValue as ClosureDisposition];
  if (requiredField) requireNonEmptyString(value[requiredField], `${field}.${requiredField}`, path);
  const entry: AppliedAnnotationsEntry = {
    id: requireNonEmptyString(value.id, `${field}.id`, path),
    fingerprint: requireNonEmptyString(value.fingerprint, `${field}.fingerprint`, path),
    disposition: dispositionValue as ClosureDisposition,
    ...(reason === undefined ? {} : { reason }),
    ...(previousFingerprint === undefined ? {} : { previous_fingerprint: previousFingerprint }),
    ...(appliedText === undefined ? {} : { applied_text: appliedText }),
    ...(value.section_ids === undefined
      ? {}
      : { section_ids: parseStringArray(value.section_ids, `${field}.section_ids`, path) })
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
  const entries = value.entries.map((entry, entryIndex) => parseEntry(entry, `${field}.entries[${entryIndex}]`, path));
  const duplicateIds = entries.filter((entry, entryIndex) => entries.findIndex((candidate) => candidate.id === entry.id) !== entryIndex);
  if (duplicateIds.length > 0) throw invalid(path, `${field}.entries contains duplicate id "${duplicateIds[0]!.id}"`);
  return {
    round: value.round,
    base_file: requireNonEmptyString(value.base_file, `${field}.base_file`, path),
    snapshot_pulled_at: requireNonEmptyString(value.snapshot_pulled_at, `${field}.snapshot_pulled_at`, path),
    page_scope: requireNonEmptyString(value.page_scope, `${field}.page_scope`, path),
    entries,
    touched_files: parseStringArray(value.touched_files, `${field}.touched_files`, path)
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
    fingerprint: entry.fingerprint
  };
}

function isAppliedEntry(entry: AppliedAnnotationsEntry): entry is AppliedAnnotationsEntry & { disposition: AppliedClosureDisposition } {
  return entry.disposition === 'applied_design' || entry.disposition === 'applied_content';
}

export function authorizeClosure(
  manifest: AppliedAnnotationsManifest,
  annotationId: string,
  appliedAnnotationsPath: string
): ClosureProofReference {
  const latestRound = manifest.rounds.reduce((latest, round) => round.round > latest.round ? round : latest);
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
  return proofReference(appliedAnnotationsPath, latestRound, entry);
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
