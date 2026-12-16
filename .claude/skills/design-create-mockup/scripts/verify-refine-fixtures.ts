#!/usr/bin/env bun

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { extractMockupCorpus } from '../../_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor';
import { normalizeText } from '../../_shared/libraries/mockup-paragraph-coverage/scripts/lib/normalizer';
import { extractWriterFiles } from '../../_shared/libraries/mockup-paragraph-coverage/scripts/lib/writer-extractor';
import { annotationFingerprint } from '../../../../shared/annotation-fingerprint';

const DISPOSITIONS = ['applied_design', 'applied_content', 'needs_operator', 'out_of_scope', 'already_applied'] as const;
type Disposition = (typeof DISPOSITIONS)[number];

const RENDERED_SURFACE_PATTERN = /\.html?$/i;
const ABSOLUTE_PATH_PATTERN = /^([A-Za-z]:)?[\\/]/;

interface SnapshotAnnotation {
  id: string;
  pageUrl: string;
  targetType: string;
  target: Record<string, unknown>;
  comment: string;
}

interface Snapshot {
  pulledAtIso: string;
  annotations: SnapshotAnnotation[];
}

interface EditEvidence {
  paths: string[];
  present: string[];
  absent?: string[];
}

interface Replacement {
  replaced_text: string;
  applied_text: string;
}

interface ManifestEntry {
  id: string;
  fingerprint: string;
  disposition: Disposition;
  reason?: string;
  previous_fingerprint?: string;
  replacements?: Replacement[];
  section_ids?: string[];
  edit_evidence?: EditEvidence;
}

interface ManifestRound {
  round: number;
  base_file: string;
  snapshot_pulled_at: string;
  page_scope: string;
  entries: ManifestEntry[];
  touched_files: string[];
}

interface AppliedAnnotationsManifest {
  $schema: 'applied-annotations-v1';
  rounds: ManifestRound[];
}

interface ExpectedRound {
  round: number;
  snapshot: string;
  dispositions: Record<string, Disposition>;
}

interface ExpectedFixture {
  variant_sha256: string;
  rounds: ExpectedRound[];
}

interface FixtureResult {
  name: string;
  failures: string[];
}

const fixtureRoot = '.claude/skills/design-create-mockup/test/refine-fixtures';

export function normalizedTextSha256(content: string): string {
  return createHash('sha256').update(content.replace(/\r\n/g, '\n')).digest('hex');
}

function isDisposition(value: unknown): value is Disposition {
  return typeof value === 'string' && (DISPOSITIONS as readonly string[]).includes(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isEditEvidence(value: unknown): value is EditEvidence {
  if (typeof value !== 'object' || value === null) return false;
  const evidence = value as Record<string, unknown>;
  return isStringArray(evidence.paths)
    && isStringArray(evidence.present)
    && (evidence.absent === undefined || isStringArray(evidence.absent));
}

function isReplacement(value: unknown): value is Replacement {
  if (typeof value !== 'object' || value === null) return false;
  const replacement = value as Record<string, unknown>;
  return typeof replacement.replaced_text === 'string' && typeof replacement.applied_text === 'string';
}

function isManifestEntry(value: unknown): value is ManifestEntry {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return typeof entry.id === 'string'
    && typeof entry.fingerprint === 'string'
    && isDisposition(entry.disposition)
    && (entry.reason === undefined || typeof entry.reason === 'string')
    && (entry.previous_fingerprint === undefined || typeof entry.previous_fingerprint === 'string')
    && entry.applied_text === undefined
    && entry.replaced_text === undefined
    && (entry.replacements === undefined || (Array.isArray(entry.replacements) && entry.replacements.every(isReplacement)))
    && (entry.section_ids === undefined || (Array.isArray(entry.section_ids) && entry.section_ids.every((id) => typeof id === 'string')))
    && (entry.edit_evidence === undefined || isEditEvidence(entry.edit_evidence));
}

function isManifestRound(value: unknown): value is ManifestRound {
  if (typeof value !== 'object' || value === null) return false;
  const round = value as Record<string, unknown>;
  return typeof round.round === 'number'
    && typeof round.base_file === 'string'
    && typeof round.snapshot_pulled_at === 'string'
    && typeof round.page_scope === 'string'
    && Array.isArray(round.entries) && round.entries.every(isManifestEntry)
    && Array.isArray(round.touched_files) && round.touched_files.every((file) => typeof file === 'string');
}

function isManifest(value: unknown): value is AppliedAnnotationsManifest {
  if (typeof value !== 'object' || value === null) return false;
  const manifest = value as Record<string, unknown>;
  return manifest.$schema === 'applied-annotations-v1'
    && Array.isArray(manifest.rounds) && manifest.rounds.every(isManifestRound);
}

function fixtureDirectories(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    if (!entry.isDirectory()) return [];
    if (existsSync(join(path, 'expected.json'))) return [path];
    return fixtureDirectories(path);
  });
}

function verifyRoundAgainstSnapshot(round: ManifestRound, snapshot: Snapshot, expected: ExpectedRound, failures: string[]): void {
  if (round.snapshot_pulled_at !== snapshot.pulledAtIso) {
    failures.push(`round ${round.round}: snapshot_pulled_at ${round.snapshot_pulled_at} != snapshot pulledAtIso ${snapshot.pulledAtIso}`);
  }
  const entryIds = round.entries.map((entry) => entry.id);
  if (new Set(entryIds).size !== entryIds.length) {
    failures.push(`round ${round.round}: duplicate entry ids`);
  }
  const snapshotIds = snapshot.annotations.map((annotation) => annotation.id).sort();
  if (JSON.stringify([...entryIds].sort()) !== JSON.stringify(snapshotIds)) {
    failures.push(`round ${round.round}: entry ids [${entryIds.join(', ')}] do not cover snapshot ids [${snapshotIds.join(', ')}] exactly (annotations must never be silently dropped)`);
  }
  for (const annotation of snapshot.annotations) {
    const entry = round.entries.find((candidate) => candidate.id === annotation.id);
    if (entry === undefined) continue;
    const recomputed = annotationFingerprint(annotation);
    if (entry.fingerprint !== recomputed) {
      failures.push(`round ${round.round} ${entry.id}: recorded fingerprint ${entry.fingerprint} != recipe fingerprint ${recomputed}`);
    }
    const wanted = expected.dispositions[annotation.id];
    if (entry.disposition !== wanted) {
      failures.push(`round ${round.round} ${entry.id}: disposition ${entry.disposition} != expected ${wanted}`);
    }
    if (entry.disposition === 'needs_operator' && (entry.reason === undefined || entry.reason.trim() === '')) {
      failures.push(`round ${round.round} ${entry.id}: needs_operator entry is missing a reason`);
    }
    if (entry.disposition === 'applied_content' && (entry.replacements === undefined || entry.replacements.length === 0
      || entry.replacements.some((pair) => pair.replaced_text.trim() === '' || pair.applied_text.trim() === ''))) {
      failures.push(`round ${round.round} ${entry.id}: applied_content entry needs a non-empty replacements list with non-blank strings`);
    }
  }
}

function verifyReentryRouting(rounds: ManifestRound[], failures: string[]): void {
  const seen = new Map<string, string>();
  const applied = new Set<string>();
  for (const round of rounds) {
    for (const entry of round.entries) {
      const prior = seen.get(entry.id);
      if (prior !== undefined) {
        const wasApplied = applied.has(`${entry.id} ${entry.fingerprint}`);
        if (!wasApplied && !['needs_operator', 'out_of_scope'].includes(entry.disposition)) {
          failures.push(`round ${round.round} ${entry.id}: no earlier round applied this exact comment, so it must route to needs_operator, got ${entry.disposition}`);
        }
        if (wasApplied && entry.disposition !== 'already_applied') {
          failures.push(`round ${round.round} ${entry.id}: identical fingerprint must route to already_applied, got ${entry.disposition}`);
        }
        if (entry.fingerprint !== prior) {
          if (entry.disposition !== 'needs_operator') {
            failures.push(`round ${round.round} ${entry.id}: changed fingerprint must route to needs_operator, got ${entry.disposition}`);
          }
          if (entry.previous_fingerprint !== prior) {
            failures.push(`round ${round.round} ${entry.id}: previous_fingerprint ${entry.previous_fingerprint} != prior recorded fingerprint ${prior}`);
          }
        }
      }
      if (entry.disposition === 'applied_design' || entry.disposition === 'applied_content') applied.add(`${entry.id} ${entry.fingerprint}`);
      seen.set(entry.id, entry.fingerprint);
    }
  }
}

/** The deliverable-relative path shape the closure parser enforces, mirrored so a bad round fails here first. */
function verifyEvidencePathShape(evidencePath: string, label: string, failures: string[]): void {
  if (evidencePath.includes('\\')) failures.push(`${label}: edit_evidence path ${evidencePath} must use forward slashes`);
  if (ABSOLUTE_PATH_PATTERN.test(evidencePath)) failures.push(`${label}: edit_evidence path ${evidencePath} must be deliverable-relative`);
  if (evidencePath.split('/').includes('..')) failures.push(`${label}: edit_evidence path ${evidencePath} must not contain ".." segments`);
}

/**
 * E4's rendered-surface coverage rule for `applied_content`, plus D3's `applied_text` cross-check.
 * Checked here rather than trusted, so the shipped reference round cannot describe one edit and
 * anchor another.
 */
function verifyContentEvidenceCoverage(round: ManifestRound, entry: ManifestEntry, failures: string[]): void {
  const evidence = entry.edit_evidence;
  if (entry.disposition !== 'applied_content' || evidence === undefined) return;
  const label = `round ${round.round} ${entry.id}`;
  for (const touched of round.touched_files) {
    if (RENDERED_SURFACE_PATTERN.test(touched) && !evidence.paths.includes(touched)) {
      failures.push(`${label}: edit_evidence.paths must include the round's rendered surface ${touched}`);
    }
  }
  if (!evidence.paths.some((candidate) => !RENDERED_SURFACE_PATTERN.test(candidate))) {
    failures.push(`${label}: edit_evidence.paths must include at least one non-rendered surface`);
  }
  (entry.replacements ?? []).forEach((pair, index) => {
    if (!evidence.present.includes(pair.applied_text)) {
      failures.push(`${label}: edit_evidence.present must contain replacements[${index}].applied_text verbatim`);
    }
    if (!(evidence.absent ?? []).some((literal) => literal.includes(pair.replaced_text))) {
      failures.push(`${label}: replacements[${index}].replaced_text must occur inside an edit_evidence.absent literal`);
    }
  });
}

function verifyEntryEvidence(round: ManifestRound, entry: ManifestEntry, failures: string[]): void {
  const label = `round ${round.round} ${entry.id}`;
  const evidence = entry.edit_evidence;
  if (evidence === undefined) {
    failures.push(`${label}: ${entry.disposition} entry is missing edit_evidence`);
    return;
  }
  const absent = evidence.absent ?? [];
  const anchorArrays: Array<[string, string[]]> = [['paths', evidence.paths], ['present', evidence.present], ['absent', absent]];
  for (const [field, anchors] of anchorArrays) {
    if (anchors.length === 0) failures.push(`${label}: edit_evidence.${field} must not be empty`);
    if (anchors.some((anchor) => anchor.trim() === '')) {
      failures.push(`${label}: edit_evidence.${field} must not contain empty or whitespace-only members`);
    }
  }
  for (const evidencePath of evidence.paths) {
    verifyEvidencePathShape(evidencePath, label, failures);
    if (!round.touched_files.includes(evidencePath)) {
      failures.push(`${label}: edit_evidence path ${evidencePath} is not a member of the round's touched_files`);
    }
  }
  for (const removed of absent) {
    const subsuming = evidence.present.find((literal) => literal.includes(removed));
    if (subsuming !== undefined) {
      failures.push(`${label}: edit_evidence.absent literal "${removed}" is a substring of present literal "${subsuming}"`);
    }
  }
  verifyContentEvidenceCoverage(round, entry, failures);
}

/**
 * Executable mirror of the `applied-annotations-v1` `edit_evidence` contract the Lens closure
 * runner enforces at parse. Without it the producer's reference round can encode a manifest
 * `authorizeClosure` refuses, which is the unpoliceable-prose failure this contract exists to remove.
 */
function verifyEditEvidenceContract(rounds: ManifestRound[], failures: string[]): void {
  for (const round of rounds) {
    for (const entry of round.entries) {
      if (entry.disposition === 'applied_design' || entry.disposition === 'applied_content') {
        verifyEntryEvidence(round, entry, failures);
      }
    }
  }
}

function verifyVariantSourcesUnchanged(path: string, expected: ExpectedFixture, rounds: ManifestRound[], failures: string[]): void {
  const variantFiles = readdirSync(join(path, 'variants'));
  for (const file of variantFiles) {
    const digest = normalizedTextSha256(readFileSync(join(path, 'variants', file), 'utf8'));
    if (digest !== expected.variant_sha256) {
      failures.push(`variant source ${file} sha256 ${digest} != expected ${expected.variant_sha256} (base variants must stay unchanged)`);
    }
  }
  for (const round of rounds) {
    for (const touched of round.touched_files) {
      if (variantFiles.includes(touched)) {
        failures.push(`round ${round.round}: touched_files includes base variant source ${touched}`);
      }
    }
    if (!round.touched_files.includes('final.html')) {
      failures.push(`round ${round.round}: touched_files must include final.html`);
    }
  }
}

function verifySharedStringParity(path: string, rounds: ManifestRound[], failures: string[]): void {
  const corpus = extractMockupCorpus(join(path, 'deliverable', 'final.html'));
  const writerFiles = extractWriterFiles(join(path, 'content'));
  for (const round of rounds) {
    for (const entry of round.entries) {
      if (entry.disposition !== 'applied_content') continue;
      (entry.replacements ?? []).forEach((pair, index) => {
        const normalized = normalizeText(pair.applied_text);
        if (!corpus.normalized_text.includes(normalized)) {
          failures.push(`round ${round.round} ${entry.id}: replacements[${index}].applied_text is missing from final.html`);
        }
        const inWriter = writerFiles.some((file) => file.sentences.some((sentence) => sentence.normalized.includes(normalized)));
        if (!inWriter) {
          failures.push(`round ${round.round} ${entry.id}: replacements[${index}].applied_text is missing from the writer deliverable (shared-string parity)`);
        }
      });
    }
  }
}

function runFixture(path: string): FixtureResult {
  const failures: string[] = [];
  const expected = JSON.parse(readFileSync(join(path, 'expected.json'), 'utf8')) as ExpectedFixture;
  const manifestRaw: unknown = JSON.parse(readFileSync(join(path, 'deliverable', '_applied-annotations.json'), 'utf8'));
  if (!isManifest(manifestRaw)) {
    return { name: path, failures: ['_applied-annotations.json does not match the applied-annotations-v1 round-block schema'] };
  }
  const rounds = manifestRaw.rounds;
  rounds.forEach((round, index) => {
    if (round.round !== index + 1) {
      failures.push(`round block at position ${index} carries round ${round.round}; rounds must append sequentially from 1`);
    }
  });
  if (rounds.length !== expected.rounds.length) {
    failures.push(`manifest has ${rounds.length} rounds, expected ${expected.rounds.length}`);
  }
  for (const expectedRound of expected.rounds) {
    const round = rounds.find((candidate) => candidate.round === expectedRound.round);
    if (round === undefined) {
      failures.push(`expected round ${expectedRound.round} is missing from the manifest`);
      continue;
    }
    const snapshot = JSON.parse(readFileSync(join(path, expectedRound.snapshot), 'utf8')) as Snapshot;
    verifyRoundAgainstSnapshot(round, snapshot, expectedRound, failures);
  }
  verifyReentryRouting(rounds, failures);
  verifyEditEvidenceContract(rounds, failures);
  verifyVariantSourcesUnchanged(path, expected, rounds, failures);
  verifySharedStringParity(path, rounds, failures);
  return { name: path, failures };
}

if (normalizedTextSha256('line one\r\nline two\r\n') !== normalizedTextSha256('line one\nline two\n')) {
  throw new Error('normalized text SHA-256 must be invariant across LF and CRLF checkouts');
}

const results = fixtureDirectories(fixtureRoot).map(runFixture);
const failed = results.filter((result) => result.failures.length > 0);
for (const result of results) {
  console.log(`${result.failures.length === 0 ? 'PASS' : 'FAIL'} ${result.name}`);
  for (const failure of result.failures) console.log(`  - ${failure}`);
}
if (failed.length > 0) throw new Error(`mockup refine fixture failures: ${failed.map((result) => result.name).join(', ')}`);
